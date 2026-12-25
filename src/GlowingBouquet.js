// Glowing wire-line pink peony/rose bouquet, matched to the reference frame:
// curled luminous petal contours, particle dots, hot pink core, dark stems and leaves.

const TAU = Math.PI * 2;

function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildBloom(seed, tilt) {
  const rnd = seeded(seed);
  const curves = [];
  // Each contour is a cupped rose-petal arc (a circle segment), so overlaps form round peony petals
  for (let i = 0; i < 30; i++) {
    curves.push({
      ang: (i / 30) * TAU + (rnd() - 0.5) * 0.3,
      D: 0.18 + rnd() * 0.3,
      Rc: 0.3 + rnd() * 0.16,
      span: 1.9 + rnd() * 1.1,
      ruffle: 0.04 + rnd() * 0.07,
      ph: rnd() * TAU,
    });
  }
  const ribbons = [];
  for (let i = 0; i < 16; i++) {
    ribbons.push({
      ang: (i / 16) * TAU + rnd() * 0.3,
      amp: 0.25 + rnd() * 0.35,
      ph: rnd() * TAU,
      len: 0.45 + rnd() * 0.4,
    });
  }
  const dots = [];
  for (let i = 0; i < 70; i++) {
    dots.push({ a: rnd() * TAU, r: Math.sqrt(rnd()) * 1.05, s: 0.5 + rnd() * 0.9, ph: rnd() * TAU });
  }
  return { curves, ribbons, dots, tilt, seed };
}

const BLOOMS = [
  { dx: 0.18, dy: -1.02, rb: 0.82, data: buildBloom(101, -0.1) },
  { dx: -0.78, dy: -0.26, rb: 0.76, data: buildBloom(202, 0.18) },
  { dx: 0.5, dy: 0.26, rb: 0.8, data: buildBloom(303, -0.05) },
];

// Point along one petal contour: t=0 centre -> t=1 rim, with curl and ruffle
function contourPoint(c, s, time) {
  const theta = c.ang + (s - 0.5) * c.span;
  const ruf = 1 + c.ruffle * Math.sin(theta * 6 + c.ph + time * 0.4);
  const breathe = 1 + 0.025 * Math.sin(time * 0.9 + c.ph);
  const Rc = c.Rc * ruf * breathe;
  const px = Math.cos(c.ang) * c.D;
  const py = Math.sin(c.ang) * c.D;
  return [px + Math.cos(theta) * Rc, py + Math.sin(theta) * Rc];
}

function strokePolyline(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.stroke();
}

function drawBloom(ctx, bx, by, rb, bloom, time, alpha) {
  if (alpha <= 0.01) return;
  const d = bloom.data;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(d.tilt + Math.sin(time * 0.22 + d.seed) * 0.035);
  ctx.scale(1, 0.86);

  // 1) Pink aura behind the bloom
  ctx.globalCompositeOperation = 'lighter';
  const aura = ctx.createRadialGradient(0, 0, rb * 0.1, 0, 0, rb * 1.5);
  aura.addColorStop(0, `rgba(255, 120, 170, ${(0.32 * alpha).toFixed(3)})`);
  aura.addColorStop(0.55, `rgba(200, 40, 110, ${(0.14 * alpha).toFixed(3)})`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, rb * 1.5, 0, TAU);
  ctx.fill();

  // 2) Body: soft rose fill, hot centre to deep magenta rim
  ctx.globalCompositeOperation = 'source-over';
  const body = ctx.createRadialGradient(0, 0, 0, 0, 0, rb);
  body.addColorStop(0, `rgba(255, 176, 206, ${(0.8 * alpha).toFixed(3)})`);
  body.addColorStop(0.3, `rgba(238, 96, 150, ${(0.85 * alpha).toFixed(3)})`);
  body.addColorStop(0.7, `rgba(196, 46, 110, ${(0.6 * alpha).toFixed(3)})`);
  body.addColorStop(1, 'rgba(120, 22, 62, 0)');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, rb, 0, TAU);
  ctx.fill();

  // 3) Petal contours: glowing wire lines (wide faint glow + bright thin line)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const SEG = 28;
  const contours = d.curves.map((c) => {
    const pts = [];
    for (let s = 0; s <= SEG; s++) {
      const p = contourPoint(c, s / SEG, time);
      pts.push([p[0] * rb, p[1] * rb]);
    }
    return pts;
  });
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255, 110, 165, ${(0.22 * alpha).toFixed(3)})`;
  ctx.lineWidth = 3.2;
  contours.forEach((pts) => strokePolyline(ctx, pts));
  ctx.strokeStyle = `rgba(255, 150, 196, ${(0.55 * alpha).toFixed(3)})`;
  ctx.lineWidth = 0.8;
  contours.forEach((pts) => strokePolyline(ctx, pts));

  // 4) Curled outer ribbons: silky S-curves flaring past the rim
  ctx.strokeStyle = `rgba(255, 200, 224, ${(0.26 * alpha).toFixed(3)})`;
  ctx.lineWidth = 0.9;
  d.ribbons.forEach((rb2) => {
    const pts = [];
    for (let s = 0; s <= 16; s++) {
      const u = s / 16;
      const r = rb * (0.85 + rb2.len * u);
      const a = rb2.ang + rb2.amp * Math.sin(u * 5.5 + rb2.ph + time * 0.5) * u;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    strokePolyline(ctx, pts);
  });

  // 5) Particle dots: the dotted texture from the reference
  ctx.globalCompositeOperation = 'lighter';
  d.dots.forEach((dt) => {
    const tw = 0.55 + 0.45 * Math.sin(time * 1.6 + dt.ph);
    ctx.fillStyle = `rgba(255, 190, 215, ${(0.5 * alpha * tw).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(Math.cos(dt.a) * dt.r * rb, Math.sin(dt.a) * dt.r * rb, dt.s, 0, TAU);
    ctx.fill();
  });

  // 6) Hot centre
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, rb * 0.2);
  core.addColorStop(0, `rgba(255, 236, 214, ${(0.55 * alpha).toFixed(3)})`);
  core.addColorStop(0.5, `rgba(255, 150, 190, ${(0.4 * alpha).toFixed(3)})`);
  core.addColorStop(1, 'rgba(255, 110, 160, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, rb * 0.2, 0, TAU);
  ctx.fill();

  ctx.restore();
}

function drawStemsAndLeaves(ctx, cx, cy, R, time, alpha) {
  const baseX = cx - R * 0.05;
  const baseY = cy + R * 1.7;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalCompositeOperation = 'source-over';

  // Leaves: dark green, narrow, pale edge highlight
  [
    { x: baseX - R * 0.05, y: baseY - R * 0.7, ang: -2.5, len: R * 0.8, w: R * 0.13 },
    { x: baseX + R * 0.1, y: baseY - R * 0.38, ang: -0.7, len: R * 0.62, w: R * 0.11 },
  ].forEach((lf) => {
    ctx.save();
    ctx.translate(lf.x, lf.y);
    ctx.rotate(lf.ang + Math.sin(time * 0.7) * 0.03);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lf.len * 0.42, -lf.w, lf.len, 0);
    ctx.quadraticCurveTo(lf.len * 0.42, lf.w, 0, 0);
    ctx.closePath();
    ctx.fillStyle = `rgba(22, 52, 36, ${(0.95 * alpha).toFixed(3)})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(190, 240, 205, ${(0.4 * alpha).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  });

  // Stems: dark maroon ribbon with pink glow edges
  BLOOMS.forEach((b, idx) => {
    const tx = cx + b.dx * R;
    const ty = cy + b.dy * R + R * 0.15;
    const ctrlX = (baseX + tx) * 0.5 + (idx - 1) * R * 0.16;
    const ctrlY = (baseY + ty) * 0.5 + R * 0.1;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
    };
    path();
    ctx.strokeStyle = `rgba(92, 20, 52, ${(0.95 * alpha).toFixed(3)})`;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    path();
    ctx.strokeStyle = `rgba(255, 120, 170, ${(0.3 * alpha).toFixed(3)})`;
    ctx.lineWidth = 8;
    ctx.stroke();
    path();
    ctx.strokeStyle = `rgba(255, 175, 205, ${(0.5 * alpha).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  });

  ctx.restore();
}

export function drawGlowingBouquet(ctx, cx, cy, R, time, alpha, mouseX = 0, mouseY = 0) {
  if (alpha <= 0.005) return;
  const x = cx + Math.sin(time * 0.6) * 4 + mouseX * 8;
  const y = cy + Math.cos(time * 0.5) * 2.5 + mouseY * 5;

  drawStemsAndLeaves(ctx, x, y, R, time, alpha);

  BLOOMS.forEach((b, idx) => {
    const bx = x + b.dx * R + Math.sin(time * 0.7 + idx) * 2;
    const by = y + b.dy * R + Math.cos(time * 0.6 + idx) * 1.8;
    drawBloom(ctx, bx, by, b.rb * R, b, time, alpha);
  });
}
