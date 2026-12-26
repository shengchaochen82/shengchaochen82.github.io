// Living shapes for the champions: lofted bodies, folded cloth, strands of hair, faces, hands, and boots.
// Every helper returns geometry, or parts [geometry, color, matrix, material] for build() in models.js.
import * as T from './three.module.min.js';
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
export const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, bell = (x, w) => Math.exp(-x * x / (w * w)), ball = (r, n = 14) => new T.SphereGeometry(r, n, Math.max(8, n * .7 | 0));

// A smooth line through rows of numbers
function flow(rows, steps) {
  const out = []; for (let i = 0; i < rows.length - 1; i++) { const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(rows.length - 1, i + 2)]; for (let s = 0; s < steps; s++) { const t = s / steps; out.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } }
  out.push(rows.at(-1)); return out;
}
// Rings of points [x, y, z, tone] become a closed surface, turned the right way out
function surface(rings, caps = true) {
  const n = rings[0].length, pos = [], tone = [], idx = [], put = q => { pos.push(q[0], q[1], q[2]); tone.push(q[3] ?? 1); return pos.length / 3 - 1; }; for (const r of rings) for (const q of r) put(q);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  if (caps) for (const [r, at, side] of [[rings[0], 0, 0], [rings.at(-1), (rings.length - 1) * n, 1]]) { const c = put([0, 1, 2, 3].map(k => r.reduce((s, q) => s + (q[k] ?? 1), 0) / n)); for (let j = 0; j < n; j++) { const a = at + j, b = at + (j + 1) % n; side ? idx.push(a, c, b) : idx.push(a, b, c); } }
  let volume = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; volume += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) + pos[a + 1] * (pos[b + 2] * pos[c] - pos[b] * pos[c + 2]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]); }
  if (volume < 0) idx.reverse(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const around = (n, f) => Array.from({ length: n }, (_, j) => f(j / n * TAU));
const square = (v, k) => Math.sign(v) * Math.abs(v) ** k;
// Cross sections [y, radius x, radius z, center x, center z] from one end to the other; k < 1 is boxier
export const loft = (rows, { n = 20, steps = 4, k = 1, tone = () => 1, bump = () => 1 } = {}) => surface(flow(rows.map(([y, a, b = a, x = 0, z = 0]) => [y, a, b, x, z]), steps).map(([y, a, b, x, z]) => around(n, q => { const f = bump(y, q); return [x + Math.max(.001, a) * f * square(Math.cos(q), k), y, z + Math.max(.001, b) * f * square(Math.sin(q), k), tone(y, q)]; })));
// Rows of corn
export const cob = (y, q) => (Math.abs(Math.sin(y * 40)) * Math.abs(Math.cos(q * 7))) ** .55;
// The same, lying along x: [x, half height, half width, center y]
export const along = (rows, o) => loft(rows.map(([x, h, w = h, y = 0, z = 0]) => [x, h, w, -y, z]), o).applyMatrix4(M(0, 0, 0, 0, 0, -Math.PI / 2));
// A strand through points; size: [half width, half thickness] along the way; out: the side the flat face looks to
export function strand(points, size, { n = 8, steps = 4, out = [0, 0, 1], from = null, tone = [1, 1] } = {}) {
  const curve = new T.CatmullRomCurve3(points.map(q => new T.Vector3(...q)), false, 'centripetal'), m = (points.length - 1) * steps, w = flow(size.map(q => Array.isArray(q) ? q : [q, q]), 6), side = new T.Vector3(), face = new T.Vector3();
  return surface(Array.from({ length: m + 1 }, (_, i) => { const t = i / m, p = curve.getPoint(t), d = curve.getTangent(t), e = t * (w.length - 1), a = w[e | 0], b = w[Math.min(w.length - 1, (e | 0) + 1)], f = e % 1, r = Math.max(.001, mix(a[0], b[0], f)), h = Math.max(.001, mix(a[1], b[1], f)); face.set(...out); if (from) face.set(p.x - from[0], p.y - from[1], p.z - from[2]); side.crossVectors(d, face).normalize(); face.crossVectors(side, d).normalize(); return around(n, q => { const c = Math.cos(q) * r, s = Math.sin(q) * h; return [p.x + side.x * c + face.x * s, p.y + side.y * c + face.y * s, p.z + side.z * c + face.z * s, mix(tone[0], tone[1], t)]; }); }));
}
// ---- Cloth. A profile [radius, y] from top to bottom goes around the body, wider at the shoulders, falling in folds below `from`
const folded = (o, r, y, low, a) => { const { folds = 0, deep = .07, from = 0, wide = .2, chest = 1.22 } = o, t = folds ? ease(from, low, y) : 0, w = Math.cos(folds * a + .7 * Math.sin(a * 2)); const q = r * (1 + deep * t * w); return [q * Math.cos(a), y, q * Math.sin(a) * (1 + wide * bell(y - chest, .2)), 1 - .34 * t * (.5 - .5 * w)]; };
export function wrap(profile, o = {}) {
  const n = o.n || (o.folds ? 64 : 32), rows = flow(profile, 4), low = rows.at(-1)[1], ring = (d, k) => ([r, y]) => around(n, a => { const q = folded(o, Math.max(.01, r - d), y, low, a); q[3] *= k; return q; }), outer = rows.map(ring(0, 1)), inner = rows.map(ring(.018, .5)).reverse(); return surface([...outer, ...inner, outer[0]], false);
}
// The border of such a garment
export const hem = (r, y, o = {}, t = .014) => { const pts = around(64, a => folded({ from: y + 1, ...o }, r, y, y, a)), tube = pts.map((p, i) => { const a = i / 64 * TAU; return around(8, q => [p[0] + Math.cos(a) * Math.cos(q) * t, p[1] + Math.sin(q) * t * 1.3, p[2] + Math.sin(a) * Math.cos(q) * t]); }); return surface([...tube, tube[0]], false); };
// A cloak or coat, open to the front by `open` radians on each side
export function cloak(profile, o = {}) {
  const n = 44, open = o.open ?? .9, rows = flow(profile, 5), low = rows.at(-1)[1], line = (d, k, [r, y]) => Array.from({ length: n }, (_, j) => { const q = folded(o, Math.max(.01, r - d), y, low, open + j / (n - 1) * (TAU - 2 * open)); q[3] *= k; return q; });
  return surface(rows.map(w => [...line(0, 1, w), ...line(.02, .5, w).reverse()]), false);
}
// ---- Faces look to +x
const EYE = 0x2a1a18, front = (y, z) => .02 + .27 * Math.sqrt(Math.max(0, 1 - (y / .275) ** 2 - (z / .256) ** 2));
export function skull(blush, half) {
  const g = new T.SphereGeometry(1, half ? 24 : 40, 30, 0, half ? Math.PI : TAU), p = g.attributes.position, tone = []; for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = Math.max(0, x), low = ease(0, -1, y), cheek = bell(y + .3, .3) * bell(Math.abs(z) - .52, .28) * f, r = .27 + .012 * cheek - .014 * bell(y - .12, .2) * bell(Math.abs(z) - .38, .22) * f; p.setXYZ(i, .02 + x * r * (1 - .06 * low) + .016 * low * f, y * r * 1.03, z * r * .95 * (1 - .17 * low));
    const c = blush * bell(y + .27, .16) * bell(Math.abs(z) - .53, .17) * ease(.2, .6, x), k = 1 - .16 * low; tone.push(k, k * (1 - .26 * c), k * (1 - .24 * c));
  }
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}
// One eye at x, y, z: white, iris, a lighter crescent, pupil, two lights, lashes, brow. s: side, mood: slope of the brow
export function eye(x, y, z, s, { r = .058, iris = 0x5a3a22, lash = EYE, brow = 0, mood = 0, turn = .36, white = true, flick = 1 } = {}) {
  const at = M(x, y, z, 0, -s * turn, 0, r / .058), q = (...a) => at.clone().multiply(M(...a)), tint = new T.Color(iris).lerp(new T.Color(0xffffff), .42).getHex(), k = white ? 1 : 1.35;
  return [...(white ? [[ball(.058, 18), 0xfffaf2, q(0, 0, 0, 0, 0, 0, .42, 1.16, 1), 'bone']] : []), [ball(.043 * k, 16), iris, q(.009, -.002, -s * .004, 0, 0, 0, .42, 1.18, 1), 'eye'], [ball(.03 * k, 12), tint, q(.0135 * k, -.017 * k, -s * .004, 0, 0, 0, .4, .8, 1), 'eye'], [ball(.024 * k, 12), 0x0c0808, q(.0165 * k, .001, -s * .004, 0, 0, 0, .42, 1.25, 1), 'eye'], [ball(.0115 * k, 8), 0xffffff, q(.024 * k, .021 * k, .012), 'glow'], [ball(.006 * k, 6), 0xffffff, q(.024 * k, -.02 * k, -.012), 'glow'],
    [strand([[.012, .022, -s * .06], [.028, .058, -s * .026], [.028, .063, s * .018], [.012, .034, s * .06], [.002, .03 + flick * .012, s * (.062 + flick * .018)]], [.004, .0085, .0105, .009, .002], { n: 6, steps: 3 }), lash, at, 'hair'],
    ...(brow ? [[strand([[.02, .094 - mood * .022, -s * .05], [.026, .112, 0], [.004, .1 + mood * .012, s * .066]], [[.006, .008], [.011, .009], [.003, .003]], { n: 6, steps: 4 }), brow, at, 'hair']] : [])];
}
export const pair = f => [-1, 1].flatMap(f);
// A flat band lying on the body, and a belt with its buckle
export const ribbon = (pts, w, c, kind = 'cloth', t = .01) => { const q = pts[pts.length >> 1]; return [strand(pts, pts.map(() => [w, t]), { n: 10, out: [q[0], 0, q[2]] }), c, null, kind]; };
export const belt = (r, y, c, metal) => [[wrap([[r + .002, y + .042], [r + .012, y + .03], [r + .012, y - .03], [r + .002, y - .042]]), c, null, 'leather'], [wrap([[.036, .05], [.05, .05], [.05, -.05], [.036, -.05]], { n: 16, wide: 0 }), metal, M(r + .018, y, 0, 0, 0, Math.PI / 2, .1, 1, 1), 'brass']];
export const smile = (x, y, w = .05, up = .014, c = 0x8a3a34, bend = .012) => [strand([[x - bend, y + up, -w], [x, y, -w * .4], [x, y, w * .4], [x - bend, y + up, w]], [.003, .0065, .0065, .003], { n: 6, steps: 4, out: [1, 0, 0] }), c, null, 'skin'];
// A person's head: skin color, iris, brow color, mood, cheeks
export const human = (skin, { iris, brow, mood = 0, blush = 1, lip = 0x8a3a34, grin = .014 } = {}) => [[skull(blush), skin, null, 'skin'], [strand([[.262, .035, 0], [.279, -.005, 0], [.293, -.042, 0], [.268, -.062, 0]], [.006, .012, .021, .01], { n: 10 }), skin, null, 'skin'], ...pair(s => [...eye(.2505, .03, s * .102, s, { iris, brow, mood }), [ball(.05, 14), skin, M(-.01, -.015, s * .262, 0, 0, 0, .72, 1.1, .42), 'skin'], [ball(.03, 10), 0xc07a68, M(.004, -.015, s * .272, 0, 0, 0, .6, 1, .4), 'skin']]), smile(front(-.118, 0) - .001, -.12, .046, grin, lip)];
// ---- Hair in two tones: a cap with a hairline, strands down to `length`, a fringe to the height `drop`; `knot` gathers it instead
const onHead = (a, e, r) => [-.012 + r * Math.cos(e) * Math.cos(a), .02 + r * Math.sin(e), r * Math.cos(e) * Math.sin(a)], CORE = [-.012, .02, 0];
export function hair(a, b, { count = 20, gap = 1, length = -.2, flip = 0, fringe = 6, spread = .85, drop = .46, part = .3, knot = null, thick = .5, wave = 0 } = {}) {
  const cap = new T.SphereGeometry(1, 34, 24), p = cap.attributes.position, tone = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), face = ease(.1, .38, x) * ease(.72, .5, y), under = ease(-.35, -.75, y), r = mix(mix(.296, .2, face), .235, under); p.setXYZ(i, -.012 + x * r, .02 + y * r, z * r); tone.push(.62 + .2 * Math.max(0, y)); }
  cap.setAttribute('tone', new T.Float32BufferAttribute(tone, 1)); cap.deleteAttribute('uv'); cap.computeVertexNormals(); const out = [[cap, a, null, 'hair']], jig = i => Math.sin(i * 12.9898) * .5, w = (TAU - 2 * gap) * .3 / count * .82, lock = (pts, wide, i, t = [.7, 1.12]) => out.push([strand(pts, [[wide * .5, wide * thick * .5], [wide, wide * thick], [wide * .95, wide * thick], [wide * .6, wide * thick * .7], [.002, .002]], { n: 7, steps: 4, from: CORE, tone: t }), i % 2 ? b : a, null, 'hair']);
  if (knot) for (let i = 0; i < count; i++) { const q = i / count * TAU, y = Math.abs(((q + Math.PI) % TAU) - Math.PI) < 1 ? .62 : -.12 - .35 * ease(1.2, 2.6, Math.abs(((q + Math.PI) % TAU) - Math.PI)), s = onHead(q, y, .285), m = onHead(q, mix(y, 1.3, .5), .318); lock([s, m, [mix(m[0], knot[0], .6), mix(m[1], knot[1], .62) + .015, mix(m[2], knot[2], .6)], knot], .3 * TAU / count * .62, i, [1.1, .72]); }
  else for (let i = 0; i < count; i++) { const q = gap + (i + .5) / count * (TAU - 2 * gap), j = jig(i), end = length + j * .05, r = .305 + (i % 2) * .012, mid = onHead(q, .12, r + .008), low = .3 + flip + (i % 2) * .012; lock([onHead(q, 1.25, .29), onHead(q, .75, r + .004), mid, [-.012 + Math.cos(q + wave * j) * low * (length < -.3 ? .94 : 1), mix(mid[1], end, .6), Math.sin(q + wave * j) * low], [-.012 + Math.cos(q) * (low - .05 + flip), end, Math.sin(q) * (low - .05 + flip)]], w * 1.25, i); }
  for (let i = 0; i < fringe; i++) { const f = fringe > 1 ? i / (fringe - 1) * 2 - 1 : 0, q = f * spread, to = q + part * (1 - Math.abs(f) * .5), e = drop + Math.abs(jig(i)) * .1 - Math.abs(f) * .34; lock([onHead(q * .5 - part * .5, 1.3, .29), onHead(q * .85 - part * .25, .98, .322), onHead(mix(q, to, .5), (e + .98) * .5, .33), onHead(to, e, .312)], spread * .3 / fringe * 1.7, i, [.8, 1.15]); }
  return out;
}
// Three strands laid over one another
export const braid = (pts, w, a, b, turns = 5) => { const c = new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), n = turns * 4; return [0, 1, 2].map(k => [strand(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = c.getPoint(t), q = t * turns * TAU / 1.5 + k * TAU / 3, r = w * (1 - t * .45); return [p.x + Math.sin(q * 2) * r * .35, p.y, p.z + Math.sin(q) * r * .8]; }), [w * .62, w * .7, w * .6, w * .42], { n: 7, steps: 2, tone: [.85, 1.1] }), k === 1 ? b : a, null, 'hair']); };
// ---- Hands and feet
let fist = null;
export function hand(c, kind = 'skin', { y = -.3, s = 1, up = false, k = 1 } = {}) {   // up: holding something upright
  fist ||= [loft([[.07, .03], [.03, .042, .034], [-.03, .056, .037], [-.08, .054, .032], [-.105, .03, .02]], { n: 14, steps: 3 }), ...[-.041, -.0135, .014, .04].map((x, i) => strand([[x, -.08, .01], [x * 1.05, -.128 + (i % 3 ? 0 : .008), .008], [x * 1.05, -.14, -.028], [x, -.108, -.05]], [.0175, .0175, .0165, .012], { n: 8, steps: 3, out: [1, 0, 0] })), strand([[.04, -.005, -.004], [.078, -.045, -.018], [.07, -.088, -.046]], [.021, .0195, .013], { n: 8, steps: 4 })];
  const at = M(.012, y, 0, 0, 0, up ? Math.PI / 2 : 0, k, k, k * s); return fist.map(g => [g, c, at, kind]);
}
let last = null;
export function boot(c, trim, { kind = 'leather', high = .16, bare = false } = {}) {   // in the frame of the shin: the knee is 0, the floor -.495
  if (!last) { const flat = (g, y) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < y) p.setY(i, y); g.computeVertexNormals(); return g; }; last = { foot: flat(along([[-.1, .035, .045, -.42], [-.075, .075, .074, -.415], [0, .092, .083, -.41], [.09, .08, .09, -.425], [.17, .058, .088, -.442], [.225, .035, .062, -.455], [.243, .012, .03, -.462]], { n: 22 }), -.472), sole: along([[-.115, .016, .04, -.48], [-.09, .017, .078, -.48], [.02, .017, .082, -.48], [.13, .017, .096, -.48], [.22, .016, .072, -.48], [.255, .012, .03, -.48]], { n: 16, k: .6 }), heel: loft([[-.462, .05, .072, -.052], [-.498, .048, .07, -.052]], { n: 14, steps: 1, k: .7 }), strap: strand([[.03, -.43, -.092], [.075, -.36, -.055], [.09, -.345, 0], [.075, -.36, .055], [.03, -.43, .092]], [[.018, .008], [.018, .008], [.018, .008]], { n: 8, out: [1, .8, 0] }) }; }
  if (bare) return [[last.foot, c, M(-.03, .005, 0, 0, 0, 0, 1.25, 1.05, 1.18), kind], ...[-.05, 0, .05].map(z => [ball(.042, 12), c, M(.255, -.445, z), kind])];
  const y = -high; return [[loft([[y, .101, .097, -.006], [y - .05, .096, .092, -.01], [mix(y, -.4, .55), .083, .079, -.006], [-.38, .082, .076, 0], [-.44, .08, .07, 0]], { n: 20 }), c, null, kind], [loft([[y + .012, .098, .095, -.006], [y + .006, .112, .108, -.006], [y - .034, .112, .108, -.008], [y - .046, .097, .093, -.008]], { n: 20, steps: 3 }), trim, null, kind], [last.foot, c, null, kind], [last.sole, 0x1c1613, null, 'leather'], [last.heel, 0x1c1613, null, 'leather'], [last.strap, trim, null, kind], [ball(.017, 8), 0xe3bf57, M(.094, -.34, 0, 0, 0, 0, .6, 1, 1.2), 'brass']];
}
// ---- Light that does not reach into corners: every vertex looks around in a coarse grid of the whole figure
const RAYS = []; for (let i = 0; i < 18; i++) { const y = 1 - (i + .5) / 18 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; RAYS.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
export function occlude(root) {
  const CELL = .055, S = 72, grid = new Uint8Array(S * S * S), key = (x, y, z) => { const a = (x / CELL + S / 2) | 0, b = (y / CELL + 4) | 0, c = (z / CELL + S / 2) | 0; return a < 0 || b < 0 || c < 0 || a >= S || b >= S || c >= S ? -1 : (a * S + b) * S + c; }, list = [], v = new T.Vector3(), n = new T.Vector3(); root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh || o.userData.kind === 'glow') return; const P = o.geometry.attributes.position, N = o.geometry.attributes.normal, w = new Float32Array(P.count * 6), m = o.isSkinnedMesh ? root.matrixWorld : o.matrixWorld; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).transformDirection(m); w.set([v.x, v.y, v.z, n.x, n.y, n.z], i * 6); } for (let i = 0; i < P.count; i += 3) { let cx = 0, cy = 0, cz = 0; for (let j = i; j < i + 3; j++) { const q = j * 6, k = key(w[q], w[q + 1], w[q + 2]); if (k >= 0) grid[k] = 1; cx += w[q] / 3; cy += w[q + 1] / 3; cz += w[q + 2] / 3; } const k = key(cx, cy, cz); if (k >= 0) grid[k] = 1; } list.push([o, w]); });
  const seen = new Float32Array(4096 * 7);   // triangles share their corners: remember what was just worked out
  for (const [o, w] of list) { const C = o.geometry.attributes.color, c = C.array; for (let i = 0; i < C.count; i++) { const q = i * 6, h = ((((w[q] * 2048) | 0) * 73856093 ^ ((w[q + 1] * 2048) | 0) * 19349663 ^ ((w[q + 2] * 2048) | 0) * 83492791) & 4095) * 7; let f = seen[h + 6], all = 0, hit = 0; if (!f || seen[h] !== w[q] || seen[h + 1] !== w[q + 1] || seen[h + 2] !== w[q + 2] || seen[h + 3] !== w[q + 3] || seen[h + 4] !== w[q + 4] || seen[h + 5] !== w[q + 5]) { for (const [x, y, z] of RAYS) { const d = x * w[q + 3] + y * w[q + 4] + z * w[q + 5]; if (d < .3) continue; all += d; for (const t of [.12, .19, .28]) { const k = key(w[q] + x * t, w[q + 1] + y * t, w[q + 2] + z * t); if (k >= 0 && grid[k]) { hit += d * (1.25 - t * 2.2); break; } } } f = seen[h + 6] = 1 - .62 * hit / all; for (let k = 0; k < 6; k++) seen[h + k] = w[q + k]; } c[i * 3] *= f; c[i * 3 + 1] *= f * .985; c[i * 3 + 2] *= f * .97; } C.needsUpdate = true; }
}
