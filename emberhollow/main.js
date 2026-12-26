// Emberhollow: an original lane-battle game. Rules live in sim.js, models in models.js.
import * as T from './three.module.min.js';
import { Game, CHAMPIONS, ITEMS, LEVELS, XP } from './sim.js';
import { MAPS, Field } from './maps.js';
import * as model from './models.js';
import * as land from './scene.js';
import { quote, holds } from './items.js';
import { t, lang, setLang } from './lang.js';
import { Post } from './post.js';
import { Magic, themeOf } from './magic.js';
import { quote as lineOf, voice, voiceOn, setVoice, hush } from './lines.js';
import { TALES } from './tales.js';
import { RUNES, PATHS, SHARDS, inPath, recommend, check } from './runes.js';
import { SPELLS, offered, fit } from './spells.js';
import { herald, marks, sights, topbar, tally, hornButton, plates, chartGoals, isBoss, campColor, lookOf, repaint, summon } from './goals.js';
import { eyes, sightline, refill, sweepWait } from './sight.js';
import { Lamps, outline } from './lamps.js';   // the vision game: rules in sight.js, looks in lamps.js
import { panels } from './panels.js';
import { spellFx } from './spellfx.js'; let FX = null;
import { hud as flowHud } from './kits2.js';   // what the ability bar shows: the face of each key, charges, recasts, the resource (kits2.js, item 11)

const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const mobile = matchMedia('(pointer: coarse)').matches; document.body.classList.toggle('mobile', mobile);
const embedded = window.parent !== window;
let game = null, me = null, choice = 'ada', look = 0, level = 'normal', place = 'valley', role = null, field = new Field('valley'), paused = false, views = new Map(), W = 1, H = 1, flow = null;   // flow: hud(game, me) of kits2.js, read anew every frame

// ---------------------------------------------------------------- Stage
const world = $('#world'), over = $('#over'), ink = over.getContext('2d');
const gl = new T.WebGLRenderer({ canvas: world, antialias: true, preserveDrawingBuffer: false });
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08; const post = new Post(gl, mobile);
const scene = new T.Scene(); scene.background = new T.Color(0x17120e); scene.fog = new T.Fog(0x17120e, 46, 100);
const camera = new T.PerspectiveCamera(36, 1, 1, 160), focus = new T.Vector3(0, 0, 0);
const air = new T.HemisphereLight(0xfff1dc, 0x5a4636, 1.4); scene.add(air);
const lamp = new T.DirectionalLight(0xffe3b8, 2.95); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -.0006; lamp.shadow.normalBias = .03;
Object.assign(lamp.shadow.camera, { left: -30, right: 30, top: 22, bottom: -22, near: 1, far: 80 }); scene.add(lamp, lamp.target);
const back = new T.DirectionalLight(0xa8c8ff, .85); scene.add(back, back.target);   // a cool light from behind picks the figures out of the ground
// A tiny studio to reflect in steel, brass, and ink
{ const studio = new T.Scene(), wall = (c, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); }; studio.background = new T.Color(0x4a3c30); wall(new T.Color(6, 5, 3.6), 7, 3, -4, 6, 3); wall(new T.Color(1.4, 1.8, 2.6), 5, 5, 7, 3, -3); wall(new T.Color(2.4, 1.8, 1.1), 12, 2, 0, 1, 8); wall(0x1a120c, 20, 20, 0, -6, 0); const maker = new T.PMREMGenerator(gl); scene.environment = maker.fromScene(studio, .04).texture; maker.dispose(); }
const stages = {}; let stage = null, sun = [-14, 30, 12];
function setStage(id) {
  if (stage) scene.remove(stage); field = new Field(id); stage = stages[id] ||= land.stage(field); scene.add(stage); map.width = 480; map.height = field.big ? 480 : 84; document.body.dataset.map = id; veil(); chartId = '';
  const m = stage.userData.mood; air.color.set(m.sky); air.groundColor.set(m.soil); air.intensity = m.glow; lamp.color.set(m.sun); lamp.intensity = m.power; sun = m.from; scene.background.set(m.back); scene.fog.color.set(m.back); scene.fog.near = m.near; scene.fog.far = m.far; gl.toneMappingExposure = m.exposure;
}
// Ground that no teammate can see is darker
const mist = {};
function veil() { mist.w = Math.ceil(field.W); mist.h = Math.ceil(field.D); mist.data = new Float32Array(mist.w * mist.h); mist.bytes = new Uint8Array(mist.w * mist.h); mist.map?.dispose(); mist.map = new T.DataTexture(mist.bytes, mist.w, mist.h, T.RedFormat); mist.map.magFilter = mist.map.minFilter = T.LinearFilter; mist.map.needsUpdate = true; land.haze.map.value = mist.map; land.haze.size.value.set(field.W, field.D); land.haze.on.value = field.big ? 1 : 0; }
function spreadMist(dt) {
  if (!field.big) return; const seers = me ? eyes(game, 0) : [], k = Math.min(1, dt * 5), { w, h, data, bytes } = mist, goal = mist.goal ||= new Float32Array(1); const want = goal.length === data.length ? goal.fill(me ? 0 : 1) : mist.goal = new Float32Array(data.length).fill(me ? 0 : 1);
  if (me) seers.push(...sights(game, 0));   // a stretch of river the team owns sees for it
  for (const [x, z, r, walls] of seers) { const c = (x / field.W + 1) * w / 2 - .5, l = (1 - z / field.D) * h / 2 - .5, q = r / 2, x0 = Math.max(0, Math.ceil(c - q)), x1 = Math.min(w - 1, Math.floor(c + q)); for (let j = Math.max(0, Math.ceil(l - q)); j <= Math.min(h - 1, Math.floor(l + q)); j++) for (let i = x0; i <= x1; i++) { const v = (q - Math.hypot(i - c, j - l)) / 1.5, n = j * w + i; if (v > want[n] && (!walls || sightline(field, x, z, ((i + .5) * 2 / w - 1) * field.W, (1 - (j + .5) * 2 / h) * field.D, 1.8))) want[n] = Math.min(1, v); } }   // lanterns and watchfires are among the seers; walls throw shadows
  for (let n = 0; n < data.length; n++) { data[n] += (want[n] - data[n]) * k; bytes[n] = 255 * (1 - data[n]); } mist.map.needsUpdate = true;
}
const sees = u => !me || game.spotted(u, 0);
const map = $('#map'), chart = map.getContext('2d');
const actors = new T.Group(), effects = new T.Group(); scene.add(actors, effects);

let ratio = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
function resize() {
  W = innerWidth; H = innerHeight; gl.setPixelRatio(ratio); gl.setSize(W, H, false);
  post.size(W * ratio | 0, H * ratio | 0); over.width = W * Math.min(devicePixelRatio || 1, 2); over.height = H * Math.min(devicePixelRatio || 1, 2);
  camera.aspect = W / H; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// Painted portraits and ability icons live on two sheets
const FACES = Object.keys(TALES), FACE_ROWS = Math.ceil(FACES.length / 8), ICON_ROWS = 18;
// Ability icons come in sheets of 108, loaded when first shown
const iconStyle = n => `background-image:url(art/icons${n < 108 ? '' : (n / 108 | 0) + 1}.webp);background-size:600% ${ICON_ROWS * 100}%;background-position:${n % 6 * 20}% ${(n % 108 / 6 | 0) / (ICON_ROWS - 1) * 100}%`, faceStyle = id => { const n = FACES.indexOf(id); return `background-image:url(art/faces.webp);background-size:800% ${FACE_ROWS * 100}%;background-position:${n % 8 / 7 * 100}% ${FACE_ROWS > 1 ? (n / 8 | 0) / (FACE_ROWS - 1) * 100 : 0}%`; }, itemStyle = id => { const n = ITEMS[id].icon; if (ITEMS[id].art) return iconStyle(ITEMS[id].art); return `background-image:url(art/items.webp);background-size:600% 1800%;background-position:${n % 6 * 20}% ${(n / 6 | 0) / 17 * 100}%`; };
const artOf = s => s.item ? itemStyle(s.item) : iconStyle(s.icon);
const make = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }, styled = (tag, css, cls) => { const e = make(tag, cls); e.style.cssText = css; return e; };

// ---------------------------------------------------------------- Sound, synthesized on the spot
let audio = null, muted = false; const lastSound = {};
function tone(freq, to, time, type = 'sine', volume = .1, delay = 0) {
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + time);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + time); o.connect(g).connect(audio.out); o.start(t); o.stop(t + time + .02);
}
function rustle(time, freq, volume = .1, q = 1) {
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime;
  s.buffer = audio.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * .4, t + time); f.Q.value = q;
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.0001, t + time); s.connect(f).connect(g).connect(audio.out); s.start(t, Math.random()); s.stop(t + time);
}
const SOUNDS = {
  smack: () => { tone(150, 48, .13, 'sine', .34); rustle(.05, 3200, .3, .7); rustle(.11, 700, .22); }, heavy: () => { tone(110, 34, .26, 'sine', .5); tone(230, 60, .1, 'square', .08); rustle(.08, 2600, .34, .6); rustle(.24, 420, .34); }, crit: () => { tone(130, 38, .2, 'sine', .45); tone(1900, 1200, .16, 'triangle', .07); tone(2850, 2200, .22, 'sine', .04, .01); rustle(.09, 5200, .3, .8); }, zap: () => { rustle(.14, 5200, .22, 3); tone(1500, 180, .13, 'sawtooth', .05); }, swish: () => rustle(.1, 1900, .09, 1.4),
  shot: () => rustle(.09, 2600, .1), hit: () => { rustle(.08, 900, .16); tone(170, 70, .08, 'triangle', .1); }, thud: () => { rustle(.2, 300, .4); tone(120, 40, .22, 'sine', .3); },
  cast: () => { tone(420, 980, .16, 'triangle', .09); rustle(.14, 3200, .07); }, boom: () => { rustle(.5, 420, .5); tone(150, 34, .5, 'sine', .35); }, blink: () => tone(1400, 380, .16, 'sine', .1),
  coin: () => { tone(1240, 1240, .06, 'square', .03); tone(1660, 1660, .12, 'square', .03, .05); }, level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .2, 'triangle', .1, i * .07)),
  kill: () => [392, 587, 784].forEach((f, i) => tone(f, f, .3, 'sawtooth', .05, i * .09)), death: () => tone(300, 60, .8, 'sawtooth', .09), tower: () => { SOUNDS.boom(); rustle(1.1, 700, .3); }, slash: () => { rustle(.12, 4200, .16, 2); rustle(.16, 1500, .1); }, pop: () => { tone(rnd(420, 700), 140, .07, 'triangle', .14); rustle(.07, 1800, .2); }, gong: () => { tone(196, 190, 1.6, 'sine', .2); tone(294, 288, 1.3, 'sine', .1); tone(523, 510, .8, 'triangle', .05); }, shop: () => { tone(880, 880, .07, 'triangle', .09); tone(1174, 1174, .12, 'triangle', .09, .07); }, heal: () => tone(520, 880, .35, 'sine', .1),
  no: () => tone(190, 150, .12, 'square', .04), win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, f, .32, 'triangle', .13, i * .13)), lose: () => [440, 392, 349, 262].forEach((f, i) => tone(f, f * .97, .5, 'triangle', .13, i * .28))
};
function sound(name, unit) {
  if (!audio || muted || audio.state !== 'running') return;
  if (unit && me && Math.hypot(unit.x - focus.x, unit.z - focus.z) > 24) return;
  const now = performance.now(); if (now - (lastSound[name] || 0) < 45) return; lastSound[name] = now; SOUNDS[name]();
}
function startAudio() {
  if (audio) return audio.resume();
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)(); const c = audio.createDynamicsCompressor(); audio.out = audio.createGain(); audio.out.gain.value = .7; audio.out.connect(c).connect(audio.destination);
    audio.noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate); const d = audio.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { audio = null; }
}

// ---------------------------------------------------------------- Effects
const live = [];   // { mesh, life, age, tick }
function effect(mesh, life, tick) { effects.add(mesh); live.push({ mesh, life, age: 0, tick }); tick(mesh, 0); return mesh; }
const magic = new Magic({ scene, group: effects, camera, effect, post, mobile }), GOLD = [0xffc845, 0xfff0b8, '+∴'], LEAF = [0x7fe070, 0xe0ffc0, '+0'], pair = (c, u) => u?.champion ? themeOf(u) : [c, new T.Color(c).lerp(new T.Color(0xffffff), .45).getHex(), ''];
const lamps = new Lamps({ scene, actors, views, magic });
const glowing = (color, opacity = 1) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(1.35), transparent: true, opacity, depthWrite: false, side: T.DoubleSide, toneMapped: false });
const flat = (geo, color, opacity) => { const m = new T.Mesh(geo, glowing(color, opacity)); m.rotation.x = -Math.PI / 2; m.position.y = .06; return m; };
const RING = new T.RingGeometry(.86, 1, 48), DISC = new T.CircleGeometry(1, 40), THIN = new T.RingGeometry(.94, 1, 56), DOT = new T.SphereGeometry(.17, 12, 8);
function ring(x, z, r, color, life = .45, from = .2) { const m = flat(RING, color, .9); m.position.set(x, .08, z); effect(m, life, (o, k) => { o.scale.setScalar(r * (from + (1 - from) * (1 - (1 - k) ** 3))); o.material.opacity = .9 * (1 - k); }); }
// Flakes: one instanced mesh for all chips and sparks
const FLAKES = 700, flakes = new T.InstancedMesh(new T.PlaneGeometry(.16, .12), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), FLAKES), bits = Array.from({ length: FLAKES }, () => ({ life: 0 })), dummy = new T.Object3D(); let nextBit = 0;
flakes.frustumCulled = false; scene.add(flakes); for (let i = 0; i < FLAKES; i++) flakes.setColorAt(i, new T.Color(1, 1, 1));
function burst(x, y, z, color, n = 10, speed = 4, up = 4, size = 1) {
  const c = new T.Color(color);
  for (let i = 0; i < n; i++) { const b = bits[nextBit], a = rnd(0, 6.28), v = rnd(.3, 1) * speed; Object.assign(b, { x, y, z, vx: Math.cos(a) * v, vy: rnd(.3, 1) * up, vz: Math.sin(a) * v, a: rnd(0, 6), b: rnd(0, 6), w: rnd(-12, 12), life: 1, fade: rnd(1.2, 2.4), size: rnd(.6, 1.5) * size }); flakes.setColorAt(nextBit, c.clone().multiplyScalar(rnd(.8, 1.15))); nextBit = (nextBit + 1) % FLAKES; }
  flakes.instanceColor.needsUpdate = true;
}
const floats = [];   // damage and gold numbers
function float(x, z, text, color, size = 16, y = 2, pop = false, coin = false) { for (const f of floats) if (f.age < .3 && Math.abs(f.x - x) < 1.3 && Math.abs(f.z - z) < 1.3) y += .62;   // numbers that appear together stack upwards instead of covering each other
  floats.push({ pop, coin, side: rnd(-.8, .8), x: x + rnd(-.4, .4), z, y, text, color, size, age: 0 }); if (floats.length > 80) floats.shift(); }
let shakeBy = 0; const shake = (n, u) => { if (!u || Math.hypot(u.x - focus.x, u.z - focus.z) < 16) shakeBy = Math.min(1, Math.max(shakeBy, n)); };

// ---- Weight: every blow stops time for an instant, pushes the camera, and rattles whoever it hits
let freeze = 0, slowmo = 0, kickX = 0, kickZ = 0, lastStop = 0; const WHITE = new T.MeshBasicMaterial({ color: new T.Color(1.12, 1.04, .95) }), STAR = (() => { const s = new T.Shape(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, q = i % 2 ? .2 : i % 4 ? .62 : 1; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return new T.ShapeGeometry(s); })();
const hot = (c, k = 2.2) => new T.Color(c).multiplyScalar(k);
function stop(s) { const n = performance.now(); if (n - lastStop < 160) return; lastStop = n; freeze = Math.max(freeze, s); }
function star(x, y, z, color, size) { magic.spark(x, y, z, size * 1.15, color, 0xffffff, .2); }
function spray(x, y, z, dx, dz, color, n, speed) { magic.sparks(x, y, z, dx, dz, color, n, speed); }
function link(a, b, color, life = .3, y = 1.1, w = .1) { const d = Math.hypot(b.x - a.x, b.z - a.z); if (d < .1) return; const m = new T.Mesh(new T.PlaneGeometry(d, w).translate(d / 2, 0, 0).rotateX(-Math.PI / 2), glowing(0xffffff, 1)); m.material.color.copy(hot(color)); m.position.set(a.x, y, a.z); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); effect(m, life, (o, k) => { o.scale.z = 1 - k * .7; o.material.opacity = 1 - k; }); }
const SPIKE = new T.ConeGeometry(.5, 2, 5).translate(0, .8, 0), ROOT = new T.TorusGeometry(.7, .14, 6, 12, 3.1), TREE = new T.LatheGeometry([[.001, 2.5], [.34, 1.8], [.2, 1.78], [.52, 1.15], [.3, 1.12], [.68, .45], [.13, .42], [.15, 0]].map(q => new T.Vector2(...q)), 9), WING = (() => { const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(1, 2.4, 2.8, 2.6, 3.4, 1.8); s.lineTo(2.7, 1.5); s.lineTo(2.6, 1); s.lineTo(1.9, .9); s.lineTo(1.6, .4); s.lineTo(0, 0); return new T.ShapeGeometry(s); })();
const solid = (c, rough = .8) => new T.MeshStandardMaterial({ color: c, roughness: rough });
function sprout(z, geo, color, n, spread, life = .9) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(0, .6), d = i ? rnd(.25, 1) * spread : 0, m = new T.Mesh(geo, solid(color)), k0 = rnd(.6, 1.1); m.castShadow = true; m.position.set(z.x + Math.cos(a) * d, 0, z.z + Math.sin(a) * d); m.rotation.set(rnd(-.3, .3), rnd(0, 6), rnd(-.3, .3)); effect(m, life, (o, k) => { const u = k < .15 ? k / .15 : k > .7 ? (1 - k) / .3 : 1; o.scale.set(k0, k0 * Math.max(.01, u), k0); }); } }

// ---- What kits3.js puts on the ground and between units: a wall that rises and sinks, a rope of light between two that are tied, light where a shot dies on a screen
const ROCK = new T.CylinderGeometry(.36, .96, 2.4, 5).translate(0, 1.2, 0), walls = [], ties = new Map(), inners = new WeakSet(), hue = new T.Color();
function raiseWall(e) {
  const L = Math.hypot(e.x2 - e.x1, e.z2 - e.z1), n = Math.max(1, Math.round(L / (e.r * 1.15))), ice = field.look === 'ice', th = e.by?.champion ? themeOf(e.by) : null, life = e.s + .3;
  const mat = new T.MeshStandardMaterial({ color: ice ? 0xbfe6f5 : 0x8d7a66, roughness: ice ? .15 : .9, metalness: ice ? .1 : 0, flatShading: true, transparent: ice, opacity: ice ? .88 : 1 }); if (th) mat.color.lerp(hue.set(th[0]), .4);
  walls.push({ x1: e.x1, z1: e.z1, x2: e.x2, z2: e.z2, r: e.r, mat, by: th, parts: Math.max(1, Math.round(L / (e.r * 1.7))) + 1 }); if (walls.length > 6) walls.shift();
  for (let i = 0; i <= n; i++) {
    const x = e.x1 + (e.x2 - e.x1) * i / n, z = e.z1 + (e.z2 - e.z1) * i / n, m = new T.Mesh(ROCK, mat), k0 = e.r / .8 * rnd(.92, 1.12), tall = rnd(.85, 1.2); m.castShadow = true; m.position.set(x + rnd(-.08, .08), 0, z + rnd(-.08, .08)); m.rotation.set(rnd(-.13, .13), rnd(0, 6), rnd(-.13, .13));
    effect(m, life, (o, k) => { const t = k * life - i * .03, up = clamp(t / .22, 0, 1), h = Math.min(1 - (1 - up) ** 3 + Math.sin(up * Math.PI) * .14, clamp((life - k * life) / .35, 0, 1)); o.scale.set(k0, Math.max(.001, h * tall), k0); o.visible = h > .004; });
    burst(x, .2, z, ice ? 0xdff4fb : 0xcdb890, 4, 3, 4.5, 1.1);
  }
  const mx = (e.x1 + e.x2) / 2, mz = (e.z1 + e.z2) / 2; magic.smoke(mx, mz, ice ? 0xcfe6f0 : 0x8a7a62, 7, L * .4, .9); shake(.3, { x: mx, z: mz }); sound('thud', { x: mx, z: mz });
}
// The zones the rules lay along a raised wall are the wall itself: nothing more is drawn for them
function wallPart(z) {
  for (let i = walls.length; i--;) { const w = walls[i]; if (!w.parts || Math.abs(z.r - w.r) > 1e-6) continue; const dx = w.x2 - w.x1, dz = w.z2 - w.z1, q = clamp(((z.x - w.x1) * dx + (z.z - w.z1) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(z.x - w.x1 - dx * q, z.z - w.z1 - dz * q) > .05) continue;
    w.parts--; if (!w.by && z.src?.champion) { w.by = themeOf(z.src); w.mat.color.lerp(hue.set(w.by[0]), .4); } if (!w.iced && /ice|frost|snow|glass/.test(z.look || '')) { w.iced = true; w.mat.color.set(0xbfe6f5).lerp(hue.set((w.by || [0xbfe6f5])[0]), .25); w.mat.roughness = .15; w.mat.transparent = true; w.mat.opacity = .88; w.mat.needsUpdate = true; } return true; }   // a wall whose zones are named after ice is one of ice
  return false;
}
function tie(e) {   // true: the two were tied already and the rope only lives on
  const a = e.from, b = e.to; if (!a || !b || a.id === undefined || b.id === undefined || a === b || !views.has(a.id) || !views.has(b.id)) return null; const id = a.id + ':' + b.id; let q = ties.get(id), old = !!q;
  if (!q) { const th = a.champion ? themeOf(a) : pair(e.color ?? 0xffffff, e.by); q = { a, b, m: magic.rope(e.color ?? th[0], th[1]), born: game.time }; effects.add(q.m); ties.set(id, q); } q.until = game.time + .62; return old;
}
function drawTie(q, id) {
  const va = views.get(q.a.id), vb = views.get(q.b.id), left = q.until - game.time; if (left <= 0 || !va || !vb || !q.a.alive || !q.b.alive) { effects.remove(q.m); q.m.material.dispose(); ties.delete(id); return; }
  q.m.visible = va.root.visible || vb.root.visible; magic.span(q.m, va.x, va.z, vb.x, vb.z, 1.15, .34, 1 - Math.min(1, left / .3, (game.time - q.born) / .12 + .2) * .82);
}
const screenAt = (x, z, team) => { for (const v of zones.values()) if (v.z.wall && v.z.team !== team && Math.hypot(v.z.x - x, v.z.z - z) < v.z.r + .45) return true; return false; };
function shimmer(u) { magic.shock(u.x, u.z, 1.9, 0xbfefff, 0xffffff, .45); magic.puff(u.x, 1, u.z, 0xcfefff, 14, { kind: 'shard', speed: 3.5, up: 3, size: .13, life: .5, gravity: 4, bright: 1.8 }); sound('blink', u); }   // camouflage breaks

const doubles = new Map(), zones = new Map(), dropZone = id => { const v = zones.get(id); if (!v) return; effects.remove(v.g); v.g.traverse(q => { if (q.material?.isShaderMaterial) q.material.dispose(); }); zones.delete(id); };
// A zone that takes the place of one that is ending on the same spot with another size (swell of kits3.js grows in stages): the same ring goes on and grows
function heir(z) {
  if (z.beam || !z.every || z.trap) return null;
  for (const v of zones.values()) { const q = v.z; if (q.src === z.src && q.look === z.look && q.every && !q.beam && !q.trap && q.r !== z.r && !q.follow === !z.follow && Math.hypot(q.x - z.x, q.z - z.z) < .2 && (v.gone || (q.end !== undefined && q.end - game.time < .45))) return v; }
  return null;
}
function showZone(z) {
  if (wallPart(z)) return; const old = heir(z); if (old) { zones.delete(old.z.id); old.z = z; old.gone = 0; old.to = z.r; zones.set(z.id, old); return; }
  const c = z.team === 0 ? 0x4f9bff : 0xff5a45, g = new T.Group(); g.position.y = .07;
  let core = false; if (!z.every && !z.beam) for (const v of zones.values()) { const q = v.z; if (q.src === z.src && q.at === z.at && !q.every && !q.beam && q.r > z.r && Math.hypot(q.x - z.x, q.z - z.z) < .05) { core = true; break; } }   // the sweet spot of a strike (bullseye of kits3.js): a second, smaller zone in the middle of the first
  const th = themeOf(z.src); if (core) { inners.add(z); g.position.y = .1; g.fill = magic.area('zone', z.r, th[1], 0xffffff, [1, 0, 0, 0]); const m = flat(THIN, 0xfff6d8, .95); m.position.y = .02; m.scale.setScalar(z.r * 1.04); g.add(g.fill, m); } else if (z.beam) { g.fill = magic.strip(z.range, z.r, c, th[1]); g.add(g.fill); g.rotation.y = -z.a; }
  else {
    g.fill = magic.area('zone', z.r, c, th[1], [z.every ? 1 : 0, 0, 0, 0]); g.add(g.fill); if (['swarm', 'leaves', 'minimum', 'arms', 'wheel', 'attention'].includes(z.look)) { g.turn = magic.area('vortex', z.r * .96, th[0], th[1], [z.every ? clamp(z.r * .11, .3, .68) : 0, 0, 0, 0]); g.turn.position.y = .03; g.add(g.turn); }
    if (z.look === 'web') { const n = new T.Group(); for (let i = 0; i < 8; i++) { const m = new T.Mesh(new T.PlaneGeometry(z.r, .05).translate(z.r / 2, 0, 0), glowing(0xfff6de, .8)); m.rotation.set(-Math.PI / 2, 0, i * .785); n.add(m); } for (let i = 1; i < 5; i++) { const m = new T.Mesh(new T.RingGeometry(z.r * i / 5 - .025, z.r * i / 5 + .025, 8), glowing(0xfff6de, .7)); m.rotation.x = -Math.PI / 2; n.add(m); } n.position.y = .03; g.add(n); }
    if (['butter', 'puddle', 'slime'].includes(z.look)) { const m = new T.Mesh(DISC, new T.MeshStandardMaterial({ color: { butter: 0xffd34d, puddle: 0x2f2a90, slime: 0xc8f5e4 }[z.look], roughness: .08, transparent: true, opacity: z.look === 'slime' ? .6 : .82, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .02; m.scale.setScalar(z.r * .97); g.add(m); }
    if (z.look === 'trees') { g.grove = new T.Group(); for (let i = 0; i < 9; i++) { const m = new T.Mesh(TREE, solid(i % 2 ? 0x5f9a3c : 0x8abf4e)); m.castShadow = true; m.position.set(Math.cos(i * .698) * z.r * .92, 0, Math.sin(i * .698) * z.r * .92); m.scale.setScalar(.8 + i % 3 * .18); g.grove.add(m); } g.add(g.grove); }
    if (z.look === 'copy') { g.fill.visible = false; const c = doubles.get(z.src.id) || model.hero(z.src.champion, z.src.team, z.src.look || 0); c.root.scale.setScalar(1.2); c.root.rotation.y = -z.src.face; c.walk = 0; g.add(c.root); }
    if (z.look === 'dome') g.add(magic.dome(z.r, th));
    if (z.wall && z.look === 'barrier') { const part = z.r <= 1.2; g.add(magic.curtain(z.r, th, part ? 2.2 : 2.6, part ? .5 : 1)); g.fill.visible = !part; }   // shots end here: a curtain of wind and light; a screen is a row of them, close enough to stand as one wall
    else if (z.look === 'barrier') { g.fill.visible = false; for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.CylinderGeometry(.16, .3, 2.6, 8).translate(0, 1.3, 0), glowing(i % 2 ? 0xff9ae0 : 0x6ff0ff, .75)); m.position.set((i - 1) * .5, 0, (i % 2) * .3); g.add(m); } }
    if (z.look === 'mirrors') { g.grove = new T.Group(); for (let i = 0; i < 8; i++) { const m = new T.Mesh(new T.BoxGeometry(1.3, 2.4, .08).translate(0, 1.3, 0), new T.MeshStandardMaterial({ color: i % 2 ? 0x7ff0e8 : 0xff9ae6, roughness: .05, metalness: .9, transparent: true, opacity: .75 })); m.position.set(Math.cos(i * .785) * z.r * .95, 0, Math.sin(i * .785) * z.r * .95); m.rotation.y = -i * .785 + 1.571; g.grove.add(m); } g.add(g.grove); }
    if (z.look === 'balance' || z.look === 'calm') g.add(magic.dome(z.r, th, 2.2));
    if (z.look === 'swarm' || z.look === 'leaves') { g.swarm = Array.from({ length: 14 }, (_, i) => { const m = new T.Mesh(new T.OctahedronGeometry(.16), z.look === 'leaves' ? solid(0x8abf4e) : model.materials.brass); m.castShadow = true; m.scale.set(1.3, .6, 1); g.add(m); return { m, r: rnd(1.2, z.r), a: i * .45, v: rnd(2.2, 4) }; }); }
    if (z.look === 'wheel') { g.wheel = new T.Group(); for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.CircleGeometry(z.r, 12, 0, .7), glowing(i % 2 ? 0xffa35c : 0xfff0d8, .5)); m.rotation.set(-Math.PI / 2, 0, i * 1.571); g.wheel.add(m); } g.wheel.position.y = .8; g.add(g.wheel); }
    if (z.look === 'corn') { const m = new T.Mesh(new T.IcosahedronGeometry(.34, 1), new T.MeshStandardMaterial({ color: 0xfff3c4, roughness: .6 })); m.castShadow = true; m.visible = !!z.from; g.add(m); if (z.from) g.die = m; }
    if (z.look === 'attention') { const eye = new T.Group(); eye.add(new T.Mesh(new T.SphereGeometry(.55, 20, 14), new T.MeshBasicMaterial({ color: 0xfffaf0 })), new T.Mesh(new T.SphereGeometry(.3, 16, 12).translate(0, -.36, 0), new T.MeshBasicMaterial({ color: c }))); eye.position.y = 3; g.add(eye); g.eye = eye; }
    if (z.look === 'clip') { const m = new T.Mesh(new T.BoxGeometry(1, .4, .7), new T.MeshStandardMaterial({ color: 0x22252c, roughness: .3, metalness: .6 })); m.castShadow = true; g.add(m); g.die = m; }
    if (z.look === 'die') { const die = new T.Mesh(new T.BoxGeometry(.6, .6, .6), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .4 })); die.castShadow = true; g.add(die); g.die = die; }
    if (z.look === 'tail') { const s = new T.Mesh(new T.ConeGeometry(.35, 2.2, 6).rotateX(Math.PI), glowing(0xffe1a0, .95)); g.add(s); g.star = s; }
  }
  g.position.x = z.x; g.position.z = z.z; effects.add(g); zones.set(z.id, { z, g, base: z.r, r: z.r, to: z.r, gone: 0 });
}
const shots = new Map();

function handle(e) {
  const u = e.unit; ui.event(e);   // panels.js: the kill feed, the death recap, the flash at a level
  spellFx(e, FX ||= { magic, themeOf, sees, views, shake, star, spray, burst, float, sound, get game() { return game; }, get me() { return me; } });   // spellfx.js: the look of each single ability
  if (cue(e)) return;   // dragons, plates, bounties: goals.js
  switch (e.type) {
    case 'swing': if (e.ranged) { sound('shot', u); if ((u.kind === 'hero' || u.clone) && sees(u)) { const th = themeOf(u), x = u.x + Math.cos(u.face) * .9, z = u.z + Math.sin(u.face) * .9; magic.flash(x, z, th[1], 4, 1.4, 9); magic.puff(x, 1.2, z, th[1], 5, { kind: 'spark', speed: 6, up: 2, size: .12, life: .25, gravity: 6, bright: 2.4 }); } } else if ((u.kind === 'hero' || u.clone) && sees(u)) { const v = views.get(u.id); if (v && (v.part.heavy || u.big > game.time)) { magic.slash(u.x, u.z, u.face, 1.9 + u.range * .8, themeOf(u)[1], themeOf(u)[0], { flip: v.odd ? -1 : 1, tilt: v.odd ? -.1 : .1, wide: 1.7, life: .3 }); burst(u.x + Math.cos(u.face) * 1.2, .15, u.z + Math.sin(u.face) * 1.2, 0xcdb890, 6, 3, 4, 1); if (u === me) shake(.12, u); } magic.slash(u.x, u.z, u.face, 1.35 + u.range * .75, themeOf(u)[0], themeOf(u)[1], { flip: v?.odd ? 1 : -1, tilt: v?.odd ? .22 : -.22, wide: 1.25, life: .24 }); sound('swish', u); } break;
    case 'hurt': {
      const v = views.get(u.id), heroic = u.kind === 'hero' || !!u.clone, mine = e.src === me, big = e.amount > u.maxHp * .07 || e.crit, seen = sees(u); if (!v) break;
      let dx = u.x - (e.src.x ?? u.x), dz = u.z - (e.src.z ?? u.z); const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
      if (heroic && e.amount > u.maxHp * .012) { const cf = Math.cos(v.face), sf = Math.sin(v.face); v.rf = dx * cf + dz * sf; v.rs = -dx * sf + dz * cf; v.reel = Math.min(1, Math.max(v.reel || 0, .3 + e.amount / u.maxHp * 5)); }   // reel: lean away from where the blow came from
      if (mine || u === me || (heroic && big)) { v.flash = mine || big ? .085 : .05; v.kx = (v.kx || 0) + dx * Math.min(.42, .1 + e.amount / u.maxHp * 2.2) * (heroic || u.kind === 'minion' ? 1 : .3); v.kz = (v.kz || 0) + dz * Math.min(.42, .1 + e.amount / u.maxHp * 2.2) * (heroic || u.kind === 'minion' ? 1 : .3); v.squash = big ? 1 : .55; }
      if (e.spell && seen && e.amount > 10 && (heroic || mine) && (v.struck || 0) < performance.now()) {   // abilities land with weight: a ring and sparks in the caster's colors, a jolt, a thump
        v.struck = performance.now() + 200; const th = themeOf(e.src), power = clamp(e.amount / u.maxHp * 6, .3, 1.6), hero = heroic;
        magic.shock(u.x, u.z, (hero ? 1.2 : .8) + power * 1.2, th[0], th[1], .3); magic.puff(u.x, 1.1, u.z, th[1], 5 + power * 9 | 0, { kind: 'spark', speed: 5 + power * 4, up: 4, size: .15, life: .4, gravity: 10, bright: 2.2 }); if (hero) { magic.flash(u.x, u.z, th[0], 6 + power * 6); v.squash = 1; v.flash = .1; v.kx = (v.kx || 0) + dx * power * .25; v.kz = (v.kz || 0) + dz * power * .25; }
        if (mine && hero) { stop(.04 + power * .045); shake(.2 + power * .32, u); kickX += dx * power * .3; kickZ += dz * power * .3; if (power > 1) { post.flash = Math.max(post.flash, .08); slowmo = Math.max(slowmo, .1); sound('boom', u); } }
      }
      if (mine || u === me) {
        const c = e.damage === 'magic' ? 0x8fc8ff : e.damage === 'true' ? 0xffffff : 0xffc27a;
        if (e.amount >= 1 && seen) float(u.x, u.z, String(Math.round(e.amount)) + (e.crit ? '!' : ''), u === me ? '#ff6f5c' : e.crit ? '#ffb020' : e.damage === 'magic' ? '#8fc6ff' : e.damage === 'true' ? '#ffffff' : '#ffe2b0', (mine || u === me ? 21 : 15) + (e.crit ? 19 : Math.min(17, e.amount / 14)), 1.8, e.crit || big);
        if (seen && e.amount > 6) { star(u.x - dx * u.r * .7, u.solid ? 2 : 1.15, u.z - dz * u.r * .7, c, e.crit ? 1.9 : big ? 1.45 : .75); spray(u.x, 1.1, u.z, dx, dz, c, big ? 14 : 6, big ? 11 : 7); }
        sound(e.crit ? 'crit' : big ? 'heavy' : 'smack', u);
        if (mine && heroic) { stop(e.crit ? .085 : big ? .07 : .028); kickX += dx * (big ? .32 : .1); kickZ += dz * (big ? .32 : .1); if (big) shake(.32, u); } else if (mine && big && u.kind !== 'minion') stop(.03);
        if (u === me && e.amount > u.maxHp * .04) { post.hurt = Math.min(.8, post.hurt + e.amount / u.maxHp * 2.6); kickX += dx * .2; kickZ += dz * .2; if (big) shake(.5); }
      } else if (seen && (u.kind !== 'minion' || Math.random() < .3)) burst(u.x, 1, u.z, heroic ? 0xffe0b0 : 0xf4ead2, heroic ? 5 : 3, 2.5, 3);
      break;
    }
    case 'slam': { const th = pair(e.color, e.by); magic.boom(e.x, e.z, e.r, [e.color, th[1], th[2]], { power: .8, letters: th[2] ? 4 : 0, smoke: 0x9a8468 }); sprout(e, SPIKE, 0x9a8668, 5, e.r * .7, .5); burst(e.x, .2, e.z, 0xcdb890, 12, 5, 6, 1.4); shake(.45, e); sound('heavy', e); break; }
    case 'splat': { const m = flat(new T.CircleGeometry(1, 9), e.color, .85); m.position.set(e.x, .07, e.z); effect(m, 1.4, (o, k) => { o.scale.setScalar(e.r * Math.min(1, .4 + k * 6)); o.material.opacity = .85 * (1 - k); }); burst(e.x, .8, e.z, e.color, 18, 5, 5, 1.4); sound('pop', e); break; }
    case 'drop': magic.arc(e.from, e.to, e.color, 0xffffff, .24, .45); break;
    case 'tether': { const old = tie(e), [c, d] = e.from?.champion && e.color === undefined ? themeOf(e.from) : pair(e.color, e.by); if (old === null) magic.arc(e.from, e.to, c, d, .55, .7); if (!old) magic.shock(e.to.x, e.to.z, 1.7, c, d, .4); magic.puff(e.to.x, 1, e.to.z, d, old ? 3 : 8, { speed: 1.5, up: 2.5, size: .2 }); break; }   // tied units get a rope that follows them (drawTie); a spot gets the old flash
    case 'bolt': magic.arc(e.from, e.to, 0xffc23a, 0xfff2b0, .26, .6, 1.2); star(e.to.x, 1.2, e.to.z, 0xffd76a, 1); magic.flash(e.to.x, e.to.z, 0xffd76a, 7); sound('zap', e.to); break;
    case 'veil': magic.shock(u.x, u.z, 2.1, 0x7fe8ff, 0xffffff, .5); magic.puff(u.x, 1, u.z, 0x9fefff, 12, { kind: 'shard', speed: 4, up: 4, size: .15, gravity: 7 }); float(u.x, u.z, t('Ability blocked'), '#9fefff', 17, 2.4); sound('zap', u); break;
    case 'revive': magic.pillar(u.x, u.z, 1.5, 10, ...GOLD, 1.3); magic.sigil(u.x, u.z, 2.6, GOLD, 1.6); magic.letters(u.x, .3, u.z, GOLD, 14, 1.6, 3.5); magic.flash(u.x, u.z, GOLD[0], 16, 2.5, 3); float(u.x, u.z, t('Reborn!'), '#ffe9a8', 20, 2.6); sound('level', u); break;
    case 'parry': magic.shock(u.x, u.z, 2.4, 0xcfe4ff, 0xffffff, .4); star(u.x, 1.3, u.z, 0xcfe4ff, 2.6); magic.puff(u.x, 1.3, u.z, 0xfff0c8, 14, { kind: 'spark', speed: 7, up: 5, size: .14, life: .4, gravity: 12, bright: 2.2 }); if (u === me) stop(.09); sound('crit', u); break;
    case 'mark': { const v = views.get(u.id); if (v) v.tagAt = performance.now(); break; }   // the pips above the health bar (tagPips) jump
    case 'passive': { const th = themeOf(u), c = e.color || th[0]; magic.shock(u.x, u.z, 1.8, c, th[1], .45); magic.letters(u.x, .8, u.z, [c, th[1], th[2]], 5, .8, 2.6); magic.puff(u.x, 1, u.z, c, 10, { speed: 2.5, up: 3 }); break; }
    case 'impact': {
      const th = e.look === 'tower' ? [model.TEAM[e.team], model.TEAM_LIGHT[e.team], ''] : themeOf(e.src), [c, d] = th, L = e.look; if (!u && Math.hypot(e.x - focus.x, e.z - focus.z) > 22) break;
      if (!u && screenAt(e.x, e.z, e.team)) { magic.shock(e.x, e.z, 1.5, 0xdff4ff, 0xffffff, .32); magic.puff(e.x, 1.1, e.z, 0xe8f6ff, 12, { kind: 'shard', speed: 4.5, up: 2.5, size: .13, life: .45, gravity: 3, bright: 1.9 }); magic.smoke(e.x, e.z, 0xcfe6f0, 3, .6, .5); star(e.x, 1.1, e.z, 0xffffff, 1.3); sound('pop', e); break; }   // it broke on a screen
      if (L === 'bolt' || L === 'bubble') { magic.boom(e.x, e.z, 1.3, th, { power: .7, letters: 5, smoke: 0, scorch: L === 'bolt' }); star(e.x, 1.1, e.z, d, 2.2); }
      else if (L === 'tower') { magic.boom(e.x, e.z, 1.1, th, { power: .55, letters: 0, scorch: false }); star(e.x, 1.2, e.z, d, 1.8); }
      else if (L === 'ink') { magic.puff(e.x, .9, e.z, 0x3a30c0, 26, { kind: 'drop', speed: 6, up: 6, size: .22, gravity: 14, cover: .95, bright: .85, drag: 1 }); magic.scorch(e.x, e.z, 2, 0x4a3fe0, 0xff62cc, 2.2); magic.shock(e.x, e.z, 2.3, c, d, .4); magic.letters(e.x, .8, e.z, th, 4, .8, 3); }
      else if (L === 'shard') { magic.puff(e.x, 1, e.z, c, 14, { kind: 'shard', speed: 6, up: 5, size: .17, gravity: 11 }); magic.puff(e.x, 1, e.z, d, 8, { kind: 'shard', speed: 5, up: 4, size: .14, gravity: 10 }); star(e.x, 1.1, e.z, d, 1.6); magic.shock(e.x, e.z, 1.4, c, d, .3); }
      else if (L === 'staple' || L === 'ribbon' || L === 'loop' || L === 'lunge') { star(e.x, 1.1, e.z, d, 1.9); magic.shock(e.x, e.z, 1.5, c, d, .35); magic.puff(e.x, 1, e.z, d, 14, { kind: 'spark', speed: 7, up: 5, size: .15, life: .45, gravity: 12, bright: 2.1 }); magic.flash(e.x, e.z, c, 8); }
      else if (e.src?.kind === 'hero') { star(e.x, 1.1, e.z, d, .9); magic.puff(e.x, 1, e.z, c, 5, { kind: 'spark', speed: 4, up: 3, size: .11, life: .3, gravity: 8 }); }
      else magic.puff(e.x, 1, e.z, c, 3, { speed: 1.6, up: 1.6, size: .18, life: .35 });
      break;
    }
    case 'cast': {
      // R is the ultimate: a big effect and a line. Not the key that swaps two forms, not the start of a charge-up (its release is the moment), and not the second press of one that answers twice
      sound('cast', u); const v = views.get(u.id), K = e.i === 3 && v && u.kind === 'hero' ? flowHud(game, u)?.keys[3] : null, big = e.i === 3 && !CHAMPIONS[u.champion].skills[3].forms?.swap && !(K && K.charging !== null) && !(v && v.more >= game.time);
      if (v && e.i === 3) v.more = K && (K.recast || K.on) ? (K.recast ? K.recast.until : game.time + 60) + .3 : 0; if (big) say(u, 'ult', 1, 6); if (!sees(u)) break; const th = themeOf(u), [c, d] = th;
      magic.sigil(u.x, u.z, big ? 3.1 : 1.8, th, big ? 1.4 : .8); magic.puff(u.x, .4, u.z, c, big ? 26 : 9, { inward: true, ring: big ? 2.8 : 1.6, speed: big ? 4 : 2.6, up: 1.8, size: .22, life: .5 }); magic.letters(u.x, .3, u.z, th, big ? 10 : 3, big ? 2 : 1, big ? 3.6 : 2.4);
      if (big) { magic.pillar(u.x, u.z, 1.25, 8, c, d, .85); magic.shock(u.x, u.z, 4.2, c, d, .55); magic.ripple(u.x, u.z, .8); magic.flash(u.x, u.z, c, 15, 2.4, 4); shake(.22, u); if (u === me) { post.flash = .06; slowmo = Math.max(slowmo, .12); shake(.4, u); } } else { magic.flash(u.x, u.z, c, 6); if (u === me) { kickX -= Math.cos(u.face) * .16; kickZ -= Math.sin(u.face) * .16; } }
      break;
    }
    case 'zone': showZone(e.zone); break;
    case 'burst': {
      const z = e.zone, c = z.team === 0 ? 0x6fb2ff : 0xff7a63, th = themeOf(z.src); dropZone(z.id);
      if (inners.has(z)) { magic.shock(z.x, z.z, z.r * 1.5, 0xffffff, th[1], .35); star(z.x, .9, z.z, 0xfff6d8, 2.2); magic.pillar(z.x, z.z, z.r * .6, 4, th[1], 0xffffff, .45); break; }   // the sweet spot of a strike
      if (z.beam) {
        if (!z.src.alive) break; const dx = Math.cos(z.a), dz = Math.sin(z.a);
        magic.beam(z.x, z.z, z.a, z.range, z.r * 1.9, th[0], th[1], .62); magic.shock(z.x, z.z, 3, th[0], th[1], .4); magic.ripple(z.x + dx * 2, z.z + dz * 2, 1);
        for (let d = 1, i = 0; d < z.range; d += 1.5, i++) { const x = z.x + dx * d, y = z.z + dz * d; magic.puff(x, .8, y, th[i % 2], 5, { kind: i % 2 ? 'spark' : 'glow', speed: 4, up: 5, size: .22, life: .7, gravity: 5 }); if (i % 3 === 0) { magic.scorch(x, y, z.r * 1.2, th[0], th[1], 1.8); magic.letters(x, .5, y, th, 2, z.r, 3); } }
        magic.flash(z.x + dx * z.range * .3, z.z + dz * z.range * .3, th[0], 18, 2.2, 4); magic.flash(z.x + dx * z.range * .7, z.z + dz * z.range * .7, th[0], 18, 2.2, 4); shake(.7, z); sound('boom', z);
      } else {
        if (!sees(z.src) && Math.hypot(z.x - focus.x, z.z - focus.z) > 22) break; const L = z.look, small = L === 'die' || L === 'corn' || L === 'clip';
        magic.shock(z.x, z.z, z.r * 1.3, c, 0xffffff, .45); magic.boom(z.x, z.z, z.r, th, { power: small ? .5 : clamp(z.r / 2.6, .65, 1.5), letters: small ? 2 : 5, pillar: !small && z.r >= 2.4, scorch: L !== 'corn', smoke: L === 'corn' ? 0 : 0x6b5a4c });
        if (L === 'ridge') { sprout(z, SPIKE, 0xb08a5c, 7, z.r * .7, 1); magic.puff(z.x, .3, z.z, 0xb08a5c, 14, { kind: 'shard', speed: 5, up: 8, size: .22, gravity: 15, cover: 1, bright: .9 }); shake(.5, z); } if (L === 'roots') { sprout(z, ROOT, 0x5f7a34, 9, z.r * .75, 1.2); magic.puff(z.x, .4, z.z, 0x9fd84a, 16, { kind: 'leaf', speed: 4, up: 5, size: .17, gravity: 3, cover: 1, bright: .95, life: 1.2 }); }
        if (L === 'wings') { for (const q of [1, -1]) { const m = new T.Mesh(WING, glowing(0xffffff, .9)); m.material.color.copy(hot(0xffe2a0, 1.5)); m.position.set(z.x, .4, z.z); m.scale.x = q; effect(m, .9, (o, k) => { const u = 1 - (1 - Math.min(1, k * 3)) ** 3; o.scale.set(q * u * 1.2, u * 1.2, 1); o.material.opacity = .9 * (1 - k * k); }); } shake(.5, z); }
        if (L === 'minimum') { magic.floor('vortex', z.x, z.z, z.r * 1.2, th[0], th[1], .8); magic.puff(z.x, .5, z.z, th[1], 24, { inward: true, ring: z.r, speed: z.r * 2, up: 1.5, size: .2, kind: 'spark', life: .5, bright: 2 }); shake(.6, z); }
        if (L === 'corn') magic.puff(z.x, .6, z.z, 0xfff3c4, 9, { speed: 3.5, up: 6, size: .24, gravity: 12, cover: 1, bright: .95, kind: 'drop' }); else if (small) burst(z.x, .4, z.z, 0xfffaf0, 6, 3, 5); if (!small && z.r > 2) shake(.35, z); sound(L === 'die' ? 'thud' : L === 'corn' ? 'pop' : 'boom', z);
      } break;
    }
    case 'slash': { const th = pair(e.color, e.by), [c, d] = [e.color, th[1]]; for (const q of [1, -1]) magic.slash(e.x, e.z, e.a + q * .25, e.r * 1.12, c, d, { flip: q, tilt: q * .28, wide: 1.6, life: .34, y: 1 + q * .12, hollow: .35 }); magic.puff(e.x + Math.cos(e.a) * e.r * .6, 1, e.z + Math.sin(e.a) * e.r * .6, d, 14, { kind: 'spark', speed: 7, up: 4, size: .14, life: .4, gravity: 8, bright: 2.1 }); magic.flash(e.x, e.z, c, 9); sound('slash', e); break; }
    case 'fade': { const v = zones.get(e.zone.id); if (v && e.zone.every && !e.zone.beam && !e.zone.trap && !e.zone.wall) v.gone = game.time + .12; else dropZone(e.zone.id); break; }   // a patch stays a moment longer: the next stage of a growing one takes it over (heir)
    case 'mood': { const [word, c] = MOOD[e.mood] || ['', 0xffffff]; if (!sees(u)) break; if (u.kind === 'hero') float(u.x, u.z, t(word), '#' + new T.Color(c).lerp(new T.Color(0xffffff), .35).getHexString(), 16, 2.9); magic.shock(u.x, u.z, 1.6, c, 0xffffff, .4); magic.puff(u.x, 1.8, u.z, c, 8, { speed: 1.6, up: 2, size: .2, life: .7 }); break; }
    case 'miss': if (u === me || Math.abs(u.x - focus.x) < 16) float(u.x, u.z, t('Miss'), '#c8c2d8', 15, 2.4); break;
    case 'lifeline': case 'stasis': { const c = e.type === 'stasis' ? 0xffd86a : 0xff6a7a; magic.shock(u.x, u.z, 2.4, c, 0xffffff, .5); magic.pillar(u.x, u.z, .9, 5, c, 0xffffff, .8); magic.flash(u.x, u.z, c, 10); float(u.x, u.z, t(e.type === 'stasis' ? 'Untouchable' : 'Lifeline'), '#ffe9a8', 17, 2.6); sound('level', u); break; }
    case 'blade': magic.puff(u.x, 1.1, u.z, 0xbfe0ff, 7, { kind: 'spark', speed: 5, up: 4, size: .13, life: .35, gravity: 9, bright: 2.2 }); star(u.x, 1.2, u.z, 0xbfe0ff, 1.2); break;
    case 'echo': magic.boom(e.x, e.z, 1.7, themeOf(e.by), { power: .5, letters: 0, smoke: 0, scorch: false }); break;
    case 'regrow': magic.pillar(u.x, u.z, 1.4, 7, model.TEAM[u.team], model.TEAM_LIGHT[u.team], 1); call(t(u.team ? 'The red crystal has regrown' : 'Our crystal has regrown')); break;
    case 'relic': magic.pillar(e.x, e.z, 1.2, 6, ...LEAF, .9); magic.shock(e.x, e.z, 7, ...LEAF, .6); magic.puff(e.x, .6, e.z, LEAF[0], 20, { speed: 5, up: 4, size: .2 }); sound('heal', u); break;
    case 'crystal': magic.boom(u.x, u.z, 3.6, [model.TEAM[u.team], model.TEAM_LIGHT[u.team], ''], { power: 1.6, letters: 0, pillar: true }); magic.puff(u.x, 1.8, u.z, model.TEAM[u.team], 30, { kind: 'shard', speed: 8, up: 8, size: .26, gravity: 13 }); shake(.9, u); sound('tower'); call(t(u.team ? 'Red crystal shattered: super troops march!' : 'Our crystal is shattered!')); break;
    case 'fadeout': magic.puff(u.x, .8, u.z, 0xd8d0e8, 8, { speed: 1.6, up: 2, size: .2, life: .5 }); break;
    case 'gift': if (u === me) { call(t(e.text)); sound('level'); } magic.pillar(u.x, u.z, .9, 6, ...GOLD, .8); magic.shock(u.x, u.z, 2.2, ...GOLD, .6); magic.letters(u.x, .3, u.z, GOLD, 6, 1, 3); break;
    case 'cone': { const th = pair(e.color, e.by); magic.cone(e.x, e.z, e.a, e.r * 1.08, 1, e.color, th[1]); for (let i = 0; i < 9; i++) { const a = e.a + rnd(-.85, .85), d = rnd(1.2, e.r); magic.puff(e.x + Math.cos(a) * d, .2, e.z + Math.sin(a) * d, i % 2 ? e.color : th[1], 2, { kind: i % 3 ? 'spark' : 'glow', speed: 2.5, up: 5, size: .17, life: .5, gravity: 10 }); } magic.smoke(e.x + Math.cos(e.a) * e.r * .6, e.z + Math.sin(e.a) * e.r * .6, 0x8a7a62, 5, 1.3, .8); magic.flash(e.x + Math.cos(e.a) * 1.6, e.z + Math.sin(e.a) * 1.6, e.color, 10); sound('thud', e); shake(.3, e); break; }
    case 'ring': { const th = pair(e.color, e.by); magic.shock(e.x, e.z, e.r * 1.25, e.color, th[1], .55); magic.pillar(e.x, e.z, Math.min(1.1, e.r * .5), 3.4, e.color, th[1], .6); magic.puff(e.x, .2, e.z, e.color, 12, { speed: .8, up: 4.5, size: .2, life: .8, ring: Math.min(1.2, e.r * .55) }); if (th[2]) magic.letters(e.x, .3, e.z, th, 4, 1, 2.8); break; }
    case 'smoke': { const th = pair(0xcbbcd8, e.by); magic.smoke(e.x, e.z, 0x6a5a80, 16, 1.6, 1.2); magic.puff(e.x, .8, e.z, th[0], 14, { speed: 3.4, up: 3, size: .24 }); magic.shock(e.x, e.z, 2, th[0], th[1], .4); if (th[2]) magic.letters(e.x, .4, e.z, th, 5, 1, 2.4); sound('blink', e); break; }
    case 'spell': {   // the spells on D and F that have no picture of their own; ember is one bite of a fire
      if (!sees(u)) break; const [c, d, w] = { kindle: [0xff7a2c, 0xffd27a, 'zap'], ember: [0xff7a2c, 0xffd27a], bulwark: [0xffd86a, 0xfff6d8, 'cast'], smite: [0xffe08a, 0xffffff, 'boom'], frost: [0x8fd0ff, 0xffffff, 'zap'], brand: [0xff5a3c, 0xffc27a, 'zap'], cleanse: [0x8ff0e0, 0xffffff, 'blink'], snow: [0xcfeaff, 0xffffff, 'pop'] }[e.id];
      if (e.id === 'ember') { magic.puff(u.x, .9, u.z, c, 5, { kind: 'spark', speed: 1.4, up: 4.5, size: .17, life: .55, bright: 2.2 }); magic.flash(u.x, u.z, c, 4, 1.4, 8); break; }
      if (e.from) magic.arc(e.from, u, c, d, .3, .5); if (e.id === 'smite') { magic.pillar(u.x, u.z, .9, 9, c, d, .5); if (e.from === me) shake(.3, u); } if (e.id === 'cleanse' || e.id === 'bulwark') magic.pillar(u.x, u.z, .8, 5, c, d, .5);
      magic.shock(u.x, u.z, u.r + 1.2, c, d, .5); magic.puff(u.x, 1, u.z, c, 14, { kind: e.id === 'snow' || e.id === 'frost' ? 'shard' : 'spark', speed: 4, up: 5, size: .16, life: .55, gravity: 8, bright: 2 }); magic.flash(u.x, u.z, c, 9); sound(w, u); break;
    }
    case 'blink': { const th = pair(e.color, e.by); magic.floor('vortex', e.x, e.z, 2, th[0], th[1], .6); magic.pillar(e.x, e.z, .75, 5.5, th[0], th[1], .5); magic.puff(e.x, 1, e.z, th[1], 16, { kind: 'spark', speed: 5, up: 5, size: .15, life: .5, gravity: 5, bright: 2 }); magic.flash(e.x, e.z, th[0], 10); if (th[2]) magic.letters(e.x, .6, e.z, th, 3, .7, 2.5); sound('blink', e); break; }
    case 'healed': if (e.amount < 12 || !sees(u)) break; if (u === me || e.src === me) float(u.x, u.z, '+' + Math.round(e.amount), '#8ff07a', 23); magic.letters(u.x, .4, u.z, LEAF, 4, .8, 2.6); magic.puff(u.x, .3, u.z, 0x7fe070, 8, { speed: .8, up: 3.4, size: .2, life: .9, spread: .8 }); if (u === me) sound('heal'); break;
    case 'drink': if (u === me) sound('heal'); magic.smoke(u.x, u.z, 0xd8c8b0, 4, .5, 1); magic.puff(u.x, .3, u.z, 0xe0a860, 8, { speed: .7, up: 3, size: .18, life: .9 }); break;
    case 'level': magic.pillar(u.x, u.z, .95, 6.5, ...GOLD, .9); magic.sigil(u.x, u.z, 1.9, GOLD, 1); magic.letters(u.x, .3, u.z, GOLD, 7, 1, 3.2); magic.flash(u.x, u.z, GOLD[0], 9, 2.2, 4); if (u === me) sound('level'); break;
    case 'gold': if (u === me) { const lot = e.amount >= 100; float(e.x, e.z, '+' + e.amount, '#ffe066', lot ? 32 : 23, 1.5, lot, true); magic.puff(e.x, 1, e.z, 0xffd35c, lot ? 12 : 4, { kind: 'spark', speed: 3, up: 5, size: .13, life: .5, gravity: 9, bright: 2.2 }); { const el = $('#gold'); el.style.display = 'inline-block'; el.animate?.([{ transform: 'scale(1.5)', color: '#fff6c0' }, { transform: 'scale(1)' }], { duration: lot ? 420 : 240, easing: 'ease-out' }); } sound('coin'); } break;
    case 'buy': if (u === me) sound('shop'); break;
    case 'recall': if (u === me) tip(t('Returning to base… stay still for 5 seconds.'), 5); break;
    case 'port': magic.pillar(e.x, e.z, 1.2, 9, 0x7fd0ff, 0xffffff, 3.4); magic.sigil(e.x, e.z, 2.4, [0x7fd0ff, 0xffffff, '✦◆'], 3.4); magic.pillar(u.x, u.z, 1, 7, 0x7fd0ff, 0xffffff, 3.4); if (sees(u)) magic.sigil(u.x, u.z, 2, [0x7fd0ff, 0xffffff, '✦◆'], 3.4); if (u === me) { tip(t('Teleporting… stay still for three and a half seconds.'), 3.5); sound('level'); } break;
    case 'recallStop': if (u === me) tip(t('Interrupted.'), 1.5); break;
    case 'immune': if (Math.random() < .1 && Math.abs(u.x - focus.x) < 16) float(u.x, u.z, t('Protected: destroy the outer tower first'), '#fff3d6', 14, 3); break;
    case 'death':
      if (u.kind === 'minion' || u.kind === 'beast') { if (sees(u)) burst(u.x, .5, u.z, u.kind === 'beast' ? 0xffe0a0 : model.TEAM[u.team], u.kind === 'beast' ? 26 : 12, 4, 5); if (e.src === me && u.kind === 'beast') { stop(.05); shake(.3, u); } }
      else if (u.kind === 'hero') { burst(u.x, 1, u.z, 0xfffaf0, 34, 6, 8, 1.4); magic.boom(u.x, u.z, 2.2, [model.TEAM[u.team], model.TEAM_LIGHT[u.team], themeOf(u)[2]], { power: 1.1, letters: 9, pillar: true }); if (e.src === me) { stop(.13); slowmo = .5; post.flash = .16; shake(.8, u); star(u.x, 1.4, u.z, 0xfff0c0, 3.4); sound('boom'); } if (u === me) { sound('death'); slowmo = .6; post.hurt = 1; } } break;
    case 'tower': magic.boom(u.x, u.z, 4, [model.TEAM[u.team], 0xffe6b0, '◆✦'], { power: 1.8, letters: 10, pillar: true }); for (let i = 0; i < 6; i++) burst(u.x + rnd(-1, 1), i * .7, u.z + rnd(-1, 1), i % 2 ? 0xf4ead2 : model.TEAM[u.team], 22, 6, 8, 2); shake(1, u); sound('tower'); call(t(u.team ? 'Enemy tower destroyed!' : 'We lost a tower!')); break;
    case 'wall': raiseWall(e); break;
    case 'light': { if (e.team !== 0 && Math.hypot(e.x - focus.x, e.z - focus.z) > 24) break; const c = e.team === 0 ? 0xffe9a8 : 0xff9a7a; magic.glare(e.x, e.z, e.r, c, 0xffffff, e.s); magic.flash(e.x, e.z, c, 16, 3, 2.2); magic.pillar(e.x, e.z, .45, 8, c, 0xffffff, .7); magic.shock(e.x, e.z, e.r, c, 0xffffff, .6);
      const m = new T.Mesh(DOT, glowing(c, 1)); m.position.set(e.x, 3, e.z); effect(m, e.s, (o, k) => { o.position.y = 3.2 - k * 1.4 + Math.sin(k * e.s * 5) * .06; o.scale.setScalar((1 + Math.sin(k * e.s * 23) * .18) * Math.min(1, (1 - k) * 6)); }); sound('cast', e); break; }
    case 'egg': magic.shock(u.x, u.z, 2.2, 0xffe9a8, 0xffffff, .5); magic.puff(u.x, 1, u.z, 0xfff1d0, 16, { kind: 'shard', speed: 4, up: 4, size: .15, life: .6, gravity: 8, bright: 1.6 }); magic.flash(u.x, u.z, 0xffe9a8, 9); if (sees(u)) float(u.x, u.z, t('An egg!'), '#ffe9a8', 17, 2.4); sound('pop', u); break;
    case 'doom': magic.shock(u.x, u.z, 2.8, 0xb0101a, 0xff5a4a, .6); magic.pillar(u.x, u.z, .9, 5, 0x9a0f18, 0xff4a3a, .8); magic.flash(u.x, u.z, 0xff2a1a, 10); if (sees(u)) float(u.x, u.z, t('Last stand!'), '#ff6a5a', 19, 2.6); if (u === me) post.hurt = .8; sound('gong', u); break;
    case 'crash': { const v = views.get(u.id), mine = e.by === me || (!!me && u.team !== 0 && game.time - (u.hurtBy?.get(me) ?? -9) < .8); magic.smoke(e.x, e.z, 0x9a8468, 9, 1.1, .9); burst(e.x, .5, e.z, 0xcdb890, 16, 5, 6, 1.3); magic.shock(e.x, e.z, 1.7, 0xd8c8a8, 0xffffff, .35); star(e.x, 1.2, e.z, 0xfff0c8, 2); if (v) v.squash = 1; if (mine) { shake(.5, e); stop(.06); kickX += Math.cos(me.face) * .3; kickZ += Math.sin(me.face) * .3; } sound('heavy', e); break; }   // into a wall: dust, and a jolt when the player did it
    case 'grab': { if (!sees(u)) break; const th = themeOf(e.by); magic.shock(u.x, u.z, 1.5, th[0], th[1], .35); star(u.x, 1.4, u.z, 0xfff0c8, 1.5); sound('smack', u); break; }
    case 'throw': { const v = views.get(u.id), d = Math.hypot(e.x - u.x, e.z - u.z); if (v) v.flung = game.time; const m = flat(THIN, 0xffe9a8, .8); m.position.set(e.x, .1, e.z); effect(m, Math.max(.25, d / 16), (o, k) => { o.scale.setScalar(1.9 - k * .7); o.material.opacity = .35 + k * .6; }); magic.puff(u.x, 1.2, u.z, 0xfff0c8, 8, { kind: 'spark', speed: 3, up: 4, size: .14, life: .4, bright: 2 }); sound('swish', u); break; }   // where it will come down
    case 'clone': break;   // nothing: the copy must not be told from the real one
    case 'kill': killed(e); break;
    case 'end': finish(e); break;
    default: lamps.on(e, { game, me, sees, sound, float, t, scene });   // ward, chip, wardOut, unveil, sweep
  }
}
const GIFTS = { azure: 'Azure gift', cinder: 'Cinder gift', river: 'River gift', elixir: 'Elixir', wyrm: "Wyrm's might" }, NOSHOP = () => field.brawl ? 'Here you can only buy right after you return to the fight, or while you wait.' : 'You can look around, but you can only buy at your base. Go home first.';
GIFTS.ash = "Ashwing's wrath";
const MOOD = { charm: ['Charmed', 0xff7ad8], fear: ['Afraid', 0x9a6aff], taunt: ['Taunted', 0xff5a3c], mute: ['Silenced', 0xa8b0c8], frog: ['Turned into a toad', 0x8fd84a], sleep: ['Asleep', 0x9ad0ff], blind: ['Blinded', 0xffe28a] };
const MULTI = ['', '', 'Double kill!', 'Triple kill!', 'Quadruple kill!', 'All five of them!'];
function killed({ killer, by, victim, first, multi, streak }) {
  if (killer) call(first ? t('First blood!') : t(MULTI[Math.min(5, multi)] || '') || (streak === 3 ? killer === me ? t('You are on a killing spree!') : t('{a} is on a killing spree!', { a: t(killer.name) }) : killer === me ? t('Enemy defeated!') : victim === me ? t('You have been defeated') : ''), killer, victim);
  say(victim, 'death'); if (killer) say(killer, 'kill', killer === me ? 1 : .6, 3);
  if (killer === me || victim !== me) sound('kill');
}
let callTimer; function call(text, a, b) { if (!text) return; const c = $('#call'), f = c.querySelectorAll('i'); c.children[1].textContent = text; [a, b].forEach((h, i) => { f[i].hidden = !h; if (h) { f[i].style.cssText = faceStyle(h.champion); f[i].className = h.team ? 'r' : 'b'; } }); c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); if (!muted) voice('announcer', text, true); clearTimeout(callTimer); callTimer = setTimeout(() => c.classList.remove('on'), 2200); }
// ---- Dragons, plates, bounties and the rest of goals.js: a banner, a word over the spot, a burst of light
function cue(e) {
  const m = herald(e, game, me); if (!m) return false; const p = m.at, [c, d] = pair(m.color || GOLD[0]), fill = m.fill && Object.fromEntries(Object.entries(m.fill).map(([k, v]) => [k, typeof v === 'string' ? t(v) : v]));
  if (m.text) call(t(m.text, fill), m.a, m.b); if (m.tip) tip(t(m.tip, fill), 9);
  if (p && m.power && Math.hypot(p.x - focus.x, p.z - focus.z) < 40) { magic.pillar(p.x, p.z, 1.1 * m.power, 8, c, d, 1); magic.shock(p.x, p.z, 3.6 * m.power, c, d, .6); magic.flash(p.x, p.z, c, 12); if (m.float) float(p.x, p.z, t(m.float), '#ffe9a8', 17, 3.2); if (m.power > 1) shake(.5, p); }
  if (m.sound) sound(m.sound, m.near ? p : undefined); return true;
}
function horn() { if (!playing() || !summon(game, me)) sound('no'); }
$('#horn').onclick = horn; addEventListener('keydown', e => { if (me && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement) && keyOf(e) === 'h') horn(); });   // H blows the horn of the Bellwether
// ---- Champions talk: a bubble for everybody in sight, a voice for the player and for whoever beats them
const said = []; let quiet = {};
function say(u, kind, chance = 1, pause = 0) {
  const n = performance.now(); if (n < (quiet[u.id + kind] || 0) || Math.random() > chance || (u !== me && !sees(u))) return; quiet[u.id + kind] = n + pause * 1000;
  const old = said.findIndex(b => b.u === u), text = lineOf(u.champion, kind), clip = lineOf.clip; if (old >= 0) said.splice(old, 1); said.push({ u, text, until: n + 1500 + text.length * (lang() === 'zh' ? 130 : 45) });
  if (!muted && (u === me || (kind === 'kill' && me && !me.alive))) voice(u.champion, text, kind !== 'move' && kind !== 'fight', clip);
}
function bubbles() {
  const n = performance.now(); ink.textAlign = 'center'; ink.textBaseline = 'middle'; ink.globalAlpha = 1;
  for (let i = said.length; i--;) {
    const b = said[i], u = b.u, v = views.get(u.id); if (n > b.until) { said.splice(i, 1); continue; } if (!v || (u !== me && !sees(u))) continue;
    ink.font = '14px Georgia, "Songti SC", serif'; const words = lang() === 'zh' ? [...b.text] : b.text.split(/(?<= )/), rows = ['']; for (const w of words) { if (ink.measureText(rows.at(-1) + w).width > 210 && !/^[，。！？：；]/.test(w)) rows.push(''); rows[rows.length - 1] += w; }
    const w = Math.max(...rows.map(x => ink.measureText(x).width)) + 22, h = rows.length * 19 + 11, [px, py, front] = project(v.x, v.height * (v.grow || 1.2) + .3, v.z), x = clamp(px, w / 2 + 6, W - w / 2 - 6), y = Math.max(h + (mobile ? 40 : 82), py - 36); if (!front || (u !== me && (px < 0 || px > W || py < 0 || py > H))) continue;
    ink.globalAlpha = Math.min(1, (b.until - n) / 250); ink.fillStyle = '#fff8e8'; ink.strokeStyle = model.TEAM[u.team] === undefined ? '#333' : '#' + model.TEAM[u.team].toString(16).padStart(6, '0'); ink.lineWidth = 2; ink.beginPath(); ink.roundRect(x - w / 2, y - h, w, h, 9); ink.moveTo(x - 7, y); ink.lineTo(x, y + 9); ink.lineTo(x + 7, y); ink.stroke(); ink.fill(); ink.fillStyle = '#2a2018'; rows.forEach((q, k) => ink.fillText(q.trim(), x, y - h + 15.5 + k * 19));
  }
  ink.globalAlpha = 1;
}
let tipUntil = 0; function tip(text, seconds) { $('#tip').textContent = text; tipUntil = performance.now() + seconds * 1000; }

// ---------------------------------------------------------------- Units on screen
// Beasts: a dragon is repainted after its kind, the ancient one is bigger, a Bellwether on the march wears the ring of its team
function creature(u) {
  const [den, size] = lookOf(u), v = land.beast(den); if (u.breed) v.root.traverse(o => { if (o.isMesh) { repaint(o.geometry.attributes.color.array, u.breed); o.geometry.attributes.color.needsUpdate = true; } });
  if (size !== 1) { const inner = v.root; inner.scale.setScalar(size); v.root = new T.Group(); v.root.add(inner); v.height *= size; } if (u.siege) { const m = flat(RING, model.TEAM[u.team], .85); m.scale.setScalar(1.6); v.root.add(m); v.mark = m; v.pets = true; } return v;
}
// Rings on the ground that goals.js asks for: gifts and the horn under their holders, the stretches of river a team owns
const halos = new Map();
function halo(now) {
  const seen = new Set(); for (const h of marks(game)) {
    const u = h.unit, v = u && views.get(u.id); if (u && (!v || !sees(u) || (u.hidden > game.time && u.team))) continue; seen.add(h.id); let m = halos.get(h.id); if (!m) halos.set(h.id, m = flat(h.thin ? THIN : RING, h.color, h.thin ? .7 : .8));
    if (m.parent !== actors) actors.add(m); m.position.set(v ? v.x : h.x, .07, v ? v.z : h.z); m.scale.setScalar(h.r * (1 + Math.sin(now * 3 + h.r * 9) * .03));
  }
  for (const [id, m] of halos) if (!seen.has(id)) { actors.remove(m); m.material.dispose(); halos.delete(id); }
}
// ---- What a unit is for a while (kits3.js): in stasis a figure of gold, out of reach a pale one, camouflaged a glassy one for its own team; a clone of the own team is tinted
const WEAR = [null, WHITE, null, new T.MeshStandardMaterial({ color: 0xffc94a, metalness: .9, roughness: .22, emissive: 0x9a6410, emissiveIntensity: .55 }), new T.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: .26, depthWrite: false }), new T.MeshStandardMaterial({ color: 0x9fe0ee, transparent: true, opacity: .4, roughness: .25, metalness: .3, depthWrite: false, emissive: 0x2a6a80, emissiveIntensity: .5 })];
const EGG = new T.LatheGeometry([[0, 0], [.3, .04], [.47, .24], [.52, .48], [.46, .78], [.32, 1.02], [.15, 1.17], [.001, 1.22]].map(q => new T.Vector2(...q)), 22), SHELL = new T.MeshStandardMaterial({ color: 0xfff1d0, roughness: .32, metalness: .05, emissive: 0x8a5a1a, emissiveIntensity: .4 });
const GUARD = new T.CylinderGeometry(.92, .92, 1.5, 14, 1, true, Math.PI / 2 - .8, 1.6).translate(0, .95, 0), GLINT = glowing(0xcfe4ff, .5), tints = new Map(), TAG_COLORS = ['#ffd35c', '#7fe0ff', '#ff8ad0', '#9be870', '#ff9a52', '#c9a2ff'], tagColors = new Map();
const tinted = m => { let q = tints.get(m); if (!q) { q = m.clone(); if (q.color) q.color.multiply(hue.setRGB(.62, .86, 1.12)); if (q.emissive) { q.emissive.set(0x1a5a9a); q.emissiveIntensity = .35; } tints.set(m, q); } return q; };
function viewOf(u, mine = me) {
  let v = views.get(u.id); if (v) return v;
  v = u.kind === 'hero' || u.clone ? model.hero(u.champion, u.team, u.look || 0) : u.pet ? land.pet(u.type, u.team) : u.siege || u.kind === 'beast' ? creature(u) : u.kind === 'minion' ? land.minion(u.type, u.team) : land[u.kind](u.team);
  v.x = u.x; v.z = u.z; v.face = u.face; v.flash = 0; v.walk = Math.random() * 6; v.gone = 0; v.id = u.champion; const gather = () => { v.meshes = []; for (const o of v.own || [v.root]) o.traverse(q => { if (q.isMesh) v.meshes.push([q, q.material]); }); }; gather(); const blue = () => { if (u.clone && u.team === 0) for (const q of v.meshes) q[0].material = q[1] = tinted(q[1]); }; blue(); v.onswap = () => { gather(); blue(); v.lit = v.hidden = null; if (v.size) v.size *= 1.16; };   // onswap: a mesh has taken the place of the built figure (mesh.js). blue: the own team can tell its copy by a tint
  if (u.strong) v.root.scale.setScalar(1.18);
  if (u.kind === 'hero' || u.clone) { v.hero = true; const m = flat(RING, u === mine ? 0xffd76a : model.TEAM[u.team], .85); m.scale.setScalar(.85); v.root.add(m); v.mark = m; v.size = { overfit: 1.05, rocky: 1.08, forest: 1.12, webb: 1.12, bruno: 1.05 }[u.champion] || 1.3; v.root.scale.setScalar(v.size); }
  if (u.kind === 'tower' && u.team === 1) { const m = flat(new T.RingGeometry(u.range + .3, u.range + .42, 72), 0xff5a45, .5); m.visible = false; v.root.add(m); v.reach = m; }
  actors.add(v.root); views.set(u.id, v); return v;
}
function pose(u, v, dt, now) {
  const p = v.part, r = v.root, k = 1 - Math.exp(-dt * 18);
  const jump = Math.hypot(u.x - v.x, u.z - v.z) > 4; v.x = jump ? u.x : v.x + (u.x - v.x) * k; v.z = jump ? u.z : v.z + (u.z - v.z) * k;
  { const lit = v.flash > 0 ? 1 : v.bare ? 2 : v.wear || 0; if (lit !== v.lit) { v.lit = lit; for (const [o, m] of v.meshes) o.material = lit && o !== v.mark ? lit === 2 ? outline() : WEAR[lit] : m; if (lit > 3 !== !!v.thin) { v.thin = lit > 3; for (const [o] of v.meshes) if (o !== v.mark) o.castShadow = !v.thin && !v.hidden; } } v.flash -= dt; const f = Math.exp(-dt * 11); v.kx = (v.kx || 0) * f; v.kz = (v.kz || 0) * f; v.squash = (v.squash || 0) * Math.exp(-dt * 13); }
  if (u.solid) {
    r.position.set(u.x, 0, u.z); r.rotation.y = -Math.atan2(-u.z, -u.x); const up = u.alive ? 1 : 0; v.grow = (v.grow ?? 1) + (up - (v.grow ?? 1)) * Math.min(1, dt * 2.5);
    if (!u.alive && u.kind !== 'crystal') { v.gone += dt; r.position.y = -v.gone * 3.2; r.rotation.z = v.gone * .3; r.visible = v.gone < 2; }
    if (v.core) { v.core.position.y = v.coreY + Math.sin(now * 1.6 + u.id) * .1; v.core.rotation.y = now * (game.open(u) ? .9 : .3); v.core.scale.setScalar(Math.max(.01, v.grow)); v.core.visible = v.grow > .02; } if (v.ringed) { v.ringed.rotation.y = -now * .5; v.ringed.visible = v.core.visible; }
    if (v.reach) v.reach.visible = u.alive && me && me.alive && Math.hypot(me.x - u.x, me.z - u.z) < u.range + 5;
    return;
  }
  let d = (u.kind === 'beast' && !u.moving && !u.aim ? 1.15 : u.face) - v.face; d = Math.atan2(Math.sin(d), Math.cos(d)); v.face += d * (1 - Math.exp(-dt * 14));
  r.rotation.y = -v.face; const swing = clamp((game.time - (u.swingAt ?? -9)) / (u.swingFor || .4), 0, 1), hit = swing >= 1 ? 0 : swing < .13 ? 1.12 * Math.sqrt(swing / .13) : 1.12 * (1 - ((swing - .13) / .87) ** 1.6), cast = clamp((game.time - (u.castAt ?? -9)) / .4, 0, 1), throwing = Math.sin(cast * Math.PI);
  if (u.moving) v.walk += dt * (u.kind === 'hero' ? 11 : 13); const step = u.moving ? Math.sin(v.walk) : 0;
  const gait = { moving: u.moving, now, seed: u.id, hit };
  if (u.kind === 'beast') {
    r.visible = sees(u) && v.gone < 1; r.position.set(v.x + v.kx, 0, v.z + v.kz); land.prowl(v, gait); if (!u.alive) { v.gone += dt; r.rotation.z = -Math.min(.6, v.gone); r.position.y = -v.gone * v.height * .5; } return;
  }
  if (u.kind === 'minion' && !v.hero) {
    r.visible = sees(u); r.position.set(v.x + v.kx, 0, v.z + v.kz); r.rotation.z = 0; (v.pets ? land.prowl : land.march)(v, gait); if (u.alive) { const k0 = u.strong ? 1.18 : 1, rise = u.pet ? Math.min(1, (v.age = (v.age || 0) + dt) * 5) : 1; r.scale.set(k0 * (1 + v.squash * .2) * rise, k0 * (1 - v.squash * .25) * rise, k0 * (1 + v.squash * .2) * rise); }
    if (!u.alive) { v.gone += dt * 2.4; r.rotation.z = Math.min(1.5, v.gone * 2); r.scale.setScalar(Math.max(.01, 1 - v.gone * .8)); }
    return;
  }
  r.visible = u.alive || v.gone < 1.4;
  if (!u.alive) { if (v.shell) v.shell.visible = v.shellOn = false; if (v.dread) v.dread.visible = v.dreadOn = false; if (v.ward) v.ward.visible = v.wardOn = false; if (u.clone) { r.visible = false; return; } v.gone += dt; r.rotation.z = Math.min(1.5, v.gone * 3.4); r.position.y = -Math.max(0, v.gone - .7) * 1.6; return; }
  v.gone = 0; r.rotation.z = 0; if (swing < .05 && v.turned !== u.swingAt) { v.turned = u.swingAt; v.odd = !v.odd; }
  const leap = u.dashing && u.dashing.leap ? Math.sin(Math.min(1, u.dashing.left / u.dashing.range) * Math.PI) * 2.2 : 0; v.up = (v.up || 0) + (leap - (v.up || 0)) * Math.min(1, dt * 20); const air = clamp((game.time - (u.tossed ?? -9)) / .8, 0, 1); r.position.set(v.x + v.kx, v.up + Math.sin(air * Math.PI) * 1.9, v.z + v.kz);
  const hb = u.carried && !u.carried.unseen ? views.get(u.carried.by.id) : null; v.lift = hb ? hb.height * (hb.grow || 1.2) * .62 : 0; if (hb) { v.atX = hb.x; v.atZ = hb.z; r.position.set(hb.x + Math.cos(hb.face) * .3, v.lift, hb.z + Math.sin(hb.face) * .3); }   // carried: across the shoulder of whoever has it
  { const far = u.range > 3, lunge = hit * (far ? -.14 : .4); r.position.x += Math.cos(v.face) * lunge; r.position.z += Math.sin(v.face) * lunge; v.reel = (v.reel || 0) * Math.exp(-dt * 8); r.rotation.z = -(v.rf || 0) * v.reel * .42; r.rotation.x = (v.rs || 0) * v.reel * .42;
    const s = u.castKey && CHAMPIONS[u.champion].skills['QWER'.indexOf(u.castKey)]; if (s && s.aim === 'self' && s.radius && cast < 1) { r.position.y += Math.sin(cast * Math.PI) * .75; if (cast > .82 && v.slam !== u.castAt) { v.slam = u.castAt; v.squash = Math.max(v.squash, .95); if (sees(u)) burst(u.x, .2, u.z, 0xcdb890, 10, 4, 5, 1.2); } } }
  if (hb) r.rotation.z = 1.35; else if (v.flung !== undefined) { if (u.dashing && game.time - v.flung < 2) r.rotation.z = (game.time - v.flung) * 11; else v.flung = undefined; }   // thrown: it tumbles through the air
  const grown = v.size * (u.big > game.time ? 1.5 : 1) * (u.load && !u.load.off && u.load.unseen ? 1.14 : 1);   // whoever has swallowed a friend is rounder for it
  v.grow = (v.grow || grown) + (grown - (v.grow || grown)) * Math.min(1, dt * 7); r.scale.set(v.grow * (1 + v.squash * .14), v.grow * (1 - v.squash * .16), v.grow * (1 + v.squash * .14)); if (v.glow && u.moving && !paused && Math.random() < dt * 14) { const b = nextBit; burst(u.x + rnd(-.3, .3), .15, u.z + rnd(-.3, .3), v.glow, 1, .4, 2.4, .9); }
  const time = game.time, own = u.team === 0, gone = u.hidden > time, frozen = u.frozen > time, egg = !!u.egg, doom = !!u.doom, parry = !!u.parry && u.parry.until > time;
  if (!frozen) model.animate(v, { moving: u.moving && !u.dashing && !u.carried, dash: !!u.dashing, now, seed: u.id, hit, cast: throwing, odd: v.odd, stunned: u.stunned > time && !egg, spin: u.spin > time });   // in stasis the figure stands as it stood
  const th = themeOf(u), shown = sees(u) && !(gone && !own), guard = u.shields.some(q => q.amount > 0) || u.guard?.until > game.time;
  if (guard !== !!v.aegis) { if (guard) { v.aegis = magic.dome(1.02, th, 2.3); v.root.add(v.aegis); } else { v.root.remove(v.aegis); v.aegis.material.dispose(); v.aegis = null; } }
  if (u.dashing && shown) { v.streak ||= magic.trail(11, .62, th); v.streak.push(v.x, .95 + v.up, v.z); if (Math.random() < dt * 40) magic.puff(v.x, .9 + v.up, v.z, th[1], 1, { kind: 'spark', speed: 2, up: 2, size: .13, life: .35 }); } else if (v.streak) { magic.fade(v.streak); v.streak = null; }
  v.auraAt = (v.auraAt || 0) - dt; if (v.auraAt < 0 && shown && !paused) {
    v.auraAt = .13; if (u.big > game.time || u.empower) magic.puff(u.x, .2, u.z, th[Math.random() < .5 ? 0 : 1], u.big > game.time ? 3 : 1, { speed: .4, up: 3, size: .2, life: .7, spread: .8 });
    if (u.stunned > time && !frozen && !egg && !u.carried) magic.puff(u.x + Math.cos(now * 7) * .5, v.height * v.grow + .1, u.z + Math.sin(now * 7) * .5, 0xffe07a, 1, { speed: .1, up: .2, size: .24, life: .4, bright: 2 });
    if (frozen || (u.rescue && u.rescue.until > time)) magic.puff(u.x, 1.1, u.z, 0xffe08a, 1, { kind: 'spark', speed: 1.2, up: 1.6, size: .12, life: .5, bright: 2.2, spread: .6 });
    if (doom) magic.puff(u.x, .2, u.z, Math.random() < .5 ? 0xb0121c : 0x5a060c, 2, { speed: .5, up: 3.8, size: .26, life: .8, spread: .7, bright: .9, cover: .95 });   // the last stand: dark red smoke
    if (parry && Math.random() < .6) star(u.x + Math.cos(v.face) * .95, rnd(.8, 1.6), u.z + Math.sin(v.face) * .95, 0xeaf2ff, .8);   // the guard glints
    if (u.next && u.next.until > time) magic.puff(u.x + Math.cos(v.face) * .5 + Math.sin(v.face) * .34, 1.2, u.z + Math.sin(v.face) * .5 - Math.cos(v.face) * .34, th[1], 1, { kind: 'spark', speed: .5, up: 1.5, size: .16, life: .32, bright: 2.5 });   // an attack that will strike harder: the weapon hand glows
    if (u.spin > game.time) magic.slash(u.x, u.z, now * 9, 2.5, th[0], th[1], { wide: 2.4, life: .3, hollow: .3 });
    if (u.recall) { magic.letters(u.x, .1, u.z, [0x7fb8ff, 0xe0f0ff, th[2]], 1, 1.1, 3); if ((v.ringAt = (v.ringAt || 0) - .13) < 0) { v.ringAt = 1.1; magic.sigil(u.x, u.z, 1.8, [0x5fa8ff, 0xd8ecff, th[2]], 1.7); } } else v.ringAt = 0;
  }
  { const frog = u.frog > game.time; if (frog && !v.frog) { v.frog = land.pet('toad', u.team); v.frog.root.scale.setScalar(.8); v.frog.walk = 0; v.root.add(v.frog.root); } if (v.frog) { v.frog.root.visible = frog; if (frog) { v.frog.walk = v.walk; land.prowl(v.frog, { moving: u.moving, now, seed: u.id, hit: 0 }); } } }
  // An egg in the place of the figure, a dark ring under a last stand, a guard in front of a counter stance
  if (egg !== !!v.shellOn) { v.shellOn = egg; if (egg && !v.shell) { v.shell = new T.Mesh(EGG, SHELL); v.shell.castShadow = true; v.root.add(v.shell); } v.shell.visible = egg; }
  if (egg) { const q = clamp(1 - (u.egg.until - time) / 1.2, 0, 1); v.shell.rotation.z = Math.sin(now * (9 + q * 14)) * (.035 + q * .13); v.eggMax = Math.max(v.eggMax || 0, u.hp); } else v.eggMax = 0;
  if (doom !== !!v.dreadOn) { v.dreadOn = doom; if (doom && !v.dread) { v.dread = flat(RING, 0xa00c14, .9); v.dread.position.y = .09; v.root.add(v.dread); } v.dread.visible = doom; } if (doom) v.dread.scale.setScalar(1.25 + Math.sin(now * 9) * .13);
  if (parry !== !!v.wardOn) { v.wardOn = parry; if (parry && !v.ward) { v.ward = new T.Mesh(GUARD, GLINT); v.root.add(v.ward); } v.ward.visible = parry; }
  // Friends stay visible while hidden, as figures of glass; enemies do not. A figure of gold in stasis, a pale one out of reach
  v.bare = !own && gone && game.lit(u, 0) > 1;   // an enemy that hides inside true sight shows as an outline
  v.wear = frozen ? 3 : gone && own ? 5 : u.out > time ? 4 : 0; if (v.wasGone && !gone && sees(u) && !u.frog) shimmer(u); v.wasGone = gone;
  const hidden = (gone && !own && !v.bare) || u.frog > time || egg || !!(u.carried && u.carried.unseen); if (hidden !== v.hidden) { v.hidden = hidden; for (const [o] of v.meshes) if (o !== v.mark) { o.visible = !hidden; o.castShadow = !hidden && !v.thin; } }
  r.visible = !(gone && !own && !v.bare) && sees(u);
}

const spot = new T.Vector3(); const project = (x, y, z) => { spot.set(x, y, z).project(camera); return [(spot.x * .5 + .5) * W, (-spot.y * .5 + .5) * H, spot.z < 1]; };
function overlay(dt) {
  const s = over.width / W; ink.setTransform(s, 0, 0, s, 0, 0); ink.clearRect(0, 0, W, H); ink.textAlign = 'center';
  for (const u of game.units) {
    if (!u.alive || (u.team === 1 && u.hidden > game.time && !game.bared(u)) || !sees(u) || u.still && u.pet && !u.clone && u.hp >= u.maxHp) continue; const v = views.get(u.id); if (!v) continue;   // out of reach is not out of sight: stasis keeps its bar
    const hero = v.hero === true, o = u.clone ? u.pet : u, boss = u.kind === 'beast' && (u.boss || u.maxHp > 4000), big = u.solid || boss || u.siege;
    const [x, y, ok] = project(big ? u.x : v.lift ? v.atX : v.x, u.egg ? 2.1 : v.lift ? v.lift / .62 + 1.3 : v.height * (hero ? v.grow || 1.2 : 1) + (hero ? .45 : .25), big ? u.z : v.lift ? v.atZ : v.z); if (!ok || x < -80 || x > W + 80 || y < -20 || y > H + 20) continue;   // a carried unit has its bar above the bar of whoever carries it
    if (((u.kind === 'minion' && !hero) || (u.kind === 'beast' && !boss)) && u.hp >= u.maxHp) { if (u.tags) tagPips(u, v, x, y - 6); continue; }
    const w = hero ? 86 : big ? 104 : 34, h = hero ? 9 : big ? 8 : 4, l = x - w / 2, c = u.egg ? '#e8c45a' : u === me ? '#58b34f' : ['#3f86e0', '#d8493a', '#d9a441'][u.team];
    ink.fillStyle = '#0d0906e6'; ink.beginPath(); ink.roundRect(l - 2, y - 2, w + 4, h + 4 + (hero ? 4 : 0), hero || big ? 4 : 2.5); ink.fill(); if (hero || big) { ink.strokeStyle = u === me ? '#ffd98a' : '#a8834c'; ink.lineWidth = 1; ink.stroke(); }
    let guard = 0; for (const q of u.shields) guard += q.amount; const full = Math.max(u.egg ? v.eggMax || u.hp : u.maxHp, u.hp + guard);   // an egg has a health bar of its own
    v.bar = v.bar === undefined ? u.hp : Math.max(u.hp, v.bar - u.maxHp * dt * .5); ink.fillStyle = '#ffe6b8'; ink.fillRect(l, y, w * Math.min(1, v.bar / full), h); ink.fillStyle = c; ink.fillRect(l, y, w * u.hp / full, h);
    if (guard > 0) { ink.fillStyle = '#f2ead8'; ink.fillRect(l + w * u.hp / full, y, w * guard / full, h); }
    ink.fillStyle = '#ffffff38'; ink.fillRect(l, y, w * Math.min(1, (u.hp + guard) / full), h * .4); ink.fillStyle = '#00000030'; ink.fillRect(l, y + h * .72, w * Math.min(1, (u.hp + guard) / full), h * .28);
    if (u.plates) plates(ink, l, y + h + 4.5, w, u, game.time);
    if (u.tags) tagPips(u, v, x, hero ? y - (u.doom || u.egg ? 46 : 24) : y - 6);   // marks: above the name of a champion, above the bar of anything else
    if (u.kind === 'beast') continue; if (u.kind === 'minion' && !hero) { if (me.alive && u.team === 1 && u.hp < me.ad * 100 / (100 + u.armor)) { ink.strokeStyle = '#ffd35c'; ink.lineWidth = 1.5; ink.strokeRect(l - 2.5, y - 2.5, w + 5, h + 5); } continue; }
    if (hero) {
      ink.fillStyle = '#17120e99'; if (!u.egg) for (let n = 250; n < full; n += 250) ink.fillRect(l + w * n / full, y, 1, h * .6);
      const P = pool(o); if (P.max && !u.egg) { ink.fillStyle = P.css; ink.fillRect(l, y + h + 1, w * clamp(P.value / P.max, 0, 1), 2.5); if (P.mark) { ink.fillStyle = '#fff3d0'; ink.fillRect(l + w * P.mark / P.max - .5, y + h + .5, 1, 3.5); } }   // mana, energy, fury or heat; nothing for those who pay with health or not at all
      ink.beginPath(); ink.arc(l - 9, y + 6, 11, 0, 7); ink.fillStyle = '#1a120c'; ink.fill(); ink.lineWidth = 2; ink.strokeStyle = u === me ? '#ffd98a' : u.team ? '#e2705c' : '#6aa4ea'; ink.stroke(); if (u.rescue && u.rescue.until > game.time) { ink.beginPath(); ink.arc(l - 9, y + 6, 14.5, 0, 7); ink.lineWidth = 2.5; ink.strokeStyle = '#ffe08a'; ink.stroke(); }   // death will not keep this one: a gold ring around the level
      ink.fillStyle = '#fff7e6'; ink.font = 'bold 12px Georgia'; ink.fillText(o.level, l - 9, y + 10.5);
      ink.font = '13px Georgia'; ink.lineWidth = 3; ink.strokeStyle = '#17120ecc'; const label = u.egg ? t('egg') : u.frozen > game.time ? t('in stasis') : u.carried ? t('carried') : u.stunned > game.time ? t('stunned') : u.rooted > game.time && !u.castAt ? t('held') : u === me ? t('You') : u.clone && u.team === 0 ? t('Decoy') : t(o.name); ink.strokeText(label, x, y - 6); ink.fillText(label, x, y - 6);
      const end = u.doom ? u.doom.until : u.egg ? u.egg.until : 0; if (end) { const n = Math.max(0, end - game.time); ink.font = '900 21px "Arial Black", Impact, sans-serif'; ink.lineWidth = 5; ink.strokeStyle = '#120c08f2'; ink.fillStyle = u.doom ? '#ff5a48' : '#ffe08a'; const q = n >= 10 ? String(Math.ceil(n)) : n.toFixed(1); ink.strokeText(q, x, y - 23); ink.fillText(q, x, y - 23); }   // the seconds a last stand or an egg has left
      if (u.next && u.next.until > game.time) { const cx = l + w + 12, cy = y + 4.5; ink.beginPath(); ink.arc(cx, cy, 8.5, 0, 7); ink.fillStyle = '#ffcf4a'; ink.fill(); ink.lineWidth = 2; ink.strokeStyle = '#3a2408'; ink.stroke(); ink.fillStyle = '#2a1806'; ink.font = 'bold 12px Georgia'; ink.fillText(u.next.n, cx, cy + 4.2); }   // attacks that will strike harder: how many, on a gold coin beside the bar
      if (u.recall) { ink.fillStyle = '#9cc8ff'; ink.fillRect(l, y + h + 6, w * (1 - (u.recall - game.time) / 5), 3); }
      else if (u.flow && (u.flow.hold || u.flow.channel)) { const q = u.flow.hold || u.flow.channel; ink.fillStyle = '#0d0906c0'; ink.fillRect(l - 1, y + h + 5, w + 2, 5); ink.fillStyle = u.flow.hold ? '#ffc83a' : '#b48aff'; ink.fillRect(l, y + h + 6, w * clamp((game.time - q.since) / (u.flow.hold ? q.max : q.until - q.since), 0, 1), 3); }   // anybody who charges an ability up or channels one: how far it is
    } else if (!game.open(u)) { ink.font = '13px Georgia'; ink.fillStyle = '#fff7e6'; ink.fillText('🔒', x, y - 5); }
  }
  lamps.bars(ink, project, game, t);
  ink.lineJoin = 'round'; for (let i = floats.length; i--;) { const f = floats[i], life = f.pop ? 1.3 : 1.1; f.age += dt; if (f.age > life) { floats.splice(i, 1); continue; } const [x, y, front] = project(f.x + f.side * f.age, f.y + f.age * 2.6 - f.age * f.age * 1.6, f.z); if (!front) continue; const size = f.size * (mobile ? .7 : 1) * (f.pop ? 1 + Math.max(0, .2 - f.age) * 6 : 1 + Math.max(0, .12 - f.age) * 5); ink.globalAlpha = Math.min(1, (life - f.age) * 3.4); ink.font = `900 ${size}px "Arial Black", "PingFang SC", "Microsoft YaHei", Impact, sans-serif`; ink.lineWidth = Math.max(4.5, size * .24); ink.strokeStyle = '#120c08f2'; ink.strokeText(f.text, x, y); ink.fillStyle = f.color; ink.fillText(f.text, x, y);
    if (f.coin) { const r = size * .4, cx = x - ink.measureText(f.text).width / 2 - r - 4, cy = ink.textBaseline === 'middle' ? y : y - size * .36; ink.beginPath(); ink.arc(cx, cy, r, 0, 6.283); ink.fillStyle = '#ffcf4a'; ink.fill(); ink.lineWidth = Math.max(2, r * .3); ink.strokeStyle = '#3a2408'; ink.stroke(); ink.beginPath(); ink.arc(cx, cy, r * .5, 0, 6.283); ink.lineWidth = Math.max(1.2, r * .16); ink.strokeStyle = '#fff3b0'; ink.stroke(); }
    ink.globalAlpha = 1; }
  bubbles();
}

// Marks on a unit (t.tags of kits3.js): a row of small diamonds for each kind, at most two kinds, each kind in a color of its own
function tagPips(u, v, x, y) {
  const now = game.time, pop = Math.max(0, 1 - (performance.now() - (v.tagAt || 0)) / 220); let kinds = 0, wide = 0;
  for (const name in u.tags) { const m = u.tags[name]; if (!m || !(m.until > now) || !m.n) continue; if (++kinds > 2) break; wide += (m.n > 5 ? 30 : m.n * 12) + 8; } if (!kinds) return;
  let at = x - (wide - 8) / 2; kinds = 0; ink.lineWidth = 2; ink.strokeStyle = '#120c08';
  for (const name in u.tags) {
    const m = u.tags[name]; if (!m || !(m.until > now) || !m.n) continue; if (++kinds > 2) break; let c = tagColors.get(name); if (!c) tagColors.set(name, c = TAG_COLORS[tagColors.size % TAG_COLORS.length]);
    const many = m.n > 5, n = many ? 1 : m.n, r = 5.2 + pop * 2.6; ink.globalAlpha = m.until - now < 1 ? .45 + .55 * (m.until - now) : 1; ink.fillStyle = c;
    for (let i = 0; i < n; i++) { const cx = at + 6 + i * 12; ink.beginPath(); ink.moveTo(cx, y - r); ink.lineTo(cx + r, y); ink.lineTo(cx, y + r); ink.lineTo(cx - r, y); ink.closePath(); ink.stroke(); ink.fill(); }
    if (many) { ink.font = 'bold 13px Georgia'; ink.lineWidth = 3.5; ink.strokeText(m.n, at + 22, y + 4.5); ink.fillText(m.n, at + 22, y + 4.5); ink.lineWidth = 2; } at += (many ? 30 : m.n * 12) + 8;
  }
  ink.globalAlpha = 1;
}
// What a champion pays with, for the thin bar under its health: mana, energy, fury or heat. One object, filled anew at every call
const POOL = { kind: 'mana', value: 0, max: 1, mark: 0, hot: 0, css: '' }, POOL_CSS = { mana: '#6fa8ee', energy: '#f2d24a', fury: '#f06a4a', heat: '#ff9a3a', blood: '', none: '' };
function pool(u) {
  const R = CHAMPIONS[u.champion].resource, kind = R ? R.kind : 'mana', F = u.flow, hot = kind === 'heat' && !!F && F.hot > game.time; POOL.kind = kind; POOL.css = hot ? '#ff3a2a' : POOL_CSS[kind]; POOL.mark = kind === 'fury' ? R.need : 0; POOL.hot = hot ? F.hot - game.time : 0;
  if (kind === 'mana' || kind === 'energy') { POOL.value = u.mana; POOL.max = u.maxMana; } else if (kind === 'fury') { POOL.value = F ? F.fury : 0; POOL.max = R.max; } else if (kind === 'heat') { POOL.value = hot ? R.max : F ? F.heat : 0; POOL.max = R.max; } else POOL.value = POOL.max = 0;
  return POOL;
}

let chartBase = null, chartId = ''; const faces = new Image(); faces.src = 'art/faces.webp';
function minimap() {
  const w = map.width, h = map.height, big = field.big, X = x => (x + field.W) / (field.W * 2) * w, Y = z => (z / field.D * (big ? .5 : .42) + .5) * h;
  if (chartId !== field.id) {
    chartId = field.id; chartBase = document.createElement('canvas'); chartBase.width = w; chartBase.height = h; const g = chartBase.getContext('2d'), line = (p, c, width) => { g.strokeStyle = c; g.lineWidth = width; g.beginPath(); for (const [x, z] of p) g.lineTo(X(x), Y(z)); g.stroke(); }; g.lineCap = g.lineJoin = 'round'; g.fillStyle = big ? '#3a5230' : field.look === 'ice' ? '#8fb2cc' : '#8c8468'; g.fillRect(0, 0, w, h);
    if (big) { line([[-field.W, -field.D], [field.W, field.D]], '#2f7f8c', 28); for (const l in field.lanes) line(field.routes[l].p, '#b39a68', 21); for (const t of [0, 1]) { const c = field.core(t); g.fillStyle = '#a7a295'; g.beginPath(); g.arc(X(c.x), Y(c.z), 46, 0, 7); g.fill(); } for (const [a, b, c, d, q] of field.walls) line([[a, b], [c, d]], '#1b2a1c', Math.max(4, q * 2 * w / (field.W * 2))); } for (const [a, b, c, d, q] of field.brush) line([[a, b], [c, d]], field.look === 'ice' ? '#dff4fb' : '#79a63e', q * 1.7 * w / (field.W * 2));
  }
  chart.drawImage(chartBase, 0, 0);
  if (big) { chart.imageSmoothingEnabled = true; minimap.dark ||= document.createElement('canvas'); if (minimap.dark.width !== mist.w || minimap.dark.height !== mist.h) Object.assign(minimap.dark, { width: mist.w, height: mist.h }); const g = minimap.dark.getContext('2d'), im = g.createImageData(mist.w, mist.h); for (let j = 0; j < mist.h; j++) for (let i = 0; i < mist.w; i++) im.data[(j * mist.w + i) * 4 + 3] = mist.bytes[(mist.h - 1 - j) * mist.w + i] * .55; g.putImageData(im, 0, 0); chart.drawImage(minimap.dark, 0, 0, w, h); }
  const see = 13 * Math.max(1, W / H / 1.6); chart.strokeStyle = big ? '#fffaf0' : '#fffaf0aa'; chart.lineWidth = 2; if (big) chart.strokeRect(X(focus.x - see), Y(focus.z - 9), X(see) - X(-see), Y(18) - Y(0)); else chart.strokeRect(X(focus.x - see), 5, X(see) - X(-see), h - 10);
  for (const c of game.camps) if (c.alive && !isBoss(c)) { chart.fillStyle = campColor(c); chart.beginPath(); chart.arc(X(c.x), Y(c.z), 4, 0, 7); chart.fill(); }   // the pits get a sign of their own, see below
  for (const r of game.relics) if (game.time >= r.at) { chart.fillStyle = '#7dff8a'; chart.fillRect(X(r.x) - 4, Y(r.z) - 1.5, 8, 3); chart.fillRect(X(r.x) - 1.5, Y(r.z) - 4, 3, 8); }
  for (const u of game.units) {
    if (!u.alive || u.kind === 'beast' || (u.team && u.hidden > game.time && !game.bared(u)) || !sees(u)) continue; chart.fillStyle = u === me ? '#58c04c' : u.team ? '#e04a36' : '#3f86e0'; const hero = u.kind === 'hero' || !!u.clone, q = { minion: 3, hero: 9, tower: 7, crystal: 6, nexus: 12 }[u.kind];   // a clone shows as the face it copies
    if (u.solid) { chart.fillRect(X(u.x) - q, Y(u.z) - q, q * 2, q * 2); chart.strokeStyle = '#1b1712'; chart.lineWidth = 1.5; chart.strokeRect(X(u.x) - q, Y(u.z) - q, q * 2, q * 2); } else { const r = hero ? big ? 17 : 13 : q; chart.beginPath(); chart.arc(X(u.x), Y(u.z), r, 0, 7); chart.fill(); if (hero) { const n = FACES.indexOf(u.champion), s = faces.naturalWidth / 8; if (s) { chart.save(); chart.clip(); chart.drawImage(faces, n % 8 * s, (n / 8 | 0) * s, s, s, X(u.x) - r, Y(u.z) - r, r * 2, r * 2); chart.restore(); } chart.strokeStyle = u === me ? '#ffd76a' : u.team ? '#f0584a' : '#5fa4ff'; chart.lineWidth = u === me ? 4.5 : 3.5; chart.stroke(); } }
  }
  if (mapAim && flow && me.alive) for (const K of flow.keys) if (K.aim === 'map' && K.rank && K.left <= 0) { const px = X(mapAim.x), py = Y(mapAim.z); chart.strokeStyle = '#bfeaff'; chart.lineWidth = 2.5; chart.beginPath(); chart.arc(px, py, 11, 0, 7); chart.moveTo(px - 17, py); chart.lineTo(px + 17, py); chart.moveTo(px, py - 17); chart.lineTo(px, py + 17); chart.stroke(); if (K.width) { chart.setLineDash([7, 6]); chart.beginPath(); chart.moveTo(X(me.x), Y(me.z)); chart.lineTo(px, py); chart.stroke(); chart.setLineDash([]); } break; }   // an ability that reaches anywhere is ready: a cross where the pointer aims on the little map
  chartGoals(chart, X, Y, game, sees);   // dragons, the Bellwether and the wyrm while somebody sees them, and the stretches of river a team owns
  lamps.chart(chart, X, Y, game);
}

// ---------------------------------------------------------------- HUD
const slots = [];
// The watchfire on 2 and the trinket on 4, where the map has fog. sight: which of the two; count: the little number; none: nothing to use right now
const sightSlots = () => !me.trinket ? [] : [{ key: '2', name: ITEMS.watchfire.name, item: 'watchfire', text: ITEMS.watchfire.text, small: 1, sight: 'watchfire', at: () => 0, long: 1, count: () => me.fires, none: () => !me.fires },
  { key: '4', name: ITEMS[me.trinket].name, item: me.trinket, text: ITEMS[me.trinket].text, small: 1, sight: 'trinket', at: () => me.trinket === 'hooded' && !me.lamps ? Math.max(me.lampAt, me.trinketAt) : me.trinketAt, long: () => me.trinket === 'hooded' ? refill(game.time) : sweepWait(game.time), count: me.trinket === 'hooded' ? () => me.lamps : null, none: () => me.trinket === 'hooded' && !me.lamps }];
function makeHud() {
  const box = $('#skills'); box.textContent = ''; slots.length = 0; hud.trinket = me.trinket;
  const list = [...CHAMPIONS[me.champion].skills.map((s, i) => ({ ...s, i, ready: () => game.ready(me, i), at: () => me.cds[i] })),
    ...me.spells.map((id, i) => ({ ...SPELLS[id], id, key: 'DF'[i], small: 1, slot: i, at: () => SPELLS[id].again?.(game, me) ? 0 : me.cds2[i], long: SPELLS[id].cd * (me.spellHaste || 1) })),   // the two spells chosen before the match
    { key: '1', name: ITEMS.coffee.name, item: 'coffee', text: ITEMS.coffee.text, small: 1, at: () => me.sipping, long: 8 }, ...sightSlots()];
  list.forEach((s, n) => {
    const b = document.createElement('button'); b.className = 'skill' + (s.small ? ' small' : '') + (s.key === 'R' && !s.forms?.swap ? ' ult' : ''); b.dataset.k = s.key; /* the key that swaps two forms is no ultimate */ b.setAttribute('aria-label', `${s.key}: ${s.name}`);
    b.innerHTML = `<em></em><span></span><div class="pips"></div><div class="veil" hidden></div><div class="up">+</div><div class="info"></div>`;
    b.querySelector('em').textContent = mobile ? '' : s.key; b.querySelector('span').style.cssText = artOf(s);
    if (s.i !== undefined) { b.querySelector('.pips').innerHTML = '<i></i>'.repeat(s.i === 3 ? 3 : 5); b.insertAdjacentHTML('beforeend', '<i class="ring"></i><i class="fill"></i><u class="stock"></u><u class="tag"></u>'); }   // ring: a recast is open; fill: a charge-up; stock: charges; tag: the step of a combo, or the other form's cooldown
    b.querySelector('.up').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); game.learn(me, s.i); });
    if (mobile) dragCast(b, n); else b.addEventListener('click', () => { if (!game.learn(me, s.i ?? 9)) use(n); b.blur(); });
    box.append(b); slots.push({ s, b, veil: b.querySelector('.veil'), pips: [...b.querySelectorAll('.pips i')], info: b.querySelector('.info'), art: b.querySelector('span'), stock: b.querySelector('.stock'), tag: b.querySelector('.tag'), face: null, rank: -1, count: s.key === '1' || s.count ? b.appendChild(Object.assign(document.createElement('u'), { className: 'count' })) : null });
  });
  if (me.page) { const k = RUNES[me.page.key], b = make('div', 'skill passive rune'), n = make('div', 'info'); b.append(styled('span', iconStyle(k.icon)), make('em', '', '')); n.append(make('b', '', t(k.name)), make('p', '', t(k.text)), make('p', 'num', [...me.page.minor, ...me.page.extra, ...me.page.shards].map(id => t(RUNES[id].name)).join(' · '))); b.append(n); box.prepend(b); }
  $('#face').style.cssText = faceStyle(me.champion); const P = CHAMPIONS[me.champion].passive; hud.counter = null; if (P) { const b = make('div', 'skill passive'); b.append(styled('span', artOf(P)), make('em', '', '')); const n = make('div', 'info'); n.append(make('b', '', t(P.name)), make('p', '', t(P.text))); b.append(n, hud.counter = make('u', 'count')); box.prepend(b); }
}
const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };
const meter = (m, a, b, label) => { m.firstChild.style.transform = m.children[1].style.transform = `scaleX(${b ? clamp(a / b, 0, 1) : 0})`; text(m.lastChild, label); };
// One ability button from what kits2.js says about its key: the face it shows, charges, an open recast, a toggle that is on, a charge-up, overheating, the other form
function keyLook(o, K) {
  const b = o.b, c = K.charges, rc = K.recast, held = K.charging !== null;
  if (o.face !== K.skill) { if (o.face) { b.classList.remove('flip'); void b.offsetWidth; b.classList.add('flip'); } o.face = K.skill; o.art.style.cssText = iconStyle(K.icon); b.setAttribute('aria-label', `${K.key}: ${t(K.name)}`); b.dataset.pays = K.pays; }
  b.classList.toggle('on', K.on || K.channeling); b.classList.toggle('locked', K.locked); b.classList.toggle('fierce', K.furious && K.rank > 0); b.classList.toggle('held', held); b.classList.toggle('again', !!rc && !held);
  if (held) b.style.setProperty('--f', K.charging.toFixed(3));
  if (rc) { if (o.until !== rc.until) { o.until = rc.until; o.win = Math.max(rc.left, .2); } b.style.setProperty('--left', clamp(rc.left / o.win, 0, 1).toFixed(3)); }   // the ring shrinks with the time left for the next press
  text(o.stock, c ? String(c.have) : ''); if (c) { o.stock.style.setProperty('--p', c.have < c.max ? `${clamp(1 - c.next / c.every, 0, 1) * 100}%` : '100%'); o.stock.classList.toggle('out', !c.have); }
  const tag = rc ? `${rc.step}/${rc.steps}` : K.other > 0 ? `⇄${Math.ceil(K.other)}` : ''; text(o.tag, tag); if (tag) o.tag.classList.toggle('step', !!rc);
}
// The magazine of the basic attacks: one bullet for every shot, a sweep under them while it reloads
function magazine(el, m) {
  el.hidden = !m; if (!m) return; if (el.children.length !== m.max) { el.textContent = ''; for (let i = 0; i < m.max; i++) el.append(make('i')); }
  for (let i = 0; i < m.max; i++) el.children[i].classList.toggle('on', i < m.have); el.classList.toggle('last', m.have === 1); el.classList.toggle('load', m.reloading > 0); if (m.reloading > 0) el.style.setProperty('--load', `${clamp(1 - m.reloading / m.s, 0, 1) * 100}%`);
}
function hud() {
  if (hud.trinket !== me.trinket) makeHud();   // the other trinket was taken at the shop
  text($('#kb'), String(game.kills[0])); text($('#kr'), String(game.kills[1])); text($('#clock'), ui.clock(game.time));
  if ((hud.teamAt || 0) < performance.now()) { hud.teamAt = performance.now() + 200; teams(); const a = XP[me.level - 1], b = XP[me.level]; $('#who').style.setProperty('--xp', `${b ? clamp((me.xp - a) / (b - a), 0, 1) * 100 : 100}%`); }
  if ((hud.goalAt || 0) < performance.now()) { hud.goalAt = performance.now() + 200; topbar($('#goals'), game, t); hornButton($('#horn'), game, me, t); }
  text($('#lvl'), String(me.level)); text($('#gold'), ui.gold(me.gold));
  flow = flowHud(game, me); const R = flow ? flow.resource : null, kind = R ? R.kind : 'mana', hp = $('#hp'), mp = $('#mp');
  meter(hp, me.hp, me.maxHp, `${Math.ceil(me.hp)} / ${me.maxHp | 0}`); if (hp.max !== me.maxHp) { hp.max = me.maxHp; hp.style.setProperty('--tick', `${10000 / me.maxHp}%`); }
  // The second bar: mana or energy as they stand, fury with a mark where the stronger casts begin, heat with a countdown while overheated; nothing for health and for no price at all
  if (mp.dataset.kind !== kind) { mp.dataset.kind = kind; mp.hidden = kind === 'blood' || kind === 'none'; $('#mid').classList.toggle('solo', mp.hidden); mp.style.setProperty('--mark', R && R.mark ? `${R.mark / R.max * 100}%` : '-9%'); }
  if (!mp.hidden) { const a = R ? R.value : me.mana, b = R ? R.max : me.maxMana, hot = R ? R.hot : 0; meter(mp, a, b, hot > 0 ? `${t('Overheated')} ${hot.toFixed(1)}` : kind === 'fury' || kind === 'heat' ? `${Math.floor(a)} / ${b}` : `${Math.ceil(a)} / ${b | 0}`); mp.classList.toggle('hot', hot > 0); mp.classList.toggle('high', kind === 'fury' && a >= R.mark); if (kind === 'heat') mp.style.setProperty('--heat', (a / b).toFixed(2)); }
  { const el = $('#flow'), form = flow && flow.forms ? flow.forms[flow.form] || '' : '', mag = flow ? flow.magazine : null, n = flow && flow.counter !== null && flow.counter !== undefined ? String(flow.counter) : me.count !== undefined ? String(me.count) : '';   // above the bar: the form, the magazine, and (on a phone, where the passive has no button) its counter
    text(el.children[0], t(form)); el.children[0].hidden = !form; magazine(el.children[1], mag); text(el.children[2], mobile && !mag ? n : ''); el.children[2].hidden = !(mobile && !mag && n); if (hud.counter) text(hud.counter, n); }
  for (const o of slots) {
    const { s, b, veil } = o, K = flow && s.i !== undefined ? flow.keys[s.i] : null, busy = !!K && (K.channeling || K.charging !== null), left = busy ? 0 : K ? K.left : s.at() - game.time, k = s.i === undefined ? 1 : me.ranks[s.i], total = K ? K.total : (typeof s.long === 'function' ? s.long() : s.long) || s.cd[Math.max(0, k - 1)] * 100 / (100 + me.haste), can = s.i !== undefined && game.canLearn(me, s.i);   // K: what the key holds right now (kits2.js)
    b.classList.toggle('none', !k || s.key === '1' && !me.coffee || typeof s.none === 'function' && s.none()); b.classList.toggle('dry', K ? K.dry && !busy : !!k && s.i !== undefined && me.mana < s.cost[k - 1]); b.classList.toggle('can', can);
    if (left <= 0 && !veil.hidden && k) { b.classList.remove('back'); void b.offsetWidth; b.classList.add('back'); } veil.hidden = left <= 0; if (left > 0) { veil.style.setProperty('--cd', `${clamp(left / (total || 1), 0, 1) * 100}%`); text(veil, left > 1 ? String(Math.ceil(left)) : left.toFixed(1)); }
    if (o.count) text(o.count, String(s.count ? s.count() : me.coffee));
    if (K) keyLook(o, K);
    const also = s.also ? s.also(me) : '', mark = k + also + ui.stamp() + (K ? `|${K.face}|${flow.form}|${K.recast ? K.recast.step : 0}` : ''); if (o.rank !== mark || (K && o.told !== K.skill)) { o.rank = mark; o.told = K && K.skill; o.pips.forEach((p, i) => p.classList.toggle('on', i < k)); ui.about(o.info, K ? K.skill : s, k, also, K); }   // the tooltip (panels.js) follows the face of the key, the rank and the numbers of the champion
  }
  const bag = me.items.join() + lang(); if (bag !== hud.bag) { hud.bag = bag; const el = $('#items'); el.textContent = ''; for (let i = 0; i < 6; i++) { const id = me.items[i], b = make('span'); if (id) { b.style.cssText = itemStyle(id); b.title = `${t(ITEMS[id].name)}\n${bonuses(ITEMS[id])}\n${t(ITEMS[id].text || '')}`; } el.append(b); } }
  const next = game.wishes(me).find(i => !me.items.includes(i)); $('#shopOpen').classList.toggle('ready', game.canShop(me) && !!next && me.gold >= Math.min(400, game.price(me, next).cost));
  if ((hud.statAt || 0) < performance.now()) { hud.statAt = performance.now() + 250; showStats(); }
  const gifts = me.buffs.filter(b => b.until > game.time && GIFTS[b.gift || b.of]).map(b => `${t(GIFTS[b.gift || b.of] || '')} ${Math.ceil(b.until - game.time)}s`).join('   '); text($('#gifts'), gifts);
  ui.tick();   // panels.js: the death screen, the recall bar, the target panel, ally portraits, the open score table
  if (performance.now() > tipUntil) text($('#tip'), t(hint()));
  if (!$('#shop').hidden && (hud.shopAt || 0) < performance.now()) { hud.shopAt = performance.now() + 300; stock(); }
}
// ---- Both teams at the top: who is alive, how healthy, and who comes back when
function teams() {
  for (const [id, team] of [['#blues', 0], ['#reds', 1]]) {
    const el = $(id), list = game.heroes.filter(h => h.team === team), stamp = list.map(h => h.id).join(); if (el.dataset.stamp !== stamp) { el.dataset.stamp = stamp; el.textContent = ''; for (const h of list) { const d = make('div', h === me ? 'me' : ''); d.title = t(h.name); d.append(styled('i', faceStyle(h.champion)), make('b'), make('u'), make('s')); d.lastChild.append(make('span')); el.append(d); } }
    list.forEach((h, i) => { const d = el.children[i]; d.classList.toggle('out', !h.alive); text(d.children[1], h.alive ? '' : String(Math.max(1, Math.ceil(h.respawn - game.time)))); text(d.children[2], String(h.level)); d.lastChild.firstChild.style.width = `${h.alive ? clamp(h.hp / h.maxHp, 0, 1) * 100 : 0}%`; });
  }
}
// ---- Attributes, with where they come from
const pct = v => `${Math.round(v * 100)}%`;
function attributes(u) {
  const c = CHAMPIONS[u.champion], n = u.level - 1, b = k => c.base[k] + (c.grow[k] || 0) * n, cutBy = v => Math.round(v / (100 + v) * 100), R0 = Math.round;
  const row = (icon, name, value, note, base, bonus) => ({ icon, name, value, note, base, bonus });
  return [row('⚔', 'Attack damage', R0(u.ad), t('Damage of every basic attack.'), R0(b('ad')), R0(u.ad - b('ad'))), row('✦', 'Ability power', R0(u.ap), t('Makes most spells stronger.'), 0, R0(u.ap)),
    row('⛨', 'Armor', R0(u.armor), t('Physical damage is reduced by {n}%.', { n: cutBy(u.armor) }), R0(b('armor')), R0(u.armor - b('armor'))), row('❖', 'Resistance', R0(u.mr), t('Magic damage is reduced by {n}%.', { n: cutBy(u.mr) }), R0(b('mr')), R0(u.mr - b('mr'))),
    row('➶', 'Attack speed', u.as.toFixed(2), t('Attacks per second. {n}% above your base speed.', { n: R0((u.as / c.base.as - 1) * 100) }), c.base.as.toFixed(2), (u.as - c.base.as).toFixed(2)), row('⟳', 'Haste', R0(u.haste), t('Abilities recharge {n}% sooner.', { n: cutBy(u.haste) }), 0, R0(u.haste)),
    row('✸', 'Critical chance', pct(u.crit), t('Chance that an attack deals 190% damage.'), '0%', pct(u.crit)), row('➤', 'Speed', game.speed(u).toFixed(1), t('Meters per second.'), c.base.ms.toFixed(1), (game.speed(u) - c.base.ms).toFixed(1)),
    row('♥', 'Lifesteal', pct(u.steal), t('Part of the attack damage that comes back as health.'), '0%', pct(u.steal)), row('◎', 'Range', u.range.toFixed(1), '', c.base.range.toFixed(1), (u.range - c.base.range).toFixed(1)), row('⛏', 'Armor ignored', pct(u.fx.drill), '', '0%', pct(u.fx.drill)), row('⚡', 'Resistance ignored', pct(u.fx.pierce), '', '0%', pct(u.fx.pierce)),
    row('✚', 'Health per second', (u.regen).toFixed(1), '', (1.4 + n * .22).toFixed(1), (u.regen - 1.4 - n * .22).toFixed(1)), row('❍', 'Mana per second', (2.4 + u.level * .28 + (u.manaRegen || 0)).toFixed(1), '', (2.4 + u.level * .28).toFixed(1), (u.manaRegen || 0).toFixed(1))];
}
function showStats() {
  const el = $('#stats'), list = attributes(me); if (el.children.length !== list.length) { el.textContent = ''; for (const a of list) { const d = make('div'); d.append(make('i', '', a.icon), make('small'), make('b'), make('div', 'info')); el.append(d); } }
  list.forEach((a, i) => { const d = el.children[i]; text(d.children[1], t(a.name)); text(d.children[2], String(a.value)); d.classList.toggle('up', parseFloat(a.bonus) > 0); text(d.children[3], `${t(a.name)} ${a.value}\n${a.note ? a.note + '\n' : ''}${t('Base {a}, bonus {b}', { a: a.base, b: a.bonus })}`); });
}
// The numbers of an ability, read from its own rules
function numbers(s, k, u) {
  if (s.nums) return s.nums.map(([kind, list, by]) => { let total = list[Math.min(k, list.length) - 1]; const extra = []; for (const q of ['ap', 'ad', 'maxHp']) if (by[q]) { total += (u ? u[q] : 0) * by[q]; extra.push(`${Math.round(by[q] * 1000) / 10}% ${t({ ap: 'ability power', ad: 'attack damage', maxHp: 'maximum health' }[q])}`); } return `${t(kind)} ${list.join(' / ')}${extra.length ? ' + ' + extra.join(' + ') : ''}${u ? ` (${t('now {n}', { n: Math.round(total) })})` : ''}`; });
  const src = s.cast.toString().replace(/\s+/g, ' '), out = [], seen = new Set();
  for (const m of src.matchAll(/at\(\[([\d., ]+)\], k\)/g)) {
    const before = src.slice(Math.max(0, m.index - 70), m.index), after = src.slice(m.index + m[0].length, m.index + m[0].length + 70), kind = [...before.matchAll(/(damage|mend|shield|buffs|empower)/g)].pop()?.[1] || (/shield\(/.test(src) ? 'shield' : 'damage'); if (kind === 'buffs') continue;
    const list = m[1].split(',').map(Number), extra = []; let total = list[Math.min(k, list.length) - 1]; for (const q of after.split(/[;{]|'\)|, '/)[0].matchAll(/u\.(ap|ad|maxHp) \* ([\d.]+)/g)) { total += (u ? u[q[1]] : 0) * +q[2]; extra.push(`${Math.round(+q[2] * 1000) / 10}% ${t({ ap: 'ability power', ad: 'attack damage', maxHp: 'maximum health' }[q[1]])}`); }
    const line = `${t({ mend: 'healing', shield: 'shield' }[kind] || 'damage')} ${list.join(' / ')}${extra.length ? ' + ' + extra.join(' + ') : ''}${u ? ` (${t('now {n}', { n: Math.round(total) })})` : ''}`; if (!seen.has(line)) { seen.add(line); out.push(line); }
  }
  return out;
}
function hint() {
  if (me.points && game.time < 90) return mobile ? 'Tap the gold + to learn an ability.' : 'You have a point to spend: click the gold + above an ability, or press Shift with its key.';
  if (game.time < 7) return mobile ? 'Follow the road toward the enemy. The first troops leave soon.' : 'Right click the ground to walk. The first troops leave in a moment.';
  if (me.lane !== 'jungle' && game.time > 7 && game.time < 60 && me.cs < 2) return 'Land the last hit on red troops to earn gold. A gold frame marks the ones you can finish.';
  if (me.lane === 'jungle' && game.time > 20 && game.time < 70 && !me.cs) return 'You are the jungler: fight the beasts between the lanes (gold dots on the map).';
  if (me.trinket === 'hooded' && game.time > 75 && game.time < 150 && me.vision < 1 && !game.atHome(me)) return mobile ? 'Tap the lantern button to set a hidden lantern: it watches the ground around it for a minute and a half.' : 'Press 4 to set a hidden lantern: it watches the ground around it for a minute and a half.';
  if (me.alive && me.hp < me.maxHp * .3 && !game.atHome(me)) return mobile ? 'Low on health: step back, drink a potion, or tap Home.' : 'Low on health: step back, drink a potion (1), or go home (B).';
  const t = game.units.find(u => u.kind === 'tower' && u.team === 1 && u.alive && Math.hypot(u.x - me.x, u.z - me.z) < u.range + 3);
  if (t && me.alive && !game.units.some(m => m.kind === 'minion' && m.alive && m.team === 0 && Math.hypot(m.x - t.x, m.z - t.z) < t.range)) return 'Careful: without your troops in front, the tower shoots at you.';
  if (game.time > nextHint && !game.atHome(me) && me.alive) { const b = CHAMPIONS[me.champion].build.find(i => !me.items.includes(i)); if (b && me.gold >= Math.min(1300, game.price(me, b).cost)) return 'You can upgrade your equipment: go home (B) and open the shop (P).'; }
  return '';
}
const nextHint = 60;

// ---- The shop: parts, combinations, finished pieces
const KINDS = { All: () => true, Attack: i => i.ad || i.as || i.crit || i.steal, Magic: i => i.ap || i.mana || i.haste, Defense: i => i.hp || i.armor || i.mr, Shoes: i => i.ms || i.shoes }; let kind = 'All', chosen = null, inBag = -1;
const bonuses = i => [...[['ad', 'Attack damage'], ['ap', 'Ability power'], ['hp', 'Health'], ['mana', 'Mana'], ['armor', 'Armor'], ['mr', 'Resistance'], ['haste', 'Haste'], ['regen', 'Health per second'], ['ms', 'Speed']].filter(([k]) => i[k]).map(([k, n]) => `+${i[k]} ${t(n)}`), ...[['as', 'Attack speed'], ['crit', 'Critical chance'], ['steal', 'Lifesteal']].filter(([k]) => i[k]).map(([k, n]) => `+${pct(i[k])} ${t(n)}`)].join('\n');
function buy(id) { if (game.buy(me, id)) { inBag = -1; stock(true); } else { sound('no'); const bag = me.items; text($('#shopNote'), !game.canShop(me) ? t(NOSHOP()) : barred(id) ? t('Needs Smite the Beast') : ITEMS[id].jungle && bag.some(i => ITEMS[i].jungle) && !quote(bag, id).uses.some(i => ITEMS[i].jungle) ? t('One jungle item is enough.') : ITEMS[id].shoes && bag.some(i => ITEMS[i].shoes) && !quote(bag, id).uses.some(i => ITEMS[i].shoes) ? t('One pair of shoes is enough.') : ITEMS[id].start && bag.some(i => ITEMS[i].start) ? t('One starting item is enough.') : id === 'watchfire' && me.fires ? t('You can carry one watchfire at a time.') : id === me.trinket ? t('That is the trinket you carry.') : bag.length >= 6 && !ITEMS[id].sight ? t('The bag is full.') : t('{n} gold', { n: `${me.gold | 0} / ${quote(bag, id).cost}` })); stock.hold = performance.now() + 1800; } }
const barred = id => !!ITEMS[id].jungle && !me.spells.includes('smite');   // the jungle line is for those who brought Smite the Beast
function tile(id) { const b = make('button', 'ware' + (barred(id) ? ' shut' : '')); b.dataset.id = id; b.title = t(ITEMS[id].name) + (barred(id) ? ` (${t('Needs Smite the Beast')})` : ''); b.append(styled('i', itemStyle(id)), make('span', '', '')); b.onclick = () => { chosen = id; inBag = -1; stock(true); }; b.ondblclick = () => buy(id); b.oncontextmenu = e => { e.preventDefault(); buy(id); }; return b; }
function stock(fresh) {
  const list = $('#stock'), here = game.canShop(me), build = game.wishes(me); chosen ||= build.find(i => !me.items.includes(i)) || build[0];
  text($('#purse'), t('{n} gold', { n: me.gold | 0 })); if ((stock.hold || 0) < performance.now()) text($('#shopNote'), t(here ? 'Parts you own lower the price. Double click to buy.' : NOSHOP()));
  const key = kind + lang() + me.champion + build[0]; if (stock.key !== key) {
    stock.key = key; fresh = true; const f = $('#filters'); f.textContent = ''; for (const k in KINDS) { const b = make('button', '', t(k)); b.setAttribute('aria-checked', k === kind); b.onclick = () => { kind = k; stock(true); }; f.append(b); }
    list.textContent = ''; const section = (name, ids) => { if (!ids.length) return; const d = make('div', 'shelf'); d.append(...ids.map(tile)); list.append(make('h3', '', t(name)), d); };
    section('Recommended', build); section('To begin with', Object.keys(ITEMS).filter(id => (!ITEMS[id].tier || ITEMS[id].start) && !ITEMS[id].sight && (kind === 'All' || KINDS[kind](ITEMS[id])))); if (me.trinket && kind === 'All') section('Sight', Object.keys(ITEMS).filter(id => ITEMS[id].sight)); if (!field.brawl) section('Jungle', Object.keys(ITEMS).filter(id => ITEMS[id].jungle && (kind === 'All' || KINDS[kind](ITEMS[id])))); for (const [n, name] of [[1, 'Parts'], [2, 'Combined'], [3, 'Finished']]) section(name, Object.keys(ITEMS).filter(id => ITEMS[id].tier === n && !ITEMS[id].start && !ITEMS[id].jungle && KINDS[kind](ITEMS[id])));
  }
  for (const b of list.querySelectorAll('.ware')) { const id = b.dataset.id, { cost } = game.price(me, id); text(b.lastChild, String(cost)); b.classList.toggle('able', here && me.gold >= cost && !barred(id)); b.classList.toggle('own', me.items.includes(id) || id === me.trinket || (id === 'watchfire' && me.fires > 0)); b.classList.toggle('on', id === chosen); }
  const stamp = chosen + me.items.join() + here + (me.gold >= game.price(me, chosen).cost) + inBag + me.trinket + me.fires; if (!fresh && stock.stamp === stamp) return; stock.stamp = stamp;
  const d = $('#detail'), item = ITEMS[chosen], { cost, uses } = game.price(me, chosen); d.textContent = ''; const head = make('div', 'head'); head.append(styled('i', itemStyle(chosen)), make('h3', '', t(item.name))); d.append(head, make('p', 'gain', bonuses(item))); if (item.text) d.append(make('p', 'power', t(item.text))); if (barred(chosen)) d.append(make('p', 'need', t('Needs Smite the Beast')));
  if (item.from) { const left = me.items.slice(), tree = (id, depth) => { const n = make('div', 'node'), k = holds(left, id), own = depth > 0 && k >= 0, b = tile(own ? left.splice(k, 1)[0] : id); text(b.lastChild, own ? '✓' : String(ITEMS[id].cost)); b.classList.toggle('own', own); n.append(b); if (ITEMS[id].from && !own) { const r = make('div', 'parts'); for (const q of ITEMS[id].from) r.append(tree(q, depth + 1)); n.append(r); } return n; }; d.append(make('h4', '', t('Made of')), tree(chosen, 0)); }
  const into = Object.keys(ITEMS).filter(id => ITEMS[id].from?.includes(ITEMS[chosen].like || chosen)); if (into.length) { const r = make('div', 'shelf'); r.append(...into.map(id => { const b = tile(id); text(b.lastChild, String(game.price(me, id).cost)); return b; })); d.append(make('h4', '', t('Goes into')), r); }
  const go = make('button', 'primary', t(uses.length ? 'Upgrade for {n}' : cost ? 'Buy for {n}' : 'Take it, free of charge', { n: cost })); go.disabled = !here || me.gold < cost || barred(chosen); go.onclick = () => buy(chosen); d.append(go);
  d.append(make('h4', '', t('Your bag'))); const bag = make('div', 'shelf'); me.items.forEach((id, i) => { const b = tile(id); text(b.lastChild, ''); b.classList.toggle('on', i === inBag); b.onclick = () => { chosen = id; inBag = i; stock(true); }; b.ondblclick = null; bag.append(b); }); d.append(bag);
  if (inBag >= 0 && me.items[inBag]) { const s = make('button', '', t('Sell for {n}', { n: Math.round(ITEMS[me.items[inBag]].cost * .7) })); s.disabled = !here; s.onclick = () => { game.sell(me, inBag); inBag = -1; stock(true); }; d.append(s); }
}
// ---- The panels around a match are in panels.js: loading screen, score table, kill feed, death screen, target panel, results
const ui = panels({ get game() { return game; }, get me() { return me; }, get armed() { return armed; }, get paused() { return paused; }, get flow() { return flow; }, mobile, views, sees, under, pool, faceStyle, iconStyle, itemStyle, artOf, styled, numbers, menu, leave });
function score(title, verdict) { ui.score(title, verdict); }   // without a title: the table behind Tab; with one: the results after the match
function finish({ winner, unit }) {
  for (let i = 0; i < 10; i++) setTimeout(() => { burst(unit.x + rnd(-2, 2), rnd(.5, 4), unit.z + rnd(-2, 2), i % 2 ? 0xfffaf0 : model.TEAM[unit.team], 40, 8, 10, 2.4); shake(1); sound('boom'); }, i * 170);
  finish.at = unit; const g = game; $('#shop').hidden = true;
  setTimeout(() => { if (game !== g) return; sound(winner ? 'lose' : 'win'); score(winner ? 'Defeat' : 'Victory!', winner ? 'Our crystal is broken. Gather the team and try again.' : 'Their crystal is dust, and the valley sings your name.'); }, 2300);
}

// ---------------------------------------------------------------- Input
const mouse = { x: 0, y: 0, down: false }, ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0), hitPoint = new T.Vector3();
function onGround(px, py) { ray.setFromCamera(new T.Vector2(px / W * 2 - 1, -py / H * 2 + 1), camera); return ray.ray.intersectPlane(ground, hitPoint) ? { x: hitPoint.x, z: hitPoint.z } : { x: me.x, z: me.z }; }
function under(px, py, any) {   // the whole figure counts, from the feet to above the head: a near miss must not turn into a walk toward the enemy
  let best = null, close = 9;
  for (const u of game.wards.length ? game.units.concat(game.wards) : game.units) {
    if (!u.alive || (any ? u === me : u.team === 0) || (u.team !== 0 && (!game.visible(u) || !sees(u)))) continue; const v = views.get(u.id); if (!v) continue; const hero = v.hero === true, big = u.solid;
    const [x0, y0, front] = project(u.x, 0, u.z); if (!front || x0 < -200 || x0 > W + 200 || y0 < -200 || y0 > H + 300) continue;   // behind the camera or far off the screen: not under any pointer
    const [x1, y1] = project(u.x, v.height * (hero ? v.grow || 1.2 : 1) + (hero ? .5 : .1), u.z), unit = Math.abs(project(u.x + 1, 0, u.z)[0] - x0), ex = x1 - x0, ey = y1 - y0, k = clamp(((px - x0) * ex + (py - y0) * ey) / (ex * ex + ey * ey || 1), 0, 1);
    const d = Math.hypot(px - x0 - ex * k, py - y0 - ey * k) / Math.max(hero ? 36 : 24, (u.r + (hero ? .45 : .2)) * unit), s = d - (hero ? .4 : big ? -.4 : 0); if (d < 1 && s < close) { close = s; best = u; }
  }
  return best;
}
const playing = () => game && me && !paused && !game.over;
let armed = false; const reach = new T.Group(), reachRing = flat(new T.RingGeometry(.982, 1, 96), 0x7fdcff, .75), reachDisc = flat(DISC, 0x4fb8ff, .045); reach.add(reachDisc, reachRing); reach.visible = false; scene.add(reach);
function arm(on) { armed = !!on; world.classList.toggle('armed', armed); }
const mark = flat(new T.RingGeometry(.86, 1, 48), 0xff4a30, .9); mark.visible = false; scene.add(mark);
function showFoe(now) {   // the enemy a click would hit
  const u = !mobile && mouse.over && playing() && me.alive ? under(mouse.x, mouse.y) : null; mark.visible = !!u; world.classList.toggle('foe', !!u); if (!u) return; mark.position.set(u.x, .13, u.z); mark.scale.setScalar(u.r + .5 + Math.sin(now * 7) * .05);
}
function showReach() { reach.visible = !!me && me.alive && !game.over && (armed || (mobile && mouse.down)); if (!reach.visible) return; const v = views.get(me.id); if (!v) return; reach.position.set(v.x, .12, v.z); reach.scale.setScalar(me.range + .2); }
function strike(px, py) {   // A, then the left button: attack what is there, or walk and attack whatever comes into range
  arm(false); if (!playing() || !me.alive) return; const foe = under(px, py), g = onGround(px, py); game.stopRecall(me); if (foe) { me.order = { type: 'attack', target: foe }; ring(foe.x, foe.z, foe.r + .7, 0xff5a45, .35, 1.4); if (foe.kind === 'hero') say(me, 'fight', .6, 9); return; }
  me.order = { type: 'amove', x: clamp(g.x, -field.W + 1, field.W - 1), z: clamp(g.z, -field.D + .7, field.D - .7) }; ring(me.order.x, me.order.z, .7, 0xff5a45, .4, 1.6);
}
function command(px, py, first) {
  if (!playing() || !me.alive) return; const t = under(px, py), g = onGround(px, py); game.stopRecall(me);
  if (first && t?.kind === 'hero') say(me, 'fight', .5, 9); else if (first && !t) say(me, 'move', .4, 11);
  if (t) { if (me.order?.target !== t) me.order = { type: 'attack', target: t }; if (first) ring(t.x, t.z, t.r + .7, 0xff5a45, .35, 1.4); }
  else { const q = { x: clamp(g.x, -field.W + 1, field.W - 1), z: clamp(g.z, -field.D + .7, field.D - .7), r: .8 }; for (let i = 0; i < 3; i++) field.settle(q);   // a click on a rock means: as close to it as one can stand
    me.order = { type: 'move', x: q.x, z: q.z }; if (first) ring(me.order.x, me.order.z, .7, 0x3d8f35, .4, 1.6); }
}
function use(n, p) {
  if (!playing() || !me.alive) return; const o = slots[n]?.s, aim = p || (o?.sight && !mouse.over ? { x: me.x + Math.cos(me.face) * 4, z: me.z + Math.sin(me.face) * 4 } : onGround(mouse.x, mouse.y));   // a click on the lantern button sets it a few steps ahead
  const id = me.spells[n - 4], s = SPELLS[id];   // D and F: an enemy under the pointer for spells that pick one, the little map for Teleport; on a phone the button has picked the closest already
  const K = n < 4 ? flowHud(game, me)?.keys[n] : null, far = K && K.aim === 'map' && !p && mapAim ? mapAim : aim;   // an ability that reaches anywhere takes the pointer on the little map, as Teleport does
  const ok = n < 4 ? (K && K.charging !== null ? game.release(me, n, far) : game.cast(me, n, far)) : s ? game.spell(me, id, mobile ? p || null : s.aim === 'tower' ? mapAim || aim : s.aim === 'unit' ? under(mouse.x, mouse.y) || aim : aim) : o?.sight ? (o.sight === 'trinket' ? game.trinket(me, aim) : game.watchfire(me, aim)) : game.drink(me);
  if (!ok && o?.sight) tip(t(o.sight === 'watchfire' ? 'You carry no watchfire. Buy one at the shop.' : me.stunned > game.time ? 'You are stunned.' : me.trinket === 'hooded' && !me.lamps ? 'No lantern is ready yet.' : '{n} is still recharging.', { n: t(o.name) }), 1.5);
  if (!ok && s) tip(t(me.cds2[n - 4] > game.time ? '{n} is still recharging.' : me.stunned > game.time && !s.free ? 'You are stunned.' : s.none || '', { n: t(s.name) }), 1.5);
  if (ok && (n < 4 || s?.aim === 'point' || s?.aim === 'line') && me.order?.type === 'move') me.order = null;
  if (!ok) { sound('no'); if (n < 4) { const s = K ? K.skill : CHAMPIONS[me.champion].skills[n], k = me.ranks[n]; tip(!k ? t('You have not learned this ability yet.') : K && K.locked ? t('Overheated: the abilities are locked until it cools.') : K && K.charges && !K.charges.have ? t('No charge of {n} is ready yet.', { n: t(s.name) }) : me.cds[n] > game.time + .4 ? t('{n} is still recharging.', { n: t(s.name) }) : (K ? K.dry : me.mana < s.cost[k - 1]) ? t(K && K.pays === 'energy' ? 'Not enough energy.' : 'Not enough mana.') : me.stunned > game.time ? t('You are stunned.') : (me.muted || 0) > game.time ? t('You are silenced.') : s.needs ? t('No champion in range.') : '', 1.2); } }
}
world.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.over = e.target === world; });
if (!mobile) {
  world.addEventListener('pointerdown', e => { mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 1) { orbit = { x: e.clientX, y: e.clientY }; return; } if (armed && e.button === 0) return strike(e.clientX, e.clientY); arm(false); try { world.setPointerCapture(e.pointerId); } catch { /* fine without */ } mouse.down = true; mouse.next = performance.now() + 220; mouse.sx = e.clientX; mouse.sy = e.clientY; command(e.clientX, e.clientY, true); mouse.prey = me?.order?.type === 'attack'; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { mouse.down = false; }); world.addEventListener('lostpointercapture', () => { mouse.down = false; }); addEventListener('pointermove', e => { if (!e.buttons) mouse.down = false; }); addEventListener('blur', () => { mouse.down = false; arm(false); });
}
let sightKey = null;   // the slot of 2 or 4 while the key is held down: the ring shows, letting go sets the lantern
const sightAim = () => { const n = sightKey ?? (mobile ? finger ?? -1 : slots.findIndex(o => o.s.sight && o.b.matches(':hover'))), o = slots[n]?.s; return o?.sight && playing() && me.alive ? { what: o.sight === 'watchfire' ? 'watchfire' : me.trinket, point: mobile ? aiming : sightKey !== null && mouse.over ? onGround(mouse.x, mouse.y) : null } : null; };
let peek = null, mapAim = null; map.addEventListener('pointermove', e => { mapAim = onMap(e); }); map.addEventListener('pointerleave', () => { mapAim = null; }); const onMap = e => { const b = map.getBoundingClientRect(); return { x: clamp((e.clientX - b.left) / b.width * 2 - 1, -1, 1) * field.W, z: field.big ? clamp((e.clientY - b.top) / b.height * 2 - 1, -1, 1) * field.D : 0 }; };
map.addEventListener('pointerdown', e => { if (!playing() || mobile) return; e.preventDefault(); const p = onMap(e); if (e.button === 2) { game.stopRecall(me); me.order = { type: 'move', ...p }; ring(p.x, p.z, .7, 0x3d8f35, .4, 1.6); } else if (camFree) { free.x = p.x; free.z = p.z; } else { peek = p; try { map.setPointerCapture(e.pointerId); } catch { /* fine without */ } } });
map.addEventListener('pointermove', e => { if (camFree && (e.buttons & 1)) { const p = onMap(e); free.x = p.x; free.z = p.z; } if (peek && e.buttons) peek = onMap(e); else peek = null; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) map.addEventListener(n, () => { peek = null; });
const toggleShop = on => { const s = $('#shop'); if (!me || game.over) return; s.hidden = on === undefined ? !s.hidden : !on; if (!s.hidden) stock(); };
function setPause(on) { if (!me || game.over) return; paused = on; $('#pause').hidden = !on; if (on) $('#shop').hidden = true; }
// Keys are read by their place on the keyboard, so other layouts and input methods work too.
// Anything pressed together with Ctrl, Alt, or the command key belongs to the system and the browser: the game never listens to it.
const keyOf = e => /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : /^Digit\d$/.test(e.code) ? e.code[5] : e.key.toLowerCase();
addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement) { if (e.key === 'Escape') { e.target.value = ''; sift(); e.target.blur(); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { if ($('.spells')) return showSpells(); if (!$('#runes').hidden) { $('#runes').hidden = true; return; } if (sightKey !== null) { sightKey = null; return; } if (armed) return arm(false); if (!$('#shop').hidden) return toggleShop(false); if (ui.escape()) return; if (!me || game.over) return leave(); return setPause(!paused); }
  if (!me) return; const k = keyOf(e), i = k.length === 1 ? 'qwer'.indexOf(k) : -1; if (/^[a-z0-9 ]$/.test(k) || k === 'tab' || (camFree && k.startsWith('arrow'))) e.preventDefault(); if (k === ' ' || k.startsWith('arrow')) { held.add(k); return; } if (e.repeat && k !== 'tab') return;   // no quick find, no jumping focus
  if (k === 'tab') { if (!game.over && $('#table').hidden) score(); return; }
  if (i >= 0) { arm(false); if (e.shiftKey) game.learn(me, i); else use(i); }
  else if (k === 'd') use(4); else if (k === 'f') use(5); else if (k === '1') use(6); else if (k === '2' || k === '4') { const n = slots.findIndex(o => o.s.sight && o.s.key === k); if (n >= 0 && playing() && me.alive) sightKey = n; } else if (k === 'b' && playing()) game.startRecall(me); else if (k === 'p') toggleShop(); else if (k === 's' && playing()) { arm(false); me.order = null; } else if (k === 'm') toggleSound(); else if (k === 'y') setFree(!camFree); else if (k === 'v') cycleView(); else if (k === 'c') $('#stats').classList.toggle('all');
  else if (k === 'a' && playing() && me.alive) { if (armed) strike(mouse.x, mouse.y); else arm(true); } else if (k === 't' && playing() && me.alive) say(me, Math.random() < .5 ? 'fight' : 'pick', 1, 3);
});
addEventListener('keyup', e => { held.delete(e.key.toLowerCase()); { const k = keyOf(e), i = k.length === 1 ? 'qwer'.indexOf(k) : -1, h = me && me.flow && me.flow.hold; if (i >= 0 && h && h.i === i && playing() && me.alive) game.release(me, i, onGround(mouse.x, mouse.y)); }   // a charge-up starts when the key goes down and is let go when it comes up; a second press does the same
  if (sightKey !== null && keyOf(e) === slots[sightKey]?.s.key) { const n = sightKey; sightKey = null; use(n); } if (e.key === 'Tab' && me && !game.over) $('#table').hidden = true; }); addEventListener('blur', () => { held.clear(); sightKey = null; });
document.addEventListener('visibilitychange', () => { if (document.hidden && playing()) setPause(true); });
function voiceLabel() { $('#talk').textContent = t(voiceOn() ? 'Voices: on' : 'Voices: off'); }
function toggleSound() { muted = !muted; if (muted) hush(); $('#mute').textContent = t(muted ? 'Sound: off' : 'Sound: on'); }
$('#shopOpen').onclick = () => toggleShop(); $('[data-close]').onclick = () => toggleShop(false); $('#resume').onclick = () => setPause(false); $('#mute').onclick = toggleSound; $('#camBtn').onclick = () => setFree(!camFree); $('#viewBtn').onclick = cycleView; $('#talk').onclick = () => { setVoice(!voiceOn()); voiceLabel(); }; $('#again').onclick = menu; $('#leave').onclick = leave; $('#lang2').onclick = () => speak(lang() === 'zh' ? 'en' : 'zh'); $('#who').onclick = () => { if (mobile) $('#stats').classList.toggle('all'); }; $('#exit').onclick = () => me && !game.over ? setPause(!paused) : leave();
// Closing or reloading the page in the middle of a match asks first; full screen keeps the browser's own keys out of the way where it can
let leaving = false; addEventListener('beforeunload', e => { if (me && game && !game.over && !leaving) { e.preventDefault(); e.returnValue = ''; } });
function fullLabel() { for (const b of [$('#full'), $('#full2')]) { b.hidden = !document.fullscreenEnabled; b.textContent = t(document.fullscreenElement ? 'Full screen: on' : 'Full screen: off'); b.title = t('In full screen the browser keeps its own shortcuts out of the way.'); } }
$('#full').onclick = $('#full2').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); };
document.addEventListener('fullscreenchange', () => { fullLabel(); const keys = navigator.keyboard; if (keys?.lock) { if (document.fullscreenElement) keys.lock().catch(() => {}); else keys.unlock(); } });
function leave() { leaving = true; if (embedded) parent.postMessage('arena:close', location.origin); else location.href = '/'; }

// Touch: a floating stick on the left half, buttons on the right
const stick = { id: null, x: 0, z: 0 };
if (mobile) {
  const el = $('#stick'), knob = el.firstElementChild;
  world.addEventListener('pointerdown', e => { if (stick.id !== null || e.clientX > W * .55) return; stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; el.style.cssText = `left:${e.clientX - 62}px;top:${e.clientY - 62}px;bottom:auto`; });
  addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; const dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, d = Math.hypot(dx, dy) || 1, n = Math.min(46, d); knob.style.transform = `translate(${dx / d * n}px,${dy / d * n}px)`; stick.x = d > 9 ? dx / d : 0; stick.z = d > 9 ? dy / d : 0; });
  const release = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.z = 0; knob.style.transform = ''; el.style.cssText = ''; if (playing() && me.order?.type === 'move') me.order = null; }; addEventListener('pointerup', release); addEventListener('pointercancel', release);
  const hit = $('#hit'); hit.addEventListener('pointerdown', () => { mouse.down = true; }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) hit.addEventListener(t, () => { mouse.down = false; });
  $('#home').onclick = () => playing() && game.startRecall(me);
}
let aiming = null, finger = null;   // finger: the slot a finger rests on
function dragCast(b, n) {
  let o = null; const face = () => n < 4 && flow ? flow.keys[n] : null, ahead = () => ({ x: me.x + Math.cos(me.face) * 4, z: me.z + Math.sin(me.face) * 4 });
  // Where a tap aims: at the closest enemy in reach; an ability that reaches anywhere at what the rules themselves would pick, or at the weakest enemy champion in sight
  const auto = () => {
    const K = face(), s = SPELLS[me.spells[n - 4]]; if (K && K.aim === 'map') { const q = K.skill.scout ? K.skill.scout(game, me) : null, h = q || game.heroes.filter(h => h.alive && h.team !== 0 && game.visible(h) && sees(h)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; return h ? { x: h.x, z: h.z } : ahead(); }
    const r = (K ? K.skill.range : 0) || 8, t = !s ? nearest(r + 1.5) : s.aim === 'unit' ? nearest(s.range, q => s.ok(game, me, q)) : s.aim === 'line' ? nearest(s.range, q => q.kind === 'hero') : null; return t ? { x: t.x, z: t.z } : s && s.aim !== 'point' && s.aim !== 'line' ? null : ahead();
  };
  b.addEventListener('pointerdown', e => { o = { x: e.clientX, y: e.clientY }; finger = n; b.setPointerCapture(e.pointerId); const K = face(); if (K && K.skill.held && K.charging === null && K.rank && playing() && me.alive) { o.held = true; use(n, auto()); } });   // a charge-up starts under the finger and is let go with it
  const aim = e => { const dx = e.clientX - o.x, dy = e.clientY - o.y, d = Math.hypot(dx, dy); if (d < 16) return null; const K = face(), r = (K ? K.aim === 'map' ? 40 : K.range : slots[n].s.sight ? 6 : 0) || 5, q = r * clamp(d / (r > 20 ? 120 : 80), .15, 1); return { x: me.x + dx / d * q, z: me.z + dy / d * q }; };
  b.addEventListener('pointermove', e => { if (o) aiming = n < 5 || slots[n].s.sight ? aim(e) : null; });
  b.addEventListener('pointerup', e => {
    if (!o) return; const p = aim(e), held = o.held; o = null; aiming = finger = null; if (!playing()) return; if (held) { if (me.flow && me.flow.hold && me.flow.hold.i === n) game.release(me, n, p || auto()); return; }
    if (slots[n].s.sight) return use(n, p || ahead()); const s = SPELLS[me.spells[n - 4]], there = auto(); use(n, s && s.aim !== 'point' && s.aim !== 'line' ? there : p || there);
  });
  b.addEventListener('pointercancel', () => { o = null; aiming = finger = null; });
}
function nearest(r, ok = () => true) { const d = u => Math.hypot(u.x - me.x, u.z - me.z) - (u.kind === 'hero' ? 4 : u.kind === 'beast' && !u.aim ? -6 : 0); return game.units.concat(game.wards).filter(u => u.alive && u.team !== 0 && sees(u) && game.visible(u) && game.open(u) && ok(u) && Math.hypot(u.x - me.x, u.z - me.z) < r + u.r).sort((a, b) => d(a) - d(b))[0]; }

// Where the ability under the mouse or finger would land
const guide = new T.Group(), guideLine = new T.Mesh(new T.PlaneGeometry(1, 1).translate(.5, 0, 0).rotateX(-Math.PI / 2), glowing(0x4f9bff, .25)), guideRing = flat(THIN, 0x4f9bff, .5), guideDisc = flat(DISC, 0x4f9bff, .2); guide.add(guideLine, guideRing, guideDisc); guide.visible = false; scene.add(guide);
function showGuide() {
  const hd = flow && flow.hold, n = hd ? hd.i : slots.findIndex(o => o.b.matches(mobile ? ':active' : ':hover')), s = n >= 0 && n < 4 && flow ? flow.keys[n] : null, v = views.get(me.id), far = !!s && (s.aim === 'map' || s.range > 60);   // s: the face the key shows now; while it charges its range grows
  guide.visible = !!s && !!v && me.alive; $('#mapbox').classList.toggle('aim', guide.visible && far); if (!guide.visible) return; if (far && mobile && performance.now() > tipUntil - 250) tip(t('Reaches anywhere on the map.'), .4);   // with a mouse the tooltip of the key says so
  guide.position.set(v.x, .1, v.z); guideRing.visible = !far; guideRing.scale.setScalar(s.range || s.radius || 2); const live = hd && me.flow && me.flow.hold ? me.flow.hold.p : null, p = live && !mobile ? live : aiming || live || { x: me.x + Math.cos(me.face) * 5, z: me.z + Math.sin(me.face) * 5 }, a = Math.atan2(p.z - me.z, p.x - me.x), line = s.aim === 'line' || (far && !!s.width);
  guideLine.visible = line; guideLine.rotation.y = -a; guideLine.scale.set(far ? 240 : s.range, 1, (s.width || (s.cone ? s.range * .8 : 1)) * 2); guideDisc.visible = !line && (s.aim === 'point' || far) && !!s.radius; guideDisc.scale.setScalar(s.radius || 1); guideDisc.position.set(p.x - me.x, .05, p.z - me.z);
}

// ---------------------------------------------------------------- Loop
let zoom = 1; world.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom + Math.sign(e.deltaY) * .06, .5, 1.5); }, { passive: false });
// ---- The camera follows the champion, or is free (Y). The wheel zooms, the middle button turns and tilts, V steps through three views
let camFree = false, yaw = 0, lean = 0, orbit = null; const free = { x: 0, z: 0 }, held = new Set();
try { const c = JSON.parse(localStorage.getItem('arena-cam') || '{}'); camFree = !!c.free; lean = clamp(+c.lean || 0, -.38, .5); } catch { /* private mode */ }
function camLabel() { $('#camBtn').textContent = t(camFree ? 'Camera: free' : 'Camera: follows you'); $('#viewBtn').textContent = t(lean > .12 ? 'View: from above' : lean < -.12 ? 'View: low' : 'View: classic'); }
const saveCam = () => { try { localStorage.setItem('arena-cam', JSON.stringify({ free: camFree, lean })); } catch { /* private mode */ } camLabel(); };
function setFree(on) { camFree = on; free.x = focus.x; free.z = focus.z; if (on && me) tip(t('Free camera: push the pointer against the edge of the screen or use the arrow keys. Space jumps back to your champion, Y locks the camera again.'), 6); saveCam(); }
function cycleView() { lean = lean > .12 ? -.3 : lean < -.12 ? 0 : .32; yaw = 0; saveCam(); }
world.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }); addEventListener('pointermove', e => { if (orbit && (e.buttons & 4)) { yaw -= (e.clientX - orbit.x) * .006; lean = clamp(lean + (e.clientY - orbit.y) * .003, -.38, .5); orbit.x = e.clientX; orbit.y = e.clientY; } else if (orbit) { orbit = null; saveCam(); } });
document.addEventListener('mouseleave', () => { mouse.inside = false; }); document.addEventListener('mouseenter', () => { mouse.inside = true; });
function roam(dt) {   // the free camera: edges of the screen and arrow keys
  if (!me || !camFree || game.over) return; if (held.has(' ')) { free.x = me.x; free.z = me.z; return; } let px = 0, pz = 0; const e = 12;
  if (!mobile && mouse.inside !== false && $('#shop').hidden && !paused) { if (mouse.x < e) px--; if (mouse.x > W - e) px++; if (mouse.y < e) pz--; if (mouse.y > H - e) pz++; }
  if (held.has('arrowleft')) px--; if (held.has('arrowright')) px++; if (held.has('arrowup')) pz--; if (held.has('arrowdown')) pz++; if (!px && !pz) return; const v = 36 * zoom * dt / Math.hypot(px, pz);
  free.x = clamp(free.x + (px * Math.cos(yaw) + pz * Math.sin(yaw)) * v, -field.W, field.W); free.z = clamp(free.z + (-px * Math.sin(yaw) + pz * Math.cos(yaw)) * v, -field.D, field.D);
}
let last = performance.now(), rest = 0, slow = 0, camSrc = 0;
function frame(nowMs) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (nowMs - last) / 1000), now = nowMs / 1000; last = nowMs; if (document.hidden) return; if (!game) return showcase(dt, now);
  let run = 1; if (freeze > 0) { freeze -= dt; run = .04; } else if (slowmo > 0) { slowmo -= dt; run = .35; } post.hurt = Math.max(me && me.alive && me.hp < me.maxHp * .25 ? .22 + Math.sin(now * 5) * .08 : 0, post.hurt - dt * 1.8); post.flash = Math.max(0, post.flash - dt * 1.4); post.grey += ((me && !me.alive && !game.over ? .8 : 0) - post.grey) * Math.min(1, dt * 3);
  if (!paused) {
    if (playing() && me.alive) {
      if (mobile) { if (stick.x || stick.z) { game.stopRecall(me); me.order = { type: 'move', x: clamp(me.x + stick.x * 2.5, -field.W + 1, field.W - 1), z: clamp(me.z + stick.z * 2.5, -field.D + .7, field.D - .7) }; } else if (mouse.down) { const t = nearest(me.range + 5); if (t) me.order = { type: 'attack', target: t }; } }
      else if (mouse.down && nowMs > mouse.next) { mouse.next = nowMs + 130; if (mouse.prey && Math.hypot(mouse.x - mouse.sx, mouse.y - mouse.sy) > 46) mouse.prey = false; if (!mouse.prey) command(mouse.x, mouse.y); }   // held on an enemy: stay on it, even when it walks out from under the pointer
    }
    { const h = me && me.alive && me.flow ? me.flow.hold : null, p = !h ? null : mobile ? (finger === h.i ? aiming : null) : onGround(mouse.x, mouse.y); if (p) { h.p.x = p.x; h.p.z = p.z; } }   // while an ability charges its aim follows the pointer, so that it goes off where the pointer is
    rest += dt * run; while (rest >= 1 / 60) { game.step(1 / 60); rest -= 1 / 60; } for (const e of game.events.splice(0)) handle(e);
    draw(dt * run, now); if (me) hud();
  }
  const s = shakeBy * .28; shakeBy = Math.max(0, shakeBy - dt * 2.6); const tall = W / H < 1;
  roam(dt); const t = game.over && finish.at ? finish.at : me && peek ? peek : me && camFree ? free : me ? (me.alive ? views.get(me.id) : game.heroes.find(h => h.team === 0 && h.alive)) || me : { x: Math.sin(now * .07) * 30, z: Math.cos(now * .05) * 14 };
  const wide = field.big, src = !me ? 0 : game.over && finish.at ? 1 : peek ? 2 : camFree ? 3 : 4, ease = src > 1 && (src < 4 || src !== camSrc) ? 1 : 1 - Math.exp(-dt * (src === 4 ? 26 : 6)); camSrc = src;   // the camera cuts to where it is sent and holds the champion firmly; only the title and the ending glide
  focus.x += (clamp(t.x + (me && !wide ? 1.5 : 0), -field.W + 10, field.W - 10) - focus.x) * ease; focus.z += ((wide ? clamp(t.z, -field.D + 5, field.D - 6) : t.z * .45) - focus.z) * ease;
  { const f = Math.exp(-dt * 12); kickX *= f; kickZ *= f; } { const h0 = tall ? 27 : 20.5, b0 = tall ? 19.5 : 16.8, far = Math.hypot(h0, b0) * zoom, tilt = clamp(Math.atan2(h0, b0) + lean, .45, 1.42), cx = Math.sin(yaw), cz = Math.cos(yaw), ahead = tall ? 3 : 1.2;
    camera.position.set(focus.x + cx * Math.cos(tilt) * far + rnd(-s, s) + kickX, Math.sin(tilt) * far + rnd(-s, s) * zoom, focus.z + cz * Math.cos(tilt) * far + kickZ); camera.lookAt(focus.x + kickX + cx * ahead, 0, focus.z + kickZ + cz * ahead); } if (stage?.userData.tick) stage.userData.tick(now); camera.updateMatrixWorld();
  { const sx = Math.round(focus.x), sz = Math.round(focus.z); lamp.target.position.set(sx, 0, sz); lamp.position.set(sx + sun[0], sun[1], sz + sun[2]); back.target.position.set(sx, 1, sz); back.position.set(sx - sun[0] * .8, 9, sz - 16); } if (me) overlay(paused ? 0 : dt); post.render(scene, camera);
  // Lower the resolution on slow machines instead of dropping frames
  slow = dt > .027 ? slow + 1 : Math.max(0, slow - .5); if (slow > 70 && post.shade) { post.shade = false; slow = 0; } else if (slow > 70 && ratio > .8) { ratio = Math.max(.75, ratio * .75); slow = 0; resize(); }
}
let nowMist = 0; const relics = [];
function draw(dt, now) {
  const seen = new Set(); for (const u of game.units) { seen.add(u.id); pose(u, viewOf(u), dt, now); }
  lamps.draw(game, me, seen, dt, now, { aim: me ? sightAim() : null, hover: me && !mobile && mouse.over ? onGround(mouse.x, mouse.y) : null });   // lanterns and watchfires, their rings, the ring of the trinket
  for (const [id, v] of views) if (!seen.has(id)) { actors.remove(v.root); views.delete(id); }
  while (relics.length < game.relics.length) { const o = land.relic(); actors.add(o.root); relics.push(o); }
  game.relics.forEach((r, i) => { const o = relics[i], up = game.time >= r.at ? 1 : 0; o.root.position.set(r.x, 0, r.z); o.k = (o.k || 0) + (up - (o.k || 0)) * Math.min(1, dt * 4); o.core.visible = o.k > .03; o.core.scale.setScalar(o.k); o.core.position.y = 1.05 + Math.sin(now * 2 + i) * .12; o.core.rotation.y = now * 1.4; });
  if (nowMist < now) { nowMist = now + .1; spreadMist(.1); }
  const here = new Set(); for (const s of game.shots) {
    here.add(s.id); let m = shots.get(s.id); if (!m) { m = magic.shot(s); m.y0 = s.y || 1.1; m.far = s.far || 6; shots.set(s.id, m); }
    const drop = s.homing ? clamp(1 - (s.far ?? 9) / Math.max(m.far, .1), 0, 1) : 0; m.visible = !me || s.team === 0 || !s.src.kind || sees(s.src) || Math.hypot(s.x - me.x, s.z - me.z) < 13; magic.fly(m, s, m.y0 + (1.1 - m.y0) * drop, now, dt); if (s.look === 'ribbon') link(s.src, s, 0xe0453a, .05, 1.1, .18);
  } for (const [id, m] of shots) if (!here.has(id)) { magic.land(m); shots.delete(id); }
  ties.forEach(drawTie); GLINT.opacity = .46 + .24 * Math.sin(now * 9);
  for (const v of zones.values()) {
    const { z, g } = v; if (v.gone && game.time > v.gone) { dropZone(z.id); continue; } if (v.r !== v.to) { v.r += (v.to - v.r) * Math.min(1, dt * 7); if (Math.abs(v.to - v.r) < .01) v.r = v.to; g.scale.setScalar(v.r / v.base); }   // one ring that grows, whatever the stages of the rules
    const k = clamp((game.time - z.start) / (z.at - z.start), 0, 1); g.position.x = z.x; g.position.z = z.z; g.visible = (!me || z.team === 0 || Math.hypot(z.x - focus.x, z.z - focus.z) < 22) && !(me && (game.buried(z, 0) || (z.secret && z.team !== 0 && !(z.shown > game.time))));   // a trap or a secret zone of the enemy is not drawn until light falls on it
    if (g.grove) g.grove.rotation.y = now * .5; if (g.wheel) g.wheel.rotation.y = -now * 20; if (g.swarm) for (const q of g.swarm) { q.a += q.v * dt; q.m.position.set(Math.cos(q.a) * q.r, .15 + Math.abs(Math.sin(q.a * 6)) * .2, Math.sin(q.a) * q.r); q.m.rotation.y = -q.a - 1.57; } if (g.fill) g.fill.material.uniforms.k.value = z.on ? 1 : Math.min(k, .999); if (g.turn) g.turn.material.uniforms.k.value = z.on ? .4 : k * .4; if (z.every && g.visible && !z.beam && Math.random() < dt * 60 * .35 * magic.few) { const a = rnd(0, 6.283), d = Math.sqrt(Math.random()) * z.r, th = themeOf(z.src); magic.puff(z.x + Math.cos(a) * d, .1, z.z + Math.sin(a) * d, th[Math.random() < .5 ? 0 : 1], 1, { speed: .2, up: 2.6, size: .19, life: .9 }); if (Math.random() < .12) magic.letters(z.x, .2, z.z, th, 1, z.r * .8, 1.8); } if (g.eye) { g.eye.position.y = 3 - k * k * 2; g.eye.scale.setScalar(.5 + k * .8); }
    if (g.die) { const q = 1 - k; g.die.position.set((z.from.x - z.x) * q, .3 + Math.sin(k * Math.PI) * 3 + q * .8, (z.from.z - z.z) * q); g.die.rotation.set(k * 9, k * 7, k * 5); } if (g.star) g.star.position.y = 1 + (1 - k) * 16;
  }
  for (let i = live.length; i--;) { const l = live[i]; l.age += dt; const k = l.age / l.life; if (k >= 1) { effects.remove(l.mesh); l.mesh.material.dispose(); l.mesh.free?.(); live.splice(i, 1); } else l.tick(l.mesh, k); }
  for (let i = 0; i < FLAKES; i++) { const b = bits[i]; if (b.life > 0) { b.life -= dt * b.fade; b.vy -= 12 * dt; b.x += b.vx * dt; b.y = Math.max(.05, b.y + b.vy * dt); b.z += b.vz * dt; b.a += b.w * dt; dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(b.a, b.b, b.a * .7); dummy.scale.setScalar(Math.max(0, Math.min(1, b.life * 2)) * b.size); } else dummy.scale.setScalar(0); dummy.updateMatrix(); flakes.setMatrixAt(i, dummy.matrix); } flakes.instanceMatrix.needsUpdate = true;
  if (me) halo(now);
  if (me) { minimap(); showGuide(); showReach(); showFoe(now); } magic.tick(dt); post.tick(dt);
}

// ---------------------------------------------------------------- Menu
function clear() { lamps.reset(); ties.clear(); walls.length = 0; actors.clear(); relics.length = 0; effects.clear(); views.clear(); doubles.clear(); zones.clear(); shots.clear(); live.length = 0; floats.length = 0; finish.at = null; for (const b of bits) b.life = 0; for (const l of magic.lamps) l.intensity = 0; magic.motes.at[3].array.fill(-99); magic.motes.dirty = true; $('#feed').textContent = ''; $('#call').classList.remove('on'); }
function menu() { peek = null; flow = null; if (me && MAPS[place].brawl) { rolled = []; rerolls = 2; } arm(false); hush(); said.length = 0; quiet = {}; clear(); paused = false; me = null; game = null; mouse.down = false; freeze = slowmo = 0; post.hurt = post.flash = post.grey = 0; $('#hud').hidden = $('#table').hidden = $('#pause').hidden = $('#shop').hidden = $('#runes').hidden = true; $('#title').hidden = false; ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, over.width, over.height); if ($('#grid').children.length) fate(); }
function begin() {
  const b = $('#start'); if (b.disabled) return; b.disabled = true; b.textContent = t('Loading…'); startAudio();
  const next = new Game({ champion: choice, level, map: place, role, runes: pageOf(choice), spells: spellsNow() }), all = next.heroes, load = ui.loading(next);   // the loading screen (panels.js) shows both teams at once and follows the steps below
  setTimeout(async () => {   // let the screen repaint before the land is built, then carve one champion a frame
    clear(); paused = false; setStage(place); load.to(.2); for (const h of all) h.look = h === next.player ? look : Math.random() < .55 ? 1 + (Math.random() * 2 | 0) : 0;
    for (const [i, h] of all.entries()) { viewOf(h, next.player); if (h.champion === 'gan') doubles.set(h.id, model.hero('gan', h.team, h.look)); load.to(.2 + (i + 1) / all.length * .5, h); await new Promise(done => setTimeout(done, 16)); }
    await load.meshes(all.map(h => views.get(h.id))); load.toward(.97);   // champions drawn from a file (mesh.js) are waited for, with a limit
    gl.setRenderTarget(post.full); const compiled = gl.compileAsync(scene, camera); gl.setRenderTarget(null); await Promise.race([compiled, new Promise(done => setTimeout(done, 4000))]); await load.done(); game = next; me = game.player; game.events.length = 0; said.length = 0; quiet = {}; hush(); hud.bag = null; hud.teamAt = 0; chosen = null; stock.key = ''; rest = 0; focus.x = free.x = me.x; focus.z = free.z = me.z; yaw = 0; $('#title').hidden = true; $('#hud').hidden = false; makeHud(); document.activeElement?.blur(); tip('', 0); b.disabled = false; b.textContent = t('Start the match');
  }, 40);
}
// ---- The champion on the little stage, turning, in the chosen look
const booth = new T.Scene(), boothCam = new T.PerspectiveCamera(30, 680 / 760, .1, 50), show = $('#show'), showInk = show.getContext('2d'), plate = new T.Group(); let model0 = null, spinBy = .5, dragX = null;
{ const c = document.createElement('canvas'); c.width = 170; c.height = 190; const q = c.getContext('2d'), f = q.createRadialGradient(85, 80, 5, 85, 95, 130); f.addColorStop(0, '#8a5a2c'); f.addColorStop(.45, '#3d2817'); f.addColorStop(1, '#150f0b'); q.fillStyle = f; q.fillRect(0, 0, 170, 190); booth.background = new T.CanvasTexture(c); booth.background.colorSpace = T.SRGBColorSpace; } booth.environment = scene.environment; booth.add(new T.HemisphereLight(0xfff1dc, 0x4a3a2c, 1.3)); { const l = new T.DirectionalLight(0xffe3b8, 3.2); l.position.set(3, 6, 5); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.radius = 5; l.shadow.bias = -.0008; l.shadow.normalBias = .02; Object.assign(l.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2.2, near: 1, far: 16 }); booth.add(l); const b = new T.DirectionalLight(0x7fb0ff, 2.2); b.position.set(-4, 3, -5); booth.add(b); const m = new T.Mesh(new T.CylinderGeometry(1.5, 1.7, .22, 48), new T.MeshStandardMaterial({ color: 0x6a4527, roughness: .5 })); m.position.y = -.12; m.receiveShadow = true; const o = new T.Mesh(new T.TorusGeometry(1.52, .04, 8, 60), new T.MeshStandardMaterial({ color: 0xe3bf57, metalness: .9, roughness: .3 })); o.rotation.x = Math.PI / 2; booth.add(m, o, plate); }
function dress() { spinBy = -1.05; plate.traverse(o => { if (o.isMesh) o.geometry.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); }); plate.clear(); model0 = model.hero(choice, 0, look); model0.walk = 0; model0.id = choice; plate.add(model0.root); }
function showcase(dt, now) {
  if (!model0) return; if (dragX === null) spinBy += dt * .35; plate.rotation.y = spinBy; const k = now % 4.5, hit = k < .5 ? Math.sin(k / .5 * Math.PI) : 0, cast = k > 2 && k < 2.6 ? Math.sin((k - 2) / .6 * Math.PI) : 0, moving = k > 3; if (moving) model0.walk += dt * 9; model.animate(model0, { moving, now, seed: 1, hit, cast, odd: (now / 4.5 | 0) % 2, stunned: false, spin: false });
  const far = { cache: 1.25, webb: 1.4, dot: 1.4, overfit: 1.22, forest: 1.12, bruno: 1.08, rocky: 1.08 }[choice] || model0.far || 1, h = model0.height * far, w0 = Math.min(W, 340), h0 = Math.min(H, 380), q = ratio; boothCam.aspect = w0 / h0; boothCam.position.set(0, h * .6 + .4, 2 + h * 1.32); boothCam.lookAt(0, h * .52, 0); boothCam.updateProjectionMatrix();
  gl.setRenderTarget(null); gl.setScissorTest(true); gl.setViewport(0, 0, w0, h0); gl.setScissor(0, 0, w0, h0); gl.render(booth, boothCam); gl.setScissorTest(false); gl.setViewport(0, 0, W, H); showInk.drawImage(world, 0, world.height - h0 * q, w0 * q, h0 * q, 0, 0, show.width, show.height);
}
show.addEventListener('pointerdown', e => { dragX = e.clientX; show.setPointerCapture(e.pointerId); }); show.addEventListener('pointermove', e => { if (dragX !== null) { spinBy += (e.clientX - dragX) * .012; dragX = e.clientX; } }); for (const n of ['pointerup', 'pointercancel']) show.addEventListener(n, () => { dragX = null; });
function pickHero(id) {
  if (id !== choice) look = 0; choice = id; const c = CHAMPIONS[id]; for (const b of document.querySelectorAll('.pick')) b.setAttribute('aria-checked', b.dataset.id === id);
  $('#who2 h2').textContent = t(c.name); $('#quote').textContent = lineOf(id, 'pick'); $('#who2 p').textContent = `${t(c.title)} · ${t(c.role)} · ${t(['', 'easy', 'medium', 'tricky'][c.difficulty])}`;
  const a = $('#about'); a.textContent = ''; const line = (key, s, more) => { const p = make('div', 'power'), d = make('div'), n = make('b', '', t(s.name)); if (key) n.prepend(make('kbd', '', key)); d.append(n, make('span', '', t(s.text))); if (more) d.append(make('small', '', more)); p.append(styled('i', artOf(s)), d); a.append(p); };
  if (c.passive) line('', c.passive); for (const s of c.skills) { line(s.key, s, numbers(s, 1)[0]); if (s.faces && s.faces.length > 1) { const m = make('small', 'faces', t('Also: {s}', { s: s.faces.slice(1).map(f => t(f.name)).filter((x, i, all) => x !== t(s.name) && all.indexOf(x) === i).join(' · ') })); m.title = s.faces.slice(1).map(f => `${t(f.name)}: ${t(f.text)}`).join('\n'); if (m.textContent !== t('Also: {s}', { s: '' })) a.lastChild.lastChild.append(m); } }   // a key with several faces (two forms, the steps of a combo, a stronger version) names the others
  runeLabel(); showRunes(); showSpells();
  const l = $('#looks'); l.textContent = ''; [['Original', null], ...(model.SKINS[id] || [])].forEach((s, i) => { const b = make('button', '', t(s[0])); if (s[1]) b.prepend(styled('i', `background:linear-gradient(135deg, ${s[1].map(x => '#' + x.toString(16).padStart(6, '0')).join(',')})`)); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === look); b.onclick = () => { look = i; for (const o of l.children) o.setAttribute('aria-checked', o === b); dress(); }; l.append(b); }); dress();
}
// ---- Runes: a page for every champion, kept on this device
let pages = {}; try { pages = JSON.parse(localStorage.getItem('arena-runes') || '{}') || {}; } catch { /* private mode */ }
const pageOf = id => check(pages[id], CHAMPIONS[id]);
function keep(p) { pages[choice] = p; try { localStorage.setItem('arena-runes', JSON.stringify(pages)); } catch { /* private mode */ } runeLabel(); showRunes(); }
function runeLabel() { const p = pageOf(choice), k = RUNES[p.key], b = $('#runeOpen'), d = make('div'); b.textContent = ''; d.append(make('span', '', `${t('Runes')} · ${t(PATHS[k.path][0])} + ${t(PATHS[RUNES[p.extra[0]].path][0])}`), make('b', '', t(k.name))); b.append(styled('i', iconStyle(k.icon)), d); }
function showRunes() {
  if ($('#runes').hidden) return; const p = pageOf(choice), main = RUNES[p.key].path, side = RUNES[p.extra[0]].path, body = $('#runeBody'), note = $('#runeNote'); body.textContent = '';
  const say = r => { note.textContent = ''; note.append(make('b', '', t(r.name)), t(r.text)); }; 
  const rune = (id, on, cls, pick) => { const r = RUNES[id], b = make('button', 'rune ' + cls); b.append(styled('i', iconStyle(r.icon))); b.title = t(r.name); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on); b.onmouseenter = () => say(r); b.onclick = () => { pick(); say(r); }; return b; };
  const row = list => { const d = make('div', 'rrow'); d.append(...list); return d; };
  const tabs = (now, skip, set) => { const d = make('div', 'tabs'); PATHS.forEach(([name], i) => { if (i === skip) return; const b = make('button', '', t(name)); b.prepend(styled('i', iconStyle(144 + i))); b.setAttribute('aria-checked', i === now); b.onclick = () => set(i); d.append(b); }); return d; };
  const first = (a, b) => ({ key: inPath(a, 0)[0], minor: [1, 2, 3].map(i => inPath(a, i)[0]), extra: [1, 2].map(i => inPath(b, i)[0]), shards: p.shards });
  const A = make('div', 'tree'), B = make('div', 'tree');
  A.append(make('h3', '', t('Main path')), tabs(main, -1, i => { if (i !== main) keep(first(i, i === side ? main : side)); }), row(inPath(main, 0).map(id => rune(id, id === p.key, 'key', () => keep({ ...p, key: id })))), ...[1, 2, 3].map(n => row(inPath(main, n).map(id => rune(id, p.minor[n - 1] === id, '', () => keep({ ...p, minor: p.minor.map((m, k) => k === n - 1 ? id : m) }))))));
  B.append(make('h3', '', t('Second path')), tabs(side, main, i => { if (i !== side) keep({ ...p, extra: [1, 2].map(n => inPath(i, n)[0]) }); }), ...[1, 2, 3].map(n => row(inPath(side, n).map(id => rune(id, p.extra.includes(id), '', () => { let e = p.extra.filter(x => RUNES[x].row !== n); if (e.length === 2) e = [e[1]]; keep({ ...p, extra: [...e, id] }); })))),
    make('h3', '', t('Shards')), ...SHARDS.map((list, n) => row(list.map(id => rune(id, p.shards[n] === id, 'small', () => keep({ ...p, shards: p.shards.map((s, k) => k === n ? id : s) }))))));
  body.append(A, B);
}
$('#runeOpen').onclick = () => { $('#runes').hidden = false; $('#runeNote').textContent = t('Pick a rune to read what it does. Every champion keeps a page of its own.'); showRunes(); }; $('#runeDone').onclick = () => { $('#runes').hidden = true; }; $('#runeReset').onclick = () => { delete pages[choice]; keep(recommend(CHAMPIONS[choice])); };
const m0 = id => MAPS[id].big;
// ---- Spells: two of them, on D and F, kept on this device for every kind of battlefield. Whoever goes into the jungle starts out with Smite the Beast
let pairs = {}; try { pairs = JSON.parse(localStorage.getItem('arena-spells') || '{}'); } catch { /* private mode */ } if (!pairs || typeof pairs !== 'object') pairs = {};
const seat = () => m0(place) ? role || CHAMPIONS[choice].spot : 'mid', pairKind = () => MAPS[place].brawl ? 'brawl' : !m0(place) ? 'lane' : seat() === 'jungle' ? 'jungle' : 'valley', spellsNow = () => fit(pairs[pairKind()], MAPS[place], seat());
function showSpells(open = -1) {   // two buttons; a click on one opens the list of what the battlefield offers. Taking the spell of the other button swaps the two
  const el = $('#spells'), now = spellsNow(); el.textContent = '';
  now.forEach((id, i) => { const s = SPELLS[id], b = make('button', 'spell'); b.append(make('kbd', '', 'DF'[i]), styled('i', iconStyle(s.icon)), make('span', '', t(s.name))); b.title = t(s.text); b.setAttribute('aria-expanded', i === open); b.onclick = () => showSpells(i === open ? -1 : i); el.append(b); });
  if (open < 0) return; const list = make('div', 'spells'); list.setAttribute('role', 'radiogroup');
  for (const id of offered(MAPS[place])) {
    const s = SPELLS[id], b = make('button'), d = make('div'), other = now[1 - open] === id; d.append(make('b', '', t(s.name)), make('small', '', t('Recharges in {s} s', { s: s.cd })), make('span', '', t(s.text))); if (s.also) d.append(make('span', '', t(s.also({ fx: {} })))); b.append(styled('i', iconStyle(s.icon)), d); if (other) b.append(make('kbd', '', 'DF'[1 - open]));
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', now[open] === id); b.onclick = () => { const next = now.slice(); if (other) next[1 - open] = now[open]; next[open] = id; pairs[pairKind()] = next; try { localStorage.setItem('arena-spells', JSON.stringify(pairs)); } catch { /* private mode */ } showSpells(); }; list.append(b);
  }
  el.append(list);
}
addEventListener('pointerdown', e => { if ($('.spells') && !e.target.closest?.('#spells')) showSpells(); });
// ---- Who is on offer: everybody, sifted by position and name; in the brawl, whoever fate hands out
let wanted = 'all', rolled = [], rerolls = 2;
function sift() {
  const brawl = !!MAPS[place].brawl, q = $('#find').value.trim().toLowerCase(); $('#sift').hidden = brawl; $('#fate').hidden = !brawl; let any = false;
  for (const b of $('#grid').children) { const id = b.dataset.id, on = brawl ? rolled.includes(id) : (wanted === 'all' || CHAMPIONS[id].spot === wanted) && (!q || b.dataset.words.includes(q)); b.hidden = !on; any ||= on; }
  $('#none').hidden = any; $('#grid').classList.toggle('few', brawl); const r = $('#reroll'); r.textContent = t('Reroll ({n} left)', { n: rerolls }); r.disabled = !rerolls;
}
function roll() { const left = Object.keys(CHAMPIONS).filter(id => !rolled.includes(id)), id = left[Math.random() * left.length | 0]; rolled.push(id); pickHero(id); sift(); }
function fate() { if (MAPS[place].brawl) { if (!rolled.length) roll(); else if (!rolled.includes(choice)) pickHero(rolled[rolled.length - 1]); } sift(); }
$('#find').oninput = sift; $('#reroll').onclick = () => { if (!rerolls) return; rerolls--; roll(); hush(); if (!muted) voice(choice, $('#quote').textContent, true, choice + '-pick0'); };
function chips(box, list, on, set) { const el = $(box); el.textContent = ''; for (const [id, name, note] of list) { const b = make('button', '', t(name)); b.title = t(note || ''); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', id === on); b.onclick = () => { set(id); for (const o of el.children) o.setAttribute('aria-checked', o === b); }; el.append(b); } }
for (const e of document.querySelectorAll('[data-t]')) e.dataset.t = e.innerHTML.trim();
function speak(l) {
  if (l) setLang(l); document.documentElement.lang = lang() === 'zh' ? 'zh-CN' : 'en'; document.title = t('Emberhollow'); for (const e of document.querySelectorAll('[data-t]')) e.innerHTML = t(e.dataset.t); for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-checked', b.dataset.lang === lang()); $('#mute').textContent = t(muted ? 'Sound: off' : 'Sound: on');
  voiceLabel(); fullLabel(); camLabel(); const grid = $('#grid'), order = ['top', 'jungle', 'mid', 'carry', 'support']; grid.textContent = '';
  for (const id of Object.keys(CHAMPIONS).sort((a, b) => order.indexOf(CHAMPIONS[a].spot) - order.indexOf(CHAMPIONS[b].spot) || t(CHAMPIONS[a].name).localeCompare(t(CHAMPIONS[b].name), lang()))) { const c = CHAMPIONS[id], b = make('button', 'pick'); b.dataset.id = id; b.dataset.words = [c.name, t(c.name), c.title, t(c.title), c.role, t(c.role)].join(' ').toLowerCase(); b.setAttribute('role', 'radio'); b.title = `${t(c.name)}, ${t(c.title)}`; b.append(styled('i', faceStyle(id)), make('strong', '', t(c.name))); b.onclick = () => { pickHero(id); hush(); if (!muted) voice(id, $('#quote').textContent, true, id + '-pick0'); }; grid.append(b); }
  chips('#spots', [['all', 'Everyone'], ['top', 'Top'], ['jungle', 'Jungle'], ['mid', 'Middle'], ['carry', 'Bottom'], ['support', 'Support']], wanted, id => { wanted = id; sift(); }); $('#find').placeholder = t('Search'); fate();
  chips('#maps', Object.entries(MAPS).map(([id, m]) => [id, m.name, m.note]), place, id => { place = id; $('#roleRow').hidden = !m0(id); fate(); showSpells(); }); chips('#roles', [[null, 'Automatic'], ['top', 'Top'], ['jungle', 'Jungle'], ['mid', 'Middle'], ['carry', 'Carry'], ['support', 'Support']], role, id => { role = id; showSpells(); }); chips('#levels', Object.keys(LEVELS).map(id => [id, LEVELS[id].name]), level, id => { level = id; });
  if (ready) $('#start').textContent = t('Start the match'); pickHero(choice); if (me) { makeHud(); $('#stats').textContent = ''; stock.key = ''; if (!$('#shop').hidden) stock(true); }
}
let ready = false; for (const b of document.querySelectorAll('[data-lang]')) b.onclick = () => speak(b.dataset.lang);
speak(); menu(); requestAnimationFrame(frame);
await Promise.race([Promise.all([model.loadSwatches('art/swatches.webp'), land.loadGround(['art/ground.webp', 'art/ground2.webp'])]), new Promise(d => setTimeout(d, 9000))]);
magic.warm(gl); ready = true; $('#start').onclick = begin; $('#start').disabled = false; $('#start').textContent = t('Start the match');
window.arena = { ui, post, land, scene, camera, focus, setStage, under, turn: a => { spinBy = a; dragX = 0; }, get game() { return game; }, get me() { return me; }, get field() { return field; }, info: gl.info, project, use, views, model, CHAMPIONS, lamps };
