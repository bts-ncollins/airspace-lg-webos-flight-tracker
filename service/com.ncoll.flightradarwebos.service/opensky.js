'use strict';

const https = require('https');
const querystring = require('querystring');
const aircraft = require('./aircraft');
const API = 'https://opensky-network.org/api';
const AUTH = 'https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token';

function retrySeconds(headers) {
  const value = headers['x-rate-limit-retry-after-seconds'] || headers['retry-after'];
  return require('./limits').retryAfter(value, 0) || null;
}

function rateLimit(seconds) {
  return Object.assign(new Error('OpenSky request limit reached'), {
    statusCode: 429,
    retryAfter: Math.ceil(seconds),
  });
}

function createClient(options = {}) {
  const clientId = options.clientId || process.env.OPENSKY_CLIENT_ID;
  const clientSecret = options.clientSecret || process.env.OPENSKY_CLIENT_SECRET;
  const authenticated = !!(clientId && clientSecret);
  const agent = options.agent || new https.Agent({ keepAlive: true, maxSockets: 4 });
  const limits = options.limits || require('./limits').memoryLimits();
  const snapshots = new Map();
  const pending = new Map();
  let token;
  let expiresAt = 0;
  let refreshing;

  function checkCooldown(bucket) {
    const { until } = limits.get(bucket);
    if (until > Date.now()) throw rateLimit((until - Date.now()) / 1000);
  }
  function cooldown(bucket, ms) {
    const state = limits.get(bucket);
    state.until = Math.max(state.until, Date.now() + ms);
    limits.save(bucket);
  }

  function request(url, bucket, headers, body) {
    checkCooldown(bucket);
    return new Promise((resolve, reject) => {
      const req = https.request(url, { agent, method: body ? 'POST' : 'GET', headers }, (res) => {
        const status = res.statusCode;
        res.on('error', reject);
        if (status < 200 || status >= 300) {
          res.resume();
          if (status === 404 && ['flights', 'tracks'].includes(bucket))
            return resolve({ body: null, headers: res.headers });
          const retryAfter = retrySeconds(res.headers);
          if (status === 429) {
            const seconds = retryAfter || 300;
            try {
              cooldown(bucket, seconds * 1000);
            } catch (err) {
              return reject(err);
            }
            return reject(rateLimit(seconds));
          }
          const action = bucket === 'auth' ? 'authentication' : 'request';
          return reject(
            Object.assign(new Error('OpenSky ' + action + ' failed with HTTP ' + status), {
              statusCode: status,
              retryAfter,
            }),
          );
        }
        const chunks = [];
        let bytes = 0;
        res.on('data', (chunk) => {
          bytes += chunk.length;
          if (bytes > 8 * 1024 * 1024) {
            reject(new Error('OpenSky response too large'));
            res.destroy();
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => {
          try {
            resolve({ body: JSON.parse(Buffer.concat(chunks).toString('utf8')), headers: res.headers });
          } catch {
            reject(new Error('OpenSky returned invalid JSON'));
          }
        });
      });
      // Bound DNS, TLS and response time together, including a stalled connection.
      const deadline = setTimeout(() => req.destroy(new Error('OpenSky request timed out')), 10000);
      req.on('close', () => clearTimeout(deadline));
      req.on('error', reject);
      req.end(body);
    });
  }

  async function refreshToken() {
    const body = querystring.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    });
    const { body: data } = await request(
      AUTH,
      'auth',
      {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body),
      },
      body,
    );
    if (!data || typeof data.access_token !== 'string' || !data.access_token)
      throw new Error('Invalid OpenSky authentication response');
    const ttl = Number(data.expires_in) || 1800;
    expiresAt = Date.now() + (ttl - Math.min(ttl / 2, 60)) * 1000;
    token = data.access_token;
    return token;
  }

  async function getToken() {
    if (!clientId && !clientSecret) return null;
    if (!authenticated) throw new Error('Incomplete OpenSky credentials');
    if (token && Date.now() < expiresAt) return token;
    if (!refreshing)
      refreshing = refreshToken().finally(() => {
        refreshing = null;
      });
    return refreshing;
  }

  async function get(path, params, retried) {
    const bucket = path.split('/')[1];
    checkCooldown(bucket);
    const url = API + path + '?' + querystring.stringify(params);
    const accessToken = await getToken();
    const headers = { Accept: 'application/json' };
    if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
    try {
      return await request(url, bucket, headers);
    } catch (err) {
      if (!accessToken || err.statusCode !== 401) throw err;
      if (token === accessToken) token = null;
      if (retried) throw err;
      return get(path, params, true);
    }
  }

  async function fetchSnapshot(params) {
    const { body, headers } = await get('/states/all', params);
    if (!body || !Number.isFinite(body.time) || !(Array.isArray(body.states) || body.states === null))
      throw new Error('Invalid OpenSky snapshot');
    const states = (body.states || []).filter(
      (row) =>
        Array.isArray(row) &&
        typeof row[0] === 'string' &&
        /^[a-f0-9]{6}$/i.test(row[0]) &&
        Number.isFinite(row[5]) &&
        Math.abs(row[5]) <= 180 &&
        Number.isFinite(row[6]) &&
        Math.abs(row[6]) <= 90,
    );
    const area = (params.lamax - params.lamin) * (params.lomax - params.lomin);
    const credits = area <= 25 ? 1 : area <= 100 ? 2 : area <= 400 ? 3 : 4;
    const header = headers['x-rate-limit-remaining'];
    const remainingCredits = /^\d+$/.test(header) ? Number(header) : null;
    // Allow 10% headroom for 400 anonymous or 4,000 standard requests/day.
    // OpenSky also offers a higher allowance for active feeders.
    const allowance = !authenticated ? 400 : remainingCredits > 4000 ? 8000 : 4000;
    let refreshMs = credits * (96000000 / allowance);
    if (remainingCredits !== null && remainingCredits < allowance / 10)
      refreshMs *= remainingCredits < allowance / 100 ? 4 : 2;
    if (remainingCredits !== null && remainingCredits < credits) {
      refreshMs = Math.max(refreshMs, (retrySeconds(headers) || 300) * 1000);
      cooldown('states', refreshMs);
    }
    return {
      time: body.time,
      states,
      metadata: aircraft.metadata(states),
      refreshMs,
      remainingCredits,
      authenticated,
    };
  }

  function states(bounds, extended = true) {
    if (!bounds) throw new Error('A radar area is required');
    const params = {};
    for (const key of ['lamin', 'lomin', 'lamax', 'lomax']) {
      if (!Number.isFinite(bounds[key])) throw new Error('Invalid bounding box: ' + key);
      params[key] = bounds[key];
    }
    if (
      params.lamin >= params.lamax ||
      params.lomin >= params.lomax ||
      params.lamin < -90 ||
      params.lamax > 90 ||
      params.lomin < -180 ||
      params.lomax > 180
    )
      throw new Error('Invalid bounding box coordinates');
    if (extended) params.extended = 1;

    const key = JSON.stringify(params);
    const cached = snapshots.get(key);
    if (cached && cached.until > Date.now())
      return Promise.resolve({ ...cached.data, refreshMs: Math.max(1, cached.until - Date.now()) });
    if (!pending.has(key)) {
      const promise = fetchSnapshot(params)
        .then((data) => {
          snapshots.delete(key);
          if (snapshots.size >= 4) snapshots.delete(snapshots.keys().next().value);
          snapshots.set(key, { data, until: Date.now() + data.refreshMs });
          return data;
        })
        .finally(() => pending.delete(key));
      pending.set(key, promise);
    }
    return pending.get(key);
  }

  function flights(begin, end) {
    validateRange(begin, end, 7200);
    return get('/flights/all', { begin: begin, end: end }).then(function (r) {
      return r.body || [];
    });
  }
  function aircraftFlights(icao24, begin, end) {
    if (!/^[0-9a-f]{6}$/.test(icao24 || ''))
      throw new Error('icao24 must be six lowercase hexadecimal characters');
    validateRange(begin, end, 172800);
    return get('/flights/aircraft', { icao24: icao24, begin: begin, end: end }).then(function (r) {
      return r.body || [];
    });
  }
  function airportFlights(kind, airport, begin, end) {
    if (kind !== 'arrival' && kind !== 'departure') throw new Error('kind must be arrival or departure');
    if (!/^[A-Z]{4}$/.test(airport || '')) throw new Error('airport must be a four-letter ICAO code');
    validateRange(begin, end, 172800);
    return get('/flights/' + kind, { airport: airport, begin: begin, end: end }).then(function (r) {
      return r.body || [];
    });
  }
  function track(icao24, time) {
    if (!/^[0-9a-f]{6}$/.test(icao24 || ''))
      throw new Error('icao24 must be six lowercase hexadecimal characters');
    return get('/tracks/all', { icao24: icao24, time: time == null ? 0 : time }).then(function (r) {
      return r.body;
    });
  }
  function validateRange(begin, end, max) {
    if (!Number.isInteger(begin) || !Number.isInteger(end) || begin < 0 || end <= begin || end - begin > max)
      throw new Error('Invalid time interval');
  }
  return {
    authenticated,
    states: states,
    flights: flights,
    aircraftFlights: aircraftFlights,
    arrivals: function (a, b, e) {
      return airportFlights('arrival', a, b, e);
    },
    departures: function (a, b, e) {
      return airportFlights('departure', a, b, e);
    },
    track: track,
  };
}

module.exports = { createClient: createClient };
