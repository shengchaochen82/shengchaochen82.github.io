// Building blocks for COMBAT STATE: what a champion or its victim IS for a while (marked, untargetable, an egg, linked, carried, cloaked …).
// Same style as kits.js: a builder takes one options object and returns a skill with cast, ai (and aid), and nums. Cast flow (charges, channels,
// stances, recasts in several steps) lives in kits2.js. Nothing here draws anything: every event goes through g.fx.
// Tests: node _tools/tests/kits3.test.mjs (every block below, by numbers, as the player and as computer players).
//
// ================================================================ HOW IT HOOKS IN
// kits.js   strike() and bless() ask ext.before / ext.after / ext.bless, so EVERY builder of kits.js (bolt, lob, cone, nova, boon, aid …) understands the new keys below.
// sim.js    equip(Game), called once at the end of sim.js, wraps damage, kill, visible, enemies, free, stun, slow, push, pull, mend, cast, spell, attack, update, step, fly,
//           thinkAI and petTurn. Two loops of sim.js (fly, burst) skip units with t.out > time. maps.js has Field.raise(w) / lower(w). ai.js leaves secret zones alone.
//
// ================================================================ NEW KEYS FOR e (what a hit does to an enemy)
//   tag: 'brand' | { name, n: 1, s: 5, max: 3, spread: r }   puts named marks (spread: when the bearer dies, they pass to the enemies within r)
//   per: { tag, dmg: .2, use }                               20% more damage for every mark on the target (use: and takes them off)
//   pop: { tag, at: 3, e, r, spread: e2 }                    at three marks they burst: e for the bearer and, with r, e2 (or e) for the enemies within r
//   wall: e2                                                 with push or pull: if terrain, a raised wall or the map edge cuts the way short, e2 strikes as well
//   plus: (g, u, t, k) => n                                  flat extra damage, e.g. plus: perStack('souls', 2)
//   exec: .12 | [per rank]                                   after the hit, a target below this share of its health dies (not bosses)
//   reveal: s                                                shows a hidden or camouflaged target, also in brush, for s seconds
// ================================================================ NEW KEYS FOR b (what a friend gets)
//   stasis: s                       cannot be hurt or targeted, and cannot act           vanish: s | { s, unseen }     cannot be hurt or targeted, but acts
//   camo: { s, r: 4 }               unseen until an enemy champion or tower is within r meters; an attack or an ability ends it (hide stays unseen at any distance)
//   ambush: { e, s: 6 }             the first attack or ability that hits within s seconds strikes with e as well (goes with hide or camo)
//   rescue: { s, back: .3 }         would the friend die within s seconds, it is back at 30% health instead
//   next: { n: 1, s: 5, dmg: { n, ad, ap }, range: 2, dash: 4, reset: true, e, splash: { r, part: .5 }, exec: .1, cone: { half: .6, part: 1 } }
//                                   the next n basic attacks within s seconds: bonus damage, more reach, a dash to a target up to 4 m out of reach, the attack
//                                   timer reset now, an e object on hit, part of the damage around the target, an execute, and an attack at everybody in a cone
//                                   (empower of kits.js remains: flat damage on one attack)
//
// ================================================================ BUILDERS (options as in kits.js: cd, cost, range, e, self, color, look, big, flags)
//  1 marks      lunge({ range, e, free: 'brand' | { tag, use, cd } })                  dash to a champion; against a marked one no cooldown and no cost
//               P3.tag({ name, max, s }, 'hit' | 'spell')                              passive: attacks (or ability hits) put marks
//               P3.burst({ tag, at: 3, e, each })                                      passive: an attack on an enemy with that many marks takes them off and strikes with e
//               one mark through passive, Q and E:   join(P3.tag({ name: 'brand' }), …)
//                   bolt({ …, e: { dmg, per: { tag: 'brand', dmg: .2 }, pop: { tag: 'brand', at: 3, e: { stun: 1 }, r: 3 } } })   lunge({ …, free: 'brand' })
//               by hand: mark(g, u, t, name, { n, s, max }) · marks(g, t, name) · consume(g, t, name)
//  2 blocker    screen({ shape: 'line' | 'arc' | 'circle', width, gap, radius, half, lasts, lobs, follow, e })    enemy line shots, homing shots and ranged basic
//               attacks end in it (zones with wall: true, which sim.js knows already); lobs: also what flies in an arc (zones with from). Tower shots and allied shots pass
//  3 untarget.  boon({ low: .3, self: { stasis: 2.5 } })   ward({ range, give: { stasis: 2 }, when: .3 })   boon({ self: { vanish: .6 } })
//               soar({ range, s: .8, land: { r, …e } })                                untargetable while flying to the spot
//               guard({ range, s, reach, still })                                      an ALLY is untargetable while the caster stands still (rooted) within reach of it
//               by hand: stasis(g, u, s) · vanish(g, u, s, unseen) · hold(g, by, t, s, { out: true, need }) / release(g, c)
//  4 death      P3.cheat({ cd: 150, egg: { s: 4, hp: .4, back: .5 } })                 instead of dying: an egg with 40% health that cannot move, act or be healed; hatches at 50%
//               P3.cheat({ cd: 150, stand: { s: 4, back: .3 } })                       fights on at 1 health, cannot be healed or killed; a takedown saves (30%), else it dies
//               ward({ range, give: { rescue: { s: 4, back: .3 } } })                  the blessing for an ally
//  5 growth     P3.growth({ name: 'souls', on: { slay: 1, takedown: 5, spell: 1, hit: 1 }, stat: { ap: .6 }, max, at: [{ n: 100, then }] })    u.count shows the number
//               evolve(bolt, { …options }, { pierce: true }, atLeast('souls', 100))    one ability, built twice: the upgraded one is cast once the condition holds
//               e: { dmg, plus: perStack('souls', 1.5) }                               ability damage from stacks.   by hand: stacks(u, name) · gain(g, u, name, n)
//  6 walls      cone({ …, e: { dmg, push: 4, wall: { stun: 1, dmg } } })               any builder of kits.js
//               charge({ range, e, pin: { stun: 1.5, dmg }, end: e, champions })       takes the first enemy along; pin if the rush ends at terrain, end if in the open
//  7 counter    counter({ s: 1.5, basic: 'next' | 'all' | false, spell: 'first' | 'all' | false, e: { stun: 1 }, reach, refund: .5 })
//  8 links      link({ to: 'ally', range, reach, s, give: { heal }, both: { ms: .2 }, share: .3, end })    give: every half second; both: a buff for both; share: of its damage
//               link({ range, reach, s, e, end, each })                                on an enemy champion: every option of leash in kits.js, and the same numbers
//  9 shots      shot({ range, speed, width, pierce, e, curve: .8, bounce: 2, gain: { dmg: 2, speed: 9, r: 1.4 }, split: { n: 3, spread, range, e, on: 'end' | 'hit' },
//               back: e2, stop: { r, wait: 2, …e } })    back: a boomerang with e2 on the way home; stop: flies to the pointer, lies there, bursts; a second cast bursts it early
//               (bolt of kits.js keeps: n shots in a fan, burst on hit, hook, chain; lob keeps the delayed strike)      by hand: launch(g, u, from, angle, o) gives the shot back
// 10 carry      carry({ range, s: 2, far: 6, e, land: { r, …e }, ally, safe })         first cast grabs an enemy champion (ally: a friend), second throws it to the pointer
//               swallow({ range, s: 3, give, out, far })                               a friend rides along untargetable; the second cast, or time, lets it out
// 11 clones     decoy({ lasts: 6, deal: .3, take: 1.5, range, run, swap, fool: .65, self: { hide: 1.5 } })     by hand: clone(g, u, p, { lasts, deal, take, fool, march })
// 12 stealth    boon({ flags: { stealth: true }, self: { camo: { s: 8, r: 4 }, ambush: { e } } })    flare({ range, radius, lasts, e })    secret(trap({ … }))
//               by hand: reveal(g, team, t, s) · light(g, team, p, r, s)
// 13 terrain    pillars({ range, length: 6, thick: .7, lasts: 4, e })                  a wall across the aim: nobody walks, dashes or is pushed through; leaps go over
//               by hand: raise(g, u, [x1, z1, x2, z2, radius], s, { e, k, look }) · rock(g, x, z, r) · reach(g, from, angle, max, r)
// 14 attacks    boon({ self: { next: { n: 3, dmg: { n: D(20, 10), ad: .3 }, dash: 4, reset: true, e: { slow: [.3, 1] } } } })
// 15 zones      bullseye({ range, radius, delay, e, core: { r, …e2 }, hole })          core: the middle is struck by e2 as well; hole: nobody that close is touched
//               swell({ range, from, to, lasts, stages: 4, every, e, end, follow })    grows in stages, or closes in (from > to); every g.zone warns by itself ('zone' event)
//    helpers    join(...passives): hooks of the same name all run (P.join of kits.js keeps only the last one) · plus(skill, e | b): one more tooltip line (damage, healing, shield)
//
// ================================================================ STATE ON UNITS, for the HUD                     (death clears all of it, except what is marked "kept")
//   t.tags { name: { n, until, by } }   u.out: untargetable until   u.frozen: in stasis until   u.carried { by, until }   u.egg { until, hp }   u.doom { until }
//   u.rescue { until, by }   u.cheat (the passive's options) and u.cheatAt: ready again at, kept   u.stacks { name: n } and u.count: kept for good
//   u.parry { until, basic, spell }   u.shared { by, share, until }   u.camo { until, r }   u.ambush { until }   u.next { n, until, plus }   u.lit: shown until
//   casters: u.load (what it carries), u.double (its clone), u.orb (its waiting shot)   pets: c.clone, c.champion, c.frail   zones: z.secret, z.shown, z.lobs
//   A unit in stasis, an egg, and a carried unit also count as stunned (u.stunned > time), tick by tick, so everything that asks about stuns already works
// ================================================================ EVENTS
//   reused as they are drawn today: mark { unit, n, name } · stasis { unit, s } · parry · tether · slam · ring · smoke · blink · slash · revive · passive · impact
//       · fadeout (a clone dies) · zone / fade / burst (every warning; a raised wall and a screen are rows of zones with look 'barrier', a dome 'dome')
//   new, drawn by nothing yet:  egg { unit, s } · doom { unit, s } · crash { unit, x, z } · grab { unit, by } · throw { unit, x, z } · clone { unit, of }
//       · wall { x1, z1, x2, z2, r, s } · light { x, z, r, s, team }
import { strike, bless, amount, ext, make, val, turn, worthy, around, twice, dist, at, angle, lead } from './kits.js';
import { capsule } from './maps.js';

const K = g => g.k3 ||= { holds: [], pillars: [], lights: [], clones: [], screens: [] };
const index = s => 'QWER'.indexOf(s.key), hurt = (g, f, s = 1.5) => g.time - (f.hitAt || -9) < s, ahead = (u, a, d) => ({ x: u.x + Math.cos(a) * d, z: u.z + Math.sin(a) * d });
// One more line under an ability: for an e object its damage, for a blessing its healing and shield
const line = (kind, n, o) => [kind, n, { ap: o.ap, ad: o.ad, maxHp: o.hp }], num = x => !x ? [] : [...(x.dmg ? [line('damage', x.dmg, x)] : []), ...(x.heal ? [line('healing', x.heal.n, x.heal)] : []), ...(x.shield ? [line('shield', x.shield.n, x.shield)] : [])];
export const plus = (skill, ...list) => { for (const x of list) skill.nums.push(...num(x)); return skill; };
const friend = (g, u, p, r, self) => g.friends(u, r + 1).filter(h => h !== u || self).sort((a, b) => dist(a, p) - dist(b, p))[0];

// ---------------------------------------------------------------- 1. Marks that abilities share
export function mark(g, u, t, name, o = {}) {
  if (!t.alive || t.solid || t.out > g.time) return 0; const all = t.tags ||= {}, old = all[name], m = old && old.until > g.time ? old : (all[name] = { n: 0 });
  m.n = Math.min(o.max ?? 3, m.n + (o.n ?? 1)); m.until = g.time + (o.s ?? 5); m.by = u; m.o = o; g.fx('mark', { unit: t, n: m.n, name }); return m.n;
}
export const marks = (g, t, name) => { const m = t.tags && t.tags[name]; return m && m.until > g.time ? m.n : 0; };
export const consume = (g, t, name) => { const n = marks(g, t, name); if (n) t.tags[name] = null; return n; };
// A dash to the enemy champion closest to the pointer. free: against a marked one it costs nothing and is ready again at once
export function lunge(o) {
  const free = typeof o.free === 'string' ? { tag: o.free } : o.free;
  return make(o, { aim: 'point', range: o.range, needs: true, jump: true, cast(g, u, p, k) {
    const t = g.champion(u, p, o.range + 2.5); if (!t || dist(u, t) > o.range + 1.5) return false;
    if (free && marks(g, t, free.tag)) { if (free.use) consume(g, t, free.tag); u.cds[index(this)] = g.time + (free.cd ?? .4); u.mana += at(this.cost, k); }
    g.dash(u, t, { range: Math.max(.5, dist(u, t) - 1.3), speed: o.speed || 30, leap: true, land: () => { if (!t.alive || dist(u, t) > 3.2) return; g.fx('slash', { x: t.x, z: t.z, a: u.face, r: 1.6, color: o.color }); strike(g, u, t, k, o.e); } }); bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < o.range + .5 && (dist(u, t) > 2.2 || (free && marks(g, t, free.tag))) ? t : null });
}

// ---------------------------------------------------------------- 6. Terrain in the way
// Rock, a raised wall, or the edge of the map at this spot? walls: only these capsules
export function rock(g, x, z, r = .3, walls) { const M = g.map; if (!walls && (Math.abs(z) > M.D - r || Math.abs(x) > M.W - 1)) return true; for (const w of walls || M.walls) if (capsule(w, x, z).gap < r) return true; return false; }
// How far a body of radius r gets from a spot at angle a before terrain stops it: [meters, stopped]
export function reach(g, from, a, max, r = .4, walls) { const dx = Math.cos(a), dz = Math.sin(a); for (let d = .25; d <= max + .001; d += .25) if (rock(g, from.x + dx * d, from.z + dz * d, r, walls)) return [d - .25, true]; return [max, false]; }
const normal = (g, x, z, r) => { const M = g.map; if (Math.abs(z) > M.D - r) return { x: 0, z: z > 0 ? -1 : 1 }; if (Math.abs(x) > M.W - 1) return { x: x > 0 ? -1 : 1, z: 0 }; for (const w of M.walls) { const d = capsule(w, x, z); if (d.gap < r) return { x: d.nx, z: d.nz }; } return null; };
// A shove that ends at terrain hurts more
function crash(g, u, t, k, w) {
  const p = t.pulled, d = dist(t, p); if (d < .2) return; const a = angle(t, p), [far, hit] = reach(g, t, a, d + .5, t.r * .8); if (!hit) return;
  t.pulled = { ...ahead(t, a, far), until: p.until }; g.later(.16, () => { if (!t.alive) return; g.fx('slam', { x: t.x, z: t.z, r: 1.2, color: w.color }); g.fx('crash', { unit: t, x: t.x, z: t.z }); strike(g, u, t, k, w); });
}
// A rush that takes the first enemy along (a boss is struck, not taken; champions: true leaves troops alone). pin: if the rush ends at terrain; end: if it ends in the open
export function charge(o) {
  const speed = o.speed || 20;
  return plus(make(o, { aim: 'line', range: o.range, width: o.width || 1.1, jump: true, cast(g, u, p, k) {
    const a = angle(u, p), [far, wall] = reach(g, u, a, o.range, u.r * .8); let load = null; bless(g, u, u, k, o.self);
    g.dash(u, ahead(u, a, 9), { range: Math.max(.5, far), speed, stop: true,
      through: t => { if (load || (o.champions && t.kind !== 'hero')) return; strike(g, u, t, k, o.e); if (t.alive && !t.boss && !t.egg) { load = hold(g, u, t, far / speed + .3, { front: u.r + t.r + .1 }); g.fx('grab', { unit: t, by: u }); } },
      land: () => { if (!load || load.off) return; const t = load.t; release(g, load); if (!t.alive) return; if (wall) { g.fx('slam', { x: t.x, z: t.z, r: 1.4, color: o.color }); g.fx('crash', { unit: t, x: t.x, z: t.z }); strike(g, u, t, k, o.pin); } else strike(g, u, t, k, o.end); } });
  }, ai: (g, u, t) => { const d = dist(u, t); return worthy(g, u, t, o) && t.kind === 'hero' && d > 1.5 && d < o.range * .9 ? lead(u, t, speed) : null; } }), o.pin);
}

// ---------------------------------------------------------------- 3. Out of reach
export function stasis(g, u, s) { if (!u.alive || u.solid) return; const q = g.time + s; u.out = Math.max(u.out || 0, q); u.frozen = Math.max(u.frozen || 0, q); u.dashing = null; u.pulled = null; g.stopRecall(u); g.fx('stasis', { unit: u, s }); }
export function vanish(g, u, s, unseen) { if (!u.alive || u.solid) return; u.out = Math.max(u.out || 0, g.time + s); if (unseen) u.hidden = Math.max(u.hidden || 0, g.time + s); g.fx('blink', { x: u.x, z: u.z, color: 0xe8e0ff }); }
// Somebody has somebody: carried along (front: meters ahead of the holder, negative behind), out of reach (out), or both. Ends with time, death, a stun of the holder, or need() failing
export function hold(g, by, t, s, o = {}) {
  const c = { by, t, until: g.time + s, at: 0, ...o }; if (c.front !== undefined) { if (t.carried) release(g, t.carried); t.carried = c; t.dashing = null; t.pulled = null; g.stopRecall(t); }
  if (c.out) t.out = Math.max(t.out || 0, g.time + .12); K(g).holds.push(c); return c;
}
export function release(g, c) { if (c.off) return; c.off = true; const t = c.t; if (t.carried === c) { t.carried = null; if (t.alive) g.place(t, t); } if (c.end) c.end(c); }
// For a friend in danger (or the caster): give is any blessing. when: below this share of health and hurt a moment ago
export function ward(o) {
  return make(o, { aim: 'point', range: o.range, cast(g, u, p, k) { const f = friend(g, u, p, o.range, !o.other); if (!f) return false; g.fx('tether', { from: u, to: f, color: o.color }); bless(g, u, f, k, o.give); if (o.also && f !== u) bless(g, u, u, k, o.also); },
    ai: (g, u, t) => !o.other && t.kind === 'hero' && dist(u, t) < 8 && u.hp < u.maxHp * (o.when ?? .3) && hurt(g, u) ? u : null,
    aid: (g, u, f) => (f !== u || !o.other) && f.hp < f.maxHp * (o.when ?? .3) && hurt(g, f) && dist(u, f) < o.range ? f : null });
}
// An ally is out of reach for as long as the caster holds it: stands still (unless still: false) and stays within reach
export function guard(o) {
  return make(o, { aim: 'point', range: o.range, cast(g, u, p, k) {
    const f = friend(g, u, p, o.range); if (!f) return false; const s = val(o.s, k), far = o.reach ?? o.range + 2; if (o.still !== false) g.root(u, s); bless(g, u, f, k, o.give); bless(g, u, u, k, o.self);
    hold(g, u, f, s, { out: true, tether: o.color || 0xffffff, need: () => dist(u, f) < far && (u.muted || 0) <= g.time, end: () => { if (o.still !== false) u.rooted = Math.min(u.rooted, g.time); } });
  }, ai: () => null, aid: (g, u, f) => f !== u && f.hp < f.maxHp * (o.when ?? .35) && hurt(g, f) && dist(u, f) < o.range && u.hp > u.maxHp * .3 ? f : null });
}
// Up and away: out of reach while flying to a spot. land { r, … } strikes there
export function soar(o) {
  const s = o.s ?? .8;
  return make(o, { aim: 'point', range: o.range, radius: o.land?.r, jump: true, cast(g, u, p, k) {
    const d = Math.max(.5, Math.min(o.range, dist(u, p))); vanish(g, u, s + .05, o.unseen); bless(g, u, u, k, o.self); if (o.land) g.zone(u, p, { r: o.land.r, delay: s, look: o.look, fire: () => {} });
    g.dash(u, p, { range: d, speed: d / s, leap: true, land: () => { if (o.land) { g.fx('slam', { x: u.x, z: u.z, r: o.land.r, color: o.color }); around(g, u, u, o.land.r, k, o.land); } } });
  }, ai: (g, u, t) => { const d = dist(u, t); return o.land && worthy(g, u, t, o) && d > 2.5 && d < o.range + 1 ? lead(u, t, 9) : null; } });
}

// ---------------------------------------------------------------- 4. Cheating death
const quiet = t => { t.fire = null; t.dashing = null; t.pulled = null; t.slowed = []; };
const reborn = (g, t, back) => { quiet(t); t.hp = Math.max(1, t.maxHp * back); g.fx('revive', { unit: t }); };
function survive(g, t, src) {
  const now = g.time; if (t.egg || src.kind === 'fountain') return false; if (t.doom) { if (now >= t.doom.until) return false; t.hp = 1; return true; }
  const r = t.rescue; if (r && r.until > now) { t.rescue = null; reborn(g, t, r.back); if (r.then) r.then(g, r.by, t); return true; }
  const c = t.cheat; if (!c || (t.cheatAt || 0) > now) return false; t.cheatAt = now + c.cd; quiet(t); if (t.carried) release(g, t.carried);
  if (c.egg) { t.shields = []; t.egg = { until: now + c.egg.s, back: c.egg.back ?? .5, hp: Math.max(1, Math.round(t.maxHp * (c.egg.hp ?? .4))) }; t.hp = t.egg.hp; t.order = null; g.fx('egg', { unit: t, s: c.egg.s }); }
  else { t.doom = { until: now + c.stand.s, back: c.stand.back ?? .3, by: src }; t.hp = 1; g.fx('doom', { unit: t, s: c.stand.s }); }
  g.fx('passive', { unit: t }); return true;
}

// ---------------------------------------------------------------- 5. Growing for good
export const stacks = (u, name = 'stacks') => (u.stacks && u.stacks[name]) || 0;
export const perStack = (name, n) => (g, u) => stacks(u, name) * n;
export const atLeast = (name, n) => (g, u) => stacks(u, name) >= n;
export function gain(g, u, name, n, o = {}) {
  const all = u.stacks ||= {}, was = all[name] || 0, now = all[name] = Math.min(o.max ?? 1e9, was + n); if (o.show !== false) u.count = Math.floor(now); if (now !== was && o.stat) g.stats(u);
  for (const q of o.at || []) if (was < q.n && now >= q.n) { g.fx('passive', { unit: u }); if (q.then) q.then(g, u); } return now;
}
// The ability is built twice: as it is, and with the upgrade on top. Which one is cast depends on when(g, u)
export function evolve(build, o, up, when) { const lo = build(o), hi = build({ ...o, ...up }), pick = (g, u) => when(g, u) ? hi : lo; return { ...lo, cast(g, u, p, k) { return pick(g, u).cast.call(this, g, u, p, k); }, ai(g, u, t, open) { return pick(g, u).ai.call(this, g, u, t, open); } }; }

// ---------------------------------------------------------------- Passives
export const P3 = {
  // attacks (on: 'hit') or abilities (on: 'spell') put marks
  tag: (q, on = 'hit') => ({ [on](g, u, t) { mark(g, u, t, q.name, q); } }),
  // attacks on an enemy with at least q.at (1) marks take them off and strike with q.e, once (or each: once per mark)
  burst: q => ({ hit(g, u, t) { const n = marks(g, t, q.tag); if (n < (q.at ?? 1)) return; consume(g, t, q.tag); strike(g, u, t, q.k || 1, q.e, q.each ? n : 1); } }),
  // stacks that stay: from last hits (slay), takedowns, ability hits and attacks on champions. stat: what one stack is worth
  growth(o) {
    const name = o.name || 'stacks', on = o.on || { slay: 1 }, add = (g, u, n) => gain(g, u, name, n, o), h = { start(g, u) { (u.stacks ||= {})[name] ||= 0; if (o.show !== false) u.count = 0; } };
    if (on.slay) h.slay = (g, u) => add(g, u, on.slay); if (on.takedown) h.takedown = (g, u) => add(g, u, on.takedown); if (on.hit) h.hit = (g, u, t) => { if (t.kind === 'hero') add(g, u, on.hit); };
    if (on.spell) h.spell = (g, u, t) => { if (t.kind === 'hero' && (u.grewAt || 0) <= g.time) { u.grewAt = g.time + (o.gap ?? .4); add(g, u, on.spell); } };
    if (o.stat) h.stats = (g, u) => { const n = stacks(u, name), s = {}; for (const key in o.stat) s[key] = o.stat[key] * n; return [s]; }; return h;
  },
  // once per cd, lethal damage does not kill: egg { s, hp, back } or stand { s, back }
  cheat: o => ({ start(g, u) { u.cheat = o; u.cheatAt = 0; } })
};
// Several passives in one. Hooks of the same name all run (P.join of kits.js keeps only the last)
export const join = (...list) => { const o = {}; for (const q of list) for (const key in q) { const a = o[key], b = q[key]; o[key] = !a || typeof b !== 'function' ? b : key === 'more' || key === 'less' ? (...x) => a(...x) * b(...x) : key === 'stats' ? (...x) => [...a(...x), ...b(...x)] : (...x) => { a(...x); b(...x); }; } return o; };

// ---------------------------------------------------------------- 7. A stance that answers
// basic: 'next' (one attack ends it) | 'all' | false; spell: 'first' | 'all' | false. e: what every attacker gets back (once each); refund: share of the cooldown returned
export function counter(o) {
  return make(o, { aim: 'self', range: 0, cast(g, u, p, k) { u.parry = { until: g.time + val(o.s, k), basic: o.basic ?? 'next', spell: o.spell ?? false, e: o.e, k, i: index(this), refund: o.refund, reach: o.reach, towers: o.towers, then: o.then, met: new Set(), hits: 0 }; if (o.still) g.root(u, val(o.s, k)); bless(g, u, u, k, o.self); g.fx('ring', { x: u.x, z: u.z, r: 1.7, color: o.color }); },
    ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < Math.max(2.8, (t.range || 2) + 1.2) && (o.spell || t.range < 3 || hurt(g, u, 1)) ? u : null });
}
function parried(g, t, src, c, mode) {
  g.fx('parry', { unit: t }); c.hits++; if (mode !== 'all') c.until = 0;
  if (!c.met.has(src)) { c.met.add(src); if (c.e && src.alive && !src.solid && (!c.reach || dist(t, src) < c.reach)) strike(g, t, src, c.k, c.e); if (c.then) c.then(g, t, src); }
  if (c.refund && !c.paid) { c.paid = true; const left = t.cds[c.i] - g.time; if (left > 0) t.cds[c.i] = g.time + left * (1 - c.refund); }
}

// ---------------------------------------------------------------- 8. Links
// to: 'ally' ties the caster to a friend: give (a blessing) every half second, both (a buff for both while it holds), share (part of the friend's damage goes to the caster).
// Otherwise it ties to an enemy champion, exactly as leash of kits.js: e over the whole time, end if it holds. reach: it tears beyond that. each: a blessing for the caster every half second
export function link(o) {
  const ally = o.to === 'ally';
  return plus(make(o, { aim: 'point', range: o.range, needs: !ally, cast(g, u, p, k) {
    const t = ally ? friend(g, u, p, o.range) : g.champion(u, p, o.range + 2.5); if (!t || dist(u, t) > o.range + 1.5) return false; const n = Math.round(o.s * 2), far = o.reach ?? o.range + 2; let on = true;
    const rec = { by: u, share: val(o.share, k) || 0, until: g.time + o.s + .1 }, stop = () => { on = false; if (t.shared === rec) t.shared = null; }; if (ally && rec.share) t.shared = rec;
    for (let i = 0; i <= n; i++) g.later(i * .5, () => { if (!on) return; if (!u.alive || !t.alive || dist(u, t) > far || (ally && t.shared !== rec && rec.share)) return stop(); g.fx('tether', { from: u, to: t, color: o.color });
      if (i < n) { if (ally && o.both) for (const f of [u, t]) bless(g, u, f, k, { buff: { ...o.both, s: .75, of: 'link' } }); bless(g, u, u, k, o.each); }
      if (i < n) { if (ally) bless(g, u, t, k, o.give); else strike(g, u, t, k, o.e, 1 / n); } else { if (ally) bless(g, u, t, k, o.end); else strike(g, u, t, k, o.end); stop(); } });
    bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => !ally && t.kind === 'hero' && dist(u, t) < o.range ? t : null,
    aid: ally ? (g, u, f) => f !== u && dist(u, f) < o.range && g.time - f.lastFight < 2 && !(f.shared && f.shared.until > g.time) && (!o.give?.heal || f.hp < f.maxHp * .75) ? f : null : undefined }), o.each);
}

// ---------------------------------------------------------------- 9. Shots with a path
// One shot from a spot at an angle; gives back the shot, so that it can be steered: s.steer(s, dt) runs every tick, s.end(s) when it is gone
export function launch(g, u, from, a, o) { g.shoot(u, ahead(u, a, 5), o); const s = g.shots[g.shots.length - 1]; if (from !== u) { s.x = from.x; s.z = from.z; } return s; }
// A line shot as bolt of kits.js (speed, width, pierce, look, e, burst { r, e }), plus:
// curve: bends by that many radians on its way, through the pointer;   bounce: n times off terrain and the map edge;
// gain: { dmg, speed, r }: what damage (as a factor), speed and width have become at full range;   split: { n, spread, range, e, on: 'end' | 'hit' };
// back: comes home as a boomerang, with this e on the way;   stop: { r, wait, …e }: goes to the pointer, lies there, bursts after wait seconds or on a second cast
export function shot(o) {
  const speed = o.speed || 22, w = o.width || .65, G = o.gain, sp = o.split, st = o.stop, wait = st ? st.wait ?? 2 : 0;
  const fork = (g, u, k, s, skip) => { const a = Math.atan2(s.dz, s.dx), n = sp.n || 3, r = sp.width || w * .85; for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * (sp.spread || .35); launch(g, u, skip ? ahead(skip, b, skip.r + r + .3) : s, b, { speed: sp.speed || speed, range: sp.range || 5, r, look: sp.look || o.look, pierce: sp.pierce, hit: t => strike(g, u, t, k, sp.e || o.e, sp.scale ?? 1) }); } };
  const fire = (g, u, k, a, range, more) => {
    const s = launch(g, u, u, a, { speed, range, r: w, look: o.look, pierce: o.pierce || !!o.back, returns: !!o.back, ...more, hit: t => {
      const far = s.back ? 1 : Math.max(0, Math.min(1, 1 - s.left / range)); strike(g, u, t, k, s.back ? o.back : o.e, G && G.dmg ? 1 + (G.dmg - 1) * far : 1); if (!s.pierce) s.struck = true;
      if (o.burst) { g.fx('slam', { x: t.x, z: t.z, r: o.burst.r, color: o.color }); for (const e of g.enemies({ team: u.team, x: t.x, z: t.z }, o.burst.r)) if (e !== t) strike(g, u, e, k, o.burst.e || o.e, o.burst.scale || 1); }
      if (sp && sp.on === 'hit' && !s.forked) { s.forked = true; fork(g, u, k, s, t); }
    } });
    if (o.curve || o.bounce || G) s.steer = (s, dt) => {
      if (s.back) return; const n = Math.min(s.left, s.speed * dt), far = 1 - s.left / range;
      if (o.curve) { const b = o.curve * n / range, c = Math.cos(b), d = Math.sin(b), x = s.dx; s.dx = x * c - s.dz * d; s.dz = x * d + s.dz * c; }
      if (G) { if (G.speed) s.speed = speed + (G.speed - speed) * far; if (G.r) s.r = w + (G.r - w) * far; }
      if (o.bounce && (s.bounced || 0) < o.bounce) { const q = normal(g, s.x + s.dx * n, s.z + s.dz * n, s.r * .5), dot = q ? s.dx * q.x + s.dz * q.z : 0; if (dot < 0) { s.dx -= 2 * dot * q.x; s.dz -= 2 * dot * q.z; s.bounced = (s.bounced || 0) + 1; if (s.met) s.met = new Set(); g.fx('impact', { x: s.x, z: s.z, look: s.look, team: s.team, src: u, unit: null }); } }
    };
    if (sp && sp.on !== 'hit') s.end = s => { if (!s.struck) fork(g, u, k, s); };
    return s;
  };
  const aim = (u, p, range) => angle(u, p) - (o.curve || 0) * Math.min(range, dist(u, p)) / range / 2;
  const ai = (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.range * .92 && (o.pierce || o.back || st || !g.blocked(u, t, w + .15)) ? lead(u, t, speed) : null;
  const base = plus(make(o, { aim: st ? 'point' : 'line', range: o.range, width: w, radius: st ? st.r : undefined, cast(g, u, p, k) {
    if (!st) { fire(g, u, k, aim(u, p, o.range), o.range); bless(g, u, u, k, o.self); return; }
    const d = Math.max(1, Math.min(o.range, dist(u, p))), orb = u.orb = { k, i: index(this) }; orb.shot = fire(g, u, k, aim(u, p, d), Math.max(.3, d - .7), { pierce: true });
    orb.shot.end = s => { if (orb.done) return; orb.x = s.x; orb.z = s.z; orb.shot = null; orb.zone = g.zone(u, s, { r: st.r, delay: wait, look: st.look || o.look, fire: () => {} }); g.later(wait, () => pop(g, u, orb, true)); }; bless(g, u, u, k, o.self);
  }, ai }), o.back, sp && sp.e, st);
  const pop = (g, u, orb, late) => {
    if (!orb || orb.done) return false; orb.done = true; const q = orb.shot || orb; if (orb.shot) orb.shot.done = true; if (!late && orb.zone) { orb.zone.done = true; g.fx('fade', { zone: orb.zone }); }
    if (late) { const open = u.again && u.again[orb.i]; if (open) { u.again[orb.i] = null; u.cds[orb.i] = Math.max(u.cds[orb.i], open.cd); } }
    g.fx('slam', { x: q.x, z: q.z, r: st.r, color: o.color }); around(g, u, q, st.r, orb.k, st); return true;
  };
  return st ? twice(base, { nums: [], cast(g, u) { return pop(g, u, u.orb, false) && undefined; }, ai: (g, u, t) => { const q = u.orb && !u.orb.done && (u.orb.shot || u.orb); return q && dist(q, t) < st.r * .85 ? u : null; } }, o.range / speed + wait + .2) : base;
}

// ---------------------------------------------------------------- 10. Carry and throw
// Through the air to a spot; land { r, … } strikes around it (a thrown enemy is hit as well)
export function toss(g, u, t, p, k, o) { g.toss(t); g.fx('throw', { unit: t, x: p.x, z: p.z }); g.dash(t, p, { range: Math.max(.6, dist(t, p)), speed: o.speed || 16, leap: true, land: () => { g.fx('slam', { x: t.x, z: t.z, r: o.land?.r || 1.4, color: o.color }); if (o.land) around(g, u, t, o.land.r, k, o.land); } }); }
// First cast grabs the enemy champion closest to the pointer (ally: a friend) and carries it for s seconds; the second throws it up to far meters
export function carry(o) {
  const s = o.s ?? 2, far = o.far ?? 6;
  const grab = make(o, { aim: 'point', range: Math.max(o.range, far), needs: true, jump: !o.ally, cast(g, u, p, k) {
    const t = o.ally ? friend(g, u, p, o.range) : g.champion(u, p, o.range + 2.5); if (!t || dist(u, t) > o.range + 1 || t.boss || t.egg) return false;
    if (o.ally) bless(g, u, t, k, o.give); else { strike(g, u, t, k, o.e); if (!t.alive) return; } u.load = hold(g, u, t, s, { front: u.r + t.r + .1, out: !!(o.ally && o.safe) }); g.fx('grab', { unit: t, by: u }); bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => !o.ally && t.kind === 'hero' && dist(u, t) < o.range + .5 ? t : null, aid: o.ally ? (g, u, f) => f !== u && !(u.load && !u.load.off) && f.hp < f.maxHp * (o.when ?? .35) && hurt(g, f) && dist(u, f) < o.range ? f : null : undefined });
  const fling = { nums: [], cast(g, u, p, k) { const c = u.load; if (!c || c.off) return false; const t = c.t, a = angle(u, p); release(g, c); toss(g, u, t, ahead(u, a, Math.max(1.5, Math.min(far, dist(u, p)))), k, o); },
    ai: (g, u) => u.load && !u.load.off ? ahead(u, angle(u, g.base(u.team)), far) : null };
  return twice(grab, fling, s);
}
// A friend rides along inside, out of reach, for s seconds. give: when taken in; out: when let out. The second cast lets it out early (far: throws it to the pointer)
export function swallow(o) {
  const s = o.s ?? 3;
  const gulp = make(o, { aim: 'point', range: Math.max(o.range, o.far || 0), cast(g, u, p, k) {
    const f = friend(g, u, p, o.range); if (!f || dist(u, f) > o.range + 1 || f.egg) return false; bless(g, u, f, k, o.give); bless(g, u, u, k, o.self); g.fx('grab', { unit: f, by: u });
    u.load = hold(g, u, f, s, { front: -(u.r + f.r + .1), out: true, unseen: true, end: c => { if (!f.alive) return; if (!c.thrown) g.place(f, ahead(u, u.face, u.r + f.r + .4)); bless(g, u, f, k, o.out); } });
  }, ai: () => null, aid: (g, u, f) => f !== u && !(u.load && !u.load.off) && f.hp < f.maxHp * (o.when ?? .35) && hurt(g, f) && dist(u, f) < o.range && u.hp > u.maxHp * .35 ? f : null });
  const spit = { nums: [], cast(g, u, p, k) { const c = u.load; if (!c || c.off) return false; c.thrown = !!o.far; release(g, c); if (o.far) toss(g, u, c.t, ahead(u, angle(u, p), Math.max(1.5, Math.min(o.far, dist(u, p)))), k, o); }, ai: () => null };
  return plus(twice(gulp, spit, s), o.out);
}

// ---------------------------------------------------------------- 11. Clones
// A copy that fights for deal (.3) of the damage and takes take (1.5) times as much. Towers and troops treat it as a troop; computer players are fooled with chance fool
export function clone(g, u, p, o = {}) {
  const c = g.pet(u, o.type || 'clone', p, { maxHp: u.maxHp, ad: u.ad * (o.deal ?? .3), range: u.range, as: u.as, ms: u.ms, armor: u.armor, mr: u.mr, r: u.r, lasts: o.lasts ?? 6, still: o.still, gold: 0, xp: 0 });
  Object.assign(c, { clone: true, champion: u.champion, name: u.name, look: u.look, frail: o.take ?? 1.5, face: u.face, hp: Math.max(1, u.hp), fools: new Set(), march: o.march || null, marchEnd: g.time + 3 });
  for (const h of g.heroes) if (h.team !== u.team && !h.human && g.random() < (o.fool ?? .65)) c.fools.add(h); K(g).clones.push(c); g.fx('clone', { unit: c, of: u }); return c;
}
// Leaves a clone. Without range it appears beside the caster and follows it; with range it appears at the pointer, or (run) starts beside the caster, runs there and stays.
// self: { hide: 1.5 } or { camo: … } makes the real one disappear meanwhile; swap: a second cast changes places with the clone
export function decoy(o) {
  const lasts = o.lasts ?? 6;
  const first = make(o, { aim: o.range ? 'point' : 'self', range: o.range || 0, lasts, cast(g, u, p, k) {
    const c = u.double = clone(g, u, o.range && !o.run ? p : ahead(u, u.face + 2, .9), { ...o, lasts, march: o.run ? { x: p.x, z: p.z } : null }); g.fx('smoke', { x: c.x, z: c.z }); bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 8 && !(u.double && u.double.alive) ? (o.range ? (o.run ? ahead(u, angle(t, u), o.range) : t) : u) : null });
  if (!o.swap) return first;
  return twice(first, { nums: [], cast(g, u) { const c = u.double; if (!c || !c.alive) return false; const q = { x: u.x, z: u.z }; g.fx('blink', { x: u.x, z: u.z, color: o.color }); g.place(u, c); g.place(c, q); g.fx('blink', { x: u.x, z: u.z, color: o.color }); },
    ai: (g, u, t) => { const c = u.double; return c && c.alive && u.hp < u.maxHp * .5 && dist(c, t) > dist(u, t) + 2 ? u : null; } }, lasts);
}

// ---------------------------------------------------------------- 12. Unseen, and seen again
function cloak(g, f, s, r) { f.camo = { until: g.time + s, r }; f.hidden = f.camo.until; f.dim = 0; g.fx('smoke', { x: f.x, z: f.z }); }
export function reveal(g, team, t, s) { t.lit = Math.max(t.lit || 0, g.time + s); if (team < 2) (t.seen ||= [-9, -9])[team] = g.time + s; }
// Light over an area: enemies in it cannot hide (stealth, camouflage, brush), and secret zones show
export function light(g, team, p, r, s) { K(g).lights.push({ team, x: p.x, z: p.z, r, until: g.time + s }); if (g.lights) g.lights.push({ team, x: p.x, z: p.z, r, until: g.time + s, truesight: true });   // the same light for the vision game (sight.js): lanterns, hidden traps and the fog see it too
  g.fx('light', { x: p.x, z: p.z, r, s, team }); }
export function flare(o) {
  const delay = o.delay ?? .4, lurk = (g, u) => g.heroes.find(h => h.alive && h.team !== u.team && h.hidden > g.time && dist(u, h) < o.range + o.radius * .6);
  return make(o, { aim: 'point', range: o.range, radius: o.radius, lasts: o.lasts, cast(g, u, p, k) { const z = g.zone(u, p, { r: o.radius, delay, every: .5, lasts: o.lasts, look: o.look, from: { x: u.x, z: u.z }, fire: t => strike(g, u, t, k, o.e) }); g.later(delay, () => { if (!z.done) light(g, u.team, p, o.radius, o.lasts); }); },   // it is thrown in an arc: a screen that minds arcs stops it
    ai: (g, u) => { const h = lurk(g, u); return h ? { x: h.x, z: h.z } : null; }, aid: (g, u, f) => { const h = f === u && lurk(g, u); return h ? { x: h.x, z: h.z } : null; } });
}
// Whatever zones the ability leaves are hidden from the other side (the computer does not walk around them) until light falls on them
export const secret = skill => ({ ...skill, cast(g, u, p, k) { const old = new Set(g.zones), r = skill.cast.call(this, g, u, p, k); for (const z of g.zones) if (!old.has(z)) z.secret = true; return r; } });

// ---------------------------------------------------------------- 13. Terrain that blocks
// A wall (a capsule: x1, z1, x2, z2, radius) rises for s seconds: nobody walks or dashes through, and whoever stands there is moved aside. o.e strikes enemies caught in it
export function raise(g, u, w, s, o = {}) {
  const [ax, az, bx, bz, r] = g.map.raise(w), L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / (r * 1.7))), p = { w, until: g.time + s }; K(g).pillars.push(p); g.fx('wall', { x1: ax, z1: az, x2: bx, z2: bz, r, s });
  for (let i = 0; i <= n; i++) g.zone(u, { x: ax + (bx - ax) * i / n, z: az + (bz - az) * i / n }, { r, delay: .02, every: .25, lasts: s - .2, look: o.look || 'barrier', fire: () => {} });
  for (const t of g.units) if (t.alive && !t.solid && capsule(w, t.x, t.z).gap < t.r) { const d = capsule(w, t.x, t.z); if (Math.abs(d.nx) + Math.abs(d.nz) < .5) { t.x -= (bz - az) / (L || 1) * .05; t.z += (bx - ax) / (L || 1) * .05 + (L ? 0 : .05); } t.dashing = null; g.place(t, t); if (o.e && t.team !== u.team && t.kind !== 'tower') strike(g, u, t, o.k || 1, o.e); }
  return p;
}
export function pillars(o) {
  const len = o.length ?? 6, r = o.thick ?? .7;
  return make(o, { aim: 'point', range: o.range, radius: r, lasts: o.lasts, cast(g, u, p, k) { const a = angle(u, p) + Math.PI / 2, h = len / 2; raise(g, u, [p.x - Math.cos(a) * h, p.z - Math.sin(a) * h, p.x + Math.cos(a) * h, p.z + Math.sin(a) * h, r], o.lasts, { look: o.look, e: o.e, k }); bless(g, u, u, k, o.self); },
    ai: (g, u, t) => worthy(g, u, t, o) && t.kind === 'hero' && dist(u, t) < o.range - 1 ? ahead(t, angle(u, t), 1.6 + r) : null });   // behind the enemy, across its way out
}

// ---------------------------------------------------------------- 2. Shots stop here
const threat = (g, f, lobs) => {
  for (const s of g.shots) { if (s.team === f.team || s.team > 1 || s.look === 'tower') continue; if (s.homing) { if (s.homing === f && s.src.kind === 'hero') return s.src; continue; } const ax = f.x - s.x, az = f.z - s.z, along = ax * s.dx + az * s.dz; if (along > 0 && along < 9 && Math.abs(ax * s.dz - az * s.dx) < s.r + .8) return s; }
  if (lobs) for (const z of g.zones) if (z.team !== f.team && z.from && !z.on && dist(z, f) < z.r + .4) return z.from; return null;
};
// shape 'line': width meters across, gap meters ahead; 'arc': radius and half (radians to each side) around the caster; 'circle': radius, around the caster or (range) at the pointer.
// Enemy shots that enter are gone: line shots, homing shots, basic attacks of ranged units; lobs: also what is thrown in an arc. Tower shots pass. follow: moves with the caster
export function screen(o) {
  const shape = o.shape || 'line', R = o.radius ?? 2.4, lasts = o.lasts ?? 3, thick = o.thick ?? .8, round = shape === 'circle';
  return make(o, { aim: round ? (o.range ? 'point' : 'self') : 'line', range: o.range || (round ? 0 : (shape === 'arc' ? R : o.gap ?? 1.8) + 1), radius: round ? R : undefined, lasts, cast(g, u, p, k) {
    const a = round ? 0 : angle(u, p), c = round && o.range ? p : u, spots = [];
    if (round) spots.push([0, 0, R]);
    else if (shape === 'arc') { const half = o.half ?? .8, n = Math.max(2, Math.ceil(2 * half * R / (thick * 1.2))); for (let i = 0; i <= n; i++) { const b = a - half + 2 * half * i / n; spots.push([Math.cos(b) * R, Math.sin(b) * R, thick]); } }
    else { const W = o.width ?? 5, d = o.gap ?? 1.8, n = Math.max(1, Math.ceil(W / (thick * 1.2))); for (let i = 0; i <= n; i++) { const q = (i / n - .5) * W; spots.push([Math.cos(a) * d - Math.sin(a) * q, Math.sin(a) * d + Math.cos(a) * q, thick]); } }
    const zones = spots.map(([x, z, r]) => ({ x, z, zone: g.zone(u, { x: c.x + x, z: c.z + z }, { r, delay: .03, every: .5, lasts, look: o.look || (round ? 'dome' : 'barrier'), wall: true, lobs: o.lobs, fire: t => strike(g, u, t, k, o.e) }) }));
    if (o.follow) K(g).screens.push({ src: u, zones, until: g.time + lasts + .2 }); bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => t.kind === 'hero' && t.range > 3 && dist(u, t) < 9 && threat(g, u, o.lobs) ? (round && !o.range ? u : t) : null,
    aid: (g, u, f) => { const q = (f === u || dist(u, f) < 2.5) && threat(g, f, o.lobs); return q ? (round ? (o.range ? f : u) : { x: q.x, z: q.z }) : null; } });
}

// ---------------------------------------------------------------- 15. Zones with a sweet spot
// Lands after delay (the warning is the usual zone). core { r, … }: whoever stands in the middle is struck by that as well; hole: nobody closer than this is touched
export function bullseye(o) {
  const delay = o.delay ?? .75, core = o.core, hole = o.hole || 0;
  return plus(make(o, { aim: 'point', range: o.range, radius: o.radius, cast(g, u, p, k) {
    g.zone(u, p, { r: o.radius, delay, look: o.look, from: o.arc ? { x: u.x, z: u.z } : undefined, fire: t => { const d = dist(p, t); if (d < hole - t.r * .6) return; strike(g, u, t, k, o.e); if (core && d < core.r + t.r * .6) strike(g, u, t, k, core); } });
    if (core || hole) g.zone(u, p, { r: core ? core.r : hole, delay, look: o.look, fire: () => {} }); bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => { if (!worthy(g, u, t, o) || dist(u, t) > o.range + o.radius * .3) return null; const q = lead(u, t, 12 / Math.max(.3, delay)); return hole ? ahead(q, angle(q, u), (hole + o.radius) / 2) : q; } }), core);
}
// A patch that grows from one radius to another in stages (or closes in, from > to). end: a last strike over the final size
export function swell(o) {
  const n = o.stages || 4, every = o.every || .5, to = o.to ?? o.radius, from = o.from ?? to * .35, delay = o.delay ?? .3, part = o.lasts / n;
  return make(o, { aim: o.follow ? 'self' : 'point', range: o.follow ? 0 : o.range, radius: Math.max(from, to), lasts: o.lasts, cast(g, u, p, k) {
    const c = o.follow ? u : { x: p.x, z: p.z };
    for (let i = 0; i < n; i++) g.later(i * part, () => { if (o.follow && !u.alive) return; g.zone(u, c, { r: from + (to - from) * i / Math.max(1, n - 1), delay: i ? .02 : delay, every, lasts: part - .05, follow: o.follow, look: o.look, fire: t => strike(g, u, t, k, o.e), help: o.ally ? f => bless(g, u, f, k, o.ally) : undefined }); });
    if (o.end) g.later(o.lasts + delay, () => { if (o.follow && !u.alive) return; g.fx('slam', { x: c.x, z: c.z, r: to, color: o.color }); around(g, u, c, to, k, o.end); }); bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => worthy(g, u, t, o) && (o.follow ? dist(u, t) < Math.max(from, to) + .5 : dist(u, t) < o.range + Math.min(from, to) * .5) ? (o.follow ? u : lead(u, t, 14)) : null });
}

// ---------------------------------------------------------------- 14. The next attacks
function arm(g, u, f, k, q) {
  const s = q.s ?? 5, had = f.buffs.some(b => b.of === 'next'); f.next = { n: val(q.n, k) || 1, until: g.time + s, plus: q.dmg ? at(q.dmg.n || [0], k) + f.ad * (q.dmg.ad || 0) + u.ap * (q.dmg.ap || 0) : 0, q, k };
  if (had) f.buffs = f.buffs.filter(b => b.of !== 'next'); if (q.range) f.buffs.push({ of: 'next', until: g.time + s, range: val(q.range, k) }); if (had || q.range) g.stats(f); if (q.reset) f.cool = g.time;
}
function disarm(g, u) { u.next = null; if (u.buffs.some(b => b.of === 'next')) { u.buffs = u.buffs.filter(b => b.of !== 'next'); g.stats(u); } }
function spend(g, u, t, nx, amount, total) {
  const q = nx.q; if (--nx.n <= 0) disarm(g, u); if (!total || t.solid) return; if (t.alive && q.e) strike(g, u, t, nx.k, q.e);
  if (q.splash) for (const o of g.enemies({ team: u.team, x: t.x, z: t.z }, q.splash.r)) if (o !== t) g.extra(u, o, amount * (q.splash.part ?? .5), 'physical');
  if (q.exec && t.alive && !t.boss && t.hp < t.maxHp * val(q.exec, nx.k)) g.damage(u, t, t.maxHp * 9, 'true');
}
function fan(g, u, t, nx) {
  const c = nx.q.cone, a = angle(u, t);
  for (const e of g.enemies(u, u.range + 1)) if (e !== t && turn(angle(u, e) - a) < (c.half ?? .6)) { const hit = () => { if (!e.alive) return; g.fan = true; g.damage(u, e, u.ad * (c.part ?? 1), 'physical', true); g.fan = false; }; if (u.range > 3) g.seek(u, u, e, { speed: 21, look: 'auto', hit }); else hit(); }
}

// ---------------------------------------------------------------- What kits.js asks about the new keys
ext.before = (g, u, t, k, e, scale) => {
  if (t.out > g.time) return false;
  if (e.per) scale *= 1 + (e.per.use ? consume(g, t, e.per.tag) : marks(g, t, e.per.tag)) * val(e.per.dmg, k);
  if (e.plus && e.dmg) { const base = amount(u, e, k); if (base > 0) scale *= 1 + e.plus(g, u, t, k) / base; }
  return scale;
};
ext.after = (g, u, t, k, e) => {
  if (e.tag) { const q = typeof e.tag === 'string' ? { name: e.tag } : e.tag; mark(g, u, t, q.name, q); }
  if (e.pop && marks(g, t, e.pop.tag) >= (e.pop.at ?? 3)) { const q = e.pop; consume(g, t, q.tag); g.fx('slam', { x: t.x, z: t.z, r: q.r || 1.5, color: q.color }); strike(g, u, t, k, q.e); if (q.r) for (const o of g.enemies({ team: u.team, x: t.x, z: t.z }, q.r)) if (o !== t) strike(g, u, o, k, q.spread || q.e); }
  if (e.wall && t.alive && t.pulled) crash(g, u, t, k, e.wall);
  if (e.reveal) reveal(g, u.team, t, val(e.reveal, k));
  if (e.exec && t.alive && !t.boss && t.hp < t.maxHp * val(e.exec, k)) g.damage(u, t, t.maxHp * 9, 'true');
};
ext.bless = (g, u, f, k, b) => {
  if (b.stasis) stasis(g, f, val(b.stasis, k));
  if (b.vanish) { const q = b.vanish, o = typeof q === 'object' && !Array.isArray(q); vanish(g, f, val(o ? q.s : q, k), o && q.unseen); }
  if (b.camo) cloak(g, f, val(b.camo.s, k), b.camo.r ?? 4);
  if (b.ambush) f.ambush = { e: b.ambush.e, k, until: g.time + (b.ambush.s ?? 6) };
  if (b.rescue) { const q = b.rescue; f.rescue = { until: g.time + val(q.s, k), back: val(q.back ?? .3, k), by: u, then: q.then }; g.fx('ring', { x: f.x, z: f.z, r: 1.4, color: 0xffe9a8 }); }
  if (b.next) arm(g, u, f, k, b.next);
};

// ---------------------------------------------------------------- What the rules ask: called once from sim.js
function wipe(g, t) {   // death takes every state along; only what was grown stays
  if (t.carried) release(g, t.carried); if (t.tags) t.tags = null; if (t.kind !== 'hero') return;
  t.out = t.frozen = t.lit = t.dim = 0; t.egg = t.doom = t.rescue = t.parry = t.shared = t.camo = t.ambush = t.load = t.orb = null; if (t.next) { t.next = null; t.buffs = t.buffs.filter(b => b.of !== 'next'); }
}
export function equip(Game, { CHAMPIONS }) {
  const G = Game.prototype; if (G.k3on) return; G.k3on = true; const wrap = (name, f) => { G[name] = f(G[name]); };

  wrap('visible', old => function (u) { return !(u.out > this.time) && old.call(this, u); });
  wrap('enemies', old => function (u, r) { const list = old.call(this, u, r), now = this.time; for (const t of list) if (t.out > now) return list.filter(q => !(q.out > now)); return list; });
  wrap('free', old => function (t) { return t.out > this.time || old.call(this, t); });
  for (const name of ['stun', 'slow']) wrap(name, old => function (t, a, b) { if (!(t.out > this.time)) old.call(this, t, a, b); });
  // A shove never goes through a raised wall
  const clip = (g, t) => { const P = g.k3 && g.k3.pillars, p = t.pulled; if (!P || !P.length || !p) return; const d = dist(t, p); if (d < .1) return; const a = angle(t, p), [far, hit] = reach(g, t, a, d, t.r * .8, P.map(q => q.w)); if (hit) t.pulled = { ...ahead(t, a, far), until: p.until }; };
  for (const name of ['push', 'pull']) wrap(name, old => function (t, a, b) { if (t.out > this.time || t.carried || t.egg) return; old.call(this, t, a, b); clip(this, t); });
  wrap('mend', old => function (src, t, n) { if (!t.egg && !t.doom) old.call(this, src, t, n); });

  wrap('damage', old => function (src, t, amount, type, basic) {
    const now = this.time; if (!t.alive || this.over) return 0; if (t.out > now && !t.solid) return 0;
    const c = t.parry; if (c && c.until > now && !this.bonus && type !== 'true' && (src.kind !== 'tower' || c.towers)) { const mode = basic ? c.basic : src.kind === 'hero' && c.spell; if (mode) { parried(this, t, src, c, mode); return 0; } }
    if (t.frail) amount *= t.frail;
    const sh = t.shared; if (sh && !this.bonus && sh.until > now && sh.by !== src && sh.by.alive && !(sh.by.out > now)) { const part = amount * sh.share; amount -= part; this.bonus = true; old.call(this, src, sh.by, part, type); this.bonus = false; }
    let nx = basic && type === 'physical' && !this.bonus && !this.fan && src.kind === 'hero' ? src.next : null; if (nx && nx.until <= now) { disarm(this, src); nx = null; } if (nx) amount += nx.plus;
    const total = old.call(this, src, t, amount, type, basic);
    if (nx) spend(this, src, t, nx, amount, total);
    const a = src.ambush; if (a && total > 0 && !this.bonus && src.kind === 'hero' && t.team !== src.team && !t.solid) { src.ambush = null; if (a.until > now && t.alive) strike(this, src, t, a.k, a.e); }
    return total;
  });

  wrap('kill', old => function (t, src) {
    if (t.clone) { t.alive = false; t.hp = 0; t.diedAt = this.time; t.dashing = null; this.fx('fadeout', { unit: t }); return; }
    let tags = null;
    if (t.kind === 'hero') { if (survive(this, t, src)) return; const by = src.pet || src; for (const h of this.heroes) if (h.doom && h.alive && h.team !== t.team && (h === by || this.time - (t.hurtBy.get(h) ?? -99) < 10)) h.doom.saved = true; }
    if (t.tags) for (const name in t.tags) { const m = t.tags[name]; if (m && m.until > this.time && m.o.spread && m.by.alive) (tags ||= []).push([name, m]); }
    wipe(this, t); old.call(this, t, src);
    if (tags) for (const [name, m] of tags) for (const o of this.enemies({ team: m.by.team, x: t.x, z: t.z }, m.o.spread)) mark(this, m.by, o, name, { ...m.o, n: m.n });
  });

  const bound = (u, now) => u.frozen > now || u.carried || u.egg;   // in stasis, carried, or an egg: nothing can be done
  wrap('spell', old => function (u, which, p) { return bound(u, this.time) ? false : old.call(this, u, which, p); });
  wrap('cast', old => function (u, i, p) { if (bound(u, this.time)) return false; const camo = u.camo, dim = u.dim, ok = old.call(this, u, i, p); if (ok) { const s = CHAMPIONS[u.champion].skills[i]; if (!s.escape && !s.stealth) { if (camo && u.camo === camo) u.camo = null; if (dim && u.dim === dim) u.dim = 0; } } return ok; });

  wrap('attack', old => function (u, t, dt) {
    const now = this.time, nx = u.next;
    if (nx && nx.q.dash && nx.until > now && !u.dashing && u.rooted <= now && t.alive) { const far = u.range + t.r + .2, d = dist(u, t), P = this.k3 && this.k3.pillars; if (d > far && d <= far + val(nx.q.dash, nx.k) && !(P && P.length && reach(this, u, angle(u, t), d, u.r * .5, P.map(q => q.w))[1])) { this.dash(u, t, { range: d - far + .3, speed: 30 }); return; } }   // not into a raised wall
    const was = u.swingAt; old.call(this, u, t, dt);
    if (u.swingAt === now && was !== now) { if (u.camo || u.dim) { u.camo = null; u.dim = 0; } if (nx && u.next === nx && nx.until > now && nx.q.cone) fan(this, u, t, nx); }
  });

  wrap('update', old => function (u, dt) {
    const now = this.time, P = this.k3 && this.k3.pillars;
    if (bound(u, now)) { u.stunned = Math.max(u.stunned, now + dt + .001); u.dashing = null; u.pulled = null; }   // a stun that lasts exactly as long as the state
    const d = u.dashing; if (d && !d.leap && P && P.length) { const n = Math.min(d.left, d.speed * dt), x = u.x + d.dx * n, z = u.z + d.dz * n; for (const p of P) { const a = capsule(p.w, x, z).gap; if (a < u.r * .5 && a < capsule(p.w, u.x, u.z).gap) { d.left = 0; break; } } }   // a dash ends at a raised wall
    return old.call(this, u, dt);
  });

  wrap('petTurn', old => function (u, dt) { if (u.march) { if (this.go(u, u.march, dt) || this.time > u.marchEnd) { u.march = null; u.still = true; } return; } return old.call(this, u, dt); });   // a clone that was sent somewhere stays there

  // Computer players that were fooled take a clone for the real one: they attack it and waste an ability on it
  wrap('thinkAI', old => function (u) {
    if (this.over) return;   // the nexus fell earlier in this very tick: there is no goal left to think about (ai.js used to throw here)
    old.call(this, u); const C = this.k3 && this.k3.clones; if (!C || !C.length || !u.alive || u.flee > this.time || u.recall || u.hp < u.maxHp * .3) return;
    const c = C.find(c => c.alive && c.team !== u.team && c.fools.has(u) && dist(u, c) < 9); if (!c) return; const o = u.order;
    if (o && o.type === 'attack' && o.target.kind === 'hero' && o.target !== c.pet) return;   // busy with somebody else
    if (u.mana > u.maxMana * .3) { const fake = Object.create(c, { kind: { value: 'hero' } }); for (const i of [2, 1, 0]) if (!CHAMPIONS[u.champion].skills[i].escape && this.tryCast(u, i, fake)) break; }
    u.order = { type: 'attack', target: c };
  });

  wrap('fly', old => function (dt) {
    const now = this.time; let gone = false, ends = null;
    for (const s of this.shots) { if (!s.done && s.homing && s.homing.out > now) s.done = true; if (s.done) { gone = true; continue; } if (s.steer) s.steer(s, dt); if (s.end) (ends ||= []).push(s); }   // a homing shot loses a target that is out of reach
    if (gone) this.shots = this.shots.filter(s => !s.done);
    old.call(this, dt); if (ends) for (const s of ends) if (s.done && !s.over) { s.over = true; s.end(s); }
  });

  wrap('step', old => function (dt) {
    old.call(this, dt); if (this.over) return; const now = this.time, S = this.k3;
    for (const h of this.heroes) {
      if (!h.alive) continue; if (h.next && now > h.next.until) disarm(this, h);
      if (h.egg) { if (now >= h.egg.until) { const e = h.egg; h.egg = null; reborn(this, h, e.back); } else h.egg.hp = h.hp = Math.min(h.hp, h.egg.hp); }
      if (h.doom) { if (now >= h.doom.until) { const d = h.doom; h.doom = null; if (d.saved) reborn(this, h, d.back); else this.kill(h, d.by); continue; } h.hp = Math.min(h.hp, 1); }
      // Camouflage: seen while an enemy champion or tower is close. Light: no hiding at all
      if (h.camo) { const c = h.camo; if (now > c.until) h.camo = null; else if (h.lit > now || this.units.some(t => t.alive && t.team !== h.team && t.team < 2 && (t.kind === 'hero' || t.kind === 'tower') && dist(t, h) < c.r + t.r)) { if (h.hidden === c.until) h.hidden = 0; } else if (h.hidden < c.until) h.hidden = c.until; }
      else if (h.lit > now) { if (h.hidden > now) { h.dim = h.hidden; h.hidden = 0; } } else if (h.dim) { if (h.dim > now) h.hidden = h.dim; h.dim = 0; }
    }
    // What flies in an arc ends at a screen that minds arcs
    let domes = null, cut = false; for (const z of this.zones) if (z.wall && z.lobs && z.on) (domes ||= []).push(z);
    if (domes) for (const z of this.zones) if (z.from && !z.on && !z.done && now < z.at) { const k = (now - z.start) / (z.at - z.start), x = z.from.x + (z.x - z.from.x) * k, y = z.from.z + (z.z - z.from.z) * k; if (domes.some(d => d.team !== z.team && Math.hypot(d.x - x, d.z - y) < d.r + .3)) { z.done = cut = true; this.fx('fade', { zone: z }); this.fx('impact', { x, z: y, look: z.look, team: z.team, src: z.src, unit: null }); } }
    if (cut) this.zones = this.zones.filter(z => !z.done);
    if (!S) return;
    if (S.holds.length) {
      for (const c of S.holds) { const { by, t } = c; if (c.off) continue; if (!by.alive || !t.alive || now > c.until || by.stunned > now || (c.front !== undefined && t.carried !== c) || (c.need && !c.need())) { release(this, c); continue; }
        if (c.out) t.out = Math.max(t.out || 0, now + .12); if (c.unseen) t.hidden = Math.max(t.hidden || 0, now + .12); if (c.tether && now >= c.at) { c.at = now + .5; this.fx('tether', { from: by, to: t, color: c.tether }); }
        if (c.front !== undefined) { t.x = by.x + Math.cos(by.face) * c.front; t.z = by.z + Math.sin(by.face) * c.front; t.face = by.face; t.path = null; t.vx = t.vz = 0; t.moving = false; } }
      S.holds = S.holds.filter(c => !c.off);
    }
    if (S.pillars.length) { for (const p of S.pillars) if (now >= p.until) { this.map.lower(p.w); p.off = true; } S.pillars = S.pillars.filter(p => !p.off); }
    if (S.lights.length) {
      for (const L of S.lights) { for (const z of this.zones) if (z.secret && z.team !== L.team && dist(z, L) < L.r + z.r) z.shown = now + .3; for (const t of this.units) if (t.alive && t.team !== L.team && !t.solid && dist(t, L) < L.r + t.r) reveal(this, L.team, t, .3); }
      S.lights = S.lights.filter(L => L.until > now);
    }
    if (S.screens.length) { for (const q of S.screens) if (q.src.alive && now < q.until) for (const { x, z, zone } of q.zones) { zone.x = q.src.x + x; zone.z = q.src.z + z; } S.screens = S.screens.filter(q => q.src.alive && now < q.until); }
    if (S.clones.length && S.clones.some(c => !c.alive)) S.clones = S.clones.filter(c => c.alive);
  });
}
