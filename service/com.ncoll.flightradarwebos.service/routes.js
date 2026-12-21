'use strict';

const https = require('https');
const blank = Object.freeze({ origin: '', destination: '', flightNumber: '', city: '', country: '' });
const place = (s) => (typeof s === 'string' && /^[\p{L}\p{M} .’'()\-]{1,64}$/u.test(s) ? s.trim() : '');
const label = (s) => (typeof s === 'string' && /^[\p{L}\p{M}\d .,’'()&/\-]{1,110}$/u.test(s) ? s.trim() : '');
const airport = (a) => (/^[A-Z]{3}$/.test(a?.iata_code || '') ? a.iata_code : '');

function routeFor(callsign, data) {
  const route = data?.response?.flightroute;
  if (!route || (route.callsign_icao || route.callsign) !== callsign) return blank;
  const iata = route.callsign_iata || '';
  return {
    origin: airport(route.origin),
    destination: airport(route.destination),
    airline: label(route.airline?.name),
    originCity: label(route.origin?.municipality),
    originAirport: label(route.origin?.name),
    destinationAirport: label(route.destination?.name),
    city: label(route.destination?.municipality),
    country: place(route.destination?.country_name),
    flightNumber: /^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(iata) ? iata : '',
  };
}

function request(callsign) {
  return new Promise((resolve, reject) => {
    const req = https.get('https://api.adsbdb.com/v0/callsign/' + callsign, (res) => {
      res.on('error', reject);
      if (res.statusCode !== 200) {
        res.resume();
        resolve({
          status: res.statusCode,
          retry: require('./limits').retryAfter(res.headers['retry-after'], 300),
        });
        return;
      }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
        if (body.length > 32768) req.destroy(new Error('Oversized route response'));
      });
      res.on('end', () => {
        try {
          resolve({ status: 200, data: JSON.parse(body) });
        } catch (error) {
          reject(error);
        }
      });
    });
    const deadline = setTimeout(() => req.destroy(new Error('Route timeout')), 4000);
    req.on('close', () => clearTimeout(deadline));
    req.on('error', reject);
  });
}

function createLookup(fetchRoute = request, now = Date.now, limits = require('./limits').memoryLimits()) {
  const cache = new Map();
  const pending = new Map();
  async function fetchAndCache(code, state) {
    state.starts.push(now());
    limits.save('routes');
    let blockedUntil = 0;
    let result = blank;
    let ttl = 60000;
    try {
      const { status, retry, data } = await fetchRoute(code);
      if (status === 429) blockedUntil = now() + Math.max(300, retry || 0) * 1000;
      if (status === 200 || status === 404) {
        result = routeFor(code, data);
        ttl = result === blank ? 900000 : 3600000;
      } else if (status >= 500) blockedUntil = now() + ttl;
    } catch {
      // An outage must not hold up every aircraft in the scene.
      blockedUntil = now() + ttl;
    }
    if (blockedUntil > state.until) {
      state.until = blockedUntil;
      limits.save('routes');
    }
    if (cache.size >= 256) cache.delete(cache.keys().next().value);
    cache.set(code, { result, until: now() + ttl });
    return result;
  }
  return async function lookup(callsign) {
    const code = typeof callsign === 'string' ? callsign.trim().toUpperCase() : '';
    // Only send airline-style ICAO callsigns. Never send addresses or coordinates.
    if (!/^[A-Z]{3}\d[A-Z0-9]{0,4}$/.test(code)) return blank;
    const hit = cache.get(code);
    if (hit && now() < hit.until) return hit.result;
    if (pending.has(code)) return pending.get(code);
    const state = limits.get('routes');
    state.starts = state.starts.filter((t) => t > now() - 60000);
    if (now() < state.until || state.starts.length >= 60 || pending.size >= 6) return blank;
    pending.set(
      code,
      fetchAndCache(code, state).finally(() => pending.delete(code)),
    );
    return pending.get(code);
  };
}

module.exports = { lookupRoute: createLookup(), createLookup };
