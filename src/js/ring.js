// The ring as a point cloud: every point has a position, a normal, a kind
// and a moment when it gets drawn. Nothing here touches the screen.

export const TAU = Math.PI * 2;
export const BAND = 0, PRONG = 1, GEM = 2, ORBIT = 3;

const R_BAND = 1.0, R_TUBE = 0.12;
const GIRDLE_R = 0.42, GIRDLE_Y = 1.42;
const TABLE_R = 0.26, TABLE_Y = 1.62;
const CULET_Y = 1.1;

export const DRAW = [0.3, 5.6];   // seconds: the drawing sweep runs over this window
export const DROP = DRAW[1] - 0.6; // the stone is complete: the big flare lights up and the music lifts
const SWAY = 0.55;                 // radians (~31°): it turns left and right, never edge-on
const SWAY_PERIOD = 9.0;           // seconds for one left-right-left

// small seeded random, so the ring looks the same on every visit
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));

function buildPoints() {
  const pts = [];   // [x, y, z, nx, ny, nz, kind]
  const push = (p, n, kind) => pts.push([p[0], p[1], p[2], n[0], n[1], n[2], kind]);

  // band: a slightly flattened torus
  const NU = 420, NV = 40;
  for (let j = 0; j < NV; j++) {
    const v = (TAU * j) / NV;
    for (let i = 0; i < NU; i++) {
      const u = (TAU * i) / NU;
      const cu = Math.cos(u), su = Math.sin(u);
      const r = R_BAND + Math.cos(v) * R_TUBE;
      push([cu * r, su * r, Math.sin(v) * R_TUBE * 1.6],
           norm([Math.cos(v) * cu, Math.cos(v) * su, Math.sin(v) * 1.6]), BAND);
    }
  }

  // prongs: four thin rods from the band up to the girdle
  for (let i = 0; i < 4; i++) {
    const a = (TAU * (i + 0.5)) / 4;
    const base = [0.1 * Math.cos(a), R_BAND + 0.03, 0.1 * Math.sin(a)];
    const tip = [(GIRDLE_R + 0.02) * Math.cos(a), GIRDLE_Y + 0.05, (GIRDLE_R + 0.02) * Math.sin(a)];
    const d = norm(sub(tip, base));
    const s = norm(cross(d, [0, 0, 1]));
    const w = cross(s, d);
    for (let k = 0; k < 10; k++) {
      const phi = (TAU * k) / 9;
      const n = add(mul(s, Math.cos(phi)), mul(w, Math.sin(phi)));
      for (let m = 0; m < 60; m++) {
        push(add(add(base, mul(sub(tip, base), m / 59)), mul(n, 0.024)), n, PRONG);
      }
    }
  }

  // diamond: a 16-sided round brilliant, each facet a flat patch of points
  const facet = (tri, toward) => {
    let n = cross(sub(tri[1], tri[0]), sub(tri[2], tri[0]));
    if (dot(n, toward) < 0) n = mul(n, -1);
    n = norm(n);
    const N = 14;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const s = i / (N - 1), t = j / (N - 1);
      if (s + t > 1) continue;
      push(add(tri[0], add(mul(sub(tri[1], tri[0]), s), mul(sub(tri[2], tri[0]), t))), n, GEM);
    }
  };
  const top = [0, TABLE_Y, 0], culet = [0, CULET_Y, 0];
  const M = 16;
  for (let i = 0; i < M; i++) {
    const a0 = (TAU * i) / M, a1 = (TAU * (i + 1)) / M;
    const g0 = [GIRDLE_R * Math.cos(a0), GIRDLE_Y, GIRDLE_R * Math.sin(a0)];
    const g1 = [GIRDLE_R * Math.cos(a1), GIRDLE_Y, GIRDLE_R * Math.sin(a1)];
    const t0 = [TABLE_R * Math.cos(a0), TABLE_Y, TABLE_R * Math.sin(a0)];
    const t1 = [TABLE_R * Math.cos(a1), TABLE_Y, TABLE_R * Math.sin(a1)];
    const out = sub(mul(add(g0, g1), 0.5), [0, GIRDLE_Y, 0]);
    facet([g0, g1, t0], add(out, [0, 0.9, 0]));     // crown
    facet([g1, t1, t0], add(out, [0, 1.15, 0]));
    facet([g0, g1, culet], sub(out, [0, 0.8, 0]));  // pavilion
    facet([top, t0, t1], [0, 1, 0]);                // table
  }

  // two tilted orbits around the ring
  for (const tilt of [-0.6, 0.6]) {
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    for (let i = 0; i < 700; i++) {
      const a = (TAU * i) / 700;
      const cx = 1.95 * Math.cos(a), cy = 0.55 * Math.sin(a), cz = 0.9 * Math.sin(a);
      push([cx * ct - cy * st, cx * st + cy * ct + 0.25, cz], [0, 0, 1], ORBIT);
    }
  }
  return pts;
}

function drawOrder(x, y, kind, seed) {
  if (kind === BAND) {          // the band draws itself from the bottom up, both sides
    let a = Math.atan2(y, x) + Math.PI / 2;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    return Math.abs(a) / Math.PI;
  }
  if (kind === PRONG) return 1.0 + ((y - R_BAND) / (TABLE_Y - R_BAND)) * 0.25;
  if (kind === GEM) return 1.25 + ((y - CULET_Y) / (TABLE_Y - CULET_Y)) * 0.45;
  return 1.7 + seed * 0.4;      // orbits last
}

export function createRing() {
  const pts = buildPoints();
  const n = pts.length;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  const kind = new Uint8Array(n), order = new Float32Array(n), seed = new Float32Array(n * 3);
  const rnd = mulberry32(1);
  let maxOrder = 0;
  pts.forEach((q, i) => {
    P.set(q.slice(0, 3), i * 3);
    N.set(q.slice(3, 6), i * 3);
    kind[i] = q[6];
    seed[i * 3] = rnd(); seed[i * 3 + 1] = rnd(); seed[i * 3 + 2] = rnd();
    order[i] = drawOrder(q[0], q[1], q[6], seed[i * 3]);
    maxOrder = Math.max(maxOrder, order[i]);
  });

  // per-frame output, reused
  const out = {
    n, kind, seed,
    x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n),
    b: new Float32Array(n), glint: new Uint8Array(n), angle: 0,
  };

  const spin = (t) => {
    const s = Math.max(t - DRAW[1] - 0.4, 0);          // starts once it is drawn
    // a gentle sway instead of a full turn, so the ring always shows its round face
    return SWAY * (1 - Math.exp(-s / 1.5)) * Math.sin((TAU * s) / SWAY_PERIOD);
  };

  const key = norm([0, 0.8, 0.6]);
  const half = norm(add(key, [0, 0, 1]));

  out.update = (t) => {
    const head = ((t - DRAW[0]) / (DRAW[1] - DRAW[0])) * maxOrder;
    const a = spin(t), ca = Math.cos(a), sa = Math.sin(a);
    const ao = -a * 0.4 + t * 0.15, cao = Math.cos(ao), sao = Math.sin(ao);   // orbits drift on their own
    const rim = norm([Math.cos(t * 0.9), 0.5, Math.sin(t * 0.9)]);
    out.angle = a;

    for (let i = 0; i < n; i++) {
      let k = Math.min(Math.max((head - order[i]) / 0.18, 0), 1);
      if (k <= 0) { out.b[i] = 0; out.glint[i] = 0; continue; }
      k = k * k * (3 - 2 * k);
      const fly = (1 - k) * (1 - k);
      const i3 = i * 3;
      const px = P[i3] + (seed[i3] - 0.5) * 1.4 * fly;
      const py = P[i3 + 1] + (seed[i3 + 1] - 0.5) * 1.4 * fly;
      const pz = P[i3 + 2] + (seed[i3 + 2] - 0.5) * 1.0 * fly;
      const kd = kind[i];

      if (kd === ORBIT) {
        out.x[i] = cao * px + sao * pz; out.y[i] = py; out.z[i] = -sao * px + cao * pz;
        out.b[i] = 0.22 * k * k; out.glint[i] = 0;
        continue;
      }
      out.x[i] = ca * px + sa * pz; out.y[i] = py; out.z[i] = -sa * px + ca * pz;
      const nx = ca * N[i3] + sa * N[i3 + 2], ny = N[i3 + 1], nz = -sa * N[i3] + ca * N[i3 + 2];

      const diffuse = Math.max(nx * key[0] + ny * key[1] + nz * key[2], 0);
      const edge = Math.max(nx * rim[0] + ny * rim[1] + nz * rim[2], 0) ** 2;
      const spec = Math.max(nx * half[0] + ny * half[1] + nz * half[2], 0) ** (kd === GEM ? 90 : 30);
      const twinkle = kd === GEM && Math.sin(t * 6 + seed[i3 + 1] * 60) > 0.985 ? 1 : 0;
      out.b[i] = (0.3 + 0.5 * diffuse + 0.45 * edge + 1.2 * spec + 1.5 * twinkle) * k * k;
      out.glint[i] = (spec > 0.55 || twinkle) && k > 0.99 ? 1 : 0;
    }
    return out;
  };
  return out;
}
