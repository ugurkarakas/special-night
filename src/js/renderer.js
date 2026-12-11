// Draws the ring as letters: points are projected onto a grid of letter cells,
// the nearest point in each cell picks a letter by brightness, then flares,
// a floor reflection and a soft glow go on top.

import { GEM, ORBIT, DRAW, DROP } from './ring.js';

const RAMP = ' .,:;-=+icoaeXQ#%@';
const STARS = '.·+*';
const CHARSET = RAMP + STARS;
const DOT = CHARSET.indexOf('·');
const LEVELS = 24;
const INK = [229, 242, 255];            // cool silver
const FONT = 'ui-monospace, "SFMono-Regular", "DejaVu Sans Mono", Menlo, Consolas, monospace';
const CAM_D = 7, WORLD_Y = 0.24;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const glow = document.createElement('canvas');
  const gctx = glow.getContext('2d');
  const half = document.createElement('canvas');
  const hctx = half.getContext('2d');
  const tiny = document.createElement('canvas');
  const tctx = tiny.getContext('2d');
  const refl = document.createElement('canvas');
  const rctx = refl.getContext('2d');
  const atlas = document.createElement('canvas');
  const actx = atlas.getContext('2d');

  let W, H, S, cw, ch, cols, rows, scale, cy;
  let zbuf, bright, kinds, stars;

  function buildAtlas() {
    atlas.width = cw * CHARSET.length;
    atlas.height = ch * LEVELS;
    actx.clearRect(0, 0, atlas.width, atlas.height);
    actx.font = `${Math.round(10 * S)}px ${FONT}`;
    actx.textAlign = 'center';
    actx.textBaseline = 'middle';
    for (let l = 0; l < LEVELS; l++) {
      const a = (l + 1) / LEVELS;
      actx.fillStyle = `rgba(${INK[0]},${INK[1]},${INK[2]},${a})`;
      for (let c = 0; c < CHARSET.length; c++) {
        actx.fillText(CHARSET[c], c * cw + cw / 2, l * ch + ch / 2);
      }
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.width = Math.round(canvas.clientWidth * dpr);
    H = canvas.height = Math.round(canvas.clientHeight * dpr);
    S = Math.min(W / 520, H / 950);                     // scale of the whole scene
    cw = Math.max(4, Math.round(6 * S));
    ch = Math.max(6, Math.round(10 * S));
    cols = Math.ceil(W / cw);
    rows = Math.ceil(H / ch);
    scale = 150 * S;
    cy = H * 0.47;
    zbuf = new Float32Array(cols * rows);
    bright = new Float32Array(cols * rows);
    kinds = new Int8Array(cols * rows);
    glow.width = Math.ceil(W / 4); glow.height = Math.ceil(H / 4);
    half.width = Math.ceil(W / 2); half.height = Math.ceil(H / 2);
    tiny.width = Math.ceil(W / 8); tiny.height = Math.ceil(H / 8);
    refl.width = W; refl.height = Math.round(110 * S);

    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const count = Math.round((cols * rows) / 18);
    stars = Array.from({ length: count }, () => ({
      r: Math.floor(rnd() * rows), c: Math.floor(rnd() * cols),
      ch: RAMP.length + Math.floor(rnd() * STARS.length), ph: rnd() * 6.28,
    }));
    buildAtlas();
  }

  const project = (x, y, z) => {
    const f = CAM_D / (CAM_D - z);
    return [W / 2 + x * scale * f, cy - (y - WORLD_Y) * scale * f];
  };

  function flare(x, y, k) {
    ctx.lineWidth = Math.max(1, S);
    for (const [len, a] of [[34, 0.27], [18, 0.6], [8, 1]]) {
      const L = len * k * S, d = L / 2;
      ctx.strokeStyle = `rgba(${INK[0]},${INK[1]},${INK[2]},${a})`;
      ctx.beginPath();
      ctx.moveTo(x - L, y); ctx.lineTo(x + L, y);
      ctx.moveTo(x, y - L); ctx.lineTo(x, y + L);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${INK[0]},${INK[1]},${INK[2]},${a / 2})`;
      ctx.beginPath();
      ctx.moveTo(x - d, y - d); ctx.lineTo(x + d, y + d);
      ctx.moveTo(x - d, y + d); ctx.lineTo(x + d, y - d);
      ctx.stroke();
    }
  }

  function draw(ring, t) {
    // keep the drawing buffer exactly the shape of the canvas on screen (iOS changes the
    // viewport when its toolbars slide), otherwise the ring would be stretched or squashed
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (Math.round(canvas.clientWidth * dpr) !== W || Math.round(canvas.clientHeight * dpr) !== H) resize();

    zbuf.fill(-Infinity);
    kinds.fill(-1);
    const flares = [];
    let glints = 0, topY = Infinity, top = null;

    // splat: nearest point wins each cell
    for (let i = 0; i < ring.n; i++) {
      const b = ring.b[i];
      if (b < 0.01) continue;
      const [sx, sy] = project(ring.x[i], ring.y[i], ring.z[i]);
      const c = Math.floor(sx / cw), r = Math.floor(sy / ch);
      if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
      const idx = r * cols + c;
      if (ring.z[i] > zbuf[idx]) {
        zbuf[idx] = ring.z[i]; bright[idx] = b; kinds[idx] = ring.kind[i];
      }
      if (ring.kind[i] === GEM) {
        if (sy < topY) { topY = sy; top = [sx, sy]; }
        if (ring.glint[i]) {
          glints++;
          if (ring.seed[i * 3 + 2] < 0.035 && flares.length < 5) flares.push([sx, sy, 0.5]);
        }
      } else if (ring.glint[i]) glints++;
    }
    if (top && t > DROP) flares.unshift([top[0], top[1] - 4 * S, 0.8 + 0.4 * Math.sin(t * 2.3)]);

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    const blit = (idx, charIdx, level) => {
      const l = Math.min(LEVELS - 1, Math.max(0, Math.round(level * LEVELS) - 1));
      const c = idx % cols, r = (idx / cols) | 0;
      ctx.drawImage(atlas, charIdx * cw, l * ch, cw, ch, c * cw, r * ch, cw, ch);
    };

    let letters = 0;
    for (let idx = 0; idx < kinds.length; idx++) {
      const k = kinds[idx];
      if (k < 0) continue;
      if (k === ORBIT) { blit(idx, DOT, 0.3); continue; }
      const b = bright[idx];
      const ci = Math.min(RAMP.length - 1, Math.max(1, Math.floor((b / 1.5) * (RAMP.length - 1)) + 1));
      blit(idx, ci, Math.min(1, 0.3 + 0.7 * b));
      letters++;
    }

    // background stars, drifting slowly, only where the ring isn't
    const shift = Math.floor(t * 0.6);
    for (const s of stars) {
      const idx = s.r * cols + ((s.c + shift) % cols);
      if (kinds[idx] >= 0) continue;
      blit(idx, s.ch, 0.1 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.7 + s.ph)));
    }

    ctx.globalCompositeOperation = 'lighter';
    for (const [x, y, k] of flares) flare(x, y, k);

    // reflection on the floor
    const floor = Math.round(cy + 1.4 * scale);
    const rh = refl.height;
    rctx.globalCompositeOperation = 'source-over';
    rctx.clearRect(0, 0, W, rh);
    rctx.save();
    rctx.translate(0, rh);
    rctx.scale(1, -1);
    rctx.drawImage(canvas, 0, floor - rh, W, rh, 0, 0, W, rh);
    rctx.restore();
    rctx.globalCompositeOperation = 'destination-in';
    const g = rctx.createLinearGradient(0, 0, 0, rh);
    g.addColorStop(0, 'rgba(0,0,0,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    rctx.fillStyle = g;
    rctx.fillRect(0, 0, W, rh);
    ctx.drawImage(refl, 0, floor + 8 * S);

    // glow: shrink the frame in halves (1/2 -> 1/4 -> 1/8, each step averages its pixels),
    // then stretch the small copies back up. Same soft result in every browser, no ctx.filter.
    for (const [c, x, src] of [[half, hctx, canvas], [glow, gctx, half], [tiny, tctx, glow]]) {
      x.globalCompositeOperation = 'copy';
      x.imageSmoothingEnabled = true;
      x.imageSmoothingQuality = 'high';
      x.drawImage(src, 0, 0, c.width, c.height);
    }
    const pulse = t >= DROP ? Math.exp(-(t - DROP) * 2.2) : 0;   // a bloom when the music lifts
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 0.45;
    ctx.drawImage(glow, 0, 0, W, H);
    ctx.globalAlpha = Math.min(1, 0.75 + pulse);
    ctx.drawImage(tiny, 0, 0, W, H);
    ctx.globalAlpha = pulse * 0.9;
    ctx.drawImage(tiny, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    return { glints, letters };
  }

  resize();
  return {
    draw, resize,
    // where the line under the ring goes, in CSS px: just below the floor reflection
    get underRingY() { return (cy + 1.4 * scale + 128 * S) * (canvas.clientHeight / H); },
  };
}
