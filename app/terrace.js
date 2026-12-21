'use strict';
const terraceArt = new Image();
const runwayScenes = [
  'EGFF',
  'EGLL',
  'EGGD',
  'LFPG',
  'KJFK',
  'EHAM',
  'EGCC',
  'EGPH',
  'LEMD',
  'EGKK',
  'OMDB',
  'EIDW',
  'LGPZ',
];
const departureMs = 9000;
function runwayLabel(airport) {
  const [code, name] = stations[airport];
  return code + '   ' + (airport === 'LGPZ' ? 'Preveza · ' : '') + name;
}
function markScenery(button, airport) {
  if (runwayScenes.includes(airport)) {
    button.classList.add('scenic');
    button.setAttribute('aria-label', button.textContent + ', illustrated airport');
  }
  return button;
}
function runwayArt(airport) {
  const path = runwayScenes.includes(airport) ? 'runways/' + stations[airport][0] + '.jpg' : 'terrace.png';
  if (terraceArt.getAttribute('src') === path) return;
  terraceArt.onerror = path === 'terrace.png' ? null : () => runwayArt(null);
  terraceArt.src = path;
}
function previewTerrace(c, prefs) {
  runwayArt(prefs.terraceAirport || 'EGFF');
  const paint = () => {
    if (c.dataset.scene === 'Runway cats') c.getContext('2d').drawImage(terraceArt, 0, 0, c.width, c.height);
  };
  if (terraceArt.naturalWidth) paint();
  else terraceArt.addEventListener('load', paint, { once: true });
}

function Terrace({ context: { prefs, reduced, save, callService }, panel, ctx, play, control }) {
  const jet = document.createElement('canvas');
  jet.width = 1100;
  jet.height = 330;
  const cache = new Map();
  let airport,
    flights,
    index,
    status,
    start,
    frame,
    generation = 0,
    picking,
    quiet,
    idle;
  function draw(t) {
    if (!terraceArt.naturalWidth) return;
    ctx.drawImage(terraceArt, 0, 0, 1920, 1080);
    const f = flights[index];
    // Accelerate along the runway, rotate, then climb past the terminal.
    const progress = 0.4 * t + 0.6 * t * t;
    const x = -270 + 2500 * progress;
    const climb = Math.max(0, x - 935);
    const pitch = Math.min(1, Math.max(0, (x - 790) / 245));
    ctx.save();
    // Keep the moving plane behind the cats' ears and shoulders.
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(1920, 0);
    ctx.lineTo(1920, 800);
    for (const [x, y] of [
      [294, 350],
      [293, 321],
      [286, 302],
      [287, 286],
      [297, 272],
      [281, 262],
      [271, 248],
      [258, 249],
      [244, 236],
      [231, 257],
      [230, 274],
      [237, 287],
      [240, 302],
      [227, 310],
      [214, 290],
      [210, 269],
      [220, 243],
      [199, 229],
      [181, 196],
      [148, 205],
      [127, 238],
      [108, 272],
      [92, 310],
      [81, 350],
    ])
      ctx.lineTo((x * 1920) / 840, (y * 1080) / 472);
    ctx.lineTo(0, 800);
    ctx.clip();
    ctx.translate(x, 681 - climb * climb * 0.00023 - pitch * 17);
    ctx.rotate(-pitch * 0.225);
    ctx.scale(-1, 1);
    if (climb < 180) {
      ctx.fillStyle = '#171827';
      for (const wheel of [-170, 38, 53]) {
        ctx.fillRect(wheel - 2, -19, 4, 24);
        ctx.beginPath();
        ctx.arc(wheel, 5, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.drawImage(jet, -240, -125, 480, 144);
    ctx.restore();
    if (quiet || picking) return;
    ctx.save();
    const shade = ctx.createLinearGradient(0, 755, 0, 1080);
    shade.addColorStop(0, '#100c2000');
    shade.addColorStop(1, '#100c20ef');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 755, 1920, 325);
    ctx.textAlign = 'right';
    ctx.shadowColor = '#100927';
    ctx.shadowBlur = 10;
    function line(s, y, font, colour) {
      ctx.font = font;
      ctx.fillStyle = colour;
      ctx.fillText(s, 1830, y, 1010);
    }
    const dest = stations[f.estArrivalAirport];
    const info = Fleet.describe(f);
    const time = f.firstSeen ? UKTime.dated(f.firstSeen * 1000) : '';
    line(stations[airport][0] + '   /   ' + status, 868, 'bold 29px sans-serif', '#ffe395');
    line(
      dest ? 'To ' + (dest[2] || dest[1]) + '  ·  ' + dest[0] : f.estArrivalAirport || 'Taking off',
      940,
      '60px Georgia',
      '#fff8e4',
    );
    line(
      [info.operator && info.airline, f.callsign, time].filter(Boolean).join('   ·   '),
      1000,
      'bold 32px sans-serif',
      '#fff',
    );
    ctx.restore();
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let lastFrame = 0,
    departureTimer;
  function stopFrames() {
    cancelAnimationFrame(frame);
    clearTimeout(departureTimer);
  }
  function refresh() {
    stopFrames();
    if (document.hidden || !flights) return;
    if (!reduced()) {
      frame = requestAnimationFrame(animate);
      return;
    }
    // Redraw the still only when the artwork, caption or flight changes.
    draw(0.79);
    departureTimer = setTimeout(() => step(1), Math.max(0, start + departureMs - performance.now()));
  }
  function animate(now) {
    if (document.hidden) return;
    if (now - lastFrame < 32) {
      frame = requestAnimationFrame(animate);
      return;
    }
    lastFrame = now;
    if (!start) start = now - departureMs * 0.77;
    if (now - start >= departureMs) return step(1);
    draw((now - start) / departureMs);
    frame = requestAnimationFrame(animate);
  }
  function step(n) {
    index = (index + n + flights.length) % flights.length;
    Fleet.draw(jet, { ...flights[index], type: 'A320' }, { mirrorLabels: true });
    start = n || reduced() ? performance.now() : 0;
    refresh();
  }
  function show(rows, label) {
    flights = rows.length ? rows : ['BAW', 'KLM', 'EZY', 'RYR'].map((op) => ({ operator: op }));
    status = label;
    index = 0;
    step(0);
  }
  async function load() {
    runwayArt(airport);
    const id = ++generation;
    if (!prefs.live) return show([], 'Sample flights');
    const windows = UKTime.replay(Date.now());
    const key = airport + windows[0][0];
    if (cache.has(key)) return show(cache.get(key), 'Departure replay  ·  First seen');
    show([], 'Checking departures…');
    try {
      const rows = [];
      for (const [begin, end] of windows) {
        const batch = await callService('getDepartures', { airport, begin, end });
        if (id !== generation) return;
        rows.push(...batch);
      }
      const list = rows
        .filter((f) => f && f.estDepartureAirport === airport && Number.isFinite(f.firstSeen))
        .sort((a, b) => a.firstSeen - b.firstSeen)
        .map((f) => ({
          callsign: f.callsign?.trim() || f.icao24,
          firstSeen: f.firstSeen,
          estArrivalAirport: f.estArrivalAirport,
        }));
      if (list.length) {
        if (cache.size >= 10) cache.delete(cache.keys().next().value);
        cache.set(key, list);
      }
      show(list, list.length ? 'Departure replay  ·  First seen' : 'Sample flights  ·  No departures found');
    } catch {
      if (id === generation) show([], 'Sample flights  ·  Departure records unavailable');
    }
  }
  function controls() {
    reveal();
    picking = false;
    refresh();
    play.replaceChildren();
    markScenery(control(runwayLabel(airport) + '   ▾', choose), airport).focus();
    control('Next flight', () => step(1));
    control('Hide details', () => {
      quiet = true;
      panel.classList.add('artOnly');
      refresh();
    });
  }
  function choose() {
    clearTimeout(idle);
    picking = true;
    refresh();
    play.replaceChildren();
    const input = document.createElement('input');
    input.placeholder = 'Find a city, airport or code';
    input.setAttribute('aria-label', input.placeholder);
    const legend = document.createElement('span');
    legend.className = 'scenic';
    legend.textContent = 'Airport artwork';
    play.append(legend, input);
    function search() {
      while (input.nextSibling) input.nextSibling.remove();
      const q = input.value.trim().toUpperCase();
      const results = q
        ? Object.keys(stations)
            .filter((k) => [k, ...stations[k]].join(' ').toUpperCase().includes(q))
            .sort((a, b) => Number([b, stations[b][0]].includes(q)) - Number([a, stations[a][0]].includes(q)))
        : [airport, ...runwayScenes.filter((k) => k !== airport)];
      for (const k of q ? results.slice(0, 12) : results) {
        const button = control(runwayLabel(k), () => {
          airport = prefs.terraceAirport = k;
          save();
          controls();
          load();
        });
        markScenery(button, k);
      }
      control(results.length ? 'Cancel' : 'No match · Cancel', controls);
    }
    input.oninput = search;
    search();
    input.nextSibling.focus();
  }
  function reveal() {
    const restore = quiet;
    quiet = false;
    if (restore) refresh();
    panel.classList.remove('artOnly');
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (!picking) panel.classList.add('noTools');
    }, 8000);
    panel.classList.remove('noTools');
  }
  function key(e) {
    const k = e.keyCode;
    if (quiet || (panel.classList.contains('noTools') && k === 13)) {
      reveal();
      e.preventDefault();
      return true;
    }
    reveal();
    if (picking && (k === 27 || k === 461)) controls();
    else if (picking && (k === 38 || k === 40 || (k === 13 && e.target.tagName === 'INPUT'))) {
      const items = [...play.querySelectorAll('input,button')];
      items[
        (items.indexOf(document.activeElement) + (k === 38 ? -1 : 1) + items.length) % items.length
      ].focus();
    } else if (picking && e.target.tagName === 'INPUT') return true;
    else if (!picking && (k === 37 || k === 39)) step(k === 37 ? -1 : 1);
    else return false;
    e.preventDefault();
    return true;
  }
  return {
    open() {
      airport = Object.hasOwn(stations, prefs.terraceAirport) ? prefs.terraceAirport : 'EGFF';
      panel.setAttribute('aria-label', 'Runway cats');
      panel.addEventListener('pointermove', reveal);
      panel.addEventListener('wheel', reveal);
      terraceArt.addEventListener('load', refresh);
      document.addEventListener('visibilitychange', refresh);
      motion.addEventListener('change', refresh);
      controls();
      reveal();
      load();
    },
    key,
    close() {
      generation++;
      clearTimeout(idle);
      stopFrames();
      flights = null;
      terraceArt.removeEventListener('load', refresh);
      document.removeEventListener('visibilitychange', refresh);
      motion.removeEventListener('change', refresh);
      panel.removeEventListener('pointermove', reveal);
      panel.removeEventListener('wheel', reveal);
      panel.removeAttribute('aria-label');
    },
  };
}
