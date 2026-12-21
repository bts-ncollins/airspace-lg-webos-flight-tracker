'use strict';
const assert = require('node:assert/strict');
const { createLookup } = require('../service/com.ncoll.flightradarwebos.service/routes');

async function run() {
  let time = 0;
  let requests = 0;
  const blank = { origin: '', destination: '', flightNumber: '', city: '', country: '' };
  const flight = {
    callsign_icao: 'BAW117',
    callsign_iata: 'BA117',
    airline: { name: 'British Airways' },
    origin: { iata_code: 'LHR', municipality: 'London', name: 'London Heathrow Airport' },
    destination: { iata_code: 'JFK', municipality: 'New York', country_name: 'United States' },
  };
  let response = { status: 200, data: { response: { flightroute: flight } } };
  const lookup = createLookup(
    async () => {
      requests++;
      return response;
    },
    () => time,
  );
  for (const invalid of [null, 'G-TEST', 'random', '123456', 'BAW117/other']) {
    assert.deepEqual(await lookup(invalid), blank);
  }
  const [a, b] = await Promise.all([lookup(' baw117 '), lookup('BAW117')]);
  assert.deepEqual(a, {
    airline: 'British Airways',
    originCity: 'London',
    originAirport: 'London Heathrow Airport',
    destinationAirport: '',
    origin: 'LHR',
    destination: 'JFK',
    flightNumber: 'BA117',
    city: 'New York',
    country: 'United States',
  });
  assert.deepEqual(b, a);
  assert.deepEqual(await lookup('BAW117'), a);
  assert.equal(requests, 1);
  assert.deepEqual(await lookup('BAW118'), blank);
  time += 3600001;
  flight.callsign_iata = null;
  assert.deepEqual(await lookup('BAW117'), { ...a, flightNumber: '' });
  response = { status: 429, retry: 600 };
  assert.deepEqual(await lookup('BAW119'), blank);
  time += 500000;
  assert.deepEqual(await lookup('BAW120'), blank);
  assert.equal(requests, 4);
  time += 100001;
  response = { status: 404 };
  assert.deepEqual(await lookup('BAW120'), blank);
  assert.deepEqual(await lookup('BAW120'), blank);
  assert.equal(requests, 5);
  console.log('Route lookup · matching, missing fields, coalescing, expiry and cooldown passed');
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
