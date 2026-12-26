// Emberhollow: the vision game. Rules only, like sim.js, and mixed into the game the way ai.js is, so "this" is the game.
//
// ---- Lights: the one thing everything else here is built on
// game.lights is a plain list. Whatever stands in the light of a team is seen by that team. Game.spotted() and Game.visible() ask the
// list itself, so a light works from the moment it is pushed and ends the moment it is taken out; nothing has to be registered anywhere.
//   game.lights.push({ team, x, z, r, until, truesight })      or      game.light({ ... }), which fills in the rest and returns it
//   team        0 or 1: who sees by it
//   x, z, r     a circle on the ground, in meters
//   until       the game time at which it goes out (Infinity: never). Spent lights are swept from the list on their own
//   truesight   also shows what is invisible: champions with u.hidden, lanterns, traps on the ground
// and, when wanted:
//   on          a unit to follow: the light stands where the unit stands and goes out when it dies
//   eye         sees the way somebody standing there would: not through walls, and into tall grass only from inside the same grass.
//               Without it a light is a flare: everything in the circle is seen, over walls and in the grass
//   faint       (with truesight) a light for hidden things only: hidden champions show as outlines and cannot be aimed at, lanterns and
//               traps are found all the same, and whoever is not hidden is not seen by it at all
//   quell       enemy lanterns and traps in it stop working for as long as they stay in it
//   off         switched off for now (the light of a lantern that is quelled)
// A flare is one line:  game.light({ team: u.team, x: p.x, z: p.z, r: 9, until: game.time + 5 })   and with truesight: true it also finds what hides.
// Whoever wants to be invisible sets u.hidden to the time it ends (Infinity for good): every true sight on this list, towers included, bares it again.
// Three questions for everybody else:  game.lit(u, team)  0 not in a light, 1 seen, 2 seen with true sight
//                                      game.bared(u)      something invisible that its enemies see anyway (this is what visible() adds)
//                                      game.buried(z, team)  a trap on the ground that this team cannot see
//
// ---- What stands on the list
// Towers: true sight around them, for good. Hooded Lanterns (the trinket on the key 4): a small unit that nobody but its own team sees, with
// a light of its own. Watchfires (bought, the key 2): seen by everybody, never burn out, true sight, quell enemy lanterns. Seeker's Glass
// (the other trinket): a faint true sight that walks with the champion for a few seconds and quells.
// Lanterns and watchfires live in game.wards, not in game.units: no ability, troop, tower, or projectile ever touches them. Only an attack
// order does, and Game.damage() hands every hit on one to chip() below.
import { BEASTS, capsule } from './maps.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let CHAMPIONS;

export const SIGHTS = {
  hooded: { hp: 3, r: 10, lasts: 90, gold: 20, range: 6, charges: 2, most: 3 },   // most: how many of one champion stand at once
  watchfire: { hp: 4, r: 9, gold: 30, range: 6 },
  spyglass: { r: 8, lasts: 8 },
  tower: 9, swap: 30   // the radius of a tower's true sight; seconds before a trinket fresh from the shop can be used
};
// Both trinkets come back sooner as the match goes on: between minute 5 and minute 20 the wait shrinks by a third
const late = t => clamp((t - 300) / 900, 0, 1);
export const refill = t => 90 - 30 * late(t), sweepWait = t => 75 - 25 * late(t);

// ---- Walls stop the eye. A grid of half meters, a little thinner than the rock itself so that a corner can be looked around
const THIN = .3, grids = new WeakMap();
function gridOf(M) {
  let g = grids.get(M.walls); if (g) return g;
  const cols = Math.ceil(M.W * 4), rows = Math.ceil(M.D * 4), cells = new Uint8Array(cols * rows), at = (v, half) => Math.floor((v + half) * 2);
  for (const w of M.walls) {
    const [ax, az, bx, bz, r] = w, c0 = Math.max(0, at(Math.min(ax, bx) - r, M.W)), c1 = Math.min(cols - 1, at(Math.max(ax, bx) + r, M.W)), r0 = Math.max(0, at(Math.min(az, bz) - r, M.D)), r1 = Math.min(rows - 1, at(Math.max(az, bz) + r, M.D));
    for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) if (!cells[j * cols + i] && capsule(w, (i + .5) / 2 - M.W, (j + .5) / 2 - M.D).gap < -THIN) cells[j * cols + i] = 1;
  }
  grids.set(M.walls, g = { cols, rows, cells }); return g;
}
// Is there a straight open line between two points? trim: the last meters before the far end do not count (for lighting the face of a rock)
export function sightline(M, ax, az, bx, bz, trim = 0) {
  if (!M.walls.length) return true; const g = gridOf(M), dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), n = Math.ceil(d / .5);
  for (let i = 1; i < n; i++) { const k = i / n; if (d * (1 - k) < trim) break; const c = Math.floor((ax + dx * k + M.W) * 2), r = Math.floor((az + dz * k + M.D) * 2); if (c >= 0 && r >= 0 && c < g.cols && r < g.rows && g.cells[r * g.cols + c]) return false; }
  return true;
}
// Everything a team sees by, for drawing the fog: [x, z, radius, stopped by walls]
export function eyes(g, team) {
  const out = []; for (const u of g.units) if (u.alive && u.team === team) out.push([u.x, u.z, u.kind === 'hero' ? 14.5 : u.kind === 'minion' ? 9 : 12, true]);
  for (const l of g.lights) if (l.team === team && !l.off && !l.faint && l.until > g.time && !(l.on && (!l.on.alive || (l.eye && l.on.kind !== 'ward')))) { const p = l.on || l; out.push([p.x, p.z, l.r, !!l.eye]); }   // the eye of a tower adds nothing to what the tower sees anyway, and a faint light shows no ground
  return out;
}

// ---- Where a lantern is worth something: every patch of tall grass, and the mouth of each pit
const places = new WeakMap();
function placesOf(M) {
  let P = places.get(M); if (P) return P;
  const laneOf = p => { let best = null, off = 9; for (const l in M.lanes) { const o = M.along(l, p.x, p.z, 0).off; if (o < off) { off = o; best = l; } } return best; }, n = M.core(0), q = Math.hypot(n.x, n.z) || 1;
  const pits = M.camps.filter(c => (BEASTS[c[0]].boss || BEASTS[c[0]].team)).map(([type, x, z]) => { const s = M.half({ x, z }, 0) > 0 ? -1 : 1; return { type, x, z, mouth: { x: x + n.x / q * s * 3.2, z: z + n.z / q * s * 3.2 } }; });   // a pit opens toward the river
  const spot = p => ({ ...p, river: Math.abs(M.half(p, 0)) < 13, lane: laneOf(p) });
  places.set(M, P = { pits, spots: [...M.brush.map(([ax, az, bx, bz]) => spot({ x: (ax + bx) / 2, z: (az + bz) / 2 })), ...pits.map(p => spot(p.mouth))] }); return P;
}

const rules = {
  // The start of a match: true sight around every tower, and a trinket for everybody where there is fog to see through
  dawn() {
    const fog = !!this.map.big; this.wardCount = 0;
    if (!this.map.brawl) for (const o of this.solids) if (o.kind === 'tower') this.light({ team: o.team, on: o, r: SIGHTS.tower, truesight: true, eye: true });
    for (const h of this.heroes) Object.assign(h, { trinket: fog ? 'hooded' : null, lamps: fog ? SIGHTS.hooded.charges : 0, lampAt: 0, trinketAt: 0, fires: 0, vision: 0 });   // lamps: lanterns ready; lampAt: when the next one is; fires: watchfires carried
  },

  // ---- Lights
  light(o) { const l = { x: 0, z: 0, r: 8, until: Infinity, truesight: false, ...o }; if (l.on) { l.x = l.on.x; l.z = l.on.z; } this.lights.push(l); return l; },
  shines(l, u) {   // does this light fall on u right now
    if (l.off || l.until <= this.time || (l.on && !l.on.alive)) return false;
    const p = l.on || l, dx = u.x - p.x, dz = u.z - p.z; if (dx * dx + dz * dz > l.r * l.r) return false; if (!l.eye) return true;
    if (u.brush && u.brush !== (l.on ? l.on.brush : l.brush ??= this.map.inBrush(l)) && !this.loud(u)) return false;
    return sightline(this.map, p.x, p.z, u.x, u.z);
  },
  lit(u, team) { let best = 0; for (const l of this.lights) if (l.team === team && !(l.faint && !(u.hidden > this.time || u.trap)) && this.shines(l, u)) { if (l.truesight) return 2; best = 1; } return best; },
  bared(u) { for (const l of this.lights) if (l.truesight && l.team !== u.team && !(l.faint && u.kind === 'hero') && this.shines(l, u)) return true; return false; },
  buried(z, team) { return !!z.trap && z.team !== team && z.end !== undefined && this.lit(z, team) < 2; },   // while it is being laid everybody sees it; once it is armed, true sight only
  loud(u) { return this.time - (u.provoke || -9) < 1 || this.time - (u.swingAt ?? -9) < 1; },   // whoever attacks out of tall grass gives itself away for a second
  sightline(a, b) { return sightline(this.map, a.x, a.z, b.x, b.z); },

  // ---- Lanterns and watchfires
  plant(u, sort, p, tag) {
    const S = SIGHTS[sort], now = this.time, k = Math.min(1, S.range / (dist(u, p) || 1));
    const w = { id: 'w' + ++this.wardCount, kind: 'ward', sort, team: u.team, owner: u, x: u.x + (p.x - u.x) * k, z: u.z + (p.z - u.z) * k, r: .4, maxHp: S.hp, hp: S.hp, alive: true, born: now, ends: S.lasts ? now + S.lasts : Infinity, hidden: sort === 'hooded' ? Infinity : 0, place: tag };
    for (let i = 0; i < 3; i++) this.map.settle(w); this.bound(w); w.brush = this.map.inBrush(w);
    const mine = this.wards.filter(q => q.alive && q.owner === u && q.sort === sort); while (mine.length >= (S.most || 1)) this.wardOut(mine.shift(), null, 'replaced');   // the oldest goes
    w.light = this.light({ team: u.team, on: w, r: S.r, until: w.ends, eye: true, truesight: sort === 'watchfire', quell: sort === 'watchfire' });
    this.wards.push(w); u.vision += 1; this.fx('ward', { unit: w }); return w;
  },
  wardOut(w, src, how) { w.alive = false; w.hp = 0; w.diedAt = this.time; this.fx('wardOut', { unit: w, src, how }); },   // how: 'broken', 'spent', 'replaced'
  // The trinket on the key 4: a lantern at p, at most six meters away, or a sweep around the champion
  trinket(u, p, tag) {
    const now = this.time; if (!u.trinket || !u.alive || this.over || u.stunned > now || u.trinketAt > now) return false;
    if (u.trinket === 'spyglass') { const S = SIGHTS.spyglass; u.trinketAt = now + sweepWait(now); this.light({ team: u.team, on: u, r: S.r, until: now + S.lasts, truesight: true, faint: true, quell: true }); this.fx('sweep', { unit: u, r: S.r, s: S.lasts }); return true; }
    if (u.lamps < 1) return false; u.lamps--; if (!u.lampAt) u.lampAt = now + refill(now); this.plant(u, 'hooded', p || u, tag); return true;
  },
  watchfire(u, p, tag) { if (!u.fires || !u.alive || this.over || u.stunned > this.time) return false; u.fires--; this.plant(u, 'watchfire', p || u, tag); return true; },   // the key 2
  // The shop: a watchfire to carry, one at a time, or the other trinket. Says no when there is nothing to take
  takeSight(u, id) {
    if (!u.trinket) return false; if (id === 'watchfire') { if (u.fires) return false; u.fires = 1; return true; }
    if (u.trinket === id) return false; const now = this.time; u.trinket = id; u.lamps = 0; u.lampAt = id === 'hooded' ? now + SIGHTS.swap : 0; u.trinketAt = id === 'hooded' ? 0 : now + SIGHTS.swap; return true;
  },
  // A hit on a lantern: only basic attacks count, and each takes one point, whoever swings
  chip(src, w, basic) {
    if (!w.alive || !basic || this.over) return 0; w.hp -= 1; w.hitAt = this.time; this.fx('chip', { unit: w, src }); if (w.hp > 0) return 1;
    const by = src.pet || src; this.wardOut(w, by, 'broken'); if (by.kind === 'hero') { const n = SIGHTS[w.sort].gold; this.give(by, n, 0); by.vision += 2; this.fx('gold', { unit: by, x: w.x, z: w.z, amount: n }); } return 1;
  },

  // Five times a second, before anybody looks: lights follow and go out, lanterns come back, burn out, are quelled and found, traps likewise
  shine() {
    const now = this.time, L = this.lights, full = SIGHTS.hooded.charges, dt = Math.min(.5, now - (this.shoneAt ?? now)); this.shoneAt = now;
    for (let i = L.length; i--;) { const l = L[i]; if (l.until <= now || (l.on && !l.on.alive)) L.splice(i, 1); else if (l.on) { l.x = l.on.x; l.z = l.on.z; } }
    if (this.map.big) for (const h of this.heroes) if (h.trinket === 'hooded' && h.lamps < full && now >= h.lampAt) { h.lamps++; h.lampAt = h.lamps < full ? h.lampAt + refill(now) : 0; }
    const quelled = (o, fire) => L.some(l => l.quell && l.team !== o.team && !(fire && l.on && l.on.kind === 'ward') && this.shines(l, o));   // one watchfire does not put out another; the glass does
    if (this.wards.length) {
      for (const fire of [true, false]) for (const w of this.wards) if (w.alive && (w.sort === 'watchfire') === fire) {
        if (now >= w.ends) { this.wardOut(w, null, 'spent'); continue; }
        w.dark = quelled(w, fire); w.light.off = w.dark;
        const bare = w.hidden > now && this.bared(w); if (bare && !w.bare) this.fx('unveil', { unit: w }); w.bare = bare;
        if (!w.dark && this.heroes.some(h => h.alive && h.team !== w.team && this.visible(h) && this.shines(w.light, h))) w.owner.vision += dt / 10;   // one point for every ten seconds an enemy champion is in its light
      }
      this.wards = this.wards.filter(w => w.alive || now - w.diedAt < 1.2);
    }
    for (const z of this.zones) if (z.trap) {
      const dark = quelled(z); if (dark !== !!z.dark) { z.dark = dark; if (dark) { z.armed = z.fire; z.fire = () => {}; } else z.fire = z.armed; }
      const bare = z.end !== undefined && this.lit(z, 1 - z.team) > 1; if (bare && !z.bare) this.fx('unveil', { unit: z }); z.bare = bare;
    }
  },

  // ---- The computer players
  // At the shop: a watchfire now and then (supports nearly always, junglers often), decided once a visit; junglers change to the glass around minute nine
  shopSight(u) {
    if (!u.trinket) return; const now = this.time;
    if (now - (u.shopAt ?? -99) > 8) u.wantFire = now > 150 && this.random() < (CHAMPIONS[u.champion].role === 'Support' ? .9 : u.lane === 'jungle' ? .6 : .2);
    u.shopAt = now; if (u.wantFire && !u.fires && this.buy(u, 'watchfire')) u.wantFire = false;
    if (u.lane === 'jungle' && u.trinket === 'hooded' && now > 540) this.buy(u, 'spyglass');
  },
  // Asked from thinkAI when there is no fight: true when the champion has something to do for the sight of its team.
  // It only knows what its team sees: lanterns that true sight has shown, the clock of the dragon and the wyrm, where the troops stand
  wardAI(u, { near, hp, danger, plan }) {
    const now = this.time, M = this.map, t = u.team; if (!u.trinket) return false;
    if (near.length || hp < .45 || u.recall || plan.nexus || (plan.help && dist(u, plan.help) < (now > 480 ? 55 : 32))) { u.errand = null; return false; }   // a fight, a wound, or a tower close enough to help comes first
    // An enemy lantern in plain view and nobody around to punish it: break it
    let prey = null, far = 9.5; for (const w of this.wards) if (w.alive && w.team !== t) { const d = dist(u, w); if (d < far && this.visible(w) && this.spotted(w, t) && !danger(w)) { far = d; prey = w; } }
    if (prey) { u.order = { type: 'attack', target: prey }; return true; }
    const P = placesOf(M), e = u.errand;
    if (e) {   // on the way to a place
      const can = e.what === 'watchfire' ? u.fires > 0 : u.trinket === 'hooded' && u.lamps > 0 && u.trinketAt <= now;
      if (!can || now > e.until || danger(e)) u.errand = null;
      else if (dist(u, e) > SIGHTS[e.what].range - .6) { u.order = { type: 'move', x: e.x, z: e.z }; return true; }
      else { u.errand = null; if (e.what === 'watchfire') this.watchfire(u, e, e.tag); else this.trinket(u, e, e.tag); return false; }
    }
    const soon = this.camps.filter(c => (BEASTS[c.type].boss || BEASTS[c.type].team) && (c.alive || c.at - now < 80)), scout = u.lane === 'jungle' || CHAMPIONS[u.champion].role === 'Support';   // an objective that is up or about to be
    // The glass: sweep where lanterns like to stand, at the river and beyond it, and around a pit that matters
    if (u.trinket === 'spyglass' && u.trinketAt <= now && P.spots.some(s => dist(u, s) < 5 && (s.river || M.half(s, t) < -4))) this.trinket(u);
    if (now < (u.errandAt || 0) || now < 50) return false; u.errandAt = now + 2.5 + this.random() * 3;
    const mine = p => this.wards.some(w => w.alive && w.team === t && dist(w, p) < 8.5);
    if (u.fires) {   // a watchfire belongs into the pit of the next objective
      const pit = P.pits.filter(p => soon.some(c => c.x === p.x && c.z === p.z) && dist(u, p.mouth) < (scout ? 48 : 24) && !danger(p.mouth) && !this.wards.some(w => w.alive && w.team === t && w.sort === 'watchfire' && dist(w, p) < 9)).sort((a, b) => dist(u, a.mouth) - dist(u, b.mouth))[0];
      if (pit) { u.errand = { ...pit.mouth, what: 'watchfire', tag: 'pit', until: now + 30 }; return false; }
    }
    if (u.trinket !== 'hooded' || u.lamps < 1 || u.trinketAt > now) return false;
    const lane = M.lanes[u.lane] ? u.lane : null, pushed = !!lane && this.front(lane, 1 - t) > M.routes[lane].total * .6, towers = k => this.solids.filter(o => o.alive && o.kind === 'tower' && o.team === k).length;
    const lead = this.kills[t] - this.kills[1 - t] + 3 * (towers(t) - towers(1 - t)), ahead = lead >= 4, behind = lead <= -4;
    if (!scout && u.lamps < SIGHTS.hooded.charges && !pushed && !soon.length) return false;   // everybody else keeps one for when it matters
    let best = null, top = 0;
    for (const s of P.spots) {
      const d = dist(u, s), own = M.half(s, t); let v, tag, reach = scout ? (u.lane === 'jungle' ? 36 : 27) : 13;
      if (soon.some(c => dist(c, s) < 11)) { v = scout ? 7 : 4; tag = 'pit'; reach = scout ? 44 : 16; }   // the grass by the pit before the dragon wakes
      else if (pushed && s.lane === lane && own > 3) { v = 5.5; tag = 'lane'; }   // pushed in: the grass beside the own lane
      else if (own < -9) { if (!ahead || !scout) continue; v = 5; tag = 'deep'; }   // ahead: deep in their half
      else if (s.river) { v = 3.5; tag = 'river'; }
      else if (s.lane && s.lane === lane) { v = 2.5; tag = 'lane'; }
      else if (behind && own > 9) { v = 3; tag = 'home'; }   // behind: the own jungle
      else if (scout) { v = 1.5; tag = 'home'; } else continue;
      if (d > reach || mine(s) || danger(s) || (plan.boss && tag !== 'pit')) continue; v -= d * .1; if (v > top) { top = v; best = { x: s.x, z: s.z, what: 'hooded', tag, until: now + 8 + d / 4 }; }   // while the team is at the dragon, only the pit matters
    }
    if (best) u.errand = best; return false;
  }
};
export function watch(game, data) { ({ CHAMPIONS } = data); Object.assign(game.prototype, rules); }

// ---- The words of the vision game in Chinese: [English, 中文]. lang.js adds them to its table
export const WORDS = [
  ['Hooded Lantern', '暗灯'], ["Seeker's Glass", '寻影镜'], ['Watchfire', '哨火'], ['Sight', '视野'], ['Vision', '视野分'],
  ['Your trinket, on the key 4, free of charge. Sets a lantern at the pointer, up to 6 meters away, that only your team can see. It lights the ground around it for 90 seconds, not through walls, and looks into tall grass only when it stands in it. You carry two; a new one comes about every 90 seconds, sooner late in the match. Three of yours stand at once.', '你的饰品，按 4 使用，免费。在指针处（最远 6 米）放一盏只有己方看得见的暗灯，照亮周围 90 秒：隔墙看不到，站在草丛里才看得进草丛。可存两盏，大约每 90 秒补一盏，后期更快；同时最多立三盏。'],
  ['The other trinket, on the key 4, free of charge. For 8 seconds it finds enemy lanterns and traps within 8 meters of you and puts them out, and shows hidden champions as outlines. Ready again after about 75 seconds, sooner late in the match.', '另一种饰品，按 4 使用，免费。8 秒内找出你周围 8 米的敌方暗灯和陷阱并让它们失效，隐身的英雄会显出轮廓。大约 75 秒后可再用，后期更快。'],
  ['Carry one and set it with the key 2. Everybody can see it and it never burns out. It shows hidden champions, lanterns, and traps around it and puts enemy lanterns out. One of yours stands at a time.', '随身带一个，按 2 放下。所有人都看得见，不会熄灭；能照出周围隐身的英雄、暗灯和陷阱，并让敌方暗灯失效。同时只能立一个。'],
  ['No lantern is ready yet.', '暗灯还没补好。'], ['You carry no watchfire. Buy one at the shop.', '身上没有哨火，去商店买一个。'], ['You can carry one watchfire at a time.', '一次只能带一个哨火。'], ['That is the trinket you carry.', '你带的就是这个饰品。'], ['Take it, free of charge', '免费换上'],
  ['Press 4 to set a hidden lantern: it watches the ground around it for a minute and a half.', '按 4 放一盏暗灯，它会替你盯住周围一分半钟。'], ['Tap the lantern button to set a hidden lantern: it watches the ground around it for a minute and a half.', '点暗灯按钮放一盏暗灯，它会替你盯住周围一分半钟。'],
  ['{n} s left', '还剩 {n} 秒'], ['Lantern found', '发现暗灯'], ['put out', '已失效']
];
