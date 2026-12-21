'use strict';

const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const radians = Math.PI / 180;
const earthMiles = 3958.8;
// OpenSky speeds stay in knots for projection and itinerary calculations.
const milesPerNauticalMile = 1852 / 1609.344;
const UK = {
  mph: (knots) => (Number.isFinite(knots) ? Math.round(knots * milesPerNauticalMile) : null),
  speed: (knots) => (Number.isFinite(knots) ? UK.mph(knots).toLocaleString('en-GB') + ' mph' : ''),
  miles: (distance) => (Number.isFinite(distance) ? distance.toFixed(1) + ' mi' : ''),
  metres: (length) =>
    Number.isFinite(length) ? length.toLocaleString('en-GB', { maximumFractionDigits: 2 }) + ' m' : '',
  feetInches(length) {
    if (!Number.isFinite(length) || length < 0) return '';
    const inches = Math.round(length / 0.0254);
    return Math.floor(inches / 12) + ' ft ' + (inches % 12) + ' in';
  },
};
const sectorOf = (bearing) => Math.floor((bearing + 22.5) / 45) % 8;

function boundsFor({ lat, lon, radius }) {
  const angle = radius / earthMiles;
  const dx = Math.asin(Math.sin(angle) / Math.cos(lat * radians)) / radians;
  const dy = angle / radians;
  return { lamin: lat - dy, lomin: lon - dx, lamax: lat + dy, lomax: lon + dx };
}

function relativePosition(home, lat, lon) {
  const a = home.lat * radians,
    b = lat * radians,
    d = (lon - home.lon) * radians;
  const h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(d / 2) ** 2;
  const bearing =
    Math.atan2(
      Math.sin(d) * Math.cos(b),
      Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d),
    ) / radians;
  return { bearing: (bearing + 360) % 360, distance: 2 * earthMiles * Math.asin(Math.sqrt(Math.min(1, h))) };
}

const categories = ['Airliners', 'Light aircraft', 'Helicopters', 'Other'];
const defaultFilters = { min: 500, max: 45000, ground: false, categories: [true, true, true, true] };
function classify(type, category) {
  if (category === 8 || /^(H1[346]5|EC[0-9]|R22|R44|R66|AS35|B06|B4[012]|A139|S76)/.test(type)) return 2;
  if (category === 2 || /^(C1|C2|PA|SR2|DA4|BE[23]|P28)/.test(type)) return 1;
  if ([3, 4, 5, 6].includes(category) || /^(A[23]|B7|E[179]|AT[47]|DH8|CRJ|BCS|F[79])/.test(type)) return 0;
  return 3;
}
function eligible(f, home) {
  const filters = home.filters || defaultFilters;
  if (f.distance > home.radius || !home.sectors[sectorOf(f.bearing)] || !filters.categories[f.group])
    return false;
  if (f.ground) return filters.ground;
  return f.alt == null || (f.alt >= filters.min && f.alt <= filters.max);
}

// Fictional routes for the offline display and settings preview only.
const sampleRoutes = {
  BAW87: { flightNumber: 'BA87', origin: 'LHR', destination: 'YVR' },
  UAE4: { flightNumber: 'EK4', origin: 'LHR', destination: 'DXB' },
  EZY241: { flightNumber: 'U2241', origin: 'BRS', destination: 'AMS' },
  RYR72: { flightNumber: 'FR72', origin: 'DUB', destination: 'BRS' },
  VIR12: { flightNumber: 'VS12', origin: 'BOS', destination: 'LHR' },
  KLM66: { flightNumber: 'KL66', origin: 'CWL', destination: 'AMS' },
};
function sampleTraffic() {
  return [
    ['BAW87', 4.2, 43, 230, 4400, 189, 'A35K', 'G-XWBG'],
    ['VIR12', 7.3, 248, 89, 7100, 225, 'B789'],
    ['UAE4', 10.5, 134, 118, 12300, 294, 'A388'],
    ['KLM66', 13.7, 340, 73, 19800, 325, 'E190'],
    ['EZY241', 17.9, 201, 16, 22100, 381, 'A20N'],
    ['RYR72', 20.4, 79, 285, 33000, 448, 'B738'],
    ['SHT9', 21, 301, 154, 14800, 302, 'A319'],
    ['AFR33', 29, 102, 200, 35000, 462, 'A321'],
    ['DLH401', 41, 22, 119, 36000, 483, 'B748'],
    ['QTR8', 64, 170, 126, 38400, 465, 'B77W'],
    ['G-TEST', 5.3, 160, 40, 1100, 85, 'C172'],
    ['RESCUE', 19, 275, 44, 1800, 103, 'R44'],
    ['EIN32', 12, 93, null, 0, 0, 'AT76'],
  ].map(([name, distance, bearing, heading, alt, speed, type, registration]) =>
    motion({
      name,
      id: name,
      callsign: name,
      route: sampleRoutes[name] || {},
      distance,
      bearing,
      heading,
      alt,
      speed,
      type,
      registration,
      operator: name === 'SHT9' ? 'BAW' : name.slice(0, 3),
      group: classify(type),
      ground: !speed,
    }),
  );
}

// Store observations only. Derive the display position afresh on every tick.
function motion(f, previous) {
  const elapsed = f.time - previous?.time;
  if (previous && elapsed === 0)
    return { ...f, trail: previous.trail, approaching: previous.approaching, overhead: previous.overhead };
  const recent = elapsed > 0 && elapsed <= 300;
  const trail = recent
    ? [...previous.trail, { distance: previous.distance, bearing: previous.bearing, time: previous.time }]
        .filter((p) => f.time - p.time <= 300)
        .slice(-4)
    : [];
  const closing = recent
    ? previous.distance - f.distance > 0.04
    : f.heading != null && f.speed > 0 && Math.cos((f.heading - f.bearing) * radians) < -0.35;
  return { ...f, trail, approaching: !f.ground && closing, overhead: !f.ground && f.distance <= 1 };
}
function estimate(f, now) {
  const dt = now - f.time;
  if (!f.speed || f.ground || f.heading == null || !(dt > 0)) return f;
  // Coast for at most 15 seconds, then freeze until the next observation.
  const travel = (Math.min(15, dt) * f.speed * milesPerNauticalMile) / 3600;
  const x = f.distance * Math.sin(f.bearing * radians) + travel * Math.sin(f.heading * radians);
  const y = f.distance * Math.cos(f.bearing * radians) + travel * Math.cos(f.heading * radians);
  const distance = Math.hypot(x, y);
  return {
    ...f,
    distance,
    bearing: (Math.atan2(x, y) / radians + 360) % 360,
    overhead: distance <= 1,
    estimated: true,
    trail: [...f.trail, { distance: f.distance, bearing: f.bearing }],
  };
}

async function callService(method, parameters) {
  let result;
  if (location.protocol === 'file:') {
    if (!window.webOS?.service) throw new Error('Live mode needs webOS or the local server');
    result = await new Promise((resolve, reject) => {
      let request;
      const timer = setTimeout(() => {
        reject(new Error('Service timeout'));
        request?.cancel?.();
      }, 45000);
      function done(response) {
        clearTimeout(timer);
        resolve(response);
      }
      request = webOS.service.request('luna://com.ncoll.flightradarwebos.service/', {
        method,
        parameters,
        onSuccess: done,
        onFailure: done,
      });
    });
  } else {
    const response = await fetch('/' + method, {
      method: 'POST',
      signal: AbortSignal.timeout(45000),
      headers: { 'X-Airspace': 'radar', 'Content-Type': 'application/json' },
      body: JSON.stringify(parameters),
    });
    result = await response.json();
  }
  if (!result.returnValue)
    throw Object.assign(new Error(result.error || result.errorText || 'Service unavailable'), {
      retryAfter: Number(result.retryAfter),
      status: result.statusCode,
    });
  return result.data;
}

function decodeTraffic(data, home, prior = []) {
  if (!Number.isFinite(data?.time) || !(Array.isArray(data.states) || data.states === null))
    throw new Error('Invalid traffic data');
  const before = new Map(prior.map((f) => [f.id, f]));
  const reports = new Map();
  for (const s of data.states || []) {
    if (
      !Array.isArray(s) ||
      !/^[0-9a-f]{6}$/i.test(s[0]) ||
      !Number.isFinite(s[5]) ||
      !Number.isFinite(s[6]) ||
      Math.abs(s[6]) > 90 ||
      Math.abs(s[5]) > 180 ||
      !Number.isFinite(s[3]) ||
      data.time - s[3] > 90 ||
      s[3] > data.time + 10
    )
      continue;
    const id = s[0].toLowerCase(),
      meta = data.metadata?.[id] || {};
    if (reports.get(id)?.time >= s[3]) continue;
    const callsign = typeof s[1] === 'string' ? s[1].trim() : '';
    const type = meta.type || '';
    const metres = Number.isFinite(s[7]) ? s[7] : s[13];
    const flight = {
      id,
      callsign,
      name: callsign || meta.registration || id.toUpperCase(),
      time: s[3],
      ...relativePosition(home, s[6], s[5]),
      type,
      operator: meta.operator || '',
      registration: meta.registration || '',
      category: s[17],
      latitude: s[6],
      longitude: s[5],
      baroFt: Number.isFinite(s[7]) ? Math.round(s[7] / 0.3048) : null,
      geoFt: Number.isFinite(s[13]) ? Math.round(s[13] / 0.3048) : null,
      verticalFpm: Number.isFinite(s[11]) ? Math.round((s[11] * 60) / 0.3048) : null,
      squawk: typeof s[14] === 'string' && /^[0-7]{4}$/.test(s[14]) ? s[14] : '',
      country: typeof s[2] === 'string' ? s[2] : '',
      source: ['ADS-B', 'ASTERIX', 'MLAT', 'FLARM'][s[16]],
      group: classify(type, s[17]),
      ground: !!s[8],
      heading: Number.isFinite(s[10]) && s[10] >= 0 && s[10] <= 360 ? s[10] % 360 : null,
      alt: Number.isFinite(metres) ? Math.round(metres / 0.3048) : null,
      speed: Number.isFinite(s[9]) && s[9] >= 0 ? Math.round(s[9] * 1.94384) : null,
    };
    reports.set(id, motion(flight, before.get(id)));
  }
  return {
    aircraft: [...reports.values()],
    time: data.time,
    refreshMs: data.refreshMs || 240000,
    authenticated: data.authenticated === true,
    remainingCredits: data.remainingCredits,
  };
}
async function loadTraffic(home, prior) {
  return decodeTraffic(await callService('getStates', { bounds: boundsFor(home) }), home, prior);
}
