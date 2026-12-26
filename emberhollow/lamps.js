// Emberhollow: how the vision game looks (the rules are in sight.js). Lanterns and watchfires put together from a few plain shapes,
// the ring of what one sees, the ring of how far one can be set, the sparkle when an enemy one is found, the glowing outline of
// somebody hidden, the pips over their heads, and their marks on the little map. main.js calls in at a handful of places.
import * as T from './three.module.min.js';
import { SIGHTS } from './sight.js';

const TEAM = [0x4f9bff, 0xff5a45], PALE = [0xcfe6ff, 0xffd0a8], INK = ['#5fa4ff', '#f0584a'], GOLD = 0xffe2a0, SIZE = 1.9;
const bright = (c, k = 1.6) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), toneMapped: false });
const glow = (c, o) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.35), transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide, toneMapped: false });
const IRON = new T.MeshStandardMaterial({ color: 0x2f2a26, roughness: .5, metalness: .6 }), DEAD = new T.MeshStandardMaterial({ color: 0x5a554e, roughness: .9 });
const GLASS = TEAM.map(c => bright(new T.Color(c).lerp(new T.Color(0xffffff), .12), 2)), FLAME = [bright(0xff6a1c, 1.7), bright(0xffd27a, 1.9)], EMBER = bright(0xff8a2c, 1.5), BAND = TEAM.map(c => bright(c, 1.7));
// A lantern that stands on the ground: foot, glass, cap, knob, and a ring to carry it by
const FOOT = new T.CylinderGeometry(.15, .17, .06, 8).translate(0, .03, 0), PANE = new T.CylinderGeometry(.125, .145, .36, 6).translate(0, .24, 0), CAP = new T.ConeGeometry(.17, .11, 6).translate(0, .475, 0), KNOB = new T.SphereGeometry(.04, 8, 6).translate(0, .55, 0), GRIP = new T.TorusGeometry(.08, .016, 6, 14).translate(0, .62, 0);
// A watchfire: an iron bowl on three legs with a fire in it
const BOWL = new T.CylinderGeometry(.34, .19, .2, 10).translate(0, .52, 0), LEG = new T.CylinderGeometry(.028, .034, .6, 5).translate(0, .28, 0), RIM = new T.TorusGeometry(.335, .034, 6, 20).rotateX(Math.PI / 2).translate(0, .62, 0), COAL = new T.CylinderGeometry(.29, .29, .03, 10).translate(0, .62, 0), TONGUE = new T.ConeGeometry(.15, .5, 6).translate(0, .25, 0);
const DISC = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), THIN = new T.RingGeometry(.986, 1, 96).rotateX(-Math.PI / 2), SMALL = new T.RingGeometry(.8, 1, 32).rotateX(-Math.PI / 2);
const mesh = (geo, mat, shadow) => { const m = new T.Mesh(geo, mat); m.castShadow = !!shadow; return m; };
// The light a lantern throws on the ground: bright in the middle, gone at the edge
let halo = null; const pool = (c, o) => { if (!halo && typeof document !== 'undefined') { const k = document.createElement('canvas'); k.width = k.height = 64; const q = k.getContext('2d'), f = q.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, '#ffffffff'); f.addColorStop(.45, '#ffffff88'); f.addColorStop(1, '#ffffff00'); q.fillStyle = f; q.fillRect(0, 0, 64, 64); halo = new T.CanvasTexture(k); } const m = glow(c, o); m.map = halo; return m; };

// What a hidden champion looks like under true sight: nothing but a lit rim. A matcap that is black in the middle and bright at the edge, added onto the picture
let rim = null;
export function outline() {
  if (rim) return rim; const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), f = q.createRadialGradient(64, 64, 18, 64, 64, 64);
  f.addColorStop(0, '#000000'); f.addColorStop(.5, '#140402'); f.addColorStop(.78, '#a82c1c'); f.addColorStop(1, '#ffd2b4'); q.fillStyle = f; q.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; return rim = new T.MeshMatcapMaterial({ matcap: map, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
}

export class Lamps {
  constructor({ scene, actors, views, magic }) {
    Object.assign(this, { actors, views, magic, sweeps: [], state: {} });
    // While aiming: how far a lantern can be set, where it would stand, and what it would see from there
    const g = this.reach = new T.Group(); g.far = mesh(THIN, glow(GOLD, .8)); g.fill = mesh(DISC, glow(GOLD, .035)); g.at = new T.Group(); g.dot = mesh(SMALL, glow(GOLD, .9)); g.dot.scale.setScalar(.42); g.see = mesh(THIN, glow(GOLD, .35)); g.at.add(g.dot, g.see); g.add(g.far, g.fill, g.at); g.visible = false; g.position.y = .11; scene.add(g);
  }
  reset() { for (const s of this.sweeps) { s.mesh.parent?.remove(s.mesh); s.mesh.material.dispose(); } this.sweeps.length = 0; this.reach.visible = false; this.state = {}; }   // a new match
  build(w) {
    const root = new T.Group(), fire = w.sort === 'watchfire', t = w.team, v = { root, height: fire ? 1.5 : 1.15, x: w.x, z: w.z, age: 0, gone: 0, show: false, tongues: [] };
    const body = v.body = new T.Group(); body.scale.setScalar(SIZE); root.add(body);
    if (fire) {
      body.add(mesh(BOWL, IRON, true), mesh(RIM, BAND[t]), v.core = mesh(COAL, EMBER));
      for (let i = 0; i < 3; i++) { const l = mesh(LEG, IRON, true), a = i * 2.094 + .5; l.position.set(Math.cos(a) * .2, 0, Math.sin(a) * .2); l.rotation.set(Math.sin(a) * .28, 0, -Math.cos(a) * .28); body.add(l); }
      [[0, 0, 1, 0], [.1, .07, .68, 1], [-.09, .08, .6, 1], [.02, -.11, .55, 0]].forEach(([x, z, k, hot]) => { const m = mesh(TONGUE, FLAME[hot]); m.position.set(x, .62, z); m.k = k; body.add(m); v.tongues.push(m); });
    } else body.add(mesh(FOOT, IRON, true), v.core = mesh(PANE, GLASS[t]), mesh(CAP, IRON, true), mesh(KNOB, IRON), mesh(GRIP, IRON));
    v.lit = v.core.material; v.pool = mesh(DISC, pool(TEAM[t], .5)); v.pool.position.y = .07; v.pool.r = fire ? 2.6 : 2; root.add(v.pool);
    v.ring = new T.Group(); v.ring.add(mesh(THIN, glow(PALE[t], .7)), mesh(DISC, glow(TEAM[t], .04))); v.ring.scale.setScalar(SIGHTS[w.sort].r); v.ring.position.y = .1; v.ring.visible = false; root.add(v.ring);
    root.position.set(w.x, 0, w.z); root.rotation.y = (w.x * 7 + w.z * 3) % 6.28; return v;
  }
  // Every frame. aim: null, or { what: 'hooded' | 'spyglass' | 'watchfire', point } while a key or a button is held. hover: where the pointer is on the ground
  draw(game, me, seen, dt, now, { aim, hover }) {
    const team = me ? me.team : 0; this.state = { aim, hover, team };
    for (const w of game.wards) {
      seen.add(w.id); let v = this.views.get(w.id); if (!v) { v = this.build(w); this.actors.add(v.root); this.views.set(w.id, v); }
      if (w.alive) { v.age += dt; v.show = w.team === team || (game.visible(w) && game.spotted(w, team)); } else v.gone += dt;
      const k = w.alive ? Math.min(1, v.age * 4) : Math.max(0, 1 - v.gone * 2.2), pop = 1 + Math.sin(Math.min(1, v.age * 2.2) * Math.PI) * .22;
      v.root.visible = v.show && k > .01; if (!v.root.visible) continue; v.body.scale.set(SIZE * k, SIZE * k * pop, SIZE * k);
      const dark = !!w.dark || !w.alive; if (dark !== v.dark) { v.dark = dark; v.core.material = dark ? DEAD : v.lit; for (const m of v.tongues) m.visible = !dark; }
      const beat = dark ? .25 : 1 + Math.sin(now * 3.1 + w.x) * .12; v.pool.scale.setScalar(v.pool.r * k * beat); v.pool.material.opacity = dark ? .15 : .5;
      for (const [i, m] of v.tongues.entries()) { const f = 1 + Math.sin(now * (9 + i * 2.3) + i * 1.7) * .22; m.scale.set(m.k * (1.1 - f * .12), m.k * f, m.k * (1.1 - f * .12)); m.rotation.y = now * (1.5 + i); }
      v.near = !!hover && Math.hypot(hover.x - w.x, hover.z - w.z) < 1.4; v.ring.visible = w.alive && w.team === team && (!!aim || v.near); if (v.ring.visible) v.ring.children[0].material.opacity = dark ? .25 : .7;
    }
    // The ring of the trinket while it is aimed, around the champion
    const g = this.reach, mine = me && this.views.get(me.id); g.visible = !!aim && !!mine && me.alive;
    if (g.visible) {
      const glass = aim.what === 'spyglass', S = SIGHTS[aim.what], far = glass ? S.r : S.range; g.position.set(mine.x, .11, mine.z); g.far.scale.setScalar(far); g.fill.scale.setScalar(far); g.at.visible = !glass && !!aim.point;
      if (g.at.visible) { const d = Math.hypot(aim.point.x - me.x, aim.point.z - me.z) || 1, q = Math.min(1, far / d); g.at.position.set((aim.point.x - me.x) * q, .01, (aim.point.z - me.z) * q); g.see.scale.setScalar(S.r); }
    }
    // A sweep of the glass walks along with whoever cast it
    for (let i = this.sweeps.length; i--;) {
      const s = this.sweeps[i], left = s.until - game.time, v = this.views.get(s.unit.id); if (left <= 0 || !s.unit.alive || !v) { s.mesh.parent?.remove(s.mesh); s.mesh.material.dispose(); this.sweeps.splice(i, 1); continue; }
      s.mesh.visible = s.unit.team === team || game.spotted(s.unit, team); s.mesh.position.set(v.x, .1, v.z); s.mesh.scale.setScalar(s.r * (1 + Math.sin(now * 5) * .015)); s.mesh.material.opacity = .65 * Math.min(1, left * 2) * (.75 + Math.sin(now * 5) * .25);
    }
  }
  // What happened in the rules. o: { game, me, sees, sound, float, t, scene }
  on(e, { game, me, sees, sound, float, t, scene }) {
    const u = e.unit, M = this.magic, team = me ? me.team : 0; if (!u) return;
    if (e.type === 'ward') { if (u.team === team || (u.sort === 'watchfire' && sees(u))) { M.puff(u.x, .3, u.z, PALE[u.team], 9, { speed: 1.3, up: 2.6, size: .17, life: .6 }); M.shock(u.x, u.z, 1.2, TEAM[u.team], PALE[u.team], .4); if (u.owner === me) sound('blink'); } }
    else if (e.type === 'chip') { if (this.views.get(u.id)?.show) { M.puff(u.x, .7, u.z, PALE[u.team], 6, { kind: 'spark', speed: 4, up: 3, size: .12, life: .3, gravity: 9, bright: 2.2 }); sound('hit', u); } }
    else if (e.type === 'wardOut') { if (this.views.get(u.id)?.show) { M.puff(u.x, .5, u.z, e.how === 'broken' ? PALE[u.team] : 0xb8b0a4, e.how === 'broken' ? 12 : 6, { speed: e.how === 'broken' ? 3 : 1, up: 2.4, size: .18, life: .7 }); if (e.how === 'broken') { M.shock(u.x, u.z, 1.4, TEAM[u.team], 0xffffff, .35); sound('pop', u); } } }
    else if (e.type === 'unveil') { if (u.team === team) return; M.spark(u.x, .9, u.z, 1.7, 0xfff2c0, 0xffffff, .35); M.shock(u.x, u.z, 1.7, 0xffe9a8, 0xffffff, .5); M.puff(u.x, .8, u.z, 0xffe9a8, 16, { kind: 'spark', speed: 3.6, up: 4.5, size: .14, life: .55, gravity: 6, bright: 2.3 }); if (u.kind === 'ward') float(u.x, u.z, t('Lantern found'), '#ffe9a8', 14, 1.7); sound('blink', u); }   // a short sparkle: an enemy lantern or trap has just been found
    else if (e.type === 'sweep') { if (u.team !== team && !sees(u)) return; const c = u.team === team ? GOLD : TEAM[u.team], m = mesh(THIN, glow(c, .65)); scene.add(m); this.sweeps.push({ unit: u, until: game.time + e.s, r: e.r, mesh: m }); M.shock(u.x, u.z, e.r, c, 0xffffff, .7); M.puff(u.x, .4, u.z, c, 14, { speed: 5, up: 1.5, size: .16, life: .6, ring: 1 }); if (u === me) sound('cast'); }
  }
  // Hit points as pips over the ones in sight; for one's own, held or pointed at, the seconds it has left
  bars(ink, project, game, t) {
    const { aim, team } = this.state;
    for (const w of game.wards) {
      const v = this.views.get(w.id); if (!w.alive || !v || !v.show) continue; const ours = w.team === team, told = ours && (aim || v.near); if (ours && w.hp >= w.maxHp && !told && !w.dark) continue;
      const [x, y, front] = project(w.x, v.height, w.z); if (!front || x < -40 || y < -20) continue; const n = w.maxHp, wide = n * 9 - 2, l = x - wide / 2;
      ink.fillStyle = '#0d0906e6'; ink.beginPath(); ink.roundRect(l - 2, y - 2, wide + 4, 9, 2.5); ink.fill(); for (let i = 0; i < n; i++) { ink.fillStyle = i < w.hp ? INK[w.team] : '#3a332c'; ink.fillRect(l + i * 9, y, 7, 5); }
      const note = w.dark ? t('put out') : told && w.ends < Infinity ? t('{n} s left', { n: Math.max(0, Math.ceil(w.ends - game.time)) }) : ''; if (note) { ink.font = '12px Georgia, "Songti SC", serif'; ink.lineWidth = 3; ink.strokeStyle = '#17120ecc'; ink.fillStyle = w.dark ? '#c8c2b8' : '#fff3d6'; ink.strokeText(note, x, y - 6); ink.fillText(note, x, y - 6); }
    }
  }
  // The little map: one's own team's lanterns as diamonds and watchfires as flames, and enemy ones while they are in sight
  chart(c, X, Y, game) {
    const { team } = this.state;
    for (const w of game.wards) {
      if (!w.alive || (w.team !== team && !(game.visible(w) && game.spotted(w, team)))) continue; const x = X(w.x), y = Y(w.z), fire = w.sort === 'watchfire', r = fire ? 11 : 10;
      c.beginPath(); if (fire) { c.moveTo(x, y - r - 2); c.quadraticCurveTo(x + r + 1, y, x + r * .62, y + r * .7); c.lineTo(x - r * .62, y + r * .7); c.quadraticCurveTo(x - r - 1, y, x, y - r - 2); } else { c.moveTo(x, y - r); c.lineTo(x + r * .8, y); c.lineTo(x, y + r); c.lineTo(x - r * .8, y); }
      c.closePath(); c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = '#1b1712'; c.stroke(); c.fillStyle = w.dark ? '#8a8378' : fire ? '#ffb347' : '#fff0a8'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK[w.team]; c.stroke();
    }
  }
}
