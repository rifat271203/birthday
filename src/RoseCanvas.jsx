import React, { useEffect, useRef } from 'react';
import { buildTargets, stemPoint, leafletShape } from './geometry';

const PAL_LV = 40;
const LIGHT = (() => {
  const v = [-0.45, -0.7, -0.55];
  const l = Math.hypot(...v);
  return v.map((c) => c / l);
})();

function shadeNormal(a, b, c) {
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const l = Math.hypot(...n) || 1;
  return Math.abs((n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l);
}

function drawStemAndLeaves(ctx, proj, R, targets) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const stem = [];
  for (let i = 0; i <= 30; i++) stem.push(proj(stemPoint(i / 30)));
  const strokeStem = (width, color, dx) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    stem.forEach((p, i) => (i ? ctx.lineTo(p[0] + dx, p[1]) : ctx.moveTo(p[0] + dx, p[1])));
    ctx.stroke();
  };
  const sw = Math.max(2.5, R * 0.05);
  strokeStem(sw, '#123a1b', 0);
  strokeStem(sw * 0.55, '#245c2c', -sw * 0.12);
  strokeStem(sw * 0.18, 'rgba(140,190,120,0.45)', -sw * 0.28);

  [0.22, 0.47, 0.7, 0.86].forEach((s, k) => {
    const c = stemPoint(s);
    const dir = k % 2 === 0 ? 1 : -1;
    const a = proj([c[0], c[1] - 0.03, c[2]]);
    const b = proj([c[0] + dir * 0.09, c[1] - 0.07, c[2]]);
    const d = proj([c[0], c[1] + 0.03, c[2]]);
    ctx.fillStyle = '#3d2a1a';
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(d[0], d[1]);
    ctx.closePath();
    ctx.fill();
  });

  targets.petioles.forEach(([p0, p1]) => {
    const a = proj(p0);
    const b = proj(p1);
    ctx.strokeStyle = '#1d4a24';
    ctx.lineWidth = sw * 0.45;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  });

  const leaves = targets.leaflets
    .map((lf) => {
      const at = (u, v) => {
        const hw = lf.width * leafletShape(u);
        const cup = v * v * hw * 0.35;
        return [
          lf.base[0] + lf.dir[0] * u * lf.len + lf.side[0] * v * hw,
          lf.base[1] + lf.dir[1] * u * lf.len + lf.side[1] * v * hw + cup * 0.3,
          lf.base[2] + lf.dir[2] * u * lf.len + lf.side[2] * v * hw - cup,
        ];
      };
      const c = proj(at(0.5, 0));
      return { lf, at, z: c[2] };
    })
    .sort((a, b) => b.z - a.z);

  leaves.forEach(({ at }) => {
    const p0 = proj(at(0, 0));
    const pTip = proj(at(1, 0));
    const diffuse = shadeNormal(p0, pTip, proj(at(0.5, 1)));
    const L = 0.35 + 0.75 * diffuse;
    const steps = 22;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const p = proj(at(i / steps, 1));
      i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
    }
    for (let i = steps; i >= 0; i--) {
      const p = proj(at(i / steps, -1));
      ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
    const grad = ctx.createLinearGradient(p0[0], p0[1], pTip[0], pTip[1]);
    grad.addColorStop(0, `rgb(${(34 * L) | 0},${(92 * L) | 0},${(36 * L) | 0})`);
    grad.addColorStop(0.6, `rgb(${(46 * L) | 0},${(118 * L) | 0},${(44 * L) | 0})`);
    grad.addColorStop(1, `rgb(${(30 * L) | 0},${(80 * L) | 0},${(30 * L) | 0})`);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = `rgba(10,30,12,0.6)`;
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.strokeStyle = `rgba(150,195,120,${0.25 + 0.3 * diffuse})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    for (let i = 1; i <= 10; i++) {
      const p = proj(at((i / 10) * 0.95, 0));
      ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = `rgba(140,185,110,${0.15 + 0.2 * diffuse})`;
    for (let i = 1; i <= 6; i++) {
      const u = i / 7.5;
      const m = proj(at(u, 0));
      [-1, 1].forEach((sd) => {
        const e = proj(at(Math.min(1, u + 0.1), sd * 0.85));
        ctx.beginPath();
        ctx.moveTo(m[0], m[1]);
        ctx.lineTo(e[0], e[1]);
        ctx.stroke();
      });
    }
  });
}

export const LETTER_LINES = [
  { text: 'Happy Birthday Niyoti Apu,', accent: false },
  { text: 'Xm shesh a trt diyen,', accent: false },
  { text: 'last year er code ta harie felechi,', accent: false },
  { text: 'oita better chilo.', accent: false },
  { text: 'Abar o happy 42nd birthday.', accent: false },
  { text: 'Hope your next year is even brighter,', accent: true },
  { text: 'and just as beautiful as you.', accent: true },
];

const T = {
  split: [0, 0.8],
  flap: [0.45, 1.15],
  rise: [1.15, 2.0],
  type: [2.1, 6.2],
  dissolve: 9.7,
  sweep: 1.1,
  formed: 13.5,
  shift: [15.5, 16.8],
};

const GLYPHS = '#%@*+=:-.01';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
function prog(t, [a, b]) {
  return clamp((t - a) / (b - a), 0, 1);
}
function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}
function easeInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function makeEnvelopeTexture(w, h, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * dpr);
  c.height = Math.ceil(h * dpr);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  g.fillStyle = '#1b1a19';
  g.fillRect(0, 0, w, h);
  const cell = 4.2;
  g.font = `${cell + 0.6}px "JetBrains Mono", monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let y = cell / 2; y < h; y += cell) {
    for (let x = cell * 0.35; x < w; x += cell * 0.7) {
      const v = 110 + Math.random() * 110;
      g.fillStyle = `rgba(${v},${v - 4},${v - 10},${0.55 + Math.random() * 0.45})`;
      g.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], x, y);
    }
  }
  // fold seams: X from all four corners meeting near the center
  g.strokeStyle = 'rgba(0,0,0,0.55)';
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w / 2, h * 0.56);
  g.lineTo(w, 0);
  g.moveTo(0, h);
  g.lineTo(w / 2, h * 0.5);
  g.lineTo(w, h);
  g.stroke();
  return c;
}

function makePaperTexture(w, h, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * dpr);
  c.height = Math.ceil(h * dpr);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  g.fillStyle = '#e6dcc8';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h * 0.35; i++) {
    const v = Math.random() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.08})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1, 1);
  }
  g.strokeStyle = 'rgba(120,105,85,0.35)';
  g.lineWidth = 1;
  g.strokeRect(4.5, 4.5, w - 9, h - 9);
  return c;
}

function drawTwineKnot(ctx, cx, cy, envW, envH, split, time) {
  const s = envW / 240;
  const e = easeOut(split);
  const alpha = 1 - split;
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Horizontal & vertical twine strings wrapped around the envelope
  const pull = e * 28 * s;
  const halfW = envW / 2;
  const halfH = envH / 2;

  // Shadow under twine
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 3.6 * s;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, cy + 1.5);
  ctx.lineTo(cx - pull, cy + 1.5);
  ctx.moveTo(cx + pull, cy + 1.5);
  ctx.lineTo(cx + halfW, cy + 1.5);
  ctx.stroke();

  // Main braided twine
  ctx.strokeStyle = '#c8ab82';
  ctx.lineWidth = 2.2 * s;
  ctx.setLineDash([4 * s, 2.5 * s]);
  ctx.beginPath();
  ctx.moveTo(cx - halfW, cy);
  ctx.lineTo(cx - pull, cy);
  ctx.moveTo(cx + pull, cy);
  ctx.lineTo(cx + halfW, cy);
  ctx.moveTo(cx, cy - halfH * 0.96);
  ctx.lineTo(cx, cy - pull * 0.7);
  ctx.moveTo(cx, cy + pull * 0.7);
  ctx.lineTo(cx, cy + halfH * 0.96);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center twine bow & knot (gentle pulse before untying)
  const pulse = split === 0 ? 1 + 0.04 * Math.sin(time * 2.4) : 1 + e * 0.15;
  ctx.translate(cx, cy);
  ctx.scale(s * pulse, s * pulse);

  // Left & right bow loops pulling apart
  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.translate(side * e * 22, e * 14);
    ctx.rotate(side * e * 0.45);
    ctx.strokeStyle = '#d8be96';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * 16, -15, side * 26, -4, side * 14, 5);
    ctx.bezierCurveTo(side * 8, 9, side * 2, 4, 0, 0);
    ctx.stroke();

    // Hanging twine tail
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(side * 7, 13, side * 13, 21);
    ctx.stroke();
    ctx.restore();
  });

  // Center knot bead
  if (split < 0.7) {
    ctx.fillStyle = '#bfa074';
    ctx.strokeStyle = '#5c462b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function createAtmosphere(w, h) {
  const dust = Array.from({ length: 60 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 0.5 + Math.random() * 1.2,
    a: 0.15 + Math.random() * 0.45,
    ph: Math.random() * Math.PI * 2,
    vy: -2 - Math.random() * 6,
  }));
  const petals = Array.from({ length: 18 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    s: 4 + Math.random() * 8,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.8,
    vy: 6 + Math.random() * 12,
    ph: Math.random() * Math.PI * 2,
    a: 0.25 + Math.random() * 0.45,
  }));
  return { dust, petals };
}

function drawAtmosphere(ctx, w, h, atm, dt, time) {
  for (const d of atm.dust) {
    d.y += d.vy * dt;
    if (d.y < -5) {
      d.y = h + 5;
      d.x = Math.random() * w;
    }
    const tw = 0.5 + 0.5 * Math.sin(time * 1.8 + d.ph);
    ctx.fillStyle = `rgba(240,228,228,${(d.a * tw).toFixed(3)})`;
    ctx.fillRect(d.x, d.y, d.r, d.r);
  }
  for (const p of atm.petals) {
    p.y += p.vy * dt;
    p.x += Math.sin(time * 0.8 + p.ph) * 8 * dt;
    p.rot += p.vr * dt;
    if (p.y > h + 20) {
      p.y = -20;
      p.x = Math.random() * w;
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.a;
    const g = ctx.createRadialGradient(0, 0, 0.5, 0, 0, p.s);
    g.addColorStop(0, 'rgba(200,24,52,0.95)');
    g.addColorStop(1, 'rgba(90,4,18,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.s, p.s * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function envelopeGeometry(w, h, t) {
  const mobile = w < 640;
  const envW = Math.min(w * (mobile ? 0.66 : 0.5), 320, h * 0.6);
  const envH = envW * 0.66;
  const rise = t === null ? 0 : easeInOut(prog(t, T.rise));
  const left = w / 2 - envW / 2;
  const top = h * 0.45 - envH / 2 + rise * envH * 0.32;
  const lw = envW * 0.86;
  const lh = envH * 0.9;
  const letterTop = top + 6 - rise * lh * 0.8;
  return { envW, envH, left, top, lw, lh, letterLeft: w / 2 - lw / 2, letterTop, rise };
}

function drawLetterText(ctx, g, t) {
  const typeP = prog(t, T.type);
  const total = LETTER_LINES.reduce((n, l) => n + l.text.length, 0);
  let chars = Math.floor(typeP * total);
  const maxLen = Math.max(...LETTER_LINES.map((l) => l.text.length));
  const visibleH = Math.max(20, g.top - g.letterTop);
  const lineSpacing = 1.52;
  const fs = Math.min(
    (g.lw * 0.88) / (maxLen * 0.61),
    (visibleH * 0.84) / ((LETTER_LINES.length - 1) * lineSpacing + 1.2)
  );
  ctx.font = `${fs}px "JetBrains Mono", monospace`;
  ctx.textBaseline = 'middle';
  const gap = fs * lineSpacing;
  const totalH = (LETTER_LINES.length - 1) * gap;
  const startY = g.letterTop + (visibleH - totalH) / 2;
  let cursor = null;
  LETTER_LINES.forEach((line, i) => {
    const shown = line.text.slice(0, Math.max(0, chars));
    chars -= line.text.length;
    const fullW = ctx.measureText(line.text).width;
    const x = g.letterLeft + (g.lw - fullW) / 2;
    const y = startY + i * gap;
    ctx.fillStyle = line.accent ? '#b23a4c' : '#4d463e';
    ctx.fillText(shown, x, y);
    if (shown.length > 0 && (shown.length < line.text.length || i === LETTER_LINES.length - 1 || chars < 0)) {
      cursor = { x: x + ctx.measureText(shown).width + 1.5, y, color: ctx.fillStyle };
    }
    if (shown.length === 0 && cursor === null && i === 0) cursor = { x, y, color: ctx.fillStyle };
  });
  if (cursor && (typeP < 1 || Math.sin(t * 9) > -0.2)) {
    ctx.fillStyle = cursor.color;
    ctx.fillRect(cursor.x, cursor.y - fs * 0.55, fs * 0.08 + 1, fs * 1.1);
  }
}

function drawEnvelopeScene(ctx, w, h, t, time, tex, clipY) {
  const g = envelopeGeometry(w, h, t);
  const { envW, envH, left, top } = g;
  const flapH = envH * 0.56;
  const flapS = t === null ? 1 : 1 - 2 * easeInOut(prog(t, T.flap));

  ctx.save();
  if (clipY !== null) {
    ctx.beginPath();
    ctx.rect(0, 0, w, clipY);
    ctx.clip();
  }

  const drawFlap = () => {
    if (Math.abs(flapS) < 0.01) return;
    ctx.save();
    ctx.translate(0, top);
    ctx.scale(1, flapS);
    ctx.beginPath();
    ctx.moveTo(left, 0);
    ctx.lineTo(left + envW, 0);
    ctx.lineTo(left + envW / 2, flapH);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    ctx.drawImage(tex.env, left, 0, envW, envH);
    if (flapS < 0) {
      ctx.fillStyle = `rgba(0,0,0,${0.35 + 0.4 * g.rise})`;
      ctx.fillRect(left, 0, envW, flapH);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(230,222,214,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  };

  if (flapS < 0) drawFlap();

  if (t !== null && g.rise > 0) {
    ctx.drawImage(tex.paper, g.letterLeft, g.letterTop, g.lw, g.lh);
    drawLetterText(ctx, g, t);
  }

  ctx.drawImage(tex.env, left, top, envW, envH);
  ctx.strokeStyle = 'rgba(210,200,190,0.18)';
  ctx.strokeRect(left + 0.5, top + 0.5, envW - 1, envH - 1);

  if (flapS >= 0) drawFlap();

  // twine/rope knot tie, untying when opened
  const hx = w / 2;
  const hy = top + envH * 0.52;
  const split = t === null ? 0 : prog(t, T.split);
  if (split < 1) {
    drawTwineKnot(ctx, hx, hy, envW, envH, split, time);
  }
  ctx.restore();
  return g;
}

export default function RoseCanvas({ startTime, onOpen, onTick }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ startTime, mouseX: 0, mouseY: 0 });

  useEffect(() => {
    stateRef.current.startTime = startTime;
    stateRef.current.particles = null;
  }, [startTime]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const st = stateRef.current;
    let raf = 0;
    let last = performance.now();
    let dpr = 1;
    let tex = null;
    let texKey = '';
    let targets = null;
    let order = null;
    let colorCache = null;
    let quadCache = null;
    let quadIdx = null;
    let quadOrder = null;
    let quadZ = null;
    let petalPalette = null;
    const LEVELS = 8;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width * dpr));
      canvas.height = Math.max(1, Math.floor(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      st.atm = createAtmosphere(r.width, r.height);
      if (!targets) {
        targets = buildTargets(r.width < 640 ? 0.62 : 1);
        order = new Uint32Array(targets.count).map((_, i) => i);
        colorCache = new Array(targets.count * LEVELS);
        const roseN = targets.roseRows * targets.roseCols;
        quadCache = new Array(roseN * LEVELS);
        const rgbStr = (i, l) =>
          `rgb(${Math.min(255, targets.rgb[i * 3] * l) | 0},${Math.min(255, targets.rgb[i * 3 + 1] * l) | 0},${
            Math.min(255, targets.rgb[i * 3 + 2] * l) | 0
          })`;
        for (let i = 0; i < targets.count; i++) {
          for (let b = 0; b < LEVELS; b++) {
            const l = 0.5 + (b / (LEVELS - 1)) * 0.65;
            colorCache[i * LEVELS + b] = rgbStr(i, l);
            if (i < roseN) quadCache[i * LEVELS + b] = rgbStr(i, l * 0.5);
          }
        }
        const rows = targets.roseRows;
        petalPalette = new Array(rows * PAL_LV);
        for (let r = 0; r < rows; r++) {
          const xr = r / (rows - 1);
          const base = xr < 0.5
            ? [70 + 160 * xr, 4 + 16 * xr, 18 + 32 * xr]
            : [150 + 80 * (xr - 0.5), 12 + 32 * (xr - 0.5), 34 + 36 * (xr - 0.5)];
          for (let lv = 0; lv < PAL_LV; lv++) {
            const L = 0.08 + (lv / (PAL_LV - 1)) * 1.3;
            const hi = Math.max(0, L - 1);
            petalPalette[r * PAL_LV + lv] = `rgb(${Math.min(255, base[0] * L + hi * 120) | 0},${
              Math.min(255, base[1] * L + hi * 50) | 0
            },${Math.min(255, base[2] * L + hi * 60) | 0})`;
          }
        }
        const quads = [];
        for (let c = 0; c < targets.roseCols - 1; c++) {
          for (let r = 0; r < rows - 1; r++) quads.push(c * rows + r);
        }
        quadIdx = new Uint32Array(quads);
        quadOrder = new Uint32Array(quads.length).map((_, k) => k);
        quadZ = new Float32Array(quads.length);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const sx = new Float32Array(1);
    let screen = { x: sx, y: sx, z: sx, s: sx };

    const projectAll = (w, h, time, shift) => {
      const n = targets.count;
      if (screen.x.length !== n) {
        screen = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), s: new Float32Array(n) };
      }
      const mobile = w < 640;
      const baseR = Math.min(w * 0.3, h * 0.24);
      const R = baseR * (1 - shift * (mobile ? 0.16 : 0.08));
      const targetCx = mobile ? w * 0.26 : w * 0.3;
      const cx = w / 2 + (targetCx - w / 2) * shift;
      const baseY = h * (mobile ? 0.44 : 0.42);
      const yaw = Math.sin(time * 0.22) * 0.45 + st.mouseX * 0.35 - 0.2;
      const pitch = 0.32 + st.mouseY * 0.08;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const F = 6;
      const P = targets.pos;
      for (let i = 0; i < n; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y2 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        const s = F / (F + z2);
        screen.x[i] = cx + x1 * R * s;
        screen.y[i] = baseY + y2 * R * s;
        screen.z[i] = z2;
        screen.s[i] = s;
      }
      const proj = (q) => {
        const x1 = q[0] * cy - q[2] * sy;
        const z1 = q[0] * sy + q[2] * cy;
        const y2 = q[1] * cp - z1 * sp;
        const z2 = q[1] * sp + z1 * cp;
        const s = F / (F + z2);
        return [cx + x1 * R * s, baseY + y2 * R * s, z2 * R];
      };
      return { R, cx, baseY, proj };
    };

    const spawnParticles = (w, h, t) => {
      const g = envelopeGeometry(w, h, t);
      const n = targets.count;
      const p = {
        sx: new Float32Array(n),
        sy: new Float32Array(n),
        sr: new Uint8Array(n * 3),
        depart: new Float32Array(n),
        dur: new Float32Array(n),
        swirl: new Float32Array(n),
      };
      const letterArea = g.lw * (g.top - g.letterTop);
      const envArea = g.envW * g.envH;
      const bboxTop = g.letterTop;
      const bboxBot = g.top + g.envH;
      for (let i = 0; i < n; i++) {
        const onLetter = Math.random() < letterArea / (letterArea + envArea);
        let x, y;
        if (onLetter) {
          x = g.letterLeft + Math.random() * g.lw;
          y = g.letterTop + Math.random() * (g.top - g.letterTop);
          p.sr.set([232, 222, 204], i * 3);
        } else {
          x = g.left + Math.random() * g.envW;
          y = g.top + Math.random() * g.envH;
          const v = 120 + Math.random() * 90;
          p.sr.set([v, v - 4, v - 10], i * 3);
        }
        p.sx[i] = x;
        p.sy[i] = y;
        const frac = 1 - (y - bboxTop) / (bboxBot - bboxTop);
        p.depart[i] = T.dissolve + frac * T.sweep + Math.random() * 0.15;
        p.dur[i] = 1.7 + Math.random() * 0.9;
        p.swirl[i] = (Math.random() - 0.5) * 2;
      }
      p.bboxTop = bboxTop;
      p.bboxBot = bboxBot;
      return p;
    };

    const render = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const time = now / 1000;
      const r = canvas.getBoundingClientRect();
      const w = r.width;
      const h = r.height;

      const key = `${Math.round(w)}x${Math.round(h)}`;
      if (key !== texKey) {
        const g = envelopeGeometry(w, h, null);
        tex = {
          env: makeEnvelopeTexture(g.envW, g.envH, dpr),
          paper: makePaperTexture(g.lw, g.lh, dpr),
        };
        texKey = key;
      }

      const t = st.startTime === null ? null : (now - st.startTime) / 1000;
      if (onTick) onTick(t);

      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      drawAtmosphere(ctx, w, h, st.atm, dt, time);

      if (t === null || t < T.dissolve) {
        drawEnvelopeScene(ctx, w, h, t, time, tex, null);
      } else {
        if (!st.particles) st.particles = spawnParticles(w, h, T.dissolve);
        const p = st.particles;
        const sweepP = clamp((t - T.dissolve) / T.sweep, 0, 1);
        if (sweepP < 1) {
          const clipY = p.bboxBot - sweepP * (p.bboxBot - p.bboxTop + 4);
          drawEnvelopeScene(ctx, w, h, T.type[1] + 1, time, tex, clipY);
        }

        const shift = easeInOut(prog(t, T.shift));
        const { R, cx, baseY, proj } = projectAll(w, h, time, shift);
        const formed = clamp((t - T.formed + 1.5) / 2, 0, 1);
        if (formed > 0) {
          const gx = cx;
          const gy = baseY - R * 0.35;
          const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, R * 1.5);
          glow.addColorStop(0, `rgba(170,14,44,${0.16 * formed})`);
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.fillRect(gx - R * 1.5, gy - R * 1.5, R * 3, R * 3);
        }

        order.sort((a, b) => screen.z[b] - screen.z[a]);
        const baseSize = clamp(R / 110, 1.1, 2);
        const n = targets.count;
        const rows = targets.roseRows;
        const roseN = rows * targets.roseCols;
        const solid = clamp((t - T.formed - 0.1) / 0.9, 0, 1);
        const shadeOf = (i) => clamp(Math.round(((0.35 - screen.z[i]) / 1.6) * (LEVELS - 1)), 0, LEVELS - 1);
        for (let k = 0; k < n; k++) {
          const i = order[k];
          if (solid > 0 && i < roseN) continue;
          if (solid >= 1) continue;
          const local = (t - p.depart[i]) / p.dur[i];
          if (local < 0) continue;
          ctx.globalAlpha = 1 - solid;
          const tx = screen.x[i];
          const ty = screen.y[i];
          const sz = baseSize * screen.s[i];
          if (local >= 1) {
            const b = clamp(Math.round(((0.35 - screen.z[i]) / 1.6) * (LEVELS - 1)), 0, LEVELS - 1);
            ctx.fillStyle = colorCache[i * LEVELS + b];
            ctx.fillRect(tx - sz / 2, ty - sz / 2, sz, sz);
          } else {
            const e = easeInOut(local);
            const dx = tx - p.sx[i];
            const dy = ty - p.sy[i];
            const bend = Math.sin(Math.PI * e) * p.swirl[i] * 60;
            const lift = Math.sin(Math.PI * Math.min(1, local * 1.4)) * -25;
            const x = p.sx[i] + dx * e - dy * 0.0035 * bend;
            const y = p.sy[i] + dy * e + bend * 0.4 + lift * (1 - e);
            const cr = p.sr[i * 3] + (targets.rgb[i * 3] - p.sr[i * 3]) * e;
            const cg = p.sr[i * 3 + 1] + (targets.rgb[i * 3 + 1] - p.sr[i * 3 + 1]) * e;
            const cb = p.sr[i * 3 + 2] + (targets.rgb[i * 3 + 2] - p.sr[i * 3 + 2]) * e;
            ctx.fillStyle = `rgb(${cr | 0},${cg | 0},${cb | 0})`;
            const s2 = 1.3 + (sz - 1.3) * e;
            ctx.fillRect(x - s2 / 2, y - s2 / 2, s2, s2);
          }
        }

        ctx.globalAlpha = 1;

        if (solid > 0) {
          ctx.globalAlpha = solid;
          drawStemAndLeaves(ctx, proj, R, targets);

          const qn = quadIdx.length;
          const cols = targets.roseCols;
          for (let q = 0; q < qn; q++) {
            const a = quadIdx[q];
            quadZ[q] = (screen.z[a] + screen.z[a + rows + 1]) * 0.5;
          }
          quadOrder.sort((a, b) => quadZ[b] - quadZ[a]);
          ctx.lineJoin = 'round';
          ctx.lineWidth = 0.7;
          for (let k = 0; k < qn; k++) {
            const q = quadOrder[k];
            const a = quadIdx[q];
            const b = a + rows;
            const row = a % rows;
            const col = (a / rows) | 0;
            const ax = screen.x[a], ay = screen.y[a], az = screen.z[a] * R;
            const e1x = screen.x[b] - ax, e1y = screen.y[b] - ay, e1z = screen.z[b] * R - az;
            const e2x = screen.x[a + 1] - ax, e2y = screen.y[a + 1] - ay, e2z = screen.z[a + 1] * R - az;
            let nx = e1y * e2z - e1z * e2y;
            let ny = e1z * e2x - e1x * e2z;
            let nz = e1x * e2y - e1y * e2x;
            const nl = Math.hypot(nx, ny, nz) || 1;
            nx /= nl; ny /= nl; nz /= nl;
            const diffuse = Math.abs(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
            const sheen = Math.pow(1 - Math.abs(nz), 3) * 0.3;
            const inner = col / cols;
            const ao = 0.5 + 0.5 * Math.pow(1 - inner, 0.7);
            const light = (0.16 + 0.9 * diffuse + sheen) * ao;
            const lv = clamp(Math.round(((light - 0.08) / 1.3) * (PAL_LV - 1)), 0, PAL_LV - 1);
            const color = petalPalette[row * PAL_LV + lv];
            ctx.fillStyle = color;
            ctx.strokeStyle = color;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(screen.x[b], screen.y[b]);
            ctx.lineTo(screen.x[b + 1], screen.y[b + 1]);
            ctx.lineTo(screen.x[a + 1], screen.y[a + 1]);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            if (row === rows - 2) {
              ctx.strokeStyle = petalPalette[(rows - 1) * PAL_LV + Math.min(PAL_LV - 1, lv + 6)];
              ctx.beginPath();
              ctx.moveTo(screen.x[a + 1], screen.y[a + 1]);
              ctx.lineTo(screen.x[b + 1], screen.y[b + 1]);
              ctx.stroke();
            }
          }
          ctx.globalAlpha = 1;
        }
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [onTick]);

  const onMove = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    stateRef.current.mouseX = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
    stateRef.current.mouseY = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
  };

  return (
    <canvas
      ref={canvasRef}
      className="rose-canvas"
      onPointerMove={onMove}
      onClick={() => stateRef.current.startTime === null && onOpen && onOpen()}
    />
  );
}

export const TIMELINE = T;
