'use strict';

// A small print in one ink. The moon, stars and paper glider are scenery,
// independent of the real aircraft's heading and position.
const NightSky = (() => {
  const gold = ['#ffdb88', '#fff2cc', '#c08444', '#704026'];
  const ice = ['#94ddff', '#edfaff', '#609ec8', '#294d78'];
  const palette = (style) => (style === 'Frost' ? ice : gold);

  function sparkle(g, x, y, r) {
    g.beginPath();
    g.moveTo(x, y - r);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      g.quadraticCurveTo(x, y, x + Math.cos(a) * r * (i % 2 ? 1 : 0.64), y + Math.sin(a) * r);
    }
    g.fill();
  }
  function dot(g, x, y, r) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  function moon(g, x, y, r, ink, random, phase) {
    g.save();
    g.translate(x, y);
    g.scale(r / 200, r / 200);
    g.rotate(-0.45);
    const hollow = 62 + phase * 9;
    // Use a separate clip for the outer disc so the cutout can never paint
    // outside its rim. All the unlit side remains the actual background.
    g.beginPath();
    g.arc(0, 0, 200, 0, Math.PI * 2);
    g.clip();
    g.moveTo(-hollow + 205, 0);
    g.arc(-hollow, 0, 205, 0, Math.PI * 2);
    g.clip('evenodd');
    const wash = g.createLinearGradient(0, -200, 0, 200);
    wash.addColorStop(0, ink[2]);
    wash.addColorStop(0.56, ink[0]);
    wash.addColorStop(1, ink[1]);
    g.fillStyle = wash;
    g.fillRect(-201, -201, 402, 402);
    g.strokeStyle = ink[3];
    g.fillStyle = ink[3];
    const alpha = g.globalAlpha;
    g.lineWidth = 1;
    for (let i = 0; i < 100; i++) {
      const radius = 205 + i * 0.9;
      g.globalAlpha = alpha * (0.07 + 0.6 * (1 - i / 100) ** 3);
      g.beginPath();
      g.arc(-hollow, 0, radius, -1.4, 1.4);
      g.stroke();
    }
    for (let i = 0; i < 145; i++) {
      const angle = random() * 2.85 - 1.425;
      const radius = 135 + random() * 62;
      const size = 1 + random() ** 4 * 15;
      g.save();
      g.translate(Math.cos(angle) * radius, Math.sin(angle) * radius);
      g.rotate(angle);
      g.scale(0.5, 1);
      g.globalAlpha = alpha * (0.13 + random() * 0.28);
      g.fillStyle = ink[3];
      dot(g, 0, 0, size);
      g.fillStyle = ink[1];
      dot(g, size * 0.42, 0, size * 0.8);
      g.restore();
    }
    g.globalAlpha = alpha;
    g.lineWidth = 3;
    g.strokeStyle = ink[1];
    g.beginPath();
    g.arc(0, 0, 198.5, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  // The broken line describes a cat's ears, nose, haunch and curling tail.
  function cat(g, x, y, size, flip, ink) {
    g.save();
    g.translate(x, y);
    g.scale(flip ? -size : size, size);
    const points = [
      [-81, 34],
      [-92, 12],
      [-79, -4],
      [-70, 12],
      [-56, 39],
      [-27, 48],
      [6, 45],
      [28, 41],
      [24, 19],
      [20, 5],
      [36, -9],
      [26, -14],
      [22, -32],
      [17, -51],
      [4, -39],
      [-10, -41],
      [-24, -55],
      [-25, -29],
      [-19, -14],
      [-34, 2],
      [-38, 24],
      [-27, 48],
    ];
    g.strokeStyle = ink[0];
    g.lineWidth = 2.2;
    g.beginPath();
    points.forEach(([a, b]) => g.lineTo(a, b));
    g.moveTo(-19, -14);
    g.lineTo(20, 5);
    g.lineTo(6, 45);
    g.moveTo(-38, 24);
    g.lineTo(20, 5);
    g.stroke();
    g.fillStyle = ink[0];
    points.forEach(([a, b], i) => (i % 5 === 0 ? sparkle(g, a, b, 8) : dot(g, a, b, 2.6)));
    g.fillStyle = ink[1];
    sparkle(g, 10, -26, 6);
    g.restore();
  }
  function glider(g, x, y, size, angle, ink) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(size, size);
    for (const [colour, coords] of [
      [ink[2], [-7, 1, -9, 18, 31, -13]],
      [ink[1], [-31, -7, -7, 1, 31, -13]],
      [ink[0], [-4, 5, 5, 21, 31, -13]],
    ]) {
      g.fillStyle = colour;
      g.beginPath();
      g.moveTo(coords[0], coords[1]);
      g.lineTo(coords[2], coords[3]);
      g.lineTo(coords[4], coords[5]);
      g.fill();
    }
    g.restore();
  }

  // Coordinates reserve clear patches between the aircraft and their labels.
  function perch(scene) {
    if (scene.layout === 'Passing Sky') return [320, 92, 0.65];
    if (scene.layout === 'Tail Gallery') return [380, 120, 0.92];
    if (scene.layout === 'Solo') return [383, 115, 1.02];
    if (scene.subjects.length >= 5) return [1050, 98, 0.545];
    if (scene.subjects.length >= 3) return [1510, 162, 1.02];
    return [367, 816, 1.01];
  }
  const paper = document.getElementById('paper-plane');
  let animation, pathKey;
  function stop() {
    animation?.cancel();
    animation = pathKey = null;
    paper.setAttribute('hidden', '');
  }
  function fly(scene, options) {
    if (!scene.fly) return stop();
    const [x, y, scale] = perch(scene);
    const ink = palette(options.sky);
    [ink[2], ink[1], ink[0]].forEach((colour, i) => paper.children[i].setAttribute('fill', colour));
    // The keyframes animate opacity, so dim the ink separately at night.
    paper.style.fillOpacity = scene.brightness / 100;
    const key = [x, y, scale].join('/');
    if (key === pathKey) return;
    stop();
    pathKey = key;
    paper.removeAttribute('hidden');
    // Sample the two printed curves once. The compositor handles the flight.
    const frames = [];
    let lastAngle = 0;
    for (const [a, b, c, d] of curves) {
      for (let i = 0; i < 40; i++) {
        const t = i / 40,
          u = 1 - t;
        const point = (k) =>
          u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
        const tangent = (k) => u * u * (b[k] - a[k]) + 2 * u * t * (c[k] - b[k]) + t * t * (d[k] - c[k]);
        let angle = Math.atan2(tangent(1), tangent(0)) + 0.37;
        angle += Math.round((lastAngle - angle) / (2 * Math.PI)) * 2 * Math.PI;
        lastAngle = angle;
        const vx = (x + scale * point(0) - 32) / 19.2,
          vy = (y + scale * point(1) - 32) / 19.2;
        frames.push({
          transform: 'translate(' + vx + 'vw,' + vy + 'vw) rotate(' + angle + 'rad) scale(' + scale + ')',
        });
      }
    }
    const length = frames.length;
    frames.forEach((frame, i) => {
      frame.opacity = Math.min(1, i / 6, (length - 1 - i) / 6);
    });
    animation = paper.animate(frames, { duration: 19000, iterations: Infinity });
  }
  const curves = [
    [
      [-159, -24],
      [-69, -125],
      [42, 20],
      [-12, 34],
    ],
    [
      [-12, 34],
      [-73, 48],
      [-51, -80],
      [97, -58],
    ],
  ];
  function paint(g, scene, options, hero) {
    const ink = palette(options.sky);
    const phase = scene.phase;
    let seed = 103;
    for (const ch of String(scene.subjects[0].flight.id || scene.subjects[0].flight.type))
      seed = (31 * seed + ch.charCodeAt(0)) >>> 0;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    g.save();
    const alpha = g.globalAlpha;
    for (let i = 0; i < 190; i++) {
      const x = random() * 1920,
        y = random() * 1080;
      g.globalAlpha = alpha * (0.4 + random() * 0.56);
      g.fillStyle = ink[i % 3];
      if (i % 9 === 0) sparkle(g, x, y, 5 + random() * 9);
      else dot(g, x, y, 0.8 + random() * 1.6);
    }
    g.globalAlpha = alpha;
    moon(g, ...hero, ink, random, phase);
    const [px, py, size] = perch(scene);
    g.save();
    g.translate(px, py);
    g.scale(size, size);
    g.lineWidth = 2;
    g.strokeStyle = ink[2];
    g.setLineDash([6, 9]);
    g.beginPath();
    g.moveTo(...curves[0][0]);
    for (const [, b, c, d] of curves) g.bezierCurveTo(...b, ...c, ...d);
    g.stroke();
    g.setLineDash([]);
    if (!scene.fly) glider(g, 120, -56, 0.94, 0.36, ink);
    cat(g, -190, 35, 1.15, false, ink);
    cat(g, 174, 33, 0.87, true, ink);
    g.restore();
    g.restore();
  }
  return { paint, palette, fly, stop };
})();
