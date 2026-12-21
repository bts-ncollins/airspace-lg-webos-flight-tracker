'use strict';
function createLookout({ prefs, feed, reduced, flightNames, altitude, where }) {
  const background = new Image();
  background.src = 'lookout.png';
  // T3WebOS coat colours and markings, drawn on a 32-pixel sprite grid.
  const coats = [
    ['#b78661', '#5b3938', '#efbe8b', '#fff0d0', '#aee677', '#ffd37b'],
    ['#8992a8', '#414862', '#bfc9db', '#fffaf1', '#83e1c0', '#98e4ff'],
  ];
  const sprites = document.createElement('canvas');
  sprites.width = 220;
  sprites.height = 67;
  let last = '';
  function cat(g, which, x, t, love, action) {
    const [fur, shade, light, bib, eye, tag] = coats[which],
      ink = '#150f2d',
      pink = '#ff9297';
    const n = which ? 9 : 11;
    g.save();
    g.translate(x, 936);
    g.scale(n, n);
    function box(x, y, w, h, c) {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    }
    function round(x, y, w, h, c) {
      box(x + 2, y, w - 4, h, c);
      box(x + 1, y + 1, w - 2, h - 2, c);
      box(x, y + 2, w, h - 4, c);
    }
    const sign = which ? 1 : -1;
    // Tail starts behind the haunch and curls up at the tip.
    for (let j = 0; j < 17; j++) {
      const y = -4 - Math.round((j / 16) ** 3 * (6 + Math.sin(t + which) * 3));
      const x = sign * (6 + j);
      round(x - 3, y - 2, which ? 5 : 7, which ? 5 : 7, ink);
      box(x - 1, y - 1, which ? 2 : 4, which ? 3 : 5, j > 13 ? light : shade);
    }
    round(-10, -17, 20, 17, ink);
    round(-9, -17, 18, 16, shade);
    round(-7, -17, 14, 13, fur);
    round(-5, -16, 10, 13, bib);
    for (const j of [-1, 1]) {
      round(j * 5 - 3, -5, 6, 5, ink);
      round(j * 5 - 2, -4, 4, 3, bib);
    }
    const bob = action === 'eat' ? 3 : love ? -2 : 0;
    g.translate(0, bob);
    for (const j of [-1, 1]) {
      g.save();
      g.scale(j, 1);
      for (let k = 0; k < 8; k++) {
        box(8 - k, -31 + k, k + 3, 2, ink);
        if (k > 0) box(9 - k, -31 + k, k + 1, 1, light);
        if (k > 2) box(10 - k, -31 + k, k - 1, 1, pink);
      }
      g.restore();
    }
    round(-11, -25, 22, 13, ink);
    round(-10, -25, 20, 12, fur);
    if (!which) {
      for (const j of [-1, 1]) {
        for (let i = 0; i < 4; i++) box(j * (10 - i) - 2, -18 + i * 2, 5, 3, i % 2 ? light : fur);
        box(j * 3 - 1, -25, 2, 3, shade);
        box(j * 8 - 2, -21, 4, 1, shade);
        box(j * 8 - 2, -18, 4, 1, shade);
      }
      box(-1, -25, 2, 4, shade);
      box(-7, -13, 14, 2, light);
      box(-5, -11, 10, 2, bib);
    } else {
      box(-1, -24, 2, 10, bib);
      box(-2, -20, 4, 6, bib);
      box(-4, -17, 8, 4, bib);
    }
    const blink = love || action === 'eat' || (Math.floor(t * 2) + which * 6) % 15 === 0;
    for (const j of [-1, 1]) {
      const a = j * 5;
      if (blink) {
        box(a - 2, -19, 4, 1, ink);
        box(a - 1, -20, 2, 1, ink);
      } else {
        box(a - 2, -21, 4, 5, ink);
        box(a - 1, -20, 3, 3, eye);
        box(a - 1, -21, 1, 3, ink);
        box(a, -21, 1, 1, 'white');
      }
      box(j * 3 - 2, -16, 4, 3, bib);
      box(j * 10 - 3, -16, 6, 1, bib);
      box(j * 11 - 2, -14, 5, 1, bib);
    }
    box(-1, -17, 2, 1, pink);
    box(-1, -16, 2, 1, ink);
    box(-2, -15, 1, 1, ink);
    box(1, -15, 1, 1, ink);
    box(-5, -10, 10, 1, shade);
    box(-1, -10, 3, 3, tag);
    box(0, -10, 1, 1, '#fff');
    if (action === 'eat' || action === 'talk') {
      box(-1, -15, 3, 2, ink);
      box(0, -14, 1, 1, pink);
    }
    if (action === 'catch') {
      round(-sign * 10 - 3, -12, 7, 8, ink);
      round(-sign * 10 - 2, -11, 5, 6, bib);
      box(-sign * 10 - 1, -9, 3, 2, pink);
    }
    if (love)
      ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((r, i) =>
        [...r].forEach((v, j) => {
          if (v === '1') box(j - 3, i - 40, 1, 1, '#ff729f');
        }),
      );
    g.restore();
  }
  function paint(g, f, time, pet, small = false, actions = []) {
    const t = reduced() ? 1 : time / 1000;
    g.clearRect(0, 0, 1920, 1080);
    if (background.naturalWidth) g.drawImage(background, 0, 0, 1920, 1080);
    else {
      g.fillStyle = '#101552';
      g.fillRect(0, 0, 1920, 1080);
    }
    const label = (s, x, y, size, c = '#fff3cc') => {
      g.font = 'bold ' + size + 'px monospace';
      g.textAlign = 'center';
      g.fillStyle = c;
      g.fillText(s, x, y, 1440);
    };
    if (f) {
      const key = [f.id, f.type, f.operator, f.registration].join('/');
      if (last !== key) {
        Fleet.draw(sprites, f, { view: 0, transparent: true });
        last = key;
      }
      g.imageSmoothingEnabled = false;
      const cx = 960 + Math.round(Math.sin(t * 0.22) * 44);
      if (small) g.drawImage(sprites, cx - 550, 112, 1100, 335);
      else g.drawImage(sprites, cx - 510, 100, 1020, 311);
      g.imageSmoothingEnabled = true;
      if (!small) {
        const { airline, journey, number } = flightNames(f);
        const callsign = f.callsign || 'Callsign unavailable';
        const identity = [airline, number !== callsign && number, callsign, !f.callsign && f.name].filter(
          Boolean,
        );
        label(journey, 960, 408, 41);
        label(
          [...identity, altitude(f), UK.speed(f.speed), where(f)].filter(Boolean).join('  ·  '),
          960,
          453,
          32,
          '#bfeaff',
        );
      }
    } else if (!small) label(feed.failed ? feed.state : 'Listening for the next flight…', 960, 330, 40);
    cat(g, 0, 735, t, pet === 0, actions[0]);
    cat(g, 1, 1168, t, pet === 1, actions[1]);
    if (!small) {
      label('Aristotle', 735, 1002, 33, '#ffd37b');
      label('Primrose', 1168, 1002, 33, '#98e4ff');
      label(prefs.live ? 'LIVE SKY' : 'PRACTICE', 225, 106, 27, '#b3c8f7');
    }
  }
  return { paint, background };
}
