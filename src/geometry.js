// World units: rose base at origin, +y points down (toward the stem), +z away from camera.

const TAU = Math.PI * 2;

function rand(a, b) {
  return a + Math.random() * (b - a);
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function normalize(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

export const STEM_LENGTH = 2.15;

export function stemPoint(s) {
  return [0.07 * Math.sin(s * 2.6) - 0.03 * s, s * STEM_LENGTH, 0.04 * Math.sin(s * 1.7)];
}

function pushPoint(out, p, rgb) {
  out.pos.push(p[0], p[1], p[2]);
  out.rgb.push(rgb[0], rgb[1], rgb[2]);
}

// Classic parametric rose surface (petals spiral by theta, x runs from petal base to rim)
// Grid layout: index = col * rows + row, so neighbouring vertices form petal quads.
function addRose(out, count) {
  const xs = [];
  for (let j = 0; j < 13; j++) xs.push(0.08 + (0.86 * j) / 12);
  xs.push(1.0);
  const cols = Math.round(count / xs.length);
  out.roseRows = xs.length;
  out.roseCols = cols;
  for (let i = 0; i < xs.length * cols; i++) {
    const x = xs[i % xs.length];
    const theta = -2 * Math.PI + (Math.floor(i / xs.length) / (cols - 1)) * 17 * Math.PI;
    const phi = (Math.PI / 2) * Math.exp(-theta / (8 * Math.PI));
    const m = (((3.6 * theta) % TAU) + TAU) % TAU;
    const petal = 1 - m / Math.PI;
    const X = 1 - 0.5 * Math.pow(1.25 * petal * petal - 0.25, 2);
    const y = 1.95653 * x * x * Math.pow(1.27689 * x - 1, 2) * Math.sin(phi);
    const r = X * (x * Math.sin(phi) + y * Math.cos(phi));
    const h = X * (x * Math.cos(phi) - y * Math.sin(phi));

    const p = [r * Math.cos(theta), -h * 1.05, r * Math.sin(theta)];

    const outer = 1 - (theta + 2 * Math.PI) / (17 * Math.PI);
    const depth = 0.4 + 0.6 * Math.pow(outer, 0.5);
    let rgb;
    if (x > 0.95) {
      const k = depth * rand(0.85, 1);
      rgb = [mix(120, 255, k), mix(20, 120, k), mix(40, 150, k)];
    } else {
      const k = Math.pow(x, 1.3) * depth * (1 - petal * petal * 0.3) + rand(-0.04, 0.04);
      rgb = [mix(45, 215, k), mix(2, 40, k * k), mix(12, 66, k)];
    }
    pushPoint(out, p, rgb);
  }
}

function addStem(out, count) {
  for (let i = 0; i < count; i++) {
    const s = Math.random();
    const c = stemPoint(s);
    const a = Math.random() * TAU;
    const rad = 0.032 * (1 - 0.25 * s);
    const p = [c[0] + Math.cos(a) * rad, c[1], c[2] + Math.sin(a) * rad];
    const light = 0.55 + 0.45 * Math.max(0, -Math.sin(a) * 0.7 + Math.cos(a) * 0.3);
    pushPoint(out, p, [mix(18, 70, light), mix(60, 150, light), mix(26, 70, light)]);
  }
  // Thorns
  [0.22, 0.47, 0.7, 0.86].forEach((s, k) => {
    const c = stemPoint(s);
    const dir = k % 2 === 0 ? 1 : -1;
    for (let j = 0; j < 14; j++) {
      const t = Math.random();
      pushPoint(
        out,
        [c[0] + dir * (0.03 + t * 0.07), c[1] - t * 0.05, c[2] + rand(-0.01, 0.01)],
        [70, 120, 60]
      );
    }
  });
}

export function leafletShape(u) {
  return Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.85) * (1 + 0.07 * Math.sin(u * 40));
}

function addLeaflet(out, base, dir, side, len, width, count) {
  out.leaflets.push({ base, dir, side, len, width });
  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = rand(-1, 1);
    const shape = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.85) * (1 + 0.07 * Math.sin(u * 40));
    const hw = width * shape;
    const cup = v * v * hw * 0.35;
    const p = [
      base[0] + dir[0] * u * len + side[0] * v * hw,
      base[1] + dir[1] * u * len + side[1] * v * hw + cup * 0.3,
      base[2] + dir[2] * u * len + side[2] * v * hw - cup,
    ];
    const vein = Math.abs(v) < 0.07 || ((u - Math.abs(v) * 0.45) * 7) % 1 < 0.1;
    const tone = vein ? rand(0.12, 0.3) : rand(0.35, 1) * (1 - 0.25 * u) + 0.1 * (1 - Math.abs(v));
    pushPoint(out, p, [mix(20, 112, tone), mix(66, 190, tone), mix(28, 92, tone)]);
  }
}

function addCompoundLeaf(out, s, dirIn, scale, count) {
  const base = stemPoint(s);
  const dir = normalize(dirIn);
  const petioleLen = 0.3 * scale;
  for (let i = 0; i < 40; i++) {
    const t = Math.random();
    pushPoint(
      out,
      [base[0] + dir[0] * petioleLen * t, base[1] + dir[1] * petioleLen * t, base[2] + dir[2] * petioleLen * t],
      [40, 110, 45]
    );
  }
  const side = normalize([-dir[1], dir[0], 0.7]);
  out.petioles.push([base, [base[0] + dir[0] * petioleLen, base[1] + dir[1] * petioleLen, base[2] + dir[2] * petioleLen]]);
  const tip = [
    base[0] + dir[0] * petioleLen,
    base[1] + dir[1] * petioleLen,
    base[2] + dir[2] * petioleLen,
  ];
  const mid = [
    base[0] + dir[0] * petioleLen * 0.55,
    base[1] + dir[1] * petioleLen * 0.55,
    base[2] + dir[2] * petioleLen * 0.55,
  ];
  const rot = (d, a) => normalize([d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a), d[2]]);

  addLeaflet(out, tip, dir, side, 0.46 * scale, 0.17 * scale, Math.round(count * 0.4));
  const dl = rot(dir, -0.85);
  const dr = rot(dir, 0.85);
  addLeaflet(out, mid, dl, normalize([-dl[1], dl[0], 0.7]), 0.33 * scale, 0.13 * scale, Math.round(count * 0.3));
  addLeaflet(out, mid, dr, normalize([-dr[1], dr[0], 0.7]), 0.33 * scale, 0.13 * scale, Math.round(count * 0.3));
}

function addSepals(out, count) {
  const per = Math.round(count / 5);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU + 0.3;
    const dir = normalize([Math.cos(a) * 0.85, 0.55, Math.sin(a) * 0.85]);
    const side = normalize([-Math.sin(a), 0, Math.cos(a)]);
    addLeaflet(out, [0, 0.02, 0], dir, side, 0.3, 0.05, per);
  }
}

export function buildTargets(density = 1) {
  const out = { pos: [], rgb: [], leaflets: [], petioles: [] };
  addRose(out, Math.round(9000 * density));
  addSepals(out, Math.round(260 * density));
  addStem(out, Math.round(800 * density));
  addCompoundLeaf(out, 0.36, [1, -0.5, 0.3], 1.0, Math.round(1100 * density));
  addCompoundLeaf(out, 0.6, [-1, -0.45, -0.25], 1.12, Math.round(1200 * density));
  return {
    roseRows: out.roseRows,
    roseCols: out.roseCols,
    leaflets: out.leaflets,
    petioles: out.petioles,
    count: out.pos.length / 3,
    pos: new Float32Array(out.pos),
    rgb: new Uint8Array(out.rgb),
  };
}
