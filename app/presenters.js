'use strict';
// Adapted from the household's T3WebOS Cat Alley and Evening Bulletin.
function presenters(g, reduced) {
  const catCoats = [
    {
      name: 'Aristotle',
      breed: 'Siberian forest cat',
      fur: '#b78661',
      shade: '#5b3938',
      light: '#efbe8b',
      bib: '#fff0d0',
      eyes: '#aee677',
      tag: '#ffd37b',
      tabby: true,
      long: true,
    },
    {
      name: 'Primrose',
      breed: 'Grey & white',
      fur: '#8992a8',
      shade: '#414862',
      light: '#bfc9db',
      bib: '#fffaf1',
      eyes: '#83e1c0',
      tag: '#98e4ff',
      blaze: true,
    },
  ];
  const pi = Math.PI,
    sin = Math.sin,
    ink = '#241c32',
    blush = '#ec9a94';
  let clock = 0,
    still = false;
  function oval(x, y, w, h, color, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, w, h, angle, 0, 2 * pi);
    g.fillStyle = color;
    g.fill();
  }
  function shape(d, fill, stroke, width = 2) {
    const p = new Path2D(d);
    if (fill) {
      g.fillStyle = fill;
      g.fill(p);
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke(p);
    }
  }
  function gradient(y, end, ...colors) {
    const ramp = g.createLinearGradient(0, y, 0, end);
    colors.forEach((c, i) => ramp.addColorStop(i / (colors.length - 1), c));
    return ramp;
  }
  function local(x, y, angle, draw) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    draw();
    g.restore();
  }

  function head(c, nap, eat, hello) {
    const p = c.cat,
      t = clock + c.seed;
    const blink = nap > 0.6 || eat > 0.45 || hello || (t % 4.2 < 0.14 && !still);
    const face = gradient(-49, 39, p.light, p.fur, p.fur);
    const tilt = 0.04 * sin(t * 1.3) + 0.18 * nap + 0.32 * eat;
    local(
      52 + nap * 6 + eat * 11 + hello * 5,
      -98 + nap * 66 + eat * (44 + 4 * sin(t * 12)) + c.bob,
      tilt,
      () => {
        for (const side of [-1, 1])
          local(side * 29, -26, side * (0.2 + 0.09 * sin(2 * t + side)), () => {
            g.scale(side, 1);
            shape('M-23 2Q-8 -23 12 -39Q21 -25 17 14Z', p.mask ? p.shade : p.fur, ink, 3);
            shape('M-9 -7L10 -31L13 2Z', blush);
            if (p.long) shape('M3 -27L16 -48L13 -32L22 -37L16 -16Z', p.shade);
          });
        shape('M-46 -16Q-37 -44 0 -41Q39 -43 46 -13Q61 35 4 40Q-55 40 -46 -16Z', face, ink, 3);
        if (p.mask) oval(4, 5, 39, 32, p.shade);
        if (p.blaze) shape('M2 -31Q-3 1 -21 11L-36 19Q-27 37 3 39Q35 35 40 18Q12 14 2 -31', '#fffaf1');
        if (p.tabby) {
          shape('M-19 -37L-9 -14L-9 -38M-4 -40L3 -17L9 -40M15 -38L14 -17L26 -34', p.shade);
          for (const s of [-1, 1]) {
            g.save();
            g.scale(s, 1);
            shape('M46 -7L32 -2L46 0M47 6L29 10L46 15', p.shade);
            g.restore();
          }
        }
        if (p.long)
          for (const s of [-1, 1]) {
            g.save();
            g.scale(s, 1);
            shape('M41 -15L56 2L48 1L60 15L49 13L54 24L40 22L43 32L19 29L23 18L34 10Z', p.light);
            shape('M38 8L52 14L39 15L44 23L28 19Z', p.shade);
            g.restore();
          }
        for (const side of [-1, 1]) {
          const x = side * 21 + 4;
          if (blink) shape('M' + (x - 9) + ' 1q9 ' + (nap > 0.6 ? 9 : -9) + ' 18 0', null, ink, 4);
          else {
            oval(x, -1, 11, 13, ink);
            oval(x, -1, 9, 10.5, p.eyes);
            oval(x + 1, -2, 6.7, 10, '#17152b');
            oval(x - 2, -6, 3.4, 3.5, '#fffce0');
            oval(x + 4, 3, 1.4, 1.6, '#f6fff4');
          }
          oval(side * 11 + 5, 18, 15, 11, p.bib);
          for (let j = 0; j < 3; j++) {
            shape(
              'M' +
                (side * 18 + 4) +
                ' ' +
                (15 + j * 4) +
                'q' +
                side * 19 +
                ' -4 ' +
                side * 40 +
                ' ' +
                (-6 + j * 6),
              null,
              '#ffedd2bf',
              1.55,
            );
          }
        }
        shape('M-2 11Q4 8 11 11Q12 14 5 18Q-3 14 -2 11', blush, ink, 1.7);
        shape('M5 18Q3 25 -4 22M5 18Q8 25 14 21', null, ink, 1.8);
        if (c.speaking && !still && sin(clock * 13) > 0.1) oval(6, 25, 4, 4, blush);
      },
    );
  }

  function present(time, lead) {
    clock = time;
    still = reduced();
    for (const i of [0, 1]) {
      const p = catCoats[i];
      local(i ? 555 : 232, 360, 0, () => {
        const size = i ? 2.25 : 2.65;
        g.scale(size, size);
        oval(0, -4, 49, 57, p.fur);
        oval(0, 0, 34, 46, p.bib);
        local(-52, 37, 0, () =>
          head(
            { cat: p, speaking: lead === i, bob: lead === i ? sin(time * 6) * 1.2 : 0, seed: i * 2 },
            0,
            0,
            0,
          ),
        );
        shape('M-30 -19L0 -8L30 -19L29 5L0 -6L-29 5Z', p.tag, ink, 1.5);
        oval(0, -7, 6, 7, p.shade);
      });
    }
    g.fillStyle = '#122846';
    g.fillRect(0, 377, 800, 83);
    g.fillStyle = '#50d2ed';
    g.fillRect(0, 377, 800, 5);
    for (const [i, x] of [232, 555].entries()) {
      for (const j of [-1, 1]) oval(x + j * 55, 381, 34, 15, catCoats[i].bib);
      g.fillStyle = lead === i ? '#a5f9fc' : '#9eb3ce';
      g.font = 'bold 31px Arial';
      g.textAlign = 'center';
      g.fillText(catCoats[i].name, x, 436);
      if (i === lead) oval(x - 98, 424, 8, 8, '#74ffe7');
    }
    local(396, 377, 0, () => {
      if (lead) g.scale(-1, 1);
      shape('M0 0V-52L-26 -76', null, '#060f1b', 12);
      oval(-35, -83, 26, 18, '#070f1a', 0.6);
      oval(-40, -87, 16, 4, '#455570', 0.6);
    });
  }

  return present;
}
