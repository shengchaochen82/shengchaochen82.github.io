// Spells made of light: particles that live on the graphics card, seals on the ground, shock waves, beams, trails, and domes.
import { THEMES } from './cast.js';
import * as T from './three.module.min.js';
const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
// Every champion has two colors and a few symbols of their own
export const THEME = {
  ada: [0x4d9bff, 0xb79bff, '✦✧'], overfit: [0xff8a2a, 0xffd27a, '◆■'], nova: [0xb070ff, 0xff8ad8, '♦♠'], norma: [0x36d6a0, 0xffe28a, '○●'], entropy: [0x8a3cff, 0xff3f86, '☾✖'], webb: [0xffb52e, 0x86e4ff, '✳✴'], kernel: [0xffb01f, 0xff5f1c, '●✹'], tess: [0xff7a1c, 0xffe2a8, '▲◣'],
  rocky: [0xff7a2a, 0xffd878, '◆▲'], forest: [0x7ed63a, 0xe4ff9a, '❀☘'], hopper: [0xa8e070, 0xff7f6e, '✂❀'], penny: [0xffc52e, 0xfff6d8, '➤✚'], dot: [0x5a4fff, 0xff62cc, '●○'], prior: [0xffb347, 0xfff0b8, '☀✦'], cache: [0xff6a58, 0x7ff5e0, '♥●'],
  lemma: [0x6aa8ff, 0xeef6ff, '✚✦'], bruno: [0xff7f22, 0xffe070, '★✹'], gan: [0x2fe0d0, 0xff62d4, '◇◆'], loop: [0xffa616, 0xffe98a, '○◎'], luma: [0xff7ad8, 0x7fe8ff, '❀○']
};
Object.assign(THEME, THEMES);
const TEAMS = [[0x4f9bff, 0xcfe6ff, '✦◆'], [0xff5a45, 0xffd0a8, '✦◆'], [0xffb84a, 0xffe6b0, '✦◆']];
export const themeOf = u => THEME[u?.champion] || TEAMS[u?.team ?? 2];
const CHARS = [...new Set(Object.values(THEME).map(t => t[2]).join('') + '★☆◇▲')].slice(0, 64), glyphOf = ch => Math.max(0, CHARS.indexOf(ch));
function glyphs() { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = 'bold 48px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; CHARS.forEach((ch, i) => g.fillText(ch, i % 8 * 64 + 32, (i / 8 | 0) * 64 + 34)); const t = new T.CanvasTexture(c); t.premultiplyAlpha = false; return t; }
export const CLOCK = { value: 0 }; const GLYPH = { value: null };
const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }`;
const VERT = `varying vec2 u; varying vec3 n, e; void main() { u = uv; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`;
const HEAD = `varying vec2 u; varying vec3 n, e; uniform vec3 c, d; uniform float k, time, seed; uniform vec4 o; uniform sampler2D glyph; ${NOISE}
mat2 rot(float a) { float s = sin(a), q = cos(a); return mat2(q, -s, s, q); }
float line(float x, float w) { return smoothstep(w, 0., abs(x)); }
float sign3(vec2 p) { return max(dot(p, vec2(0., -1.)), max(dot(p, vec2(.866, .5)), dot(p, vec2(-.866, .5)))); }
float letter(float i, vec2 q) { if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 0.; return texture2D(glyph, (vec2(mod(i, 8.), 7. - floor(i / 8.)) + q) / 8.).a; }
void main() { vec3 col = vec3(0.); float a = 0., f = 1. - k; vec2 p = u * 2. - 1.; float r = length(p), ang = atan(p.y, p.x);`;
// The colors are premultiplied: a says how much of the ground is covered, the rest is added as light
const MODES = {
  shock: `if (r > 1.) discard; float q = 1. - pow(f, 3.), R = mix(.1, .93, q), w = mix(.15, .03, q), edge = exp(-pow((r - R) / w, 2.) * 2.5); float s = fbm(normalize(p + .0001) * 3.5 + vec2(r * 4. - time * 3., seed)), tail = smoothstep(R - .5, R, r) * step(r, R) * s; float hotter = edge * edge * edge; col = (c * edge * 1.5 + mix(d, vec3(1.), .3) * hotter * 1.3 + c * tail * .9) * f; a = min(1., edge * 1.1 + tail * .75) * sqrt(f);`,
  sigil: `float up = 1. - pow(1. - min(1., k * 3.5), 3.), s = min(1., k * 8.) * (1. - smoothstep(.6, 1., k)); p /= mix(.35, 1., up); r = length(p); ang = atan(p.y, p.x); if (r > 1.) discard;
    float m = line(r - .95, .034) + line(r - .87, .02) * .8 + line(r - .62, .026) + line(r - .24, .022); m += step(.87, r) * step(r, .95) * step(.55, fract(ang / 6.2832 * 32. + time * .8)) * .6;
    if (r < .63) { m += line(sign3(rot(time * .7) * p) - .31, .026) + line(sign3(rot(time * .7 + 3.1416) * p) - .31, .026); }
    float aa = (ang / 6.2832 + .5 - time * .035) * 10., cell = floor(aa), g = letter(mod(cell, 2.) < .5 ? o.x : o.y, vec2(.5 - (fract(aa) - .5) * 2.2, (r - .655) / .2)); m = min(m, 1.4); col = (c * m * 1.35 + mix(d, vec3(1.), .25) * g * 1.8 + c * (.1 + .25 * exp(-r * r * 9.))) * s; a = min(1., m * .9 + g + .5 * smoothstep(1., .9, r)) * s;`,
  scorch: `float s = fbm(p * 3.4 + seed), mask = smoothstep(1., .3, r + (s - .5) * .9), crack = smoothstep(.055, 0., abs(fbm(p * 2.7 + seed * 1.7) - .48)); col = mix(c, d, crack) * crack * mask * 2.6 * f * f * f; a = mask * .5 * (1. - k * k);`,
  zone: `if (r > 1.) discard; float edge = line(r - .965, .035), in1 = step(r, .965), sw = fbm(rot(time * .35 + r * 1.8) * p * 3.2 + seed), full = step(1., k), prog = smoothstep(0., .03, k - r / .965), front = line(r / .965 - k, .05) * (1. - full), tick = step(.87, r) * step(r, .925) * step(.5, fract(ang / 6.2832 * 32. + time * .6)), pulse = o.x * (.5 + .5 * sin(time * 7. - r * 9.)); 
    col = c * edge * 1.5 + mix(c, d, .65) * in1 * (.05 + sw * .3 + prog * .13 + pulse * .13) + d * front * 1.1 + c * tick * .6; a = min(1., edge + in1 * (.24 + sw * .26 + prog * .12) + front * .5 + tick * .4);`,
  vortex: `if (r > 1.) discard; float s = smoothstep(.1, 1., sin(ang * 4. + log(r + .04) * 8. + time * 13.)) * smoothstep(1., .75, r), g = fbm(rot(time * 3. - log(r + .05) * 2.) * p * 4.); float v = sin(min(1., k * 1.15) * 3.1416) * (1. - o.x); col = (mix(d, c, min(1., r * 1.6)) * s * (.55 + g) * 1.45 + d * exp(-r * r * 22.) * 1.6) * v; a = min(1., s * .85 + .5 * smoothstep(1., .3, r)) * v;`,
  slash: `float A = o.x, t = (ang + A) / (2. * A); if (o.y < 0.) t = 1. - t; if (r > 1. || t < 0. || t > 1.) discard; float q = 1. - pow(1. - k, 2.2), h = q * 1.55, body = smoothstep(h - .85, h, t) * step(t, h), rad = smoothstep(o.z, .93, r) * smoothstep(1., .96, r), st = .35 + 1.1 * noise(vec2(r * 30. + seed, t * 2.5 - time * 3.)), edge = smoothstep(.83, .95, r) * smoothstep(1., .965, r), z = 1. - k * k; col = (c * rad * st * 1.5 + mix(d, vec3(1.), .4) * edge * 2.3) * body * z; a = min(1., rad * .85 + edge) * body * z;`,
  cone: `float A = o.x, t = abs(ang) / A; if (r > 1. || t > 1.) discard; float R = 1. - pow(1. - min(1., k * 1.8), 3.), st = noise(vec2(ang * 13. + seed, r * 3. - time * 9.)), soft = smoothstep(1., .8, t), front = exp(-pow((r - R * .95) / .07, 2.)); float body = step(r, R) * smoothstep(0., .5, r); col = (c * body * st * 1.5 + mix(d, vec3(1.), .2) * front * 1.6) * soft * f; a = min(1., body * (.25 + st * .7) + front) * soft * sqrt(f);`,
  beam: `float y = p.y / max(.05, 1. - k * k), len = o.x, core = exp(-y * y * 26.), body = exp(-y * y * 3.6) * smoothstep(1., .75, abs(p.y)), s = fbm(vec2(u.x * len * .9 - time * 16., y * 2.2 + seed)), ends = smoothstep(0., .015, u.x) * smoothstep(1., .94, u.x); float zig = (noise(vec2(u.x * len * 1.3 - time * 11., seed)) - .5) * 1.7, zag = (noise(vec2(u.x * len * 1.7 + time * 9., seed + 9.)) - .5) * 1.7, bolt = line(y - zig, .1) + line(y - zag, .08); col = (c * body * (.35 + s * 1.7) + mix(d, vec3(1.), .55) * core * 2.5 + d * bolt * 1.6) * ends * f; a = min(1., body * 1.1 + core) * ends * sqrt(f);`,
  aim: `float len = o.x, edge = line(abs(p.y) - .95, .06), in1 = step(abs(p.y), .95), chev = step(.55, fract(u.x * len * .55 - abs(p.y) * .45 - time * 2.4)), run = step(u.x, k); col = c * edge * 1.3 + mix(c, d, .5) * in1 * (.1 + chev * .2 + run * .22); a = min(1., edge + in1 * (.26 + chev * .2)); float s = smoothstep(1., .96, u.x); col *= s; a *= s;`,
  trail: `float x = u.x, y = p.y / max(.02, x * .8 + .2), core = exp(-y * y * 9.), body = exp(-y * y * 2.2) * smoothstep(1., .6, abs(p.y)), s = noise(vec2(x * 7. - time * 13., y * 2. + seed)); float z = x * x * f; col = (c * body * (.5 + s * 1.1) * 1.2 + mix(d, vec3(1.), .4) * core * 1.6) * z; a = min(1., body * .9 + core * .3) * z;`,
  dome: `float fr = pow(1. - abs(dot(normalize(n), normalize(e))), 2.2); vec2 h = u * vec2(26., 11.); h.x += step(1., mod(h.y, 2.)) * .5; vec2 g = abs(fract(h) - .5); float hex = smoothstep(.4, .49, max(g.x, g.y)), band = exp(-pow((u.y - fract(time * .45)) * 9., 2.)); float s = o.x > 0. ? 1. : sin(min(1., k) * 3.1416); col = (c * fr * 1.5 + d * hex * (.14 + band * .8) + c * .05) * s; a = min(1., fr * .8 + hex * .22 + .05) * s;`,
  pillar: `float y = clamp(u.y, 0., 1.), s = fbm(vec2(u.x * 9. + seed, y * 2.6 - time * 6.)), z = pow(1. - y, 1.4) * f; s = smoothstep(.25, .8, s); col = (mix(d, c, min(1., y * 3.)) * (.12 + s * 1.15) + d * exp(-y * 11.) * .7) * z; a = (.2 + s * .55) * z;`,
  spark: `float g = exp(-r * r * 5.), x = exp(-abs(p.x) * 5. - abs(p.y) * 26.) + exp(-abs(p.y) * 5. - abs(p.x) * 26.); float z = smoothstep(1., .5, r) * f; col = (c * g * .95 + mix(d, vec3(1.), .4) * (exp(-r * r * 38.) * 2.1 + x * 1.8 * o.x)) * z; a = g * .75 * z;`,
  crest: `float A = o.x, t = 1. - abs(ang) / A; if (r > 1. || t < 0.) discard; float s = fbm(vec2(r * 9. - time * 5., ang * 3. + seed)), rad = smoothstep(.45, .9, r) * smoothstep(1., .97, r), edge = smoothstep(.86, .955, r) * smoothstep(1., .97, r), z = smoothstep(0., .25, t) * f; col = (c * rad * (.35 + s * 1.5) + mix(d, vec3(1.), .4) * edge * 1.9) * z; a = (rad * (.35 + s * .5) + edge * .3) * z;`,
  // a standing curtain of wind or light (on a tube): streaks that rise, a bright foot, a band that climbs. o.x: how strong it is (less for the many that stand in a row)
  veil: `float y = clamp(u.y, 0., 1.), s = smoothstep(.3, .78, fbm(vec2(u.x * 13. + seed, y * 3. - time * 4.2))), gust = noise(vec2(u.x * 34. - time * 3.1, y * 1.6 + seed)), top = pow(1. - y, 1.15) * smoothstep(0., .04, y), foot = exp(-y * 13.), band = exp(-pow((y - fract(time * .55 + seed)) * 6., 2.)); col = (mix(d, c, min(1., y * 2.4)) * (.16 + s * .95 + gust * .3) + d * (foot * 1.25 + band * .45)) * top * f; a = (.14 + s * .42 + foot * .5) * top * f; col *= o.x; a *= o.x;`,
  // the light of a flare on the ground: it is there at once, flickers, and goes out in the last fifth of its time
  glare: `if (r > 1.) discard; float rim = line(r - .965, .03), in1 = smoothstep(1., .5, r), fl = .84 + .16 * sin(time * 11. + seed), rays = .5 + .5 * sin(ang * 14. + time * 1.3), on = smoothstep(0., .06, k) * (1. - smoothstep(.8, 1., k)); col = (d * rim * 1.25 + mix(c, d, .55) * in1 * (.17 + rays * .06) + d * exp(-r * r * 34.) * .8) * fl * on; a = (rim * .5 + in1 * .09) * on;`
};
const hot = (c, k = 1) => new T.Color(c).multiplyScalar(k), deep = c => new T.Color(c).offsetHSL(0, .18, -.09);
export function light(mode, c, d, o = [0, 0, 0, 0]) {
  return new T.ShaderMaterial({ defines: { ['M_' + mode]: 1 }, uniforms: { c: { value: deep(c) }, d: { value: hot(d) }, k: { value: 0 }, time: CLOCK, seed: { value: rnd(0, 40) }, o: { value: new T.Vector4(...o) }, glyph: GLYPH }, vertexShader: VERT, fragmentShader: `${HEAD} ${MODES[mode]} gl_FragColor = vec4(col, clamp(a, 0., 1.)); }`, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true });
}
const PLANE = new T.PlaneGeometry(2, 2), FLOOR = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), STRIP = new T.PlaneGeometry(1, 2).translate(.5, 0, 0).rotateX(-Math.PI / 2), WALL = new T.PlaneGeometry(1, 2).translate(.5, 0, 0), BOWL = new T.SphereGeometry(1, 36, 18, 0, TAU, 0, Math.PI / 2), BALL = new T.SphereGeometry(1, 26, 18), TUBE = new T.CylinderGeometry(1, 1, 1, 26, 1, true).translate(0, .5, 0);

// ---- Particles. Written once when they are born, moved by the graphics card afterwards.
const KIND = { glow: 0, spark: 1, smoke: 2, shard: 3, drop: 4, leaf: 5 };   // 10 and up are symbols
class Motes {
  constructor(max) {
    this.max = max; this.next = 0; const g = this.g = new T.InstancedBufferGeometry(); g.index = PLANE.index; g.setAttribute('position', PLANE.attributes.position); g.instanceCount = max;
    this.at = ['a0', 'a1', 'a2', 'a3', 'a4'].map((n, i) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * (i < 2 ? 3 : 4)), i < 2 ? 3 : 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }); this.at[3].array.fill(-99);
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { time: CLOCK, glyph: GLYPH }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
      vertexShader: `attribute vec3 a0, a1; attribute vec4 a2, a3, a4; uniform float time; varying vec2 p; varying vec4 c; varying vec3 q; void main() { float t = time - a3.x, k = t / a3.y; p = position.xy; c = a2; q = vec3(k, a3.w, a4.z); if (k < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
        float drag = a4.y, m = drag > 0. ? (1. - exp(-drag * t)) / drag : t; vec3 w = a0 + a1 * m; w.y = max(.06, w.y - .5 * a4.x * t * t); vec4 v = viewMatrix * vec4(w, 1.); float s = a3.z * (1. + a4.w * k); vec2 o;
        if (a3.w == 1. || a3.w == 4.) { vec3 now = a1 * exp(-drag * t); now.y -= a4.x * t; vec2 d = (viewMatrix * vec4(now, 0.)).xy; float l = length(d); d = l > .01 ? d / l : vec2(1., 0.); o = d * p.x * s * (1. + min(l * (a3.w == 1. ? .28 : .1), 5.)) + vec2(-d.y, d.x) * p.y * s * (a3.w == 1. ? .3 : .8); } else { float a = a3.w < 10. ? a4.z * (1. + t) : sin(t * 2. + a4.z) * .4, S = sin(a), C = cos(a); o = mat2(C, S, -S, C) * p * s; if (a3.w == 5. || a3.w == 3.) o.x *= cos(t * 9. + a4.z); }
        v.xy += o; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 p; varying vec4 c; varying vec3 q; uniform sampler2D glyph; ${NOISE} void main() { float r = length(p), f = 1. - q.x, m = 0., w = 0.; if (q.y < .5) { m = exp(-r * r * 4.5) * smoothstep(1., .6, r); w = exp(-r * r * 30.); f = sin(min(1., q.x * 5.) * 1.5708) * f; } else if (q.y < 1.5) { m = exp(-p.y * p.y * 7.) * smoothstep(1., .2, abs(p.x)); w = m * m * .8; } else if (q.y < 2.5) { m = smoothstep(1., .1, r + (fbm(p * 1.6 + q.z) - .5) * 1.3) * .6; f = min(1., q.x * 6.) * f * f; } else if (q.y < 3.5) { m = step(abs(p.x) * 1.6 + abs(p.y), .9); w = step(p.x, 0.) * .35 * m; } else if (q.y < 4.5) { m = smoothstep(.8, .6, r); w = smoothstep(.3, .1, length(p - vec2(.15, .25))) * .6; } else if (q.y < 5.5) { m = step(length(p + vec2(.55, 0.)), 1.) * step(length(p - vec2(.55, 0.)), 1.); w = step(abs(p.x), .06) * .3 * m; } else { float i = q.y - 10.; m = texture2D(glyph, (vec2(mod(i, 8.), 7. - floor(i / 8.)) + p * .5 + .5) / 8.).a; w = m * .25; f = min(1., f * 2.); }
        if (m * f < .004) discard; gl_FragColor = vec4((c.rgb * m + vec3(1.) * w * (1. - c.a * .5)) * f, m * f * c.a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  add(x, y, z, vx, vy, vz, col, bright, cover, life, size, kind, gravity = 0, drag = 2, grow = 0, delay = 0) {
    const i = this.next, [a, b, c, d, e] = this.at; this.next = (i + 1) % this.max; a.setXYZ(i, x, y, z); b.setXYZ(i, vx, vy, vz); c.setXYZW(i, col.r * bright, col.g * bright, col.b * bright, cover); d.setXYZW(i, CLOCK.value + delay, life, size, kind); e.setXYZW(i, gravity, drag, rnd(0, 6), grow); this.dirty = true;
  }
  flush() { if (this.dirty) { for (const a of this.at) a.needsUpdate = true; this.dirty = false; } }
}

export class Magic {
  constructor({ scene, group, camera, effect, post, mobile }) {
    Object.assign(this, { scene, group, camera, effect, post }); GLYPH.value = glyphs(); this.few = mobile ? .5 : 1; this.motes = new Motes(mobile ? 700 : 1700); scene.add(this.motes.mesh); this.pal = new Map();
    this.lamps = Array.from({ length: mobile ? 1 : 3 }, () => { const l = new T.PointLight(0xffffff, 0, 11, 1.6); l.position.y = -50; scene.add(l); return l; }); this.lampAt = 0;
    // One of each stays alive so that no shader is ever built in the middle of a fight
    this.kept = new T.Group(); for (const m in MODES) { const q = new T.Mesh(m === 'dome' ? BOWL : PLANE, light(m, 0, 0)); q.scale.setScalar(.001); this.kept.add(q); } this.kept.position.y = -60;
  }
  warm(gl) { this.scene.add(this.kept); const was = gl.getRenderTarget(); gl.setRenderTarget(this.post.full); gl.compile(this.scene, this.camera); gl.setRenderTarget(was); this.scene.remove(this.kept); }
  tick(dt) { CLOCK.value += dt; this.motes.flush(); for (const l of this.lamps) if (l.intensity > .01) { l.intensity *= Math.exp(-dt * l.fade); if (l.intensity <= .05) { l.intensity = 0; l.position.y = -50; } } }
  color(c) { let q = this.pal.get(c); if (!q) this.pal.set(c, q = new T.Color(c).offsetHSL(0, .1, -.05)); return q; }
  flash(x, z, c, power = 12, y = 2.2, fade = 7) { const l = this.lamps[this.lampAt = (this.lampAt + 1) % this.lamps.length]; l.color.set(c); l.intensity = power; l.fade = fade; l.position.set(x, y, z); }
  ripple(x, z, power = 1) { const v = new T.Vector3(x, .6, z).project(this.camera); this.post.wave(v.x * .5 + .5, v.y * .5 + .5, power); }

  floor(mode, x, z, r, c, d, life, o, y = .09, face = 0) { const m = new T.Mesh(FLOOR, light(mode, c, d, o)); m.position.set(x, y, z); m.scale.setScalar(r); m.rotation.y = -face; m.renderOrder = 2; return this.effect(m, life, (q, k) => { q.material.uniforms.k.value = k; }); }
  shock(x, z, r, c, d = c, life = .5) { return this.floor('shock', x, z, r, c, d, life); }
  sigil(x, z, r, th, life = .9) { return this.floor('sigil', x, z, r, th[0], th[1], life, [glyphOf(th[2][0]), glyphOf(th[2][1]), 0, 0], .1, rnd(0, 6)); }
  scorch(x, z, r, c, d = c, life = 2.6) { return this.floor('scorch', x, z, r, c, d, life, undefined, .055, rnd(0, 6)); }
  slash(x, z, face, r, c, d, { wide = 1.25, flip = 1, tilt = 0, life = .26, y = 1, hollow = .5 } = {}) { const m = this.floor('slash', x, z, r, c, d, life, [wide, flip, hollow, 0], y); m.rotation.set(tilt, -face, 0, 'YXZ'); return m; }
  cone(x, z, face, r, wide, c, d) { return this.floor('cone', x, z, r, c, d, .42, [wide, 0, 0, 0], .12, face); }
  beam(x, z, face, len, w, c, d, life = .5) { for (const [geo, y, s] of [[STRIP, .8, 1], [WALL, .8, .55]]) { const m = new T.Mesh(geo, light('beam', c, d, [len, 0, 0, 0])); m.position.set(x, y, z); m.rotation.y = -face; m.renderOrder = 4; geo === STRIP ? m.scale.set(len, 1, w) : m.scale.set(len, w * s, 1); this.effect(m, life, (q, k) => { q.material.uniforms.k.value = k; }); } }
  pillar(x, z, r, h, c, d, life = .7) { for (const s of [1, .55]) { const m = new T.Mesh(TUBE, light('pillar', c, d)); m.position.set(x, .05, z); m.renderOrder = 3; this.effect(m, life, (q, k) => { q.material.uniforms.k.value = k; q.scale.set(r * s * (1 - k * .5), h * (.4 + .6 * Math.min(1, k * 5)), r * s * (1 - k * .5)); }); } }
  area(mode, r, c, d, o) { const m = new T.Mesh(FLOOR, light(mode, c, d, o)); m.scale.setScalar(r); m.renderOrder = 1; return m; }
  strip(len, w, c, d) { const m = new T.Mesh(STRIP, light('aim', c, d, [len, 0, 0, 0])); m.scale.set(len, 1, w); m.renderOrder = 1; return m; }
  // What kits3.js puts on the ground and between units: the light of a flare, a curtain that stops shots, a rope of light that follows two units
  glare(x, z, r, c, d, life) { return this.floor('glare', x, z, r, c, d, life, undefined, .1); }
  curtain(r, th, h = 2.4, strong = 1) { const m = new T.Mesh(TUBE, light('veil', th[0], th[1], [strong, 0, 0, 0])); m.scale.set(r, h, r); m.renderOrder = 4; return m; }
  rope(c, d) { const m = new T.Mesh(STRIP, light('beam', c, d, [1, 0, 0, 0])); m.renderOrder = 4; m.frustumCulled = false; return m; }
  span(m, ax, az, bx, bz, y, w, k) { const len = Math.hypot(bx - ax, bz - az); m.position.set(ax, y, az); m.rotation.y = -Math.atan2(bz - az, bx - ax); m.scale.set(Math.max(.01, len), 1, w); m.material.uniforms.o.value.x = len; m.material.uniforms.k.value = k; }
  dome(r, th, h = r * .72) { const m = new T.Mesh(BOWL, light('dome', th[0], th[1], [1, 0, 0, 0])); m.scale.set(r, h, r); m.renderOrder = 4; return m; }
  spark(x, y, z, size, c, d, life = .2) { const m = new T.Mesh(PLANE, light('spark', c, d, [1, 0, 0, 0])); m.material.depthTest = false; m.renderOrder = 6; m.position.set(x, y, z); m.quaternion.copy(this.camera.quaternion); m.rotateZ(rnd(0, 3)); this.effect(m, life, (q, k) => { q.material.uniforms.k.value = k * k; q.scale.setScalar(size * (.5 + .7 * Math.sqrt(k))); }); }
  // A flash of lightning between two points
  arc(a, b, c, d, life = .22, w = .5, y = 1.1) { const len = Math.hypot(b.x - a.x, b.z - a.z); if (len < .2) return; const m = new T.Mesh(STRIP, light('beam', c, d, [len, 0, 0, 0])); m.position.set(a.x, y, a.z); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.scale.set(len, 1, w); m.renderOrder = 4; this.effect(m, life, (q, k) => { q.material.uniforms.k.value = k; }); }

  // Particle patterns
  puff(x, y, z, c, n, { speed = 4, up = 3, size = .28, life = .7, kind = 'glow', gravity = 0, drag = 2.5, bright = 1.15, cover = .7, spread = .2, grow = 0, ring = 0, inward = false } = {}) {
    const q = this.color(c), K = typeof kind === 'number' ? kind : KIND[kind]; n = Math.max(1, Math.round(n * this.few));
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.35, 1) * speed, d = ring || rnd(0, spread), s = inward ? -1 : 1; this.motes.add(x + Math.cos(a) * d, y + rnd(-.1, .3), z + Math.sin(a) * d, Math.cos(a) * v * s, rnd(.25, 1) * up, Math.sin(a) * v * s, q, bright * rnd(.75, 1.25), cover, life * rnd(.6, 1.2), size * rnd(.6, 1.3), K, gravity, drag, grow); }
  }
  letters(x, y, z, th, n, r = 1.2, up = 2.2) { for (let i = 0; i < n * this.few; i++) { const a = rnd(0, TAU), d = rnd(.2, 1) * r; this.motes.add(x + Math.cos(a) * d, y, z + Math.sin(a) * d, Math.cos(a) * .5, up * rnd(.6, 1.2), Math.sin(a) * .5, this.color(th[i % 2]), 1.25, 1, rnd(.7, 1.3), rnd(.2, .36), 10 + glyphOf(th[2][i % th[2].length]), 0, .9, 0, rnd(0, .15)); } }
  smoke(x, z, c, n, r = 1, life = 1) { this.puff(x, .3, z, c, n, { kind: 'smoke', speed: r * 1.6, up: 1.4, size: .7, life, drag: 2.2, bright: .55, cover: .75, grow: 1.4, spread: r * .4 }); }
  sparks(x, y, z, dx, dz, c, n, speed) { const q = this.color(c); n = Math.max(1, Math.round(n * this.few)); for (let i = 0; i < n; i++) { const a = rnd(-.7, .7), v = rnd(.35, 1) * speed, C = Math.cos(a), S = Math.sin(a); this.motes.add(x, y, z, (dx * C - dz * S) * v, rnd(-.5, 5), (dx * S + dz * C) * v, q, 1.9, .35, rnd(.22, .5), rnd(.1, .2), 1, 13, 2.2); } }
  // Everything an explosion needs: light, wave, burnt ground, sparks, smoke, symbols
  boom(x, z, r, th, { power = 1, smoke = 0x6b5a4c, letters = 4, scorch = true, pillar = false } = {}) {
    const [c, d] = th; this.flash(x, z, c, 5 + 5 * power); this.shock(x, z, r * 1.45, c, d, .5); if (scorch) this.scorch(x, z, r * 1.1, c, d); if (power > .6) { this.ripple(x, z, power); this.shock(x, z, r * .9, d, 0xffffff, .3); } if (pillar) this.pillar(x, z, r * .55, 6.5, c, d);
    this.puff(x, .5, z, c, 11 * power + r * 2, { speed: r * 4.2, up: 5, size: .3, life: .7, gravity: 6 }); this.puff(x, .5, z, d, 9 * power + 4, { kind: 'spark', speed: r * 4.6, up: 8, size: .17, life: .6, gravity: 15, drag: 1.4, bright: 2.2 }); if (smoke) this.smoke(x, z, smoke, 5 + r * 2, r, 1.1); if (letters) this.letters(x, .5, z, th, letters, r * .8, 3);
  }

  // ---- Shots: a body, a glow around it, and a trail of light
  shot(s) {
    const g = new T.Group(), th = themeOf(s.src), hero = !!THEME[s.src?.champion], L = s.look, [c, d] = L === 'tower' ? TEAMS[s.team] : th, core = (geo, m, ...k) => { const q = new T.Mesh(geo, m); if (k.length) q.scale.set(...k); q.castShadow = true; g.add(q); return q; }; let size = .5, wide = .2, long = 12, glow = 1.1;
    if (L === 'staple') { const m = steel(); core(BOX, m, .95, .06, .06); core(BOX, m, .22, .13, .13).position.x = .52; core(BOX, m, .2, .02, .26).position.x = -.42; core(BOX, m, .2, .26, .02).position.x = -.42; wide = .3; long = 18; glow = .9; }
    else if (L === 'ink') { g.body = core(BALL, wet(0x2a1f9a), .42, .36, .36); wide = .4; glow = 1.3; } else if (L === 'shard') { g.body = core(GEM, glass(0x8ffcf0), .5, .16, .24); wide = .28; }
    else if (L === 'loop') { g.spin = core(HOOP, gold(), 1, 1, 1); wide = .5; long = 16; glow = 1.5; } else if (L === 'bubble') { const m = new T.Mesh(BALL, light('dome', c, d, [1, 0, 0, 0])); m.scale.setScalar(.8); g.add(m); g.body = core(GEM, lit(0xffd27a, 2.4), .24, .24, .24); wide = .4; glow = 1.5; }
    else if (L === 'tide' || L === 'wave') { const r = L === 'tide' ? 3 : 1.7; for (const [h, q] of [[.15, 1], [.7, .92], [1.25, .8]]) { if (L === 'wave' && h > 1) continue; const m = new T.Mesh(FLOOR, light('crest', c, d, [.95, 0, 0, 0])); m.scale.setScalar(r * q); m.position.set(-r * .62, h, 0); m.renderOrder = 4; g.add(m); } long = 0; glow = 0; }
    else if (L === 'lunge') { wide = .55; long = 14; glow = 1.4; } else if (L === 'ribbon') { g.body = core(GEM, wet(0xc4251f), .34, .2, .3); wide = .34; long = 40; } else if (L === 'bolt') { g.body = core(GEM, lit(0xb0d4ff, 3), .3, .3, .3); wide = .5; glow = 1.9; long = 15; }
    else if (L === 'orb') { g.body = core(BALL, lit(c, 2.4), .34, .34, .34); wide = .4; glow = 1.6; long = 12; } else if (L === 'rock') { g.body = core(GEM, steel(), .42, .36, .4); wide = .3; glow = 0; long = 7; }
    else if (L === 'tower') { wide = .5; glow = 2; long = 14; core(BALL, lit(d, 2.4), .24, .24, .24); } else if (hero) { core(GEM, lit(d, 2.2), .34, .09, .09); wide = .17; glow = .8; long = 9; } else { core(BALL, lit(d, 1.6), .13, .11, .11); wide = .11; glow = .5; long = 6; }
    if (glow) { const m = g.glow = new T.Mesh(PLANE, light('spark', c, d, [L === 'bolt' || L === 'tower' || L === 'bubble' ? .8 : .3, 0, 0, 0])); m.renderOrder = 5; m.scale.setScalar(glow); g.add(m); } g.size = size; g.th = [c, d, th[2]]; g.long = long; if (long) { g.trail = new Trail(long, wide, c, d); this.group.add(g.trail.mesh); } this.group.add(g); return g;
  }
  fly(g, s, y, now, dt) {
    g.position.set(s.x, y, s.z); g.rotation.y = -Math.atan2(s.dz || 0, s.dx || 1); if (g.glow) { g.glow.quaternion.copy(g.quaternion).invert().multiply(this.camera.quaternion); g.glow.rotateZ(now * 3); } if (g.spin) { g.spin.rotation.y = now * 22; g.spin.rotation.x = Math.sin(now * 9) * .16; } if (g.body) g.body.rotation.x = now * 9; if (g.trail) { g.trail.mesh.visible = g.visible; g.trail.push(s.x, y, s.z); }
    if (!g.visible) return; const L = s.look, [c, d] = g.th, p = f => Math.random() < f * dt * 60 * this.few;
    if (L === 'bolt') { if (p(.9)) this.puff(s.x, y, s.z, d, 1, { kind: 'spark', speed: 3, up: 3, size: .13, life: .35 }); if (p(.3)) this.letters(s.x, y, s.z, g.th, 1, .2, .6); } else if (L === 'ink') { if (p(.9)) this.puff(s.x, y, s.z, 0x3a30c0, 1, { kind: 'drop', speed: .8, up: 1.5, size: .16, gravity: 11, cover: .95, bright: .8 }); }
    else if (L === 'tide') { if (p(1)) this.puff(s.x + rnd(-1, 1), .3, s.z + rnd(-2, 2), Math.random() < .5 ? 0x4a3fe0 : d, 2, { kind: 'drop', speed: 2.2, up: 5, size: .2, gravity: 13, cover: .9, bright: .95 }); } else if (L === 'wave') { if (p(.8)) this.puff(s.x, .4, s.z, 0xfff0d8, 1, { kind: 'shard', speed: 2, up: 3, size: .15, gravity: 6, cover: 1, bright: .95, spread: 1 }); }
    else if (L === 'shard') { if (p(.7)) this.puff(s.x, y, s.z, Math.random() < .5 ? c : d, 1, { kind: 'shard', speed: 1, up: 1, size: .11, gravity: 4 }); } else if (L === 'loop' || L === 'lunge' || L === 'staple') { if (p(.7)) this.puff(s.x, y, s.z, d, 1, { kind: 'spark', speed: 2.4, up: 2, size: .1, life: .3 }); } else if (L === 'bubble') { if (p(.5)) this.puff(s.x, y, s.z, d, 1, { speed: .7, up: 1.2, size: .16, life: .8 }); } else if (L === 'tower') { if (p(.8)) this.puff(s.x, y, s.z, c, 1, { speed: .6, up: .6, size: .22, life: .4 }); }
  }
  land(g) { this.group.remove(g); g.traverse(q => { if (q.material?.isShaderMaterial) q.material.dispose(); }); if (g.trail) this.fade(g.trail); }
  trail(n, w, th) { const t = new Trail(n, w, th[0], th[1]); this.group.add(t.mesh); return t; }
  fade(t) { this.effect(t.mesh, .22, (q, k) => { q.material.uniforms.k.value = k; }).free = () => t.mesh.geometry.dispose(); }
}
const BOX = new T.BoxGeometry(1, 1, 1), GEM = new T.OctahedronGeometry(1), HOOP = new T.TorusGeometry(.5, .085, 8, 30).rotateX(Math.PI / 2), keep = {}, once = (n, f) => keep[n] ||= f(), lit = (c, k) => once('lit' + c + k, () => new T.MeshBasicMaterial({ color: hot(c, k) }));
const steel = () => once('steel', () => new T.MeshStandardMaterial({ color: 0xe6ecf2, metalness: .9, roughness: .2 })), gold = () => once('gold', () => new T.MeshStandardMaterial({ color: 0xffd35a, metalness: .95, roughness: .18, emissive: 0x9a5a08, emissiveIntensity: 1.2 })), wet = c => once('wet' + c, () => new T.MeshStandardMaterial({ color: c, roughness: .06, metalness: .1 })), glass = c => once('glass' + c, () => new T.MeshStandardMaterial({ color: c, roughness: .04, metalness: .6, emissive: 0x1a8078, emissiveIntensity: .8 }));
class Trail {
  constructor(n, w, c, d) {
    this.n = n; this.w = w; this.p = []; const g = new T.BufferGeometry(), uv = [], ix = []; g.setAttribute('position', this.a = new T.BufferAttribute(new Float32Array(n * 6), 3)); this.a.setUsage(T.DynamicDrawUsage); for (let i = 0; i < n; i++) { uv.push(i / (n - 1), 0, i / (n - 1), 1); if (i) { const q = i * 2; ix.push(q - 2, q - 1, q, q, q - 1, q + 1); } } g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setIndex(ix); this.mesh = new T.Mesh(g, light('trail', c, d)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  push(x, y, z) {
    const p = this.p, l = p[p.length - 1]; if (l && Math.hypot(l[0] - x, l[2] - z) < .02) return; p.push([x, y, z]); if (p.length > this.n) p.shift(); const m = p.length, w = this.w;
    for (let i = 0; i < this.n; i++) { const j = Math.max(0, i - (this.n - m)), a = p[Math.max(0, j - 1)], b = p[Math.min(m - 1, j + 1)], q = p[j]; let dx = b[0] - a[0], dz = b[2] - a[2]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; this.a.setXYZ(i * 2, q[0] - dz * w, q[1], q[2] + dx * w); this.a.setXYZ(i * 2 + 1, q[0] + dz * w, q[1], q[2] - dx * w); } this.a.needsUpdate = true;
  }
}
