'use strict';
function Bulletin({
  context: { feed, prefs, dialog, reduced, altitude, Lookout },
  panel,
  ctx,
  play,
  control,
}) {
  const audio = new Audio(),
    present = presenters(ctx, reduced);
  let active = false,
    paused = false,
    voice = false,
    elapsed = 0,
    last = 0,
    timer,
    index = 0,
    edition,
    button,
    sound,
    sequence = 0,
    obscured = false;
  const pad = (n) => String(n).padStart(2, '0');
  function numbers(n) {
    if (n >= 1000) return ['many'];
    if (n >= 100) return ['n' + Math.floor(n / 100), 'hundred', ...(n % 100 ? numbers(n % 100) : [])];
    if (n >= 20 && n % 10) return ['n' + (n - (n % 10)), 'n' + (n % 10)];
    return ['n' + n];
  }
  function compile(data) {
    const count = Object.keys(data?.ids || {}).length,
      hours = data?.hours || Array(24).fill(0),
      peak = Math.max(...hours),
      hour = hours.indexOf(peak);
    const stories = [];
    const add = (lead, tag, title, body, ...clips) => stories.push({ lead, tag, title, body, clips });
    if (count) {
      add(
        0,
        'Top story',
        count + ' aircraft spotted',
        'Good evening, ' +
          feed.home.name +
          '! Primrose and I have been counting the aircraft in our patch of sky.',
        'intro',
        ...numbers(count),
        'aircraft',
      );
      if (data.first)
        add(
          1,
          'First sighting',
          data.first.name + ' at ' + data.first.time,
          'Our first sighting of the day. I’d barely finished washing my whiskers.',
          'first',
        );
      if (data.closest)
        add(
          0,
          'Closest flyby',
          data.closest.name + ' · ' + UK.miles(data.closest.distance),
          'That’s how close it came to ' + feed.home.name + ' on our radar. I almost waved a paw at it.',
          'closest',
        );
      if (data.high)
        add(
          1,
          'Highest flyer',
          altitude(data.high),
          data.high.name + ' took the height record. Even Aristotle can’t climb that far up the curtains.',
          'high',
        );
      if (peak)
        add(
          0,
          'Rush hour',
          pad(hour) + ':00 to ' + pad(hour) + ':59',
          'We spotted ' +
            peak +
            ' new aircraft in that hour. The tallest bars tell you when we were busiest.',
          'busy',
        );
    } else {
      add(
        0,
        'From the control tower',
        'Good evening!',
        'No flights in our notebook yet today. Primrose, have you been sitting on it?',
        'empty',
      );
      add(
        1,
        'On radar duty',
        'Absolutely not!',
        prefs.live
          ? 'We count each aircraft once while Airspace watches the live sky. Let’s see who flies by next.'
          : 'Choose live OpenSky traffic in Settings to start our notebook. Practice flights stay out of the count.',
        'watch',
      );
    }
    add(
      1,
      'Signing off',
      'Sweet dreams',
      'That’s all from the tower. From Aristotle and Primrose, goodnight. We’ll keep a paw on the radar.',
      'night',
    );
    return { count, hours, peak, stories };
  }
  function silence() {
    sequence++;
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
  }
  function speak() {
    silence();
    if (!active || !voice || paused || document.hidden || dialog.open) return;
    const turn = sequence,
      clips = [...edition.stories[index].clips];
    function fail() {
      if (turn === sequence) {
        voice = false;
        sound.textContent = 'Audio unavailable';
      }
    }
    function next() {
      if (turn !== sequence || !clips.length) return;
      audio.defaultPlaybackRate = speechSpeed;
      audio.playbackRate = speechSpeed;
      audio.src = 'bulletin/' + clips.shift() + '.wav';
      audio.onended = next;
      audio.onerror = fail;
      audio.play().catch(fail);
    }
    next();
  }
  function studio(g, lead, time) {
    g.save();
    g.beginPath();
    g.rect(958, 115, 962, 602);
    g.clip();
    g.fillStyle = '#302348';
    g.fillRect(958, 115, 962, 602);
    if (Lookout.background.naturalWidth) g.drawImage(Lookout.background, 958, 115, 962, 602);
    g.fillStyle = '#0c183044';
    g.fillRect(958, 115, 962, 602);
    g.fillStyle = '#111934';
    for (const x of [958, 1425, 1877]) g.fillRect(x, 115, 15, 602);
    g.translate(967, 165);
    g.scale(1.2, 1.2);
    (g === ctx ? present : presenters(g, reduced))(time, lead);
    g.restore();
  }
  function paint(g, ed, i) {
    const s = ed.stories[i];
    const cream = '#fff5df',
      mint = '#8ce6e7',
      gold = '#ffcb85';
    const rect = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const label = (str, x, y, size, color = cream, max = 820, bold = false) => {
      g.font = (bold ? 'bold ' : '') + size + 'px Arial';
      g.fillStyle = color;
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      g.fillText(str, x, y, max);
    };
    g.save();
    rect(0, 0, 1920, 1080, '#0d1531');
    const evening = g.createLinearGradient(0, 115, 900, 710);
    evening.addColorStop(0, '#1d2951');
    evening.addColorStop(1, '#362244');
    rect(0, 115, 1920, 602, evening);
    label('✦', 78, 78, 50, gold);
    label('AIRSPACE   /   THE BEDTIME REPORT', 147, 73, 34, cream, 855, true);
    label(UKTime.headline(Date.now()), 1188, 72, 32, '#e2d7ec', 460);
    label(s.tag.toUpperCase(), 85, 245, 32, mint, 790, true);
    label(s.title, 80, 355, 79, cream, 808, true);
    let line = '',
      y = 445;
    g.font = '42px Arial';
    for (const word of s.body.split(' ')) {
      if (g.measureText(line + ' ' + word).width > 800) {
        label(line, 85, y, 42, '#e5dff2');
        line = '';
        y += 55;
      }
      line += (line ? ' ' : '') + word;
    }
    label(line, 85, y, 42, '#e5dff2');
    label('STORY  ' + (i + 1) + ' / ' + ed.stories.length, 85, 659, 27, gold, 235, true);
    ed.stories.forEach((_, j) => rect(335 + 74 * j, 645, 61, 8, i === j ? gold : '#645574'));
    studio(g, s.lead, 1);
    rect(0, 717, 1920, 222, '#152445');
    label('FIRST SIGHTINGS', 85, 794, 28, mint, 333, true);
    label(ed.count + ' today', 85, 869, 52, cream, 318, true);
    ed.hours.forEach((n, h) => {
      const x = 485 + h * 56,
        bar = ed.peak ? Math.max(4, (n * 92) / ed.peak) : 4;
      rect(x, 864 - bar, 40, bar, n === ed.peak && n ? gold : '#7196c6');
      if (n === ed.peak && n) label(String(n), x, 762, 23, gold, 46, true);
      if (h % 4 === 0) label(pad(h) + ':00', x, 904, 25, '#c1d1ef');
    });
    label('← →  Stories     ↑ ↓  Controls     1  Sound', 84, 1023, 30, '#c5d5ef', 600);
    g.restore();
  }
  function show() {
    paint(ctx, edition, index);
    const story = edition.stories[index];
    panel.setAttribute(
      'aria-label',
      (story.lead ? 'Primrose' : 'Aristotle') + ' · ' + story.title + ' · ' + story.body,
    );
    button.textContent = paused ? 'Play' : 'Pause';
    speak();
  }
  function step(n) {
    index = (index + n + edition.stories.length) % edition.stories.length;
    elapsed = 0;
    show();
  }
  function tick() {
    if (!active) return;
    const now = performance.now();
    if (document.hidden || dialog.open) {
      if (!obscured) silence();
      obscured = true;
    } else if (!paused) {
      if (obscured) {
        obscured = false;
        last = now;
        speak();
      }
      elapsed += Math.min(now - last, 1000);
      if (elapsed >= 12000 && (!voice || audio.paused || elapsed >= 18000)) {
        if (index === edition.stories.length - 1) {
          paused = true;
          button.textContent = 'Replay';
          silence();
        } else step(1);
      } else if (!reduced()) studio(ctx, edition.stories[index].lead, now / 1000);
    }
    last = now;
    timer = setTimeout(tick, paused || reduced() || obscured ? 500 : 110);
  }
  function open(data) {
    edition = compile(data);
    active = true;
    voice = true;
    paused = false;
    obscured = false;
    index = elapsed = 0;
    last = performance.now();
    control('‹ Previous', () => step(-1));
    button = control('Pause', () => {
      paused = !paused;
      if (!paused && elapsed >= 12000) {
        index = 0;
        elapsed = 0;
      } else if (paused && voice) elapsed = 0;
      show();
    });
    control('Next ›', () => step(1));
    sound = control('Sound on', () => {
      voice = !voice;
      sound.textContent = voice ? 'Sound on' : 'Sound off';
      if (voice) {
        paused = false;
        elapsed = 0;
        button.textContent = 'Pause';
      }
      speak();
    });
    button.focus();
    show();
    tick();
  }
  function close() {
    active = voice = false;
    clearTimeout(timer);
    silence();
    panel.removeAttribute('aria-label');
  }
  return {
    open,
    close,
    step,
    toggleSound: () => sound.click(),
    preview: (g, data) => paint(g, compile(data), 0),
    compile,
  };
}
