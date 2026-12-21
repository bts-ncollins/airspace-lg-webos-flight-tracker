'use strict';

function drawRadar(canvas, home, aircraft, selected, editing = -1) {
  const ctx = canvas.getContext('2d');
  const ivory = '#fff0cf',
    amber = '#ffb166';
  const r = 354;
  ctx.save();
  ctx.clearRect(0, 0, 840, 840);
  ctx.translate(420, 420);
  const point = (angle, length) => [length * Math.sin(angle * radians), -length * Math.cos(angle * radians)];
  function ring(radius, colour, width = 1) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const dusk = ctx.createLinearGradient(0, -r, 0, r);
  dusk.addColorStop(0, '#372852');
  dusk.addColorStop(0.6, '#614984');
  dusk.addColorStop(1, '#b66688');
  const disc = (x, y, size, colour) => {
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
  };
  disc(0, 0, r, dusk);
  for (let i = 1; i <= 3; i++) disc(0, 0, (r * i) / 4, '#261b492e');
  for (let i = 1; i < 80; i++) {
    const [x, y] = point(i * 137.5, Math.sqrt(i / 80) * 340);
    disc(x, y, i % 4 === 0 ? 2 : 1.3, '#ffdfce77');
  }
  // Cut-paper clouds and crescent sit outside the instrument.
  const cloud = new Path2D('M-65 0Q-64 -22 -40 -20C-37 -65 24 -64 28 -28Q53 -33 56 -11Q76 -12 78 0Z');
  for (const [x, y, size] of [
    [-328, 331, 1.02],
    [321, -306, 0.83],
    [366, -279, 0.46],
    [327, 360, 0.57],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = '#624773';
    ctx.fill(cloud);
    ctx.restore();
  }
  ctx.fillStyle = ivory;
  ctx.fill(
    new Path2D('M-320 -367C-377 -364 -373 -283 -316 -289Q-289 -293 -282 -315C-323 -299 -344 -343 -320 -367Z'),
  );
  for (const [x, y] of [
    [-276, -356],
    [-373, -254],
    [271, 326],
    [372, 275],
    [256, -359],
    [-364, 249],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = amber;
    ctx.fill(new Path2D('M0 -11Q1 -1 8 0Q1 1 0 11Q-1 1 -8 0Q-1 -1 0 -11'));
    ctx.restore();
  }
  for (let i = 0; i < 8; i++) {
    const on = home.sectors[i],
      focus = i === editing;
    const start = (i * 45 - 112.5) * radians;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, start, start + Math.PI / 4);
    ctx.closePath();
    ctx.fillStyle = focus ? '#a04f60' : on ? 'transparent' : '#19132a';
    ctx.fill();
    ctx.strokeStyle = '#d6acf13d';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r, start + 0.01, start + Math.PI / 4 - 0.01);
    ctx.lineWidth = focus ? 10 : 5;
    ctx.strokeStyle = focus ? amber : on ? '#dfb4ef' : '#413652';
    ctx.stroke();
    ctx.fillStyle = focus ? amber : on ? ivory : '#867a94';
    ctx.font = 'bold 26px Trebuchet MS, sans-serif';
    ctx.fillText(directions[i], ...point(i * 45, 392));
  }
  ctx.setLineDash([7, 9]);
  for (let i = 1; i < 4; i++) ring((i * r) / 4, '#f7cfea88', 2);
  ctx.setLineDash([]);
  for (let a = 0; a < 360; a += 5) {
    ctx.beginPath();
    ctx.moveTo(...point(a, r - 3));
    ctx.lineTo(...point(a, r - (a % 15 === 0 ? 15 : 8)));
    ctx.strokeStyle = '#f2d8f5aa';
    ctx.stroke();
  }
  ctx.font = '21px Arial';
  ctx.fillStyle = '#ffdfed';
  ctx.fillText(home.radius / 2 + ' mi', 0, r / 2 - 14);
  ctx.fillStyle = ivory;
  ctx.strokeStyle = '#281a3c';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  const house = new Path2D('M-14 -1L0 -14L14 -1H10V11H3V2H-3V11H-10V-1Z');
  ctx.stroke(house);
  ctx.fill(house);
  const plane = new Path2D(
    'M0 -20 Q3 -19 3 -10 L3 -5 L16 4 L16 7 L3 3 L2 13 L7 17 L7 19 L0 17 L-7 19 L-7 17 L-2 13 L-3 3 L-16 7 L-16 4 L-3 -5 L-3 -10 Q-3 -19 0 -20Z',
  );
  const light = new Path2D('M-2 -14H2L3 -5L16 -4V1L3 2L1 11L6 12V15H-6V12L-1 11L-3 2L-16 1V-4L-3 -5Z');
  const rotor = new Path2D(
    'M-2 -9Q0 -15 3 -9L5 -4L13 -12L15 -10L6 0L15 10L13 12L4 4L1 16H5V18H-5V16H-1L-4 4L-13 12L-15 10L-6 0L-15 -10L-13 -12L-5 -4Z',
  );
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, 2 * Math.PI);
  ctx.clip();
  for (const f of aircraft) {
    if (!f.trail?.length) continue;
    ctx.beginPath();
    ctx.moveTo(...point(f.bearing, (r * f.distance) / home.radius));
    for (let i = f.trail.length - 1; i >= 0; i--) {
      const p = f.trail[i];
      if (!home.sectors[sectorOf(p.bearing)]) break;
      ctx.lineTo(...point(p.bearing, (r * p.distance) / home.radius));
    }
    ctx.lineWidth = f.id === selected ? 3 : 2;
    ctx.strokeStyle = f.id === selected ? '#ffbd76' : '#fff0cf80';
    ctx.stroke();
  }
  ctx.restore();
  for (const flight of aircraft
    .slice()
    .sort((a, b) => Number(a.id === selected) - Number(b.id === selected))) {
    const active = flight.id === selected;
    const [x, y] = point(flight.bearing, (r * flight.distance) / home.radius);
    ctx.save();
    ctx.translate(x, y);
    if (active) {
      disc(0, 0, 29, '#321c40');
      ring(29, amber, 4);
      ctx.font = 'bold 23px Arial';
      const dx = x > 160 ? -101 : 101;
      ctx.fillStyle = amber;
      ctx.fillRect(dx - 46, -18, 92, 36);
      disc(dx - 46, 0, 18, amber);
      disc(dx + 46, 0, 18, amber);
      ctx.fillStyle = '#251535';
      ctx.fillText(flight.name, dx, 0, 112);
    }
    if (flight.overhead) ring(20, '#fff', 2);
    if (flight.ground) {
      ctx.fillStyle = active ? amber : '#b9cbd4';
      ctx.fillRect(-6, -6, 12, 12);
    } else if (flight.heading == null) ring(5, active ? amber : ivory, 4);
    else {
      ctx.rotate(flight.heading * radians);
      ctx.fillStyle = active ? amber : ivory;
      const shape = flight.group === 1 ? light : flight.group === 2 ? rotor : plane;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#2e2049';
      ctx.stroke(shape);
      ctx.fill(shape);
      if (flight.group !== 2) {
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#5b4673';
        ctx.beginPath();
        ctx.moveTo(-2, -9);
        ctx.lineTo(2, -9);
        ctx.stroke();
        disc(0, 10, 2, '#f07474');
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
