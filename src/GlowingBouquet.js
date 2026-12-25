// Draws the bouquet rendered from luminous_peonies.py (numpy + pygame ASCII renderer).
// Source: public/peonies.png (1080x1920). Its edges are already feathered to black
// in the PNG, so it blends onto the dark background with 'screen'.

const PEONY_SRC = '/peonies.png';
const ASPECT = 1080 / 1920;
// Visual centre of the bouquet inside the source image (fraction of width/height).
const FOCUS_X = 0.5;
const FOCUS_Y = 0.56;

const img = new Image();
img.src = PEONY_SRC;

export function peonyImage() {
  return img.complete && img.naturalWidth > 0 ? img : null;
}

// Where the bouquet image is drawn for a given centre and size (R).
export function bouquetRect(cx, cy, R) {
  const H = R * 4.6;
  const W = H * ASPECT;
  return { x: cx - FOCUS_X * W, y: cy - FOCUS_Y * H, W, H };
}

export function drawGlowingBouquet(ctx, cx, cy, R, time, alpha) {
  const src = peonyImage();
  if (!src || alpha <= 0) return;

  const { x, y, W, H } = bouquetRect(0, 0, R);
  const sway = Math.sin(time * 0.45) * 0.008;
  const breathe = 1 + 0.008 * Math.sin(time * 0.9);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.translate(cx, cy);
  ctx.rotate(sway);
  ctx.scale(breathe, breathe);
  ctx.drawImage(src, x, y, W, H);
  ctx.restore();
}
