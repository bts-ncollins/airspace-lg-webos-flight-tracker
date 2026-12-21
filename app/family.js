'use strict';
function createFamily(context) {
  const {
    prefs,
    feed,
    save,
    dismiss,
    cancelIdle,
    render,
    wake,
    gallery,
    reduced,
    Journal,
    Portrait,
    CatWatch,
    Lookout,
  } = context;
  const panel = document.createElement('dialog');
  panel.id = 'family';
  panel.innerHTML = `<canvas width="1920" height="1080"></canvas><div class="play"></div><button class="return">Back</button>`;
  document.body.append(panel);
  const canvas = panel.querySelector('canvas'),
    ctx = canvas.getContext('2d'),
    play = panel.querySelector('.play');
  let dim,
    pet = -1,
    until = 0,
    nextPlane = 0,
    subject;
  let mode,
    timer,
    index = 0;
  const terrace = Terrace({ context, panel, ctx, play, control });
  const academy = Academy({ context, panel, ctx, play, control, text, dusk, pixelJet, close });
  const bulletin = Bulletin({ context, panel, ctx, play, control });
  function open(which) {
    dismiss();
    cancelIdle();
    mode = which;
    panel.className = which;
    panel.showModal();
    index = 0;
    subject = null;
    nextPlane = Date.now() + 30000;
    pet = -1;
    draw();
  }
  function close() {
    if (mode === 'cats') CatWatch.close();
    if (mode === 'terrace') terrace.close();
    if (mode === 'bedtime') bulletin.close();
    if (mode === 'quiz') academy.stop();
    clearTimeout(dim);
    clearTimeout(timer);
    panel.close();
    mode = null;
    play.replaceChildren();
    render();
    wake();
  }
  panel.querySelector('button').onclick = close;
  panel.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  function control(label, fn) {
    const el = document.createElement('button');
    el.textContent = label;
    el.onclick = fn;
    play.append(el);
    return el;
  }
  function move(step) {
    const all = [...panel.querySelectorAll('button:not(:disabled)')];
    all[(all.indexOf(document.activeElement) + step + all.length) % all.length]?.focus();
  }
  panel.onkeydown = (e) => {
    wakeCats();
    e.stopPropagation();
    const k = e.keyCode;
    if (mode === 'terrace' && terrace.key(e)) return;
    if (mode === 'quiz' && academy.key(k)) {
      e.preventDefault();
      return;
    }
    if (k === 27 || k === 461) close();
    else if (k === 404 || e.key === 'g') {
      close();
      gallery();
    } else if (mode === 'bedtime' && k === 49) {
      if (!e.repeat) bulletin.toggleSound();
    } else if (mode === 'bedtime' && (k === 37 || k === 39)) {
      bulletin.step(k === 37 ? -1 : 1);
    } else if (mode === 'cats' && k >= 37 && k <= 40) {
      if (k === 37 || k === 39) shift(k === 37 ? -1 : 1);
      else move(k === 38 ? -1 : 1);
    } else if (mode === 'atlas' && k >= 37 && k <= 40 && Journal.collection().length) {
      const len = Journal.collection().length;
      index = (index + { 37: -1, 38: -3, 39: 1, 40: 3 }[k] + len * 3) % len;
      draw();
    } else if (k >= 37 && k <= 40) move(k <= 38 ? -1 : 1);
    else if (k === 13) {
      if (!e.repeat) document.activeElement.click();
    } else return;
    e.preventDefault();
  };
  panel.onwheel = (e) => {
    e.preventDefault();
    if (!e.deltaY) return;
    wakeCats();
    move(Math.sign(e.deltaY));
  };
  function text(g, s, x, y, size, colour = '#fff7d9', width = 1720) {
    g.font = 'bold ' + size + 'px monospace';
    g.fillStyle = colour;
    g.textAlign = 'center';
    g.fillText(s, x, y, width);
  }
  function dusk(g) {
    g.fillStyle = '#100d32';
    g.fillRect(0, 0, 1920, 1080);
    for (let i = 0; i < 93; i++) {
      g.fillStyle = ['#a095e5', '#58467f', '#ffe0ba'][i % 3];
      g.fillRect((i * 401) % 1920, (i * i * 59) % 840, 4, 4);
    }
    for (let i = 0; i < 64; i++) {
      const h = 48 + ((i * 127 + i * i * 43) % 140);
      g.fillStyle = '#27235d';
      g.fillRect(i * 30, 1080 - h, 30, h);
      g.fillStyle = i % 5 ? '#9180b9' : '#ffd780';
      g.fillRect(i * 30 + 8, 1096 - h, 6, 8);
    }
  }
  function pixelJet(g, f) {
    const c = document.createElement('canvas');
    c.width = 198;
    c.height = 60;
    Fleet.draw(c, f);
    g.imageSmoothingEnabled = false;
    g.drawImage(c, 366, 228, 1188, 360);
    g.imageSmoothingEnabled = true;
  }
  function dayStamp(d) {
    return UKTime.day(d);
  }
  function logFlights(list) {
    if (!prefs.live || !feed.reportTime || feed.failed) return;
    const date = new Date(feed.reportTime * 1000);
    const day = dayStamp(date);
    if (day !== dayStamp(new Date())) return;
    const log =
      feed.home.observations?.day === day
        ? feed.home.observations
        : { day, ids: {}, hours: Array(24).fill(0) };
    if (log.time === feed.reportTime) return;
    log.time = feed.reportTime;
    for (const f of list) {
      if (f.ground || !/^[a-f0-9]{6}$/i.test(f.id)) continue;
      if (!log.ids[f.id]) {
        log.ids[f.id] = 1;
        log.hours[UKTime.hour(date)]++;
        if (!log.first)
          log.first = {
            name: f.name,
            time: UKTime.clock(date),
          };
      }
      if (f.alt != null && (!log.high || f.alt > log.high.alt)) log.high = { name: f.name, alt: f.alt };
      if (!log.closest || f.distance < log.closest.distance)
        log.closest = { name: f.name, distance: f.distance };
    }
    feed.home.observations = log;
    save();
  }
  function todaysLog() {
    return feed.home.observations?.day === dayStamp(new Date()) ? feed.home.observations : null;
  }
  function atlas(g, small = false) {
    const list = Journal.collection()
      .slice()
      .sort(
        (a, b) =>
          (a.country || '').localeCompare(b.country || '') || a.destination.localeCompare(b.destination),
      );
    const countries = new Set(list.map((c) => c.country).filter(Boolean));
    g.fillStyle = '#102c32';
    g.fillRect(0, 0, 1920, 1080);
    text(g, prefs.live ? 'MY FLIGHT ATLAS' : 'SAMPLE ATLAS', 960, 122, small ? 105 : 55);
    const total = list.length + ' airports   ·   ' + countries.size + ' countries';
    if (!small) text(g, total, 295, 122, 29, '#90edd2', 405);
    if (!list.length) {
      text(g, 'Waiting for a route match', 960, 535, 65);
      return;
    }
    const offset = small ? 0 : Math.floor(index / 6) * 6;
    const cards = list.slice(offset, offset + 6);
    const scratch = document.createElement('canvas');
    scratch.width = 576;
    scratch.height = 324;
    cards.forEach((c, i) => {
      const x = 116 + (i % 3) * 580,
        y = 190 + Math.floor(i / 3) * 407;
      function repaint() {
        if (
          small
            ? g.canvas.dataset.scene !== 'Flight atlas'
            : mode !== 'atlas' || Math.floor(index / 6) * 6 !== offset || !b.isConnected
        )
          return;
        g.save();
        if (small) g.scale(g.canvas.width / 1920, g.canvas.height / 1080);
        Cards.draw(scratch, c);
        g.drawImage(scratch, x, y, 526, 296);
        g.restore();
      }
      Cards.draw(scratch, c, repaint);
      g.drawImage(scratch, x, y, 526, 296);
      if (small) return;
      const b = control(c.destination + '  ' + (c.country || c.city || ''), () => {
        close();
        Journal.open('cards', c);
      });
      b.style.left = x / 19.2 + 'vw';
      b.style.top = y / 19.2 + 'vw';
      b.onfocus = () => {
        index = offset + i;
      };
      if (offset + i === index) b.focus();
    });
    if (!small && list.length > 6)
      text(g, '← →   ' + (Math.floor(index / 6) + 1) + ' / ' + Math.ceil(list.length / 6), 960, 1030, 30);
  }
  function wakeCats() {
    clearTimeout(dim);
    panel.classList.remove('quiet');
    if (mode === 'cats') dim = setTimeout(() => panel.classList.add('quiet'), 6000);
  }
  panel.onpointermove = wakeCats;
  function shift(n) {
    const i = Math.max(
      0,
      feed.visible.findIndex((f) => f.id === subject),
    );
    const next = feed.visible[(i + n + feed.visible.length) % feed.visible.length];
    subject = next?.id;
    if (next && prefs.live) Portrait.track([next]);
    nextPlane = Date.now() + 30000;
    cats();
  }
  function cats() {
    clearTimeout(timer);
    if (mode !== 'cats' || document.hidden) return;
    if (Date.now() >= nextPlane) return shift(1);
    const flight = feed.visible.find((f) => f.id === subject) || feed.visible[0];
    if (flight && flight.id !== subject && prefs.live) Portrait.track([flight]);
    subject = flight?.id;
    CatWatch.paint(ctx, flight, Date.now(), Date.now() < until ? pet : -1);
    timer = setTimeout(cats, reduced() ? 1100 : 480);
  }
  document.addEventListener('visibilitychange', cats);
  function draw() {
    clearTimeout(timer);
    play.replaceChildren();
    if (mode === 'cats') {
      [0, 1].forEach((i) =>
        control(i ? 'Pet Primrose' : 'Pet Aristotle', () => {
          pet = i;
          until = Date.now() + 2200;
          cats();
        }),
      );
      CatWatch.setup(control, cats);
      play.firstChild.focus();
      wakeCats();
      cats();
    }
    if (mode === 'terrace') terrace.open();
    if (mode === 'quiz') academy.home();
    if (mode === 'atlas') atlas(ctx);
    if (mode === 'bedtime') {
      bulletin.open(todaysLog());
    }
  }
  function preview(c, which) {
    const g = c.getContext('2d');
    g.save();
    g.scale(c.width / 1920, c.height / 1080);
    dusk(g);
    if (which === 'cats') {
      const paint = () => {
        g.save();
        g.scale(c.width / 1920, c.height / 1080);
        Lookout.paint(g, feed.visible[0], 1000, -1, true);
        g.restore();
      };
      g.restore();
      if (Lookout.background.complete) paint();
      else Lookout.background.addEventListener('load', paint, { once: true });
      return;
    }
    if (which === 'atlas') {
      atlas(g, true);
      g.restore();
      return;
    }
    if (which === 'bedtime') {
      bulletin.preview(g, todaysLog());
      g.restore();
      return;
    }
    pixelJet(g, sampleTraffic()[2]);
    text(g, 'SKY QUIZ', 960, 805, 128, '#ffd672');
    g.restore();
  }
  return {
    open,
    close,
    preview,
    logFlights,
    get catSubject() {
      return mode === 'cats' ? subject : null;
    },
    get mode() {
      return mode;
    },
    get active() {
      return panel.open;
    },
  };
}
