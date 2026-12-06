// 2D canvas painting for the holographic sticker. Every texture maps the
// sticker's world square [-1, 1] onto the canvas, so the shaders can sample
// them all with the same uv.

export const TEX = 1024;
/** Corner radius of the die-cut outline, in world units (sticker is 2 wide). */
export const CUT_RADIUS = 0.3;
/** Width of the white vinyl border inside the die-cut. */
const BORDER = 0.085;

const ACCENT = '#7a62e8';

const toPx = (w: number) => ((w + 1) / 2) * TEX;
const lenPx = (w: number) => (w / 2) * TEX;

function canvas(size = TEX) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')!] as const;
}

/** Rounded square centred on the sticker, inset from the die-cut edge by `inset` world units. */
function shapePath(ctx: CanvasRenderingContext2D, inset: number, scale = TEX, span = 1) {
  const half = 1 - inset;
  const r = Math.max(CUT_RADIUS - inset, 0.02);
  const px = (w: number) => ((w + span) / (2 * span)) * scale;
  const l = (w: number) => (w / (2 * span)) * scale;
  ctx.beginPath();
  ctx.roundRect(px(-half), px(-half), l(half * 2), l(half * 2), l(r));
}

/** Four-point sparkle star. */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const w = r * 0.22;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + w, y - w, x + r, y);
  ctx.quadraticCurveTo(x + w, y + w, x, y + r);
  ctx.quadraticCurveTo(x - w, y + w, x - r, y);
  ctx.quadraticCurveTo(x - w, y - w, x, y - r);
  ctx.fill();
}

// Sparkle stars in canvas px: [x, y, radius].
const STARS: [number, number, number][] = [
  [200, 215, 54],
  [262, 300, 22],
  [830, 790, 60],
  [760, 862, 24],
  [852, 210, 30],
  [180, 820, 26],
  [520, 150, 16],
  [600, 880, 14],
];

/** Halftone dots on a 45° grid, big near two opposite corners, fading to nothing in the middle. */
function halftone(ctx: CanvasRenderingContext2D, fill: string) {
  const step = 26;
  const maxR = step * 0.56;
  const cos = Math.SQRT1_2;
  ctx.fillStyle = fill;
  for (let i = -60; i < 60; i++) {
    for (let j = -60; j < 60; j++) {
      const gx = i * step;
      const gy = j * step;
      const x = TEX / 2 + (gx - gy) * cos;
      const y = TEX / 2 + (gx + gy) * cos;
      if (x < -step || y < -step || x > TEX + step || y > TEX + step) continue;
      const dTR = Math.hypot(x - TEX, y) / TEX;
      const dBL = Math.hypot(x, y - TEX) / TEX;
      const f = Math.max(0, 1 - Math.min(dTR, dBL) / 0.78);
      const r = maxR * Math.pow(f, 1.15);
      if (r < 1.2) continue;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement, shadow: boolean) {
  const w = 840;
  const h = (w * 420) / 640;
  const x = (TEX - w) / 2 + 6;
  const y = (TEX - h) / 2 - 4;
  if (shadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowOffsetX = 9;
    ctx.shadowOffsetY = 11;
    ctx.drawImage(logo, x, y, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(logo, x, y, w, h);
  }
}

/** The printed face: white die-cut border, purple halftone field, sparkles and the logo. Alpha is the die-cut mask. */
export function paintArt(logo: HTMLImageElement) {
  const [c, ctx] = canvas();
  shapePath(ctx, 0.004);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.save();
  shapePath(ctx, BORDER);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 0, TEX, TEX);
  g.addColorStop(0, '#3b2c8f');
  g.addColorStop(0.5, '#141024');
  g.addColorStop(1, '#2a1f66');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TEX, TEX);
  halftone(ctx, ACCENT);
  // Darken behind the wordmark so the purple KELAB keeps its contrast.
  const v = ctx.createRadialGradient(TEX / 2, TEX / 2, 60, TEX / 2, TEX / 2, 470);
  v.addColorStop(0, 'rgba(8,6,20,0.85)');
  v.addColorStop(1, 'rgba(8,6,20,0)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, TEX, TEX);
  ctx.fillStyle = '#ffffff';
  for (const [x, y, r] of STARS) star(ctx, x, y, r);
  drawLogo(ctx, logo, true);
  ctx.restore();
  return c;
}

/** Foil mask (red channel): where the rainbow holographic layer shows. */
export function paintFoil(logo: HTMLImageElement) {
  const [c, ctx] = canvas();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, TEX, TEX);
  shapePath(ctx, 0.004);
  ctx.fillStyle = 'rgb(70,0,0)';
  ctx.fill();
  ctx.save();
  shapePath(ctx, BORDER);
  ctx.clip();
  ctx.fillStyle = 'rgb(10,0,0)';
  ctx.fillRect(0, 0, TEX, TEX);
  halftone(ctx, 'rgb(170,0,0)');
  ctx.fillStyle = 'rgb(255,0,0)';
  for (const [x, y, r] of STARS) star(ctx, x, y, r);
  // Logo silhouette as foil too, tinted into the red channel.
  const [t, tctx] = canvas();
  drawLogo(tctx, logo, false);
  tctx.globalCompositeOperation = 'source-in';
  tctx.fillStyle = 'rgb(120,0,0)';
  tctx.fillRect(0, 0, TEX, TEX);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(t, 0, 0);
  ctx.restore();
  return c;
}

/** Evenly spaced points along a rounded square of half-size `half` and corner radius `r`. */
function alongRoundSquare(half: number, r: number, spacing: number) {
  const straight = 2 * (half - r);
  const arc = (Math.PI / 2) * r;
  const side = straight + arc;
  const total = side * 4;
  const n = Math.round(total / spacing);
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * total;
    const k = Math.floor(t / side);
    const u = t - k * side;
    let x: number, y: number;
    if (u < straight) {
      x = -half + r + u;
      y = -half;
    } else {
      const a = -Math.PI / 2 + (u - straight) / r;
      x = half - r + Math.cos(a) * r;
      y = -half + r + Math.sin(a) * r;
    }
    // Rotate the bottom-edge parametrisation round to each side.
    for (let q = 0; q < k; q++) [x, y] = [-y, x];
    pts.push([x, y]);
  }
  return pts;
}

/**
 * Rhinestones. Each texel inside a stone stores its position within the stone
 * (rg, 0.5 = centre), a per-stone random seed (b) and coverage (a), so the
 * shader can facet and sparkle every stone on its own.
 */
export function paintGems() {
  const stones: [number, number, number][] = [];
  const ring = BORDER + 0.06;
  for (const [x, y] of alongRoundSquare(1 - ring, CUT_RADIUS - ring + 0.02, 0.118)) stones.push([x, y, 0.031]);
  // A few bigger stones scattered by the sparkles.
  stones.push([-0.47, -0.2, 0.05], [0.68, 0.43, 0.055], [-0.62, 0.72, 0.042], [0.36, -0.68, 0.045], [0.12, 0.72, 0.035]);

  const img = new ImageData(TEX, TEX);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 128;
    d[i + 1] = 128;
  }
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const [wx, wy, wr] of stones) {
    const cx = toPx(wx);
    const cy = toPx(-wy); // canvas y runs down, world y up
    const r = lenPx(wr);
    const s = Math.floor(rand() * 255);
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) {
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        const lx = (x + 0.5 - cx) / r;
        const ly = (y + 0.5 - cy) / r;
        const dist = Math.hypot(lx, ly);
        if (dist > 1 || x < 0 || y < 0 || x >= TEX || y >= TEX) continue;
        const o = (y * TEX + x) * 4;
        d[o] = Math.round((lx * 0.5 + 0.5) * 255);
        d[o + 1] = Math.round((-ly * 0.5 + 0.5) * 255);
        d[o + 2] = s;
        d[o + 3] = 255;
      }
    }
  }
  const [c, ctx] = canvas();
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Soft die-cut silhouette over a wider [-SPAN, SPAN] square, for shadows. */
export const BLUR_SPAN = 1.6;
export function paintBlurMask() {
  const size = 128;
  const [c, ctx] = canvas(size);
  ctx.filter = 'blur(3px)';
  shapePath(ctx, 0.01, size, BLUR_SPAN);
  ctx.fillStyle = '#fff';
  ctx.fill();
  return c;
}

export interface TwinPrint {
  name: string;
  percent: number;
  label: string;
  avatar?: HTMLImageElement | null;
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, family: string, size: number, maxW: number) {
  let s = size;
  ctx.font = `${s}px ${family}`;
  while (ctx.measureText(text).width > maxW && s > 20) {
    s -= 4;
    ctx.font = `${s}px ${family}`;
  }
}

/** The backing sheet under the sticker, with your twin printed on it. */
export function paintPrint(twin: TwinPrint) {
  const [c, ctx] = canvas();
  ctx.fillStyle = '#fbfaf8';
  ctx.fillRect(0, 0, TEX, TEX);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Kiss-cut guide line where the sticker sat.
  ctx.save();
  ctx.setLineDash([14, 12]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(122,98,232,0.35)';
  shapePath(ctx, 0.035);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = ACCENT;
  ctx.font = 'bold 34px "Helvetica Neue", "Segoe UI", Roboto, sans-serif';
  ctx.letterSpacing = '8px';
  ctx.fillText('YOUR MOVIE TWIN', TEX / 2 + 4, 236);
  ctx.letterSpacing = '0px';

  // Avatar: photo if it loaded, otherwise initials.
  const ax = TEX / 2;
  const ay = 372;
  const ar = 98;
  ctx.save();
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.fillStyle = '#141414';
  ctx.fill();
  ctx.clip();
  if (twin.avatar) {
    const im = twin.avatar;
    const s = Math.min(im.naturalWidth, im.naturalHeight);
    ctx.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, ax - ar, ay - ar, ar * 2, ar * 2);
  } else {
    const initials = twin.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('');
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 80px "Helvetica Neue", "Segoe UI", Roboto, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials || '?', ax, ay + 4);
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
  ctx.lineWidth = 8;
  ctx.strokeStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#111';
  fitFont(ctx, twin.name.toUpperCase(), 'Anton, Impact, sans-serif', 92, 700);
  ctx.fillText(twin.name.toUpperCase(), TEX / 2, 590);

  ctx.fillStyle = ACCENT;
  ctx.font = '170px Anton, Impact, sans-serif';
  ctx.fillText(`${twin.percent}%`, TEX / 2, 780);

  ctx.font = 'bold 34px "Helvetica Neue", "Segoe UI", Roboto, sans-serif';
  const lw = ctx.measureText(twin.label).width + 64;
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.roundRect(TEX / 2 - lw / 2, 810, lw, 62, 31);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(twin.label, TEX / 2, 853);
  return c;
}
