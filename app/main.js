'use strict';

const $ = (id) => document.getElementById(id);
const dialog = document.querySelector('dialog');
const radii = [5, 10, 25, 50, 75, 100];
const defaults = [
  window.initialHome,
  { name: 'Heathrow', lat: 51.47, lon: -0.4543 },
  { name: 'Manchester', lat: 53.3537, lon: -2.275 },
]
  .filter(Boolean)
  .map((p) => ({ radius: 25, sectors: Array(8).fill(true), ...p }));
const prefs = { places: defaults, index: 0, view: 'radar', caption: false, live: false };
try {
  const stored = JSON.parse(localStorage.getItem('airspace-v1'));
  if (
    stored?.places?.length &&
    stored.places.every(
      (p) =>
        p?.sectors?.length === 8 &&
        radii.includes(p.radius) &&
        Number.isFinite(p.lat) &&
        Number.isFinite(p.lon),
    )
  )
    Object.assign(prefs, stored);
} catch {}
function save() {
  return AppStorage.write('airspace-v1', prefs, 'settings and progress');
}

// Older builds charged rejected API calls. That tally cannot identify successes.
if ('storyRequests' in prefs) {
  delete prefs.storyRequests;
  save();
}
if (prefs.places[prefs.startup]) prefs.index = prefs.startup;
if (!prefs.places[prefs.index]) prefs.index = 0;
let home = prefs.places[prefs.index],
  all = [],
  visible = [],
  selected = null;
let state = '',
  budget = '',
  version = 0,
  timer,
  quietTimer,
  motionTimer,
  expiryTimer,
  blockedUntil = 0,
  nextPoll = 0,
  reportTime = 0;
let failed = false,
  ambient = false;
const reduced = () => !!prefs.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches;
const inPortrait = () => ambient || prefs.view === 'portrait';
function updateFeed(wait = 0, resume = false) {
  const current = ++version;
  clearTimeout(timer);
  clearTimeout(motionTimer);
  clearTimeout(expiryTimer);
  if (!resume) {
    all = [];
    selected = null;
    failed = false;
    reportTime = 0;
    budget = '';
    nextPoll = 0;
    state = 'Requesting OpenSky…';
  }
  if (!prefs.live) {
    all = sampleTraffic();
    state = 'Sample traffic';
    render();
    return;
  }
  function schedule(ms) {
    nextPoll = Date.now() + ms;
    timer = setTimeout(poll, ms);
  }
  function expireSnapshot() {
    clearTimeout(expiryTimer);
    if (!reportTime || failed) return;
    const remaining = reportTime * 1000 + 300000 - Date.now();
    if (remaining > 0) {
      expiryTimer = setTimeout(expireSnapshot, remaining);
      return;
    }
    all = [];
    failed = true;
    state = 'Report expired · waiting for update';
    render();
  }
  async function poll() {
    if (document.hidden || current !== version) return;
    let delay = 60000;
    if (Date.now() < blockedUntil) {
      failed = true;
      state = 'OpenSky limit · waiting to retry';
      render();
      schedule(blockedUntil - Date.now());
      return;
    }
    try {
      const snapshot = await loadTraffic(home, all);
      if (current !== version) return;
      delay = Math.max(15000, snapshot.refreshMs);
      budget =
        'Interval ' +
        Math.ceil(delay / 1000) +
        ' s' +
        (Number.isFinite(snapshot.remainingCredits)
          ? ' · ' + snapshot.remainingCredits + ' credits left'
          : '');
      reportTime = snapshot.time;
      failed = Date.now() / 1000 - reportTime >= 300;
      all = failed ? [] : snapshot.aircraft;
      state = failed
        ? 'Stale OpenSky report · waiting for update'
        : 'OpenSky · ' +
          (snapshot.authenticated ? 'Account' : 'Anonymous') +
          ' · ' +
          UKTime.seconds(reportTime * 1000);
    } catch (error) {
      if (current !== version) return;
      failed = true;
      state = navigator.onLine === false ? 'Offline · retrying' : 'OpenSky unavailable · retrying';
      if (error.status === 401 || error.status === 403)
        state = 'OpenSky authentication failed · check credentials';
      if (error.status === 507) state = 'TV service storage unavailable · check free space';
      if (error.status === 429) {
        delay = Math.max(60000, (error.retryAfter || 900) * 1000);
        blockedUntil = Date.now() + delay;
        state = 'OpenSky limit · waiting to retry';
      }
      all = [];
    }
    schedule(delay);
    expireSnapshot();
    render();
  }
  if (resume && nextPoll > Date.now()) wait = nextPoll - Date.now();
  if (resume) expireSnapshot();
  render();
  if (wait) schedule(wait);
  else poll();
}
function routeLabel(f) {
  const route = Portrait.routeFor(f);
  const pair =
    route.origin || route.destination ? (route.origin || '…') + ' → ' + (route.destination || '…') : '';
  return [route.flightNumber, pair].filter(Boolean).join('  ·  ');
}
const cityNames = {
  LHR: 'London',
  YVR: 'Vancouver',
  BRS: 'Bristol',
  CWL: 'Cardiff',
  AMS: 'Amsterdam',
  BOS: 'Boston',
  DUB: 'Dublin',
  DXB: 'Dubai',
  JFK: 'New York',
};
function flightNames(f) {
  const r = Portrait.routeFor(f),
    info = Fleet.describe(f);
  const from = r.originCity || cityNames[r.origin] || r.originAirport || r.origin;
  const to = r.city || cityNames[r.destination] || r.destinationAirport || r.destination;
  const airline =
    r.airline ||
    info.airline ||
    (f.group === 1 ? 'Light aircraft' : f.group === 2 ? 'Helicopter' : 'Airline unknown');
  const journey = from || to ? (from || 'Unknown') + ' → ' + (to || 'Unknown') : 'Route unavailable';
  return { airline, journey, number: r.flightNumber };
}
function refreshRoute(callsign) {
  const flight = visible.find((f) => f.id === selected);
  if (!callsign || flight?.callsign === callsign) {
    const names = flight && flightNames(flight);
    $('airline').textContent = names?.airline || 'No contacts';
    $('routeLine').textContent = names?.journey || '';
    $('callsign').textContent = flight
      ? [names.number, flight.name, Fleet.describe(flight).typeName || flight.type]
          .filter(Boolean)
          .join(' · ')
      : '';
  }
  for (const row of $('board').children) {
    const f = visible.find((f) => f.id === row.dataset.id);
    if (!f || (callsign && f.callsign !== callsign)) continue;
    const names = flightNames(f);
    row.querySelector('strong').textContent = names.airline;
    row.querySelector('small').textContent = names.journey;
  }
}
function render() {
  clearTimeout(motionTimer);
  if (document.hidden) return;
  const portrait = inPortrait();
  $('portrait').hidden = !portrait;
  $('radar').hidden = portrait;
  $('status').textContent = state;
  $('status').classList.toggle('fault', failed);
  $('area').textContent = home.name + ' · ' + home.radius + ' mi';
  const now = Date.now() / 1000;
  const project = prefs.live && !reduced();
  visible = (project ? all.map((f) => estimate(f, now)) : all)
    .filter((f) => eligible(f, home))
    .sort((a, b) => a.distance - b.distance);
  const index = Math.max(
    0,
    visible.findIndex((f) => f.id === selected),
  );
  selected = visible[index]?.id;
  const page = Math.floor(index / 6) * 6;
  if (!ambient || Journal.active) {
    const group = portrait ? visible : visible.slice(page, page + 6);
    const primary = Family.catSubject
      ? visible.find((f) => f.id === Family.catSubject) || visible[0]
      : visible[index];
    Portrait.track(prefs.live ? [primary, ...group.filter((f) => f !== primary)].filter(Boolean) : []);
  }
  Family.logFlights(all.filter((f) => eligible(f, home)));
  Journal.sync();
  if (portrait) {
    document.body.dataset.portrait = 'active';
    Portrait.render({
      home,
      visible,
      selected,
      ambient,
      live: prefs.live,
      hasReport: !!reportTime,
      state,
      failed,
      reducedMotion: reduced(),
    });
    return;
  }
  if (document.body.dataset.portrait) {
    Portrait.stop();
    delete document.body.dataset.portrait;
  }
  document.body.classList.remove('ambient');
  // Keep the shared feed current, but defer covered radar work until close() renders it.
  if (Family.active || Journal.active) return;
  if (project && all.some((f) => f.time + 15 > now && f.speed && !f.ground))
    motionTimer = setTimeout(render, 1000);
  $('hint').textContent = '↑ ↓ Select   ·   OK Details   ·   ← → Range   ·   Hold OK Menu';
  drawRadar($('scope'), home, visible, selected);
  const contact = visible[index];
  $('count').textContent = contact ? index + 1 + ' / ' + visible.length + ' in range' : '0 in range';
  const profile = $('profile');
  profile.hidden = !contact;
  $('vector').textContent = '';
  if (contact) {
    const info = Fleet.describe(contact);
    const key = [contact.id, contact.type, info.operator, info.registration, contact.group].join('/');
    if (profile.dataset.key !== key) {
      profile.width = 720;
      Fleet.draw(profile, contact);
      profile.dataset.key = key;
    }

    $('vector').textContent = [
      where(contact),
      'Bearing ' + String(Math.round(contact.bearing) % 360).padStart(3, '0') + '°',
      proximity(contact),
    ]
      .filter(Boolean)
      .join('  ·  ');
  }
  const board = $('board');
  const rows = visible.slice(page, page + 6);
  while (board.children.length > rows.length) board.lastChild.remove();
  rows.forEach((f, i) => {
    let row = board.children[i];
    if (!row) {
      row = document.createElement('button');
      row.className = 'row';
      const names = document.createElement('div');
      names.append(document.createElement('strong'), document.createElement('small'));
      row.append(names);
      for (const tag of ['span', 'span', 'span']) row.append(document.createElement(tag));
      board.append(row);
      row.onclick = () => {
        selected = row.dataset.id;
        render();
        details();
      };
    }
    row.dataset.id = f.id;
    row.setAttribute('aria-pressed', f.id === selected);
    const cells = [f.name, where(f), altitude(f)];
    cells.forEach((value, n) => {
      if (row.children[n + 1].textContent !== value) row.children[n + 1].textContent = value;
    });
  });
  refreshRoute();
  const f = visible[index];
  $('detail').textContent = f
    ? [
        f.registration || f.type,
        speed(f),
        heading(f),
        visible.length > 6 ? 'Page ' + (page / 6 + 1) + ' / ' + Math.ceil(visible.length / 6) : '',
      ]
        .filter(Boolean)
        .join('   ·   ')
    : failed || state.startsWith('Request')
      ? state
      : all.length
        ? 'No flights match your area and filters'
        : 'No aircraft in range';
}
function proximity(f) {
  if (f.ground) return 'On ground';
  if (f.overhead) return 'Overhead';
  if (f.approaching) return 'Approaching';
  return f === visible[0] ? 'Nearest' : '';
}
function where(f) {
  return (f.estimated ? '≈ ' : '') + f.distance.toFixed(1) + ' mi ' + directions[sectorOf(f.bearing)];
}
function altitude(f) {
  if (f.ground) return 'Ground';
  return f.alt == null ? '—' : f.alt.toLocaleString('en-GB') + ' ft';
}
function speed(f) {
  return UK.speed(f.speed) || 'Speed unavailable';
}
function heading(f) {
  return f.heading == null ? 'Track unavailable' : 'Track ' + (Math.round(f.heading) % 360) + '°';
}

function wake() {
  clearTimeout(quietTimer);
  if (document.hidden || dialog.open || Portrait.editing || ambient || Journal.active || Family.active)
    return;
  if (inPortrait()) Portrait.wake();
  const delay = Portrait.idleMs(home);
  if (delay > 0)
    quietTimer = setTimeout(() => {
      if (document.hidden || dialog.open || Portrait.editing || Journal.active || Family.active) return;
      const target = home.portrait?.idleDashboard;
      if (target === 'Cat Mode') Family.open('cats');
      else if (target === 'Storyteller' || target === 'Postcards')
        Journal.open(target === 'Storyteller' ? 'story' : 'cards', undefined, false, true);
      else enterAmbient();
    }, delay);
}
function enterAmbient() {
  if (document.hidden || Portrait.editing) return;
  dismiss();
  clearTimeout(quietTimer);
  ambient = true;
  Journal.ambientFacts(true);
  render();
}
function leaveAmbient() {
  if (!ambient) return false;
  ambient = false;
  Journal.ambientFacts(false);
  render();
  wake();
  return true;
}
function dismiss() {
  $('options').onwheel = null;
  if (dialog.open) dialog.close();
  $('options').replaceChildren();
}
function closePanel() {
  dismiss();
  render();
  wake();
}
function changeView(name) {
  if (name === 'radar' && prefs.view === 'portrait') selected = Portrait.selectedId() || selected;
  ambient = false;
  prefs.view = name;
  save();
  closePanel();
}
function menu(title, items, active = 0, gallery = false) {
  clearTimeout(quietTimer);
  dialog.classList.toggle('wide', gallery);
  $('title').textContent = title;
  const options = $('options');
  $('close').textContent = gallery ? 'Back   ·   Cancel' : 'Back';
  options.className = gallery ? 'gallery' : '';
  options.replaceChildren();
  for (const item of items) {
    const btn = document.createElement('button');
    if (item.preview) {
      const c = document.createElement('canvas');
      c.width = 640;
      c.height = 360;
      item.preview(c);
      btn.append(c);
    }
    btn.append(item.name);
    if (gallery && item.on) {
      const tag = document.createElement('b');
      tag.textContent = 'Current';
      btn.append(tag);
    }
    if (item.sub) {
      const small = document.createElement('small');
      small.textContent = item.sub;
      btn.append(small);
    }
    if (item.on != null) btn.setAttribute('aria-pressed', item.on);
    btn.onclick = item.run;
    options.append(btn);
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  options.children[active]?.focus();
}

function galleryStep(ix, key, count) {
  const rows = Math.ceil(count / 2);
  if (ix < 0 || ix === count) return key === 38 ? count - 1 : 0;
  if (key === 37 || key === 39) return ix >= rows ? ix - rows : Math.min(ix + rows, count);
  if (key === 38) return ix % rows === 0 ? count : ix - 1;
  return (ix + 1) % rows === 0 ? count : ix + 1;
}

function gallery() {
  const current = Journal.mode || Family.mode || (ambient ? 'ambient' : prefs.view);
  const entries = [
    {
      id: 'radar',
      guide: '↑ ↓  Select aircraft     ← →  Adjust range     OK  Inspect',
      name: 'Radar',
      sub: home.name + ' · ' + state,
      on: prefs.view === 'radar',
      run: () => changeView('radar'),
      preview: (c) => {
        const ctx = c.getContext('2d');
        ctx.translate(140, 0);
        ctx.scale(360 / 840, 360 / 840);
        drawRadar(c, home, visible, selected);
      },
    },
    {
      id: 'portrait',
      guide: '← →  Aircraft     ↑ ↓  Composition     OK  Details',
      name: 'Portrait',
      sub: (home.portrait?.layout || 'Solo') + ' · ' + (home.portrait?.selection || 'Nearest'),
      on: prefs.view === 'portrait',
      run: () => changeView('portrait'),
      preview: (c) => Portrait.preview(c, home, visible),
    },
    {
      id: 'ambient',
      guide: 'OK  Story drawer     Arrow  Return',
      name: 'Ambient',
      sub: 'Arrow to return · OK for story',
      run: enterAmbient,
      preview: (c) => Portrait.preview(c, home, visible, true),
    },
    {
      id: 'story',
      guide: '← →  Turn pages     ↑ ↓  Controls     OK  Choose',
      name: 'Storyteller',
      sub: 'Six pages from take-off to touchdown',
      preview: (c) => Journal.preview(c, false),
      run: () => Journal.open('story'),
    },
    {
      id: 'cards',
      guide: '← →  Destinations     ↑ ↓  Controls     OK  Choose',
      name: 'Postcards',
      sub: prefs.live ? 'Your destinations' : 'Sample collection',
      preview: (c) => Journal.preview(c, true),
      run: () => Journal.open('cards'),
    },
    {
      id: 'terrace',
      guide: '← →  Flights     OK  Choose airport     ↑ ↓  Controls',
      name: 'Runway cats',
      sub: 'Watch departures with Aristotle and Primrose',
      preview: TerracePreview,
      run: () => Family.open('terrace'),
    },
    {
      id: 'quiz',
      guide: '↑ ↓  Move     ← →  Change mode     OK  Choose',
      name: 'Sky Quiz',
      sub: 'Flight Academy · Solo, family, team or ambient',
      preview: (c) => Family.preview(c, 'quiz'),
      run: () => Family.open('quiz'),
    },
    {
      id: 'bedtime',
      guide: '← →  Stories     OK  Pause     ↑ ↓  Controls',
      name: 'Bedtime report',
      sub: 'Aristotle & Primrose · Today at ' + home.name,
      preview: (c) => Family.preview(c, 'bedtime'),
      run: () => Family.open('bedtime'),
    },
    {
      id: 'atlas',
      guide: 'Arrows  Browse airports     OK  Read postcard',
      name: 'Flight atlas',
      sub: 'Browse by country',
      preview: (c) => Family.preview(c, 'atlas'),
      run: () => Family.open('atlas'),
    },
    {
      id: 'cats',
      guide: '← →  Flights     ↑ ↓  Activities     OK  Play',
      name: 'Cat Mode',
      sub: 'Treats, yarn and runway chat',
      preview: (c) => Family.preview(c, 'cats'),
      run: () => Family.open('cats'),
    },
  ];
  const start = Math.max(
    0,
    entries.findIndex((item) => item.id === current),
  );
  const actions = entries.map((item, i) => ({
    name: item.name,
    on: start === i,
    run: () => {
      if (start === i) {
        closePanel();
        return;
      }
      dismiss();
      leaveDashboard();
      item.run();
    },
  }));
  menu('Dashboards', actions, start, true);
  $('options').style.setProperty('--gallery-rows', Math.ceil(entries.length / 2));
  const options = $('options');
  const preview = document.createElement('div');
  preview.className = 'scene-preview';
  const picture = document.createElement('canvas');
  picture.width = 640;
  picture.height = 360;
  const heading = document.createElement('h3'),
    sub = document.createElement('span'),
    guide = document.createElement('p');
  preview.append(picture, heading, sub, guide);
  const buttons = Array.from(options.children);
  function show(i) {
    const item = entries[i];
    picture.width = 640;
    picture.dataset.scene = item.name;
    item.preview(picture);
    heading.textContent = item.name;
    sub.textContent = item.sub;
    guide.textContent = item.guide;
  }
  buttons.forEach((b, i) => {
    b.onfocus = () => show(i);
    b.onpointerenter = () => b.focus();
  });
  options.append(preview);
  const hint = document.createElement('small');
  hint.className = 'navHint';
  hint.textContent = 'Arrows  Browse     OK  Open     Green  Close';
  options.append(hint);
  show(start);
  options.onwheel = (e) => {
    if (!options.classList.contains('gallery')) return;
    e.preventDefault();
    const i = buttons.indexOf(document.activeElement);
    buttons[Math.max(0, Math.min(buttons.length - 1, i + Math.sign(e.deltaY)))]?.focus();
  };
}
function leaveDashboard() {
  if (Journal.active) Journal.close();
  if (Family.active) Family.close();
  if (ambient) leaveAmbient();
}
document.addEventListener(
  'keydown',
  (e) => {
    if (Portrait.editing || e.target.tagName === 'INPUT') return;
    const k = e.keyCode;
    const command = shortcuts[k] || shortcuts[e.key?.toLowerCase()];
    if (!command) return;
    if (dialog.open && !dialog.classList.contains('wide')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (command === gallery) {
      if (dialog.open) closePanel();
      else gallery();
      return;
    }
    dismiss();
    leaveDashboard();
    command();
  },
  true,
);

function details() {
  const f = visible.find((item) => item.id === selected);
  if (!f) return quickMenu();
  const info = Fleet.describe(f);
  const matched = Portrait.routeFor(f);
  const route = routeLabel(f);
  const airports = [matched.originAirport, matched.destinationAirport].filter(Boolean).join(' → ');
  const identity = [f.type, f.country, f.source, f.squawk && 'Squawk ' + f.squawk].filter(Boolean);
  const heights = [
    f.baroFt != null ? 'Barometric ' + f.baroFt + ' ft' : '',
    f.geoFt != null ? 'Geometric ' + f.geoFt + ' ft' : '',
    f.verticalFpm != null ? (f.verticalFpm > 0 ? '+' : '') + f.verticalFpm + ' ft/min' : '',
  ].filter(Boolean);
  const position =
    f.latitude != null ? 'Reported ' + f.latitude.toFixed(4) + '°, ' + f.longitude.toFixed(4) + '°' : '';
  menu(f.name, [
    {
      name:
        [
          f.registration,
          f.type && (info.typeName || f.type),
          info.airline ? info.airline + (info.inferred ? ' (callsign)' : '') : f.operator,
        ]
          .filter(Boolean)
          .join(' · ') || categories[f.group],
      sub: [
        prefs.live ? 'ICAO ' + f.id.toUpperCase() : 'Sample',
        where(f) + ' of ' + home.name,
        (Math.round(f.bearing) % 360) + '°',
        f.estimated ? 'Estimated position' : '',
        proximity(f),
      ]
        .filter(Boolean)
        .join(' · '),
      run: closePanel,
    },
    {
      name: [altitude(f), speed(f), heading(f)].join('  ·  '),
      sub: f.time ? 'Position at ' + UKTime.seconds(f.time * 1000) : 'Sample position',
      run: closePanel,
    },
    {
      name: 'Pin in Portrait',
      run: () => {
        Portrait.pin(home, f.id);
        changeView('portrait');
      },
    },
    ...(route
      ? [
          {
            name: [matched.airline, route].filter(Boolean).join(' · '),
            sub: [
              airports,
              prefs.live ? 'ADSBDB callsign match · May differ from actual route' : 'Sample route',
            ]
              .filter(Boolean)
              .join(' · '),
            run: closePanel,
          },
        ]
      : []),
    ...(identity.length || position
      ? [{ name: identity.join(' · ') || 'Reported position', sub: position, run: closePanel }]
      : []),
    ...(heights.length ? [{ name: heights.join(' · '), run: closePanel }] : []),
    { name: 'Tell me about this flight', run: () => Journal.open('story', f, true) },
    { name: 'Tracking area', sub: home.radius + ' miles', run: coverage },
    { name: 'Dashboard menu', run: quickMenu },
  ]);
}
function quickMenu() {
  menu(
    'Airspace',
    [
      { name: 'Flights', run: () => changeView('radar') },
      { name: 'Dashboards', run: gallery },
      { name: 'Locations', run: locations },
      { name: 'Settings', run: settings },
      { name: 'Start Ambient', run: enterAmbient },
    ],
    1,
  );
}
function setRadius(step) {
  const value = radii[Math.max(0, Math.min(radii.length - 1, radii.indexOf(home.radius) + step))];
  if (value === home.radius) return;

  home.radius = value;
  save();
  if (prefs.live) updateFeed(650);
  else render();
}
function locations() {
  menu(
    'Saved locations',
    [
      ...prefs.places.map((p, i) => ({
        name: p.name,
        on: i === prefs.index,
        sub:
          (prefs.startup === i ? 'Startup · ' : '') +
          p.radius +
          ' mi · ' +
          directions.filter((_, k) => p.sectors[k]).join(' '),
        run: () => {
          if (i !== prefs.index) {
            prefs.index = i;
            home = p;
            save();
            updateFeed();
          }
          changeView('radar');
        },
      })),
      { name: 'Add location', run: () => editPlace(false) },
      { name: 'Edit ' + home.name, run: () => editPlace(true) },
      {
        name: prefs.startup === prefs.index ? 'Start at last used location' : 'Always start at ' + home.name,
        sub: prefs.places[prefs.startup]
          ? 'Startup · ' + prefs.places[prefs.startup].name
          : 'Startup · last used location',
        run: () => {
          prefs.startup = prefs.startup === prefs.index ? undefined : prefs.index;
          save();
          locations();
        },
      },
    ],
    prefs.index,
  );
}

function editPlace(edit) {
  const original = home;
  const options = $('options');
  menu(edit ? 'Edit location' : 'Add location', []);
  function field(title, value, placeholder) {
    const label = document.createElement('label'),
      input = document.createElement('input');
    label.textContent = title;
    input.value = value;
    input.maxLength = 40;
    input.placeholder = placeholder;
    label.append(input);
    options.append(label);
    return input;
  }
  const name = field('Name', edit ? home.name : '', 'Location name');
  const address = field('UK postcode or latitude, longitude', '', 'Example: 51.47, -0.45');
  if (edit) address.placeholder = 'Leave blank to keep coordinates';
  const alert = document.createElement('small');
  alert.setAttribute('role', 'alert');
  options.append(alert);
  const submit = document.createElement('button');
  submit.textContent = 'Save and select';
  options.append(submit);
  submit.onclick = async () => {
    if (submit.disabled) return;
    const title = name.value.trim(),
      code = address.value.trim();
    if (!title || (!edit && !code)) {
      alert.textContent = 'Enter a name and location.';
      return;
    }
    if (prefs.places.some((p) => (!edit || p !== original) && p.name.toLowerCase() === title.toLowerCase())) {
      alert.textContent = 'Choose a different name.';
      return;
    }
    submit.disabled = true;
    try {
      let lat = original.lat,
        lon = original.lon;
      if (code.includes(',')) {
        const parts = code.split(',').map((s) => s.trim());
        if (parts.length !== 2 || parts.some((v) => !v || !Number.isFinite(Number(v))))
          throw new Error('Enter latitude, longitude');
        [lat, lon] = parts.map(Number);
        if (Math.abs(lat) > 88 || boundsFor({ lat, lon: Math.abs(lon), radius: 100 }).lomax >= 180)
          throw new Error('Choose a location away from the poles and date line');
      } else if (code) {
        alert.textContent = 'Finding postcode…';
        ({ lat, lon } = await callService('lookupPostcode', { postcode: code }));
      }
      if (!dialog.open || !submit.isConnected) return;
      home = { ...(edit ? original : { radius: 25, sectors: Array(8).fill(true) }), name: title, lat, lon };
      if (edit && (original.lat !== lat || original.lon !== lon)) delete home.observations;
      if (!edit) prefs.index = prefs.places.length;
      prefs.places[prefs.index] = home;
      save();
      if (!edit || lat !== original.lat || lon !== original.lon) updateFeed();
      changeView('radar');
    } catch (e) {
      alert.textContent = e.message;
      submit.disabled = false;
    }
  };
  if (edit && prefs.places.length > 1) {
    const remove = document.createElement('button');
    remove.textContent = 'Delete location';
    options.append(remove);
    remove.onclick = () =>
      menu('Delete ' + original.name + '?', [
        { name: 'Keep location', run: locations },
        {
          name: 'Delete',
          run: () => {
            if (prefs.startup === prefs.index) delete prefs.startup;
            else if (prefs.startup > prefs.index) prefs.startup--;
            prefs.places.splice(prefs.index, 1);
            prefs.index = 0;
            home = prefs.places[0];
            save();
            updateFeed();
            closePanel();
          },
        },
      ]);
  }
  name.focus();
}

function coverage() {
  let cursor = 0;
  const draft = { ...home, sectors: home.sectors.slice() };
  menu('Tracking area · ' + home.name, []);
  const canvas = document.createElement('canvas');
  canvas.width = 840;
  canvas.height = 840;
  const info = document.createElement('p'),
    toggle = document.createElement('button'),
    apply = document.createElement('button');
  canvas.className = 'editor';
  info.textContent = '← → Sector   ·   ↑ ↓ Range   ·   OK Toggle   ·   Green or hold OK to save';
  const options = $('options');
  options.append(canvas, info, toggle, apply);
  canvas.onwheel = (e) => {
    e.preventDefault();
    draft.radius =
      radii[Math.max(0, Math.min(radii.length - 1, radii.indexOf(draft.radius) - Math.sign(e.deltaY)))];
    paint();
  };
  function paint() {
    drawRadar(canvas, draft, [], null, cursor);
    toggle.textContent =
      directions[cursor] + ' · ' + (draft.sectors[cursor] ? 'On' : 'Off') + ' · ' + draft.radius + ' mi';
    apply.textContent = 'Save coverage';
  }
  toggle.onclick = () => {
    draft.sectors[cursor] = !draft.sectors[cursor];
    paint();
  };
  apply.onclick = () => {
    const changed = home.radius !== draft.radius;
    Object.assign(home, draft);
    save();
    closePanel();
    if (changed && prefs.live) updateFeed();
  };
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    cursor = sectorOf(
      (Math.atan2(e.clientX - rect.left - rect.width / 2, rect.top + rect.height / 2 - e.clientY) / radians +
        360) %
        360,
    );
    toggle.click();
    toggle.focus();
  };
  toggle.onkeydown = (e) => {
    if (e.keyCode === 13) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat)
        holdOK(
          () => toggle.click(),
          () => apply.click(),
        );
      return;
    }
    if (e.keyCode === 404 || e.key === 'g') {
      e.preventDefault();
      e.stopPropagation();
      apply.click();
      return;
    }
    if (e.keyCode < 37 || e.keyCode > 40) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.keyCode === 37 || e.keyCode === 39) cursor = (cursor + (e.keyCode === 37 ? 7 : 1)) % 8;
    else
      draft.radius =
        radii[
          Math.max(0, Math.min(radii.length - 1, radii.indexOf(draft.radius) + (e.keyCode === 38 ? 1 : -1)))
        ];
    paint();
  };
  paint();
  toggle.focus();
}

function filters() {
  const draft = JSON.parse(JSON.stringify(home.filters || defaultFilters));
  const limits = [
    -1500, 0, 500, 1000, 2000, 5000, 10000, 15000, 20000, 25000, 30000, 35000, 40000, 45000, 50000, 65000,
  ];
  function show(active) {
    function cycle(key) {
      const choices = limits.filter((n) => (key === 'min' ? n < draft.max : n > draft.min));
      draft[key] = choices[(choices.indexOf(draft[key]) + 1) % choices.length];
      show(key === 'min' ? 0 : 1);
    }
    menu(
      'Traffic filters · ' + home.name,
      [
        { name: 'Minimum altitude · ' + draft.min.toLocaleString('en-GB') + ' ft', run: () => cycle('min') },
        { name: 'Maximum altitude · ' + draft.max.toLocaleString('en-GB') + ' ft', run: () => cycle('max') },
        {
          name: 'Show ground traffic',
          on: draft.ground,
          run: () => {
            draft.ground = !draft.ground;
            show(2);
          },
        },
        ...categories.map((name, i) => ({
          name,
          on: draft.categories[i],
          run: () => {
            draft.categories[i] = !draft.categories[i];
            show(i + 3);
          },
        })),
        {
          name: 'Save filters',
          sub: 'Unknown altitudes are included',
          run: () => {
            home.filters = draft;
            save();
            closePanel();
          },
        },
      ],
      active,
    );
  }
  show(0);
}
async function connections() {
  menu('Connections', [{ name: 'Checking TV service…', run: settingsBack }]);
  function settingsBack() {
    settings(6);
  }
  const target = $('options').firstChild;
  let status;
  try {
    status = await callService('connections', {});
  } catch {}
  if (!target.isConnected) return;
  const count = (prefs.storyCompletions || []).filter((t) => t > Date.now() - 86400000).length;
  const skyStatus =
    status?.opensky === 'error'
      ? 'Credential error'
      : status?.opensky === true
        ? 'Account configured'
        : status?.opensky === false
          ? 'Anonymous'
          : 'Unknown';
  menu('Connections', [
    {
      name: 'TV service · ' + (status ? 'Connected' : 'Unavailable'),
      sub: prefs.live ? state : 'Sample traffic · Offline stories',
      run: settingsBack,
    },
    {
      name: 'OpenSky · ' + skyStatus,
      sub:
        status?.opensky === 'error'
          ? 'Check TV account provisioning'
          : budget || 'Live radar shows the latest feed status',
      run: settingsBack,
    },
    {
      name: 'OpenAI · ' + (status?.access || 'Unknown'),
      sub:
        (status?.model?.toUpperCase() || 'Model unknown') +
        ' · ' +
        count +
        ' of 500 generations used in 24 hours',
      run: settingsBack,
    },
    { name: 'Refresh', run: connections },
  ]);
}
function settings(active = 0) {
  menu(
    'Settings',
    [
      {
        name: prefs.live ? 'Use sample traffic' : 'Use live OpenSky traffic',
        sub: prefs.live && !failed && budget ? state + ' · ' + budget : state,
        run: () => {
          prefs.live = !prefs.live;
          save();
          updateFeed();
          closePanel();
        },
      },
      { name: 'Tracking area', sub: home.name + ' · ' + home.radius + ' mi', run: coverage },
      { name: 'Traffic filters', run: filters },
      {
        name: 'Portrait and Ambient',
        run: () => {
          dismiss();
          Portrait.settings(home, save, () => {
            render();
            wake();
          });
        },
      },
      {
        name: 'Reduce motion',
        on: !!prefs.reduced,
        run: () => {
          prefs.reduced = !prefs.reduced;
          save();
          render();
          settings(4);
        },
      },
      {
        name: 'Reading level · ' + (prefs.level || 'Junior'),
        sub: 'Young 4–6 · Junior 7–11 · Expert 12+',
        run: () => {
          const levels = ['Young', 'Junior', 'Expert'];
          prefs.level = levels[(levels.indexOf(prefs.level || 'Junior') + 1) % 3];
          save();
          settings(5);
        },
      },
      { name: 'Connections', run: connections },
      { name: 'Dashboard menu', run: quickMenu },
    ],
    active,
  );
}

const actions = {
  flights: () => changeView('radar'),
  dashboards: gallery,
  locations,
  settings: () => settings(),
  area: coverage,
  close: closePanel,
};
for (const [id, action] of Object.entries(actions)) $(id).onclick = action;
const shortcuts = {
  403: actions.flights,
  404: gallery,
  405: locations,
  406: actions.settings,
  r: actions.flights,
  g: gallery,
  y: locations,
  b: actions.settings,
};
dialog.oncancel = (e) => {
  e.preventDefault();
  closePanel();
};
function moveSelection(step) {
  if (!visible.length) return;
  const idx = visible.findIndex((f) => f.id === selected);
  selected = visible[(idx + step + visible.length) % visible.length].id;
  render();
}
$('scope').onclick = (e) => {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - rect.left) * 840) / rect.width - 420,
    y = ((e.clientY - rect.top) * 840) / rect.height - 420;
  let best = 32,
    id;
  for (const f of visible) {
    const d = (f.distance * 354) / home.radius;
    const delta = Math.hypot(x - d * Math.sin(f.bearing * radians), y + d * Math.cos(f.bearing * radians));
    if (delta < best) {
      best = delta;
      id = f.id;
    }
  }
  if (!id) return coverage();
  selected = id;
  render();
  details();
};
let heldTimer, heldAction;
function holdOK(short, long) {
  heldAction = short;
  heldTimer = setTimeout(() => {
    heldAction = null;
    long();
  }, 700);
}
function clearHold() {
  clearTimeout(heldTimer);
  heldAction = null;
}
document.addEventListener('keyup', (e) => {
  if (e.keyCode === 13 && heldAction) {
    const action = heldAction;
    clearHold();
    e.preventDefault();
    action();
  }
});
document.addEventListener('keydown', (event) => {
  if (Portrait.editing) return;
  const key = event.keyCode;
  if (key !== 13) clearHold();
  if (ambient && !dialog.open) {
    event.preventDefault();
    if (key === 13 && !event.repeat) {
      const flight = visible.find((f) => f.id === Portrait.selectedId()) || visible[0];
      Journal.open(flight ? 'story' : 'cards', flight, true);
      return;
    }
    if (key === 404 || event.key === 'g') {
      leaveAmbient();
      gallery();
      return;
    }
    leaveAmbient();
    return;
  }
  if (dialog.open) {
    if (key === 461 || key === 27) {
      event.preventDefault();
      closePanel();
      return;
    }
    if (event.target.tagName === 'INPUT' && (key === 37 || key === 39)) return;
    const buttons = Array.from(dialog.querySelectorAll('button:not(:disabled),input'));
    const ix = buttons.indexOf(document.activeElement);
    if (dialog.classList.contains('wide') && key >= 37 && key <= 40) {
      event.preventDefault();
      buttons[galleryStep(ix, key, buttons.length - 1)].focus();
      return;
    }
    if (key >= 37 && key <= 40) {
      event.preventDefault();
      const step = key === 37 || key === 38 ? -1 : 1;
      buttons[(ix + step + buttons.length) % buttons.length].focus();
    } else if (key === 13 && event.target.tagName === 'INPUT') {
      event.preventDefault();
      buttons[ix + 1]?.focus();
    } else if (key === 13 && event.repeat) event.preventDefault();
    return;
  }
  wake();
  const action = shortcuts[key] || shortcuts[event.key?.toLowerCase()];
  if (action) {
    event.preventDefault();
    if (!event.repeat) action();
    return;
  }
  if (key === 461 || key === 27) {
    event.preventDefault();
    if (inPortrait()) changeView('radar');
    else if (location.protocol === 'file:') window.webOS?.platformBack();
    return;
  }
  if (key !== 13 && (key < 37 || key > 40)) return;
  event.preventDefault();
  if (key === 13) {
    if (!event.repeat) holdOK(() => (inPortrait() ? Portrait.key(13) : details()), quickMenu);
    return;
  }
  if (inPortrait()) Portrait.key(key);
  else if (key === 37 || key === 39) setRadius(key === 37 ? -1 : 1);
  else moveSelection(key === 38 ? -1 : 1);
});
document.addEventListener(
  'click',
  (e) => {
    if (dialog.open || Journal.active || Family.active) return;
    if (leaveAmbient()) {
      e.preventDefault();
      e.stopImmediatePropagation();
    } else wake();
  },
  true,
);
document.addEventListener(
  'wheel',
  (e) => {
    if (Portrait.editing || dialog.open || Journal.active || Family.active) return;
    if (leaveAmbient()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    wake();
    if (!inPortrait()) {
      e.preventDefault();
      moveSelection(Math.sign(e.deltaY));
    }
  },
  { capture: true, passive: false },
);
document.addEventListener('pointermove', () => {
  if (!ambient) wake();
});
window.addEventListener('blur', clearHold);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    version++;
    clearHold();
    clearTimeout(timer);
    clearTimeout(quietTimer);
    clearTimeout(motionTimer);
    clearTimeout(expiryTimer);
    Portrait.stop();
    Portrait.track([]);
    Journal.ambientFacts(false);
  } else {
    updateFeed(0, true);
    Journal.ambientFacts(ambient);
    wake();
  }
});
// The feed changes on every refresh and whenever the active place changes.
const feed = {
  get home() {
    return home;
  },
  get visible() {
    return visible;
  },
  get state() {
    return state;
  },
  get failed() {
    return failed;
  },
  get reportTime() {
    return reportTime;
  },
  get ambient() {
    return ambient;
  },
};
const dashboardContext = {
  prefs,
  save,
  feed,
  reduced,
  dialog,
  flightNames,
  where,
  altitude,
  speed,
  render,
  wake,
  dismiss,
  gallery,
  leaveAmbient,
  cancelIdle: () => clearTimeout(quietTimer),
  callService: (...args) => callService(...args),
  LocalNarrator: (onError) => createNarrator(dialog, onError),
};
const TerracePreview = (c) => previewTerrace(c, prefs);
const Portrait = createPortrait({
  save,
  refreshRoute,
  callService: dashboardContext.callService,
  collect: (flight, route) => Journal.collect(flight, route),
});
const Journal = createJournal({ ...dashboardContext, Portrait, AppStorage });
const Lookout = createLookout(dashboardContext);
const CatWatch = createCatWatch({ ...dashboardContext, Lookout });
const Family = createFamily({ ...dashboardContext, Lookout, CatWatch, Portrait, Journal });
updateFeed();
wake();
