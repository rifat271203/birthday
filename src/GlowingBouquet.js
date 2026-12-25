// Ethereal glowing 3-bloom peach-to-pink ruffled bouquet (pure math + Canvas2D)

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildBloomData(seed) {
  const rnd = seeded(seed);
  const petals = [];
  const rings = [
    { count: 7, rMin: 0.12, rMax: 0.34, width: 0.24, ruffle: 0.08, layer: 0 },
    { count: 9, rMin: 0.26, rMax: 0.54, width: 0.34, ruffle: 0.11, layer: 1 },
    { count: 10, rMin: 0.42, rMax: 0.76, width: 0.44, ruffle: 0.14, layer: 2 },
    { count: 9, rMin: 0.58, rMax: 0.96, width: 0.52, ruffle: 0.17, layer: 3 },
  ];

  rings.forEach((ring, rIdx) => {
    const offset = rnd() * TAU;
    for (let i = 0; i < ring.count; i++) {
      const ang = offset + (i / ring.count) * TAU + (rnd() - 0.5) * 0.28;
      petals.push({
        ang,
        len: ring.rMax * (0.88 + rnd() * 0.24),
        baseR: ring.rMin * 0.55,
        width: ring.width * (0.88 + rnd() * 0.24),
        ruffle: ring.ruffle,
        w1: rnd() * TAU,
        w2: rnd() * TAU,
        layer: ring.layer,
        rIdx,
        tint: rnd(),
      });
    }
  });

  // Ethereal wispy silk-light threads curling around the bloom
  const threads = [];
  for (let i = 0; i < 11; i++) {
    const ang = (i / 11) * TAU + rnd() * 0.4;
    threads.push({
      ang,
      r1: 0.65 + rnd() * 0.35,
      r2: 1.05 + rnd() * 0.32,
      curl: (rnd() - 0.5) * 1.4,
      phase: rnd() * TAU,
    });
  }

  // Golden-peach glowing stamen dots in center
  const stamens = [];
  for (let i = 0; i < 34; i++) {
    const a = i * GOLDEN;
    const rad = Math.sqrt(i / 34) * 0.24;
    stamens.push({
      x: Math.cos(a) * rad,
      y: Math.sin(a) * rad,
      r: 0.8 + rnd() * 1.6,
      ph: rnd() * TAU,
    });
  }

  return { petals, threads, stamens };
}

const BLOOMS = [
  { dx: 0.18, dy: -0.92, scale: 0.96, tilt: -0.15, data: buildBloomData(101) },
  { dx: -0.58, dy: -0.34, scale: 0.88, tilt: 0.22, data: buildBloomData(202) },
  { dx: 0.34, dy: 0.16, scale: 0.9, tilt: -0.08, data: buildBloomData(303) },
];

function drawRuffledPetal(ctx, p, R, time) {
  const L = p.len * R;
  const W = p.width * R;
  const sway = Math.sin(time * 0.9 + p.w1) * 0.03;

  ctx.save();
  ctx.rotate(p.ang + sway);
  ctx.translate(p.baseR * R, 0);

  // Ruffled organic petal outline
  const steps = 18;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 -> 1 along rim
    const v = t * 2 - 1; // -1 -> 1 across petal tip
    const ripple =
      Math.sin(4.6 * v + p.w1) +
      0.55 * Math.sin(10.2 * v + p.w2) +
      0.3 * Math.sin(17 * v + p.w1);
    const tipR = L * (0.72 + 0.28 * Math.cos(v * Math.PI * 0.5)) * (1 + p.ruffle * ripple * 0.45);
    const spread = Math.sin(v * Math.PI * 0.5) * W * (0.85 + 0.15 * ripple * p.ruffle);
    if (i === 0) {
      ctx.quadraticCurveTo(L * 0.38, -W * 0.88, tipR, spread);
    } else {
      ctx.lineTo(tipR, spread);
    }
  }
  ctx.quadraticCurveTo(L * 0.38, W * 0.88, 0, 0);
  ctx.closePath();

  // Soft peach-to-pink luminous gradient
  const grad = ctx.createLinearGradient(0, 0, L, 0);
  if (p.layer <= 1) {
    grad.addColorStop(0, 'rgba(255, 212, 174, 0.36)');
    grad.addColorStop(0.55, 'rgba(244, 134, 162, 0.32)');
    grad.addColorStop(1, 'rgba(255, 198, 214, 0.42)');
  } else {
    grad.addColorStop(0, 'rgba(130, 32, 64, 0.28)');
    grad.addColorStop(0.5, 'rgba(226, 102, 138, 0.34)');
    grad.addColorStop(0.88, 'rgba(252, 168, 190, 0.38)');
    grad.addColorStop(1, 'rgba(255, 224, 234, 0.52)');
  }
  ctx.fillStyle = grad;
  ctx.fill();

  // Delicate glowing veins fanning from base to rim
  ctx.strokeStyle = `rgba(255, 226, 234, ${(0.12 + 0.1 * (1 - p.layer / 4)).toFixed(2)})`;
  ctx.lineWidth = 0.65;
  for (let v = -2; v <= 2; v++) {
    const frac = v / 2.6;
    ctx.beginPath();
    ctx.moveTo(L * 0.08, 0);
    ctx.quadraticCurveTo(L * 0.52, W * frac * 0.45, L * 0.9, W * frac * 0.78);
    ctx.stroke();
  }

  // Luminous silk-thread rim edge
  ctx.strokeStyle = p.layer >= 2 ? 'rgba(255, 218, 230, 0.48)' : 'rgba(255, 232, 212, 0.42)';
  ctx.lineWidth = p.layer >= 2 ? 0.95 : 0.75;
  ctx.stroke();

  ctx.restore();
}

function drawSingleBloom(ctx, bx, by, R, bloom, time, alpha) {
  ctx.save();
  ctx.translate(bx, by);
  ctx.globalAlpha = alpha;

  // Soft misty aura behind each bloom
  const aura = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.65);
  aura.addColorStop(0, 'rgba(255, 166, 186, 0.28)');
  aura.addColorStop(0.45, 'rgba(196, 78, 118, 0.14)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, R * 1.65, 0, TAU);
  ctx.fill();

  // Draw petals outer-to-inner with additive-like screen glow
  ctx.globalCompositeOperation = 'screen';
  for (let i = bloom.data.petals.length - 1; i >= 0; i--) {
    drawRuffledPetal(ctx, bloom.data.petals[i], R, time);
  }

  // Wispy glowing silk threads curling outside petals
  ctx.strokeStyle = 'rgba(255, 216, 228, 0.34)';
  ctx.lineWidth = 0.85;
  bloom.data.threads.forEach((th) => {
    const a = th.ang + Math.sin(time * 0.7 + th.phase) * 0.06;
    const x1 = Math.cos(a) * R * th.r1;
    const y1 = Math.sin(a) * R * th.r1;
    const x2 = Math.cos(a + th.curl * 0.45) * R * th.r2;
    const y2 = Math.sin(a + th.curl * 0.45) * R * th.r2;
    const cx = Math.cos(a + th.curl * 0.25) * R * (th.r2 * 1.08);
    const cy = Math.sin(a + th.curl * 0.25) * R * (th.r2 * 1.08);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  });

  // Warm golden-peach glowing center
  const core = ctx.createRadialGradient(0, 0, 1, 0, 0, R * 0.36);
  core.addColorStop(0, 'rgba(255, 236, 198, 0.85)');
  core.addColorStop(0.5, 'rgba(255, 178, 138, 0.45)');
  core.addColorStop(1, 'rgba(255, 120, 148, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.36, 0, TAU);
  ctx.fill();

  bloom.data.stamens.forEach((st) => {
    const tw = 0.65 + 0.35 * Math.sin(time * 2.2 + st.ph);
    ctx.fillStyle = `rgba(255, 238, 206, ${(0.8 * tw).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(st.x * R, st.y * R, st.r, 0, TAU);
    ctx.fill();
  });

  ctx.restore();
}

function drawGlowingStems(ctx, cx, cy, R, time, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';

  const baseX = cx - R * 0.12;
  const baseY = cy + R * 1.75;

  // Slender dark-sage leaves with subtle glowing veins
  const leaves = [
    { x: baseX - R * 0.04, y: baseY - R * 0.65, ang: -2.45, len: R * 0.72, w: R * 0.16 },
    { x: baseX + R * 0.12, y: baseY - R * 0.35, ang: -0.75, len: R * 0.58, w: R * 0.13 },
  ];
  leaves.forEach((lf) => {
    ctx.save();
    ctx.translate(lf.x, lf.y);
    ctx.rotate(lf.ang + Math.sin(time * 0.8) * 0.03);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lf.len * 0.45, -lf.w, lf.len, 0);
    ctx.quadraticCurveTo(lf.len * 0.45, lf.w, 0, 0);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, lf.len, 0);
    g.addColorStop(0, 'rgba(34, 62, 44, 0.75)');
    g.addColorStop(1, 'rgba(72, 118, 86, 0.45)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(154, 198, 166, 0.25)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  });

  // Glowing dusty-rose fiber stems to each bloom
  ctx.globalCompositeOperation = 'screen';
  BLOOMS.forEach((b, idx) => {
    const tx = cx + b.dx * R;
    const ty = cy + b.dy * R + R * 0.18;
    const ctrlX = (baseX + tx) * 0.5 + (idx - 1) * R * 0.18;
    const ctrlY = (baseY + ty) * 0.5 + R * 0.12;

    for (let strand = -1; strand <= 1; strand++) {
      ctx.beginPath();
      ctx.moveTo(baseX + strand * 2.2, baseY);
      ctx.quadraticCurveTo(ctrlX + strand * 3, ctrlY, tx + strand * 1.5, ty);
      ctx.strokeStyle =
        strand === 0 ? 'rgba(226, 146, 164, 0.55)' : 'rgba(176, 102, 126, 0.28)';
      ctx.lineWidth = strand === 0 ? 2.4 : 1.1;
      ctx.stroke();
    }
  });

  ctx.restore();
}

export function drawGlowingBouquet(ctx, cx, cy, R, time, alpha, mouseX = 0, mouseY = 0) {
  if (alpha <= 0.005) return;
  const swayX = Math.sin(time * 0.65) * 4 + mouseX * 8;
  const swayY = Math.cos(time * 0.55) * 2.5 + mouseY * 5;
  const x = cx + swayX;
  const y = cy + swayY;

  drawGlowingStems(ctx, x, y, R, time, alpha);

  // Draw blooms back-to-front
  BLOOMS.forEach((b, idx) => {
    const bx = x + b.dx * R + Math.sin(time * 0.8 + idx) * 2;
    const by = y + b.dy * R + Math.cos(time * 0.7 + idx) * 1.8;
    drawSingleBloom(ctx, bx, by, R * 0.62 * b.scale, b, time, alpha);
  });
}
