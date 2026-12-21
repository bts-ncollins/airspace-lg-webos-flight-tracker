import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import contract from '../service/com.ncoll.flightradarwebos.service/methods.js';
import model from '../service/com.ncoll.flightradarwebos.service/model.js';
const methods = contract.createMethods({
  getClient: () => ({ authenticated: true, arrivals: (...args) => args, aircraftFlights: (...args) => args }),
  getKey: () => null,
});
assert.deepEqual(await methods.connections(), {
  model,
  opensky: true,
  openai: false,
  access: 'Key unavailable',
});
assert.deepEqual(methods.getArrivals({ airport: 'EGLL', begin: 1, end: 2 }), ['EGLL', 1, 2]);
assert.deepEqual(methods.getAircraftFlights({ icao24: 'abc123', begin: 1, end: 2 }), ['abc123', 1, 2]);
// An explicit account removal must never consult legacy credential files.
const entry = new URL('../service/com.ncoll.flightradarwebos.service/service.js', import.meta.url);
const realRequire = createRequire(entry);
const handlers = {};
let legacyReads = 0;
const legacy = () => {
  legacyReads++;
  throw Error('wrong owner');
};
const mocks = {
  'webos-service': class {
    activityManager = {};
    register(name, cb) {
      handlers[name] = cb;
    }
  },
  './vault': { load: () => ({ opensky: null, openai: null }) },
  './credentials': { readDevice: legacy, readOpenAI: legacy },
};
vm.runInNewContext(readFileSync(entry, 'utf8'), {
  process,
  require: (name) => mocks[name] ?? realRequire(name),
});
const ping = await new Promise((respond) => handlers.ping({ respond }));
assert.equal(ping.status, 'ok');
assert.equal(ping.authenticated, false);
assert.equal((await new Promise((respond) => handlers.connections({ respond }))).returnValue, true);
assert.equal(legacyReads, 0);
const unreadable = () => {
  throw Error('private fixture detail');
};
const broken = await contract.createMethods({ getClient: () => null, getKey: unreadable }).connections();
assert.deepEqual(broken, { model, openai: false, access: 'Key file unsafe or unreadable', opensky: 'error' });
const partial = await contract
  .createMethods({ getClient: () => ({ authenticated: true }), getKey: unreadable })
  .connections();
assert.deepEqual(partial, { ...broken, opensky: true });
const offline = await contract
  .createMethods({ getClient: () => ({ authenticated: false }), getKey: () => 'fixture', check: unreadable })
  .connections();
assert.deepEqual(offline, { model, opensky: false, openai: true, access: 'Connection failed' });
mocks['./vault'].load = unreadable;
vm.runInNewContext(readFileSync(entry, 'utf8'), {
  process,
  require: (name) => mocks[name] ?? realRequire(name),
});
const failure = await new Promise((respond) => handlers.connections({ respond }));
assert.equal(failure.returnValue, true);
assert.deepEqual(failure.data, broken);
assert.equal(legacyReads, 0);
// A successful reprovision restores both clients without a service restart.
mocks['./vault'].accept = () => ({ opensky: null, openai: null });
assert.equal((await new Promise((respond) => handlers.installAccount({ respond }))).returnValue, true);
const recovered = await new Promise((respond) => handlers.connections({ respond }));
assert.deepEqual(recovered.data, { model, opensky: false, openai: false, access: 'Key unavailable' });
assert.equal(legacyReads, 0);

// With no vault, an unsafe OpenSky file must not hide a working developer key.
mocks['./vault'].load = () => null;
mocks['./credentials'].readOpenAI = () => 'fixture';
mocks['./methods'] = {
  createMethods: (options) => contract.createMethods({ ...options, check: async () => 'Model accessible' }),
};
vm.runInNewContext(readFileSync(entry, 'utf8'), {
  process,
  require: (name) => mocks[name] ?? realRequire(name),
});
const separate = await new Promise((respond) => handlers.connections({ respond }));
assert.deepEqual(separate.data, { model, opensky: 'error', openai: true, access: 'Model accessible' });
assert.equal(legacyReads, 1);
const browser = await chromium.launch({ channel: process.env.AIRSPACE_BROWSER || 'msedge', headless: true });
try {
  const page = await browser.newPage();
  await page.goto(new URL('../app/index.html', import.meta.url).href);
  const checks = await page.evaluate(async () => {
    const original = Storage.prototype.setItem;
    localStorage.setItem(AppStorage.stories, 'old');
    Storage.prototype.setItem = function (k, v) {
      if (localStorage.getItem(AppStorage.stories)) throw new DOMException('full', 'QuotaExceededError');
      original.call(this, k, v);
    };
    const recovered = save() && !localStorage.getItem(AppStorage.stories);
    Storage.prototype.setItem = () => {
      throw new DOMException('disabled', 'SecurityError');
    };
    const warned = !save() && !!document.querySelector('#storage-warning');
    Storage.prototype.setItem = original;
    save();
    prefs.live = true;
    for (let i = 0; i < 403; i++)
      Journal.collect({ callsign: 'BAW117', id: 'foo' }, { destination: 'D' + i });
    const cards = JSON.parse(localStorage.getItem('airspace-cards') || '[]');
    prefs.live = false;
    let calls = 0;
    callService = async () => {
      calls++;
      throw Object.assign(new Error('slow down'), { status: 429, retryAfter: 120 });
    };
    await Journal.quizDeck([]).catch(() => {});
    await Journal.quizDeck([]).catch(() => {});
    const reachable = new Set([0]);
    for (const i of reachable) for (const key of [37, 38, 39, 40]) reachable.add(galleryStep(i, key, 11));
    return { recovered, warned, cards: cards.length, calls, reachable: reachable.size };
  });
  assert.deepEqual(checks, { recovered: true, warned: true, cards: 400, calls: 1, reachable: 12 });
  await page.reload();
  assert.ok(await page.evaluate(() => prefs.storyBlockedUntil > Date.now()));
  const diagnostics = (status) =>
    page.evaluate(async (result) => {
      callService = async () => result;
      await connections();
      return $('options').textContent;
    }, status);
  const message = await diagnostics(broken);
  assert.match(message, /TV service · Connected/);
  assert.match(message, /OpenSky · Credential error/);
  assert.match(message, /OpenAI · Key file unsafe or unreadable/);
  assert.match(await diagnostics(partial), /OpenSky · Account configured/);
  assert.match(await diagnostics(offline), /OpenSky · Anonymous/);
  console.log('Connections credential and model probe diagnostics passed');
  console.log('Quota recovery, save warning, album cap, back-off, shared methods and odd gallery passed');
} finally {
  await browser.close();
}
