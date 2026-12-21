'use strict';
// Exercise the real client with scripted responses. No network or quota needed.
const assert = require('node:assert/strict');
const https = require('node:https');
const { EventEmitter } = require('node:events');
const { createClient } = require('../service/com.ncoll.flightradarwebos.service/opensky');
const bounds = { lamin: 50, lomin: -1, lamax: 51, lomax: 0 };
const queue = [
  [200, { access_token: 'one', expires_in: 300 }],
  [401, {}],
  [200, { access_token: 'two', expires_in: 300 }],
  [
    200,
    { time: 101, states: [['abc111', 'BAW1', '', 100, 100, -0.4, 50.1], null] },
    { 'x-rate-limit-remaining': '10' },
  ],
  [429, {}, { 'retry-after': '120' }],
  [404, {}],
  [404, {}],
  [404, {}],
  [404, {}],
  [404, {}],
];
let count = 0;
https.request = (url, options, onResponse) => {
  const request = new EventEmitter();
  request.end = () => {
    const [statusCode, body, headers = {}] = queue.shift();
    count++;
    if (url.includes('/states/')) {
      assert.match(url, /extended=1/);
      assert.equal(
        options.headers.Authorization,
        headers.fixtureAnonymous ? undefined : count === 2 ? 'Bearer one' : 'Bearer two',
      );
    }
    const res = Object.assign(new EventEmitter(), { headers, statusCode, resume() {}, destroy() {} });
    onResponse(res);
    res.emit('data', Buffer.from(JSON.stringify(body)));
    res.emit('end');
    request.emit('close');
  };
  return request;
};
async function check() {
  const client = createClient({ clientId: 'fixture', clientSecret: 'fixture' });
  assert.throws(() => client.states({ ...bounds, lamax: 49 }));
  const [a, b] = await Promise.all([client.states(bounds), client.states(bounds)]);
  assert.equal(a, b);
  assert.equal(a.states.length, 1);
  assert.equal(a.remainingCredits, 10);
  assert.equal(a.authenticated, true);
  assert.ok(a.refreshMs >= 60000);
  await client.states(bounds);
  assert.equal(count, 4);
  for (let j = 1; j <= 2; j++) {
    await assert.rejects(
      client.states({ ...bounds, lamax: 51 + j }),
      (e) => e.statusCode === 429 && e.retryAfter >= 119,
    );
  }
  assert.equal(count, 5);
  assert.deepEqual(await client.flights(10, 11), []);
  assert.deepEqual(await client.aircraftFlights('abc111', 10, 11), []);
  assert.deepEqual(await client.arrivals('EGLL', 10, 11), []);
  assert.deepEqual(await client.departures('EGLL', 10, 11), []);
  assert.equal(await client.track('abc111'), null);
  assert.equal(queue.length, 0);
  queue.push([200, 'x'.repeat(8 * 1024 * 1024), { fixtureAnonymous: true }]);
  await assert.rejects(createClient().states(bounds), /response too large/);
  await require('./limits.cjs')(queue);
  console.log(
    'OpenSky client · validation, renewal, coalescing, caching, quota, cooldown and empty results passed',
  );
}
check().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
