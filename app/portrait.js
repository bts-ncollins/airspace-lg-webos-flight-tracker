'use strict';

function createPortrait({ callService, save, refreshRoute, collect }) {
  const canvas = document.getElementById('portrait');
  const stage = document.getElementById('sky-stage');
  const hint = document.getElementById('hint');
  const layouts = ['Solo', 'Passing Sky', 'Tail Gallery'];
  const views = ['Profile', 'Flight deck', 'Wing', 'Tail'];
  const backgrounds = {
    'OLED black': '#000000',
    Atlantic: '#12538b',
    Mulberry: '#30273c',
    'Signal red': '#941e18',
  };
  const typefaces = {
    Serif: 'Georgia, "Times New Roman", serif',
    Sans: 'Arial, sans-serif',
    Mono: 'monospace',
  };
  const fields = {
    airline: 'Airline',
    model: 'Aircraft model',
    callsign: 'Callsign',
    registration: 'Registration',
    address: 'ICAO address',
    altitude: 'Altitude',
    speed: 'Ground speed',
    track: 'Track',
    distance: 'Distance',
    bearing: 'Bearing',
    location: 'Location',
    time: 'Local time',
  };
  const presets = {
    None: [],
    Minimal: ['callsign', 'altitude'],
    Standard: ['airline', 'model', 'callsign', 'altitude', 'distance'],
    Detailed: Object.keys(fields),
  };
  const nearby = 'Nearby';
  const nearbyFields = {
    flightNumber: 'Flight number',
    origin: 'Origin',
    destination: 'Destination',
    altitude: 'Altitude',
    speed: 'Ground speed',
    distance: 'Distance',
    model: 'Aircraft type',
  };
  // Radius from screen centre increases with range rank. The compact
  // formation leaves clearance for two caption lines and OLED drift.
  const anchors = [
    [],
    [[960, 526, 1520]],
    [
      [822, 412, 1340],
      [1320, 820, 985],
    ],
    [
      [960, 518, 1120],
      [1275, 861, 855],
      [500, 194, 760],
    ],
    [
      [885, 501, 1060],
      [1210, 862, 820],
      [571, 186, 720],
      [382, 780, 600],
    ],
    [
      [912, 501, 1060],
      [1210, 858, 823],
      [608, 186, 724],
      [1446, 245, 637],
      [364, 796, 556],
    ],
    [
      [840, 507, 1040],
      [1188, 866, 814],
      [571, 195, 730],
      [1464, 234, 646],
      [349, 790, 567],
      [1613, 625, 471],
    ],
  ];
  const routes = new Map();
  let loading = false,
    queue = [];
  function routeFor(f) {
    return f.route || routes.get(f.callsign)?.route || {};
  }
  // Resolve only the current subjects. Re-evaluate the queue after each
  // response so switching profiles or leaving Ambient drops pending work.
  async function resolveNext(flights, options) {
    if (
      !session.live ||
      !options.nearbyFields.some((k) => ['flightNumber', 'origin', 'destination'].includes(k))
    )
      return;
    track(flights);
  }
  async function track(flights) {
    queue = flights.slice(0, 6);
    if (loading || document.hidden) return;
    const callsign = queue.find(
      (f) =>
        !f.route &&
        /^[A-Z]{3}\d[A-Z0-9]{0,4}$/.test(f.callsign) &&
        !(routes.get(f.callsign)?.until > Date.now()),
    )?.callsign;
    if (!callsign) return;
    loading = true;
    let route;
    try {
      route = await callService('lookupRoute', { callsign });
    } catch {}
    const observed = flights.find((f) => f.callsign === callsign);
    if (observed && route?.destination) collect(observed, route);
    routes.delete(callsign);
    if (routes.size >= 96) routes.delete(routes.keys().next().value);
    routes.set(callsign, { route, until: Date.now() + (route?.origin ? 1800000 : 300000) });
    loading = false;
    if (route && !document.getElementById('radar').hidden) refreshRoute(callsign);
    if (session?.ambient && layout === nearby) draw();
    else if (queue.length) track(queue);
  }
  function nearbyLines(f, options) {
    const show = (k) => options.nearbyFields.includes(k);
    const route = routeFor(f);
    const from = show('origin') && route.origin;
    const to = show('destination') && route.destination;
    const number = show('flightNumber') && (route.flightNumber || f.callsign);
    const journey = from && to ? from + ' → ' + to : from ? 'From ' + from : to ? 'To ' + to : '';
    const info = Fleet.describe(f);
    // A generic illustration is not evidence of a specific aircraft type.
    const model = show('model') && info.type && (info.typeName || info.type);
    const first = [number, model, journey].filter(Boolean).join('   ');
    const second = [
      show('altitude') &&
        (f.ground ? 'On ground' : Number.isFinite(f.alt) && f.alt.toLocaleString('en-GB') + ' ft'),
      show('speed') && UK.speed(f.speed),
      show('distance') && UK.miles(f.distance),
    ]
      .filter(Boolean)
      .join('   ·   ');
    return [first, second].filter(Boolean);
  }
  function paintNearby(ctx, scene, options, ratio) {
    const slots = anchors[scene.subjects.length];
    // Reuse one buffer at the largest size to avoid six allocations per update.
    if (!slots.length) return;
    const base = slots[0][2],
      h = Math.round(base * 0.249);
    if (art.width !== Math.round(base * ratio)) art.width = Math.round(base * ratio);
    if (art.height !== Math.round(h * ratio)) art.height = Math.round(h * ratio);
    scene.subjects.forEach(({ flight, text }, i) => {
      const [x, y, w] = slots[i];
      const width = (w * options.scale) / 100,
        height = (width * h) / base;
      const cy = y - (text.length ? 36 : 0);
      Fleet.draw(art, flight, { view: 0, caption: false, transparent: true });
      ctx.drawImage(art, x - width / 2, cy - height / 2, width, height);
      const side = i === 0 ? 0 : x < 960 ? -1 : 1;
      const inset = Math.min(width * 0.31, x - 94, 1826 - x);
      caption(
        ctx,
        text,
        options,
        x + side * inset,
        cy + height / 2 + 39,
        Math.max(390, width * 0.8),
        i === 0 ? 42 : slots.length > 3 ? 31 : 37,
        side < 0 ? 'left' : side > 0 ? 'right' : 'center',
      );
    });
  }
  const defaults = {
    sky: 'Moon chase',
    nearbyFields: Object.keys(nearbyFields),
    nearbyFieldsVersion: 2,
    limit: 6,
    layout: 'Solo',
    selection: 'Nearest',
    view: 'Profile',
    display: 'Standard',
    background: 'OLED black',
    typography: 'Serif',
    scale: 100,
    position: 'Centre',
    ambientLayout: nearby,
    ambientSelection: 'Rotation',
    ambientDisplay: 'None',
    idle: 2,
    idleDashboard: 'Ambient',
    facts: false,
    interval: 30,
    movement: true,
    brightness: 70,
    night: false,
    from: 22,
    until: 7,
    dim: 35,
    custom: presets.Standard,
  };
  function preferences(home) {
    const p = { ...defaults, ...home.portrait };
    // Old profiles predate the type toggle. Preserve artwork-only and explicit opt-outs.
    if (!home.portrait?.nearbyFieldsVersion && p.nearbyFields.length && !p.nearbyFields.includes('model')) {
      p.nearbyFields = [...p.nearbyFields, 'model'];
    }
    // Existing profiles may have persisted the old single-aircraft default.
    if (!home.portrait?.nearbyFields && p.ambientLayout === 'Solo') p.ambientLayout = nearby;
    return p;
  }
  const wrap = (index, length) => (index + length) % length;
  const cycle = (options, value, step) => options[wrap(options.indexOf(value) + step, options.length)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clock = (n) => String(n).padStart(2, '0');
  const art = document.createElement('canvas');
  const previous = document.createElement('canvas');
  previous.className = 'portrait-previous';
  previous.setAttribute('aria-hidden', 'true');
  previous.hidden = true;
  canvas.after(previous);

  function lines(f, enabled, home, date) {
    if (!enabled.length) return [];
    const info = Fleet.describe(f);
    const numeric = (value, unit) =>
      Number.isFinite(value) ? Math.round(value).toLocaleString('en-GB') + unit : '';
    const values = {
      airline: info.airline,
      model: info.typeName,
      callsign: f.callsign,
      registration: f.registration,
      address: /^[a-f\d]{6}$/i.test(f.id) ? f.id.toUpperCase() : '',
      altitude: f.ground ? 'On ground' : numeric(f.alt, ' ft'),
      speed: UK.speed(f.speed),
      track: Number.isFinite(f.heading) ? 'Track ' + (Math.round(f.heading) % 360) + '°' : '',
      distance: UK.miles(f.distance),
      bearing: Number.isFinite(f.bearing) ? 'Bearing ' + (Math.round(f.bearing) % 360) + '°' : '',
      location: home.name,
      time: UKTime.clock(date),
    };
    const join = (keys) =>
      keys
        .filter((k) => enabled.includes(k))
        .map((k) => values[k])
        .filter(Boolean)
        .join('   ·   ');
    return [
      join(['airline', 'model']),
      join(['callsign', 'registration', 'address']),
      join(['altitude', 'speed', 'track']),
      join(['distance', 'bearing', 'location', 'time']),
    ].filter(Boolean);
  }

  function caption(ctx, text, options, x, centre, width, size, align = 'center') {
    ctx.save();
    const illustrated = options.sky !== 'Plain';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    const spacing = Math.round(size * 1.1);
    let y = centre - (spacing * (text.length - 1)) / 2;
    text.forEach((line, i) => {
      const family = i ? 'Arial, sans-serif' : typefaces[options.typography];
      const px = i ? Math.max(25, Math.round(size * 0.65)) : size;
      ctx.fillStyle = i ? '#d6dfe2' : illustrated ? NightSky.palette(options.sky)[0] : '#f7f4ec';
      ctx.font = px + 'px ' + family;
      const measured = ctx.measureText(line).width;
      if (measured > width) ctx.font = Math.max(23, Math.floor((px * width) / measured)) + 'px ' + family;
      if (illustrated) {
        // Knock the stars out around the glyphs without a box around the label.
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 6;
        ctx.lineJoin = 'round';
        ctx.strokeText(line, x, y, width);
      }
      ctx.fillText(line, x, y, width);
      y += spacing;
    });
    ctx.restore();
  }

  // All layouts use a 1920 by 1080 coordinate system, including the small settings preview.
  function paint(target, scene, options) {
    const ctx = target.getContext('2d');
    ctx.save();
    ctx.scale(target.width / 1920, target.height / 1080);
    ctx.fillStyle = scene.background;
    ctx.fillRect(0, 0, 1920, 1080);
    function finishPaint() {
      if (scene.brightness < 100) {
        ctx.globalAlpha = 1 - scene.brightness / 100;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, 1920, 1080);
      }
      ctx.restore();
    }
    const illustrated = scene.subjects.length && options.sky !== 'Plain';
    if (scene.notice) caption(ctx, [scene.notice], options, 960, 540, 1560, 44);
    if (scene.layout === nearby) {
      if (illustrated) {
        const [x, y, w] = anchors[scene.subjects.length][0];
        NightSky.paint(ctx, scene, options, [x + w * 0.16, y - 68, w * 0.134]);
      }
      paintNearby(ctx, scene, options, target.width / 1920);
      finishPaint();
      return;
    }
    const count = scene.subjects.length;
    const scale = options.scale / 100;
    const offset = { High: -1, Centre: 0, Low: 1 }[options.position];
    const solo = scene.layout === 'Solo';
    const tails = scene.layout === 'Tail Gallery';
    const view = solo ? views.indexOf(options.view) : tails ? 3 : 0;
    const anyText = scene.subjects.some((s) => s.text.length);
    const width = Math.round((solo ? 1920 : tails ? (count === 3 ? 555 : 788) : 1000) * scale);
    const height = Math.round(
      (solo ? (view && !anyText ? 1080 : 678) : tails ? (count === 3 ? 412 : 536) : 266) * scale,
    );
    // Reuse one raster surface even when three different liveries are on screen.
    const ratio = target.width / 1920;
    if (illustrated) {
      const hero = solo
        ? [1240, (anyText ? 365 : 510) + offset * 64, 298]
        : tails
          ? [1040, 316 + offset * 78, 260]
          : [1190, 510 + offset * 35, 178];
      NightSky.paint(ctx, scene, options, hero);
    }
    if (art.width !== Math.round(width * ratio)) art.width = Math.round(width * ratio);
    if (art.height !== Math.round(height * ratio)) art.height = Math.round(height * ratio);
    scene.subjects.forEach(({ flight, text }, i) => {
      Fleet.draw(art, flight, { view, caption: false, transparent: true });
      if (solo) {
        const centre = (anyText ? 410 : 540) + offset * (view ? 20 : 84);
        ctx.drawImage(art, 960 - width / 2, centre - height / 2, width, height);
        caption(ctx, text, options, 960, 840 + offset * 32, 1640, 48);
      } else if (tails) {
        const cx = 960 + (i - (count - 1) / 2) * (count === 3 ? 612 : 852);
        const cy = (anyText ? 394 : 540) + offset * 78;
        ctx.drawImage(art, cx - width / 2, cy - height / 2, width, height);
        caption(ctx, text, options, cx, cy + height / 2 + 126, count === 3 ? 550 : 780, 34);
      } else {
        const right = i % 2;
        const cx = right ? 1350 : 570;
        const cy = 510 + (i - (count - 1) / 2) * 312 + offset * 35;
        ctx.drawImage(art, cx - width / 2, cy - height / 2, width, height);
        caption(ctx, text, options, right ? 828 : 1092, cy, 728, 38, right ? 'right' : 'left');
      }
    });
    finishPaint();
  }

  function sceneFor(home, options, ambient, layout, flights, reveal) {
    const date = new Date();
    const hour = UKTime.hour(date);
    const { from, until } = options;
    const night =
      options.night && (from < until ? hour >= from && hour < until : hour >= from || hour < until);
    const display = reveal ? 'Detailed' : ambient ? options.ambientDisplay : options.display;
    const enabled = presets[display] || options.custom;
    return {
      layout,
      phase:
        options.movement && !reduced.matches && !session?.reducedMotion
          ? Math.floor(date.getTime() / 60000) % 4
          : 0,
      background: ambient ? '#000000' : backgrounds[options.background],
      brightness: ambient ? (night ? Math.min(options.brightness, options.dim) : options.brightness) : 100,
      subjects: flights
        .slice(0, layout === nearby ? options.limit : layout === 'Solo' ? 1 : 3)
        .map((flight) => ({
          flight,
          text: layout === nearby ? nearbyLines(flight, options) : lines(flight, enabled, home, date),
        })),
    };
  }

  function preview(target, home, visible, ambient = false) {
    const options = preferences(home);
    const mode = ambient
      ? options.ambientLayout === nearby
        ? 'Nearest'
        : options.ambientSelection
      : options.selection;
    const pool = eligibleFlights(mode, visible);
    const current = session && session.home === home && session.ambient === ambient;
    const id =
      ambient && options.ambientLayout === nearby
        ? null
        : current
          ? selected
          : mode === 'Pinned'
            ? options.pin
            : null;
    const start = Math.max(
      0,
      pool.findIndex((f) => identity(f) === id),
    );
    const flights = pool.slice(start).concat(pool.slice(0, start));
    const composition = current
      ? layout
      : ambient
        ? options.ambientLayout === 'Rotate'
          ? 'Solo'
          : options.ambientLayout
        : options.layout;
    paint(target, sceneFor(home, options, ambient, composition, flights, false), options);
  }

  let session,
    selected,
    browsing,
    layout,
    reveal = false,
    wakeFailure = false,
    editor;
  let sceneKey, artKey, rotation, minute, quiet, fading;
  const currentMode = (options) =>
    session.ambient
      ? options.ambientLayout === nearby
        ? 'Nearest'
        : options.ambientSelection
      : options.selection;
  const inMotion = () => !session.reducedMotion && !reduced.matches;

  function eligibleFlights(mode, visible) {
    if (mode === 'Fleet') return Fleet.examples;
    if (mode === 'Approaching') return visible.filter((f) => f.approaching);
    if (mode === 'Overhead') return visible.filter((f) => f.overhead);
    return visible;
  }

  const identity = (f) => f.id || [f.type, f.operator, f.registration].join('/');
  function choose(options, step) {
    const mode = currentMode(options);
    const pool = eligibleFlights(mode, session.failed ? [] : session.visible);
    if (layout === nearby) {
      selected = pool[0]?.id;
      return pool.slice(0, options.limit);
    }
    const last = pool.findIndex((f) => identity(f) === selected);
    if (last < 0) browsing = false;
    let index = 0;
    if (last >= 0 && (step || browsing || mode === 'Rotation' || mode === 'Fleet'))
      index = wrap(last + step, pool.length);
    else if (mode === 'Pinned')
      index = Math.max(
        0,
        pool.findIndex((f) => f.id === options.pin),
      );
    selected = pool.length ? identity(pool[index]) : null;
    return Array.from({ length: Math.min(3, pool.length) }, (_, i) => pool[(index + i) % pool.length]);
  }

  function clearPrevious() {
    clearTimeout(fading);
    previous.hidden = true;
    previous.width = previous.height = 0;
  }

  function draw(step = 0) {
    if (!session || document.hidden || editor) return;
    const { home, ambient, failed, state } = session;
    const options = preferences(home);
    const flights = choose(options, step);
    if (layout === nearby) resolveNext(flights, options);
    const scene = sceneFor(home, options, ambient, layout, flights, reveal);
    const noInfo = options.display === 'None' || (options.display === 'Custom' && !options.custom.length);
    if (!ambient && failed && wakeFailure) scene.notice = state || 'Feed unavailable';
    else if (!ambient && !flights.length && (reveal || !noInfo))
      scene.notice =
        failed || (session.live && !session.hasReport && !session.visible.length)
          ? state || 'Feed unavailable'
          : 'Quiet sky · ' + home.name;
    if (ambient || (noInfo && !reveal)) document.body.classList.add('ambient');
    hint.textContent =
      !flights.length && failed
        ? state
        : (currentMode(options) === 'Fleet' ? 'Fleet' : layout) +
          '    ·    ← → Aircraft    ·    ↑ ↓ Layout    ·    OK Details';
    const subject = flights[0];
    canvas.setAttribute(
      'aria-label',
      scene.notice ||
        scene.subjects
          .map((s) => s.text.join(', '))
          .filter(Boolean)
          .join('. ') ||
        (subject ? 'Aircraft illustration' : 'Quiet sky'),
    );
    scene.fly = !!subject && options.sky !== 'Plain' && options.movement && inMotion();
    NightSky.fly(scene, options);
    stage.classList.toggle(
      'portrait-drift',
      !!subject &&
        (ambient || (options.sky !== 'Plain' && options.background === 'OLED black')) &&
        options.movement &&
        inMotion(),
    );
    const angle = ((subject?.heading ?? 270) * Math.PI) / 180;
    stage.style.setProperty('--drift-x', Math.round(Math.sin(angle) * 22) + 'px');
    stage.style.setProperty('--drift-y', Math.round(-Math.cos(angle) * 16) + 'px');
    const nextArt = JSON.stringify([
      layout,
      options.view,
      options.position,
      options.scale,
      options.sky,
      scene.background,
      scene.subjects.map(({ flight }) => [
        identity(flight),
        flight.operator,
        flight.type,
        flight.registration,
      ]),
    ]);
    const key = JSON.stringify([
      nextArt,
      scene.brightness,
      scene.fly,
      options.sky !== 'Plain' && scene.subjects.length ? scene.phase : 0,
      options.typography,
      scene.notice,
      scene.subjects.map((s) => s.text),
    ]);
    if (sceneKey === key) return;
    clearPrevious();
    if (artKey && nextArt !== artKey && subject && inMotion()) {
      previous.width = canvas.width;
      previous.height = canvas.height;
      previous.getContext('2d').drawImage(canvas, 0, 0);
      previous.hidden = false;
      fading = setTimeout(clearPrevious, 850);
    }
    // Canvas paints are synchronous. The old frame can fade only after the new artwork is ready.
    paint(canvas, scene, options);
    sceneKey = key;
    artKey = nextArt;
  }

  function schedule() {
    clearTimeout(rotation);
    clearTimeout(minute);
    if (!session || document.hidden || editor) return;
    const options = preferences(session.home);
    const rotateLayout = session.ambient && options.ambientLayout === 'Rotate';
    const rotateFlights = ['Rotation', 'Fleet'].includes(currentMode(options));
    if (rotateLayout || rotateFlights)
      rotation = setTimeout(() => {
        if (rotateLayout) layout = cycle(layouts, layout, 1);
        draw(rotateFlights ? 1 : 0);
        schedule();
      }, options.interval * 1000);
    const display = session.ambient ? options.ambientDisplay : options.display;
    if (
      (options.sky !== 'Plain' && options.movement && inMotion()) ||
      (session.ambient && options.night) ||
      (presets[display] || options.custom).includes('time')
    ) {
      const atMinute = () => {
        draw();
        minute = setTimeout(atMinute, 60000 - (Date.now() % 60000));
      };
      minute = setTimeout(atMinute, 60000 - (Date.now() % 60000));
    }
  }

  function wake() {
    if (!session || session.ambient || editor || document.hidden) return;
    const options = preferences(session.home);
    const hide =
      !reveal && (options.display === 'None' || (options.display === 'Custom' && !options.custom.length));
    document.body.classList.toggle('ambient', hide);
    clearTimeout(quiet);
    quiet = setTimeout(() => {
      document.body.classList.add('ambient');
      if (reveal || wakeFailure) {
        reveal = wakeFailure = false;
        draw();
      }
    }, 6000);
  }

  function stop() {
    if (!session && !art.width) return;
    session = selected = sceneKey = artKey = null;
    browsing = reveal = wakeFailure = false;
    clearTimeout(quiet);
    clearTimeout(rotation);
    clearTimeout(minute);
    clearPrevious();
    art.width = art.height = 0;
    document.body.classList.remove('ambient');
    stage.classList.remove('portrait-drift');
    NightSky.stop();
  }

  function render(next) {
    if (document.hidden) return;
    const leavingAmbient = session?.ambient && !next.ambient;
    const entering =
      !session ||
      next.home !== session.home ||
      next.ambient !== session.ambient ||
      next.live !== session.live ||
      next.home.portrait !== session.options;
    if (entering) stop();
    session = { ...next, options: next.home.portrait };
    if (entering) {
      const options = preferences(next.home);
      wakeFailure = leavingAmbient && next.failed && options.selection !== 'Fleet';
      layout = next.ambient
        ? options.ambientLayout === 'Rotate'
          ? 'Solo'
          : options.ambientLayout
        : options.layout;
      wake();
      schedule();
    }
    draw();
  }

  function key(code) {
    if (!session || session.ambient || editor) return false;
    let step = 0;
    if (code === 13) reveal = !reveal;
    else if (code === 37 || code === 39) {
      step = code === 37 ? -1 : 1;
      browsing = true;
    } else if (code === 38 || code === 40) {
      layout = cycle(layouts, layout, code === 38 ? -1 : 1);
    } else return false;
    wake();
    draw(step);
    schedule();
    return true;
  }

  canvas.addEventListener('click', () => key(13));
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (key(event.deltaY < 0 ? 37 : 39)) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    { passive: false },
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });

  function pin(home, id) {
    home.portrait = { ...home.portrait, selection: 'Pinned', pin: id };
    save();
  }

  const selections = ['Nearest', 'Approaching', 'Overhead', 'Rotation', 'Pinned', 'Fleet'];
  const displays = [...Object.keys(presets), 'Custom'];
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const onOff = [false, true];
  const percent = (n) => n + '%';
  const pages = {
    Portrait: [
      ['selection', 'Aircraft', selections],
      ['layout', 'Composition', layouts],
      ['view', 'Solo detail', views],
      ['display', 'Information', displays],
      ['background', 'Background', Object.keys(backgrounds)],
      ['typography', 'Typography', Object.keys(typefaces)],
      ['scale', 'Artwork size', [70, 85, 100], percent],
      ['position', 'Position', ['High', 'Centre', 'Low']],
      ['sky', 'Sky artwork', ['Moon chase', 'Frost', 'Plain']],
      ['movement', 'Gentle movement', onOff],
    ],
    Ambient: [
      ['idle', 'Start after', [0, 1, 2, 5, 10, 15, 30], (v) => (v ? v + ' min' : 'Off')],
      ['ambientLayout', 'Composition', [nearby, ...layouts, 'Rotate']],
      ['limit', 'Maximum aircraft', [1, 2, 3, 4, 5, 6]],
      ['idleDashboard', 'Idle dashboard', ['Ambient', 'Storyteller', 'Postcards', 'Cat Mode']],
      ['facts', 'Occasional stories', onOff],
      ['ambientSelection', 'Aircraft', selections],
      ['ambientDisplay', 'Information', displays],
      ['interval', 'Rotation interval', [15, 30, 60, 120], (v) => v + ' sec'],
      ['movement', 'Gentle movement', onOff],
      ['brightness', 'Brightness', [25, 40, 55, 70, 85, 100], percent],
      ['sky', 'Sky artwork', ['Moon chase', 'Frost', 'Plain']],
    ],
    'Nearby fields': Object.entries(nearbyFields).map(([key, label]) => [key, label, onOff]),
    Night: [
      ['night', 'Dim Ambient at night', onOff],
      ['from', 'From', hours, (h) => clock(h) + ':00'],
      ['until', 'Until', hours, (h) => clock(h) + ':00'],
      ['dim', 'Night brightness', [10, 20, 35, 50, 65], percent],
    ],
    'Custom fields': Object.entries(fields).map(([key, label]) => [key, label, onOff]),
  };

  function settings(home, persist, onClose) {
    if (editor) return;
    const options = preferences(home);
    let page = 'Portrait';
    const panel = document.createElement('dialog');
    editor = panel;
    schedule();
    clearTimeout(quiet);
    panel.id = 'portrait-settings';
    panel.setAttribute('aria-labelledby', 'portrait-title');
    panel.innerHTML = `
      <div class="portrait-sample">
        <h2 id="portrait-title">Portrait &amp; Ambient</h2>
        <p></p>
        <canvas width="800" height="450" aria-label="Example aircraft preview"></canvas>
        <small>Fleet preview · Sample data</small>
        <p class="portrait-note"></p>
        <small>↑ ↓ Move &nbsp; ← → Change &nbsp; Green Save &nbsp; Back Cancel</small>
      </div>
      <div class="portrait-form">
        <button class="portrait-page"></button>
        <div class="portrait-rows"></div>
        <div class="portrait-actions"><button>Save changes</button><button>Cancel</button></div>
      </div>`;
    document.body.append(panel);
    const sample = panel.querySelector('canvas');
    const pageButton = panel.querySelector('.portrait-page');
    const rows = panel.querySelector('.portrait-rows');
    const [apply, cancel] = panel.querySelectorAll('.portrait-actions button');
    panel.querySelector('p').textContent = home.name;
    const routesForPreview = Object.values(sampleRoutes);
    const flights = Fleet.examples.slice(0, 6).map((f, i) => ({
      ...f,
      route: routesForPreview[i],
      callsign: (f.operator || 'TST') + (101 + i),
      alt: 18300 + i * 4200,
      speed: 351 + i * 20,
      heading: 126 + i * 45,
      bearing: 32 + i * 74,
      distance: 4.2 + i * 2.1,
      id: '408C0' + i,
    }));

    function refresh() {
      const ambient = page === 'Ambient' || page === 'Night' || page === 'Nearby fields';
      const draft = { ...options };
      if (page === 'Nearby fields') draft.ambientLayout = nearby;
      if (page === 'Custom fields') draft.display = 'Custom';
      const layout = ambient
        ? draft.ambientLayout === 'Rotate'
          ? 'Solo'
          : draft.ambientLayout
        : draft.layout;
      const scene = sceneFor(home, draft, ambient, layout, flights, false);
      const selection = ambient ? draft.ambientSelection : draft.selection;
      let note =
        'Sky artwork, size and typography apply to Portrait and Ambient. Choose Plain for aircraft alone.';
      if (ambient) note = 'Ambient uses pure black. The rotation interval also applies to Portrait.';
      if (selection === 'Fleet')
        note = 'Fleet cycles the illustrated collection independently of nearby aircraft.';
      if (selection === 'Pinned')
        note = 'Pin an aircraft from Flights. When it leaves the area, the nearest aircraft takes its place.';
      if (page === 'Custom fields')
        note =
          'Choose Custom under Information in Portrait or Ambient to use these fields. Unavailable data stays hidden.';
      if (layout === nearby)
        note =
          'The nearest aircraft is largest, closest to the centre. Edit Nearby fields on the next page. Routes are callsign matches. Missing flight numbers use the callsign.';
      if (page === 'Nearby fields')
        note =
          'Turn off all fields for artwork alone. ADSBDB matches public callsigns to routes, which can differ from actual flights.';
      if (page === 'Ambient' && draft.facts)
        note =
          'Every 2½ minutes, an overhead or approaching flight can open a story for 24 seconds. Live stories use your OpenAI allowance. Turn this off for an uninterrupted sky.';
      if (page === 'Night') {
        if (draft.night) scene.brightness = Math.min(draft.brightness, draft.dim);
        note = 'UK time. Matching hours dim all day. Night brightness never exceeds the Ambient setting.';
      }
      if (page === 'Ambient' && draft.idleDashboard !== 'Ambient')
        note =
          'On idle, ' +
          draft.idleDashboard +
          ' will play automatically. Live stories use your OpenAI allowance. The remaining controls configure the Ambient dashboard.';
      panel.querySelector('.portrait-note').textContent = note;
      paint(sample, scene, draft);
    }

    function build() {
      pageButton.textContent = '‹    ' + page + '    ›';
      rows.replaceChildren();
      for (const [name, label, values, format] of pages[page]) {
        const row = document.createElement('button');
        const value = document.createElement('span');
        if (page === 'Ambient') {
          if (
            options.ambientLayout === nearby &&
            ['ambientSelection', 'ambientDisplay', 'interval'].includes(name)
          )
            continue;
          if (options.ambientLayout !== nearby && name === 'limit') continue;
        }
        const custom = page === 'Custom fields' || page === 'Nearby fields';
        const list = page === 'Nearby fields' ? 'nearbyFields' : 'custom';
        const read = () => (custom ? options[list].includes(name) : options[name]);
        function update() {
          const v = read();
          value.textContent = format ? format(v) : values === onOff ? (v ? 'On' : 'Off') : v;
        }
        row.append(label, value);
        row.adjust = (step) => {
          const v = cycle(values, read(), step);
          if (custom) options[list] = v ? [...options[list], name] : options[list].filter((k) => k !== name);
          else options[name] = v;
          if (page === 'Nearby fields') {
            rows.lastChild.textContent = options.nearbyFields.length
              ? 'Hide all information'
              : 'Show all information';
          }
          if (name === 'ambientLayout') {
            build();
            rows.children[1].focus();
            return;
          }
          update();
          refresh();
        };
        row.onclick = () => row.adjust(1);
        update();
        rows.append(row);
      }
      if (page === 'Nearby fields') {
        const toggle = document.createElement('button');
        toggle.textContent = options.nearbyFields.length ? 'Hide all information' : 'Show all information';
        toggle.onclick = () => {
          options.nearbyFields = options.nearbyFields.length ? [] : Object.keys(nearbyFields);
          build();
          rows.lastChild.focus();
        };
        rows.append(toggle);
      }
      refresh();
    }

    function finish(accept) {
      if (!editor) return;
      if (accept) {
        home.portrait = options;
        persist();
      }
      panel.close();
      panel.remove();
      editor = null;
      if (session) render(session);
      schedule();
      wake();
      onClose?.();
    }
    pageButton.adjust = (step) => {
      page = cycle(Object.keys(pages), page, step);
      build();
    };
    pageButton.onclick = () => pageButton.adjust(1);
    apply.onclick = () => finish(true);
    cancel.onclick = () => finish(false);
    panel.oncancel = (event) => {
      event.preventDefault();
      finish(false);
    };
    function move(step) {
      const buttons = Array.from(panel.querySelectorAll('button'));
      buttons[wrap(buttons.indexOf(document.activeElement) + step, buttons.length)].focus();
    }
    panel.onkeydown = (event) => {
      const code = event.keyCode;
      const active = document.activeElement;
      event.stopPropagation();
      if (code === 461 || code === 27) finish(false);
      else if (code === 404 || event.key?.toLowerCase() === 'g') finish(true);
      else if (code === 37 || code === 39) {
        if (active.adjust) active.adjust(code === 37 ? -1 : 1);
        else (active === apply ? cancel : apply).focus();
      } else if (code === 38 || code === 40) move(code === 38 ? -1 : 1);
      else if (code === 13) {
        if (!event.repeat) active.click();
      } else return;
      event.preventDefault();
    };
    panel.onwheel = (event) => {
      event.stopPropagation();
      event.preventDefault();
      move(event.deltaY < 0 ? -1 : 1);
    };
    build();
    panel.showModal();
    pageButton.focus();
  }

  return {
    render,
    stop,
    wake,
    key,
    pin,
    preview,
    settings,
    get editing() {
      return !!editor;
    },
    track,
    routeFor,
    selectedId: () => (session && currentMode(preferences(session.home)) !== 'Fleet' ? selected : null),
    idleMs: (home) => preferences(home).idle * 60000,
  };
}
