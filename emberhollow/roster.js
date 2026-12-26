// Fifty more champions, put together from the blocks in kits.js. Names, texts, and voices are in tales.js; looks in cast.js.
import { bolt, lob, field, beam, cone, nova, dash, blink, duel, boon, aid, summon, twice, leash, orbit, trap, rewind, barrage, seekers, ricochet, fissure, rings, wall, P, strike, bless, burn, calm, grow, dist, at, angle, heroes, weakest } from './kits.js';
import * as carryKit from './kits.js';   // the carry lane takes its blocks from these three inside its own section
import * as carryFlow from './kits2.js';
import * as carryState from './kits3.js';
import * as J1 from './kits.js'; import * as J2 from './kits2.js'; import * as J3 from './kits3.js';   // the jungle lane takes its extra blocks from these
const D = (a, s) => [a, a + s, a + 2 * s, a + 3 * s, a + 4 * s], U = (a, s) => [a, a + s, a + 2 * s], L = (a, b) => [0, 1, 2, 3, 4].map(i => +(a + (b - a) * i / 4).toFixed(1)), L3 = (a, b) => [a, (a + b) / 2, b];
const BASE = {
  Fighter: [{ hp: 650, mana: 320, ad: 66, armor: 34, mr: 31, as: .7, range: 1.9, ms: 5.3 }, { hp: 104, mana: 28, ad: 4.2, armor: 4.5, mr: 1.6, as: .027 }],
  Tank: [{ hp: 700, mana: 340, ad: 63, armor: 37, mr: 32, as: .67, range: 1.8, ms: 5.2 }, { hp: 114, mana: 30, ad: 3.9, armor: 4.9, mr: 2, as: .024 }],
  Jungler: [{ hp: 650, mana: 325, ad: 64, armor: 33, mr: 31, as: .71, range: 1.8, ms: 5.4 }, { hp: 102, mana: 29, ad: 4, armor: 4.4, mr: 1.5, as: .03 }],
  Assassin: [{ hp: 610, mana: 340, ad: 66, armor: 29, mr: 31, as: .7, range: 1.7, ms: 5.4 }, { hp: 92, mana: 30, ad: 4, armor: 4.2, mr: 1.3, as: .028 }],
  Mage: [{ hp: 585, mana: 420, ad: 50, armor: 24, mr: 30, as: .66, range: 6, ms: 5.05 }, { hp: 88, mana: 34, ad: 3, armor: 4, mr: 1.2, as: .02 }],
  Artillery: [{ hp: 560, mana: 430, ad: 50, armor: 23, mr: 30, as: .64, range: 6.4, ms: 4.95 }, { hp: 84, mana: 36, ad: 3, armor: 3.8, mr: 1.2, as: .02 }],
  Marksman: [{ hp: 568, mana: 330, ad: 61, armor: 25, mr: 30, as: .7, range: 6.8, ms: 5.05 }, { hp: 89, mana: 30, ad: 3.8, armor: 4, mr: 1.2, as: .032 }],
  Support: [{ hp: 600, mana: 450, ad: 47, armor: 28, mr: 32, as: .64, range: 5.6, ms: 5.05 }, { hp: 90, mana: 38, ad: 2.8, armor: 4, mr: 1.4, as: .02 }]
};
let count = 0;
// hero(role, position, options, Q, W, E, R, passive). Icons: five in a row for every champion, seven champions on a sheet of 36
function hero(role, spot, o, ...skills) {
  const [b, g] = BASE[o.frame || role], n = count++, first = 216 + 36 * (n / 7 | 0) + n % 7 * 5, passive = skills.pop();
  skills.forEach((s, i) => { s.key = 'QWER'[i]; s.icon = first + 1 + i; }); passive.icon = first;
  return { role, spot, style: o.style, color: o.color, ranged: !!o.ranged, difficulty: o.hard || 2, base: { ...b, ap: 0, ...(o.base || {}) }, grow: { ...g, ...(o.grow || {}) }, beastBonus: spot === 'jungle' ? .38 : undefined, skills, passive, resource: o.resource };
}
// ================================================================ The middle lane: what its ten champions need beyond the blocks
// M1, M2 and M3 are kits.js, kits2.js and kits3.js as a whole, under names of their own. Everything here is named after the champion it is for.
import * as M1 from './kits.js';
import * as M2 from './kits2.js';
import * as M3 from './kits3.js';
const midNear = (g, u, p, r) => g.enemies({ team: u.team, x: p.x, z: p.z }, r);
// calla: Scorch, up to three. The wall leaves one every second and a half, not on every tick; the computer keeps the pillar for a burst
const SCORCH = { name: 'scorch', max: 3, s: 6 };
const callaWall = (g, u, t) => { if ((t.scorchAt || 0) <= g.time) { t.scorchAt = g.time + 1.5; M3.mark(g, u, t, 'scorch', SCORCH); } };
const callaPillar = s => ({ ...s, ai: (g, u, t) => t.kind !== 'hero' || M3.marks(g, t, 'scorch') >= 2 || u.cds[0] > g.time + 1.2 || t.hp < t.maxHp * .3 || g.blocked(u, t, .8) ? s.ai(g, u, t) : null });
// aeris: who is in the air; a gust keeps them there; the tempest drags toward its eye; the glide leaves a wall of wind where it began
const aerisAloft = (g, t) => t.stunned > g.time && t.tossed !== undefined && g.time - t.tossed < 2.5;
const aerisJuggle = s => (g, u, t) => { if (aerisAloft(g, t)) g.lift(t, t.stunned - g.time + s); };
const aerisDrag = step => (g, u, t) => { const c = u.flow && u.flow.channel, d = c ? dist(t, c.p) : 0; if (d > 1) g.pull(t, c.p, d - step); };
function aerisGlide(o) {
  const wind = M3.screen({ shape: 'line', width: o.wall, gap: 0, lasts: o.lasts }), heading = (g, u) => g.shots.find(s => s.team !== u.team && s.team < 2 && s.line && s.src.kind === 'hero' && (u.x - s.x) * s.dx + (u.z - s.z) * s.dz > 1.5 && (u.x - s.x) * s.dx + (u.z - s.z) * s.dz < 9 && Math.abs((u.x - s.x) * s.dz - (u.z - s.z) * s.dx) < s.r + .8);
  return { ...M2.after(dash(o), (g, u, p, k) => wind.cast(g, u, p, k)), lasts: o.lasts, aid: (g, u, f) => { const s = f === u && u.hp < u.maxHp * .6 && heading(g, u); return s ? { x: u.x + s.dx * o.range, z: u.z + s.dz * o.range } : null; } };   // the computer rides away from a shot, and the wall takes it
}
// morwen: her skeletons leap at the first champion a spear finds; bones make them stronger and more; a champion that fell close by rises as a shade; the pact keeps a friend from dying
const morwenSic = (g, u, t) => { if (t.kind !== 'hero' || u.sicAt === u.castAt) return; u.sicAt = u.castAt; for (const m of g.units) if (m.alive && m.pet === u && dist(m, t) < 12) { m.aim = t; m.check = g.time + 2.5; if (!m.still && dist(m, t) > m.range + t.r + .8) g.dash(m, t, { range: dist(m, t) - m.range - t.r, speed: 20 }); } };
const morwenBones = (g, u, o) => { const n = M3.stacks(u, 'bones'); for (const m of g.units) if (m.pet === u && m.born === g.time && !m.boned) { m.boned = true; m.maxHp += n * o.hp; m.hp = m.maxHp; m.ad += n * o.hit; } };
const morwenShade = (g, u, d, o) => { const c = g.pet(u, 'clone', d, { maxHp: d.maxHp * o.hp, ad: d.ad * o.deal, range: d.range, as: d.as, ms: d.ms, armor: d.armor, mr: d.mr, r: d.r, lasts: o.lasts, gold: 0, xp: 0 }); Object.assign(c, { clone: true, shade: d, champion: d.champion, name: d.name, look: d.look, fools: new Set() }); g.fx('clone', { unit: c, of: d }); g.fx('ring', { x: c.x, z: c.z, r: 1.6, color: 0x9a7ad8 }); return c; };
function morwenRaise(o) {
  const tiers = [0, ...o.more].map((need, i) => [need, summon({ ...o, n: o.n + i })]), pick = u => tiers.filter(q => M3.stacks(u, 'bones') >= q[0]).pop()[1];
  const grave = (g, u, p, r) => g.heroes.filter(h => !h.alive && h.team !== u.team && g.time - h.diedAt < o.shade.s && h.risen !== h.diedAt && dist(h, p) < r).sort((a, b) => dist(a, p) - dist(b, p))[0];
  return { ...tiers[0][1], nums: [['damage', o.hit, { ap: o.ap }]], cast(g, u, p, k) { pick(u).cast.call(this, g, u, p, k); morwenBones(g, u, o.bone); const d = grave(g, u, p, o.shade.r); if (d) { d.risen = d.diedAt; morwenShade(g, u, d, o.shade); } },
    ai(g, u, t) { const d = grave(g, u, u, o.range + o.shade.r - 1); return d && dist(u, t) < 12 ? { x: d.x, z: d.z } : dist(u, t) < o.sight && (t.kind === 'hero' || t.kind === 'beast' || u.mana > u.maxMana * .7) ? t : null; } };   // the computer raises them toward an enemy it sees, and at a grave when there is one
}
function morwenPact(o) {
  const army = summon(o), danger = (g, f) => f.hp < f.maxHp * o.when && g.time - (f.hitAt || -9) < 1.5;
  return { ...army, nums: [['damage', o.hit, { ap: o.ap }]], cast(g, u, p, k) { const f = g.friends(u, o.range + 1).sort((a, b) => dist(a, p) - dist(b, p))[0] || u; g.fx('tether', { from: u, to: f, color: o.color }); bless(g, u, f, k, o.give); army.cast.call(this, g, u, f, k); morwenBones(g, u, o.bone); },
    ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 8 && (danger(g, u) || (M1.worthy(g, u, t, o) && g.time - u.lastFight < 2)) ? u : null, aid: (g, u, f) => danger(g, f) && dist(u, f) < o.range ? f : null };
}
// tock: a bomb that flies to the pointer and sticks to the first enemy on its way, or lies where it lands. It bursts after o.fuse seconds; a second press bursts it at once, for o.early of the damage
function tockBomb(o) {
  const speed = o.speed || 20, spot = b => b.on && b.on.alive ? b.on : b;
  const burst = (g, u, b, late) => {
    if (!b || b.done) return false; b.done = true; if (b.shot) b.shot.done = true; if (b.zone && !late) { b.zone.done = true; g.fx('fade', { zone: b.zone }); }
    if (late) { const open = u.again && u.again[b.i]; if (open) { u.again[b.i] = null; u.cds[b.i] = Math.max(u.cds[b.i], open.cd); } }
    const c = spot(b); g.fx('slam', { x: c.x, z: c.z, r: o.radius, color: o.color }); for (const t of midNear(g, u, c, o.radius)) strike(g, u, t, b.k, o.e, late ? 1 : o.early); return true;
  };
  const toss = M1.make(o, { aim: 'point', range: o.range, radius: o.radius, cast(g, u, p, k) {
    const b = u.bomb = { k, i: 'QWER'.indexOf(this.key), x: u.x, z: u.z }, lie = q => { b.shot = null; b.x = q.x; b.z = q.z; b.zone = g.zone(u, q, { r: o.radius, delay: o.fuse, look: o.look, fire: () => {} }); g.later(o.fuse, () => burst(g, u, b, true)); };
    const ride = () => { if (b.done) return; if (b.on.alive) { b.x = b.zone.x = b.on.x; b.z = b.zone.z = b.on.z; } g.later(0, ride); };
    b.shot = M3.launch(g, u, u, angle(u, p), { speed, range: Math.max(1, Math.min(o.range, dist(u, p)) - .7), r: o.width || .7, look: o.look, hit: t => { b.on = t; lie(t); ride(); } }); b.shot.end = s => { if (!b.on && !b.done) lie(s); };
  }, ai: (g, u, t) => M1.worthy(g, u, t, o) && dist(u, t) < o.range * .95 ? M1.lead(u, t, speed) : null });
  return twice(toss, { nums: [], cast(g, u) { return burst(g, u, u.bomb, false) && undefined; },   // the computer bursts it early when it lies on the ground or sits on a troop beside a champion, or when the burst would finish somebody
    ai: (g, u) => { const b = u.bomb; if (!b || b.done || b.shot) return null; const near = midNear(g, u, spot(b), o.radius * .9).filter(t => t.kind === 'hero'); return near.length && (!b.on || b.on.kind !== 'hero' || near.some(h => h.hp < h.maxHp * .15)) ? u : null; } }, o.range / speed + o.fuse + .3);
}
const tockRewind = s => ({ ...s, cast(g, u, p, k) { return !u.human && u.flee > g.time ? false : s.cast.call(this, g, u, p, k); } });   // a computer that runs away does not mark the spot it runs from: it would be pulled back to it
const tockMoment = (s, r) => ({ ...s, ai: (g, u, t) => M1.worthy(g, u, t, { big: true }) && dist(u, t) < r ? u : null });   // the computer stops time for an enemy four meters away, not only for one beside it
const tockEcho = (s, part) => ({ spell(g, u, t, n) { if (t.kind === 'hero' && n > 1) g.later(s, () => { if (t.alive) { g.fx('ring', { x: t.x, z: t.z, r: 1, color: 0xe8c060 }); g.flat(u, t, n * part); } }); } });
// nihil: two orbs that swing out and meet at the pointer; ground that drags toward the middle of the well; Mass from hits on champions, spent by the rift, which is wider the longer it was held
const nihilOrbs = o => { const a = M3.shot(o), b = M3.shot({ ...o, curve: -o.curve }); return { ...a, cast(g, u, p, k) { a.cast.call(this, g, u, p, k); b.cast.call(this, g, u, p, k); }, ai: (g, u, t) => M1.worthy(g, u, t, o) && dist(u, t) < o.range * .92 ? M1.lead(u, t, (o.speed + o.gain.speed) / 2) : null }; };
const nihilPull = step => (g, u, t) => { const c = u.well, d = c ? dist(t, c) : 0; if (d > .7) g.pull(t, c, step ? Math.max(.6, d - step) : .6); };
const nihilHas = (g, u) => u.massUntil > g.time ? u.mass || 0 : 0;
const nihilMass = (max, s) => ({ spell(g, u, t) { if (t.kind !== 'hero' || (u.massAt || 0) > g.time) return; u.massAt = g.time + .4; u.count = u.mass = Math.min(max, nihilHas(g, u) + 1); u.massUntil = g.time + s; }, tick(g, u) { if (u.mass && !nihilHas(g, u)) u.count = u.mass = 0; }, count: nihilHas });
const nihilRift = o => (range, x, f) => { const radius = o.radius[0] + (o.radius[1] - o.radius[0]) * f, open = y => lob({ ...o, range, radius, center: true, e: M2.scaled(o.e, y) }); return { ...open(x), cast(g, u, p, k) { const n = nihilHas(g, u); u.count = u.mass = 0; return open(x * (1 + o.mass * n)).cast.call(this, g, u, p, k); } }; };
// sirocco: a blast, and one more from his double at the same spot; a far hit on a champion gives part of the cooldown back; the double is put to one side, for a crossfire
const siroccoBlast = o => (range, x) => M2.after(bolt({ ...o, range, e: { ...M2.scaled(o.e, x), then: (g, u, t) => { const left = u.cds[0] - g.time; if (t.kind === 'hero' && dist(u, t) > o.far && left > 0) u.cds[0] -= left * o.back; } } }),
  (g, u, p, k) => { const c = u.double; if (c && c.alive) M3.launch(g, u, c, angle(c, p), { speed: o.speed, range, r: o.width, look: o.look, hit: t => strike(g, u, t, k, M2.scaled(o.e, x * o.twin)) }); });
const siroccoDouble = o => ({ ...M3.decoy(o), ai: (g, u, t) => { if (t.kind !== 'hero' || dist(u, t) > 13 || (u.double && u.double.alive)) return null; const a = angle(u, t) + (u.id % 2 ? 1.2 : -1.2); return { x: u.x + Math.cos(a) * 4.5, z: u.z + Math.sin(a) * 4.5 }; } });
// iola: whoever her abilities hit is seen by her whole team; the light is thrown at prey as well as at whoever hides
const iolaSeen = s => ({ spell(g, u, t) { if (t.kind === 'hero') { t.evident = { team: u.team, until: g.time + s }; M3.reveal(g, u.team, t, s); } } });
const iolaLight = o => { const s = M3.flare(o); return { ...s, ai: (g, u, t) => s.ai(g, u) || (t.kind === 'hero' && dist(u, t) < o.range + 1 ? M1.lead(u, t, 14) : null) }; };
// drusk: every ability hit leaves Plague, once a second for each enemy; it bites every half second for each mark, feeds him, and passes on when its bearer dies
const PLAGUE = { name: 'plague', max: 5, s: 6, spread: 4 };
const druskPlague = o => ({ spell(g, u, t) { if ((t.sickAt || 0) <= g.time) { t.sickAt = g.time + .9; M3.mark(g, u, t, 'plague', PLAGUE); } },
  tick(g, u) { for (const t of g.units) { const n = t.alive && t.tags && t.tags.plague && t.tags.plague.by === u ? M3.marks(g, t, 'plague') : 0; if (!n) continue; const hp = t.hp; g.extra(u, t, n * (o.n + u.level * o.level + u.ap * o.ap), 'magic'); g.mend(u, u, Math.max(0, hp - Math.max(0, t.hp)) * (t.kind === 'hero' ? o.feed : o.feed * .4)); } } });
const druskCloud = (g, u, t) => u.hp > u.maxHp * .4 && dist(u, t) < 4.5 && (t.kind === 'hero' || midNear(g, u, u, 3.2).length > 2);   // the computer switches the cloud on beside a champion or in the middle of a wave, while it has the blood for it
// kiri: Petals, one on each enemy. An attack cuts it off for more damage, Wind Step uses it up to come for nothing
const PETAL = { name: 'petal', max: 1, s: 5 };
// velvet: what her fingers lift
const velvetLift = n => (g, u, t) => { if (t.kind === 'hero') { u.gold += n; g.fx('gold', { unit: u, x: t.x, z: t.z, amount: n }); } };
const magic = 'magic', real = 'true';

// ---------------------------------------------------------------- Top lane: what its ten champions need beyond the blocks
import { make, lead, worthy } from './kits.js';
import { hold, forms, channel, combo, toggle, shell, after, scaled, heat } from './kits2.js';
import { charge, counter, link, pillars, flare, ward, raise, light, reach, mark, consume, gain, stacks, toss, hold as grip, release as drop, P3, join, plus } from './kits3.js';
// aldric. Oath marks: every ability hit puts one, the third bursts and heals him (troops and beasts: half the burst, a sixth of the heal)
const oath = e => ({ ...e, tag: { name: 'oath', max: 3, s: 6 }, pop: { tag: 'oath', at: 3, color: 0xc8d0dc, e: { then(g, u, t) { const hero = t.kind === 'hero'; g.extra(u, t, (25 + u.level * 7 + u.ad * .25) * (hero ? 1 : .5), 'physical'); g.mend(u, u, (25 + u.level * 6 + u.maxHp * .04) * (hero ? 1 : .15)); g.fx('passive', { unit: u, color: 0xc8d0dc }); } } } });
// brakka. Would a rush of this length from u at t end under an enemy tower? The computer does not carry anybody there
const dive = (g, u, t, range) => { const a = angle(u, t), x = u.x + Math.cos(a) * range, z = u.z + Math.sin(a) * range; return g.solids.some(o => o.alive && o.kind === 'tower' && o.team !== u.team && Math.hypot(o.x - x, o.z - z) < o.range + 1.5); };
// A leap whose middle hits harder: land { r, …e } strikes everybody there, core { r, …e } those in the middle as well
const pounce = o => plus(make(o, { aim: 'point', range: o.range, radius: o.land.r, jump: true, cast(g, u, p, k) {
  const d = Math.max(.5, Math.min(o.range, dist(u, p))), s = o.s ?? .6; bless(g, u, u, k, o.self);
  for (const r of [o.land.r, o.core.r]) g.zone(u, p, { r, delay: s, look: o.look, fire: () => {} });   // the warning shows the rim and the sweet spot
  g.dash(u, p, { range: d, speed: d / s, leap: true, land: () => { g.fx('slam', { x: u.x, z: u.z, r: o.land.r, color: o.color }); for (const t of g.enemies(u, o.land.r)) { const mid = dist(u, t) < o.core.r + t.r * .6; strike(g, u, t, k, o.land); if (mid) strike(g, u, t, k, o.core); } } });
}, ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.range + 1 ? lead(u, t, 9) : null }), o.core);
// ysra. Chill: at three the enemy is frozen (a champion: and she gains a shield); a thawed enemy cannot be chilled again for five seconds
function chill(g, u, t) {
  if (!t.alive || t.solid || t.boss || (t.thaw || 0) > g.time || mark(g, u, t, 'chill', { max: 3, s: 5 }) < 3) return;
  consume(g, t, 'chill'); t.thaw = g.time + 5; g.stun(t, 1.25); g.extra(u, t, 30 + u.level * 8, magic); if (t.kind === 'hero') g.shield(u, 30 + u.level * 8 + u.maxHp * .05, 3); g.fx('slam', { x: t.x, z: t.z, r: 1.4, color: 0x8fd4ff });
}
const icy = e => ({ ...e, then: (g, u, t) => chill(g, u, t) });
// The avalanche of kits.js; behind every stretch a ridge of ice stays for a while and blocks the way
function avalanche(o) {
  const f = fissure(o), step = (o.range - o.start) / (o.n - 1), R = o.ridge;
  return { ...f, cast(g, u, p, k) {
    const a = angle(u, p), c = Math.cos(a), s = Math.sin(a), x = u.x, z = u.z; f.cast.call(this, g, u, p, k);
    for (let i = 0; i < o.n; i++) g.later((o.delay ?? .5) + i * (o.step ?? .22) + .05, () => { const d = o.start + step * i; raise(g, u, [x + c * (d - step / 2), z + s * (d - step / 2), x + c * (d + step / 2), z + s * (d + step / 2), R.r], R.s, { look: o.look }); });
  } };
}
// One more condition for the computer
const when = (skill, ok) => ({ ...skill, ai(g, u, t, x) { return ok(g, u, t) ? skill.ai.call(this, g, u, t, x) : null; } });
// dorn. Quench: all the heat goes into a shield
const quench = o => ({ aim: 'self', range: 0, cd: o.cd, cost: 0, nums: [['shield', o.n, { maxHp: o.hp }]],
  cast(g, u, p, k) { const F = u.flow, h = F ? F.heat : 0; if (F && F.hot > g.time) return false; heat(g, u, -h); g.shield(u, at(o.n, k) + u.maxHp * o.hp + h * at(o.per, k), o.s); g.fx('ring', { x: u.x, z: u.z, r: 2, color: 0x9ad8ff }); },
  ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 6 && u.flow && u.flow.heat >= 40 && u.hp < u.maxHp * .65 && g.time - (u.hitAt || -9) < 1.5 ? u : null });
// kessa. A thrust through everybody in a line: whoever is caught by the last tip.r meters of it is struck with tip instead of e
const thrust = o => plus(make(o, { aim: 'line', range: o.range, width: o.width, cast(g, u, p, k) {
  const a = angle(u, p), from = { x: u.x, z: u.z };
  g.shoot(u, { x: u.x + Math.cos(a) * 5, z: u.z + Math.sin(a) * 5 }, { speed: o.speed, range: o.range, r: o.width, look: 'lunge', pierce: true, hit: t => { const far = dist(from, t) > o.range - o.tip.r; strike(g, u, t, k, far ? o.tip : o.e); if (far) g.fx('slash', { x: t.x, z: t.z, a, r: 1.4, color: o.color }); } });
}, ai(g, u, t) { const d = dist(u, t), i = 'QWER'.indexOf(this.key); return d < o.range * .95 && (d > o.range - o.tip.r + .15 || t.kind !== 'hero' || t.hp < t.maxHp * .3 || g.time - u.cds[i] > 1.5) ? lead(u, t, o.speed) : null; } }), o.tip);   // waits a moment for the far end
// Impale: leaps at an enemy champion, takes it on the spear and carries it; the second cast throws it at the pointer
function impale(o) {
  const s = o.s ?? 1.5, far = o.far ?? 6;
  const grab = make(o, { aim: 'point', range: Math.max(o.range, far), needs: true, jump: true, cast(g, u, p, k) {
    const t = g.champion(u, p, o.range + 2.5); if (!t || dist(u, t) > o.range + 1.5 || t.egg) return false;
    g.dash(u, t, { range: Math.max(.5, dist(u, t) - 1.3), speed: 30, leap: true, land: () => { if (!t.alive || dist(u, t) > 3.2) return; g.fx('slash', { x: t.x, z: t.z, a: u.face, r: 1.6, color: o.color }); strike(g, u, t, k, o.e); if (!t.alive || t.boss) return; u.load = grip(g, u, t, s, { front: u.r + t.r + .1 }); g.fx('grab', { unit: t, by: u }); } });
  }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < o.range + .5 ? t : null });
  const fling = { nums: [], cast(g, u, p, k) { const c = u.load; if (!c || c.off) return false; const t = c.t, a = angle(u, p), d = Math.max(1.5, Math.min(far, dist(u, p))); drop(g, c); toss(g, u, t, { x: u.x + Math.cos(a) * d, z: u.z + Math.sin(a) * d }, k, o); },
    ai: (g, u) => { if (!u.load || u.load.off) return null; const b = g.base(u.team), a = angle(u, b); return { x: u.x + Math.cos(a) * far, z: u.z + Math.sin(a) * far }; } };   // toward home, where the friends are
  return plus(twice(grab, fling, s + .4), o.land);
}
// torvald. A beam for as long as he stands: it turns to wherever he faces, by at most turn radians a second
const lamp = o => channel({ ...o, move: .08, tick(g, u, p, k, n, st) {
  const d = Math.atan2(Math.sin(u.face - st.a), Math.cos(u.face - st.a)), most = o.turn * (o.every ?? .5); st.a += Math.max(-most, Math.min(most, d));
  g.beam(u, { x: u.x + Math.cos(st.a) * 5, z: u.z + Math.sin(st.a) * 5 }, { range: o.range, r: o.width, delay: .1, fire: t => strike(g, u, t, k, o.e) });
} });
// torvald, hilde. A link to a teammate; with nobody in reach the caster gets alone every half second instead
function tether(o) {
  const L = link({ ...o, to: 'ally' }), n = Math.round(o.s * 2);
  return { ...L, cast(g, u, p, k) { if (L.cast.call(this, g, u, p, k) !== false) return; g.fx('ring', { x: u.x, z: u.z, r: 1.8, color: o.color }); for (let i = 0; i < n; i++) g.later(i * .5, () => { if (u.alive) bless(g, u, u, k, o.alone); }); },
    ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 6 && g.time - (u.hitAt || -9) < 1.5 && u.hp < u.maxHp * (o.when ?? .9) ? u : null };
}
// mogg, ferrox. When the computer switches a toggle off again
const offWhen = (T, ai) => { T.parts[0].ai = ai; return T; };
// mogg. Meals make him bigger for good
const meal = (g, u, n) => gain(g, u, 'meals', n, { stat: true, max: 50 });
// hilde. Last Light: she, or the teammate she is bonded with, falls low: both are shielded
function lastLight(g, u) {
  if ((u.lastLight || 0) > g.time || !u.alive) return; const pal = g.heroes.find(h => h.alive && h.shared && h.shared.by === u && h.shared.until > g.time), low = h => h && h.hp < h.maxHp * .3; if (!low(u) && !low(pal)) return;
  u.lastLight = g.time + 45; for (const f of pal ? [u, pal] : [u]) { g.shield(f, u.maxHp * .15, 4); g.fx('ring', { x: f.x, z: f.z, r: 2, color: 0xffe9a8 }); }
}
// ferrox. Overdrive: while on it burns everybody around; switched off it bursts with vent — in full only if it ran for vent.after seconds, else at half and without the stun
function overdrive(o) {
  const V = o.vent, T = plus(toggle({ ...o, on: (g, u, k) => { u.drive = { since: g.time, k }; }, off(g, u, why) {
    const d = u.drive; u.drive = null; if (!d || why === 'death' || !u.alive) return; const full = g.time - d.since >= V.after; g.fx('slam', { x: u.x, z: u.z, r: V.r, color: o.color });
    for (const t of g.enemies(u, V.r)) strike(g, u, t, d.k, full ? V : { dmg: V.dmg, hp: V.hp, type: V.type }, full ? 1 : .5);
  }, when: (g, u, t) => t.kind === 'hero' && dist(u, t) < o.radius + 1 && u.mana > u.maxMana * .25 }), V);
  return offWhen(T, (g, u, t) => { const d = u.drive; return d && (g.time - d.since >= V.after + .2 && t.kind === 'hero' && dist(u, t) < V.r - .5 || u.mana < u.maxMana * .08) ? u : null; });   // the computer lets it run its two seconds, then bursts it on somebody
}
// sable. The ultimate is the same under both masks
const thousand = duel({ key: 'R', cd: L3(90, 65), cost: 80, range: 6.5, to: 'blink', hits: 5, gap: .2, e: { dmg: U(200, 150), ad: 1.2 }, self: { ghost: 1 } });

export const ROSTER = {
  // ---------------------------------------------------------------- Top
  aldric: hero('Fighter', 'top', { color: 0xc8d0dc, hard: 2 },
    combo([cone({ cd: L(8, 6), cost: 35, range: 3.3, cone: 1.1, e: oath({ dmg: D(30, 13), ad: .35 }) }), cone({ range: 3.3, cone: 1.1, e: oath({ dmg: D(30, 13), ad: .35 }) }), cone({ range: 3.7, cone: .5, e: oath({ dmg: D(45, 20), ad: .5, lift: .7 }) })], 3.5),
    counter({ cd: L(16, 12), cost: 40, s: 1.5, basic: 'all', reach: 4, e: oath({ dmg: D(40, 20), ad: .4, slow: [.3, 1.5] }), self: { shield: { n: D(50, 25), hp: .05, s: 2.5 } } }),
    dash({ cd: L(13, 9), cost: 40, range: 6, stop: true, e: oath({ dmg: D(50, 25), ad: .5, slow: [.4, 1.5] }) }),
    duel({ key: 'R', cd: L3(95, 70), cost: 80, range: 3.2, finish: .5, reset: 4, e: { dmg: U(150, 125), ad: .6, type: real, missing: 1 } }),
    {}),
  brakka: hero('Tank', 'top', { color: 0x9a7a5a, hard: 2 },
    cone({ cd: L(9, 7), cost: 35, range: 2.8, cone: .8, e: { dmg: D(60, 30), ad: .5, lift: .7 } }),
    hold({ cd: L(14, 10), cost: 45, max: 1.2, range: [4, 9], power: [.7, 1.3], wait: .15, then(range, x, f) {   // let go early if the rush would end at a wall
      const s = charge({ range, champions: true, e: scaled({ dmg: D(50, 25), hp: .03 }, x), pin: { dmg: D(40, 20), hp: .02, stun: 1 + f * .5 }, end: { slow: [.4, 1.5] } });
      return { ...s, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < range * .9 && !dive(g, u, t, range) && (f >= .6 || reach(g, u, angle(u, t), range, u.r * .8)[1]) ? lead(u, t, 20) : null }; } }),
    rings({ cd: L(12, 9), cost: 40, inner: 2.6, radius: 4.4, e: { dmg: D(50, 22), hp: .025, type: magic, slow: [.35, 2] }, land: { dmg: D(30, 14), hp: .015, type: magic, slow: [.5, 1.5] }, self: { buff: { armor: D(15, 5), mr: D(15, 5), s: 3 } } }),
    pounce({ cd: L3(100, 80), cost: 80, big: true, range: 7.5, s: .6, self: { cleanse: true, buff: { armor: U(40, 20), mr: U(40, 20), s: 5 }, heal: { n: U(80, 60), lost: .1 } }, land: { r: 4, dmg: U(80, 50), hp: .03, type: magic, slow: [.4, 2] }, core: { r: 1.7, dmg: U(60, 40), hp: .02, type: magic, lift: 1 } }),
    P.after((g, u) => bless(g, u, u, 1, { next: { n: 1, s: 5, dash: 3, dmg: { n: [15 + u.level * 4 + u.maxHp * .02] }, e: { then: (g, u) => g.mend(u, u, u.maxHp * .02) } } }))),
  ysra: hero('Tank', 'top', { color: 0x8fd4ff },
    bolt({ cd: L(8, 6), cost: 40, range: 8.5, pierce: true, e: icy({ dmg: D(60, 30), hp: .03, type: magic, slow: [.35, 1.5] }) }),
    pillars({ cd: L(18, 14), cost: 55, range: 7, length: 6, thick: .7, lasts: 3.5, e: icy({ dmg: D(40, 20), hp: .02, type: magic }) }),
    dash({ cd: L(14, 10), cost: 45, range: 6.5, stop: true, e: icy({ dmg: D(50, 25), hp: .03, type: magic, slow: [.4, 1.5] }) }),
    avalanche({ cd: L3(110, 85), cost: 100, big: true, range: 13, start: 2.5, n: 6, radius: 2.2, delay: .55, step: .2, ridge: { r: .8, s: 3 }, e: { dmg: U(120, 75), hp: .035, type: magic, stun: [1, 1.25, 1.5] } }),
    { hit: (g, u, t) => chill(g, u, t) }),
  dorn: hero('Fighter', 'top', { color: 0xff7a2a, hard: 3, resource: { kind: 'heat', cool: 4, calm: 3, hot: 4, as: .6, dmg: 12, per: 4, ap: 0 } },
    hold({ cd: L(7, 5), cost: 45, max: 1, slow: .15, range: [3, 4.4], power: [.7, 1.7], wait: .3, then(range, x, f) {   // the computer lets go at 70%, at once if the enemy is about to walk out of it, and waits for the full swing on an enemy that is close or cannot move
      const s = cone({ range, cone: 1, e: { ...scaled({ dmg: D(65, 30), ad: .7 }, x), burn: D(20, 10), burnAd: .1, ...(f >= .99 ? { lift: .75 } : {}) } }), ai = s.ai;
      return { ...s, ai: (g, u, t) => { const p = ai(g, u, t), sure = t.stunned > g.time + .2 || t.rooted > g.time + .2 || dist(u, t) < 2.9; return p && (f >= .99 || (f >= .7 && !sure) || dist(u, t) > range * .7 || t.hp < t.maxHp * .2) ? p : null; } }; } }),
    quench({ cd: L(14, 10), n: D(50, 25), hp: .05, per: D(1, .25), s: 4 }),
    dash({ cd: L(13, 9), cost: 35, range: 6.5, leap: true, land: { r: 2.4, dmg: D(60, 30), ad: .5, slow: [.35, 1.5] } }),
    when(field({ cd: L3(100, 80), cost: 100, big: true, follow: true, radius: 3.6, lasts: 6, e: { dmg: U(28, 16), ad: .12, type: magic }, self: { buff: { armor: 30, mr: 30, s: 6 } }, end: { dmg: U(120, 80), ad: .5, type: magic } }), (g, u) => u.flow.heat >= 50 || (u.cds[0] > g.time + 1 && u.cds[2] > g.time + 1)),   // it locks the other keys: hammer and leap first
    { hit(g, u, t) { if (!u.flow || u.flow.hot <= g.time) return; g.fx('slam', { x: t.x, z: t.z, r: 2, color: 0xff7a2a }); for (const e of g.enemies({ ...u, x: t.x, z: t.z }, 2)) if (e !== t) g.extra(u, e, 12 + u.level * 4, magic); },
      tick(g, u) { if (!u.flow || u.flow.hot <= g.time) return; u.buffs = u.buffs.filter(b => b.of !== 'glow'); u.buffs.push({ of: 'glow', until: g.time + .9, armor: 12 + u.level, mr: 12 + u.level, ms: .12 }); g.stats(u); } }),   // glowing hot: tougher and quicker
  kessa: hero('Fighter', 'top', { color: 0x6fbf7a, base: { range: 2.5 } },
    thrust({ cd: L(6, 4), cost: 25, range: 5.4, width: .7, speed: 34, color: 0x6fbf7a, e: { dmg: D(50, 24), ad: .7 }, tip: { r: 2.2, dmg: D(68, 32), ad: .95, slow: [.3, 1] } }),
    twice(dash({ cd: L(14, 10), cost: 40, range: 5, leap: true, land: { r: 2, dmg: D(40, 20), ad: .3, slow: [.3, 1] } }), { cast(g, u, p, k, open) { g.dash(u, open, { range: 12, speed: 26, leap: true }); }, ai: (g, u) => u.hp < u.maxHp * .45 ? u : null }, 3),
    plus(cone({ cd: L(10, 8), cost: 35, range: 3.8, cone: 1.2, e: { dmg: D(55, 25), ad: .6, slow: [.4, 1.5], push: 1.8 }, self: { next: { n: 1, s: 4, range: 2.2, reset: true, dmg: { n: D(15, 10), ad: .2 } } } }), { dmg: D(15, 10), ad: .2 }),
    impale({ cd: L3(100, 75), cost: 80, range: 6, s: 1, far: 6, color: 0x6fbf7a, e: { dmg: U(100, 65), ad: .55 }, land: { r: 2.2, dmg: U(60, 40), ad: .35, slow: [.4, 1.5] } }),
    P.more((g, u, t, basic) => basic && dist(u, t) > 2.8 ? 1.12 : 1)),
  torvald: hero('Tank', 'top', { color: 0xffd76a },
    lamp({ cd: L(11, 9), cost: 40, range: 7.5, width: 1.1, s: 2.5, every: .5, first: .25, turn: 1, e: { dmg: D(24, 11), hp: .01, type: magic, blind: .8, mark: 4, reveal: 2 } }),
    tether({ cd: L(16, 13), cost: 55, range: 7, reach: 10, s: 5, color: 0xffd76a, give: { shield: { n: D(14, 6), hp: .006, s: 1.5 } }, each: { shield: { n: D(14, 6), hp: .006, s: 1.5 } }, alone: { shield: { n: D(14, 6), hp: .006, s: 1.5 } }, both: { ms: .12 } }),
    { ...flare({ cd: L(16, 12), cost: 45, range: 10, radius: 3.5, lasts: 5, e: { dmg: D(10, 5), hp: .0025, type: magic, slow: [.3, .7], mark: 4 } }), ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 10 ? lead(u, t, 14) : null },
    after(shell({ cd: L3(120, 95), cost: 100, radius: 4.5, delay: 1.4, e: { dmg: U(150, 100), hp: .04, type: magic, stun: [1, 1.25, 1.5], mark: 4, reveal: 3 }, ally: { shield: { n: U(100, 70), hp: .05, s: 4 } } }), (g, u, p) => light(g, u.team, p, 4.5, 4)),
    P.tick((g, u) => { for (const f of g.friends(u, 6)) if (f !== u) { f.buffs = f.buffs.filter(b => b.of !== 'watch'); f.buffs.push({ of: 'watch', until: g.time + .9, armor: 6 + u.level * .5, mr: 6 + u.level * .5 }); g.stats(f); } })),
  mogg: hero('Fighter', 'top', { color: 0x7aa85a, hard: 1 },
    cone({ cd: L(6.5, 4.5), cost: 30, range: 3.2, cone: 1, e: { dmg: D(65, 30), ad: .7, slow: [.35, 1.5] } }),
    duel({ key: 'W', cd: L(12, 8), cost: 35, range: 2.6, flip: true, e: { dmg: D(50, 25), hp: .03, leech: 1, then: (g, u, t) => { if (t.kind === 'hero') meal(g, u, 1); } } }),
    offWhen(toggle({ cd: 2, cost: 0, drain: D(10, 2), radius: 3.2, look: 'puddle', color: 0x7aa85a, e: { dmg: D(7, 3), hp: .0022, type: magic, then: (g, u, t) => { t.wound = Math.max(t.wound || 0, g.time + 1.5); } }, when: (g, u, t) => t.kind === 'hero' && dist(u, t) < 4.4 && u.mana > u.maxMana * .3 }), (g, u) => u.mana < u.maxMana * .12 ? u : null),
    boon({ cd: L3(100, 80), cost: 80, big: true, self: { big: 8, buff: { as: U(.4, .15), ms: .15, regen: U(18, 10), ad: U(20, 15), s: 8 } } }),
    join({ start(g, u) { (u.stacks ||= {}).meals ||= 0; u.count = 0; }, takedown: (g, u) => meal(g, u, 3), slay(g, u, t) { if ((t.kind === 'beast' && t.maxHp >= 1000) || t.type === 'cannon' || t.type === 'super') meal(g, u, 2); }, stats: (g, u) => [{ hp: stacks(u, 'meals') * 9, regen: stacks(u, 'meals') * .18 }] }, P3.cheat({ cd: 150, egg: { s: 4, hp: .4, back: .35 } }))),
  sable: hero('Fighter', 'top', { color: 0xb04ad0, style: 'blades', hard: 3, base: { ms: 5.45 } },
    ...forms(
      [twice(dash({ cd: L(7, 5), cost: 25, range: 4.2, through: true, min: 1.2, e: { dmg: D(50, 22), ad: .6 } }), { ...dash({ cd: L(7, 5), cost: 25, range: 4.2, through: true, min: 1.2, e: { dmg: D(50, 22), ad: .6 } }), nums: [] }, 3),
        boon({ cd: L(15, 11), cost: 35, self: { ghost: .6, buff: { ms: .3, s: 1.5 }, empower: { n: D(25, 15), ad: .25 } } }), thousand],
      [cone({ cd: L(8, 6), cost: 30, range: 3, cone: .6, e: { dmg: D(45, 20), ad: .55, missing: .5, slow: [.3, 1.5] } }),
        { ...counter({ cd: L(15, 11), cost: 35, s: 1, basic: 'next', spell: 'first', reach: 4, refund: .5, e: { dmg: D(45, 22), ad: .5, stun: [.75, .8, .85, .9, 1] } }), ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < t.range + t.r + 1 && t.cool - g.time < .35 && g.time - (u.hitAt || -9) < 2.5 ? u : null }, thousand],   // the computer parries when the next blow is about to come
      { key: 'E', cd: L(8, 4), stats: [{ as: .2 }, { drill: .15, steal: .05 }], enter: [{ buff: { ms: D(.2, .03), s: 1.5 } }, { empower: { n: D(10, 8), ad: .1 } }], reset: true, names: ['Swift', 'Cruel'], color: 0xb04ad0, then(g, u) { u.third = 2; },
        ai(g, u, t) { const F = u.flow, own = [0, 1].filter(i => u.ranks[i]); return t.kind === 'hero' && dist(u, t) < 7 && own.length > 0 && own.every(i => u.cds[i] > g.time + .8) && own.some(i => (F.bench[i] || 0) <= g.time); } }),
    { hit(g, u, t) { u.third = (u.third || 0) + 1; if (u.third >= 3) { u.third = 0; g.extra(u, t, 12 + u.level * 4 + u.ad * .1, real); } }, count: (g, u) => u.third || 0 }),
  hilde: hero('Tank', 'top', { color: 0xffe9a8, hard: 2 },
    plus(dash({ cd: L(11, 8), cost: 40, range: 4.5, stop: true, e: { dmg: D(55, 25), hp: .03, stun: .4, push: 2.5, wall: { dmg: D(30, 15), hp: .01, stun: [1, 1.1, 1.2, 1.3, 1.4], color: 0xffe9a8 } } }), { dmg: D(30, 15), hp: .01 }),
    tether({ cd: L(14, 11), cost: 55, range: 7, reach: 9.5, s: 5, when: .7, color: 0xffe9a8, share: D(.25, .03), give: { heal: { n: D(5, 2.5), hp: .0025 } }, each: { heal: { n: D(2.5, 1.2), hp: .0012 } }, alone: { heal: { n: D(5, 2.5), hp: .0025 } } }),
    field({ cd: L(13, 10), cost: 50, follow: true, radius: 3.2, lasts: 4, e: { dmg: D(14, 6), hp: .004, type: magic }, ally: { heal: { n: D(6, 3), hp: .002 } } }),
    ward({ cd: L3(125, 100), cost: 100, range: 7.5, when: .3, color: 0xffe9a8, give: { rescue: { s: 5, back: [.3, .4, .5], then: (g, u, f) => g.ghost(f, .75) }, shield: { n: U(80, 60), hp: .04, s: 5 } } }),
    { hurt: (g, u) => lastLight(g, u), tick: (g, u) => lastLight(g, u) }),
  ferrox: hero('Tank', 'top', { color: 0xc87a4a, style: 'colossus' },
    bolt({ cd: L(8, 6), cost: 35, range: 4.2, width: .9, speed: 30, look: 'lunge', e: { dmg: D(65, 30), hp: .03, push: 3 } }),
    boon({ cd: L(15, 11), cost: 45, self: { shield: { n: D(80, 35), hp: .07, s: 4 }, buff: { armor: 20, s: 4 } } }),
    bolt({ cd: L(14, 10), cost: 50, range: 8.5, width: .8, speed: 26, hook: 'in', gap: 1.6, look: 'ribbon', e: { dmg: D(60, 28), hp: .025, type: magic, slow: [.4, 1.2] } }),
    overdrive({ cd: L3(90, 70), cost: 50, drain: U(20, 5), radius: 3.4, color: 0xc87a4a, buff: { ms: .2, as: .25 }, e: { dmg: U(16, 9), hp: .005, type: magic }, vent: { r: 4.2, after: 2, dmg: U(160, 100), hp: .06, type: magic, stun: 1 } }),
    join({ start(g, u) { (u.stacks ||= {}).scrap ||= 0; u.count = 0; }, hurt(g, u, src) { if ((src.kind === 'hero' || src.kind === 'tower') && (u.scrapAt || 0) <= g.time) { u.scrapAt = g.time + 1; gain(g, u, 'scrap', 1, { stat: true, max: 120 }); } }, stats: (g, u) => [{ hp: stacks(u, 'scrap') * 5 }], hit(g, u, t) { g.extra(u, t, u.maxHp * .012, 'physical'); } }, P3.cheat({ cd: 150, stand: { s: 4, back: .3 } }))),
  // ---------------------------------------------------------------- Jungle
  // The ten junglers and their helpers share one scope (J2 is kits2.js: how a cast flows; J3 is kits3.js: what a champion is for a while), so nothing here reaches the other lanes
  ...(() => {
    const { charges, hold, forms, channel, toggle, enraged, scaled, after, heat, flowOf, quit } = J2, { mark, marks, consume, charge, soar, guard, decoy, flare, swell, join, plus, stacks, reach, P3 } = J3, { make, turn, worthy, around } = J1;
    const swing = (g, u) => g.time - (u.swingAt ?? -9), lone = (g, t) => t.kind === 'hero' && g.friends(t, 5).length <= 1;
    // A key that holds one ability or another, by what the champion is right now. Each has its own name and text (Q and Q2); the cooldown is one
    const either = (a, b, when) => ({ ...a, parts: [a, b], flow: true, face: u => (when(u) ? b : a) });

    // ---- Raska. Patience: after three quiet seconds the next attack is a pounce (a leap of 3 m, bonus damage, 30 energy back). Sand Veil readies a longer, harder one
    const prowl = (g, u) => { if (!(u.next && u.next.until > g.time)) bless(g, u, u, 1, { next: { n: 1, s: 600, dmg: { n: [25 + u.level * 7], ad: .3 }, dash: 3 } }); };

    // ---- Ulf. Blood Scent: his bite and his howl leave it on champions for eight seconds. His team sees them wherever they are and he runs faster toward them. Fury makes his attacks faster
    const scent = (g, u, t) => { if (t.kind === 'hero') mark(g, u, t, 'scent', { max: 1, s: 8 }); };
    const hunt = (g, u) => {
      let fast = false; const v = Math.hypot(u.vx, u.vz);
      for (const h of g.heroes) if (h.alive && h.team !== u.team && marks(g, h, 'scent')) { (h.seen ||= [-9, -9])[u.team] = g.time + .5; const d = dist(u, h); if (u.moving && v > .1 && d > .5 && (u.vx * (h.x - u.x) + u.vz * (h.z - u.z)) / (v * d) > .6) fast = true; }
      const as = Math.round(flowOf(u).fury / 10) * .025, old = u.buffs.find(b => b.of === 'scent' && b.until > g.time), ms = fast ? .2 : 0;
      if (!old && !as && !ms) return; u.buffs = u.buffs.filter(b => b.of !== 'scent'); if (as || ms) u.buffs.push({ of: 'scent', until: g.time + .8, as, ms }); if (!old || old.as !== as || old.ms !== ms) g.stats(u);
    };

    // ---- Nettle. Prey: her net, her snares and her flare mark enemies for four seconds, and her attacks hurt marked ones more. In brush she is camouflaged, and what she does first out of it strikes harder
    const PREY = { name: 'prey', max: 1, s: 4 };
    const lurk = (g, u) => {
      const c = u.camo, now = g.time;
      if (c && c.brush) { if (!u.brush) return; if (u.hidden === c.until) u.hidden = now + 1.1; c.until = now + 1.1; if (u.ambush && u.ambush.brush) u.ambush.until = now + 2.5; }
      else if (!c && u.brush && swing(g, u) > 1.5 && now - (u.castAt ?? -9) > 1.5) { u.camo = { until: now + 1.1, r: 4, brush: true }; u.hidden = u.camo.until; u.dim = 0; u.ambush = { e: { dmg: [15 + u.level * 5], ad: .3, slow: [.3, 1] }, k: 1, until: now + 2.5, brush: true }; g.fx('smoke', { x: u.x, z: u.z }); }
    };
    const beacon = flare({ cd: L(18, 14), cost: 35, range: 10, radius: 4, lasts: 5, e: { dmg: D(4, 2), ad: .02, slow: [.15, .7], tag: PREY } });

    // ---- Grub. Burrow is the key that changes his form: under ground nothing can reach him and he cannot attack; after DIG seconds, or on the second press, he comes up and throws everybody around into the air
    const DIG = 2, ERUPT = { dmg: D(50, 25), hp: .025, lift: [.6, .65, .7, .75, .8] };
    const dirt = { ...boon({ cd: L(14, 11), cost: 40, radius: 2.8, e: { dmg: D(25, 12), hp: .012 }, self: { shield: { n: D(60, 25), hp: .05, s: 4 } } }), ai: (g, u, t) => dist(u, t) < 2.7 + t.r || (t.kind === 'hero' && dist(u, t) < 5 && u.hp < u.maxHp * .7) ? u : null };
    const grab = { ...nova({ cd: L(12, 9), cost: 45, radius: 2.2, e: { dmg: D(50, 25), hp: .025, root: [.6, .7, .8, .9, 1] } }), ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 2.7 ? u : null };
    // A pit that closes in: swell() from wide to narrow; whoever is inside is also dragged `drag` meters toward the middle with every strike
    const pit = o => { const s = swell({ ...o, e: { ...o.e, then: (g, u, t) => { const c = u.pit, d = c ? dist(t, c) : 0; if (d > .6) g.pull(t, c, Math.max(.4, d - o.drag)); } } }); return { ...s, cast(g, u, p, k) { u.pit = { x: p.x, z: p.z }; return s.cast.call(this, g, u, p, k); } }; };
    const quake = pit({ cd: L3(105, 85), cost: 100, big: true, range: 7, from: 5.2, to: 2.4, lasts: 3.5, stages: 4, drag: .7, e: { dmg: U(26, 15), hp: .008, type: magic, slow: [.35, .7] }, end: { dmg: U(110, 75), hp: .045, type: magic, lift: 1 } });
    const bench = (g, u) => { const F = flowOf(u), c = u.cds[2]; u.cds[2] = F.bench[2] || 0; F.bench[2] = c; };   // forms() keeps the cooldown of the other E here
    const mole = forms([dirt, bolt({ cd: L(12, 9), cost: 45, range: 7.5, width: .8, look: 'rock', burst: { r: 2, e: { dmg: D(30, 15), hp: .012 } }, e: { dmg: D(55, 25), hp: .022, stun: .7 } }), quake], [dirt, grab, quake], {
      key: 'Q', cd: L(20, 15), names: ['Above', 'Below'], stats: [{}, { ghost: .25 }], flags: { jump: true },
      ai: (g, u, t, below) => t.kind === 'hero' && (below ? dist(u, t) < 2.9 : dist(u, t) > 3.5 && dist(u, t) < 8),
      then(g, u, below, k) {
        const F = flowOf(u), old = u.dig; if (old) { u.dig = null; old.mound.end = g.time; const n = F.live.indexOf(old); if (n >= 0) F.live.splice(n, 1); }
        if (!below) { if (u.alive) { g.fx('slam', { x: u.x, z: u.z, r: 2.6, color: 0x8a6a4a }); around(g, u, u, 2.6, k, ERUPT); } return; }
        u.cds[0] = g.time + 1; g.fx('smoke', { x: u.x, z: u.z });   // one second under ground at least
        F.live.push(u.dig = { kind: 'burrow', i: 0, until: g.time + DIG, mound: g.zone(u, u, { r: 1.2, delay: .05, every: .5, lasts: DIG + 1, follow: true, fire: () => {} }),   // the mound shows the enemy where he digs
          tick() { const now = g.time; u.out = Math.max(u.out || 0, now + .12); u.hidden = Math.max(u.hidden || 0, now + .12); u.cool = Math.max(u.cool, now + .12); if (now >= this.until) g.cast(u, 0, u); },
          stop() { if (u.dig !== this) return; u.dig = null; this.mound.end = g.time; const n = F.live.indexOf(this); if (n >= 0) F.live.splice(n, 1); if (F.form) { F.form = 0; bench(g, u); g.stats(u); } } });
      } });
    { const rise = mole[0].cast; mole[0].nums.push(['damage', ERUPT.dmg, { maxHp: ERUPT.hp }]);   // computer players stay under until somebody is above them (or the time is up): they would come up at once when they run
      mole[0].cast = function (g, u, p, k) { const d = u.dig; if (d && !u.human && g.time < d.until && !heroes(g, u, 2.4).length) return false; return rise.call(this, g, u, p, k); }; }

    // ---- Vespa. Venom: attacks and stingers leave it. The third dose bursts: it hurts and slows the bearer and everybody close, and passes one dose on to them
    const VENOM = { max: 3, s: 5, spread: 2.5 };
    const sting = (g, u, t) => {
      if (!t.alive || t.solid || mark(g, u, t, 'venom', VENOM) < 3) return; consume(g, t, 'venom'); const n = 30 + u.level * 8 + u.ap * .3; g.fx('slam', { x: t.x, z: t.z, r: 2.5, color: 0xffc83a });
      for (const o of g.enemies({ team: u.team, x: t.x, z: t.z }, 2.5)) { g.slow(o, .3, 1.5); if (o !== t) { g.extra(u, o, n * .5, magic); mark(g, u, o, 'venom', VENOM); } } g.extra(u, t, n, magic);
    };

    // ---- Korr. Still Standing: once in a while a killing blow does not fell him. He gets up bloodied, cannot charge any more and fights on with the axe (Q2, R2) until he has recovered
    const UP = 150, hurt = u => !!u.bloodied;
    const rally = (g, u) => { u.bloodied = 0; u.cds[0] = Math.min(u.cds[0], g.time + 1); u.cds[3] = Math.max(g.time + 1, u.runAt || 0); g.stats(u); g.fx('ring', { x: u.x, z: u.z, r: 2, color: 0xb05a3a }); };
    const stagger = (g, by, u) => { u.bloodied = g.time + UP; u.runAt = u.cds[3]; u.cds[0] = u.cds[3] = g.time; g.stats(u); g.fx('passive', { unit: u }); };   // the axe is ready at once
    const gallop = u => { const b = u.buffs.find(q => q.of === 'gallop'); return b ? b.ms : 0; };
    const GORE = { dmg: D(55, 26), ad: .55, plus: (g, u) => gallop(u) * (100 + u.level * 12) }, gore = charge({ cd: L(12, 9), cost: 40, range: 7, speed: 22, champions: true, e: GORE, pin: { dmg: D(40, 20), ad: .4, stun: [1, 1.1, 1.2, 1.3, 1.4] }, end: { slow: [.4, 1.5] } });
    const stomp = (s => ({ ...s, ai: (g, u, t) => s.ai(g, u, t) || (t.kind === 'beast' && g.enemies(u, 2.2).length ? u : null) }))(nova({ cd: L(6.5, 5), cost: 30, radius: 3, e: { dmg: D(50, 25), ad: .5, slow: [.4, 1.5] } }));   // in a camp any beast in reach will do
    // Troops and beasts are not carried along: he tramples them. Computer players look for a line through the enemy that ends at a wall, a little to either side of the straight one, and open on a camp with it
    const tusks = { ...gore,
      cast(g, u, p, k) { const a = angle(u, p), far = reach(g, u, a, 7, u.r * .8)[0]; g.shoot(u, { x: u.x + Math.cos(a) * 5, z: u.z + Math.sin(a) * 5 }, { speed: 27, range: Math.max(.5, far), r: 1.1, look: 'lunge', pierce: true, hit: t => { if (t.kind !== 'hero') strike(g, u, t, k, GORE); } }); return gore.cast.call(this, g, u, p, k); },
      ai(g, u, t) { if (t.kind === 'beast') return dist(u, t) > 2.2 && dist(u, t) < 6 ? t : null; const p = gore.ai(g, u, t); if (!p) return null; const d = dist(u, p), a = angle(u, p), w = Math.asin(Math.min(1, 1 / Math.max(1, d))); for (const b of [0, w * .5, -w * .5, w, -w]) if (reach(g, u, a + b, 7, u.r * .8)[1]) return { x: u.x + Math.cos(a + b) * d, z: u.z + Math.sin(a + b) * d }; return p; } };

    // ---- Ignar. Fire Breath follows where he looks while he walks slowly, and every flame adds heat. Its cooldown runs from the cast, as for any other ability (a channel counts from its end)
    const FLAME = { dmg: D(26, 11), ap: .13, type: magic, burn: D(5, 2.5), burnAp: .04, burnFor: 2 };
    const fire = channel({ cd: L(5.5, 4.5), cost: 10, aim: 'line', range: 4.6, s: 2.4, every: .4, move: .5, e: FLAME, flags: { cone: .65 }, stop(g, u, why, st) { u.cds[st.i] -= g.time - st.since; },
      tick(g, u, p, k, n, st) { const a = u.face; g.fx('cone', { x: u.x, z: u.z, a, r: 4.6, color: 0xff5a2a }); for (const t of g.enemies(u, 4.6)) if (turn(angle(u, t) - a) < .65 || dist(u, t) < 1.3) { strike(g, u, t, k, FLAME, t.kind === 'hero' ? 1 : 1.5); if (t.kind === 'beast') g.mend(u, u, 4 + u.level); } heat(g, u, 5); if (flowOf(u).hot > g.time) st.live.stop('hot'); } });
    const breath = { ...fire, ai: (g, u, t) => (u.flow && u.flow.heat > 75 ? null : fire.ai(g, u, t)) };   // computer players start a breath only if at least three flames fit before he overheats
    const calm = (skill, more) => ({ ...skill, ...more, ai: (g, u, t) => (u.flow && u.flow.channel ? null : skill.ai(g, u, t)) });   // computer players do not cut their own breath short
    const dive = soar({ cd: L(14, 10), cost: 20, range: 7.5, s: .9, land: { r: 2.6, dmg: D(70, 32), ap: .55, type: magic, burn: D(20, 10), burnAp: .1 } });

    // ---- Tarn. Static: his lightning leaves it. The third charge stuns for a second, and then the enemy is numb to it for four
    const zap = (g, u, t) => { if (!t.alive || t.solid || (t.numb || 0) > g.time || mark(g, u, t, 'static', { max: 3, s: 6 }) < 3) return; consume(g, t, 'static'); t.numb = g.time + 4; g.stun(t, 1); g.fx('slam', { x: t.x, z: t.z, r: 1.2, color: 0x6ab0ff }); g.extra(u, t, 20 + u.level * 6 + u.ad * .2, magic); };
    // A totem that stands for `lasts` seconds (it can be struck down) and every `every` seconds strikes all enemies within `reach` meters
    const totem = o => make(o, { aim: 'point', range: o.range, radius: o.reach, lasts: o.lasts, cast(g, u, p, k) {
      const c = g.pet(u, 'eye', p, { maxHp: at(o.hp, k) + u.maxHp * .1, ad: 0, range: -1, as: .1, lasts: o.lasts, still: true, gold: 5, xp: 0 }); g.fx('ring', { x: p.x, z: p.z, r: 1, color: o.color });
      g.zone(c, c, { r: o.reach, delay: .5, every: o.every, lasts: o.lasts, follow: true, look: o.look, fire: t => { g.fx('bolt', { from: { x: c.x, z: c.z }, to: { x: t.x, z: t.z } }); strike(g, u, t, k, o.e); } });
    }, ai: (g, u, t) => dist(u, t) < o.range + o.reach * .5 ? { x: t.x + (u.x - t.x) * .2, z: t.z + (u.z - t.z) * .2 } : null });
    const storm = channel({ cd: L3(100, 80), cost: 100, big: true, range: 8.5, radius: 4.5, s: 4, every: .5, e: { dmg: U(55, 30), ad: .2, type: magic, slow: [.25, .7], then: (g, u, t) => { if ((t.stormAt || 0) <= g.time) { t.stormAt = g.time + .95; zap(g, u, t); } } }, end: { dmg: U(120, 70), ad: .5, type: magic } });

    return {
  raska: hero('Jungler', 'jungle', { color: 0xe0b060, style: 'hunter', base: { ms: 5.5, hp: 640 }, resource: { kind: 'energy' } },
    dash({ cd: L(8, 6), cost: 50, range: 6, leap: true, land: { r: 1.8, dmg: D(65, 30), ad: .75 } }),
    plus(boon({ cd: L(16, 12), cost: 40, reach: 9, flags: { stealth: true }, self: { camo: { s: 6, r: 4 }, buff: { ms: .25, s: 6 }, next: { n: 1, s: 6, dmg: { n: D(55, 25), ad: .5 }, dash: 5, reset: true, e: { slow: [.4, 1.5] } } } }), { dmg: D(55, 25), ad: .5 }),
    cone({ cd: L(7, 5), cost: 30, range: 3, cone: 1, e: { dmg: D(50, 25), ad: .6, burn: D(20, 12), burnAd: .15 } }),
    duel({ key: 'R', cd: L3(85, 60), cost: 0, range: 9, to: 'dash', reset: 6, e: { dmg: U(180, 120), ad: .9, low: [.4, .35] } }),
    { tick(g, u) { if (swing(g, u) > 3) prowl(g, u); }, hit(g, u) { if (u.next && u.next.until > g.time) u.mana = Math.min(u.maxMana, u.mana + 30); }, takedown: prowl }),
  ulf: hero('Jungler', 'jungle', { color: 0x9aa4b8, hard: 1, resource: { kind: 'fury' } },
    enraged(cone({ cd: L(6, 4.5), cost: 0, range: 3.2, cone: .9, e: { dmg: D(60, 28), ad: .65, leech: .25, then: scent } }), cone({ range: 3.2, cone: .9, e: { dmg: D(90, 40), ad: .95, leech: .4, then: scent } }), { need: 50, spend: 50 }),
    nova({ cd: L(16, 12), cost: 0, radius: 4.5, fx: 'ring', flags: { fury: 20 }, e: { fear: [.6, .7, .8, .9, 1], then: scent }, ally: { buff: { ms: .2, as: .2, s: 4 } }, self: { buff: { ms: .2, as: D(.2, .05), s: 4 } } }),
    summon({ cd: L(20, 16), cost: 0, range: 3, type: 'wolf', n: 2, hp: D(260, 90), hit: D(18, 7), ad: .2, lasts: 10 }),
    boon({ cd: L3(100, 80), cost: 0, big: true, flags: { fury: 100 }, self: { big: 8, heal: { n: U(100, 60) }, buff: { as: U(.5, .15), ad: U(25, 15), ms: .2, s: 8 } } }),
    { tick: hunt }),
  nettle: hero('Jungler', 'jungle', { color: 0x5a8a5a, style: 'hunter', ranged: true, base: { range: 5.6, hp: 600, armor: 28 } },
    hold({ cd: L(12, 9), cost: 40, max: 1, range: [6, 10], power: [.6, 1.15], slow: .25, then: (range, x, f) => bolt({ range, speed: 26, e: { ...scaled({ dmg: D(55, 25), ad: .55 }, x), root: +(.3 + .8 * f).toFixed(2), tag: PREY } }) }),
    charges(trap({ cd: 1, cost: 30, range: 7, radius: 1.6, arm: .8, lasts: 40, e: { dmg: D(40, 20), ad: .3, root: [.8, .9, 1, 1.1, 1.2], mark: 4, tag: PREY } }), { n: 2, every: L(22, 17) }),
    { ...beacon, ai: (g, u, t) => beacon.ai(g, u) || (dist(u, t) < 9 && (t.kind === 'hero' || t.kind === 'beast') ? { x: t.x, z: t.z } : null) },
    bolt({ cd: L3(90, 70), cost: 90, big: true, range: 28, speed: 32, width: 1, look: 'bolt', e: { dmg: U(200, 130), ad: 1, far: .4, slow: [.5, 2] } }),
    { hit(g, u, t) { if (marks(g, t, 'prey')) g.extra(u, t, 4 + u.level * 1.5 + u.ad * .08, 'physical'); }, tick: lurk }),
  grub: hero('Jungler', 'jungle', { color: 0x8a6a4a, style: 'bruiser', frame: 'Tank', hard: 1 },
    ...mole,
    join(P.less((g, u, src) => src.kind === 'minion' || src.kind === 'beast' ? .8 : 1), { hit(g, u, t) { if (t.stunned > g.time || t.rooted > g.time) g.extra(u, t, 6 + u.level * 1.5 + u.maxHp * .008, 'physical'); } })),
  vespa: hero('Jungler', 'jungle', { color: 0xffc83a, style: 'hexer', ranged: true, base: { range: 4.6, ad: 56, hp: 600 } },
    charges(bolt({ cd: .5, cost: 20, range: 8, width: .55, speed: 24, e: { dmg: D(38, 16), ap: .32, type: magic, then: sting } }), { n: 3, every: L(5, 3.5) }),
    toggle({ cd: 2, drain: D(9, 1.5), radius: 3.2, farm: true, look: 'swarm', e: { dmg: D(8, 3.5), ap: .045, type: magic, per: { tag: 'venom', dmg: .2 } } }),
    dash({ cd: L(16, 12), cost: 40, range: 6.5, leap: true, flags: { escape: true } }),
    summon({ cd: L3(100, 80), cost: 100, big: true, range: 4, type: 'bird', n: [3, 4, 5], hp: U(240, 110), hit: U(20, 10), ap: .12, as: 1.2, lasts: 12 }),
    { hit: sting }),
  korr: hero('Jungler', 'jungle', { color: 0xb05a3a, hard: 1 },
    either(tusks,
      cone({ cd: L(6, 4.5), cost: 30, range: 3.2, cone: 1, e: { dmg: D(55, 25), ad: .75, leech: .15 } }), hurt),
    after({ ...boon({ cd: L(14, 11), cost: 35, self: { buff: { ad: D(15, 8), s: 5 } } }), ai: (g, u, t) => dist(u, t) < u.range + 2.5 && (t.kind === 'hero' || (t.kind === 'beast' && u.mana > u.maxMana * .6)) ? u : null }, (g, u) => { for (let i = 0; i < 5; i++) g.later(i, () => { if (u.alive) grow(g, u, 'ms', .09, 'gallop', 5 - i, .45); }); }),
    stomp,
    either(dash({ cd: L3(95, 75), cost: 90, big: true, range: 11, far: true, through: true, width: 1.6, speed: 24, e: { dmg: U(170, 110), ad: .8, lift: 1 } }),
      after(boon({ cd: L3(50, 40), cost: 60, big: true, self: { buff: { as: U(.4, .15), ad: U(20, 15), s: 6 } } }), (g, u) => { u.rage = g.time + 6; }), hurt),
    { tick(g, u) { if (u.bloodied) { if (g.time >= u.bloodied || u.diedAt > u.bloodied - UP) rally(g, u); } else if (!(u.rescue && u.rescue.until > g.time) && g.time >= (u.upAt || 0)) u.rescue = { until: 1e9, back: .3, by: u, then: (g, by, t) => { t.upAt = g.time + UP; stagger(g, by, t); } }; },
      hit(g, u, t, n) { if ((u.rage || 0) > g.time) g.mend(u, u, n * (t.kind === 'hero' ? .2 : .08)); }, stats: (g, u) => (u.bloodied ? [{ as: .25, ms: -.4 }] : []), count: (g, u) => (u.bloodied ? Math.ceil(u.bloodied - g.time) : '') }),
  ignar: hero('Jungler', 'jungle', { color: 0xff5a2a, style: 'battlemage', base: { ad: 60 }, resource: { kind: 'heat' } },
    breath,
    calm(nova({ cd: L(13, 10), cost: 15, radius: 3.4, fx: 'ring', e: { dmg: D(40, 20), ap: .3, type: magic, push: 3, slow: [.3, 1.5] }, self: { buff: { ms: .25, s: 2 } } })),
    calm(dive, { cast(g, u, p, k) { quit(g, u, e => e.kind === 'channel', 'cancel'); return dive.cast.call(this, g, u, p, k); } }),
    beam({ cd: L3(95, 75), cost: 20, big: true, range: 9, width: 2, delay: .8, e: { dmg: U(200, 130), ap: .8, type: magic, burn: U(60, 40), burnAp: .3 } }),
    P.more((g, u, t, basic) => basic || !u.flow ? 1 : 1 + (u.flow.hot > g.time ? 100 : u.flow.heat) * .002)),
  moss: hero('Jungler', 'jungle', { color: 0x5a9a6a, style: 'colossus', frame: 'Tank', hard: 1 },
    field({ cd: L(9, 6), cost: 40, follow: true, radius: 2.8, lasts: 2.4, every: .3, look: 'wheel', e: { dmg: D(20, 9), hp: .007 }, self: { spin: 2.4, buff: { ms: .25, s: 2.4 } } }),
    { ...boon({ cd: L(18, 14), cost: 50, radius: 3.5, e: { taunt: [1, 1.1, 1.2, 1.3, 1.5] }, self: { stasis: 2, buff: { armor: D(30, 8), mr: D(30, 8), s: 5 } } }), ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 3 && (u.hp < u.maxHp * .6 || heroes(g, u, 4).length > 1) ? u : null },
    guard({ cd: L(18, 14), cost: 50, range: 5, s: [2, 2.25, 2.5, 2.75, 3], reach: 6 }),
    lob({ cd: L3(110, 85), cost: 100, big: true, range: 7, radius: 4.2, delay: 1, e: { dmg: U(180, 110), hp: .06, type: magic, lift: [1, 1.2, 1.4] } }),
    join(P3.growth({ name: 'rings', on: { slay: 1, takedown: 4 }, stat: { hp: 3 }, max: 100 }), P.hurt((g, u, src) => { if (src.range < 3 && !src.solid && dist(u, src) < 4 && (src.thorn || 0) <= g.time) { src.thorn = g.time + .4; if (src.kind === 'hero') g.slow(src, .15, 1); g.extra(u, src, 8 + stacks(u, 'rings') * .25, magic); } }))),   // at most every 0.4 seconds from the same attacker
  vael: hero('Jungler', 'jungle', { color: 0x4ad0c0, style: 'hunter', frame: 'Assassin', hard: 3, base: { hp: 640, armor: 31 }, resource: { kind: 'energy' } },
    twice(bolt({ cd: L(9, 7), cost: 40, range: 8, speed: 26, e: { dmg: D(65, 30), ad: .7, slow: [.3, 1.5], mark: 4, then: (g, u, t) => { u.tagged = { t, until: g.time + 3 }; } } }), { cast(g, u, p, k) { const m = u.tagged, t = m && m.until > g.time && m.t.alive ? m.t : null; if (!t) return false; const a = angle(u, t); g.fx('blink', { x: u.x, z: u.z }); g.place(u, { x: t.x + Math.cos(a) * 1.3, z: t.z + Math.sin(a) * 1.3 }); u.face = a + Math.PI; g.fx('slash', { x: t.x, z: t.z, a, r: 1.6 }); strike(g, u, t, k, { dmg: D(50, 22), ad: .55 }); }, ai: (g, u, t) => u.tagged && u.tagged.t === t && u.tagged.until > g.time ? t : null, nums: [['damage', D(50, 22), { ad: .55 }]] }, 3),
    (lamp => ({ ...lamp, radius: 2.6, cast(g, u, p, k) { const had = u.double, r = lamp.cast.call(this, g, u, p, k); if (r !== false && u.double && u.double !== had) { g.fx('ring', { x: p.x, z: p.z, r: 2.6, color: 0x4ad0c0 }); around(g, u, p, 2.6, k, { blind: [1, 1.1, 1.2, 1.3, 1.4], slow: [.3, 1.2] }); } return r; }, ai(g, u, t) { const c = u.double, open = u.again && u.again[1], home = g.base(u.team), far = dist(u, home) || 1, low = !open && t.kind === 'hero' && u.hp < u.maxHp * .45 && dist(u, t) < 6 && !(c && c.alive), p = low ? { x: u.x + (home.x - u.x) / far * 6, z: u.z + (home.z - u.z) / far * 6 } : lamp.ai.call(this, g, u, t); return p || (open && open.until > g.time && c && c.alive && t.kind === 'hero' && dist(u, t) > 3.2 && dist(c, t) < 2.8 && u.hp > u.maxHp * .45 ? u : null); } }))(decoy({ cd: L(16, 12), cost: 40, range: 6, lasts: 5, deal: .3, take: 1.5, swap: true, still: true, self: { hide: 1.5 } })),
    duel({ key: 'E', cd: L(13, 9), cost: 40, range: 6.5, to: 'behind', e: { dmg: D(55, 27), ad: .55 } }),
    duel({ key: 'R', cd: L3(90, 65), cost: 0, range: 5, wait: 2.5, finish: .7, reset: 8, e: { dmg: U(220, 150), ad: 1.1, missing: .6 }, self: { buff: { ms: .3, s: 2.5 } } }),
    { more: (g, u, t) => (lone(g, t) ? 1.1 : 1), spell(g, u, t) { if (lone(g, t) && (u.loneAt || 0) <= g.time) { u.loneAt = g.time + 1; u.mana = Math.min(u.maxMana, u.mana + 25); } } }),
  tarn: hero('Jungler', 'jungle', { color: 0x6ab0ff },
    fissure({ cd: L(8, 6), cost: 45, range: 9, start: 2, n: 4, radius: 1.5, delay: .35, step: .2, e: { dmg: D(60, 28), ad: .45, type: magic, slow: [.3, 1], then: zap } }),
    charges(totem({ cd: 1, cost: 35, range: 7, reach: 3.4, lasts: 10, every: 1.5, hp: D(140, 50), color: 0x6ab0ff, e: { dmg: D(20, 9), ad: .08, type: magic, then: zap } }), { n: 2, every: L(18, 13) }),
    dash({ cd: L(13, 9), cost: 45, range: 6.5, leap: true, land: { r: 2.4, dmg: D(55, 25), ad: .5, type: magic, slow: [.3, 1.5], then: zap } }),
    { ...storm, ai: (g, u, t) => worthy(g, u, t, { big: true }) ? storm.ai(g, u, t) : null },
    P.nth(4, (g, u, t) => { let from = t; g.extra(u, t, 15 + u.level * 5, magic); zap(g, u, t); for (const e of g.enemies({ ...u, x: t.x, z: t.z }, 5).filter(e => e !== t).slice(0, 3)) { g.fx('bolt', { from: { x: from.x, z: from.z }, to: { x: e.x, z: e.z } }); g.extra(u, e, 15 + u.level * 5, magic); zap(g, u, e); from = e; } }))
    };
  })(),
  // ---------------------------------------------------------------- Middle
  calla: hero('Mage', 'mid', { color: 0xff6a2a },
    M2.charges(bolt({ cd: .7, cost: 35, range: 9.5, look: 'orb', burst: { r: 1.6, scale: .6 }, e: { dmg: D(58, 30), ap: .52, type: magic, burn: D(16, 8), burnAp: .08, tag: SCORCH } }), { n: 2, every: L(8.5, 6) }),
    callaPillar(M3.plus(lob({ cd: L(10, 7), cost: 60, range: 8.5, radius: 2, delay: .8, e: { dmg: D(75, 38), ap: .7, type: magic, tag: SCORCH, pop: { tag: 'scorch', at: 3, r: 2.4, color: 0xff6a2a, e: { dmg: D(45, 22), ap: .35, type: magic, stun: 1 }, spread: { dmg: D(45, 22), ap: .35, type: magic } } } }), { dmg: D(45, 22), ap: .35 })),
    wall({ cd: L(14, 11), cost: 55, range: 7, radius: 1, n: 5, lasts: 4, e: { dmg: D(12, 6), ap: .07, type: magic, slow: [.35, .7], burn: D(10, 5), burnAp: .05, burnFor: 2, then: callaWall } }),
    M3.bullseye({ cd: L3(100, 75), cost: 100, big: true, range: 11, radius: 3.8, delay: 1.3, look: 'tail', e: { dmg: U(200, 115), ap: .75, type: magic, burn: U(60, 40), burnAp: .25, tag: SCORCH }, core: { r: 1.6, dmg: U(90, 55), ap: .35, type: magic, stun: 1, tag: { ...SCORCH, n: 3 } } }),
    P.more((g, u, t, basic) => basic ? 1 : 1 + .04 * M3.marks(g, t, 'scorch'))),
  aeris: hero('Mage', 'mid', { color: 0x9af0e0 },
    bolt({ cd: L(7, 5), cost: 50, range: 9.5, width: .8, pierce: true, look: 'wave', e: { dmg: D(65, 35), ap: .6, type: magic, push: 2, then: aerisJuggle(.5) } }),
    bolt({ cd: L(13, 10), cost: 60, range: 9, speed: 9, width: 1.5, pierce: true, look: 'wave', e: { dmg: D(60, 30), ap: .5, type: magic, lift: [.7, .8, .9, 1, 1.1] } }),
    aerisGlide({ cd: L(15, 11), cost: 45, range: 5.5, wall: 5, lasts: 3, flags: { escape: true }, self: { buff: { ms: .3, s: 2 } } }),
    M2.channel({ cd: L3(110, 85), cost: 100, big: true, range: 9.5, radius: 4.5, s: 3, every: .5, e: { dmg: U(20, 12), ap: .08, type: magic, slow: [.3, .8], then: aerisDrag(.5) }, end: { dmg: U(60, 40), ap: .25, type: magic, lift: [.8, 1, 1.2] } }),
    P.join(P.after((g, u) => { u.buffs = u.buffs.filter(b => b.of !== 'breeze'); u.buffs.push({ of: 'breeze', until: g.time + 2, ms: .1 }); g.stats(u); }), P.more((g, u, t, basic) => !basic && aerisAloft(g, t) ? 1.15 : 1))),
  morwen: hero('Mage', 'mid', { color: 0x9a7ad8, style: 'witch' },
    bolt({ cd: L(6, 4.5), cost: 45, range: 9.5, width: .6, pierce: true, e: { dmg: D(70, 35), ap: .65, type: magic, then: morwenSic } }),
    morwenRaise({ cd: L(15, 11), cost: 60, range: 4, type: 'soldier', n: 2, hp: D(220, 80), hpAp: .5, hit: D(18, 8), ap: .12, lasts: 10, sight: 8.5, more: [40, 100], bone: { hp: 2, hit: .12 }, shade: { s: 15, r: 6, hp: .5, deal: .5, lasts: 10 } }),
    lob({ cd: L(14, 11), cost: 55, range: 8, radius: 2, delay: .8, e: { dmg: D(50, 25), ap: .4, type: magic, root: [1, 1.1, 1.2, 1.3, 1.4] } }),
    morwenPact({ cd: L3(105, 85), cost: 100, big: true, range: 8, when: .3, type: 'soldier', n: [4, 5, 6], hp: U(300, 120), hpAp: .5, hit: U(24, 10), ap: .15, lasts: 14, bone: { hp: 2, hit: .12 }, give: { rescue: { s: 5, back: .3 } } }),
    M3.P3.growth({ name: 'bones', on: { slay: 1, takedown: 5 }, max: 120 })),
  tock: hero('Mage', 'mid', { color: 0xe8c060, hard: 3 },
    tockBomb({ cd: L(7, 5), cost: 50, range: 9, radius: 2.2, speed: 20, fuse: 2.5, early: .7, color: 0xe8c060, e: { dmg: D(90, 45), ap: .8, type: magic, slow: [.3, 1.5] } }),
    M3.ward({ cd: L(24, 16), cost: 60, range: 7, when: .35, give: { stasis: 2 } }),
    tockRewind(rewind({ cd: L(18, 14), cost: 50, s: 3, back: .6, self: { buff: { ms: .2, s: 3 } } })),
    tockMoment(nova({ cd: L3(120, 90), cost: 100, big: true, radius: 5, delay: .8, e: { dmg: U(150, 100), ap: .6, type: magic, stun: [1.25, 1.5, 1.75] } }), 4),
    tockEcho(2, .25)),
  nihil: hero('Mage', 'mid', { color: 0x7a5aff, style: 'witch', hard: 3 },
    nihilOrbs({ cd: L(7, 5), cost: 50, range: 9.5, speed: 9, width: .7, look: 'orb', curve: 1.1, gain: { speed: 30 }, burst: { r: 1.8, scale: .6 }, e: { dmg: D(40, 20), ap: .36, type: magic, slow: [.3, 1.5] } }),
    M2.after(M3.swell({ cd: L(15, 12), cost: 60, range: 8, from: 4.2, to: 1.8, lasts: 3, stages: 4, e: { dmg: D(14, 7), ap: .08, type: magic, slow: [.3, .7], then: nihilPull(.3) }, end: { dmg: D(60, 30), ap: .45, type: magic, then: nihilPull(0) } }), (g, u, p) => { u.well = { x: p.x, z: p.z }; }),
    blink({ cd: L(16, 12), cost: 45, range: 5, flags: { escape: true }, self: { ghost: .5 } }),
    M2.hold({ cd: L3(110, 85), cost: 100, max: 1.5, wait: .7, range: [7, 10], power: [.6, 1], then: nihilRift({ big: true, radius: [2.6, 4.6], delay: .5, look: 'orb', mass: .06, e: { dmg: U(185, 105), ap: .7, type: magic, pull: .5, stun: .75 } }) }),
    nihilMass(5, 8)),
  sirocco: hero('Artillery', 'mid', { color: 0xe8c078, ranged: true },
    M2.hold({ cd: L(5.5, 4.2), cost: 50, max: 1.2, slow: .2, range: [8, 15], power: [.8, 1.25], then: siroccoBlast({ speed: 28, width: .7, twin: .5, far: 10, back: .4, e: { dmg: D(70, 38), ap: .65, type: magic } }) }),
    siroccoDouble({ cd: L(18, 14), cost: 55, range: 7, lasts: 6, deal: .3, take: 1.5, still: true, color: 0xe8c078 }),
    boon({ cd: L(18, 14), cost: 45, flags: { escape: true }, self: { vanish: { s: 1, unseen: true }, buff: { ms: .35, s: 2 } } }),
    M3.swell({ cd: L3(100, 80), cost: 100, big: true, range: 12, from: 2.4, to: 6, lasts: 5, stages: 5, e: { dmg: U(40, 22), ap: .16, type: magic, blind: .7, slow: [.25, .7] } }),
    P.more((g, u, t, basic) => basic ? 1 : 1 + Math.max(0, Math.min(.15, (dist(u, t) - 6) * .025)))),
  iola: hero('Artillery', 'mid', { color: 0x7ae8ff, ranged: true, hard: 3 },
    M3.shot({ cd: L(7, 5), cost: 55, range: 12, speed: 30, width: .7, look: 'prism', e: { dmg: D(72, 36), ap: .68, type: magic }, split: { n: 3, spread: .4, range: 5.5, on: 'hit', e: { dmg: D(26, 13), ap: .24, type: magic } } }),
    iolaLight({ cd: L(14, 11), cost: 50, range: 11, radius: 3.4, lasts: 5, look: 'prism', e: { dmg: D(8, 4), ap: .04, type: magic, slow: [.3, .7] } }),
    orbit({ cd: L(15, 11), cost: 50, radius: 2.6, lasts: 4, beat: 1, e: { dmg: D(30, 15), ap: .2, type: magic, slow: [.3, 1] }, self: { shield: { n: D(50, 25), ap: .3, s: 4 } } }),
    M2.shell({ cd: L3(120, 95), cost: 100, big: true, radius: 1.8, many: 9, spread: 4.5, over: 1.6, delay: 1.2, e: { dmg: U(100, 55), ap: .36, type: magic, slow: [.3, 1] } }),
    iolaSeen(4)),
  drusk: hero('Mage', 'mid', { color: 0x8ad04a, style: 'battlemage', base: { hp: 610 }, resource: { kind: 'blood' } },
    field({ cd: L(8, 6), cost: 4, range: 8, radius: 2.4, lasts: 3.5, delay: .5, look: 'puddle', e: { dmg: D(16, 8), ap: .1, type: magic, slow: [.2, .7] } }),
    M2.toggle({ cd: 2, drain: [2.5, 2.25, 2, 1.75, 1.5], radius: 3, farm: true, e: { dmg: D(13, 6), ap: .07, type: magic }, buff: { ms: .12 }, when: druskCloud }),
    leash({ cd: L(12, 9), cost: 0, range: 7, reach: 9, s: 2.5, e: { dmg: D(70, 35), ap: .6, type: magic, leech: .7 }, end: { root: [1, 1.1, 1.2, 1.3, 1.4] } }),
    nova({ cd: L3(100, 80), cost: 8, big: true, radius: 6, fx: 'ring', e: { dmg: U(110, 65), ap: .45, type: magic, tag: { ...PLAGUE, n: 5 }, then: (g, u, t) => { t.wound = g.time + 5; } } }),
    druskPlague({ n: 1.5, level: .25, ap: .008, feed: .25 })),
  kiri: hero('Assassin', 'mid', { color: 0x8ae0c8, hard: 3 },
    M2.hold({ cd: L(8, 5.5), cost: 30, max: .8, slow: .15, range: [3, 7], power: [.7, 1.4], then: (range, x) => dash({ range, through: true, speed: 30, min: 1.2, e: M2.scaled({ dmg: D(65, 29), ad: .75, tag: PETAL }, x) }) }),
    M3.counter({ cd: L(16, 12), cost: 35, s: 1, basic: 'all', spell: 'first', reach: 6.5, e: { dmg: D(40, 20), ad: .4, tag: PETAL } }),
    M3.lunge({ cd: L(12, 9), cost: 40, range: 6, e: { dmg: D(55, 27), ad: .55, mark: 3 }, free: { tag: 'petal', use: true, cd: .4 } }),
    beam({ cd: L3(85, 60), cost: 80, big: true, range: 8, width: 1.4, delay: .7, e: { dmg: U(220, 140), ad: 1.1, missing: .5 } }),
    M3.P3.burst({ tag: 'petal', e: { dmg: [0], ad: .6 } })),
  velvet: hero('Assassin', 'mid', { color: 0xd04a8a },
    M2.charges(bolt({ cd: .6, cost: 25, range: 6.5, width: .5, speed: 26, n: 3, spread: .25, e: { dmg: D(34, 15), ad: .38 } }), { n: 2, every: L(7.5, 5.5) }),
    dash({ cd: L(13, 9), cost: 40, range: 7.5, speed: 26, leap: true, land: { r: 1.8, dmg: D(40, 20), ad: .4, slow: [.3, 1] } }),
    M3.plus(M3.decoy({ cd: L(16, 12), cost: 40, range: 6, run: true, lasts: 5, deal: .25, take: 1.5, swap: true, color: 0xd04a8a, flags: { stealth: true }, self: { camo: { s: 5, r: 3.5 }, buff: { ms: .3, s: 2.2 }, ambush: { s: 6, e: { dmg: D(40, 22), ad: .35, slow: [.3, 1.5], then: velvetLift(20) } } } }), { dmg: D(40, 22), ad: .35 }),
    duel({ key: 'R', cd: L3(90, 65), cost: 80, range: 5.5, to: 'dash', e: { dmg: U(190, 130), ad: 1, then: (g, u, t, k) => { grow(g, u, 'ad', t.ad * .15, 'loot', 8); u.gold += 40 + 20 * k; g.fx('gold', { unit: u, x: t.x, z: t.z, amount: 40 + 20 * k }); t.buffs.push({ until: g.time + 8, ad: -t.ad * .15 }); g.stats(t); } } }),
    P.spell((g, u, t) => { if (t.kind === 'hero' && (u.pickAt || 0) < g.time) { u.pickAt = g.time + 2; u.gold += 6; } })),
  // ---------------------------------------------------------------- Carry
  ...(() => {
    const { lead, around, make, turn, flat } = carryKit, { charges, hold, forms, channel, toggle, snipe, after, scaled, numsOf } = carryFlow, { shot, flare, link, swell, evolve, join, plus, P3, mark, consume, vanish, perStack, atLeast, stacks } = carryState;
    const byLevel = (a, s) => Array.from({ length: 18 }, (_, i) => Math.round(a + s * i));   // one number per level, for blessings given with the level as rank
    // Where a marksman hops to: away from the enemy, bent toward the way home. The computer hops when somebody is too close or when it runs
    const away = (g, u, t, far) => { const home = g.nav(u, g.base(u.team)), a = angle(t, u), b = angle(u, home), c = a + Math.max(-.9, Math.min(.9, Math.atan2(Math.sin(b - a), Math.cos(b - a)))); return { x: u.x + Math.cos(c) * far, z: u.z + Math.sin(c) * far }; };
    // A draw or a channel takes the attacks away for a while: the computer does not start one while it runs, nor at a champion its attacks reach (unless also(g, u, t) says it is worth it)
    const afar = (skill, also) => { const ai = skill.ai; skill.ai = function (g, u, t) { return !(u.flow && u.flow.hold) && (u.flee > g.time || (t.kind === 'hero' && dist(u, t) < u.range + t.r && !(also && also(g, u, t)))) ? null : ai.call(this, g, u, t); }; return skill; };
    // A hop in the hands of the computer: away when somebody is too close or when it runs; and, if dance(g, u, t, charges in store) says so, a step to the side in the middle of a fight
    const kite = (far, dance) => function (g, u, t) {
      if (t.kind !== 'hero') return null; const d = dist(u, t); if (d < (t.range < 3 ? 3.4 : 2.4) || (u.flee > g.time && d < 6.5)) return away(g, u, t, far);
      if (!dance || d > u.range + t.r || !dance(g, u, t, this.stock ? this.stock.see(g, u, Math.max(1, u.ranks[2])).n : 1)) return null;
      const home = g.nav(u, g.base(u.team)), a = angle(t, u), q = [1.25, -1.25].map(b => ({ x: u.x + Math.cos(a + b) * 2.6, z: u.z + Math.sin(a + b) * 2.6 })); return dist(q[0], home) < dist(q[1], home) ? q[0] : q[1];
    };
    // tamsin: the hawk dives on a spot and strikes once, then circles there as a flare
    const hawk = o => { const f = flare(o); return plus({ ...f, cast(g, u, p, k) { f.cast.call(this, g, u, p, k); g.later(o.delay, () => { g.fx('slam', { x: p.x, z: p.z, r: o.radius, color: o.color }); around(g, u, p, o.radius, k, o.dive); }); }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < o.range + o.radius * .4 ? lead(u, t, 16) : null }, o.dive); };
    // jasper: kegs lie where they were rolled. One blows when its fuse is out, when a hit of its owner lands on an enemy standing in it, or when another keg goes up close by. A second blast within a second does half
    const fuse = (g, u, z, how, wait = 0) => { if (z.lit || z.done) return; z.lit = how; const s = Math.max(wait, z.armed - g.time, 0); z.at = Math.min(z.at, g.time + s); for (const q of u.kegs) if (q !== z && dist(q, z) < z.link) fuse(g, u, q, 'chain', s + .25); };   // z.lit: 'shot', 'chain' or 'fuse'
    const spark = (g, u, t) => { if (u.kegs) for (const z of u.kegs) if (dist(z, t) < z.r + t.r * .6) fuse(g, u, z, 'shot'); };
    const keg = o => make(o, { aim: 'point', range: o.range, radius: o.radius, cast(g, u, p, k) {
      const z = g.zone(u, p, { r: o.radius, delay: o.fuse, look: o.look, fire: t => { strike(g, u, t, k, o.e, (t.blastAt || 0) > g.time ? .5 : 1); t.blastAt = g.time + 1; } });
      z.armed = g.time + .3; z.link = o.link; u.kegs = (u.kegs || []).filter(q => !q.done); u.kegs.push(z); g.later(o.fuse - .05, () => fuse(g, u, z, 'fuse'));
    }, ai: (g, u, t) => dist(u, t) < o.range + o.radius * .4 && (t.kind !== 'hero' || u.cool < g.time + .45) ? lead(u, t, 14) : null });
    // calyx: seeds are marks. The third one takes root, and then nothing grows on that enemy for a while. Zones sow one a second
    const sow = (g, u, t) => {
      if (!t.alive || (t.barren || 0) > g.time || mark(g, u, t, 'seed', { max: 3, s: 5 }) < 3) return; consume(g, t, 'seed'); t.barren = g.time + 6;
      g.fx('slam', { x: t.x, z: t.z, r: 1.2, color: 0xff9ac4 }); g.fx('passive', { unit: u }); if (!g.free(t)) g.root(t, 1); g.extra(u, t, 30 + 7 * u.level + u.ad * .35, magic); g.mend(u, u, 12 + 3 * u.level);
    }, dust = (g, u, t) => { if ((t.dusted || 0) > g.time) return; t.dusted = g.time + .95; sow(g, u, t); };
    // halvard: an enemy hauled in, pinned or stunned readies the next three attacks
    const haul = (g, u) => { if (!u.next) g.fx('passive', { unit: u }); bless(g, u, u, u.level, { next: { n: 3, s: 5, dmg: { n: byLevel(14, 4), ad: .25 } } }); };
    const pin = { dmg: D(40, 20), ad: .3, stun: [1, 1.1, 1.2, 1.3, 1.4], then: haul };
    // kestrel: through the air to a friend anywhere on the map, the one closest to the pointer or else the weakest. Out of reach on the way; give for the friend, also for the caster, e around the landing
    const deliver = o => {
      const mates = (g, u) => g.heroes.filter(h => h.alive && h.team === u.team && h !== u), frail = (a, b) => a.hp / a.maxHp - b.hp / b.maxHp, count = (g, f, team) => g.heroes.filter(h => h.alive && (h.team === team) && dist(h, f) < 9).length;
      const worth = (g, u, f) => f !== u && f.hp < f.maxHp * (o.when ?? .4) && g.time - (f.hitAt ?? -9) < 2.5 && u.hp > u.maxHp * .5 && count(g, f, 1 - u.team) <= count(g, f, u.team) + 1;
      return { cd: o.cd, cost: flat(o.cost ?? 100), aim: 'map', range: 999, radius: o.radius, global: true, nums: numsOf(o),
        cast(g, u, p, k) {
          const all = mates(g, u); if (!all.length) return false;
          const f = all.filter(h => dist(h, p) < 4).sort((a, b) => dist(a, p) - dist(b, p))[0] || all.sort(frail)[0], d = dist(u, f), s = Math.min(2.2, .8 + d / 50), from = { x: u.x, z: u.z };
          const beside = () => { const a = dist(from, f) > 2 ? angle(f, from) : u.face + Math.PI; return { x: f.x + Math.cos(a) * 1.5, z: f.z + Math.sin(a) * 1.5 }; };
          vanish(g, u, s + .1); g.fx('tether', { from: u, to: f, color: o.color }); g.zone(u, u, { r: o.radius, delay: s, follow: true, look: o.look, fire: t => strike(g, u, t, k, o.e) });
          g.dash(u, beside(), { range: Math.max(.5, d - 1.5), speed: Math.max(3, d) / s, leap: true });
          g.later(s, () => { if (!u.alive) return; u.dashing = null; g.place(u, beside()); bless(g, u, f, k, o.give); bless(g, u, u, k, o.also); });
        },
        ai: () => null, aid: (g, u, f) => worth(g, u, f) ? f : null, scout: (g, u) => mates(g, u).filter(f => dist(u, f) > 11 && worth(g, u, f)).sort(frail)[0] || null };
    };
    const rain = lob({ cd: L3(100, 80), cost: 100, big: true, range: 11, radius: 2, many: 8, spread: 4, over: 1.5, delay: .6, look: 'tail', e: { dmg: U(120, 65), ad: .45, slow: [.3, 1] } });
    const sunniva = forms(
      [bolt({ cd: L(7, 5), cost: 40, range: 12, speed: 28, width: .7, look: 'staple', e: { dmg: D(65, 30), ad: .8, far: .5 } }), lob({ cd: L(13, 10), cost: 45, range: 8, radius: 2.2, delay: .6, e: { dmg: D(50, 25), ad: .4, type: magic, blind: [1, 1.2, 1.4, 1.6, 1.8] } }), rain],
      [dash({ cd: L(9, 6), cost: 35, range: 5.5, speed: 24, stop: true, e: { dmg: D(60, 28), ad: .8, slow: [.35, 1.5] } }), nova({ cd: L(13, 10), cost: 45, radius: 3.2, e: { dmg: D(50, 25), ad: .4, type: magic, blind: [.6, .75, .9, 1.05, 1.2] }, self: { shield: { n: D(40, 20), ad: .3, s: 3 } } }), rain],
      { key: 'E', cd: L(7, 5), range: [6.2, 2.3], stats: [{}, { armor: 20, mr: 20, as: .2 }], names: ['Javelins', 'Lance'], reset: true, swap: { buff: { ms: .3, s: 2 } },
        then(g, u, form, k) { const n = u.beats || 0; u.beats = 0; bless(g, u, u, k, { next: { n: 1, s: 5, dmg: { n: D(15, 8), ad: .1 + .1 * n }, reset: true, dash: form ? 4 : 0, range: form ? 0 : 1.5 } }); },
        ai(g, u, t, form) {   // the computer takes the lance for a burst up close and goes back to the javelins when its two abilities are spent
          const d = dist(u, t), hp = u.hp / u.maxHp, now = g.time, ready = i => u.ranks[i] > 0 && (form ? u.cds[i] : u.flow.bench[i] || 0) <= now + .3; if (t.kind !== 'hero') return form === 1;
          if (form) return d > 5.5 || hp < .35 || !(ready(0) || ready(1)); if (hp < .5 || !(ready(0) || ready(1)) || heroes(g, u, 9).length > g.friends(u, 9).length) return false;
          return d < 4.4 ? t.range < 3 || t.hp < t.maxHp * .45 || (u.beats || 0) >= 3 : d < 7 && (u.beats || 0) >= 3 && t.hp / t.maxHp < hp + .15; } });
    plus(sunniva[2], { dmg: D(15, 8), ad: .1 });
    return {
      tamsin: hero('Marksman', 'carry', { color: 0x7ab05a, ranged: true },
        hold({ cd: L(9, 7), cost: 45, max: 1.3, range: [7.5, 14.5], power: [.5, 1.5], wait: .55, then: (range, x, f) => afar(bolt({ range, speed: 32, width: .6, pierce: f >= 1, look: 'staple', e: scaled({ dmg: D(70, 32), ad: 1 }, x) })) }),
        hawk({ cd: L(16, 12), cost: 40, range: 11, radius: 3, lasts: 4, delay: .4, color: 0x7ab05a, dive: { dmg: D(45, 22), ad: .35, slow: [.4, 1.5] }, e: { slow: [.2, .7], mark: 1.2 } }),
        boon({ cd: L(15, 12), cost: 40, self: { buff: { as: D(.35, .1), s: 5 } } }),
        (s => ({ ...s, cast(g, u, p, k) { u.loosed = { x: u.x, z: u.z }; return s.cast.call(this, g, u, p, k); } }))(snipe({ cd: L3(100, 80), cost: 100, width: 1.1, speed: 32, below: .5, far: .4, look: 'bolt', burst: { r: 2.4, scale: .5 }, e: { dmg: U(200, 125), ad: 1, then: (g, u, t, k) => g.stun(t, Math.min([2.5, 3, 3.5][k - 1], .75 + dist(u.loosed || u, t) * .055)) } })),
        P.nth(3, (g, u, t) => { g.slow(t, .3, 1); g.extra(u, t, 12 + u.level * 4, 'physical'); })),
      jasper: hero('Marksman', 'carry', { color: 0xd08a3a, ranged: true, base: { range: 5.8, hp: 600 } },
        after({ ...cone({ cd: L(6.5, 4.5), cost: 40, range: 6.2, cone: .45, e: { dmg: D(70, 32), ad: .9, then: (g, u, t) => { if (dist(u, t) < 3.5) g.push(t, u, 2); } } }), ai: (g, u, t) => dist(u, t) < 6.2 + t.r * .5 ? t : null }, (g, u, p) => { const a = angle(u, p); for (const z of u.kegs || []) if (dist(u, z) < 6.2 + z.r * .5 && turn(angle(u, z) - a) < .7) fuse(g, u, z, 'shot'); }),
        charges(keg({ cd: 1, cost: 35, range: 7, radius: 2.4, fuse: 3, link: 5, e: { dmg: D(65, 30), ad: .55, slow: [.3, 1.2] } }), { n: 2, every: L(14, 10) }),
        { ...field({ cd: L(16, 12), cost: 45, range: 6, radius: 2.6, lasts: 3, e: { blind: .7, slow: [.25, .6] } }), ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 7 ? lead(u, t, 14) : null },   // smoke is for champions: the computer does not spend it on troops
        barrage({ cd: L3(95, 75), cost: 90, big: true, range: 11, n: 8, gap: .2, sweep: .9, width: .9, look: 'rock', burst: 1.8, e: { dmg: U(70, 45), ad: .4, push: 1 } }),
        join(P.reload({ shots: 4, s: 1.3, last: { more: 1.8 } }), P.more((g, u, t) => dist(u, t) < 4 ? 1.15 : 1), { hit: spark, spell: spark })),
      wren: hero('Marksman', 'carry', { color: 0xa8d06a, ranged: true, base: { range: 7 } },
        shot({ cd: L(6, 4.5), cost: 35, range: 11, speed: 20, width: .6, look: 'rock', bounce: 2, gain: { dmg: 1.6, speed: 30 }, e: { dmg: D(48, 22), ad: .6 } }),
        toggle({ cd: 2, buff: { as: -.2 }, attack: { dmg: D(10, 6), ad: .2, slow: [.3, 1], cost: 6 } }),
        charges({ ...plus(dash({ cd: 1.2, cost: 25, range: 3.6, speed: 24, self: { next: { n: 1, s: 4, dmg: { n: D(15, 8), ad: .2 }, reset: true } } }), { dmg: D(15, 8), ad: .2 }), ai: kite(3.6, (g, u, t, have) => have > 1 && u.cool > g.time + .3) }, { n: 2, every: L(13, 9) }),   // the computer keeps one hop to get away, and spends the other right after an attack, for the one that comes at once
        bolt({ cd: L3(95, 75), cost: 90, big: true, range: 14, speed: 18, width: 1.2, look: 'rock', burst: { r: 2.8 }, e: { dmg: U(200, 130), ad: .9, stun: [1, 1.25, 1.5] } }),
        { tick(g, u) { if (u.camo || g.time - Math.max(u.swingAt ?? -9, u.castAt ?? -9, u.hitAt ?? -9) < (u.brush ? 1 : 5)) return; bless(g, u, u, 1, { camo: { s: 60, r: 4 }, ambush: { e: { dmg: [16 + 5 * u.level], ad: .3 }, s: 60 } }); } }),
      calyx: hero('Marksman', 'carry', { color: 0xff9ac4, ranged: true },
        bolt({ cd: L(7, 5), cost: 40, range: 10, width: .6, pierce: true, look: 'staple', e: { dmg: D(60, 28), ad: .75, then: sow } }),
        swell({ cd: L(16, 12), cost: 55, range: 7.5, from: 1.6, to: 3.4, lasts: 4, stages: 4, delay: .5, look: 'leaves', e: { dmg: D(12, 5), ad: .07, type: magic, slow: [.25, .7], then: dust } }),
        dash({ cd: L(15, 11), cost: 40, range: 6.5, leap: true, flags: { escape: true } }),
        { ...channel({ cd: L3(100, 80), cost: 100, big: true, radius: 4.6, s: 3, every: .5, move: .7, look: 'leaves', e: { dmg: U(40, 22), ad: .16, slow: [.4, .8], then: sow } }), ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 4.2 && !(u.flow && u.flow.hold) ? u : null },   // the computer lets it storm as soon as a champion is inside
        { hit: sow }),
      rhett: hero('Marksman', 'carry', { color: 0x5ac8ff, ranged: true, hard: 3, resource: { kind: 'heat' } },
        bolt({ cd: L(7, 5), cost: 30, range: 8.5, look: 'bolt', chain: 3, fall: .75, e: { dmg: D(55, 25), ad: .6, type: magic } }),
        summon({ cd: L(18, 14), cost: 35, range: 5, type: 'turret', n: 1, still: true, reach: 6, hp: D(300, 110), hit: D(22, 9), ad: .25, lasts: 14 }),
        boon({ cd: L(15, 12), cost: 50, self: { buff: { ms: .2, s: 4 } } }),
        hold({ cd: L3(95, 75), cost: 40, max: 1.5, range: [10, 24], power: [.55, 1.3], slow: .4, wait: .7, then: (range, x) => bolt({ big: true, range, speed: 70, width: 1.1, pierce: true, look: 'bolt', e: scaled({ dmg: U(210, 130), ad: 1, missing: .3 }, x) }) }),
        { hit(g, u, t) { if (!(u.flow && u.flow.hot > g.time)) return; let from = t; for (const e of g.enemies({ team: u.team, x: t.x, z: t.z }, 4.5).filter(e => e !== t).slice(0, 2)) { g.fx('bolt', { from: { x: from.x, z: from.z }, to: { x: e.x, z: e.z } }); g.extra(u, e, 6 + u.level * 2.5, magic); from = e; } } }),
      sunniva: hero('Marksman', 'carry', { color: 0xffc85a, ranged: true, hard: 3, base: { range: 6.2 } }, ...sunniva,
        { hit(g, u) { u.beats = Math.min(4, (u.beats || 0) + 1); u.beatAt = g.time; }, count: (g, u) => u.beats || 0,
          tick(g, u) { if (u.beats && g.time - u.beatAt > 6) u.beats = 0; if (!u.human && u.flow && u.flow.form && g.ready(u, 2) && !heroes(g, u, 10).length) g.cast(u, 2, u); } }),   // a computer does not walk about with the lance when nobody is near
      marrow: hero('Marksman', 'carry', { color: 0xc8c0a8, ranged: true },
        evolve(shot, { cd: L(7, 5), cost: 40, range: 10, width: .6, pierce: true, look: 'staple', e: { dmg: D(60, 28), ad: .8, leech: .15, plus: perStack('souls', .4) } }, { split: { n: 3, range: 4.5, spread: .7, e: { dmg: D(15, 8), ad: .2 } } }, atLeast('souls', 60)),
        boon({ cd: L(16, 12), cost: 40, hide: 2, flags: { stealth: true }, self: { buff: { ms: .25, s: 2 }, empower: { n: D(30, 15), ad: .3 } } }),
        dash({ cd: L(14, 10), cost: 35, range: 5, leap: true, flags: { escape: true } }),
        evolve(seekers, { cd: L3(95, 75), cost: 100, big: true, radius: 9, n: 8, look: 'staple', e: { dmg: U(90, 55), ad: .45, slow: [.3, 1.5] } }, { n: 12 }, atLeast('souls', 100)),
        join(P3.growth({ name: 'souls', on: { slay: 1, takedown: 6 }, stat: { ad: .25 }, at: [{ n: 25 }, { n: 60 }, { n: 100 }] }), P3.cheat({ cd: 180, stand: { s: 4, back: .3 } }), { count: (g, u) => stacks(u, 'souls'), stats: (g, u) => [{ reach: stacks(u, 'souls') >= 25 ? .6 : 0 }],
          tick(g, u) { if (!u.doom || u.human) return; const t = g.heroes.filter(h => h.alive && h.team !== u.team && g.visible(h) && dist(u, h) < 11).sort((a, b) => dist(u, a) - dist(u, b))[0] || g.enemies(u, 9)[0]; u.think = .7; u.flee = 0; if (t) u.order = { type: 'attack', target: t }; } })),   // a computer on its last stand does not think of running: it shoots
      pippa: hero('Marksman', 'carry', { color: 0xff5aa8, ranged: true, base: { range: 6.6 } },
        charges(shot({ cd: 1, cost: 35, range: 9.5, speed: 20, look: 'orb', split: { n: 3, on: 'hit', range: 4.5, spread: .6, e: { dmg: D(24, 11), ad: .25, type: magic } }, e: { dmg: D(60, 28), ad: .65, type: magic } }), { n: 2, every: L(9, 6) }),
        shot({ cd: L(14, 11), cost: 50, range: 7.5, speed: 16, look: 'orb', stop: { r: 2.2, wait: 1.5, dmg: D(50, 25), ad: .4, type: magic, stun: [.6, .7, .8, .9, 1] } }),
        dash({ cd: L(16, 12), cost: 45, range: 7, leap: true, flags: { escape: true } }),
        afar(channel({ cd: L3(100, 80), cost: 100, big: true, range: 12, radius: 4.2, s: 3, every: .5, rain: 4, drop: 1.5, look: 'tail', e: { dmg: U(50, 28), ad: .22, type: magic, slow: [.25, .8] }, end: { dmg: U(160, 95), ad: .7, type: magic, slow: [.5, 2] } }), (g, u, t) => t.stunned > g.time + .5 || heroes(g, { team: u.team, x: t.x, z: t.z }, 4.2).length > 1),   // up close only at a stunned champion or at several
        { spell(g, u, t) { mark(g, u, t, 'spark', { max: 1, s: 4 }); }, hit(g, u, t) { if (!consume(g, t, 'spark')) return; g.fx('slam', { x: t.x, z: t.z, r: 2.2, color: 0xff5aa8 }); for (const e of g.enemies({ team: u.team, x: t.x, z: t.z }, 2.2)) g.extra(u, e, 16 + 5 * u.level + u.ad * .2, magic); } }),
      halvard: hero('Marksman', 'carry', { color: 0x5a8ab0, ranged: true, base: { range: 5.4, hp: 620, armor: 28 } },
        bolt({ cd: L(13, 10), cost: 50, range: 9, hook: 'in', gap: 3.4, look: 'ribbon', e: { dmg: D(70, 30), ad: .7, slow: [.5, 2], then: haul } }),
        link({ cd: L(15, 11), cost: 45, range: 7, reach: 9.5, s: 2.5, color: 0x5a8ab0, e: { dmg: D(50, 25), ad: .4, slow: [.3, .7] }, end: { dmg: D(30, 15), ad: .3, pull: 1.6, stun: [.75, .85, .95, 1.05, 1.15], then: haul } }),
        plus(cone({ cd: L(14, 10), cost: 40, range: 4.4, cone: .7, e: { dmg: D(40, 20), ad: .4, push: 4, wall: pin }, self: { shield: { n: D(50, 25), ad: .4, s: 3 } } }), pin),
        lob({ cd: L3(105, 85), cost: 100, big: true, range: 9, radius: 3.4, delay: 1.1, e: { dmg: U(220, 140), ad: 1, stun: [1.2, 1.5, 1.8], then: haul } }),
        {}),   // Sea Legs is haul(), called by his four abilities
      kestrel: hero('Marksman', 'carry', { color: 0x8ab8ff, ranged: true, hard: 3, base: { ms: 5.2 } },
        bolt({ cd: L(7, 5), cost: 40, range: 8, width: .5, speed: 24, n: 3, spread: .18, pierce: true, returns: true, e: { dmg: D(32, 15), ad: .35 } }),
        boon({ cd: L(18, 14), cost: 45, flags: { escape: true }, self: { vanish: [1, 1.15, 1.3, 1.45, 1.6], buff: { ms: .3, s: 1.6 } } }),
        charges({ ...dash({ cd: 1, cost: 25, range: 4.5, speed: 24, leap: true, self: { buff: { as: D(.2, .05), s: 3, of: 'wind' } } }), ai: kite(4.5, (g, u) => !u.buffs.some(b => b.of === 'wind' && b.until > g.time + .3)) }, { n: 2, every: L(14, 10) }),   // the computer glides for the attack speed; Updraft is its way out
        deliver({ cd: L3(120, 90), cost: 100, radius: 3, color: 0x8ab8ff, when: .4, give: { shield: { n: U(180, 110), ad: .8, s: 4 } }, also: { shield: { n: U(90, 55), ad: .4, s: 4 } }, e: { dmg: U(120, 80), ad: .6, slow: [.4, 1.5] } }),
        { tick(g, u) { const q = u.trail ||= { x: u.x, z: u.z }, d = Math.min(8, dist(u, q)); q.x = u.x; q.z = u.z; if (u.gust) { if (!u.next) u.gust = u.wind = 0; return; } u.wind = Math.min(100, (u.wind || 0) + d * 100 / 12); if (u.wind < 100) return; u.gust = 1; g.fx('passive', { unit: u }); bless(g, u, u, u.level, { next: { n: 1, s: 600, dmg: { n: byLevel(12, 3), ad: .25 }, e: { then: () => { u.gust = u.wind = 0; bless(g, u, u, 1, { buff: { ms: .25, s: 1.5, of: 'gust' } }); } } } }); },
          count: (g, u) => Math.floor(u.wind || 0) })
    };
  })(),
  // ---------------------------------------------------------------- Support
  // The ten supports are built inside one function, so that what only they need sits right here. Their imports (SUP, SUP2, SUP3) are the last lines of this file
  ...(() => {
    const { make, worthy } = SUP, { charges, forms, channel, toggle, shell, after, quit } = SUP2;
    const { shot, link, ward, swallow, toss, counter, screen, pillars, clone, secret, plus, join, mark, marks, consume, vanish, light, gain, stacks } = SUP3;
    const hurt = (g, f, s = 1.5) => g.time - (f.hitAt || -9) < s, ahead = (p, a, d) => ({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d });
    const home = (g, u, d) => ahead(u, angle(u, g.base(u.team)), d);   // a spot d meters toward the own base
    const pick = (g, u, p, r) => g.friends(u, r + 1).sort((a, b) => dist(a, p) - dist(b, p))[0];   // the friend that ward() of kits3.js takes for an aim at p
    const tower = (g, u, p) => g.solids.some(t => t.alive && t.kind === 'tower' && t.team !== u.team && dist(t, p) < t.range + 1.5);
    // Computer players on the run press every key that is aimed at themselves (ai.js). These say no, unless ok() allows it
    const wary = (s, ok) => { const cast = s.cast; s.cast = function (g, u, p, k, x) { return !u.human && u.flee > g.time && !(ok && ok(g, u)) ? false : cast.call(this, g, u, p, k, x); }; return s; };

    // ---- Bryony: seeds are marks. Thorns and sprouts plant them, Entangle uses them up. The hedge is a raised wall (kits3.js) with thorns beside it
    const seed = n => (g, u, t) => { if (t.kind === 'hero') mark(g, u, t, 'seed', { n, max: 3, s: 6 }); };
    const entangle = bolt({ cd: L(13, 10), cost: 55, range: 9, e: { dmg: D(50, 25), ap: .4, type: magic, per: { tag: 'seed', dmg: .15 }, then: (g, u, t) => { const n = consume(g, t, 'seed'); if (!g.free(t)) g.root(t, .5 + n * .4); } } }), vine = entangle.ai;
    entangle.ai = (g, u, t) => marks(g, t, 'seed') || t.kind !== 'hero' || dist(u, t) < 3 || !g.ready(u, 0) ? vine(g, u, t) : null;   // computer players sow first
    function hedge(o) {
      const wall = pillars(o), n = Math.ceil(o.length / (o.reach * 1.3));
      return plus({ ...wall, cast(g, u, p, k) {
        wall.cast.call(this, g, u, p, k); const a = angle(u, p) + Math.PI / 2, met = new Map();
        for (let i = 0; i <= n; i++) g.zone(u, ahead(p, a, (i / n - .5) * o.length), { r: o.reach, delay: .3, every: .5, lasts: o.lasts - .4, look: 'roots', fire: t => { if ((met.get(t) || 0) > g.time) return; met.set(t, g.time + .4); strike(g, u, t, k, o.near); } });
      }, ai: (g, u, t) => worthy(g, u, t, o) && t.kind === 'hero' && dist(u, t) < o.range - .5 ? ahead(t, angle(u, t), .5) : null }, o.near);   // on the enemy, a little behind it: it is held on our side
    }

    // ---- Reverie: one song at a time. tune() is the song a computer player wants to hear right now; the songs themselves work in her passive
    const SOOTHE = { n: D(5, 3), ap: .02 }, QUICK = { ms: D(.06, .015), as: D(.1, .04) }, REACH = 6.5;
    const tune = (g, u) => {
      const was = u.playing && u.playing.name; if (u.mana < u.maxMana * (was ? .06 : .2)) return null; if (u.flee > g.time) return 'tempo';
      if (was && g.time - u.playing.at < 3) return was;   // a song that has just begun is played for a while
      const pals = g.friends(u, REACH), fight = heroes(g, u, 11).length > 0 && pals.some(f => g.time - f.lastFight < (was === 'tempo' ? 6 : 3));   // a song that plays is kept a little longer
      return pals.some(f => f.hp < f.maxHp * ((fight ? .55 : .85) + (was === 'lull' ? .1 : 0))) ? 'lull' : fight ? 'tempo' : null;
    };
    function song(name, o) {
      const on = toggle({ cd: 1, cost: 20, radius: REACH, ...o, when: (g, u) => tune(g, u) === name,
        on(g, u, k) { quit(g, u, e => e.kind === 'toggle', 'song'); u.playing = { name, k, at: g.time }; u.song = name; },
        off(g, u, why) { if (u.playing && u.playing.name === name) u.playing = null; if (why === 'off') u.hush = g.time; } }), off = on.parts[0], start = on.cast, stop = off.cast;
      on.cast = function (g, u, p, k) { if (!u.human && tune(g, u) !== name) return false; const r = start.call(this, g, u, p, k); if (r !== false) u.flow.live[u.flow.live.length - 1].idle = () => tune(g, u) !== name; return r; };
      off.cast = function (g, u, p, k) { return !u.human && tune(g, u) === name ? false : stop.call(this, g, u, p, k); };
      on.aid = (g, u) => tune(g, u) === name ? u : null; return on;
    }
    const NOTE = { dmg: D(60, 30), ap: .5, type: magic, plus: (g, u, t, k) => u.song === 'tempo' ? at(D(25, 12), k) + u.ap * .15 : 0, then: (g, u, t, k) => { if (u.song === 'lull') g.sleep(t, at(L(1, 1.8), k)); else if (u.song === 'tempo') g.slow(t, .5, 1.5); } };
    const chord = wary(plus(boon({ cd: L(8, 6), cost: 40, big: true, reach: 8, color: 0xc88aff, self: { next: { n: 1, s: 6, range: 2, reset: true, e: NOTE } } }), NOTE)), strum = chord.ai;
    chord.ai = (g, u, t) => u.next && u.next.until > g.time ? null : strum(g, u, t);
    const BEAT = { dmg: U(28, 16), ap: .1, type: magic, slow: [.45, .8] };
    const crescendo = channel({ cd: L3(110, 85), cost: 100, big: true, radius: REACH, s: 2.5, every: .5, e: BEAT, end: { sleep: [1.5, 2, 2.5] },
      tick(g, u, p, k, n) { g.fx('ring', { x: u.x, z: u.z, r: REACH, color: 0xc88aff }); for (const t of g.enemies(u, REACH)) strike(g, u, t, k, BEAT, .6 + n * .2); } }), play = crescendo.cast;
    crescendo.cast = function (g, u, p, k) { const r = play.call(this, g, u, p, k); if (r !== false) u.flow.live[u.flow.live.length - 1].use = () => heroes(g, u, REACH + 1).length > 0; return r; };   // computer players stop when nobody listens
    crescendo.ai = (g, u, t) => { if (t.kind !== 'hero' || dist(u, t) > REACH * .75) return null; const n = heroes(g, u, REACH * .85).length; return n > 1 || (g.friends(u, 8).length > 1 && t.hp < t.maxHp * .7) ? u : null; };

    // ---- Alder: two stances on E. The ultimate is the same ability in both
    const hands = nova({ cd: L3(115, 90), cost: 100, big: true, radius: 4.5, e: { dmg: U(120, 80), hp: .04, type: magic, stun: [1, 1.25, 1.5] }, ally: { heal: { n: U(120, 80), hp: .04 } } });
    const CALM = { shield: { n: D(20, 10), hp: .02, s: 2.5 } }, needy = (g, u) => g.friends(u, 7).some(f => f.hp < f.maxHp * .5);
    const stance = forms(
      [aid({ cd: L(12, 9), cost: 50, range: 7, also: true, give: { heal: { n: D(50, 26), ap: .3, hp: .02 } } }),
        aid({ cd: L(14, 10), cost: 40, range: 7, other: true, to: true, give: { shield: { n: D(60, 30), hp: .05, s: 3 } }, also: { shield: { n: D(30, 15), hp: .03, s: 3 } } }), hands],
      [cone({ cd: L(8, 6), cost: 35, range: 3, cone: .8, e: { dmg: D(55, 25), hp: .02, push: 3, slow: [.3, 1] } }),
        counter({ cd: L(15, 11), cost: 35, s: 1.5, basic: 'all', spell: 'first', reach: 4.5, color: 0xe8a05a, e: { dmg: D(45, 20), hp: .02, stun: .75 } }), hands],
      { key: 'E', cd: L(4, 3), color: 0xe8a05a, names: ['Calm', 'Fist'], stats: [{ armor: 15, mr: 15 }, { as: .25 }], enter: [CALM, { next: { n: 1, s: 4, dmg: { n: D(15, 10), ad: .3 }, dash: 3.5, reset: true } }],
        ai: (g, u, t, fist) => fist ? needy(g, u) || u.hp < u.maxHp * .3 : t.kind === 'hero' && dist(u, t) < 5 && !needy(g, u) && u.hp > u.maxHp * .45 });
    plus(wary(stance[2], (g, u) => !!u.flow.form), CALM).aid = (g, u) => u.flow && u.flow.form && (needy(g, u) || !heroes(g, u, 9).length) ? u : null;   // back to calm for a friend in need, and when the fight is over

    // ---- Tilly: a wrench that waits, stations in store, a double that runs the other way, and a dome that stops what flies
    const boots = o => make(o, { aim: 'point', range: o.range, jump: true, cast(g, u, p, k) {
      const a = angle(u, p); u.double = clone(g, u, { x: u.x, z: u.z }, { lasts: o.lasts, deal: o.deal, take: o.take, fool: o.fool, march: ahead(u, a + Math.PI, o.run) });
      g.fx('smoke', { x: u.x, z: u.z }); bless(g, u, u, k, o.self); g.dash(u, p, { range: Math.max(1.5, Math.min(o.range, dist(u, p))), speed: 24, leap: true });
    }, ai: () => null });
    const DOME = { cd: L3(110, 85), cost: 100, shape: 'circle', range: 7, radius: 3.6, lasts: 4, lobs: true }, MEND = { heal: { n: U(18, 10), ap: .05 } };
    const dome = plus(after(screen(DOME), (g, u, p, k) => g.zone(u, p, { r: DOME.radius, delay: .1, every: .5, lasts: DOME.lasts, look: 'calm', fire: () => {}, help: f => bless(g, u, f, k, MEND) })), MEND);
    dome.ai = () => null; dome.aid = (g, u, f) => { const foes = heroes(g, f, 10); return dist(u, f) < DOME.range && hurt(g, f, 1) && f.hp < f.maxHp * .65 && foes.some(h => h.range > 3) && (foes.length > 1 || f.hp < f.maxHp * .4) ? f : null; };   // over a friend under fire
    const gadgets = (g, u) => { const list = g.zones.filter(z => z.src === u && z.on && (z.wall || z.help)); if (u.double && u.double.alive) list.push({ x: u.double.x, z: u.double.z, r: 2.5 }); return list; };

    // ---- Vey: the passive counts the tolls. Q rings twice over the same ground, the sanctuary ends with a toll
    const tolls = o => make(o, { aim: 'self', range: 0, radius: o.radius, cast(g, u, p, k) {
      [o.e, o.land].forEach((e, i) => g.later(i * .45, () => { if (!u.alive) return; const r = i ? o.radius : o.inner; g.fx(i ? 'ring' : 'slam', { x: u.x, z: u.z, r, color: o.color }); for (const t of g.enemies(u, r)) strike(g, u, t, k, e); }));
    }, ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.inner + .6 ? u : null });
    const HAVEN = { cd: L(26, 18), cost: 60, range: 7, color: 0xd8b060, give: { stasis: 1.75 }, when: .3 }, KNELL = { dmg: D(50, 22), hp: .02, type: magic };
    const haven = plus(after(ward(HAVEN), (g, u, p, k) => { const f = pick(g, u, p, HAVEN.range); g.later(1.75, () => { if (!f.alive) return; g.fx('ring', { x: f.x, z: f.z, r: 3.4, color: 0xd8b060 }); for (const t of g.enemies(f, 3.4)) strike(g, u, t, k, KNELL); }); }), KNELL);

    // ---- Oriel: the link goes to whoever fights hardest; the halo and the chorus keep friends alive
    const wing = link({ cd: L(16, 12), cost: 50, to: 'ally', range: 7.5, reach: 10, s: 5, color: 0xfff0c8, give: { heal: { n: D(5, 2.5), ap: .02 } }, both: { ms: .12 }, share: .25 });
    wing.aid = (g, u) => u.hp < u.maxHp * .4 ? null : g.friends(u, 7.5).filter(f => f !== u && g.time - f.lastFight < 2 && !(f.shared && f.shared.until > g.time)).sort((a, b) => b.ad * b.as * (hurt(g, b, 2) ? 1.5 : 1) - a.ad * a.as * (hurt(g, a, 2) ? 1.5 : 1))[0] || null;
    const chorus = nova({ cd: L3(130, 100), cost: 100, big: true, radius: 8, fx: 'ring', color: 0xfff0c8, ally: { heal: { n: U(60, 40), ap: .2 }, rescue: { s: 3, back: [.25, .3, .35] } } });
    chorus.ai = () => null; chorus.aid = (g, u, f) => dist(u, f) < 7.5 && f.hp < f.maxHp * .22 && hurt(g, f, 1) && heroes(g, f, 9).length ? u : null;   // when somebody is about to die

    // ---- Gribble: with a friend in the belly a computer player hops home and spits it out where it is safe
    const leap = charges(dash({ cd: .8, cost: 30, range: 6, leap: true, flags: { escape: true } }), { n: 2, every: L(16, 12) });
    const belly = swallow({ cd: L3(90, 70), cost: 100, range: 6.5, s: 3, far: 6, when: .4, color: 0x7ad04a, give: { heal: { n: U(100, 70), ap: .3 } }, out: { shield: { n: U(80, 50), ap: .3, s: 3 } } }), gulp = belly.aid, full = u => u.load && !u.load.off;
    belly.aid = (g, u, f) => !full(u) ? gulp(g, u, f) : !heroes(g, u, 7).length || u.load.until - g.time < .5 ? home(g, u, 6) : null;
    leap.aid = (g, u) => full(u) && heroes(g, u, 8).length ? home(g, u, 6) : null;

    // ---- Yara: a prophecy remembers the health of its victim and takes a share of what was lost since, exactly. Her passive also keeps three seconds of everybody's health for the hourglass
    const fate = (g, u, t, share, s) => {
      if (t.kind !== 'hero' || !t.alive) return; const old = t.fate && t.fate.until > g.time ? t.fate : null; if (old && old.share >= share) return;
      const rec = t.fate = { by: u, hp: old ? old.hp : t.hp, share, until: g.time + s }; g.fx('mark', { unit: t, n: old ? 2 : 1, name: 'fate' });
      g.later(s, () => { if (t.fate !== rec) return; t.fate = null; const lost = rec.hp - t.hp; if (t.alive && lost > 1) { g.fx('passive', { unit: u }); g.flat(u, t, lost * share); } });
    };
    const sands = (g, u) => { for (const f of g.heroes) if (f.team === u.team && f.alive) { const q = f.sands ||= []; q.push([g.time, f.hp]); while (q[0][0] < g.time - 3.2) q.shift(); } };
    const GLASS = { cd: L(28, 20), cost: 60, range: 7.5, color: 0xe8b85a, give: { stasis: 2 }, when: .3 }, BACK = { heal: { n: D(30, 15), ap: .2 } };
    const glass = plus(after(ward(GLASS), (g, u, p, k) => { const f = pick(g, u, p, GLASS.range), lost = Math.max(f.hp, ...(f.sands || []).map(q => q[1])) - f.hp; g.later(2, () => { if (!f.alive) return; bless(g, u, f, k, BACK); g.mend(u, f, lost * .35); }); }), BACK);
    const fray = (g, u, h) => g.heroes.some(f => f.alive && f.team === u.team && f !== u && dist(f, h) < 8 && g.time - f.lastFight < 2);   // teammates are fighting it
    const eye = o => make(o, { aim: 'map', range: 999, radius: o.radius, global: true, cast(g, u, p, k) {
      const met = new Set(); g.zone(u, p, { r: o.radius, delay: o.delay, every: .5, lasts: o.lasts, look: 'attention', fire: t => { if (met.has(t)) return; met.add(t); strike(g, u, t, k, o.e); fate(g, u, t, at(o.share, k), o.s); } });
      g.later(o.delay, () => light(g, u.team, p, o.radius, o.lasts));
    }, ai: (g, u, t) => t.kind === 'hero' && fray(g, u, t) && (t.hp < t.maxHp * .8 || heroes(g, { team: u.team, x: t.x, z: t.z }, o.radius).length > 1) ? { x: t.x + (t.moving ? t.vx : 0) * o.delay * .5, z: t.z + (t.moving ? t.vz : 0) * o.delay * .5 } : null,
      scout: (g, u) => { const t = g.heroes.filter(h => h.alive && h.team !== u.team && g.visible(h) && g.spotted(h, u.team) && dist(u, h) > 14 && h.hp < h.maxHp * .8 && fray(g, u, h)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; return t ? { x: t.x, z: t.z } : null; } });

    // ---- Otto: every helping that feeds somebody makes the whole team heartier, for good
    const serve = (g, u, n = 1) => { const was = stacks(u, 'stew'), now = gain(g, u, 'stew', n, { max: 50 }); if (now !== was) for (const f of g.heroes) if (f.team === u.team) { f.buffs = f.buffs.filter(b => b.of !== 'stew'); f.buffs.push({ of: 'stew', until: 1e9, hp: now * 3 }); g.stats(f); } };
    const ration = o => make(o, { aim: 'point', range: o.range, radius: o.radius, cast(g, u, p, k) {
      const z = g.zone(u, p, { r: o.radius, delay: .4, every: .25, lasts: o.lasts, look: 'corn', from: { x: u.x, z: u.z }, fire: () => {}, help: f => { if (z.eaten || f === u) return; z.eaten = true; z.end = g.time; const hungry = f.hp < f.maxHp; bless(g, u, f, k, o.give); if (hungry) serve(g, u); } });
    }, ai: () => null, aid: (g, u, f) => f !== u && f.hp < f.maxHp * .8 && dist(u, f) < o.range ? { x: f.x + (f.moving ? f.vx : 0) * .35, z: f.z + (f.moving ? f.vz : 0) * .35 } : null });
    const LID = { cd: L(13, 10), cost: 50, range: 7, reach: 3.5, far: 7, color: 0xe86a4a, give: { shield: { n: D(65, 30), hp: .05, s: 3 } }, self: { shield: { n: D(35, 15), hp: .03, s: 3 } }, land: { r: 2.5, dmg: D(50, 25), hp: .03, slow: [.4, 1.5] } };
    const guest = (g, u) => { const f = u.guest; return f && f.alive && dist(u, f) < LID.reach && !f.carried && !(f.frozen > g.time) ? f : null; };   // the teammate under the lid, if it is close enough to be thrown
    const lid = twice(make(LID, { aim: 'point', range: LID.range, cast(g, u, p, k) {
      const f = u.guest = g.friends(u, LID.range + 1).filter(h => h !== u).sort((a, b) => dist(a, p) - dist(b, p))[0] || null; if (f) { g.fx('tether', { from: u, to: f, color: LID.color }); bless(g, u, f, k, LID.give); } bless(g, u, u, k, LID.self);
    }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 6 && hurt(g, u, 1) ? u : null }), { nums: [], cast(g, u, p, k) { const f = guest(g, u); if (!f) return false; toss(g, u, f, ahead(u, angle(u, p), Math.max(1.5, Math.min(LID.far, dist(u, p)))), k, LID); }, ai: () => null }, 3);
    lid.aid = (g, u, f) => {   // computer players shield whoever is being hit; they throw a friend in danger home, and a brawler who is chasing somebody at its prey (never the player)
      const open = u.again && u.again[2] && u.again[2].until > g.time, o = open && guest(g, u);
      if (!open) return f !== u && dist(u, f) < LID.range && (f.hp < f.maxHp * .6 || (hurt(g, f, 1) && f.hp < f.maxHp * .9)) ? f : null; if (!o) return null;
      if (o.hp < o.maxHp * .35 && hurt(g, o) && heroes(g, o, 7).length) return home(g, u, LID.far);
      const t = !o.human && o.range < 3 && o.hp > o.maxHp * .6 && o.order && o.order.type === 'attack' && o.order.target, d = t && t.kind === 'hero' && t.alive ? dist(u, t) : 0;
      return d > 4 && d < LID.far + 1 && dist(o, t) > 3 && t.hp < t.maxHp * .75 && !tower(g, u, t) ? { x: t.x, z: t.z } : null;
    };
    const FEAST = 5.5, HEARTY = { buff: { hp: U(200, 100), as: .25, s: 8 } };
    const feast = channel({ cd: L3(120, 95), cost: 100, radius: FEAST, s: 3, every: .5, move: .4, color: 0xe86a4a, ally: { heal: { n: U(22, 14), hp: .008 } },
      stop(g, u, why, st) { if (why !== 'done' || !u.alive) return; let n = 0; g.fx('ring', { x: u.x, z: u.z, r: FEAST, color: 0xe86a4a }); for (const f of g.friends(u, FEAST)) { if (f !== u && f.hp < f.maxHp) n++; bless(g, u, f, st.k, HEARTY); } if (n) serve(g, u, n); } });
    feast.aid = (g, u) => { const pals = g.friends(u, FEAST), low = pals.filter(f => f.hp < f.maxHp * .6).length; return low > 1 || (low && pals.some(f => f.hp < f.maxHp * .35)) ? u : null; };

    // ---- Maris: whatever her water moves against a wall is stunned there (the wall key of kits3.js)
    const WALL = { stun: 1, dmg: D(30, 15), ap: .2, type: magic };
    const dive = o => make(o, { aim: 'point', range: o.range, jump: true, cast(g, u, p, k) {
      const d = Math.max(1.5, Math.min(o.range, dist(u, p))); vanish(g, u, d / o.speed + .4, true); bless(g, u, u, k, o.self); g.dash(u, p, { range: d, speed: o.speed, through: t => strike(g, u, t, k, o.e) });
    }, ai: () => null });
    const PEARL = { cd: L(22, 16), cost: 60, range: 8, color: 0x5ad8e8, give: { stasis: 1.5 }, when: .3 }, SHELL = { shield: { n: D(60, 30), ap: .35, s: 3 } }, SPLASH = { dmg: D(40, 18), ap: .3, type: magic, slow: [.4, 1.5], wall: WALL };
    const pearl = plus(after(ward(PEARL), (g, u, p, k) => { const f = pick(g, u, p, PEARL.range); g.later(1.5, () => { if (!f.alive) return; bless(g, u, f, k, SHELL); g.fx('ring', { x: f.x, z: f.z, r: 3, color: 0x5ad8e8 }); for (const t of g.enemies(f, 3)) { g.push(t, f, 2.5); strike(g, u, t, k, SPLASH); } }); }), SHELL, SPLASH);
    const SURGE = { stun: [1.25, 1.5, 1.75], dmg: U(60, 40), ap: .2, type: magic };

    const all = {
      bryony: hero('Support', 'support', { color: 0x6ab04a, style: 'witch', ranged: true },
        bolt({ cd: L(7, 5), cost: 50, range: 8, width: .5, n: 3, spread: .2, e: { dmg: D(40, 18), ap: .35, type: magic, then: seed(1) } }),
        charges(secret(trap({ cd: 1, cost: 35, range: 7, radius: 1.6, arm: .8, lasts: 20, look: 'roots', e: { dmg: D(45, 20), ap: .35, type: magic, slow: [.4, 1.5], then: seed(2) } })), { n: 2, every: L(18, 13) }),
        entangle,
        hedge({ cd: L3(110, 85), cost: 100, big: true, range: 9, length: 10, thick: .7, reach: 2, lasts: 4, look: 'trees', e: { dmg: U(120, 80), ap: .5, type: magic, root: 1.2 }, near: { dmg: U(16, 10), ap: .06, type: magic, slow: [.4, .7] } }),
        P.spell((g, u, t) => { if (t.kind === 'hero' && (u.thumbAt || 0) < g.time) { const f = weakest(g, u, 7); if (f) { u.thumbAt = g.time + 3; g.mend(u, f, 12 + u.level * 3 + u.ap * .06); } } })),
      reverie: hero('Support', 'support', { color: 0xc88aff, ranged: true },
        chord,
        plus(song('lull', { drain: D(8, 2) }), { heal: SOOTHE }),
        song('tempo', { drain: D(6, 1.5) }),
        crescendo,
        { cast(g, u) { if (u.hush === g.time) return; u.notes = ((u.notes || 0) + 1) % 3; if (!u.notes) { const f = weakest(g, u, 8); if (f) g.shield(f, 30 + u.level * 6 + u.ap * .2, 3); } },
          tick(g, u) {
            const s = u.playing; if (!s || !u.alive) return; if ((u.bar = !u.bar)) g.fx('ring', { x: u.x, z: u.z, r: REACH, color: 0xc88aff });
            for (const f of g.friends(u, REACH)) if (s.name === 'lull') g.mend(u, f, at(SOOTHE.n, s.k) + u.ap * SOOTHE.ap); else { f.buffs = f.buffs.filter(b => b.of !== 'tempo'); f.buffs.push({ of: 'tempo', until: g.time + .9, ms: at(QUICK.ms, s.k), as: at(QUICK.as, s.k) }); g.stats(f); }
          } }),
      alder: hero('Support', 'support', { color: 0xe8a05a, style: 'warden', frame: 'Fighter', resource: { kind: 'energy' } },
        ...stance,
        { tick(g, u) { if (!u.flow || !u.flow.form) for (const f of g.friends(u, 7)) if (f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + 1.2 + u.level * .3); },
          hit(g, u, t) { if (u.flow && u.flow.form) { u.mana = Math.min(u.maxMana, u.mana + 12); g.extra(u, t, 8 + u.level * 1.5, magic); } } }),
      tilly: hero('Support', 'support', { color: 0x5ad0b0, ranged: true },
        shot({ cd: L(11, 8), cost: 50, range: 8.5, speed: 20, width: .6, look: 'rock', color: 0x5ad0b0, stop: { r: 2.2, wait: 1.5, dmg: D(65, 30), ap: .5, type: magic, stun: [.7, .8, .9, 1, 1.1] } }),
        charges(field({ cd: 1, cost: 40, range: 6, radius: 2.4, lasts: 4, ally: { heal: { n: D(7, 3), ap: .03 } } }), { n: 2, every: L(16, 12) }),
        boots({ cd: L(18, 14), cost: 45, range: 5.5, run: 4, lasts: 4, deal: .25, take: 1.5, fool: .65, flags: { escape: true }, self: { buff: { ms: .3, s: 1.5 } } }),
        dome,
        P.tick((g, u) => { const list = gadgets(g, u); if (list.length) for (const f of g.friends(u, 30)) if (list.some(z => dist(z, f) < z.r + .5)) { f.buffs = f.buffs.filter(b => b.of !== 'tinker'); f.buffs.push({ of: 'tinker', until: g.time + .9, armor: 10 + u.level, mr: 10 + u.level }); g.stats(f); } })),
      vey: hero('Support', 'support', { color: 0xd8b060, style: 'warden', frame: 'Tank', base: { mana: 400 } },
        tolls({ cd: L(11, 8), cost: 45, inner: 2.6, radius: 4.6, color: 0xd8b060, e: { dmg: D(55, 25), hp: .025, type: magic }, land: { dmg: D(25, 12), hp: .01, type: magic, slow: [.4, 1.5] } }),
        haven,
        dash({ cd: L(14, 10), cost: 45, range: 6, stop: true, e: { dmg: D(50, 25), hp: .03, lift: .7 } }),
        shell({ cd: L3(115, 90), cost: 100, big: true, radius: 4.4, delay: 1.75, e: { dmg: U(160, 100), hp: .05, type: magic, stun: [1, 1.25, 1.5] } }),
        P.spell((g, u, t) => { if (mark(g, u, t, 'ring', { max: 2, s: 4 }) > 1) { consume(g, t, 'ring'); g.stun(t, 1); } })),
      oriel: hero('Support', 'support', { color: 0xfff0c8, ranged: true, hard: 1, base: { hp: 625, armor: 30 } },
        shot({ cd: L(8, 6), cost: 50, range: 9.5, speed: 24, width: .7, look: 'shard', e: { dmg: D(60, 30), ap: .5, type: magic, slow: [.3, 1] }, split: { n: 3, spread: .4, range: 5, on: 'hit', e: { dmg: D(35, 18), ap: .3, type: magic, slow: [.3, 1] } } }),
        aid({ cd: L(9, 7), cost: 55, range: 8, also: { heal: { n: D(25, 12), ap: .15 } }, give: { heal: { n: D(70, 32), ap: .45, lost: .1 } } }),
        wing,
        chorus,
        P.tick((g, u) => { for (const f of g.friends(u, 8)) if (f.hp < f.maxHp * .3 && (f.haloAt || 0) < g.time) { f.haloAt = g.time + 30; g.shield(f, 50 + u.level * 12 + u.ap * .3, 3); g.fx('ring', { x: f.x, z: f.z, r: 1.4, color: 0xfff0c8 }); } })),
      gribble: hero('Support', 'support', { color: 0x7ad04a, style: 'witch', ranged: true, hard: 3 },
        bolt({ cd: L(13, 10), cost: 50, range: 8, speed: 28, hook: 'in', gap: 3, look: 'ribbon', e: { dmg: D(55, 25), ap: .45, type: magic, slow: [.3, 1] } }),
        duel({ key: 'W', cd: L(18, 14), cost: 65, range: 7, e: { dmg: D(30, 15), ap: .2, type: magic, frog: [1.2, 1.4, 1.6, 1.8, 2] } }),
        leap,
        belly,
        P.more((g, u, t) => (t.frog || 0) > g.time || (t.slowed && t.slowed.some(s => s.until > g.time)) ? 1.1 : 1)),
      yara: hero('Support', 'support', { color: 0xe8b85a, ranged: true },
        bolt({ cd: L(7, 5), cost: 50, range: 9.5, e: { dmg: D(65, 32), ap: .6, type: magic, slow: [.35, 1.5] } }),
        glass,
        lob({ cd: L(14, 11), cost: 55, range: 8.5, radius: 2.2, delay: .9, e: { dmg: D(45, 22), ap: .35, type: magic, root: [1, 1.1, 1.2, 1.3, 1.4] } }),
        eye({ cd: L3(110, 85), cost: 100, radius: 6, delay: 1, lasts: 5, share: [.15, .2, .25], s: 4, e: { dmg: U(60, 40), ap: .3, type: magic } }),
        join(P.tick(sands), P.spell((g, u, t) => fate(g, u, t, .08, 3)))),
      otto: hero('Support', 'support', { color: 0xe86a4a, style: 'warden', frame: 'Tank', hard: 1, base: { mana: 400 } },
        cone({ cd: L(11, 8), cost: 40, range: 2.8, cone: .9, e: { dmg: D(55, 25), hp: .025, stun: [.6, .7, .8, .9, 1] } }),
        charges(ration({ cd: 1, cost: 30, range: 7, radius: 1.3, lasts: 6, give: { heal: { n: D(40, 18), hp: .015 } } }), { n: 3, every: L(11, 8) }),
        lid,
        feast,
        { start(g, u) { u.count = 0; }, count: (g, u) => stacks(u, 'stew') }),
      maris: hero('Support', 'support', { color: 0x5ad8e8, ranged: true },
        dive({ cd: L(14, 10), cost: 45, range: 6, speed: 18, flags: { escape: true }, self: { buff: { ms: .2, s: 1.5 } }, e: { dmg: D(60, 28), ap: .5, type: magic, push: 2, slow: [.3, 1.2], wall: WALL } }),
        pearl,
        shot({ cd: L(14, 11), cost: 55, range: 8, speed: 18, look: 'bubble', color: 0x5ad8e8, stop: { r: 3, wait: 1.5, dmg: D(55, 25), ap: .4, type: magic, slow: [.35, 1.5], wall: WALL, then: (g, u, t) => { const o = u.orb, q = o && (o.shot || o); if (q) g.pull(t, q, .8); } } }),
        plus(bolt({ cd: L3(115, 90), cost: 100, big: true, range: 16, speed: 15, width: 3, pierce: true, look: 'tide', e: { dmg: U(150, 100), ap: .6, type: magic, lift: .5, push: 4.5, slow: [.4, 1.5], wall: SURGE } }), SURGE),
        {})
    };
    // Alder's pictures stay with their abilities: Mending Chant (painted for W) is now the calm face of Q, Guardian Step (painted for E) the calm face of W, Palm Strike the fist face of Q
    { const [q, w] = all.alder.skills, n = all.alder.passive.icon; q.icon = q.parts[0].icon = n + 2; q.parts[1].icon = n + 1; w.icon = w.parts[0].icon = n + 3; }
    return all;
  })()
};
import * as SUP from './kits.js';
import * as SUP2 from './kits2.js';
import * as SUP3 from './kits3.js';
