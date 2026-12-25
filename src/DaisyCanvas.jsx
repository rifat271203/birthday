import React, { useEffect, useRef } from 'react';

const SAMPLE_W = 180;
const SAMPLE_H = 340;
const PARTICLE_COUNT = 2600;

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

export default function DaisyCanvas({ active }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let start = null;
    let pts = null;

    const img = new Image();
    img.src = '/daisy.png';

    const buildParticles = () => {
      const off = document.createElement('canvas');
      off.width = SAMPLE_W;
      off.height = SAMPLE_H;
      const g = off.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, SAMPLE_W, SAMPLE_H);
      const data = g.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;

      const cands = [];
      const cum = [];
      let total = 0;
      for (let p = 0; p < SAMPLE_W * SAMPLE_H; p++) {
        const k = p * 4;
        if (data[k + 3] < 40) continue;
        const luma = (0.3 * data[k] + 0.59 * data[k + 1] + 0.11 * data[k + 2]) / 255;
        if (luma < 0.12) continue;
        total += Math.pow(luma, 1.3);
        cands.push(p);
        cum.push(total);
      }
      if (!cands.length) return null;

      const u = new Float32Array(PARTICLE_COUNT);
      const v = new Float32Array(PARTICLE_COUNT);
      const su = new Float32Array(PARTICLE_COUNT);
      const sv = new Float32Array(PARTICLE_COUNT);
      const rgb = new Uint8Array(PARTICLE_COUNT * 3);
      const delay = new Float32Array(PARTICLE_COUNT);
      const dur = new Float32Array(PARTICLE_COUNT);

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const r = Math.random() * total;
        let lo = 0;
        let hi = cum.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (cum[mid] < r) lo = mid + 1;
          else hi = mid;
        }
        const p = cands[lo];
        const px = p % SAMPLE_W;
        const py = (p - px) / SAMPLE_W;
        u[i] = (px + Math.random()) / SAMPLE_W;
        v[i] = (py + Math.random()) / SAMPLE_H;
        // Start scattered below/around the stem so the bouquet blooms upward
        su[i] = 0.5 + (Math.random() - 0.5) * 0.9;
        sv[i] = 0.95 + Math.random() * 0.25;
        rgb[i * 3] = data[p * 4];
        rgb[i * 3 + 1] = data[p * 4 + 1];
        rgb[i * 3 + 2] = data[p * 4 + 2];
        // Bottom stems assemble first, then bow, then daisy heads
        delay[i] = (1 - v[i]) * 1.35 + Math.random() * 0.25;
        dur[i] = 1.1 + Math.random() * 0.55;
      }
      return { u, v, su, sv, rgb, delay, dur };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width * dpr));
      canvas.height = Math.max(1, Math.floor(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const render = (now) => {
      const r = canvas.getBoundingClientRect();
      const w = r.width;
      const h = r.height;
      ctx.clearRect(0, 0, w, h);

      if (active && img.complete && img.naturalWidth > 0) {
        if (!pts) pts = buildParticles();
        if (start === null) start = now;
        const rawElapsed = (now - start) / 1000;
        const time = now / 1000;
        // Loop: 0..3.2s assemble & crossfade, 3.2..8.2s hold (5s), 8.2..8.9s fade out, then reload
        const CYCLE = 8.9;
        const elapsed = rawElapsed % CYCLE;

        const aspect = img.naturalWidth / img.naturalHeight;
        // Inset so the sway rotation never pushes petals past the canvas edge.
        const fitW = w * 0.92;
        const fitH = h * 0.96;
        let dw = fitW;
        let dh = dw / aspect;
        if (dh > fitH) {
          dh = fitH;
          dw = dh * aspect;
        }
        const ox = (w - dw) / 2;
        const oy = (h - dh) / 2;

        // Crossfade from assembled particles to the crisp bouquet image, then fade out at end of cycle
        const solidIn = Math.max(0, Math.min(1, (elapsed - 2.3) / 0.9));
        const fadeOut = elapsed > 8.2 ? Math.max(0, 1 - (elapsed - 8.2) / 0.7) : 1;
        const solid = solidIn * fadeOut;

        if (pts && solidIn < 1) {
          ctx.globalAlpha = (1 - solidIn) * fadeOut;
          for (let i = 0; i < PARTICLE_COUNT; i++) {
            const local = (elapsed - pts.delay[i]) / pts.dur[i];
            if (local <= 0) continue;
            const e = easeOut(Math.min(1, local));
            const x = ox + (pts.su[i] + (pts.u[i] - pts.su[i]) * e) * dw;
            const y = oy + (pts.sv[i] + (pts.v[i] - pts.sv[i]) * e) * dh;
            ctx.fillStyle = `rgb(${pts.rgb[i * 3]},${pts.rgb[i * 3 + 1]},${pts.rgb[i * 3 + 2]})`;
            const sz = 1.6 + 0.9 * e;
            ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
          }
          ctx.globalAlpha = 1;
        }

        if (solid > 0) {
          const sway = Math.sin(time * 0.7) * 0.022;
          ctx.save();
          ctx.globalAlpha = solid;
          ctx.translate(ox + dw / 2, oy + dh * 0.88);
          ctx.rotate(sway);
          ctx.drawImage(img, -dw / 2, -dh * 0.88, dw, dh);
          ctx.restore();
        }
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return <canvas ref={canvasRef} className="daisy-hero" />;
}
