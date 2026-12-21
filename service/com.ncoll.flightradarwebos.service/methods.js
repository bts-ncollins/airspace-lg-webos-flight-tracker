'use strict';
const model = require('./model');
const https = require('https');

function probe(key) {
  return new Promise((resolve) => {
    const request = https.get(
      'https://api.openai.com/v1/models/' + model,
      { headers: { Authorization: 'Bearer ' + key } },
      (response) => {
        response.resume();
        finish(response.statusCode === 200 ? 'Model accessible' : 'HTTP ' + response.statusCode);
      },
    );
    const timer = setTimeout(() => {
      request.destroy();
      finish('Connection timed out');
    }, 6000);
    function finish(status) {
      clearTimeout(timer);
      resolve(status);
    }
    request.on('error', () => finish('Connection failed'));
  });
}

function createMethods({ getClient, getKey, lookupRoute, story, postcode, check = probe }) {
  const sky = (fn) => (p) => {
    const client = getClient();
    if (!client)
      throw Object.assign(new Error('Cannot read private OpenSky credentials'), { statusCode: 401 });
    return fn(client, p);
  };
  return {
    async connections() {
      const client = getClient();
      let key;
      let access = 'Key unavailable';
      try {
        key = getKey();
      } catch {
        access = 'Key file unsafe or unreadable';
      }
      if (key) {
        try {
          access = await check(key);
        } catch {
          access = 'Connection failed';
        }
      }
      return {
        model,
        openai: !!key,
        access,
        opensky: client ? !!client.authenticated : 'error',
      };
    },
    lookupPostcode: (p) => postcode(p.postcode),
    lookupRoute: (p) => lookupRoute(p.callsign),
    story,
    getStates: sky((c, p) => c.states(p.bounds, p.extended !== false)),
    getFlights: sky((c, p) => c.flights(p.begin, p.end)),
    getAircraftFlights: sky((c, p) => c.aircraftFlights(p.icao24, p.begin, p.end)),
    getArrivals: sky((c, p) => c.arrivals(p.airport, p.begin, p.end)),
    getDepartures: sky((c, p) => c.departures(p.airport, p.begin, p.end)),
    getTrack: sky((c, p) => c.track(p.icao24, p.time)),
  };
}
module.exports = { createMethods };
