const SRC = `// for niyoti — one letter, one rose, pure math
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const LINES = [
  "Happy Birthday Niyoti Apu,",
  "Xm shesh a trt diyen,",
  "last year er code ta harie felechi,",
  "oita better chilo.",
  "Abar o happy 42nd birthday.",
  "Hope your next year is even brighter,",
  "and just as beautiful as you.",
];

function rose(x, theta) {
  const phi = (Math.PI / 2) * Math.exp(-theta / (8 * Math.PI));
  const m = mod(3.6 * theta, 2 * Math.PI);
  const X = 1 - 0.5 * (1.25 * (1 - m / Math.PI) ** 2 - 0.25) ** 2;
  const y = 1.95653 * x * x * (1.27689 * x - 1) ** 2 * Math.sin(phi);
  const r = X * (x * Math.sin(phi) + y * Math.cos(phi));
  const h = X * (x * Math.cos(phi) - y * Math.sin(phi));
  return [r * Math.cos(theta), -h, r * Math.sin(theta)];
}

function openEnvelope(t) {
  const split = smoothstep(0.0, 0.8, t);   // wax heart breaks
  const flap  = smoothstep(0.45, 1.15, t); // flap flips up
  const rise  = smoothstep(1.15, 2.0, t);  // letter slides out
  drawHeartHalves(split);
  drawFlap(1 - 2 * flap);
  drawLetter(rise, typed(LINES, t - 2.1));
}

function dissolve(particles, t) {
  for (const p of particles) {
    const k = easeInOut((t - p.depart) / p.dur);
    p.x = lerp(p.sx, p.tx, k) + Math.sin(Math.PI * k) * p.swirl;
    p.y = lerp(p.sy, p.ty, k);
    p.color = mixRGB(p.paper, p.petal, k);
  }
}

function leaflet(base, dir, len, width) {
  const u = Math.random(), v = rand(-1, 1);
  const shape = Math.sin(Math.PI * u ** 0.75) ** 0.85;
  const serration = 1 + 0.07 * Math.sin(u * 40);
  return add(base, scale(dir, u * len), side(v * width * shape * serration));
}

function frame(t) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  drift(petals, stardust, dt);
  if (t < 6.4) openEnvelope(t);
  else dissolve(particles, t);
  project(points, yaw(t), 0.32);
  points.sort((a, b) => b.z - a.z);
  for (const p of points) dot(p.x, p.y, p.size, shade(p));
}

requestAnimationFrame(function loop(now) {
  frame((now - opened) / 1000);
  requestAnimationFrame(loop);
});
`;

export const CODE_LINES = SRC.split('\n').map((text, i) => ({ ln: 2101 + i, text }));

export const CUE_LINES = ['// some friendships stay.', '// happy birthday, niyoti.'];
