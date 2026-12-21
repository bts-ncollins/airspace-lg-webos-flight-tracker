'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createLimits } = require('../service/com.ncoll.flightradarwebos.service/limits');
const { createStory } = require('../service/com.ncoll.flightradarwebos.service/stories');
const { createLookup } = require('../service/com.ncoll.flightradarwebos.service/routes');
const { createClient } = require('../service/com.ncoll.flightradarwebos.service/opensky');

module.exports = async function restartLimits(queue) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'airspace-limits-'));
  // Windows has no POSIX ownership or mode bits. Exercise real file replacement
  // with just those metadata fields supplied by a simulated webOS filesystem.
  const io = Object.create(fs);
  io.lstatSync = (file) => {
    const s = fs.lstatSync(file);
    s.mode = (s.mode & ~0o777) | (s.isDirectory() ? 0o700 : 0o600);
    s.uid = 7;
    return s;
  };
  const reboot = () => createLimits(directory, io, 7);
  try {
    let clock = Date.now(),
      sent = 0;
    const now = () => clock;
    const story = () =>
      createStory({
        limits: reboot(),
        now,
        getKey: () => 'test-key',
        send: async () => {
          sent++;
          throw Object.assign(new Error('fixture'), { statusCode: 429, retryAfter: 180, storyError: true });
        },
      });
    const run = () => story()({ type: 'B77W' });
    await assert.rejects(run(), { statusCode: 429 });
    clock += 65000;
    await assert.rejects(run(), { statusCode: 429, retryAfter: 115 });
    assert.equal(sent, 1);
    clock += 180000;
    const limits = reboot();
    limits.get('stories').starts = Array(499).fill(clock - 90000);
    limits.save();
    await assert.rejects(run(), { statusCode: 429 });
    assert.equal(sent, 2);
    clock += 181000;
    await assert.rejects(run(), { statusCode: 429 });
    assert.equal(sent, 2);
    let routes = 0;
    const lookup = () =>
      createLookup(
        async () => {
          routes++;
          return { status: 429, retry: 350 };
        },
        now,
        reboot(),
      )('BAW117');
    await lookup();
    clock += 65000;
    await lookup();
    assert.equal(routes, 1);
    clock += 350000;
    await lookup();
    assert.equal(routes, 2);
    queue.push([429, {}, { 'retry-after': '400' }]);
    const flights = () =>
      createClient({ limits: reboot(), clientId: 'fixture', clientSecret: 'fixture' }).flights(10, 11);
    await assert.rejects(flights(), { statusCode: 429 });
    await assert.rejects(flights(), { statusCode: 429 });
    assert.ok(reboot().get('auth').until > Date.now());
    const expired = reboot();
    expired.get('auth').until = 0;
    expired.save();
    queue.push([200, { access_token: 'test-token', expires_in: 120 }], [429, {}, { 'retry-after': '120' }]);
    await assert.rejects(flights(), { statusCode: 429 });
    await assert.rejects(flights(), { statusCode: 429 });
    assert.ok(reboot().get('flights').until > Date.now());
    assert.equal(queue.length, 0);
    const file = path.join(directory, 'limits.json');
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /BAW|B77W|test-key|fixture|test-token/);
    const original = fs.readFileSync(file, 'utf8');
    clock += 86400000;
    io.renameSync = () => {
      throw Error('full');
    };
    await assert.rejects(run(), /Cannot save request limits/);
    assert.equal(sent, 2);
    assert.equal(fs.readFileSync(file, 'utf8'), original);
    fs.writeFileSync(file, '{');
    await assert.rejects(run(), { statusCode: 507 });
    assert.equal(fs.readFileSync(file, 'utf8'), '{');
    io.renameSync = fs.renameSync;
    clock = Date.now();
    await assert.rejects(run(), { statusCode: 429 });
    assert.equal(sent, 2);
    assert.equal(fs.readFileSync(file + '.bad', 'utf8'), '{');
    const held = reboot();
    assert.ok(held.get('states').until >= clock + 900000);
    assert.ok(held.get('stories').until >= clock + 86400000);
    assert.equal(reboot().get('stories').until, held.get('stories').until);
    clock += 86401000;
    held.get('stories').starts = Array(100).fill(clock - 90000);
    held.save();
    await assert.rejects(story()({ type: 'B77W', unattended: true }), { statusCode: 409 });
    assert.equal(sent, 2);
    await assert.rejects(run(), { statusCode: 429 });
    assert.equal(sent, 3);
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(saved.version, 1);
    fs.writeFileSync(file, JSON.stringify(saved.data));
    assert.equal(reboot().get('stories').starts.length, 101);
    fs.writeFileSync(file, 'x'.repeat(16385));
    assert.ok(reboot().get('stories').until > Date.now());
    fs.writeFileSync(file, JSON.stringify(saved));
    io.fsyncSync = () => {
      throw Error('flush failed');
    };
    assert.throws(() => held.save(), { statusCode: 507 });
    assert.equal(reboot().get('stories').starts.length, 101);
    // Start with a clean window, then lose storage after dispatch but before the 429 save.
    fs.unlinkSync(file);
    io.fsyncSync = fs.fsyncSync;
    const shared = reboot();
    const paid = createStory({
      limits: shared,
      getKey: () => 'fixture',
      send: async () => {
        io.fsyncSync = () => {
          throw Error('disk full');
        };
        throw Object.assign(Error('busy'), { statusCode: 429, retryAfter: 90 });
      },
    });
    await assert.rejects(paid({ type: 'B77W' }), { statusCode: 507 });
    const radar = (store) =>
      createClient({ limits: store }).states({ lamin: 50, lomin: -1, lamax: 51, lomax: 0 });
    queue.push([200, { time: 123, states: [] }, { fixtureAnonymous: true, 'x-rate-limit-remaining': '0' }]);
    assert.equal((await radar(shared)).time, 123);
    await assert.rejects(radar(shared), { statusCode: 429 });
    const route = createLookup(async () => ({ status: 429, retry: 120 }), Date.now, shared);
    await route('BAW117');
    assert.ok(shared.get('routes').until > Date.now());
    assert.throws(() => shared.get('stories'), { statusCode: 507 });
    io.fsyncSync = fs.fsyncSync;
    assert.ok(shared.get('stories').until > Date.now());
    assert.ok(reboot().get('states').until > Date.now());
    fs.writeFileSync(file, '{');
    io.renameSync = () => {
      throw Error('read only');
    };
    const broken = reboot();
    queue.push([200, { time: 124, states: [] }, { fixtureAnonymous: true }]);
    assert.equal((await radar(broken)).time, 124);
    assert.throws(() => broken.get('stories'), { statusCode: 507 });
    assert.equal(fs.readFileSync(file, 'utf8'), '{');
    console.log(
      'Request limits across restarts, failed attempts, private state and atomic write failures passed',
    );
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
};
