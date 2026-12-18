
const charges = [
  { label: 'A', charge: 8, position: 0 },
  { label: 'B', charge: -2, position: 1 },
  { label: 'C', charge: 4, position: 2 }
];

// Force values use F₀ = kq₀²/d². Positive values point to the right.
function calculatePair(left, right) {
  const distance = right.position - left.position;
  const magnitude = Math.abs(left.charge * right.charge) / distance ** 2;
  const attractive = left.charge * right.charge < 0;
  const onLeft = attractive ? magnitude : -magnitude;
  return { left, right, distance, magnitude, attractive, onLeft, onRight: -onLeft };
}

const pairs = {
  AB: calculatePair(charges[0], charges[1]),
  BC: calculatePair(charges[1], charges[2]),
  AC: calculatePair(charges[0], charges[2])
};

const forces = Object.fromEntries(charges.map(charge => [charge.label, []]));
for (const pair of Object.values(pairs)) {
  forces[pair.left.label].push({ source: pair.right.label, value: pair.onLeft });
  forces[pair.right.label].push({ source: pair.left.label, value: pair.onRight });
}
const net = Object.fromEntries(charges.map(({ label }) => [
  label, forces[label].reduce((total, force) => total + force.value, 0)
]));

let ctx;
const W = 760;
const position = { A: 150, B: 380, C: 610 };
const axisY = 198;
const forceColor = '#17665b';
const netColor = '#9c581e';
const ink = '#182e32';
const subdued = '#60756c';
const font = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';

function line(x1, y1, x2, y2, color, width = 1.5, dash = []) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function circle(x, y, radius, fill, stroke, strokeWidth = 1) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = strokeWidth; ctx.stroke(); }
}

function label(text, x, y, size, color = ink, weight = 600, align = 'center') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function bracket(x1, x2, y, caption, highlighted = false) {
  const color = highlighted ? forceColor : '#8a9b8f';
  line(x1, y - 7, x1, y + 7, color, 1.5);
  line(x2, y - 7, x2, y + 7, color, 1.5);
  line(x1, y, x2, y, color, highlighted ? 2.5 : 1.5);
  label(caption, (x1 + x2) / 2, y + 21, 23, color, highlighted ? 700 : 500);
}

function forceArrow(x, y, value, progress, color, caption, labelBelow = false) {
  const eased = 1 - (1 - progress) ** 3;
  const direction = Math.sign(value);
  const length = Math.abs(value) * 6.2 * eased;
  const end = x + direction * length;
  if (length > 1) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const head = Math.min(15, length);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(end - direction * head, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(end, y);
    ctx.lineTo(end - direction * head, y - 9);
    ctx.lineTo(end - direction * head, y + 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = Math.min(1, progress * 2.5);
  label(caption, x + value * 3.1, y + (labelBelow ? 25 : -20), 25, color, 720);
  ctx.restore();
}

function zeroForce(x, y, progress) {
  ctx.save();
  ctx.globalAlpha = progress;
  circle(x, y, 12, '#f6f8f2', netColor, 2.5);
  circle(x, y, 3.5, netColor);
  label('0', x, y + 26, 25, netColor, 720);
  ctx.restore();
}

function drawPair(pairKey, progress) {
  const pair = pairs[pairKey];
  const y = 83;
  for (const [charge, value] of [[pair.left, pair.onLeft], [pair.right, pair.onRight]]) {
    const x = position[charge.label];
    line(x, y + 9, x, axisY - 52, '#b7c9bb', 1.4, [4, 5]);
    forceArrow(x, y, value, progress, forceColor, `${pair.magnitude}F₀`);
  }
  label(pair.attractive ? '相吸' : '相斥', (position[pair.left.label] + position[pair.right.label]) / 2,
    119, 19, subdued, 600);
}

function drawNet(focus, progress) {
  const x = position[focus];
  const [first, second] = forces[focus];
  const lanes = [59, 116];
  for (const [index, force] of [first, second].entries()) {
    const y = lanes[index];
    line(x, y + 9, x, axisY - 50, '#b7c9bb', 1.3, [4, 5]);
    forceArrow(x, y, force.value, progress, forceColor, `${force.source} 對 ${focus}  ${Math.abs(force.value)}F₀`);
  }
  drawNetArrow(focus, progress);
}

function drawNetArrow(point, progress) {
  const x = position[point];
  const value = net[point];
  const y = 348;
  line(x, 293, x, y - 13, '#d7c9af', 1.4, [4, 5]);
  if (value === 0) {
    zeroForce(x, y, progress);
  } else {
    forceArrow(x, y, value, progress, netColor, `${Math.abs(value)}F₀`, true);
  }
}

function drawScene(context, scene, progress = 1) {
  ctx = context;
  const pair = scene.type === 'pair' ? pairs[scene.pair] : null;
  line(35, axisY, 721, axisY, '#859c8d', 1.8);
  line(713, axisY - 6, 721, axisY, '#859c8d', 1.8);
  line(713, axisY + 6, 721, axisY, '#859c8d', 1.8);
  label('+x', 709, axisY - 22, 20, subdued, 600);

  for (const charge of charges) {
    const x = position[charge.label];
    const highlight = scene.focus === charge.label ||
      (pair && [pair.left.label, pair.right.label].includes(charge.label));
    if (highlight) circle(x, axisY, 44, '#e0eadb', '#88af96', 1.5);
    circle(x, axisY, 34, charge.charge > 0 ? '#b94e3d' : '#286781', '#ffffff', 2.5);
    label(charge.label, x, axisY - 52, 26, ink, 740);
    label(charge.charge > 0 ? `+${charge.charge}` : `−${Math.abs(charge.charge)}`, x, axisY + 1, 29, '#ffffff', 750);
  }

  bracket(position.A, position.B, 258, 'd', scene.pair === 'AB');
  bracket(position.B, position.C, 258, 'd', scene.pair === 'BC');
  if (scene.type === 'law' || scene.pair === 'AC') {
    bracket(position.A, position.C, 313, '2d', scene.pair === 'AC');
  }

  if (scene.type === 'pair') drawPair(scene.pair, progress);
  if (scene.type === 'net') drawNet(scene.focus, progress);
  if (scene.type === 'summary') {
    for (const charge of charges) drawNetArrow(charge.label, progress);
    label('三點的合力', W / 2, 72, 26, netColor, 700);
  }
  if (scene.type === 'setup') label('電荷量以 q₀ 為單位', W / 2, 76, 23, subdued, 600);
  if (scene.type === 'law') label('距離變為 2 倍，力變為 1/4', W / 2, 76, 25, forceColor, 650);
}

function drawExamScene(context, scene, tools) {
  const { colors, line, circle, text, arrow } = tools;
  const y = 113;
  const arrowY = 53;
  line(45, y, 715, y, colors.ink, 2);
  for (const charge of charges) {
    const x = position[charge.label];
    circle(x, y, 5, colors.ink);
    const signed = charge.charge > 0 ? '+' + charge.charge : '−' + Math.abs(charge.charge);
    text(charge.label + '(' + signed + ')', x, 140, 26, colors.ink, 600);
    line(x, arrowY + 8, x, y - 9, colors.muted, 1.5, [4, 5]);
    for (const force of forces[charge.label]) {
      const end = x + force.value * 5.5;
      arrow(x, arrowY, end, arrowY, 1, colors.ink, 3.2);
      text(Math.abs(force.value), (x + end) / 2, 28, 24, colors.ink, 600);
    }
  }
  for (const [left, right] of [['A', 'B'], ['B', 'C']]) {
    const x1 = position[left];
    const x2 = position[right];
    const dimensionY = 170;
    line(x1, dimensionY - 6, x1, dimensionY + 6, colors.ink, 1.5);
    line(x2, dimensionY - 6, x2, dimensionY + 6, colors.ink, 1.5);
    line(x1, dimensionY, x2, dimensionY, colors.ink, 1.5);
    text('d', (x1 + x2) / 2, 194, 24, colors.ink, 500);
  }
}
