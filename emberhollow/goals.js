// Emberhollow: what the teams fight over besides the lanes. Free of graphics like sim.js; only the last part draws, and only on what main.js hands it.
//
// Dragons     The pit holds one dragon at a time, first at 3:00, the next one 2:30 after the last fell. The first three of a match are of three different
//             kinds, in an order drawn at the start and shown one dragon ahead; the kind of the third stays for the rest of the match. A dragon gives its
//             slayers a small bonus for good, and makes the next one a fifth tougher. The first team with four dragons also takes the Heart, a strong
//             bonus for good, of the kind of the third dragon. From then on only Ashwing the Ancient comes to the pit: for two minutes the blows of its
//             slayers burn, and a champion they bring below a fifth of its health falls at once.
// Bellwether  Grazes in the wyrm's pit from 5:00 until half a minute before the wyrm wakes at 14:00. Whoever lands the last blow carries its horn, and
//             can send the beast down the nearest lane once. It walks past the troops and rams every building in its way.
// Plates      The outer towers of the valley wear five plates until 7:00. A broken plate pays the attackers standing near, and hardens the tower for a
//             few seconds. The first tower of a match pays a bonus on top.
// Gifts       The Azure Golem and the Cinderback each hand their slayer a gift for 100 seconds. Whoever slays the holder takes it over, freshly wound up.
// Striders    The team that catches a River Strider owns that stretch of the river for a while: its champions run faster there and see who comes by.
// Bounties    A champion with three or more kills in a row is worth extra gold, one who keeps dying is worth less. Helpers share half of the bounty.
// Gold is written as in sim.js: give() pays 86% of it in the valley.
import { BEASTS } from './maps.js';

export const RULES = {
  dragon: { heart: 4, omen: 30, tougher: .2, ember: { ad: 8, ap: 12 }, tide: { mend: .007 }, gale: { ms: .025, haste: 6 }, stone: { armor: 6, mr: 6, siege: .08 } },
  heart: { ember: { more: .12 }, tide: { leech: .12 }, gale: { ms: .1, haste: 20 }, stone: { less: .12 } },
  elder: { wait: 150, lasts: 120, burn: 24, grow: 5, finish: .2 },
  ram: { leave: 30, hp: 2400, grow: 90, ad: 210, hit: 500, part: .2, lasts: 50, ms: 5.4, wait: 90, near: 26 },
  plate: { n: 5, until: 420, gold: 120, reach: 16, tough: .35, lasts: 6 },
  first: { gold: 400, reach: 18 },
  gift: { lasts: 100, slow: .15, hold: 1.5, burn: 10, grow: 3 },
  river: { lasts: 80, r: 9, ms: .22, sight: 13 },
  bounty: { base: 280, level: 12, top: 200, spree: 3, shut: 150, more: 100, cap: 700, slump: .2, floor: .4, assist: .5 },
  need: { dragon: [3, 4], ram: [2, 5], wyrm: [4, 10], elder: [4, 9] }   // champions alive and their mean level before the computer players start one
};
// tint: how the red dragon is repainted, as [turn of the hue, saturation, lightness]
export const BREEDS = {
  ember: { name: 'Ember Dragon', color: 0xff7a3a, heart: 'Ember Heart', won: 'Ember Dragon slain: more attack damage and ability power for good', gain: '12% more damage to champions, troops and beasts' },
  tide: { name: 'Tide Dragon', color: 0x45b0f5, tint: [.56, 1, 1.05], heart: 'Tide Heart', won: 'Tide Dragon slain: lost health and mana come back faster for good', gain: '12% of the damage dealt to champions comes back as health' },
  gale: { name: 'Gale Dragon', color: 0x8fe8c0, tint: [.4, .6, 1.3], heart: 'Gale Heart', won: 'Gale Dragon slain: faster feet and faster abilities for good', gain: '10% speed and 20 haste' },
  stone: { name: 'Stone Dragon', color: 0xb7b0a2, tint: [.05, .2, 1.1], heart: 'Stone Heart', won: 'Stone Dragon slain: tougher, and harder on buildings, for good', gain: '12% less damage taken' },
  elder: { name: 'Ashwing the Ancient', color: 0xe6def2, tint: [.72, .3, 1.5], won: 'Ashwing is slain: our blows burn, and finish off the weak' }
};
const KINDS = ['ember', 'tide', 'gale', 'stone'], PASS = { azure: 'Azure gift taken from the fallen', cinder: 'Cinder gift taken from the fallen' };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), mean = (list, f) => list.reduce((s, x) => s + f(x), 0) / (list.length || 1);

// ---------------------------------------------------------------- State
export function start(g) {
  const S = { side: [0, 1].map(() => ({ n: 0, list: [], heart: null, ember: 0, tide: 0, gale: 0, stone: 0 })), heart: null, slain: 0, order: [], pit: null, den: null, up: null, omen: false,
    burning: new Set(), zones: [], horn: [null, null], plated: [], towers: g.solids.filter(t => t.kind === 'tower'), first: null, slow: 0, think: 0 };
  S.pit = g.camps.find(c => c.type === 'dragon') || null; S.den = g.camps.find(c => c.type === 'wyrm') || null;
  if (S.pit) { const k = KINDS.slice(); for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(g.random() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; } S.order = k.slice(0, 3); S.pit.breed = k[0]; }
  if (S.den) { S.den.type = 'ram'; S.den.at = BEASTS.ram.first; }
  if (g.map.big) for (const t of S.towers) if (t.lane !== 'core' && !S.towers.some(o => o.team === t.team && o.lane === t.lane && o.order > t.order)) { t.plates = RULES.plate.n; S.plated.push(t); }
  return S;
}
// What the dragons and the Heart add up to: one lasting entry among the buffs of every champion of the team
function bless(g, team) {
  const s = g.goals.side[team], D = RULES.dragon, H = RULES.heart, gale = s.heart === 'gale';
  const b = { of: 'drake', until: 1e9, ad: D.ember.ad * s.ember, ap: D.ember.ap * s.ember, ms: D.gale.ms * s.gale + (gale ? H.gale.ms : 0), haste: D.gale.haste * s.gale + (gale ? H.gale.haste : 0), armor: D.stone.armor * s.stone, mr: D.stone.mr * s.stone };
  for (const h of g.heroes) if (h.team === team) { h.buffs = h.buffs.filter(q => q.of !== 'drake'); h.buffs.push({ ...b }); g.stats(h); }
}
// A burn: six bites of true damage, one every half second. A new one on the same target starts the count again and keeps the stronger bite
function burn(g, t, by, total) { const f = t.scorch, each = total / 6; if (f) { f.left = 6; f.by = by; f.each = Math.max(f.each, each); } else { t.scorch = { by, each, left: 6, next: g.time + .5 }; g.goals.burning.add(t); } }

// ---------------------------------------------------------------- Hooks of sim.js
// Every blow passes through here before it lands: n is the damage after armor, the answer is what is taken
export function sway(g, src, t, n, type, basic) {
  const S = g.goals; if (!S) return n; const now = g.time, mine = S.side[src.team], theirs = S.side[t.team], hero = src.kind === 'hero';
  if (t.solid) { if (hero && mine.stone) n *= 1 + RULES.dragon.stone.siege * mine.stone; if (t.bulwark > now) n *= 1 - RULES.plate.tough; return n; }
  if (hero) {
    const echo = type === 'true' && !basic;   // burns and thorns never start anything new
    if (mine.heart === 'ember') n *= 1 + RULES.heart.ember.more;
    if (basic && !echo && src.buffs.some(b => b.sear && b.until > now)) { g.slow(t, RULES.gift.slow, RULES.gift.hold); burn(g, t, src, RULES.gift.burn + RULES.gift.grow * src.level); }
    if (src.ash > now) { if (!echo) burn(g, t, src, RULES.elder.burn + RULES.elder.grow * src.level); if (t.kind === 'hero') t.ashen = { by: src, until: now + .6 }; }
  }
  if (theirs && theirs.heart === 'stone' && t.kind === 'hero') n *= 1 - RULES.heart.stone.less;
  if (hero && mine.heart === 'tide' && t.kind === 'hero' && src.alive) src.hp = Math.min(src.maxHp, src.hp + n * RULES.heart.tide.leech * (src.wound > now ? .6 : 1));
  return n;
}
// The gold for a kill, without the first blood. Streaks are read from the counters: run is { d: deaths when the streak began, n: kills since }, fed the deaths at the last kill
export function bountyOf(g, t, killer, helpers) {
  const B = RULES.bounty, now = g.time, run = t.run && t.run.d === t.d - 1 ? t.run.n : 0, slump = Math.max(0, t.d - 1 - (t.fed || 0));
  const shut = run >= B.spree ? Math.min(B.cap, B.shut + (run - B.spree) * B.more) : 0, gold = Math.round((B.base + Math.min(B.top, t.level * B.level)) * (run ? 1 : Math.max(B.floor, 1 - B.slump * slump))) + shut;
  killer.run = { d: killer.d, n: (killer.run && killer.run.d === killer.d ? killer.run.n : 0) + 1 }; killer.fed = killer.d; for (const h of helpers) h.fed = Math.min(h.d, (h.fed || 0) + 1);
  if (shut) g.later(0, () => g.fx('shutdown', { killer, victim: t, gold: shut, run }));
  let took = false; for (const b of t.buffs) if (PASS[b.gift] && b.until > now) { killer.buffs = killer.buffs.filter(q => q.of !== b.of); killer.buffs.push({ ...b, until: now + RULES.gift.lasts }); took = true; g.fx('gift', { unit: killer, text: PASS[b.gift], buff: b.gift, from: t }); }
  if (took) g.stats(killer); return gold;
}
export const assist = (bounty, n) => Math.round(bounty * RULES.bounty.assist / Math.max(1, n));
// A beast fell. Camps, gifts and the wyrm are settled in sim.js; the pit, the Bellwether and the striders here
export function reap(g, t, src) {
  const S = g.goals, team = src.team, now = g.time; if (!S || !(team < 2)) return;
  if (t.type === 'strider') { S.zones.push({ x: t.hx, z: t.hz, team, until: now + RULES.river.lasts }); g.fx('riverzone', { team, x: t.hx, z: t.hz }); return; }
  if (!t.boss || t.type === 'wyrm') return;
  const b = BEASTS[t.type], side = S.side[team], mates = g.heroes.filter(h => h.team === team), at = { x: t.x, z: t.z };
  for (const h of mates) if (h !== src) g.give(h, b.gold * .6, 0);
  if (t.type === 'dragon') {
    const kind = t.breed || S.pit.breed; side[kind]++; side.n++; side.list.push(kind); S.slain++; S.omen = false;
    const heart = side.n >= RULES.dragon.heart && !S.heart; if (heart) { side.heart = S.order[2]; S.heart = { team, kind: S.order[2], at: now }; Object.assign(S.pit, { type: 'elder', breed: 'elder', at: now + RULES.elder.wait }); } else if (!S.heart) S.pit.breed = S.order[Math.min(2, S.slain)];
    bless(g, team); g.fx('boss', { team, name: BREEDS[kind].name, text: BREEDS[kind].won, beast: 'dragon', kind, ...at });
    if (heart) g.fx('soul', { team, kind: S.heart.kind, name: BREEDS[S.heart.kind].heart });
  } else if (t.type === 'elder') {
    for (const h of mates) { h.ash = now + RULES.elder.lasts; h.buffs = h.buffs.filter(q => q.of !== 'ash'); h.buffs.push({ of: 'ash', gift: 'ash', until: h.ash }); }
    S.omen = false; g.fx('boss', { team, name: BREEDS.elder.name, text: BREEDS.elder.won, beast: 'elder', kind: 'elder', ...at });
  } else if (t.type === 'ram') {
    const holder = src.kind === 'hero' ? src : mates.filter(h => h.alive).sort((a, c) => dist(a, t) - dist(c, t))[0] || mates[0]; S.horn[team] = { holder, at: now };
    g.fx('boss', { team, name: b.name, text: 'The Bellwether follows our horn now', beast: 'ram', holder, ...at });
  }
}
export const holds = (g, u) => !!(g.goals && u && g.goals.horn[u.team] && g.goals.horn[u.team].holder === u);
// The holder of the horn calls the Bellwether: it appears beside them and takes the nearest lane
export function summon(g, u) {
  if (!holds(g, u) || !u.alive || g.over) return null; const R = RULES.ram, M = g.map, level = mean(g.heroes.filter(h => h.team === u.team), h => h.level);
  const lane = Object.keys(M.lanes).map(l => [l, M.along(l, u.x, u.z, u.team).off]).sort((a, b) => a[1] - b[1])[0][0];
  const ram = g.add({ kind: 'minion', type: 'ram', siege: true, team: u.team, lane, x: u.x + Math.cos(u.face) * 1.6, z: u.z + Math.sin(u.face) * 1.6, r: 1.1, ms: R.ms, armor: 40, mr: 40, maxHp: Math.round(R.hp + R.grow * level), ad: R.ad, range: 1.6, as: .55, gold: 70, xp: 90, ends: g.time + R.lasts });
  g.goals.horn[u.team] = null; g.fx('summon', { team: u.team, unit: ram, by: u, lane }); return ram;
}
// The turn of a summoned Bellwether: down the lane to the next building that can be hurt, one great blow on arrival, then horns until one of the two gives way
export function charge(g, u, dt) {
  const R = RULES.ram, M = g.map; if (g.over) return; if (g.time > u.ends) { u.alive = false; u.hp = 0; u.diedAt = g.time; g.fx('fadeout', { unit: u }); return; }
  let t = u.aim; if (!t || !t.alive || !t.solid || !g.open(t)) t = u.aim = g.goalOf(u.lane, u.team);
  const gap = dist(u, t), reach = u.range + t.r;
  if (gap > reach + 7) { const here = M.along(u.lane, u.x, u.z, u.team), p = M.spot(u.lane, here.s + 3.5, u.team); u.s = here.s; g.go(u, here.off > 3 ? g.nav(u, p) : p, dt); return; }
  if (gap > reach) { g.go(u, t, dt, reach * .96); return; }
  if (u.rammed !== t) { u.rammed = t; u.moving = false; u.face = Math.atan2(t.z - u.z, t.x - u.x); u.cool = g.time + 1.2; u.swingAt = g.time; u.swingFor = .5; g.fx('ram', { unit: u, target: t }); g.damage(u, t, R.hit + t.maxHp * R.part, 'true'); return; }
  g.attack(u, t, dt);
}

// ---------------------------------------------------------------- Every step
export function tick(g, dt) {
  const S = g.goals, now = g.time; if (!S) return;
  for (const u of S.burning) { const f = u.scorch; if (u.alive && f.left > 0 && now >= f.next) { f.next += .5; f.left--; g.damage(f.by, u, f.each, 'true'); } if (!u.alive || f.left <= 0) { u.scorch = null; S.burning.delete(u); } }
  for (const h of g.heroes) {
    if (!h.alive) { if (h.buffs.some(b => PASS[b.gift])) { h.buffs = h.buffs.filter(b => !PASS[b.gift]); g.stats(h); } h.ashen = null; continue; }   // gifts do not outlive their holder
    const tide = S.side[h.team].tide; if (tide) { const k = RULES.dragon.tide.mend * tide * dt; h.hp += (h.maxHp - h.hp) * k; h.mana += (h.maxMana - h.mana) * k; }
    const d = h.ashen; if (d && h.hp < h.maxHp * RULES.elder.finish) { h.ashen = null; if (d.until > now && d.by.ash > now) { g.fx('smite', { unit: h, by: d.by }); g.damage(d.by, h, h.maxHp * 9, 'true'); } }
  }
  // Plates break as the tower loses fifths of its health, and fall off when their time is up
  if (S.plated.length) {
    const P = RULES.plate; if (now >= P.until) { for (const t of S.plated) t.plates = 0; S.plated = []; g.fx('plates', {}); }
    for (const t of S.plated) { const left = t.alive ? Math.ceil(t.hp / t.maxHp * P.n - 1e-6) : 0; while (t.plates > left) { t.plates--; t.bulwark = now + P.lasts; const near = g.heroes.filter(h => h.alive && h.team !== t.team && dist(h, t) < P.reach); for (const h of near) { g.give(h, P.gold / near.length, 0); g.fx('gold', { unit: h, x: t.x, z: t.z, amount: Math.round(P.gold / near.length) }); } g.fx('plate', { unit: t, left: t.plates, gold: near.length ? P.gold : 0 }); } }
    S.plated = S.plated.filter(t => t.plates > 0);
  }
  if (!S.first) { const t = S.towers.find(o => !o.alive); if (t) { const F = RULES.first, foes = g.heroes.filter(h => h.team !== t.team), near = foes.filter(h => h.alive && dist(h, t) < F.reach), list = near.length ? near : foes; S.first = t; for (const h of list) g.give(h, F.gold / list.length, 0); g.fx('first', { unit: t, team: 1 - t.team, gold: F.gold }); } }
  const pit = S.pit; if (pit) { if (!pit.alive) S.up = null; else if (!S.up) { S.up = g.units.find(u => u.alive && u.camp === pit) || null; if (S.up) { const u = S.up; u.breed = pit.breed; if (pit.type === 'dragon') u.hp = u.maxHp *= 1 + RULES.dragon.tougher * Math.min(6, S.slain); } } }   // every dragon slain makes the next one a fifth tougher
  if (now < S.slow) return; S.slow = now + .2;
  if (pit && !pit.alive && !S.omen && pit.at - now <= RULES.dragon.omen && pit.at > now) { S.omen = true; g.fx('omen', { breed: pit.breed, name: BREEDS[pit.breed].name, s: RULES.dragon.omen }); }
  // The Bellwether makes room for the wyrm, and does not come back when that is less than half a minute away
  const den = S.den, last = BEASTS.wyrm.first - RULES.ram.leave; if (den && den.type === 'ram' && (now >= last || (!den.alive && den.at >= last))) { const u = g.units.find(q => q.alive && q.camp === den); if (u) { u.alive = false; u.hp = 0; u.diedAt = now; g.fx('fadeout', { unit: u }); } Object.assign(den, { type: 'wyrm', alive: 0, at: BEASTS.wyrm.first }); }
  // The river: speed for the owners, and their eyes on everybody who passes
  if (S.zones.length) {
    const V = RULES.river; S.zones = S.zones.filter(z => z.until > now);
    for (const z of S.zones) {
      for (const h of g.heroes) if (h.alive && h.team === z.team && dist(h, z) < V.r) { const had = h.buffs.some(b => b.of === 'river'); h.buffs = h.buffs.filter(b => b.of !== 'river'); h.buffs.push({ of: 'river', until: now + .6, ms: V.ms }); if (!had) g.stats(h); }
      for (const u of g.units) if (u.alive && !u.solid && u.team !== z.team && !u.brush && dist(u, z) < V.sight) (u.seen ||= [-9, -9])[z.team] = now;
    }
  }
  // Computer players blow the horn when a tower that can be hurt is close, or when they have carried it long enough
  if (now >= S.think) { S.think = now + 1; for (const team of [0, 1]) { const h = S.horn[team], u = h && h.holder; if (!u || u.human || !u.alive || g.atHome(u)) continue; const t = S.towers.filter(o => o.alive && o.team !== team && g.open(o)).sort((a, b) => dist(u, a) - dist(u, b))[0]; if ((t && dist(u, t) < RULES.ram.near) || now - h.at > RULES.ram.wait) summon(g, u); } }
}

// ---------------------------------------------------------------- Computer players (hooks of ai.js)
// Which pit the team goes for, if any. Never started with members dead and enemies alive around the pit, and never while the base itself is under attack;
// a Heart at stake brings both teams even at equal numbers
export function objective(g, team, plan, old) {
  const S = g.goals, home = plan.help; if (!S || plan.nexus || (home && (home.lane === 'core' || home.kind === 'crystal' || home.order === 1))) return null; const mine = g.heroes.filter(h => h.team === team), alive = mine.filter(h => h.alive), foes = g.heroes.filter(h => h.team !== team && h.alive);
  const level = mean(alive, h => h.level), dead = mine.length - alive.length, us = S.side[team], them = S.side[1 - team]; let pick = null, best = 0;
  for (const c of g.camps) {
    const b = BEASTS[c.type]; if (!b.boss) continue; const point = c === S.pit && !S.heart && (us.n === 3 || them.n === 3), soon = point && !c.alive && c.at - g.time < RULES.dragon.omen; if (!c.alive && !soon) continue;
    const unit = c.alive ? g.units.find(u => u.alive && u.camp === c) : null, [heads, lv] = RULES.need[c.type], close = foes.filter(h => dist(h, c) < 26).length, here = alive.filter(h => dist(h, c) < 26).length, theirs = !!(unit && unit.aim && unit.aim.team === 1 - team);
    const go = old.boss === c ? plan.up >= -1 && alive.length >= heads - 1 && close <= here + 1
      : alive.length >= heads && level >= lv && !(dead && close) && (plan.up > 0 || (plan.up === 0 && (point || theirs || g.random() < .12)) || (plan.up === -1 && theirs && them.n === 3 && c === S.pit && !S.heart));
    const worth = { elder: 5, wyrm: 4, dragon: point ? 6 : 3, ram: 2 }[c.type]; if (go && worth > best) { best = worth; pick = c; }
  }
  return pick;
}
// One champion's part in it: to the mouth of the pit, wait for the others, then all at once. The far side lane keeps to itself early on
export function rally(g, u, c, plan, mates) {
  const pit = plan.boss, q = pit.z > 0 ? 1 : -1; if (g.time < 700 && u.lane === (q > 0 ? 'top' : 'bottom')) return false;
  const b = g.units.find(t => t.alive && t.camp === pit), here = mates.filter(h => dist(h, pit) < 10).length + 1, need = Math.min(3, RULES.need[pit.type][0]), door = { x: pit.x + q * 4.6 + (u.slot - 2) * .7, z: pit.z - q * 4.6 + (u.slot - 2) * .7 };
  if (dist(u, b || door) > 8) u.order = { type: 'move', ...door };
  else if (b && (here >= need || b.hp < b.maxHp * .5)) { for (const i of [3, 1, 2, 0]) if (!c.skills[i].escape && g.tryCast(u, i, b)) return true; u.order = { type: 'attack', target: b }; }
  else g.wander(u, b ? pit : door, b ? 5 : 2.5);
  return true;
}
// How far a camp feels for a jungler: one whose gift they lack is worth a detour
export const lure = (g, u, k) => dist(u, k) - (BEASTS[k.type].gift && !u.buffs.some(b => b.of === BEASTS[k.type].gift.of && b.until > g.time + 15) ? 30 : 0);

// ---------------------------------------------------------------- For main.js: what to tell and what to draw. Nothing here runs unless the page calls it
const TEAMS = [0x3f86e0, 0xd8493a], COLORS = { ember: BREEDS.ember.color, tide: BREEDS.tide.color, gale: BREEDS.gale.color, stone: BREEDS.stone.color, elder: BREEDS.elder.color, wyrm: 0xb67aff, ram: 0xd9a441 }, SHAPES = { wyrm: 'wyrm', ram: 'ram', elder: 'elder' };
const HALO = { azure: [1.3, 0x4fb4ff], cinder: [1.5, 0xff5a2a], ash: [1.7, 0xe6def2] }, css = c => '#' + c.toString(16).padStart(6, '0'), clock = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
export const isBoss = c => !!BEASTS[c.type].boss, campColor = c => ({ golem: '#6fc0ff', drake2: '#ff8a4a', strider: '#7ff5e0' }[c.type] || '#f0c14a');
// What the model of a unit is built from: [den of scene.js, size]
export const lookOf = u => u.type === 'elder' ? ['dragon', 1.25] : [u.type, 1];
export function repaint(a, breed) {
  const tint = BREEDS[breed] && BREEDS[breed].tint; if (!tint) return a; const [turn, sat, lit] = tint;
  for (let i = 0; i < a.length; i += 3) {
    const k = Math.max(1, a[i], a[i + 1], a[i + 2]), r = a[i] / k, g = a[i + 1] / k, b = a[i + 2] / k, max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2, L = Math.min(.96, l * lit);
    if (d < 1e-4) { a[i] = a[i + 1] = a[i + 2] = L * k; continue; }
    const s = Math.min(1, (l > .5 ? d / (2 - max - min) : d / (max + min)) * sat), h = ((max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6 + turn) % 1;
    const q = L < .5 ? L * (1 + s) : L + s - L * s, p = 2 * L - q, f = t => { t = (t + 1) % 1; return (t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p) * k; };
    a[i] = f(h + 1 / 3); a[i + 1] = f(h); a[i + 2] = f(h - 1 / 3);
  }
  return a;
}
// An event of the match as a banner, a line of advice, a word over the spot, a burst of light: { text, tip, fill, a, b, float, at, color, power, sound, near }
export function herald(e, g, me) {
  const S = g.goals, ours = e.team === (me ? me.team : 0), third = S && S.order[2] ? BREEDS[S.order[2]] : BREEDS.ember, open = S && !S.heart;
  switch (e.type) {
    case 'arrive': return { text: { wyrm: 'The Hollow Wyrm has risen!', ram: 'The Bellwether grazes in the wyrm pit', elder: 'Ashwing the Ancient has come to the pit!' }[e.beast] || 'The {n} is awake', fill: { n: BREEDS[S && S.pit ? S.pit.breed : 'ember'].name, h: third.heart }, sound: 'gong',
      tip: e.beast === 'dragon' && open && S.slain === 2 ? 'Every dragon from now on is a {n}. The first team with four dragons takes the {h}.' : '' };
    case 'boss': return { text: !ours ? 'Red defeated {n}' : e.holder && e.holder === me ? 'You carry the horn of the Bellwether: H sends it down the nearest lane' : e.text, fill: { n: e.name, h: third.heart }, sound: 'gong', at: e.x === undefined ? null : e, color: COLORS[e.kind || e.beast], power: 1.5,
      tip: e.beast === 'dragon' && open && S.side[e.team].n === 3 ? ours ? 'One more dragon and the {h} is ours.' : 'Red is one dragon away from the {h}. Do not let them have it.' : '' };
    case 'soul': return { text: ours ? 'The {n} is ours!' : 'Red holds the {n}!', fill: { n: e.name }, sound: 'gong' };
    case 'omen': return { text: e.breed === 'elder' ? 'Ashwing the Ancient wakes in {s} seconds' : 'The {n} wakes in {s} seconds', fill: { n: e.name, s: e.s } };
    case 'plate': return { float: 'Plate broken', at: e.unit, color: 0xe3b54f, power: .7, sound: 'thud', near: true };
    case 'plates': return { text: 'The tower plates have fallen off' };
    case 'first': return { text: ours ? 'First tower! Bonus gold for the attackers' : 'Red took the first tower' };
    case 'summon': return { text: ours ? 'The Bellwether charges down the lane!' : 'Red has sent the Bellwether!', at: e.unit, color: COLORS.ram, power: 1.1, sound: 'gong' };
    case 'ram': return { float: 'Rammed!', at: e.target, color: COLORS.ram, power: 1.7, sound: 'tower', near: true };
    case 'shutdown': return { text: e.killer === me ? 'Shutdown! +{n} gold' : '{a} shut down {b}: +{n} gold', fill: { a: e.killer.name, b: e.victim.name, n: e.gold }, a: e.killer, b: e.victim };
    case 'riverzone': return { text: ours ? 'River Strider caught: this stretch of the river is ours' : '', at: e, color: TEAMS[e.team], power: 1.3 };
    case 'smite': return { float: 'Finished', at: e.unit, color: COLORS.elder, power: 1, sound: 'crit', near: true };
  }
  return null;
}
// Rings on the ground: around the holders of gifts and of the horn, around the stretches of river a team owns
export function marks(g) {
  const S = g.goals, out = [], now = g.time; if (!S) return out;
  for (const h of g.heroes) { if (!h.alive) continue; for (const b of h.buffs) if (HALO[b.gift] && b.until > now) out.push({ id: h.id + b.gift, unit: h, r: HALO[b.gift][0], color: HALO[b.gift][1] }); if (holds(g, h)) out.push({ id: h.id + 'horn', unit: h, r: 1.9, color: COLORS.ram, thin: true }); }
  for (const z of S.zones) out.push({ id: 'river' + z.x, x: z.x, z: z.z, r: RULES.river.r, color: TEAMS[z.team], thin: true });
  return out;
}
export const sights = (g, team) => g.goals ? g.goals.zones.filter(z => z.team === team).map(z => [z.x, z.z, RULES.river.sight]) : [];
// Small signs drawn with lines: a winged head for dragons, a coil for the wyrm, two horns for the Bellwether
export function icon(c, x, y, s, shape, color) {
  c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; c.fillStyle = color; c.strokeStyle = '#1b1712'; c.lineWidth = Math.max(1.5, s * .16);
  if (shape === 'wyrm') { c.lineWidth = s * .62; c.beginPath(); c.arc(0, 0, s * .6, .9, 5.6); c.stroke(); c.strokeStyle = color; c.lineWidth = s * .36; c.stroke(); c.beginPath(); c.arc(s * .47, -s * .38, s * .3, 0, 7); c.fill(); c.fillStyle = '#1b1712'; c.beginPath(); c.arc(s * .52, -s * .42, s * .1, 0, 7); c.fill(); }
  else if (shape === 'ram') { for (const q of [-1, 1]) { c.strokeStyle = '#1b1712'; c.lineWidth = s * .5; c.beginPath(); c.arc(q * s * .46, -s * .05, s * .42, q > 0 ? -2.6 : -.55, q > 0 ? 2.2 : 5.75, q < 0); c.stroke(); c.strokeStyle = color; c.lineWidth = s * .27; c.stroke(); } c.lineWidth = Math.max(1.5, s * .14); c.strokeStyle = '#1b1712'; c.beginPath(); c.moveTo(-s * .3, -s * .5); c.lineTo(s * .3, -s * .5); c.lineTo(0, s * .8); c.closePath(); c.fill(); c.stroke(); }
  else {
    const k = shape === 'elder' ? 1.12 : 1; c.beginPath(); c.moveTo(0, -s * .3 * k); c.lineTo(s * k, -s * .8 * k); c.lineTo(s * .58 * k, s * .12 * k); c.lineTo(0, s * .85 * k); c.lineTo(-s * .58 * k, s * .12 * k); c.lineTo(-s * k, -s * .8 * k); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = shape === 'elder' ? '#7a4ad0' : '#fff7e6'; c.beginPath(); c.arc(0, s * .2, s * (shape === 'elder' ? .2 : .13), 0, 7); c.fill();
  }
  c.restore();
}
// The strip under the score: dragons taken by each team as small marks, and the clocks of both pits
export function topbar(el, g, t) {
  const S = g.goals; el.hidden = !(S && S.pit); if (el.hidden) return; const D = el.ownerDocument, word = t('awake'), next = '<span class="next"><canvas width="44" height="44"></canvas><b></b></span>', row = '<span class="marks"></span>';
  if (!el.firstChild) el.innerHTML = `<div>${row}${next}</div><div>${next}${row}</div>`;
  [S.pit, S.den].forEach((c, i) => {
    const box = el.children[i].querySelector('.next'), kind = i ? c.type : c.breed, key = kind + word, say = c.alive ? word : clock(Math.max(0, Math.ceil(c.at - g.time)));
    if (box.dataset.kind !== key) { box.dataset.kind = key; box.title = t(i ? BEASTS[kind].name : BREEDS[kind].name); const q = box.firstChild.getContext('2d'); q.clearRect(0, 0, 44, 44); icon(q, 22, 22, 17, SHAPES[kind] || 'dragon', css(COLORS[kind])); }
    if (box.lastChild.textContent !== say) box.lastChild.textContent = say; box.classList.toggle('live', !!c.alive);
  });
  [0, 1].forEach(team => {
    const side = S.side[team], box = el.children[team].querySelector('.marks'), stamp = side.list.join() + side.heart + word; if (box.dataset.stamp === stamp) return; box.dataset.stamp = stamp; box.textContent = '';
    const add = (kind, name, heart) => { const m = D.createElement('i'); m.style.setProperty('--c', css(BREEDS[kind].color)); m.title = name; if (heart) m.className = 'heart'; box.append(m); };
    for (const k of side.list) add(k, t(BREEDS[k].won)); if (side.heart) add(side.heart, `${t(BREEDS[side.heart].heart)}: ${t(BREEDS[side.heart].gain)}`, true);
  });
}
// The same marks as a line for the score table
export function tally(g, t) {
  const S = g.goals; if (!S || !S.pit) return ''; const row = team => S.side[team].list.map(k => `<i style="--c:${css(BREEDS[k].color)}" title="${t(BREEDS[k].name)}"></i>`).join('') + (S.side[team].heart ? `<i class="heart" style="--c:${css(BREEDS[S.side[team].heart].color)}" title="${t(BREEDS[S.side[team].heart].heart)}"></i>` : '');
  return `<p class="tally"><span class="marks">${row(0)}</span><b>${t('Dragons')}</b><span class="marks">${row(1)}</span></p>`;
}
// The button of the horn, shown for as long as the player carries it
export function hornButton(el, g, me, t) {
  const on = holds(g, me) && !g.over; if (el.hidden === on) el.hidden = !on; if (!on) return; const label = t('Bellwether');
  if (el.dataset.label !== label) { el.dataset.label = label; el.title = t('Send the Bellwether down the nearest lane'); el.innerHTML = '<canvas width="56" height="56"></canvas><span></span><kbd>H</kbd>'; el.children[1].textContent = label; icon(el.firstChild.getContext('2d'), 28, 26, 20, 'ram', css(COLORS.ram)); }
}
// Plates under the health bar of a tower: gold while they hold, pale for the seconds the tower is hardened
export function plates(c, l, y, w, u, now) {
  const n = RULES.plate.n, gap = 2, each = (w - gap * (n - 1)) / n, hard = u.bulwark > now; c.fillStyle = '#0d0906e6'; c.fillRect(l - 2, y - 1.5, w + 4, 8);
  for (let i = 0; i < n; i++) { c.fillStyle = i < u.plates ? hard ? '#fff6d8' : '#e3b54f' : '#3a2c1e'; c.fillRect(l + i * (each + gap), y, each, 5); }
}
export function chartGoals(c, X, Y, g, sees) {
  const S = g.goals; if (!S) return;
  for (const z of S.zones) { c.beginPath(); c.arc(X(z.x), Y(z.z), Math.abs(X(z.x + RULES.river.r) - X(z.x)), 0, 7); c.fillStyle = z.team ? '#e04a3638' : '#3f86e038'; c.fill(); c.strokeStyle = z.team ? '#ff8a78' : '#8fc0ff'; c.lineWidth = 2; c.stroke(); }
  for (const camp of g.camps) { if (!camp.alive || !isBoss(camp)) continue; const u = g.units.find(q => q.alive && q.camp === camp); if (!u || !sees(u)) continue; const kind = camp === S.pit ? camp.breed : camp.type; icon(c, X(camp.x), Y(camp.z), 15, SHAPES[kind] || 'dragon', css(COLORS[kind])); }
}

// ---------------------------------------------------------------- Chinese for everything above (lang.js adds it to its table)
export const WORDS = [
  ['Tide Dragon', '潮汐巨龙'], ['Gale Dragon', '疾风巨龙'], ['Stone Dragon', '磐石巨龙'], ['Ashwing the Ancient', '远古灰翼'], ['Bellwether', '撞城巨羊'], ['Ember Heart', '余烬之心'], ['Tide Heart', '潮汐之心'], ['Gale Heart', '疾风之心'], ['Stone Heart', '磐石之心'],
  ['Ember Dragon slain: more attack damage and ability power for good', '击败余烬巨龙：全队永久提高攻击力和法术强度'], ['Tide Dragon slain: lost health and mana come back faster for good', '击败潮汐巨龙：全队永久加快生命和法力回复'],
  ['Gale Dragon slain: faster feet and faster abilities for good', '击败疾风巨龙：全队永久提高移速和技能急速'], ['Stone Dragon slain: tougher, and harder on buildings, for good', '击败磐石巨龙：全队永久更耐打，拆塔更快'], ['Ashwing is slain: our blows burn, and finish off the weak', '击败远古灰翼：我方的攻击会灼烧敌人，并斩杀残血目标'],
  ['12% more damage to champions, troops and beasts', '对英雄、小兵和野怪的伤害提高 12%'], ['12% of the damage dealt to champions comes back as health', '对英雄造成伤害的 12% 回复为生命'], ['10% speed and 20 haste', '移速提高 10%，技能急速 +20'], ['12% less damage taken', '受到的伤害降低 12%'],
  ['The {n} is awake', '{n}苏醒了'], ['The {n} wakes in {s} seconds', '{n}将在 {s} 秒后苏醒'], ['Ashwing the Ancient wakes in {s} seconds', '远古灰翼将在 {s} 秒后苏醒'], ['The Bellwether grazes in the wyrm pit', '撞城巨羊出现在虬龙巢穴'], ['Ashwing the Ancient has come to the pit!', '远古灰翼降临龙坑！'],
  ['Every dragon from now on is a {n}. The first team with four dragons takes the {h}.', '之后出现的都是{n}。先拿到四条龙的队伍获得{h}。'], ['One more dragon and the {h} is ours.', '再拿一条龙，{h}就是我们的了。'], ['Red is one dragon away from the {h}. Do not let them have it.', '红方只差一条龙就能拿到{h}，别让他们得手。'],
  ['The {n} is ours!', '我方夺得{n}！'], ['Red holds the {n}!', '红方夺得{n}！'], ['The Bellwether follows our horn now', '撞城巨羊归我方号令'], ['You carry the horn of the Bellwether: H sends it down the nearest lane', '你拿到了巨羊号角：按 H 让它沿最近的兵线冲锋'],
  ['The Bellwether charges down the lane!', '撞城巨羊沿着兵线冲锋！'], ['Red has sent the Bellwether!', '红方放出了撞城巨羊！'], ['Send the Bellwether down the nearest lane', '让撞城巨羊沿最近的兵线冲锋'], ['Rammed!', '撞击！'],
  ['Plate broken', '镀层破碎'], ['The tower plates have fallen off', '防御塔镀层已脱落'], ['First tower! Bonus gold for the attackers', '一塔告破！进攻方获得额外金币'], ['Red took the first tower', '红方拿下了一塔'],
  ['Shutdown! +{n} gold', '终结！+{n} 金币'], ['{a} shut down {b}: +{n} gold', '{a} 终结了 {b}：+{n} 金币'], ['River Strider caught: this stretch of the river is ours', '抓住河道行者：这段河道归我方，加速并提供视野'], ['Finished', '斩杀'],
  ['Cinder gift: your attacks burn and slow', '赤焰恩赐：普攻灼烧并减速'], ['Azure gift: mana and faster abilities', '苍蓝恩赐：回蓝更快，技能更快'], ['Azure gift taken from the fallen', '夺得了对手的苍蓝恩赐'], ['Cinder gift taken from the fallen', '夺得了对手的赤焰恩赐'], ["Ashwing's wrath", '灰翼之怒'],
  ['awake', '已苏醒'], ['Dragons', '巨龙']
];
