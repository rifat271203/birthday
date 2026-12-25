// Samples the bright parts of public/peonies.png into particle targets, so the
// morph animation assembles the exact peony shape instead of the 3D rose.
import { peonyImage } from './GlowingBouquet';

const SAMPLE_W = 270;
const SAMPLE_H = 480;
const MIN_LUMA = 0.16;

let cache = null;

export function peonyReady() {
  return peonyImage() !== null;
}

// Returns { count, u, v, rgb } where u,v are 0..1 positions inside the image.
export function samplePeony(count) {
  if (cache && cache.count === count) return cache;
  const img = peonyImage();
  if (!img) return null;

  const c = document.createElement('canvas');
  c.width = SAMPLE_W;
  c.height = SAMPLE_H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, SAMPLE_W, SAMPLE_H);
  const data = g.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;

  // Candidate pixels weighted by brightness, so bright petals get more particles.
  const pixels = [];
  const cumulative = [];
  let total = 0;
  for (let p = 0; p < SAMPLE_W * SAMPLE_H; p++) {
    const k = p * 4;
    const luma = (0.3 * data[k] + 0.59 * data[k + 1] + 0.11 * data[k + 2]) / 255;
    if (luma < MIN_LUMA) continue;
    total += Math.pow(luma, 1.6);
    pixels.push(p);
    cumulative.push(total);
  }

  const u = new Float32Array(count);
  const v = new Float32Array(count);
  const rgb = new Uint8Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = Math.random() * total;
    let lo = 0;
    let hi = cumulative.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumulative[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const p = pixels[lo];
    const px = p % SAMPLE_W;
    const py = (p - px) / SAMPLE_W;
    u[i] = (px + Math.random()) / SAMPLE_W;
    v[i] = (py + Math.random()) / SAMPLE_H;
    rgb[i * 3] = data[p * 4];
    rgb[i * 3 + 1] = data[p * 4 + 1];
    rgb[i * 3 + 2] = data[p * 4 + 2];
  }
  cache = { count, u, v, rgb };
  return cache;
}
