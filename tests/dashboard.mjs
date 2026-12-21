import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: process.env.AIRSPACE_BROWSER || 'msedge', headless: true });
try {
  const page = await browser.newPage({
    timezoneId: 'America/Los_Angeles',
    viewport: { width: 1920, height: 1080 },
  });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const read = (fn) => page.evaluate(fn);
  async function keys(...list) {
    for (const k of list) await page.keyboard.press(k);
  }
  const capture = async (name) => {
    if (process.env.AIRSPACE_CAPTURE) await page.screenshot({ path: 'dist/' + name + '.png' });
  };
  await page.goto(new URL('../app/index.html', import.meta.url).href);
  assert.deepEqual(errors, []);
  assert.equal(await read(() => visible.length), 9);
  assert.equal(await read(() => Portrait.idleMs(home)), 120000);
  const dates = await read(() => {
    const transitions = [
      '2026-03-29T00:59:59Z',
      '2026-03-29T01:00:00Z',
      '2026-10-25T00:59:59Z',
      '2026-10-25T01:00:00Z',
    ];
    const summer = Date.parse('2026-07-01T23:30:00Z');
    const card = document.createElement('div');
    Itinerary.display(card, {
      origin: 'LHR',
      destination: 'JFK',
      departure: summer,
      arrival: summer + 8 * 3600000,
    });
    return {
      clocks: transitions.map((s) => UKTime.seconds(Date.parse(s))),
      day: UKTime.day(summer),
      hour: UKTime.hour(summer),
      departure: card.children[6].textContent,
      windows: ['2026-03-30', '2026-07-02', '2026-10-26'].map((d) => {
        const spans = UKTime.replay(Date.parse(d + 'T10:00:00Z'));
        return spans.map(([a, b]) => [
          UKTime.clock(a * 1000),
          UKTime.clock((b + 1) * 1000),
          (b + 1 - a) / 3600,
        ]);
      }),
    };
  });
  assert.deepEqual(dates, {
    clocks: ['00:59:59 GMT', '02:00:00 BST', '01:59:59 BST', '01:00:00 GMT'],
    day: '2026-7-2',
    hour: 0,
    departure: '2 Jul, 00:30 BST',
    windows: [
      [['00:00 GMT', '00:00 BST', 47]],
      [['00:00 BST', '00:00 BST', 48]],
      [
        ['00:00 BST', '00:00 BST', 24],
        ['00:00 BST', '00:00 GMT', 25],
      ],
    ],
  });
  const geometry = await read(() => {
    const place = { lat: 51, lon: 0, radius: 25 };
    const b = boundsFor(place);
    const now = 100;
    const report = [
      'abc123',
      'FLT7 ',
      '',
      now,
      now,
      0,
      51.05,
      1000,
      false,
      100,
      180,
      -2,
      null,
      1100,
      '0123',
      false,
      0,
    ];
    const snap = decodeTraffic(
      {
        time: now,
        states: [report, null, [...report.slice(0, 5), null, 51], ['aaa222', 'old', '', 1, 1, 0, 51]],
        metadata: { abc123: { type: 'A320', registration: 'EXAMPLE' } },
      },
      place,
    );
    const f = snap.aircraft[0];
    const second = decodeTraffic(
      { time: 115, states: [['abc123', 'FLT7', '', 115, 115, 0, 51.01, 1000, false, 100, 180]] },
      place,
      [f],
    ).aircraft[0];
    return [
      [0, 45, 90, 135, 180, 225, 270, 315, 337.5, 22.5].map(sectorOf),
      [
        [52, 0],
        [51, 1],
        [50, 0],
        [51, -1],
      ].map((p) => sectorOf(relativePosition(place, ...p).bearing)),
      Math.round(relativePosition(place, b.lamax, 0).distance),
      snap.aircraft.length,
      f.type,
      f.alt,
      f.speed,
      [f.verticalFpm, f.baroFt, f.geoFt, f.squawk, f.source],
      estimate(f, 115).distance === estimate(f, 120).distance,
      second.trail.length,
      second.overhead,
      second.approaching,
      Fleet.describe({ type: 'A320', callsign: 'BAW71' }).inferred,
    ];
  });
  assert.deepEqual(geometry, [
    [0, 1, 2, 3, 4, 5, 6, 7, 0, 1],
    [0, 2, 4, 6],
    25,
    1,
    'A320',
    3281,
    194,
    [-394, 3281, 3609, '0123', 'ADS-B'],
    true,
    1,
    true,
    true,
    true,
  ]);
  await capture('radar');
  assert.match(await read(() => $('routeLine').textContent), /London → Vancouver/);
  assert.equal(
    await read(
      () =>
        $('callsign').textContent.includes(visible[0].name) &&
        $('airline').textContent === 'British Airways' &&
        $('board').firstChild.textContent.includes('London → Vancouver') &&
        $('board').children[1].textContent.includes('Route unavailable') &&
        $('vector').textContent.includes('Bearing') &&
        $('profile').dataset.key.startsWith(visible[0].id),
    ),
    true,
  );
  await read(() => {
    window.realService = callService;
    prefs.storyCompletions = Array(49).fill(Date.now());
    callService = async (method, p) => {
      if (!p.deck) throw Error('Unexpected request');
      window.firstDeck = p.deck;
      return {
        cards: p.deck.map(({ topic }) => ({
          question: 'New ' + topic + ' question?',
          answer: 'Yes',
          others: ['No', 'Perhaps'],
          fact: 'Explanation',
        })),
      };
    };
  });
  await keys('g', 'ArrowDown', 'ArrowRight', 'Enter');
  assert.equal(await read(() => $('family').className), 'quiz');
  await capture('quiz');
  await keys('g');
  assert.equal(await read(() => document.activeElement.getAttribute('aria-pressed')), 'true');
  await keys('ArrowDown', 'Escape');
  assert.equal(await read(() => Family.mode), 'quiz');
  await keys('Enter');
  await keys('Enter');
  assert.match(await page.locator('#family .play button').first().innerText(), /Next flight/i);
  assert.equal(await read(() => prefs.storyCompletions.length), 50);
  assert.equal(await read(() => window.firstDeck.some((c) => c.topic === 'Overhead')), false);
  await read(() => {
    window.beforeQuiz = window.realService;
    window.packCalls = 0;
    callService = async (method, p) => {
      if (method !== 'story' || !p.quiz || p.quiz.flight) throw Error('Unexpected quiz data');
      window.packCalls++;
      return {
        explanation: 'Explanation',
        bonus: [
          { question: 'One?', answer: 'Yes' },
          { question: 'Two?', answer: 'No' },
        ],
      };
    };
  });
  await keys('ArrowRight', 'Enter');
  assert.equal(await page.locator('#family .play button').nth(1).innerText(), 'Bonus 1');
  await keys('ArrowRight', 'Enter', 'Enter', 'Enter', 'Enter', 'Enter');
  assert.equal(await read(() => window.packCalls), 1);
  await keys('ArrowLeft', 'Enter');
  assert.equal(await page.locator('#family').getAttribute('aria-label'), 'New World question?');
  await read(() => {
    callService = window.beforeQuiz;
    prefs.storyCompletions = [];
    save();
  });
  await keys('Escape', 'g', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  assert.equal(await read(() => $('family').className), 'cats');
  await keys('Enter');
  await capture('cats');
  const catChecks = await read(() => {
    const deck = Array.from({ length: 31 }, () => CatChat.next());
    const next = CatChat.next();
    const g = document.createElement('canvas').getContext('2d');
    let labels = [];
    g.fillText = (s) => labels.push(s);
    const renderLabels = (f, small = false) => {
      labels = [];
      Lookout.paint(g, f, 1000, -1, small);
      return labels.join(' ');
    };
    return {
      unique: new Set(deck.map((s) => JSON.stringify(s))).size,
      complete: deck.filter((s) => s?.length === 4 && s.every((line) => line.trim())).length,
      repeat: deck.at(-1) === next,
      flight: renderLabels(visible[0]),
      blank: renderLabels(visible[0], true),
      missing: renderLabels({ ...visible[0], callsign: '', route: {} }),
      partial: renderLabels({ ...visible[0], route: { originCity: 'Cardiff', airline: 'Example Air' } }),
    };
  });
  assert.equal(catChecks.unique, 31);
  assert.equal(catChecks.complete, 30);
  assert.equal(catChecks.repeat, false);
  assert.match(
    catChecks.flight,
    /London → Vancouver.*British Airways.*BA87.*BAW87.*4,400 ft.*217 mph.*4.2 mi/,
  );
  assert.equal(catChecks.blank, '');
  assert.match(catChecks.missing, /Route unavailable.*Callsign unavailable/);
  assert.match(catChecks.partial, /Cardiff → Unknown.*Example Air/);
  await keys('ArrowDown', 'ArrowDown', 'Enter');
  assert.equal(await read(() => document.activeElement.textContent), 'Treat');
  await keys('ArrowDown');
  await read(() => {
    prefs.reduced = true;
  });
  await keys('Enter', 'Enter');
  assert.equal(await read(() => prefs.yarnBest), 1);
  await keys('ArrowDown', 'Enter');
  assert.equal(await read(() => prefs.catView), 'Cat chat');
  await capture('cat-chat');
  await keys('Enter');
  assert.equal(await read(() => prefs.catView), 'Art only');
  await keys('Enter', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp');
  await read(() => {
    prefs.reduced = false;
    save();
  });
  await keys('ArrowRight', 'ArrowDown', 'Enter', 'g', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter');
  assert.equal(await read(() => Family.mode), 'terrace');
  await read(() => terraceArt.decode());
  await capture('terrace');
  assert.equal(
    await read(() => {
      const original = drawRadar;
      let paints = 0;
      try {
        drawRadar = () => paints++;
        render();
        return paints;
      } finally {
        drawRadar = original;
      }
    }),
    0,
  );
  await page.mouse.move(900, 500);
  await read(() => $('family').classList.add('noTools'));
  await page.mouse.wheel(0, 80);
  await page.waitForFunction(() => !$('family').classList.contains('noTools'), null, { timeout: 3000 });
  await keys('ArrowUp');
  const stillDraws = await read(async () => {
    const ctx = document.querySelector('#family canvas').getContext('2d');
    let count = 0;
    const original = ctx.drawImage;
    ctx.drawImage = function (image, ...args) {
      if (image === terraceArt) count++;
      return original.call(this, image, ...args);
    };
    prefs.reduced = true;
    const next = document.querySelectorAll('#family .play button')[1];
    next.click();
    await new Promise((resolve) => setTimeout(resolve, 300));
    const atRest = count;
    next.click();
    const afterStep = count;
    ctx.drawImage = original;
    prefs.reduced = false;
    next.click();
    return [atRest, afterStep];
  });
  assert.deepEqual(stillDraws, [1, 2]);
  await keys('Enter');
  assert.equal(await read(() => Object.keys(stations).length), 7714);
  assert.equal(await read(() => departureMs), 9000);
  assert.equal(await page.locator('#family button.scenic').count(), 13);
  assert.ok(
    await read(() => document.querySelector('#family .play').getBoundingClientRect().bottom < innerHeight),
  );
  await capture('airport-picker');
  await read(() => {
    const ctx = document.querySelector('#family canvas').getContext('2d');
    const original = ctx.drawImage;
    ctx.drawImage = function (image, ...args) {
      original.call(this, image, ...args);
      if (image === terraceArt) window.lastRunway = image.currentSrc;
    };
  });
  for (const code of [
    'LHR',
    'CWL',
    'CDG',
    'JFK',
    'AMS',
    'MAN',
    'EDI',
    'MAD',
    'LGW',
    'DXB',
    'DUB',
    'PVK',
    'BHX',
  ]) {
    const input = page.locator('#family input');
    if (code === 'PVK') {
      await input.fill('Preveza');
      assert.match(await page.locator('#family .play button').first().innerText(), /PVK.*Preveza/);
    }
    await input.fill(code);
    const first = page.locator('#family .play button').first();
    assert.ok((await first.textContent()).startsWith(code));
    const bespoke = code !== 'BHX';
    assert.equal(await first.evaluate((b) => b.classList.contains('scenic')), bespoke);
    await keys('ArrowDown', 'Enter');
    await read(() => terraceArt.decode());
    assert.equal(
      await read(() => terraceArt.getAttribute('src')),
      bespoke ? 'runways/' + code + '.jpg' : 'terrace.png',
    );
    // Decode can finish before the next 30 fps paint.
    await page.waitForFunction(() => window.lastRunway === terraceArt.src, null, { timeout: 3000 });
    if (['LGW', 'DXB', 'DUB', 'PVK'].includes(code)) await capture('runway-' + code);
    await keys('Enter');
  }
  await read(() => {
    delete document.querySelector('#family canvas').getContext('2d').drawImage;
  });
  await keys('ArrowUp');
  await page.locator('#family input').fill('BRS');
  await keys('ArrowDown', 'Enter');
  assert.equal(await read(() => prefs.terraceAirport), 'EGGD');
  await read(() => terraceArt.decode());
  assert.equal(await read(() => terraceArt.getAttribute('src')), 'runways/BRS.jpg');
  await keys('ArrowDown', 'ArrowDown', 'Enter');
  assert.equal(await read(() => $('family').classList.contains('artOnly')), true);
  await keys('Enter', 'g');
  assert.doesNotMatch(await page.locator('#options').innerText(), /Ask the Sky/);
  await keys('Escape');
  assert.equal(await read(() => Family.mode), 'terrace');
  await keys('r');
  assert.equal(await read(() => !Journal.active && !Family.active && prefs.view === 'radar'), true);
  await read(() => Family.open('bedtime'));
  await capture('bedtime');
  assert.match(await page.locator('#family').getAttribute('aria-label'), /Aristotle.*notebook/);
  await keys('ArrowRight');
  assert.match(await page.locator('#family').getAttribute('aria-label'), /Primrose/);
  await keys('Enter');
  assert.equal(await read(() => document.activeElement.textContent), 'Play');
  await keys('Escape');
  await read(() => {
    const now = new Date();
    home.observations = {
      day: UKTime.day(now),
      ids: { abc: 1, def: 1 },
      hours: Array.from({ length: 24 }, (_, i) => (i === 17 ? 2 : 0)),
      first: { name: 'BAW117', time: '17:04' },
      high: { name: 'VIR12', alt: 34000 },
      closest: { name: 'BAW117', distance: 1.4 },
    };
    Family.open('bedtime');
  });
  assert.match(await page.locator('#family').getAttribute('aria-label'), /2 aircraft/);
  await keys('ArrowRight', 'ArrowRight');
  assert.match(await page.locator('#family').getAttribute('aria-label'), /1.4 mi/);
  await capture('bulletin');
  await keys('ArrowRight');
  assert.match(await page.locator('#family').getAttribute('aria-label'), /34,000 ft/);
  await keys('ArrowRight');
  assert.match(await page.locator('#family').getAttribute('aria-label'), /17:00/);
  await keys('Escape');
  await read(() => {
    delete home.observations;
  });
  await read(() => Family.open('atlas'));
  await capture('atlas');
  await keys('Enter');
  assert.equal(await read(() => Journal.active), true);
  await keys('Escape');
  await read(() => Journal.open('ask'));
  await keys('ArrowDown', 'Enter');
  assert.match(await read(() => document.querySelector('#journal p').textContent), /Wings/);
  await capture('ask');
  await keys('Escape');
  await page.locator('#board button').first().click();
  assert.equal(await read(() => dialog.open && $('title').textContent === 'BAW87'), true);
  await page.locator('#close').click();
  await page.mouse.wheel(0, 100);
  await page.waitForFunction(() => selected === 'G-TEST');
  await keys('ArrowUp');
  await keys('ArrowDown', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter');
  assert.equal(await read(() => Portrait.selectedId()), 'G-TEST');
  await keys('ArrowRight', 'ArrowUp', 'ArrowDown', 'Escape');
  assert.equal(await read(() => selected), 'VIR12');
  await keys('g');
  await capture('gallery');
  const seen = new Set();
  for (let i = 0; i < 11; i++) {
    const focus = await read(() => {
      const a = document.activeElement,
        rect = a.getBoundingClientRect();
      return [
        a.textContent,
        rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,
      ];
    });
    assert.ok(focus[1], focus[0]);
    seen.add(focus[0]);
    if (i === 4) await keys('ArrowRight', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp');
    else if (i !== 10) await keys('ArrowDown');
  }
  assert.equal(seen.size, 11);
  await keys('Escape', 'g');
  await keys('ArrowDown', 'Enter');
  assert.equal(await read(() => prefs.view), 'portrait');
  await capture('portrait');
  await keys('ArrowUp');
  await capture('passing');
  await keys('ArrowUp');
  await capture('tails');
  await keys('b', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  assert.equal(await read(() => Portrait.editing), true);
  await capture('settings');
  await keys(...Array(9).fill('ArrowDown'), 'ArrowRight', 'g');
  assert.equal(
    await read(() => JSON.parse(localStorage.getItem('airspace-v1')).places[prefs.index].portrait.sky),
    'Frost',
  );
  await keys('b', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowRight');
  assert.equal(
    await page
      .locator('.portrait-rows button')
      .filter({ hasText: 'Sky artwork' })
      .locator('span')
      .innerText(),
    'Frost',
  );
  await keys('ArrowLeft', ...Array(9).fill('ArrowDown'), 'ArrowLeft', 'g');
  assert.equal(await read(() => home.portrait.sky), 'Moon chase');
  await keys('b', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  await keys('ArrowRight', 'ArrowDown', 'ArrowRight', 'Escape');
  assert.equal(await read(() => Portrait.idleMs(home)), 120000);
  await keys('g', 'ArrowDown', 'Enter');
  assert.equal(
    await read(() => ambient && getComputedStyle(document.querySelector('footer')).visibility === 'hidden'),
    true,
  );
  await capture('ambient');
  const skyStats = await read(() => {
    const paper = $('paper-plane');
    const anim = paper.getAnimations()[0];
    if (Number(paper.style.fillOpacity) !== 0.7) throw Error('Glider ignored Ambient brightness');
    const pixels = new Uint32Array($('portrait').getContext('2d').getImageData(0, 0, 1920, 1080).data.buffer);
    let black = 0;
    for (const pixel of pixels) if (pixel === 0xff000000) black++;
    anim.pause();
    const points = [2000, 9000, 16000].map((t) => {
      anim.currentTime = t;
      const box = paper.getBoundingClientRect();
      return [box.x, box.y, box.width];
    });
    anim.play();
    return { black: black / pixels.length, points };
  });
  assert.ok(skyStats.black > 0.75);
  assert.ok(skyStats.points.every(([x, y, w]) => x > 0 && y > 0 && w > 10));
  assert.ok(new Set(skyStats.points.map((p) => Math.round(p[0]))).size === 3);
  console.log('Six-aircraft Ambient black canvas pixels', (skyStats.black * 100).toFixed(1) + '%');
  assert.match(await read(() => $('portrait').getAttribute('aria-label')), /Airbus A350-1000/);
  await keys('Enter');
  assert.equal(await read(() => Journal.active && ambient), true);
  await read(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.animationName === 'unfold')
        .map((a) => a.finished),
    ),
  );
  await capture('drawer');
  await keys('Escape');
  await read(() => {
    prefs.reduced = true;
  });
  await keys('Enter');
  assert.equal(await read(() => getComputedStyle($('journal')).animationName), 'none');
  await page.mouse.move(1600, 580);
  await page.mouse.wheel(0, 110);
  await page.waitForFunction(
    () => document.querySelector('#journal .storyIndex span').textContent.startsWith('2 /'),
    null,
    { timeout: 3000 },
  );
  await read(() => {
    prefs.reduced = false;
  });
  await keys('Enter');
  assert.equal(await read(() => document.querySelector('#journal').classList.contains('postcard')), true);
  await keys('Escape');
  assert.equal(await read(() => !Journal.active && ambient), true);
  await keys('ArrowUp', 'g', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  assert.equal(await read(() => Journal.active && $('journalTitle').textContent === 'Postcards'), true);
  await capture('postcards');
  const artwork = await read(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 180;
    const tiles = new Set();
    const ctx = canvas.getContext('2d');
    const draw = ctx.drawImage.bind(ctx);
    ctx.drawImage = (image, x, y, ...rest) => {
      tiles.add([image.src, x, y].join('/'));
      draw(image, x, y, ...rest);
    };
    for (const sheet of ['britain', 'central', 'west', 'south', 'extra', 'sun']) {
      const im = new Image();
      im.src = 'postcards/' + sheet + '.png';
      await im.decode();
      if (!im.naturalWidth) throw Error('Missing artwork');
    }
    const codes =
      'BHX MAN LPL NCL LGW CPT PRG BUD VIE KRK CGN MXP TLS MAD SUF TRF YVR AMS ATH RHO MLA AGP LCA ZAD CIA STN CWL BRS DUB EDI RAK DXB LIS BCN PMI TFS'.split(
        ' ',
      );
    for (const destination of codes) {
      const before = tiles.size;
      const card = { destination, date: 0 };
      if (!Cards.title(card) || Cards.title(card) === destination) throw Error(destination);
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error(destination)), 3000);
        const check = () => {
          clearTimeout(timer);
          Cards.draw(canvas, card);
          resolve();
        };
        Cards.draw(canvas, card, check);
        if (tiles.size > before) {
          clearTimeout(timer);
          resolve();
        }
      });
    }
    return tiles.size;
  });
  assert.equal(artwork, 36);
  const postcardText = await page.locator('#journal .itinerary').innerText();
  assert.match(postcardText, /Airbus A350-1000/);
  assert.match(postcardText, /Airport time/);
  assert.match(postcardText, /UK time/);
  assert.deepEqual(
    await read(() => {
      const t = Date.UTC(2026, 6, 1, 23, 30);
      const f = { latitude: 51.5, longitude: -3.2, speed: 460, alt: 30000, time: t / 1000, id: 'abc123' };
      const route = { origin: 'LHR', destination: 'JFK' };
      const times = Itinerary.snapshot(f, route);
      const card = { ...route, ...times, callsign: 'BAW117' };
      const track = {
        icao24: 'abc123',
        callsign: 'BAW117',
        path: [
          [t / 1000 - 1500, 51.47, -0.45, 25, 270, true],
          [t / 1000 - 1440, 51.47, -0.46, 80, 270, false],
        ],
      };
      return [
        Itinerary.local(t, airports.LHR[2]),
        Itinerary.local(t, airports.JFK[2]),
        Itinerary.local(Date.UTC(2026, 0, 1, 23, 30), 'Europe/London'),
        times.departure < t && times.arrival > t,
        Itinerary.takeoff(track, card) === t - 1440000,
        !Itinerary.takeoff({ ...track, path: track.path.slice(1) }, card),
        !Itinerary.takeoff({ ...track, callsign: 'BAW118' }, card),
        !Itinerary.snapshot({ ...f, latitude: -33 }, route).arrival,
        Itinerary.local(undefined, 'Europe/London'),
      ];
    }),
    ['2 Jul, 00:30', '1 Jul, 19:30', '1 Jan, 23:30', true, true, true, true, true, '—'],
  );
  await keys('ArrowRight', 'Enter');
  assert.equal(await read(() => $('journalTitle').textContent === 'Storyteller'), true);
  await capture('story');
  await keys('Escape', 'g', 'ArrowDown', 'ArrowDown', 'Enter');
  assert.equal(await read(() => $('journalTitle').textContent === 'Storyteller'), true);
  await keys('Escape');
  await read(() => enterAmbient());
  const label = await read(() => $('portrait').getAttribute('aria-label'));
  assert.match(label, /BA87.*LHR → YVR.*4,400 ft.*217 mph.*4\.2 mi.*G-TEST.*VS12.*EK4.*KL66.*U2241/);
  assert.ok(!label.includes('FR72'));
  await keys(
    'ArrowLeft',
    'b',
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
    'Enter',
    'ArrowRight',
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
    'ArrowLeft',
    'g',
  );
  assert.equal(await read(() => home.portrait.limit), 5);
  await keys(
    'b',
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
    'Enter',
    'ArrowRight',
    'ArrowRight',
    'ArrowDown',
    'ArrowDown',
    'Enter',
    'g',
  );
  await read(() => enterAmbient());
  const filtered = await read(() => $('portrait').getAttribute('aria-label'));
  assert.ok(filtered.includes('To YVR') && !filtered.includes('LHR →') && !filtered.includes('U2241'));

  await keys('ArrowLeft', 'r', 'b', 'ArrowDown', 'Enter', 'ArrowRight', 'Enter', 'g');
  assert.equal(await read(() => home.sectors[1]), false);
  await keys(
    'b',
    'ArrowDown',
    'ArrowDown',
    'Enter',
    'ArrowDown',
    'ArrowDown',
    'Enter',
    'ArrowUp',
    'ArrowUp',
    'ArrowUp',
    'ArrowUp',
    'Enter',
  );
  assert.equal(await read(() => home.filters.ground), true);
  await keys('y');
  await read(() => document.querySelector('#options button:last-child').click());
  await page.reload();
  assert.equal(
    await read(() => prefs.startup === prefs.index && home.filters.ground && !home.sectors[1]),
    true,
  );
  await read(() => {
    home.sectors.fill(false);
    enterAmbient();
  });
  assert.equal(
    await read(() => {
      const pixels = document.getElementById('portrait').getContext('2d').getImageData(0, 0, 1920, 1080).data;
      return pixels.every((v, i) => (i % 4 === 3 ? v === 255 : v === 0));
    }),
    true,
  );
  await keys('ArrowRight');
  assert.equal(await read(() => $('paper-plane').getAnimations().length), 0);
  const skyModes = await read(() => {
    const result = [];
    for (const ambient of [true, false]) {
      for (const [sky, movement, reducedMotion] of [
        ['Plain', true, false],
        ['Moon chase', true, true],
        ['Frost', false, false],
        ['Frost', true, false],
      ]) {
        const profile = { ...home, portrait: { sky, movement, display: 'None', nearbyFields: [] } };
        Portrait.render({ home: profile, visible: sampleTraffic(), ambient, live: false, reducedMotion });
        const canvas = $('portrait');
        const pixels = canvas.getContext('2d').getImageData(0, 0, 1920, 1080).data;
        let warm = 0,
          cool = 0,
          black = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i] - pixels[i + 2] > 50) warm++;
          if (pixels[i + 2] - pixels[i] > 50) cool++;
          if (!(pixels[i] | pixels[i + 1] | pixels[i + 2])) black++;
        }
        result.push({
          sky,
          ambient,
          black,
          warm,
          cool,
          label: canvas.getAttribute('aria-label'),
          moving: $('paper-plane').getAnimations().length,
        });
      }
    }
    Portrait.stop();
    return result;
  });
  for (const batch of [skyModes.slice(0, 4), skyModes.slice(4)]) {
    const [plain, gold, frost] = batch;
    assert.ok(batch.every((s) => s.label === 'Aircraft illustration'));
    assert.deepEqual(
      batch.map((s) => s.moving),
      [0, 0, 0, 1],
    );
    assert.ok(plain.black > gold.black && plain.black > frost.black);
    assert.ok(gold.warm > frost.warm && gold.cool < frost.cool);
  }
  if (process.env.AIRSPACE_CAPTURE) {
    await read(() => {
      const contact = document.createElement('canvas');
      contact.width = 1440;
      contact.height = 960;
      contact.id = 'contact';
      contact.style.cssText = 'position:fixed;inset:0;background:#000;z-index:5';
      document.body.append(contact);
      const ctx = contact.getContext('2d');
      const c = document.createElement('canvas');
      c.width = 720;
      c.height = 240;
      Fleet.examples.slice(0, 8).forEach((f, i) => {
        Fleet.draw(c, f);
        ctx.drawImage(c, (i % 2) * 720, Math.floor(i / 2) * 240);
      });
    });
    await page.locator('#contact').screenshot({ path: 'dist/profiles.png' });
    await read(() => document.getElementById('contact').remove());
  }
  const nearby = await read(async () => {
    const original = callService;
    const calls = [];
    callService = async (method, { callsign }) => {
      calls.push([method, callsign]);
      return { flightNumber: 'BA117', origin: 'LHR', destination: 'JFK' };
    };
    const list = [{ ...sampleTraffic()[0], route: null, callsign: 'BAW117' }];
    const profile = { ...home, portrait: { nearbyFields: ['altitude'] } };
    const scene = { home: profile, visible: list, ambient: true, live: true };
    Portrait.render(scene);
    const disabled = calls.length === 0;
    const label = () => $('portrait').getAttribute('aria-label');
    const migrated = label();
    profile.portrait = { nearbyFields: [] };
    Portrait.render(scene);
    const hidden = label();
    profile.portrait = { nearbyFieldsVersion: 2, nearbyFields: ['altitude'] };
    Portrait.render(scene);
    const optedOut = label();
    profile.portrait = { nearbyFields: ['flightNumber', 'origin', 'destination'] };
    Portrait.render(scene);
    await Promise.resolve();
    Portrait.render(scene);
    const result = $('portrait').getAttribute('aria-label');
    Portrait.stop();
    callService = original;
    return { disabled, result, calls, migrated, hidden, optedOut };
  });
  assert.equal(nearby.disabled, true);
  assert.match(nearby.migrated, /Airbus A350-1000/);
  assert.equal(nearby.hidden, 'Aircraft illustration');
  assert.doesNotMatch(nearby.optedOut, /Airbus/);
  assert.match(nearby.optedOut, /4,400 ft/);
  assert.deepEqual(nearby.calls, [['lookupRoute', 'BAW117']]);
  assert.match(nearby.result, /BA117.*LHR → JFK/);
  const benchmark = await read(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const flight = Fleet.examples.find((f) => f.type === 'A35K' && f.operator === 'BAW');
    if (!flight) throw Error('Missing approved A350');
    const prints = [];
    for (let view = 0; view < 4; view++) {
      Fleet.draw(canvas, flight, { view, transparent: false });
      const pixels = new Uint32Array(ctx.getImageData(0, 0, 1920, 1080).data.buffer);
      let ink = 0,
        white = 0;
      for (const pixel of pixels) {
        if (pixel >>> 24 !== 255) throw Error('Transparent background on opaque benchmark');
        if (pixel !== 0xff000000) ink++;
        if ((pixel & 255) > 210 && ((pixel >>> 8) & 255) > 210 && ((pixel >>> 16) & 255) > 210) white++;
      }
      if (ink < 100000 || white < 1000) throw Error('Missing A350 detail in view ' + view);
      prints.push(ink);
    }
    return new Set(prints).size;
  });
  assert.equal(benchmark, 4);
  const checked = await read(() => {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 405;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const sample = [...Fleet.examples, { type: 'C172' }, { type: 'R44' }, { type: 'ZZZZ' }];
    for (const f of sample)
      for (let view = 0; view < 4; view++) {
        Fleet.draw(c, f, { view });
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        if (!data.some((v, i) => i % 4 === 3 && v)) throw Error('Blank view ' + view + ' ' + f.type);
      }
    return sample.length * 4;
  });
  console.log(
    'Dashboard · geometry, projection, controls, profiles, idle defaults and black pixels passed. Rendered',
    checked,
    'aircraft views.',
  );
  const feed = await read(async () => {
    home.sectors.fill(true);
    prefs.live = true;
    let calls = 0;
    loadTraffic = async () => {
      calls++;
      return { aircraft: sampleTraffic(), time: Date.now() / 1000, refreshMs: 240000 };
    };
    updateFeed();
    await Promise.resolve();
    changeView('portrait');
    enterAmbient();
    leaveAmbient();
    changeView('radar');
    home.sectors[0] = false;
    render();
    const shared = calls === 1 && visible.length > 0;
    let resolve;
    loadTraffic = () =>
      new Promise((r) => {
        resolve = r;
      });
    updateFeed();
    loadTraffic = async () => ({ aircraft: [], time: Date.now() / 1000, refreshMs: 240000 });
    updateFeed();
    await Promise.resolve();
    resolve({ aircraft: sampleTraffic(), time: Date.now() / 1000, refreshMs: 240000 });
    await Promise.resolve();
    const empty = visible.length === 0 && !failed;
    loadTraffic = async () => ({
      aircraft: sampleTraffic(),
      time: Date.now() / 1000 - 310,
      refreshMs: 240000,
    });
    updateFeed();
    await Promise.resolve();
    const stale = failed && visible.length === 0 && state.startsWith('Stale');
    loadTraffic = async () => {
      throw Object.assign(new Error(), { status: 401 });
    };
    updateFeed();
    await Promise.resolve();
    const unauthorized = failed && state.includes('authentication');
    loadTraffic = async () => {
      throw Object.assign(new Error(), { status: 429, retryAfter: 400 });
    };
    updateFeed();
    await Promise.resolve();
    const limit = failed && blockedUntil > Date.now() + 390000;
    prefs.live = false;
    updateFeed();
    return [shared, empty, stale, unauthorized, limit];
  });
  assert.deepEqual(feed, [true, true, true, true, true]);
  const performanceCheck = await read(async () => {
    const elapsed = [];
    const baseline = document.querySelectorAll('canvas').length;
    for (let n = 0; n < 80; n++) {
      const start = performance.now();
      changeView('portrait');
      Portrait.key(39);
      changeView('radar');
      elapsed.push(performance.now() - start);
      if (n % 5 === 0) await new Promise(requestAnimationFrame);
    }
    return {
      baseline,
      canvases: document.querySelectorAll('canvas').length,
      p95ms: Math.round(elapsed.sort((a, b) => a - b)[75]),
    };
  });
  assert.equal(performanceCheck.canvases, performanceCheck.baseline);
  console.log(
    'Shared polling, stale responses and rate limit passed. 80 local dashboard round trips',
    performanceCheck,
  );
  await page.clock.install({ time: new Date('2026-12-01T18:00:00Z') });
  await read(() => {
    prefs.storyRequests = Array(24).fill(Date.now());
    save();
  });
  await page.reload();
  assert.equal(await read(() => 'storyRequests' in prefs), false);
  await page.clock.pauseAt(new Date('2026-12-01T18:00:10Z'));
  await page.keyboard.down('Enter');
  await page.clock.runFor(710);
  await page.keyboard.up('Enter');
  assert.equal(await read(() => dialog.open && $('title').textContent === 'Airspace'), true);
  await keys('Escape');
  await read(() => wake());
  await page.clock.runFor(119999);
  assert.equal(await read(() => ambient), false);
  await page.clock.runFor(1);
  assert.equal(await read(() => ambient), true);
  const first = await read(() => Portrait.selectedId());
  await page.clock.runFor(30000);
  assert.equal(await read(() => Portrait.selectedId()), first);
  await page.clock.runFor(3600000);
  assert.equal(
    await read(() => ambient && document.querySelectorAll('canvas').length),
    performanceCheck.baseline,
  );
  await keys('ArrowDown');
  assert.equal(await read(() => ambient), false);
  console.log(
    'Simulated one hour of Ambient, nearest selection, two-minute entry and directional wake passed',
  );
  await read(() => {
    home.portrait.facts = true;
    enterAmbient();
  });
  await page.clock.runFor(150000);
  assert.equal(await read(() => Journal.active && ambient), true);
  await page.clock.runFor(24000);
  assert.equal(await read(() => !Journal.active && ambient), true);
  await keys('ArrowLeft');
  await read(() => {
    home.portrait.idleDashboard = 'Postcards';
    wake();
  });
  await page.clock.runFor(120000);
  assert.equal(await read(() => Journal.active && $('journalTitle').textContent === 'Postcards'), true);
  const cardCount = () => read(() => $('journalCount').textContent);
  await page.clock.runFor(9999);
  assert.equal(await cardCount(), '1 / 5');
  await page.clock.runFor(1);
  assert.equal(await cardCount(), '2 / 5');
  await keys('ArrowDown', 'Enter');
  await page.clock.runFor(11000);
  assert.equal(await cardCount(), '2 / 5');
  await keys('Enter');
  await page.clock.runFor(5000);
  await keys('ArrowRight');
  await page.clock.runFor(9999);
  assert.equal(await cardCount(), '3 / 5');
  await page.clock.runFor(20001);
  assert.equal(await cardCount(), '1 / 5');
  await keys('Escape');
  await read(() => {
    window.storyCalls = 0;
    window.trackCalls = 0;
    const seen = Math.floor(Date.now() / 1000);
    const route = {
      destination: 'JFK',
      origin: 'LHR',
      city: 'New York',
      country: 'United States',
      flightNumber: 'BA117',
    };
    callService = async (method, params) => {
      if (method === 'lookupRoute') return route;
      if (method === 'getTrack' && ++window.trackCalls === 1)
        throw Object.assign(new Error('track cooldown'), { status: 429, retryAfter: 3 });
      if (method === 'getTrack')
        return {
          icao24: 'abc123',
          callsign: 'BAW117 ',
          path: [
            [seen - 1500, 51.47, -0.45, 25, 270, true],
            [seen - 1440, 51.47, -0.46, 80, 270, false],
          ],
        };
      window.storyCalls++;
      window.idleStoryRequest = params.unattended;
      if (!params.book) throw new Error('Expected extended story');
      return {
        ...route,
        story: 'Flight story fixture',
        chapters: [
          'Aircraft history',
          'Origin details',
          'Route history',
          'Destination details',
          'Spotting challenge',
        ],
        postcard: 'City postcard fixture',
      };
    };
    prefs.live = true;
    all = [
      {
        ...sampleTraffic()[0],
        id: 'abc123',
        callsign: 'BAW117',
        route: null,
        bearing: 180,
        time: seen,
        latitude: 51.5,
        longitude: -3.2,
      },
    ];
    render();
    home.portrait.idleDashboard = 'Storyteller';
    wake();
  });
  await page.clock.runFor(120000);
  assert.equal(await read(() => window.idleStoryRequest), true);
  assert.equal(await read(() => document.querySelector('#journal p').textContent), 'Flight story fixture');
  await page.clock.runFor(15000);
  assert.equal(await page.locator('#journal p').innerText(), 'Aircraft history');
  await keys('ArrowRight', 'ArrowRight');
  assert.equal(await page.locator('#journal p').innerText(), 'Route history');
  await read(() => document.querySelector('#journal .journalKeys button:last-child').click());
  assert.equal(await page.locator('#journal p').innerText(), 'Route history');
  assert.equal(await read(() => window.storyCalls), 1);
  await keys('Enter');
  assert.equal(await read(() => document.querySelector('#journal p').textContent), 'City postcard fixture');
  assert.match(await page.locator('#journal .itinerary').innerText(), /Est. take-off/);
  await keys('Enter', 'Enter');
  assert.equal(await read(() => window.trackCalls), 1);
  await page.clock.runFor(3001);
  await keys('Enter', 'Enter');
  assert.equal(await read(() => window.trackCalls), 2);
  assert.match(await page.locator('#journal .itinerary').innerText(), /Took off/);
  assert.doesNotMatch(await page.locator('#journal').innerText(), /callsign match/i);
  await keys('Enter');
  assert.equal(await read(() => window.storyCalls), 1);
  assert.equal(await read(() => prefs.storyCompletions.length), 1);
  await read(() => {
    Journal.close();
    callService = async () => {
      throw Object.assign(new Error('fixture'), { status: 400 });
    };
    Journal.open('ask');
  });
  await keys('Enter');
  assert.match(await page.locator('#journal .source').innerText(), /rejected/);
  assert.equal(await read(() => prefs.storyCompletions.length), 1);
  await read(() => {
    callService = async () => ({ story: 'Retry succeeded', cached: true });
  });
  await keys('Enter');
  assert.equal(await page.locator('#journal p').innerText(), 'Retry succeeded');
  assert.equal(await read(() => prefs.storyCompletions.length), 1);
  await read(() => {
    prefs.storyCompletions = Array(500).fill(Date.now());
  });
  await keys('ArrowDown', 'Enter');
  assert.match(await page.locator('#journal .source').innerText(), /Next story after/);
  assert.equal(await read(() => JSON.parse(localStorage.getItem('airspace-cards')).length), 1);
  // Restart with the service unavailable. Both parts must come from TV storage.
  await read(() => {
    Journal.close();
    prefs.live = false;
    save();
  });
  await page.clock.fastForward(7200000);
  await page.reload();
  await read(() => {
    window.storyCalls = 0;
    callService = async (method) => {
      if (method === 'story') window.storyCalls++;
      throw new Error('Offline fixture');
    };
    prefs.live = true;
    const card = Journal.collection()[0];
    all = [
      {
        ...sampleTraffic()[0],
        id: 'abc123',
        callsign: card.callsign,
        type: card.type,
        route: { destination: 'JFK' },
        bearing: 180,
      },
    ];
    render();
    Journal.open('cards');
  });
  assert.equal(await page.locator('#journal p').innerText(), 'City postcard fixture');
  await keys('Enter');
  assert.equal(await page.locator('#journal p').innerText(), 'Flight story fixture');
  await keys('ArrowLeft');
  assert.equal(await page.locator('#journal p').innerText(), 'Spotting challenge');
  assert.equal(await read(() => window.storyCalls), 0);
  await read(() => {
    Journal.close();
    prefs.level = 'Expert';
    prefs.storyCompletions = [];
    callService = async (method) => {
      if (method !== 'story') return {};
      window.storyCalls++;
      return { destination: 'JFK', story: 'Expert story', postcard: 'Expert postcard' };
    };
    Journal.open('cards');
  });
  assert.equal(await page.locator('#journal p').innerText(), 'Expert postcard');
  await read(() => {
    Journal.close();
    prefs.level = 'Junior';
    Journal.open('cards');
  });
  assert.equal(await page.locator('#journal p').innerText(), 'City postcard fixture');
  assert.equal(await read(() => window.storyCalls), 1);
  console.log('Postcards and stories survive reload offline and cache by reading level');
  await read(() => {
    Journal.close();
    window.generations = 0;
    callService = async (method) => {
      if (method !== 'story') return null;
      window.generations++;
      return { story: 'Saved story ' + window.generations, destination: all[0].route?.destination || '' };
    };
    all[0].callsign = 'TST888';
    all[0].type = 'A320';
    all[0].route = {};
    render();
    Journal.open('story');
    Journal.close();
    all[0].route = { destination: 'BRS' };
    Journal.open('story', all[0], true);
  });
  assert.equal(await read(() => window.generations), 1);
  await read(() => {
    Journal.close();
    all[0].alt = 34000;
    all[0].speed = 412;
    Journal.open('story');
  });
  assert.equal(await page.locator('#journal p').innerText(), 'Saved story 1');
  for (const [type, destination, level, number] of [
    ['A321', 'LHR', 'Junior', 2],
    ['A321', 'CDG', 'Junior', 3],
    ['A321', 'LHR', 'Junior', 2],
    ['A321', 'LHR', 'Young', 4],
  ]) {
    await page.evaluate(
      ({ type, destination, level }) => {
        Journal.close();
        prefs.level = level;
        Object.assign(all[0], { type, route: { destination } });
        render();
        Journal.open('story');
      },
      { type, destination, level },
    );
    assert.equal(await page.locator('#journal p').innerText(), 'Saved story ' + number);
  }
  assert.equal(await read(() => window.generations), 4);
  console.log(
    'Storyteller shared requests, changing telemetry, reading levels, aircraft and route reuse passed',
  );
  const gallery = await read(async () => {
    const panel = $('journal'),
      scenes = new Set();
    for (let n = 0; n < 35; n++) {
      panel.querySelector('.journalKeys button:last-child').click();
      const scene = panel.dataset.scene;
      const image = new Image();
      image.src = 'story/' + scene + '.jpg';
      await image.decode();
      if (image.naturalWidth >= 1280) scenes.add(scene);
    }
    return [scenes.size, scenes.has('cats0'), scenes.has('cats1'), window.generations];
  });
  assert.deepEqual(gallery, [35, true, true, 4]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
