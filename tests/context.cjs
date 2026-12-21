'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Load each dashboard without main.js, a browser or any app globals.
function dashboard(name, environment = {}) {
  const filename = path.join(__dirname, '../app', name + '.js');
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), environment, { filename });
  return environment;
}

function testCatWatch() {
  const { createCatWatch } = dashboard('catwatch');
  const prefs = {};
  const buttons = [];
  let writes = 0;
  const cat = createCatWatch({ prefs, save: () => writes++ });
  cat.setup(
    (textContent, click) => {
      const button = { textContent, click, setAttribute() {} };
      buttons.push(button);
      return button;
    },
    () => {},
  );
  const [, , mode, voice] = buttons;
  assert.equal(voice.hidden, true);
  mode.click();
  assert.equal(prefs.catView, 'Cat chat');
  assert.equal(voice.hidden, false);
  voice.click();
  assert.equal(prefs.catVoice, true);
  assert.equal(writes, 2);
}

async function testPortrait() {
  const { createPortrait } = dashboard('portrait', {
    window: { matchMedia: () => ({ matches: false }) },
    document: {
      addEventListener() {},
      getElementById: () => ({ after() {}, addEventListener() {} }),
      createElement: () => ({ setAttribute() {} }),
    },
  });
  const flight = { callsign: 'BAW123' };
  const route = { origin: 'LHR', destination: 'EDI' };
  const events = [];
  const portrait = createPortrait({
    save: () => events.push('saved'),
    callService: async (method, { callsign }) => {
      events.push([method, callsign]);
      return route;
    },
    collect: (plane, trip) => events.push([plane, trip]),
    refreshRoute: (callsign) => events.push(callsign),
  });
  const place = {};
  portrait.pin(place, 'abc123');
  assert.equal(place.portrait.pin, 'abc123');
  await portrait.track([flight]);
  await portrait.track([flight]);
  assert.deepEqual(events, ['saved', ['lookupRoute', flight.callsign], [flight, route], flight.callsign]);
}

testCatWatch();
testPortrait().then(() => console.log('Isolated dashboard persistence, route cache and collection passed.'));
