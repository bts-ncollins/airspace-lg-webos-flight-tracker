'use strict';
function Academy({
  context: { prefs, feed, save, dialog, LocalNarrator, Lookout, Journal },
  panel,
  ctx: g,
  play,
  control,
  text,
  dusk,
  pixelJet,
  close,
}) {
  const names = ['Little Explorer', 'Flight Cadet', 'World Traveller', 'Plane Spotter', 'Young Aviator'];
  const levels = [1, 3, 2, 5, 2],
    colours = ['#ffaf79', '#9cecff', '#ff9bce', '#acffbd', '#b898ff'];
  const modes = ['Solo', 'Family Flight Night', 'Team Cockpit', 'Ambient'];
  const topics = ['Mixed', ...Questions.topics];
  const souvenirs = ['Pilot wings', 'Fish biscuit', 'Tiny suitcase', 'Captain’s cap', 'Window seat'];
  const stamps = ['First flight', 'Ten stars', 'All seven topics', 'Perfect flight'];
  const label = (value, x, y, size, colour, width) => text(g, value, x, y, size, colour, width);
  const gold = '#ffd672',
    sky = '#93eddc';
  let state,
    page,
    ticket = 0,
    delay,
    game,
    crew,
    round,
    limit,
    scores,
    flight,
    quiz,
    topic,
    level,
    player;
  const narrator = LocalNarrator(() => label('Audio could not play · Try again', 960, 1000, 32, gold));
  function stop() {
    ticket++;
    clearTimeout(delay);
    narrator.cancel();
    delete panel.dataset.stage;
    panel.removeAttribute('aria-label');
  }
  function say(words) {
    if (state.voice && !document.hidden && !dialog.open && game !== 3) narrator.say(words);
  }
  function clear(stage) {
    stop();
    page = panel.dataset.stage = stage;
    play.replaceChildren();
    dusk(g);
  }
  function avatar(i, x, y, size) {
    const palette = ['', colours[i], '#ffe6ba', '#382338', '#fff8e9'];
    const rows = [
      '0011111100',
      '0111111110',
      '1114444111',
      '0111111110',
      '0333222330',
      '0323223230',
      '0222222220',
      '0322332230',
      '0022222200',
      '0011441100',
      '0111411110',
      '1111141111',
    ];
    rows.forEach((line, r) =>
      [...line].forEach((v, c) => {
        if (v === '0') return;
        g.fillStyle = palette[v];
        g.fillRect(x + (c - 5) * size, y + r * size, size, size);
      }),
    );
  }
  function badge(i) {
    const p = state.players[i];
    return [p.turns > 0, p.stars >= 10, Object.keys(p.skills).length === 7, p.perfect]
      .map((v, j) => (v ? stamps[j] : ''))
      .filter(Boolean);
  }
  function home(focus = 0) {
    clear('lobby');
    state = prefs.academy ??= {
      mode: 0,
      player: 0,
      topic: 0,
      voice: false,
      players: names.map(() => ({ turns: 0, stars: 0, skills: {} })),
      counts: {},
    };
    label('A I R S P A C E', 530, 152, 39, sky);
    label('SKY  QUIZ', 530, 276, 110, gold);
    label('FLIGHT  ACADEMY', 530, 345, 41);
    g.save();
    g.translate(-48, 212);
    g.scale(0.61, 0.61);
    pixelJet(g, feed.visible[0] || sampleTraffic()[0]);
    g.restore();
    const group = state.mode === 1 || state.mode === 2;
    const ids = group ? [0, 1, 2, 3] : [state.player];
    ids.forEach((i, n) => {
      const x = group ? 208 + n * 214 : 530;
      avatar(i, x, 620, 12);
      label(
        group ? names[i].split(' ').pop() : names[i],
        x,
        825,
        group ? 32 : 45,
        colours[i],
        group ? 202 : 800,
      );
    });
    label(
      group
        ? 'Two turns each  ·  Pass the remote'
        : state.mode === 3
          ? 'Automatic reveal  ·  OK to join'
          : topics[state.topic] === 'Cats'
            ? 'Aristotle & Primrose’s adventure'
            : 'Five questions  ·  No timer',
      530,
      897,
      31,
    );
    function cycle(key, choices, title) {
      const choose = (n) => {
        state[key] = (state[key] + choices.length + n) % choices.length;
        save();
        home(idx);
      };
      const b = control(title + '    ‹ ' + choices[state[key]] + ' ›', () => choose(1));
      const idx = play.children.length - 1;
      b.adjust = choose;
    }
    control(state.mode === 3 ? 'Start slideshow' : 'Start flight', start);
    cycle('mode', modes, 'Mode');
    if (!group) cycle('player', names, 'Pilot');
    cycle('topic', topics, 'Topic');
    const voice = control('Read aloud    ' + (state.voice ? 'On' : 'Off'), () => {
      state.voice = !state.voice;
      save();
      voice.textContent = 'Read aloud    ' + (state.voice ? 'On' : 'Off');
      if (state.voice) {
        game = 0;
        say('Ready to fly!');
      } else narrator.release();
    });
    voice.disabled = state.mode === 3;
    control('Flight passports', () => passport(state.player));
    label('↑ ↓  Move    ← →  Change    OK  Choose', 1430, 900, 29, sky);
    play.children[focus].focus();
  }
  function passport(i) {
    clear('passport');
    avatar(i, 346, 278, 25);
    const p = state.players[i];
    label('FLIGHT PASSPORT', 960, 144, 60, gold);
    label(names[i], 350, 665, 48, colours[i], 560);
    label(p.stars + ' stars  /  ' + p.turns + ' turns', 350, 731, 34);
    topics.slice(1).forEach((name, j) => {
      const skill = p.skills[name];
      label(name, 878, 288 + 72 * j, 40, sky);
      label('Level ' + (skill?.level || levels[i]), 1250, 288 + 72 * j, 36);
      label(skill ? skill.wins + ' correct' : 'Unflown', 1590, 288 + 72 * j, 34, gold);
    });
    label(badge(i).join('   /   ') || 'Finish your first turn to earn a stamp', 960, 801, 34, gold);
    if (p.souvenirs) label('Cats  ·  ' + souvenirs.slice(0, p.souvenirs).join('  /  '), 960, 848, 28, sky);
    control('Previous pilot', () => passport((i + names.length - 1) % names.length));
    control('Quiz menu', () => home()).focus();
    control('Next pilot', () => passport((i + 1) % names.length));
  }
  function start() {
    game = state.mode;
    crew = game === 1 || game === 2 ? [0, 1, 2, 3] : [state.player];
    round = 0;
    limit = crew.length === 1 ? 5 : 8;
    scores = names.map(() => 0);
    ask();
  }
  // Fetch one batch for each block of turns. Never replace a question already on screen.
  let fetching = false;
  async function prepare() {
    if (fetching || document.hidden) return;
    const deck = [];
    const upcoming = Math.min(4, limit - round - 1);
    for (let n = 1; n <= upcoming; n++) {
      const pilot = state.players[crew[(round + n) % crew.length]];
      const turn = pilot.turns + Math.floor(n / crew.length);
      const topic = topics[state.topic || 1 + (turn % 7)];
      if (topic === 'Overhead') continue;
      const level = pilot.skills[topic]?.level || levels[state.players.indexOf(pilot)];
      deck.push({ topic, level });
    }
    if (!deck.length) return;
    fetching = true;
    try {
      const cards = await Journal.quizDeck(deck);
      const bank = prefs.freshQuestions || [];
      for (const [i, card] of cards.entries()) {
        if (
          !deck[i] ||
          bank.some((b) => b.question === card.question) ||
          prefs.recentQuestions?.includes(card.question)
        )
          continue;
        bank.push({ ...card, ...deck[i] });
      }
      prefs.freshQuestions = bank.slice(-50);
      save();
    } catch {
      // The local bank stays playable when offline or out of allowance.
    } finally {
      fetching = false;
    }
  }
  function ask() {
    clear('question');
    player = crew[round % crew.length];
    const profile = state.players[player];
    topic = topics[state.topic || 1 + ((game === 3 ? round : profile.turns) % 7)];
    level = profile.skills[topic]?.level || levels[player];
    const count = state.counts[topic] || 0;
    quiz = Questions.make(topic, level, prefs.live ? feed.visible : [], count);
    if (game !== 3 && round % 4 === 0) prepare();
    const pos = prefs.freshQuestions?.findIndex((q) => q.topic === topic && q.level === level) ?? -1;
    if (game !== 3 && pos >= 0) {
      const [card] = prefs.freshQuestions.splice(pos, 1);
      quiz = { ...quiz, ...card, generated: true };
      prefs.recentQuestions = [...(prefs.recentQuestions || []), card.question].slice(-80);
      save();
    }
    panel.setAttribute('aria-label', quiz.question);
    state.counts[topic] = count + 1;
    flight = quiz.flight;
    const answers = [...quiz.others];
    answers.splice(Math.floor(Math.random() * (answers.length + 1)), 0, quiz.answer);
    frame();
    answers.forEach((a) => control(a, () => answer(a)));
    play.firstChild.focus();
    say([names[player], quiz.question, ...answers].join('. '));
    if (game === 3) advance(() => answer(null), 16000);
  }
  function advance(fn, ms) {
    delay = setTimeout(() => {
      if (dialog.open || document.hidden) advance(fn, 3000);
      else fn();
    }, ms);
  }
  function lines(str, y, size, colour, width = 1680) {
    g.font = 'bold ' + size + 'px monospace';
    const rows = [''];
    for (const word of str.split(/\s+/)) {
      const s = (rows[rows.length - 1] + ' ' + word).trim();
      if (g.measureText(s).width > width) rows.push(word);
      else rows[rows.length - 1] = s;
    }
    rows.forEach((s, i) => label(s, 960, y + (i - (rows.length - 1) / 2) * (size + 8), size, colour, width));
  }
  function frame() {
    if (game === 3) {
      g.fillStyle = 'black';
      g.fillRect(0, 0, 1920, 1080);
    }
    const auto = game === 3;
    const result = page === 'result';
    const name = auto ? 'AUTO  /  OK TO JOIN' : names[player] + '    ' + (round + 1) + ' / ' + limit;
    label(
      name + '    ·    ' + topic.toUpperCase() + '    ·    LEVEL ' + level,
      960,
      112,
      42,
      colours[player],
      1460,
    );
    label(
      (quiz.generated ? 'AI QUESTION' : quiz.practice ? 'PRACTICE' : 'LIVE SNAPSHOT') +
        '   /   ' +
        flight.name,
      960,
      187,
      32,
      sky,
    );
    if (topic === 'Cats') {
      g.save();
      g.translate(620, 212);
      g.scale(0.355, 0.355);
      Lookout.paint(g, flight, 1000, result ? round % 2 : -1, true);
      g.restore();
    } else pixelJet(g, flight);
    if (!result) lines(quiz.question, 693, 49);
  }
  function answer(a) {
    if (page !== 'question') return;
    if (game === 3 && a !== null) {
      game = 0;
      round = 0;
    }
    clear('result');
    frame();
    const correct = a === quiz.answer;
    if (game !== 3) {
      const p = state.players[player];
      const skill = (p.skills[topic] ??= { level, wins: 0, run: 0 });
      p.turns++;
      if (correct) {
        scores[player]++;
        p.stars++;
        skill.wins++;
      }
      skill.run = correct ? Math.max(0, skill.run) + 1 : Math.min(0, skill.run) - 1;
      if (Math.abs(skill.run) >= 2) {
        skill.level = Math.max(1, Math.min(5, level + Math.sign(skill.run)));
        skill.run = 0;
      }
      if (scores[player] === limit / crew.length) p.perfect = true;
      save();
    }
    if (correct && topic === 'Cats' && game !== 3) {
      const p = state.players[player];
      if ((p.souvenirs || 0) < souvenirs.length) {
        label('Souvenir  ·  ' + souvenirs[p.souvenirs || 0], 960, 845, 28, sky);
        p.souvenirs = (p.souvenirs || 0) + 1;
        save();
      }
    }
    const feedback = (correct ? 'Correct!  ' : 'Answer  ·  ') + quiz.answer;
    label(feedback, 960, 620, 47, correct ? sky : gold);
    lines(quiz.fact, 748, 34);
    say(feedback + '. ' + quiz.fact);
    const next = () => {
      round++;
      if (game === 3) return ask();
      if (round === limit) return finish();
      if (crew.length === 1) return ask();
      clear('pass');
      const i = crew[round % crew.length];
      avatar(i, 960, 213, 26);
      label('Pass the remote to', 960, 625, 45);
      label(names[i], 960, 735, 76, colours[i]);
      control('Ready', ask).focus();
      say('Pass the remote to ' + names[i]);
    };
    control(game === 3 ? 'Next' : round + 1 === limit ? 'Results' : 'Next flight', next).focus();
    if (game === 3) advance(next, 11000);
    else if (Journal.quizExplain) {
      const token = ticket;
      let pack,
        step = -1;
      const explain = control('AI explain', async () => {
        if (!pack) {
          explain.textContent = 'Thinking…';
          explain.disabled = true;
          play.firstChild.focus();
          try {
            pack = await Journal.quizExplain(quiz, level);
          } catch (e) {
            if (token === ticket) {
              explain.textContent = e.allowance ? 'Daily limit' : 'AI unavailable';
              explain.disabled = false;
            }
            return;
          }
          if (token !== ticket) return;
          explain.disabled = false;
        }
        const words =
          step === -1 ? pack.explanation : pack.bonus[Math.floor(step / 2)][step % 2 ? 'answer' : 'question'];
        step = step === 3 ? -1 : step + 1;
        explain.textContent =
          step < 0 ? 'AI explain' : step % 2 ? 'Reveal answer' : 'Bonus ' + (1 + step / 2);
        g.fillStyle = '#100d32';
        g.fillRect(0, 650, 1920, 172);
        lines(words, 736, 32, sky);
        say(words);
      });
    }
    control('Quiz menu', () => home());
  }
  function finish() {
    clear('finish');
    const stars = scores.reduce((a, b) => a + b, 0);
    label(
      game === 2 ? 'TEAM COCKPIT' : game === 1 ? 'FAMILY FLIGHT NIGHT' : 'FLIGHT COMPLETE',
      960,
      181,
      72,
      gold,
    );
    label(stars + ' / ' + limit + ' stars', 960, 309, 58, sky);
    crew.forEach((i, n) => {
      const x = crew.length === 1 ? 960 : 390 + n * 380;
      avatar(i, x, 416, 16);
      label(names[i], x, 692, 36, colours[i], 355);
      label(game === 2 ? 'Crew member' : scores[i] + ' / ' + limit / crew.length, x, 760, 42);
    });
    control('Fly again', start).focus();
    control('Quiz menu', () => home());
  }
  function key(k) {
    if (page === 'lobby' && (k === 37 || k === 39) && document.activeElement.adjust) {
      document.activeElement.adjust(k === 37 ? -1 : 1);
      return true;
    }
    return false;
  }
  return {
    home,
    key,
    stop() {
      stop();
      narrator.release();
    },
  };
}
