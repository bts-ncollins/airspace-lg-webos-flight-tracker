'use strict';
function createCatWatch({ prefs, save, reduced, flightNames, dialog, LocalNarrator, Lookout }) {
  const modes = ['Flight', 'Cat chat', 'Art only'];
  const names = ['Aristotle', 'Primrose'];
  const colours = ['#ffd37b', '#98e4ff'];
  const fish = ['   222  2', ' 21111212', '213111122', ' 21111212', '   222  2'];
  const wool = [
    '  33333  ',
    ' 3112213 ',
    '312211213',
    '321112213',
    '311221123',
    '312112213',
    '321122113',
    ' 3221113 ',
    '  33333  ',
  ];
  function sprite(g, x, y, rows, palette) {
    rows.forEach((row, i) =>
      [...row].forEach((v, j) => {
        if (v === ' ') return;
        g.fillStyle = palette[Number(v) - 1];
        g.fillRect(Math.round(x) + (j - 4) * 8, Math.round(y) + (i - 4) * 8, 8, 8);
      }),
    );
  }
  let snack, serving, rally, yarn, start, mode, scene, round;
  let narrator, voice, spokenTurn;
  function close() {
    narrator?.release();
    spokenTurn = null;
  }
  function updateVoice() {
    voice.hidden = voice.disabled = mode !== 'Cat chat';
    voice.textContent = prefs.catVoice ? 'Voices on' : 'Voices off';
    voice.setAttribute('aria-pressed', String(!!prefs.catVoice));
  }
  function setup(control, redraw) {
    mode = modes.includes(prefs.catView) ? prefs.catView : modes[0];
    snack = start = 0;
    rally = null;
    serving = -1;
    round = -1;
    control('Treat', () => {
      rally = null;
      serving = (serving + 1) % 2;
      snack = Date.now() + 3700;
      redraw();
    });
    yarn = control('Yarn', () => {
      const now = Date.now();
      snack = 0;
      if (!rally || missed(now)) rally = { count: 0, to: 1, at: now };
      else if (ready(now)) {
        rally.count++;
        rally.to = 1 - rally.to;
        rally.at = now;
        if (rally.count > (prefs.yarnBest || 0)) {
          prefs.yarnBest = rally.count;
          save();
        }
      }
      redraw();
    });
    const toggle = control(mode, () => {
      rally = null;
      snack = 0;
      prefs.catView = mode = modes[(modes.indexOf(mode) + 1) % modes.length];
      toggle.textContent = mode;
      close();
      updateVoice();
      save();
      round = -1;
      start = Date.now();
      redraw();
    });
    voice = control('', () => {
      prefs.catVoice = !prefs.catVoice;
      if (!prefs.catVoice) close();
      updateVoice();
      save();
      redraw();
    });
    updateVoice();
  }
  const ready = (now) => reduced() || now - rally.at >= 1800;
  const missed = (now) => !reduced() && now - rally.at > 4400;
  function chat(f, turn) {
    if (!f)
      return [
        'I can hear something rumbling.',
        'That’s your tummy, Aristotle.',
        'Shall we keep watch until the next plane?',
        'You take the sky. I’ll take the snack trolley.',
      ][turn];
    const { airline, journey, number } = flightNames(f);
    const info = Fleet.describe(f);
    const model = info.type ? info.typeName : null;
    return [
      model
        ? 'Look! It’s ' + (/^[aeiou]/i.test(model) ? 'an ' : 'a ') + model + '!'
        : 'I’ve spotted ' + (number || f.name) + '!',
      journey.includes('→') ? 'My route book says ' + journey + '.' : 'The route is a mystery. Any guesses?',
      airline !== 'Airline unknown'
        ? 'Do you think ' + airline + ' serves fish?'
        : 'I hope they’ve packed enough biscuits.',
      f.ground
        ? 'It’s on the ground. Time for a stretch.'
        : f.speed
          ? UK.speed(f.speed) + '! My whiskers would blow away.'
          : 'I’d love a window seat on that one.',
    ][turn];
  }
  function paint(g, f, now, pet) {
    // Let the cats finish their conversation even when the flight changes.
    if (!start) start = now;
    const beat = Math.floor((now - start) / 7500);
    const turn = beat % 4;
    if (mode === 'Cat chat' && round !== Math.floor(beat / 4)) {
      round = Math.floor(beat / 4);
      scene = CatChat.next();
    }
    const actions = [];
    let line,
      colour = '#fff0b7';
    if (rally && missed(now) && now - rally.at > 8300) rally = null;
    yarn.textContent = rally && !missed(now) ? (ready(now) ? 'Catch!' : 'Wait…') : 'Yarn';
    if ((rally || snack > now) && spokenTurn !== null) {
      narrator?.cancel();
      spokenTurn = null;
    }
    if (rally) {
      if (missed(now))
        line = 'Roll again?   ·   ' + rally.count + ' catches   ·   Best ' + (prefs.yarnBest || 0);
      else {
        actions[rally.to] = ready(now) ? 'catch' : '';
        colour = colours[rally.to];
        line =
          names[rally.to] +
          (ready(now) ? '   ·   OK to catch!' : '   ·   Wait for the paw…') +
          '   ·   ' +
          rally.count;
      }
    } else if (snack > now) {
      actions[serving] = 'eat';
      colour = colours[serving];
      line = serving
        ? 'Primrose   “Just one more little fish?”'
        : 'Aristotle   “Compliments to the cabin crew!”';
    } else if (mode === 'Cat chat') {
      const speaker = turn % 2;
      actions[speaker] = !reduced() && Math.floor(now / 480) % 2 ? 'talk' : '';
      colour = colours[speaker];
      const words = scene ? scene[turn] : chat(f, turn);
      line = names[speaker] + '   “' + words + '”';
      if (prefs.catVoice && !dialog.open && !document.hidden && spokenTurn !== beat) {
        spokenTurn = beat;
        narrator ||= LocalNarrator(() => {
          voice.textContent = 'Audio unavailable';
        });
        narrator.say(words.replace('→', ' to ').replace(/\bmph\b/g, 'miles per hour'), names[speaker]);
      }
    }
    Lookout.paint(g, f, now, pet, mode === 'Art only', actions);
    if (rally && !missed(now)) {
      const p = reduced() ? 1 : Math.min(1, (now - rally.at) / 1800);
      const x = 882 + (rally.to ? p : 1 - p) * 162;
      sprite(g, x, 838 - Math.sin(Math.PI * p) * 210, wool, ['#ff78af', '#ffe3c0', '#641855']);
    } else if (snack > now) {
      sprite(g, serving ? 1168 : 735, serving ? 869 : 847, fish, ['#ffb66c', '#ae4d35', '#24172f']);
    }
    if (line) {
      g.save();
      g.font = 'bold 32px monospace';
      g.textAlign = 'center';
      g.fillStyle = colour;
      if (g.measureText(line).width <= 1030) g.fillText(line, 960, 101, 1030);
      else {
        const split = line.lastIndexOf(' ', Math.ceil(line.length / 2));
        g.fillText(line.slice(0, split), 960, 71, 1030);
        g.fillText(line.slice(split + 1), 960, 110, 1030);
      }
      g.restore();
    }
  }
  return { setup, paint, close };
}
