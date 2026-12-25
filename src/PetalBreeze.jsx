import React, { useEffect, useRef } from 'react';

function spawnPetal(w, h, prewarm = false) {
  const mobile = w < 640;
  const roseX = w * (mobile ? 0.26 : 0.3);
  const roseY = h * (mobile ? 0.36 : 0.34);
  const spread = Math.min(w, h) * 0.14;
  const startX = roseX + (Math.random() - 0.35) * spread;
  const startY = roseY + (Math.random() - 0.5) * spread * 1.1;

  const p = {
    x: startX,
    y: startY,
    vx: (mobile ? 28 : 44) + Math.random() * (mobile ? 26 : 38),
    vy: (Math.random() - 0.42) * 14,
    size: (mobile ? 5.5 : 7.5) + Math.random() * (mobile ? 5.5 : 7),
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 1.3,
    flipPhase: Math.random() * Math.PI * 2,
    flipSpeed: 1.4 + Math.random() * 1.8,
    wavePhase: Math.random() * Math.PI * 2,
    waveAmp: 8 + Math.random() * 14,
    maxAlpha: 0.48 + Math.random() * 0.36,
    age: 0,
    life: 4.5 + Math.random() * 3.5,
  };

  if (prewarm) {
    const dt = Math.random() * p.life * 0.85;
    p.age = dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt + Math.sin(dt * 1.4 + p.wavePhase) * p.waveAmp * 0.5;
    p.rot += p.vrot * dt;
  }
  return p;
}

function drawPetal(ctx, p, time) {
  const progress = p.age / p.life;
  const fadeIn = Math.min(1, progress / 0.16);
  const fadeOut = Math.min(1, (1 - progress) / 0.25);
  const alpha = p.maxAlpha * fadeIn * fadeOut;
  if (alpha <= 0.01) return;

  const flip = 0.38 + 0.62 * Math.abs(Math.sin(time * p.flipSpeed + p.flipPhase));
  const s = p.size;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.scale(1, flip);
  ctx.globalAlpha = alpha;

  // Curved rose petal silhouette
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, 0);
  ctx.bezierCurveTo(-s * 0.55, -s * 0.78, s * 0.55, -s * 0.82, s * 0.9, -s * 0.08);
  ctx.bezierCurveTo(s * 0.58, s * 0.76, -s * 0.48, s * 0.68, -s * 0.85, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(-s, -s * 0.5, s, s * 0.5);
  grad.addColorStop(0, 'rgba(218, 92, 132, 0.85)');
  grad.addColorStop(0.55, 'rgba(248, 152, 178, 0.92)');
  grad.addColorStop(1, 'rgba(255, 218, 198, 0.95)');
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle luminous rim highlight
  ctx.strokeStyle = 'rgba(255, 232, 240, 0.45)';
  ctx.lineWidth = 0.65;
  ctx.stroke();

  ctx.restore();
}

export default function PetalBreeze({ active }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let last = performance.now();
    let w = 0;
    let h = 0;
    let petals = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (petals.length === 0) {
        const count = w < 640 ? 16 : 24;
        petals = Array.from({ length: count }, () => spawnPetal(w, h, true));
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const time = now / 1000;

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.age += dt;
        // Gentle breeze acceleration + organic vertical wave
        p.x += p.vx * dt;
        p.y += (p.vy + Math.sin(time * 1.4 + p.wavePhase) * p.waveAmp) * dt;
        p.rot += p.vrot * dt;

        if (p.age >= p.life || p.x > w + 30 || p.y < -30 || p.y > h + 30) {
          petals[i] = spawnPetal(w, h, false);
        } else {
          drawPetal(ctx, p, time);
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return <canvas ref={canvasRef} className={`breeze-canvas ${active ? 'visible' : ''}`} />;
}
