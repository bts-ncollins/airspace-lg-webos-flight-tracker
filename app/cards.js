'use strict';

// A passenger's view over the wing. Replaying a card always gives the same sky.
window.Cards = (() => {
  const scenes = new Map();
  function region(codes, view, palette) {
    for (const code of codes.split(' ')) scenes.set(code, { view, palette });
  }
  region('LHR LGW LCY STN LTN SEN', 'thames', 0);
  region('JFK EWR LGA', 'manhattan', 2);
  region('CDG ORY', 'paris', 1);
  region('AMS RTM', 'canal', 0);
  region('DXB DWC', 'dubai', 3);
  region('SIN', 'marina', 2);
  region('YYZ YTZ', 'toronto', 1);
  region('SYD', 'sails', 0);
  region('SFO LIS', 'bridge', 1);
  region('YVR SEA GVA ZRH INN SLC DEN', 'peaks', 4);
  region('HND NRT', 'fuji', 1);
  region('DUB ORK SNN CWL BRS EDI INV GLA BHD BFS', 'green', 4);
  region('FNC PMI TFS LPA ACE IBZ FAO AGP SPU HER CFU RHO PFO NCE HNL', 'coast', 0);
  region('DOH AUH MCT RUH SSH HRG', 'dunes', 3);

  // Sky, low sun, distance, middle, foreground, reflection, accent.
  const inks = [
    ['#8ed3df', '#fff2c2', '#619fb2', '#316785', '#143752', '#348ea6', '#de5140'],
    ['#ffc4a2', '#fff5cb', '#c37c87', '#774e72', '#342848', '#a16378', '#b83236'],
    ['#aaa5db', '#ffe19d', '#8378b5', '#493974', '#201e4e', '#584784', '#f16659'],
    ['#ffd295', '#fff5cb', '#d58e60', '#995344', '#552f3d', '#bd7950', '#be422a'],
    ['#aecec7', '#fff3b4', '#79a7a1', '#3f7972', '#123d45', '#32737d', '#e26a39'],
  ];

  // Each full-bleed sheet is two columns by three rows in reading order.
  const prints = new Map(),
    sheets = new Map();
  function series(sheet, entries) {
    entries.forEach(([codes, city], tile) => {
      for (const code of codes.split(' ')) prints.set(code, { sheet, tile, city });
    });
  }
  series('central', [
    ['PRG', 'Prague'],
    ['BUD', 'Budapest'],
    ['VIE', 'Vienna'],
    ['KRK', 'Kraków'],
    ['CGN', 'Cologne'],
    ['MXP LIN', 'Milan'],
  ]);
  series('britain', [
    ['BHX', 'Birmingham'],
    ['MAN', 'Manchester'],
    ['LPL', 'Liverpool'],
    ['NCL', 'Newcastle'],
    ['LGW LHR LTN', 'London'],
    ['CPT', 'Cape Town'],
  ]);
  series('south', [
    ['ATH', 'Athens'],
    ['RHO', 'Rhodes'],
    ['MLA', 'Valletta'],
    ['AGP', 'Málaga'],
    ['LCA', 'Larnaca'],
    ['ZAD', 'Zadar'],
  ]);
  series('west', [
    ['TLS', 'Toulouse'],
    ['MAD', 'Madrid'],
    ['SUF', 'Lamezia Terme'],
    ['TRF', 'Sandefjord'],
    ['YVR', 'Vancouver'],
    ['AMS', 'Amsterdam'],
  ]);
  series('extra', [
    ['CIA FCO', 'Rome'],
    ['STN LCY', 'London'],
    ['CWL', 'Cardiff'],
    ['BRS', 'Bristol'],
    ['DUB', 'Dublin'],
    ['EDI', 'Edinburgh'],
  ]);
  series('sun', [
    ['RAK', 'Marrakesh'],
    ['DXB DWC', 'Dubai'],
    ['LIS', 'Lisbon'],
    ['BCN', 'Barcelona'],
    ['PMI', 'Palma'],
    ['TFS TFN', 'Tenerife'],
  ]);
  const title = (card) => prints.get(card.destination)?.city || card.city || card.destination;
  function load(sheet) {
    if (!sheets.has(sheet)) {
      const image = new Image();
      image.src = 'postcards/' + sheet + '.png';
      sheets.set(sheet, image);
    }
    return sheets.get(sheet);
  }
  function print(g, card, art, image) {
    const w = image.naturalWidth / 2,
      h = image.naturalHeight / 3;
    const paper = '#fff3d7',
      ink = '#163448';
    g.fillStyle = paper;
    g.fillRect(0, 0, 1200, 675);
    g.imageSmoothingQuality = 'high';
    // Slight bleed hides neighbouring prints at the seams.
    g.drawImage(
      image,
      (art.tile % 2) * w + 3,
      Math.floor(art.tile / 2) * h + 3,
      w - 6,
      h - 6,
      15,
      15,
      1170,
      548,
    );
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillStyle = ink;
    g.font = 'bold 71px Georgia,serif';
    const city = title(card);
    g.fillText(city, 35, 618, 630);
    const left = Math.min(630, g.measureText(city).width) + 68;
    g.font = 'bold 29px monospace';
    g.fillText((card.country || '').toUpperCase(), left, 623, 980 - left);
    g.translate(1085, 560);
    g.rotate(-0.15);
    g.fillStyle = paper;
    g.strokeStyle = '#a63628';
    g.textAlign = 'center';
    for (const r of [94, 85, 78]) {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      if (r === 94) g.fill();
      else {
        g.lineWidth = r === 85 ? 5 : 2;
        g.stroke();
      }
    }
    g.fillStyle = g.strokeStyle;
    g.font = 'bold 57px monospace';
    g.fillText(card.destination, 0, -13, 134);
    const date = new Date(card.date);
    if (Number.isFinite(date.getTime())) {
      g.font = 'bold 20px monospace';
      g.fillText(UKTime.stamp(date).toUpperCase(), 0, 30, 122);
    }
  }
  function draw(canvas, card, refresh) {
    const g = canvas.getContext('2d');
    const code = String(card.destination || '')
      .toUpperCase()
      .slice(0, 3);
    let seed = 37;
    for (const c of code) seed = seed * 31 + c.charCodeAt(0);
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const { view, palette } = scenes.get(code) || { view: 'approach', palette: seed % inks.length };
    const [sky, sun, far, mid, ink, water, red] = inks[palette];
    const white = '#fff9df';
    g.save();
    g.setTransform(canvas.width / 1200, 0, 0, canvas.height / 675, 0, 0);
    const art = prints.get(code);
    if (art) {
      const image = load(art.sheet);
      if (image.naturalWidth) {
        print(g, card, art, image);
        g.restore();
        return;
      }
      if (refresh && !image.complete) image.addEventListener('load', refresh, { once: true });
    }
    const box = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const fill = (d, c) => {
      g.fillStyle = c;
      g.fill(new Path2D(d));
    };
    const line = (d, c, w) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke(new Path2D(d));
    };
    const disc = (x, y, r, c) => {
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      g.fillStyle = c;
      g.fill();
    };
    const text = (s, x, y, font, c, max) => {
      g.font = font;
      g.fillStyle = c;
      g.fillText(s, x, y, max);
    };
    box(0, 0, 1200, 675, sky);
    const light = 570 + random() * 286;
    disc(light, 309, 111, sun);
    function cloud(x, y, w, c) {
      g.save();
      g.translate(x, y);
      g.scale(w / 300, w / 300);
      fill('M0 41Q19 29 70 31Q84 10 119 17C145 -6 194 -4 209 25Q234 22 244 32L300 41Z', c);
      g.restore();
    }
    for (let i = 0; i < 6; i++)
      cloud(random() * 1350 - 180, 202 + random() * 112, 99 + random() * 225, white + 'a0');
    function city(y, h, c, windows = false) {
      for (let x = -5; x < 1200;) {
        const w = 17 + Math.floor(random() * 45);
        const top = y - 15 - Math.floor(random() * h);
        box(x, top, w, y - top, c);
        if (random() > 0.5) box(x + w * 0.27, top - 7, w * 0.38, 8, c);
        if (windows) {
          box(x, top, w * 0.14, y - top, mid);
          for (let u = x + 10; u < x + w - 3; u += 9)
            for (let v = top + 10; v < y - 6; v += 13) if (random() > 0.7) box(u, v, 4, 6, sun);
        }
        x += w - 1;
      }
    }
    const landscape = ['peaks', 'green', 'fuji', 'coast', 'dunes', 'approach'].includes(view);
    if (landscape) {
      fill('M0 337Q113 311 294 353T705 325Q803 287 950 340T1200 328V500H0Z', far);
      if (view === 'peaks' || view === 'fuji') {
        if (view === 'peaks') {
          fill('M23 412L271 278L343 322L541 200L733 384L1016 218L1200 337V476H0Z', mid);
          fill(
            'M435 265L541 200L603 260L550 239L541 251L515 236L507 253Z M928 270L1016 218L1104 274L1012 246L986 272L1003 242Z',
            white,
          );
        }
        fill('M328 422Q597 338 735 189L807 189Q941 342 1200 415V477H328Z', mid);
        fill(
          'M650 267Q704 225 735 189L807 189Q834 224 883 267L805 233L821 267L766 228L749 252L741 234L694 269L719 232Z',
          white,
        );
      }
      fill('M0 366Q155 322 405 396T888 399Q1082 355 1200 376V486H0Z', mid);
      fill('M0 434Q210 358 493 435T971 417Q1090 389 1200 431V496H0Z', ink);
    } else {
      city(443, 106, far);
      city(472, 72, mid);
      if (view === 'paris') {
        fill('M638 475Q761 365 771 158H783Q790 359 911 475L867 475Q782 357 690 475Z', ink);
        fill('M751 376L777 248L804 376Z', far);
        box(775, 120, 4, 52, ink);
        box(763, 165, 28, 12, ink);
        box(734, 306, 86, 10, ink);
        box(700, 382, 154, 12, ink);
      } else if (view === 'thames') {
        fill('M799 472V297H811L820 263L843 205L869 263L876 297H887V472Z', ink);
        box(841, 176, 4, 50, ink);
        box(793, 294, 100, 6, ink);
        disc(843, 341, 32, sun);
        line('M823 350L843 341L849 316', ink, 5);
        for (let j = 0; j < 12; j++)
          disc(843 + 27 * Math.sin((j * Math.PI) / 6), 341 + 27 * Math.cos((j * Math.PI) / 6), 2, ink);
        line('M353 456L492 318L603 464 M492 318L530 458', mid, 9);
        g.beginPath();
        g.arc(492, 318, 124, 0, 7);
        g.stroke();
        for (let j = 0; j < 18; j++)
          disc(492 + 124 * Math.sin((j * Math.PI) / 9), 318 + 124 * Math.cos((j * Math.PI) / 9), 8, ink);
      } else if (view === 'manhattan' || view === 'dubai') {
        if (view === 'manhattan') {
          fill('M505 463L550 205H600L635 463Z', mid);
          fill('M550 205L600 205L635 463Z', ink);
          box(573, 146, 4, 65, ink);
          fill('M766 480V299H780V255H792V217H807V190H822V217H836V255H849V299H865V480Z', ink);
          box(812, 142, 4, 65, ink);
          for (let x = 782; x < 846; x += 13) box(x, 301, 4, 119, far);
        } else {
          fill(
            'M704 472V344H727V282H742V235H757V180H770L778 81L785 190H793V221H808V308H820V373H840V472Z',
            ink,
          );
          for (let y = 210; y < 405; y += 8) box(771, y, 10 + (y - 210) * 0.09, 3, far);
          fill('M962 445Q1043 368 999 255Q1114 329 1094 445Z', mid);
        }
        city(477, 115, ink, true);
      } else if (view === 'canal') {
        for (let x = -10; x < 1200; x += 80) {
          const y = 275 + Math.floor(random() * 86);
          const c = random() > 0.4 ? ink : red;
          box(x, y, 77, 480 - y, c);
          fill('M' + x + ' ' + y + 'l39 -43 38 43Z', c);
          for (let j = x + 11; j < x + 67; j += 23)
            for (let k = y + 10; k < 466; k += 39) box(j, k, 11, 21, sun);
        }
      } else if (view === 'bridge') {
        for (const x of [459, 938]) {
          box(x, 199, 16, 280, red);
          box(x + 44, 199, 16, 280, red);
          for (let y = 221; y < 418; y += 48) box(x, y, 54, 10, red);
        }
        line('M0 394Q279 358 486 207Q727 536 967 207Q1079 330 1200 351', red, 7);
        for (let j = 1; j < 20; j++) {
          const t = j / 20;
          box(486 + t * 481, 207 + 658 * t * (1 - t), 3, 193 - 658 * t * (1 - t), red);
        }
        box(0, 395, 1200, 18, red);
      } else if (view === 'marina') {
        for (const x of [574, 732, 890]) {
          fill('M' + x + ' 462q54 -105 9 -208h103l-18 208Z', ink);
          for (let y = 263; y < 440; y += 9) box(x + 41, y, 44, 3, far);
        }
        fill('M529 221Q874 252 1065 209L1023 254L587 268Z', ink);
        for (let j = 0; j < 36; j++) disc(595 + random() * 377, 214 + random() * 11, 10, mid);
      } else if (view === 'toronto') {
        fill('M693 476L731 251L741 103L752 251L790 476Z', ink);
        fill('M675 233H804L770 267H711Z', ink);
        box(689, 240, 102, 6, sun);
        city(476, 92, ink, true);
      } else if (view === 'sails') {
        for (const [x, y, w] of [
          [601, 243, 226],
          [774, 303, 183],
          [929, 350, 154],
        ]) {
          fill('M' + x + ' ' + y + 'q' + w + ' 20 ' + w + ' ' + (460 - y) + 'h-' + w * 0.61 + 'Z', white);
          fill('M' + x + ' ' + y + 'l' + w * 0.39 + ' ' + (460 - y) + 'h' + w * 0.47 + 'Z', far);
        }
        box(578, 458, 586, 23, ink);
      }
    }
    box(0, 475, 1200, 200, water);
    for (let i = 0; i < 108; i++)
      box(
        random() * 1200,
        478 + random() * 198,
        5 + random() * 93,
        1 + random() * 4,
        random() > 0.5 ? sun + '66' : ink + '55',
      );
    if (view === 'approach') {
      // For an unknown destination show final approach, without guessing a landmark.
      box(0, 475, 1200, 200, mid);
      fill('M791 440H842L1097 675H447Z', ink);
      for (let i = 0; i < 7; i++) {
        const y = 446 + i * i * 5;
        box(815 - (y - 440) * 0.16, y, 3 + i, 3 + i * 3, white);
        disc(782 - (y - 440) * 1.43, y, 2 + i * 0.61, sun);
        disc(855 + (y - 440) * 1.08, y, 2 + i * 0.61, sun);
      }
      fill('M1027 478L1012 358L984 319H1099L1070 358L1055 478Z', ink);
      box(995, 324, 92, 9, sun);
      box(1034, 255, 4, 66, ink);
    } else if (view === 'dunes' || view === 'coast' || view === 'green') {
      fill('M0 553Q444 489 831 561T1200 520V675H0Z', view === 'green' ? '#79a458' : sun);
      fill('M446 675Q754 531 1200 584V675Z', view === 'green' ? mid : far);
    }
    // A sliver of the viewing aircraft frames the foreground.
    fill('M0 493L427 433L527 344L542 345L477 454L0 671Z', white);
    fill('M0 602L477 454L0 671Z', far);
    fill('M427 433L527 344L542 345L477 454Z', red);
    line('M0 566L425 449M144 516L203 579M307 481L345 516', mid, 3);
    fill('M0 670L477 453L0 684Z', ink);
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    text(card.city || code, 51, 117, 'bold 98px Georgia, serif', ink, 883);
    text(String(card.country || '').toUpperCase(), 57, 164, 'bold 33px monospace', ink, 755);
    g.save();
    g.translate(1070, 119);
    g.rotate(-0.16);
    g.strokeStyle = ink;
    for (const r of [79, 88]) {
      g.beginPath();
      g.lineWidth = r === 79 ? 2 : 5;
      g.arc(0, 0, r, 0, 7);
      g.stroke();
    }
    g.textAlign = 'center';
    text(code, 0, 11, 'bold 57px monospace', ink, 143);
    const date = new Date(card.date);
    if (Number.isFinite(date.getTime())) {
      const stamp = UKTime.stamp(date).toUpperCase();
      text(stamp, 0, 43, 'bold 19px monospace', ink, 117);
    }
    g.restore();
    g.restore();
  }
  return { draw, title };
})();
