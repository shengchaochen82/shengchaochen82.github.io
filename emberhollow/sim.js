// Emberhollow: the rules of the game, free of any graphics so that it can also run headless.
// Blue starts on the left, red on the right. Distances are in meters, time in seconds. Team 2 are the beasts of the jungle.
import { Field, BEASTS } from './maps.js';
import { ITEMS, BUILDS, SLOTS, quote } from './items.js';
import { MORE } from './heroes.js';
import { LATEST, PASSIVES } from './heroes2.js';
import { ROSTER } from './roster.js';
import { bundle, recommend, check, listOf } from './runes.js';
import { teach } from './ai.js';
import { SPELLS, fit, suit } from './spells.js';
import { equip } from './kits3.js';
import { read } from './tales.js';
import { start, tick, sway, bountyOf, assist, reap, charge } from './goals.js';
import { enroll, face, release } from './kits2.js';
import { watch } from './sight.js';
import { keep } from './ledger.js';

export { ITEMS, SPELLS };
export const MAX_LEVEL = 18;
export const XP = [0, 180, 420, 720, 1080, 1500, 1980, 2520, 3120, 3780, 4500, 5280, 6120, 7020, 8000, 9060, 10200, 11420];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const at = (list, rank) => list[Math.min(rank, list.length) - 1];

// ---------------------------------------------------------------- Champions
// aim: 'line' (direction), 'point' (ground), 'self'. ai(g, u, target) returns where to cast, or null.
const lead = (u, t, speed) => {
  const d = dist(u, t) / speed;
  return { x: t.x + (t.moving ? t.vx * d : 0) * 0.8, z: t.z + (t.moving ? t.vz * d : 0) * 0.8 };
};

// The eight below are written by hand. What they share with the newer champions comes from the blocks: K is kits.js, K2 kits2.js (the flow of casting), K3 kits3.js (combat state)
import * as K from './kits.js'; import * as K2 from './kits2.js'; import * as K3 from './kits3.js';
const flat = n => [n, n, n, n, n], angle = (a, b) => Math.atan2(b.z - a.z, b.x - a.x), val = (x, k) => Array.isArray(x) ? at(x, k) : x, times = (list, x) => list.map(n => Math.round(n * x));
const keyed = (first, list) => { list.forEach((s, i) => { s.key = 'QWER'[i]; s.icon = first + i; }); return list; };   // keys and icons for the four abilities that come out of forms()
// The store of an ability with charges: n more uses at once, the next one s seconds sooner, or (n < 0) all of them gone. Says how many there were
function store(skill, g, u, n, s = 0) {
  const i = 'QWER'.indexOf(skill.key), k = u.ranks[i]; if (!k) return 0; const S = skill.stock, max = val(S.n, k), st = S.see(g, u, k), had = st.n;
  if (n < 0) { if (had >= max) st.at = g.time + val(S.every, k) * 100 / (100 + u.haste); st.n = 0; }
  else { if (st.n < max && s) st.at -= s; st.n = Math.min(max, st.n + n); if (st.n >= max) st.at = 0; S.see(g, u, k); }
  u.cds[i] = st.n < 1 ? Math.max(g.time, st.at) : had ? u.cds[i] : Math.min(u.cds[i], g.time + .25); return had;
}
const stored = (skill, g, u) => { const k = u.ranks['QWER'.indexOf(skill.key)]; return k ? skill.stock.see(g, u, k).n : 0; };

export const CHAMPIONS = {
  ada: (() => {
    // Two stars in store, three from the third rank: the charges of Star Bolt. The eye gathers one for every champion it catches, an Afterlight attack on a champion brings the next one closer, the comet takes them all along
    const bolt = K2.charges({ key: 'Q', icon: 0, aim: 'line', range: 11, width: 0.7, cd: flat(0.6), cost: [30, 33, 36, 39, 42], nums: [['damage', [50, 72, 94, 116, 138], { ap: 0.4 }]],
      cast(g, u, p, k) { g.shoot(u, p, { speed: 19, range: 11, r: 0.7, look: 'bolt', hit: t => { g.damage(u, t, at([50, 72, 94, 116, 138], k) + u.ap * 0.4, 'magic'); g.slow(t, 0.3, 1.2); } }); },
      ai: (g, u, t) => dist(u, t) < 10 && !g.blocked(u, t, 0.9) && (t.kind === 'hero' || stored(bolt, g, u) >= val(bolt.stock.n, u.ranks[0])) ? lead(u, t, 19) : null }, { n: [2, 2, 3, 3, 3], every: [10, 9.5, 9, 8.5, 8] });
    const comet = (g, u, k) => (at([230, 350, 470], k) + u.ap * 0.9) * (1 + 0.1 * stored(bolt, g, u));
    return {
      role: 'Mage', spot: 'mid', color: 0x5ea8ff, ranged: true, difficulty: 2,
      base: { hp: 590, mana: 420, ad: 50, armor: 24, mr: 30, as: 0.66, range: 6, ms: 5.0, ap: 0 },
      grow: { hp: 88, mana: 34, ad: 3, armor: 4, mr: 1.2, as: 0.02 },
      passive: { icon: 92, count: (g, u) => stored(bolt, g, u), cast(g, u) { u.glow = g.time + 5; },
        hit(g, u, t) { if (u.glow > g.time) { u.glow = 0; g.extra(u, t, 20 + u.level * 7 + u.ap * 0.3, 'magic'); if (t.kind === 'hero') store(bolt, g, u, 0, 2); } } },
      skills: [
        bolt,
        { key: 'W', icon: 1, aim: 'point', range: 9.5, radius: 2.5, cd: [13, 12, 11, 10, 9], cost: [70, 75, 80, 85, 90], nums: [['damage', [70, 110, 150, 190, 230], { ap: 0.6 }]],
          cast(g, u, p, k) {
            g.zone(u, p, { r: 2.5, delay: 0.7, look: 'attention', fire: t => { g.damage(u, t, at([70, 110, 150, 190, 230], k) + u.ap * 0.6, 'magic'); g.stun(t, 1.0); if (t.kind === 'hero') store(bolt, g, u, 1); } });
          },
          ai: (g, u, t) => dist(u, t) < 9 ? lead(u, t, 14) : null },
        { key: 'E', icon: 2, aim: 'point', range: 5.5, cd: [18, 16, 14, 12, 10], cost: [60, 60, 60, 60, 60],
          cast(g, u, p) { g.fx('blink', { x: u.x, z: u.z, color: 0x5ea8ff }); g.place(u, p); g.fx('blink', { x: u.x, z: u.z, color: 0x5ea8ff }); }, escape: true },
        { key: 'R', icon: 3, aim: 'map', global: true, range: 400, width: 1.6, cd: [70, 58, 46], cost: [100, 100, 100], nums: [['damage', [230, 350, 470], { ap: 0.9 }]],
          cast(g, u, p, k) {   // the lance as it always was for 24 meters, and from its tip the comet flies on to the end of the map
            const a = angle(u, p), n = comet(g, u, k), met = new Set(), hit = t => { if (!met.has(t)) { met.add(t); g.damage(u, t, n, 'magic'); } }, tip = { x: u.x + Math.cos(a) * 23, z: u.z + Math.sin(a) * 23 };
            store(bolt, g, u, -1); g.root(u, 0.65);
            g.beam(u, tip, { range: 24, r: 1.6, delay: 0.6, fire: hit });
            g.later(0.6, () => { if (u.alive) g.shoot({ ...u, x: tip.x, z: tip.z }, { x: tip.x + Math.cos(a), z: tip.z + Math.sin(a) }, { src: u, speed: 44, range: 400, r: 1.6, look: 'bolt', pierce: true, hit }); });
          },
          ai: (g, u, t) => { const d = dist(u, t); return d < 20 && (t.hp < 280 + u.ap + u.level * 26 || t.stunned > g.time + 0.4) ? { x: t.x, z: t.z } : null; },
          scout: (g, u) => {   // somebody far away who would not survive it
            const t = g.heroes.filter(h => h.alive && h.team !== u.team && g.visible(h) && g.spotted(h, u.team) && !g.atHome(h) && dist(u, h) > 20 && h.hp < comet(g, u, u.ranks[3]) * 0.55).sort((a, b) => a.hp - b.hp)[0]; if (!t) return null;
            const s = 0.6 + Math.max(0, dist(u, t) - 24) / 44; return { x: t.x + (t.moving ? t.vx : 0) * s * 0.8, z: t.z + (t.moving ? t.vz : 0) * s * 0.8 };
          } }
      ]
    };
  })(),
  overfit: (() => {
    // Tempered steel: a stack for every blow from a champion, three for every attacker who strikes the locked gates. Vault Slam reads them. The hoard grows for good
    const temper = (g, u, n = 1) => { const s = u.data && u.data.until > g.time ? u.data : (u.data = { n: 0 }); s.n = Math.min(10, s.n + n); s.until = g.time + 5; u.buffs = u.buffs.filter(b => b.of !== 'data'); u.buffs.push({ of: 'data', until: s.until, armor: s.n * 2, mr: s.n * 2 }); g.stats(u); };
    const hard = (g, u) => u.data && u.data.until > g.time ? u.data.n : 0;
    const gates = K3.counter({ s: [1.2, 1.35, 1.5, 1.65, 1.8], basic: 'all', spell: 'all', color: 0xffd37a, e: { slow: [0.4, 1.5] }, then: (g, u) => temper(g, u, 3) }), vault = K3.guard({ range: 6.5, reach: 8.5, s: [1.2, 1.4, 1.6, 1.8, 2], color: 0xffd37a });
    return {
      role: 'Tank', spot: 'top', color: 0xff9a3d, ranged: false, difficulty: 2,
      base: { hp: 700, mana: 340, ad: 64, armor: 36, mr: 32, as: 0.68, range: 1.7, ms: 5.25, ap: 0 },
      grow: { hp: 112, mana: 30, ad: 4.2, armor: 4.8, mr: 2, as: 0.025 },
      passive: K3.join({ icon: 93, count: (g, u) => K3.stacks(u, 'hoard'), hurt(g, u, src) { if (src.kind === 'hero') temper(g, u); } }, K3.P3.growth({ name: 'hoard', on: { slay: 1, takedown: 8 }, stat: { hp: 2 }, max: 300 })),
      skills: [
        { key: 'Q', icon: 4, aim: 'line', range: 4.3, cone: 1.0, cd: [7, 6.5, 6, 5.5, 5], cost: [35, 35, 35, 35, 35], nums: [['damage', [70, 115, 160, 205, 250], { ad: 0.6 }]],
          cast(g, u, p, k) {
            const a = Math.atan2(p.z - u.z, p.x - u.x), x = 1 + 0.025 * hard(g, u);
            g.fx('cone', { x: u.x, z: u.z, a, r: 4.3, color: 0xff9a3d });
            g.enemies(u, 4.3).forEach(t => {
              const d = Math.atan2(t.z - u.z, t.x - u.x) - a;
              if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 1.0 || dist(u, t) < 1.4) { g.damage(u, t, (at([70, 115, 160, 205, 250], k) + u.ad * 0.6) * x, 'physical'); g.slow(t, 0.35, 1.6); }
            });
          },
          ai: (g, u, t) => dist(u, t) < 3.9 ? t : null },
        { key: 'W', icon: 5, aim: 'self', range: 0, cd: [16, 15, 14, 13, 12], cost: [50, 50, 50, 50, 50], nums: [],
          cast(g, u, p, k) {   // around the teammate under the pointer, if one is closer to it than he is; else around himself
            const f = g.friends(u, 7.5).filter(h => h !== u).sort((a, b) => dist(a, p) - dist(b, p))[0];
            return f && dist(f, p) < dist(u, p) ? vault.cast.call(this, g, u, f, k) : gates.cast.call(this, g, u, p, k);
          },
          ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < Math.max(3.5, (t.range || 2) + 1.5) && (g.time - (u.hitAt || -9) < 0.8 || dist(u, t) < 3.5 || K.heroes(g, u, 5).length > 1) ? u : null,
          aid: (g, u, f) => f !== u && f.hp < f.maxHp * 0.35 && g.time - (f.hitAt || -9) < 1.5 && dist(u, f) < 6.5 && u.hp > u.maxHp * 0.3 ? f : null },
        { key: 'E', icon: 6, aim: 'line', range: 7, width: 1.1, cd: [14, 13, 12, 11, 10], cost: [50, 50, 50, 50, 50],
          cast(g, u, p, k) {
            g.dash(u, p, { range: 7, speed: 20, stop: true, hit: t => { g.damage(u, t, at([60, 95, 130, 165, 200], k) + u.ad * 0.5, 'physical'); g.stun(t, 0.9); } });
          },
          ai: (g, u, t) => { const d = dist(u, t); return d > 2.2 && d < 6.6 ? lead(u, t, 20) : null; } },
        { key: 'R', icon: 7, aim: 'self', range: 0, radius: 6, cd: [80, 68, 56], cost: [100, 100, 100],
          cast(g, u, p, k) {
            g.zone(u, u, { r: 6, delay: 0.35, look: 'minimum', follow: true, fire: t => { g.damage(u, t, at([160, 260, 360], k) + u.ad * 0.6 + u.maxHp * 0.04, 'magic'); g.pull(t, u, 1.6); g.stun(t, 1.2); } });
          },
          ai: (g, u) => { const n = g.enemies(u, 5.2).filter(t => t.kind === 'hero'); return n.length >= 2 || (n.length && n[0].hp < n[0].maxHp * 0.55) ? u : null; } }
      ]
    };
  })(),
  nova: (() => {
    // Six arrows, the sixth a lucky one: twice the damage and, from a champion, a die back in the hand. Dice Throw keeps two throws in store from its third rank, Hot Streak fills the quiver at once
    const dice = K2.charges({ key: 'Q', icon: 8, aim: 'point', range: 8.5, radius: 2.6, cd: flat(0.7), cost: [35, 35, 35, 35, 35], nums: [['damage', [20, 33, 46, 59, 72], { ad: 0.28 }]],
      cast(g, u, p, k) {
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257 + g.random() * 1.2, d = i ? 0.7 + g.random() * 1.1 : 0;
          g.zone(u, { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d }, { r: 1.15, delay: 0.42 + i * 0.07, look: 'die', from: { x: u.x, z: u.z },
            fire: t => { g.damage(u, t, at([20, 33, 46, 59, 72], k) + u.ad * 0.28, 'physical'); g.slow(t, 0.2, 0.8); } });
        }
      },
      ai: (g, u, t) => dist(u, t) < 8.4 ? lead(u, t, 16) : null }, { n: [1, 1, 2, 2, 2], every: [13, 12, 11, 10, 9] });
    const lucky = (g, u, t) => { const m = u.flow && u.flow.mag; if (m && m.until > g.time && m.six !== m.until) { m.six = m.until; g.fx('passive', { unit: u, color: 0x8dff7a }); if (t && t.kind === 'hero') store(dice, g, u, 1); } };   // the first arrow to land while she reloads was the sixth
    return {
      role: 'Marksman', spot: 'carry', color: 0xc58bff, ranged: true, difficulty: 3,
      base: { hp: 570, mana: 330, ad: 60, armor: 25, mr: 30, as: 0.72, range: 6.8, ms: 5.05, ap: 0 },
      grow: { hp: 90, mana: 30, ad: 3.6, armor: 4, mr: 1.2, as: 0.034 },
      passive: { icon: 94, ...K2.P.reload({ shots: 6, s: 1.2, last: { more: 2 }, idle: 4 }),
        more: (g, u, t, basic) => { if (basic) lucky(g, u, t); return 1; } },
      skills: [
        dice,
        { key: 'W', icon: 9, aim: 'self', range: 0, cd: [16, 15, 14, 13, 12], cost: [40, 40, 40, 40, 40], nums: [],
          cast(g, u, p, k) { K2.refill(g, u); u.buffs.push({ until: g.time + 5, as: at([0.35, 0.45, 0.55, 0.65, 0.75], k), ms: 0.12 }); g.fx('ring', { x: u.x, z: u.z, r: 1.6, color: 0xff7a5c }); g.stats(u); },
          ai: (g, u, t) => { const m = u.flow && u.flow.mag; return dist(u, t) < 7.2 && (!m || m.until > g.time || m.n < 3) ? u : null; } },
        { key: 'E', icon: 10, aim: 'point', range: 5, cd: [18, 16, 14, 12, 10], cost: [45, 45, 45, 45, 45],
          cast(g, u, p, k) { g.dash(u, p, { range: 5, speed: 18 }); u.hidden = g.time + 1.3; u.empower = at([30, 50, 70, 90, 110], k) + u.ad * 0.3; g.fx('smoke', { x: u.x, z: u.z }); }, escape: true },
        { key: 'R', icon: 11, aim: 'line', range: 21, width: 1.9, cd: [75, 62, 50], cost: [100, 100, 100],
          cast(g, u, p, k) {
            const a = Math.atan2(p.z - u.z, p.x - u.x), x0 = u.x, z0 = u.z;
            for (let i = 0; i < 7; i++) {
              const d = 3 + i * 2.9;
              g.zone(u, { x: x0 + Math.cos(a) * d, z: z0 + Math.sin(a) * d }, { r: 1.9, delay: 0.45 + i * 0.13, look: 'tail',
                fire: t => { g.damage(u, t, (at([150, 240, 330], k) + u.ad * 0.7) * (0.75 + i * 0.13), 'physical'); if (i > 3) g.stun(t, 0.7); } });
            }
          },
          ai: (g, u, t) => dist(u, t) < 19 && t.hp < t.maxHp * 0.5 ? lead(u, t, 24) : null }
      ]
    };
  })(),
  norma: (() => {
    // Two scales and one key that tips them: Q and W mend on one and harm on the other. An ability of one scale makes the next ability of the other 30% stronger, so each is built twice
    const pan = (side, build) => { const lo = build(1), hi = build(1.3); return { ...lo, cast(g, u, p, k) { const q = u.pan, r = (q && q.side !== side && q.until > g.time ? hi : lo).cast.call(this, g, u, p, k); if (r !== false) u.pan = { side, until: g.time + 6 }; return r; } }; };
    const kin = (g, u, p, r) => g.friends(u, r).filter(h => h !== u).sort((a, b) => dist(a, p) - dist(b, p))[0], fresh = (g, u) => [0, 1].some(i => u.ranks[i] && (u.flow.bench[i] || 0) <= g.time);
    const balance = pan(0, x => ({ ...K.lob({ cd: [9, 8.5, 8, 7.5, 7], cost: [50, 55, 60, 65, 70], range: 8, radius: 2.6, delay: 0.35, look: 'balance', e: K2.scaled({ dmg: [35, 55, 75, 95, 115], ap: 0.25, type: 'magic' }, x), ally: { heal: { n: times([42, 67, 92, 117, 142], x), ap: 0.38 * x } } }),
      ai: (g, u, t) => u.mana > u.maxMana * 0.5 && dist(u, t) < 8.6 ? lead(u, t, 20) : null, aid: (g, u, f) => f.hp < f.maxHp * 0.65 && u.mana > u.maxMana * 0.2 && dist(u, f) < 8 ? f : null }));
    const heavy = pan(1, x => K3.bullseye({ cd: [9, 8.5, 8, 7.5, 7], cost: [50, 55, 60, 65, 70], range: 8, radius: 2.6, delay: 0.55, look: 'balance', e: K2.scaled({ dmg: [55, 85, 115, 145, 175], ap: 0.45, type: 'magic', slow: [0.3, 1.5] }, x),
      core: { r: 1.1, ...K2.scaled({ dmg: [20, 30, 40, 50, 60], ap: 0.1, type: 'magic' }, x), root: [0.6, 0.7, 0.8, 0.9, 1] } }));
    const guard = pan(0, x => {
      const tie = K3.link({ to: 'ally', cd: [14, 13, 12, 11, 10], cost: [60, 65, 70, 75, 80], range: 8, reach: 10.5, s: 4, share: 0.3, color: 0x7fe3c6, give: { heal: { n: times([4, 6, 8, 10, 12], x), ap: 0.025 * x } } });
      return { ...tie, nums: [['shield', [45, 65, 85, 105, 125], { ap: 0.25 }], ...tie.nums],
        cast(g, u, p, k) {   // alone she shields herself; with a teammate both are shielded and tied together
          const f = kin(g, u, p, 9), n = (at([45, 65, 85, 105, 125], k) + u.ap * 0.25) * x;
          for (const h of f ? [u, f] : [u]) { g.shield(h, n, 4); g.fx('ring', { x: h.x, z: h.z, r: 1.6, color: 0x7fe3c6 }); } if (f) tie.cast.call(this, g, u, f, k);
        },
        ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 8 && u.hp < u.maxHp * 0.6 && !kin(g, u, u, 8) ? u : null,
        aid: (g, u, f) => f !== u && dist(u, f) < 8 && g.time - f.lastFight < 2 && f.hp < f.maxHp * 0.8 && !(f.shared && f.shared.until > g.time) ? f : null };
    });
    const weigh = pan(1, x => K3.link({ cd: [14, 13, 12, 11, 10], cost: [60, 65, 70, 75, 80], range: 7, reach: 9.5, s: 3, color: 0xffe28a, end: { root: [0.8, 0.9, 1, 1.1, 1.2] },
      e: { ...K2.scaled({ dmg: [55, 82, 109, 136, 163], ap: 0.4, type: 'magic' }, x), slow: [0.2, 0.7], then: (g, u, t, k) => { const f = K.weakest(g, u, 8); if (f && f.hp < f.maxHp) g.mend(u, f, (at([4, 6, 8, 10, 12], k) + u.ap * 0.025) * x); } } }));
    const calm = { aim: 'self', range: 0, radius: 6.5, cd: [95, 80, 65], cost: [100, 100, 100],
      cast(g, u, p, k) { g.zone(u, u, { r: 6.5, delay: 0.2, every: 0.5, lasts: 4, follow: true, look: 'calm', fire: t => { g.damage(u, t, at([18, 28, 38], k) + u.ap * 0.08, 'magic'); g.slow(t, 0.4, 0.7); }, help: t => g.mend(u, t, at([32, 50, 68], k) + u.ap * 0.14) }); },
      ai: (g, u, t) => dist(u, t) < 8 && g.friends(u, 7).some(h => h.hp < h.maxHp * 0.5) ? u : null };
    const skills = keyed(12, K2.forms([balance, guard, calm], [heavy, weigh, calm], { key: 'E', cd: [6, 5.5, 5, 4.5, 4], names: ['Mend', 'Harm'], color: 0x4fc3a1,
      then: (g, u, form, k) => { for (const h of g.friends(u, 6)) { h.buffs.push({ until: g.time + 1.5, ms: at([0.12, 0.15, 0.18, 0.21, 0.24], k) }); g.stats(h); g.fx('ring', { x: h.x, z: h.z, r: 1.4, color: 0xb6f29a }); } },
      ai: (g, u, t, form) => {   // to harm when nobody needs her, to mending when somebody does or the harm is spent
        const spent = [0, 1].every(i => !u.ranks[i] || u.cds[i] > g.time + 1.5), hurt = g.friends(u, 8).some(h => h.hp < h.maxHp * 0.6);
        return fresh(g, u) && (form ? spent || hurt : !hurt && t.kind === 'hero' && dist(u, t) < 9 && (spent || !g.friends(u, 8).some(h => h.hp < h.maxHp * 0.85)));
      } }));
    skills[2].aid = (g, u, f) => u.flow.form === 1 && f.hp < f.maxHp * 0.5 && dist(u, f) < 8 && fresh(g, u) ? u : null;
    return {
      role: 'Support', spot: 'support', color: 0x4fc3a1, ranged: true, difficulty: 2,
      base: { hp: 600, mana: 460, ad: 46, armor: 28, mr: 32, as: 0.64, range: 5.6, ms: 5.05, ap: 0 },
      grow: { hp: 90, mana: 38, ad: 2.8, armor: 4, mr: 1.4, as: 0.02 },
      passive: { icon: 95, count: (g, u) => u.pan && u.pan.until > g.time ? (u.pan.side ? '✚' : '✖') : null,   // which scale the next ability is stronger on
        tick(g, u) { const f = K.weakest(g, u, 8); if (f && f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + (f.maxHp - f.hp) * 0.009 + 1); } },
      skills
    };
  })(),
  entropy: (() => {
    // Threads: his abilities pull one loose from every enemy champion they cut, the first blow out of Fade two more. Each makes his damage to that champion 3% higher; Downfall snaps them all
    const pull = (g, u, t, n = 1) => { if (t.kind === 'hero') K3.mark(g, u, t, 'thread', { max: 4, s: 6, n }); }, threads = (g, t) => K3.marks(g, t, 'thread');
    return {
      role: 'Assassin', spot: 'mid', color: 0x8a6cff, ranged: false, difficulty: 3,
      base: { hp: 610, mana: 340, ad: 66, armor: 29, mr: 31, as: 0.7, range: 1.6, ms: 5.4, ap: 0 },
      grow: { hp: 92, mana: 30, ad: 4, armor: 4.2, mr: 1.3, as: 0.028 },
      passive: { icon: 96, more: (g, u, t) => 1 + 0.03 * threads(g, t),
        takedown(g, u) { u.cds = u.cds.map(c => c > g.time ? g.time + (c - g.time) / 2 : c); g.mend(u, u, u.maxHp * 0.1); g.fx('passive', { unit: u, color: 0x8a6cff }); } },
      skills: [
        { key: 'Q', icon: 16, aim: 'self', range: 0, radius: 3.3, cd: [7, 6.5, 6, 5.5, 5], cost: [35, 35, 35, 35, 35], nums: [['damage', [60, 90, 120, 150, 180], { ad: 0.7 }]],
          cast(g, u, p, k) { g.fx('slash', { x: u.x, z: u.z, r: 3.3, a: u.face, color: 0x9d84ff }); g.enemies(u, 3.3).forEach(t => { g.damage(u, t, (at([60, 90, 120, 150, 180], k) + u.ad * 0.7) * (t.hp < t.maxHp * 0.4 ? 1.35 : 1), 'physical'); pull(g, u, t); }); },
          ai: (g, u, t) => dist(u, t) < 3.2 ? u : null },
        { key: 'W', icon: 17, aim: 'self', range: 0, cd: [20, 19, 18, 17, 16], cost: [50, 50, 50, 50, 50], nums: [['damage', [40, 65, 90, 115, 140], { ad: 0.35 }]],
          cast(g, u, p, k) {   // out of reach for a moment, out of sight for two seconds
            K.bless(g, u, u, k, { vanish: { s: [0.3, 0.35, 0.4, 0.45, 0.5], unseen: true }, ambush: { s: 6, e: { then: (g, u, t) => pull(g, u, t, 2) } } });
            u.hidden = g.time + 2; u.empower = at([40, 65, 90, 115, 140], k) + u.ad * 0.35; u.buffs.push({ until: g.time + 2, ms: 0.3 }); g.stats(u); g.fx('smoke', { x: u.x, z: u.z });
          }, stealth: true,
          ai: (g, u, t) => { const d = dist(u, t); return (d > 3 && d < 10) || (t.kind === 'hero' && u.hp < u.maxHp * 0.5 && g.time - (u.hitAt || -9) < 0.5) ? u : null; } },
        { key: 'E', icon: 18, aim: 'point', range: 5.5, cd: [13, 12, 11, 10, 9], cost: [40, 40, 40, 40, 40], jump: true, nums: [['damage', [55, 85, 115, 145, 175], { ad: 0.5 }]],
          cast(g, u, p, k) { g.dash(u, p, { range: 5.5, speed: 22, through: t => { g.damage(u, t, at([55, 85, 115, 145, 175], k) + u.ad * 0.5, 'physical'); pull(g, u, t); } }); },
          ai: (g, u, t) => { const d = dist(u, t); if (d < 2.4 || d > 6.4) return null; const a = Math.atan2(t.z - u.z, t.x - u.x); return { x: u.x + Math.cos(a) * 5.5, z: u.z + Math.sin(a) * 5.5 }; } },
        { key: 'R', icon: 19, aim: 'point', range: 8, radius: 1.6, cd: [80, 68, 56], cost: [100, 100, 100], needs: 'hero', nums: [['damage', [140, 230, 320], { ad: 0.8 }]],
          cast(g, u, p, k) {
            const t = g.champion(u, p, 9.5); if (!t) return false; const a = Math.atan2(t.z - u.z, t.x - u.x);
            g.fx('blink', { x: u.x, z: u.z, color: 0x8a6cff }); g.place(u, { x: t.x + Math.cos(a) * 1.2, z: t.z + Math.sin(a) * 1.2 }); u.face = a + Math.PI; g.fx('slash', { x: t.x, z: t.z, r: 2.4, a, color: 0xd9ccff });
            g.damage(u, t, (at([140, 230, 320], k) + u.ad * 0.8) * (1 + 0.12 * K3.consume(g, t, 'thread')), 'physical');
          },
          ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 8 && t.hp < t.maxHp * (0.4 + 0.08 * threads(g, t)) ? t : null }
      ]
    };
  })(),
  webb: (() => {
    // Webs wait unseen for a champion or a beast, two of them in store. Out of a fight he goes under: camouflage, and the first bite from below strikes harder. The brood wraps a champion into a cocoon that he drags along
    const web = K2.charges({ key: 'W', icon: 21, aim: 'point', range: 8, radius: 2.4, cd: flat(1), cost: [35, 35, 35, 35, 35], nums: [['damage', [30, 45, 60, 75, 90], { ad: 0.2 }]],
      cast(g, u, p, k) {
        const z = g.zone(u, p, { r: 2.4, delay: 0.7, every: 0.25, lasts: 60, look: 'web', fire: t => {
          if (z.sprung || (t.kind !== 'hero' && t.kind !== 'beast')) return; z.sprung = true; z.end = g.time; g.fx('slam', { x: z.x, z: z.z, r: 2.4, color: 0xe8c069 });
          for (const e of g.enemies({ team: u.team, x: z.x, z: z.z }, 2.4)) {
            g.damage(u, e, at([30, 45, 60, 75, 90], k) + u.ad * 0.2, 'magic'); if (!e.alive) continue;
            if (!g.free(e)) g.root(e, g.hold(e, at([0.4, 0.5, 0.6, 0.7, 0.8], k))); g.slow(e, 0.35, 2);
          }
        } }); z.secret = true;
      },
      ai: (g, u, t) => (t.kind === 'hero' || t.kind === 'beast') && dist(u, t) < 8.4 ? lead(u, t, Math.max(4, dist(u, t) / 0.7)) : null }, { n: 2, every: [18, 17, 16, 15, 14] });
    return {
      role: 'Jungler', spot: 'jungle', color: 0xd9a441, ranged: false, difficulty: 3,
      base: { hp: 650, mana: 330, ad: 62, armor: 33, mr: 31, as: 0.7, range: 1.7, ms: 5.35, ap: 0 }, beastBonus: 0.35,
      grow: { hp: 102, mana: 30, ad: 3.8, armor: 4.4, mr: 1.6, as: 0.03 },
      passive: { icon: 97, hit(g, u, t) { g.slow(t, 0.15, 1); },
        tick(g, u) {   // five seconds without a blow given or taken, and without an ability
          if (!u.camo && g.time - Math.max(u.lastFight, u.hitAt ?? -9, u.swingAt ?? -9, u.castAt ?? -9) > 5) K.bless(g, u, u, 1, { camo: { s: 900, r: 6.35 }, ambush: { s: 900, e: { dmg: [10 + u.level * 3], ad: 0.1, slow: [0.25, 1.5] } } });
        } },
      skills: [
        { key: 'Q', icon: 20, aim: 'line', range: 3.4, cone: 1.1, cd: [6, 5.5, 5, 4.5, 4], cost: [30, 30, 30, 30, 30], nums: [['damage', [60, 93, 126, 159, 192], { ad: 0.55 }]],
          cast(g, u, p, k) {   // whoever cannot get away is bitten harder
            const a = Math.atan2(p.z - u.z, p.x - u.x); let n = 0; g.fx('cone', { x: u.x, z: u.z, a, r: 3.4, color: 0xe8c069 });
            g.enemies(u, 3.4).forEach(t => { const d = Math.atan2(t.z - u.z, t.x - u.x) - a; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 1.1) n += g.damage(u, t, (at([60, 93, 126, 159, 192], k) + u.ad * 0.55) * (t.rooted > g.time || t.stunned > g.time ? 1.2 : 1), 'physical'); });
            if (n) g.mend(u, u, Math.min(n * 0.35, u.maxHp * 0.12));
          },
          ai: (g, u, t) => dist(u, t) < 3.3 + t.r * 0.5 ? t : null },
        web,
        { key: 'E', icon: 22, aim: 'point', range: 6.8, radius: 2, cd: [13, 12, 11, 10, 9], cost: [45, 45, 45, 45, 45],
          cast(g, u, p, k) { g.dash(u, p, { range: 6.8, speed: 19, leap: true, land: () => { g.fx('ring', { x: u.x, z: u.z, r: 2.2, color: 0xe8c069 }); g.enemies(u, 2).forEach(t => { g.damage(u, t, at([50, 80, 110, 140, 170], k) + u.ad * 0.45, 'physical'); g.slow(t, 0.35, 1.3); }); } }); },
          ai: (g, u, t) => { const d = dist(u, t); return d > 2.6 && d < 7.4 ? lead(u, t, 19) : null; } },
        { key: 'R', icon: 23, aim: 'point', range: 4.6, cd: [90, 76, 62], cost: [100, 100, 100], nums: [['damage', [18, 28, 38], { ad: 0.1 }]],
          cast(g, u, p, k) {
            g.zone(u, u, { r: 4.6, delay: 0.2, every: 0.4, lasts: 5, follow: true, look: 'swarm', fire: t => g.damage(u, t, at([18, 28, 38], k) + u.ad * 0.1, 'physical') }); u.buffs.push({ until: g.time + 5, armor: 20, mr: 20, ms: 0.12 }); g.stats(u);
            const t = g.champion(u, p, 4.6); if (t && !g.free(t) && !t.egg) { K3.hold(g, u, t, g.hold(t, at([0.75, 1, 1.25], k)), { front: u.r + t.r + 0.15 }); g.fx('grab', { unit: t, by: u }); }   // the cocoon: held in front of him and carried along
          },
          ai: (g, u, t) => t.kind !== 'minion' && dist(u, t) < 4 && (t.kind === 'hero' || t.maxHp > 4000) ? t : null }
      ]
    };
  })(),
  kernel: (() => {
    // Every third ability pops a soldier out of the pot: two of them at most, one more at levels 6, 11 and 16. Those close to him fire along with the mortar
    const troop = (g, u) => g.units.filter(s => s.alive && s.pet === u && s.type === 'soldier'), most = u => 2 + (u.level >= 6) + (u.level >= 11) + (u.level >= 16);
    return {
      role: 'Artillery', spot: 'mid', color: 0xffc83d, ranged: true, difficulty: 2,
      base: { hp: 560, mana: 430, ad: 50, armor: 23, mr: 30, as: 0.64, range: 6.4, ms: 4.95, ap: 0 },
      grow: { hp: 84, mana: 36, ad: 3, armor: 3.8, mr: 1.2, as: 0.02 },
      passive: { icon: 98, count: (g, u) => troop(g, u).length,
        cast(g, u) {
          u.pops = (u.pops || 0) + 1; if (u.pops < 3) return; if (troop(g, u).length >= most(u)) { u.pops = 2; return; } u.pops = 0;
          const a = g.random() * 6.283, p = { x: u.x + Math.cos(a) * 1.4, z: u.z + Math.sin(a) * 1.4 };
          g.pet(u, 'soldier', p, { maxHp: 180 + u.level * 35 + u.ap * 0.4, ad: 10 + u.level * 2.5 + u.ap * 0.08, armor: 10 + u.level, mr: 10 + u.level, range: 1.6, as: 0.9, ms: 5.6, lasts: 30, gold: 8, xp: 8 });
          g.fx('splat', { x: p.x, z: p.z, r: 1.2, color: 0xffd34d });
        } },
      skills: [
        { key: 'Q', icon: 24, aim: 'point', range: 13, radius: 2.1, cd: [7, 6.5, 6, 5.5, 5], cost: [50, 55, 60, 65, 70], nums: [['damage', [82, 126, 170, 214, 258], { ap: 0.72 }]],
          cast(g, u, p, k) {
            const n = at([82, 126, 170, 214, 258], k) + u.ap * 0.72; g.zone(u, p, { r: 2.1, delay: 0.8, look: 'corn', from: { x: u.x, z: u.z }, fire: t => g.damage(u, t, n, 'magic') });
            troop(g, u).filter(s => dist(s, u) < 9).forEach((s, i) => { const a = g.random() * 6.283, d = g.random() * 0.8; g.zone(u, { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d }, { r: 1.4, delay: 0.95 + i * 0.12, look: 'corn', from: { x: s.x, z: s.z }, fire: t => g.damage(u, t, n * 0.1, 'magic') }); });
          },
          ai: (g, u, t) => dist(u, t) < 12.4 ? lead(u, t, dist(u, t) / 0.8) : null },
        { key: 'W', icon: 25, aim: 'point', range: 9.5, radius: 2.9, cd: [15, 14, 13, 12, 11], cost: [60, 60, 60, 60, 60],
          cast(g, u, p, k) { g.zone(u, p, { r: 2.9, delay: 0.45, every: 0.5, lasts: 4, look: 'butter', from: { x: u.x, z: u.z }, fire: t => { g.damage(u, t, at([14, 21, 28, 35, 42], k) + u.ap * 0.07, 'magic'); g.slow(t, 0.45, 0.7); } }); },
          ai: (g, u, t) => dist(u, t) < 9 ? lead(u, t, 16) : null },
        { key: 'E', icon: 26, aim: 'point', range: 6, cd: [20, 18, 16, 14, 12], cost: [60, 60, 60, 60, 60],
          cast(g, u, p, k) { g.zone(u, u, { r: 2.4, delay: 0.12, look: 'corn', fire: t => { g.damage(u, t, at([50, 80, 110, 140, 170], k) + u.ap * 0.4, 'magic'); g.stun(t, 0.8); } }); g.dash(u, p, { range: 6, speed: 17, leap: true }); }, escape: true },
        { key: 'R', icon: 27, aim: 'map', global: true, range: 999, radius: 4.6, cd: [90, 76, 62], cost: [100, 100, 100], nums: [['damage', [60, 90, 120], { ap: 0.25 }]],
          cast(g, u, p, k) {   // anywhere on the map; the farther, the longer the shells are in the air
            const far = Math.min(0.8, dist(u, p) / 50);
            for (let i = 0; i < 12; i++) { const a = g.random() * 6.283, d = Math.sqrt(g.random()) * 3.6; g.zone(u, { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d }, { r: 1.9, delay: 0.7 + far + i * 0.15, look: 'corn', from: { x: u.x, z: u.z }, fire: t => { g.damage(u, t, at([60, 90, 120], k) + u.ap * 0.25, 'magic'); g.slow(t, 0.25, 0.8); } }); }
          },
          ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 15 && (t.hp < t.maxHp * 0.5 || g.enemies({ ...t, team: u.team }, 4.5).filter(h => h.kind === 'hero').length > 1) ? t : null,
          scout: (g, u) => {   // far away, where a teammate fights: somebody who is held, or weak
            const n = at([60, 90, 120], u.ranks[3]) + u.ap * 0.25, held = h => h.stunned > g.time + 0.7 || h.rooted > g.time + 0.7;
            const t = g.heroes.filter(h => h.alive && h.team !== u.team && g.visible(h) && g.spotted(h, u.team) && !g.atHome(h) && dist(u, h) > 15 && (held(h) || h.hp < n * 2.5 && g.time - h.lastFight < 3) && g.friends({ team: u.team, x: h.x, z: h.z }, 9).length).sort((a, b) => a.hp - b.hp)[0]; if (!t) return null;
            const s = held(t) ? 0 : 1.5; return { x: t.x + (t.moving ? t.vx : 0) * s * 0.7, z: t.z + (t.moving ? t.vz : 0) * s * 0.7 };
          } }
      ]
    };
  })(),
  tess: (() => {
    // One sheet, two shapes: tiger (claws, up close) and crane (wings, from afar), and one key that folds her from one into the other. Attacks and abilities alike leave folds on an enemy; the third one cuts
    const fold = (g, u, t) => {
      if (!t.alive || t.solid) return; const all = t.tags ||= {}, m = all.fold && all.fold.until > g.time ? all.fold : (all.fold = { n: 0, o: {} }); m.n++; m.until = g.time + 5; m.by = u;
      if (m.n < 3) { if (t.kind === 'hero') g.fx('mark', { unit: t, n: m.n, name: 'fold' }); return; }
      all.fold = null; g.extra(u, t, Math.min(t.maxHp * 0.04, 120), 'physical'); g.fx('passive', { unit: t, color: 0xff8a3c });
    };
    const claw = { aim: 'line', range: 3, width: 1.2, cd: [6, 5.5, 5, 4.5, 4], cost: [30, 30, 30, 30, 30], nums: [['damage', [55, 85, 115, 145, 175], { ad: 0.65 }]],
      cast(g, u, p, k) { g.dash(u, p, { range: Math.min(3, Math.max(0.6, dist(u, p) - 0.8)), speed: 17, land: () => { g.fx('slash', { x: u.x, z: u.z, r: 2.5, a: u.face, color: 0xffa36b }); g.enemies(u, 2.4).forEach(t => { g.damage(u, t, at([55, 85, 115, 145, 175], k) + u.ad * 0.65, 'physical'); fold(g, u, t); }); } }); },
      ai: (g, u, t) => dist(u, t) < 4.6 ? t : null };
    const wheel = { aim: 'self', range: 0, radius: 2.8, cd: [13, 12, 11, 10, 9], cost: [45, 45, 45, 45, 45], nums: [['damage', [20, 30, 40, 50, 60], { ad: 0.2 }]],
      cast(g, u, p, k) {
        const met = new Set(); u.spin = g.time + 1.5; u.buffs.push({ until: g.time + 1.5, armor: 35, mr: 35 }); g.stats(u);
        g.zone(u, u, { r: 2.8, delay: 0.1, every: 0.3, lasts: 1.5, follow: true, look: 'wheel', fire: t => { g.damage(u, t, at([20, 30, 40, 50, 60], k) + u.ad * 0.2, 'physical'); if (!met.has(t)) { met.add(t); fold(g, u, t); } } });
      },
      ai: (g, u, t) => dist(u, t) < 2.8 ? u : null };
    const wave = { aim: 'line', range: 8, width: 1.1, cd: [9, 8.5, 8, 7.5, 7], cost: [40, 40, 40, 40, 40], nums: [['damage', [45, 72, 99, 126, 153], { ad: 0.35 }]],
      cast(g, u, p, k) { g.shoot(u, p, { speed: 15, range: 8, r: 1.1, look: 'wave', pierce: true, hit: t => { g.damage(u, t, at([45, 72, 99, 126, 153], k) + u.ad * 0.35, 'physical'); g.slow(t, 0.4, 1.5); fold(g, u, t); } }); },
      ai: (g, u, t) => dist(u, t) < 7 ? lead(u, t, 15) : null };
    const wing = K.cone({ cd: [14, 13, 12, 11, 10], cost: 40, range: 4.2, cone: 1, color: 0xffe2a8, e: { dmg: [40, 65, 90, 115, 140], ad: 0.3, push: 3.5, slow: [0.3, 1], then: fold } });
    const fury = { aim: 'self', range: 0, cd: [95, 82, 69], cost: [100, 100, 100],
      cast(g, u, p, k) { u.big = g.time + 8; u.buffs.push({ until: g.time + 8, ad: at([25, 45, 65], k), armor: 25, mr: 25, as: 0.3, ms: 0.1 }); g.stats(u); g.mend(u, u, at([180, 300, 420], k)); g.fx('ring', { x: u.x, z: u.z, r: 3.4, color: 0xffa36b }); },
      ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 4.5 && (u.hp < u.maxHp * 0.65 || g.enemies(u, 7).filter(h => h.kind === 'hero').length > 1) ? u : null };
    return {
      role: 'Fighter', spot: 'top', color: 0xff7a3d, ranged: false, difficulty: 3,
      base: { hp: 660, mana: 320, ad: 66, armor: 33, mr: 32, as: 0.7, range: 1.7, ms: 5.3, ap: 0 },
      grow: { hp: 104, mana: 28, ad: 4, armor: 4.4, mr: 1.6, as: 0.027 },
      passive: { icon: 99, hit(g, u, t) { fold(g, u, t); } },
      skills: keyed(28, K2.forms([claw, wheel, fury], [wave, wing, fury], { key: 'E', cd: [7, 6.5, 6, 5.5, 5], range: [1.7, 5], stats: [{ armor: 10, mr: 10 }, { as: -0.15 }], names: ['Tiger', 'Crane'], color: 0xff7a3d, reset: true,
        enter: [{ next: { n: 1, s: 4, dash: 4.5, reset: true, dmg: { n: [15, 27, 39, 51, 63], ad: 0.2 } } }, { buff: { ms: 0.25, s: 1.5 } }],   // into the tiger: the next attack pounces; into the crane: light feet
        ai: (g, u, t, form) => {   // the tiger for a fight she can take, the crane for the way there and the way out
          if (t.kind !== 'hero') return false; const d = dist(u, t), hp = u.hp / u.maxHp, spent = [0, 1].every(i => !u.ranks[i] || u.cds[i] > g.time + 1), fresh = [0, 1].some(i => u.ranks[i] && (u.flow.bench[i] || 0) <= g.time);
          return form ? d < 6.5 && hp > 0.3 && K.heroes(g, u, 9).length <= g.friends(u, 9).length + 1 : d > 8.5 || hp < 0.25 || (spent && fresh && d > 4.5 && hp < 0.5);
        } }))
    };
  })()
};

Object.assign(CHAMPIONS, MORE, LATEST, ROSTER); for (const id in CHAMPIONS) { const c = CHAMPIONS[id], { name, title, powers } = read(id); c.name = name; c.title = title; c.passive = Object.assign(PASSIVES[id] || c.passive, powers.P); for (const q of c.skills) Object.assign(q, powers[q.key]); enroll(id, c, powers); }
for (const id in CHAMPIONS) { const c = CHAMPIONS[id]; c.build = BUILDS[c.style || c.role].slice(); c.magic = c.build.filter(i => ITEMS[i].ap).length > c.build.filter(i => ITEMS[i].ad).length; }   // magic: power from runes comes as ability power

export const LEVELS = {
  easy: { name: 'Easy', think: 0.55, aim: 2.0, dodge: 0, foe: 0.86 },
  normal: { name: 'Normal', think: 0.22, aim: 0.7, dodge: 0.4, foe: 1 },
  hard: { name: 'Hard', think: 0.12, aim: 0.3, dodge: 0.75, foe: 1.1 }
};

let nextId = 1;

export class Game {
  constructor({ champion = 'ada', level = 'normal', map = 'valley', role = null, auto = false, random = Math.random, runes = null, spells = null } = {}) {
    this.runes = runes; this.spells = spells; this.time = 0; this.units = []; this.lights = []; this.wards = []; this.shots = []; this.zones = []; this.events = []; this.over = null; this.map = new Field(map);
    // lights and wards: the vision game, see sight.js
    this.timers = []; this.random = random; this.level = LEVELS[level]; this.wave = 0;  this.kills = [0, 0]; this.firstBlood = false; this.boon = [0, 0]; this.plan = [null, null]; this.planAt = 0; this.sightAt = 0;
    const M = this.map, many = M.team > 3; this.nextWave = M.first; this.drakes = [0, 0]; this.relics = (M.relics || []).map(([x, z]) => ({ x, z, at: 20 }));
    // Buildings: rank says in which order they fall, 9 for the outer tower down to 0 for the crystal behind the last one
    const put = (kind, team, p, o) => this.add({ kind, team, solid: true, x: p.x, z: p.z, ...o });
    for (const team of [0, 1]) {
      put('nexus', team, M.core(team), { r: 2.4, maxHp: M.big ? 12000 : many ? 5600 : 3600, armor: 40, mr: 40 });
      M.guards.forEach(([x, z]) => put('tower', team, team ? { x: -x, z: -z } : { x, z }, { lane: 'core', order: 0, r: 1.5, maxHp: M.brawl ? 3000 : 7500, armor: 45, mr: 45, ad: 150, range: 8.5, as: 1 }));
      for (const lane in M.lanes) {
        const L = M.routes[lane].total, side = (k, off) => { const p = M.spot(lane, L * k, team), q = M.spot(lane, L * k + 1, team), a = Math.atan2(q.z - p.z, q.x - p.x); return { x: p.x + Math.sin(a) * off, z: p.z - Math.cos(a) * off }; }, n = M.towers[lane].length;
        M.towers[lane].forEach((k, i) => { const out = n - 1 - i; put('tower', team, side(k, many ? (lane === 'bottom' ? -1 : 1) * 2.6 * (lane === 'mid' && team ? -1 : 1) : 0), { lane, order: i + 1, r: 1.5, maxHp: (many ? [6400, 7600, 8600][out] : [2500, 2150][out]) * (M.brawl ? .6 : 1), armor: 40 + out * 5, mr: 40 + out * 5, ad: 150 + out * 14, range: 8.5, as: .85 }); });
        if (M.crystals) put('crystal', team, side(M.crystals[lane], 0), { lane, order: 0, r: 1.5, maxHp: M.brawl ? 2600 : 5200, armor: 30, mr: 30 });
      }
    }
    this.solids = this.units.slice();
    this.camps = M.camps.map(([type, x, z]) => ({ type, x, z, at: BEASTS[type].first || (type === 'strider' ? 90 : 20), alive: 0 }));
    // Five positions, as in any proper league: top, jungle, middle, carry, and support. Nobody is picked twice.
    const left = Object.keys(CHAMPIONS), wide = M.big, take = id => { left.splice(left.indexOf(id), 1); return id; }, any = list => list[Math.floor(this.random() * list.length)], lane = r => wide ? ({ carry: 'bottom', support: 'bottom' }[r] || r) : 'mid';
    const draft = first => {
      const roles = M.roles.slice(), list = []; if (first) { const want = wide ? role || CHAMPIONS[first].spot : 'mid', n = roles.indexOf(want); roles.splice(n < 0 ? 0 : n, 1); list.push([take(first), lane(want)]); }
      for (const r of roles) { const had = list.map(l => CHAMPIONS[l[0]].role), fit = left.filter(id => wide ? CHAMPIONS[id].spot === r : !had.includes(CHAMPIONS[id].role)); list.push([take(any(fit.length ? fit : left)), lane(r)]); }
      return list;
    };
    [draft(auto ? null : champion), draft(null)].forEach((list, team) => list.forEach(([id, lane], i) => this.addHero(id, team, i, !auto && team === 0 && i === 0, lane)));
    this.heroes = this.units.filter(u => u.kind === 'hero');
    this.player = this.heroes.find(h => h.human) || null;
    this.goals = start(this);   // dragons and their Heart, the Bellwether, plates, gifts, bounties: goals.js
    if (M.brawl) for (const h of this.heroes) { h.gold = 1500; this.give(h, 0, XP[2]); h.hp = h.maxHp; h.mana = h.maxMana; if (!h.human) this.shopAI(h); }   // the brawl starts at level three
    this.dawn();   // true sight around the towers, a trinket for everybody: sight.js
  }

  add(u) {
    Object.assign(u, { id: nextId++, hp: u.maxHp, cool: 0, stunned: 0, rooted: 0, slowed: [], shields: [], buffs: [], vx: 0, vz: 0, face: u.team ? Math.PI : 0, alive: true, born: this.time });
    this.units.push(u);
    return u;
  }

  addHero(id, team, slot, human, lane) {
    const c = CHAMPIONS[id];
    const u = this.add({ kind: 'hero', team, champion: id, name: c.name, human, slot, lane, r: 0.65, maxHp: c.base.hp, x: 0, z: 0 });
    Object.assign(u, { level: 1, xp: 0, gold: 900, points: 1, ranks: [0, 0, 0, 0], cds: [0, 0, 0, 0], skim: 0, heal: 0, items: [], coffee: 2, sipping: 0, mana: c.base.mana,
      k: 0, d: 0, a: 0, cs: 0, dealt: 0, order: null, hurtBy: new Map(), recall: 0, respawn: 0, hidden: 0, empower: 0, grown: 0, think: this.random() * 0.3, lastFight: -99, buildAt: 0 });
    u.spells = human ? fit(this.spells, this.map, lane) : suit(c, lane, this.map); u.cds2 = [0, 0];   // the two spells on D and F and when they are ready again, see spells.js
    // The passive and the runes answer the same calls: the player's page comes from the menu, everybody else takes the recommended one
    u.rune = {}; u.magic = c.magic; u.page = human ? check(this.runes, c) : recommend(c); u.knack = bundle(c.passive, listOf(u.page));
    this.stats(u); u.knack.start?.(this, u); u.hp = u.maxHp; u.mana = u.maxMana;
    this.home(u);
    if (!human) { this.shopAI(u); this.learnAI(u); }
    return u;
  }

  home(u) { const b = this.map.base(u.team), wide = this.map.big, k = (u.slot - (this.map.team - 1) / 2) * 1.8; u.x = b.x + (wide ? k * .7 : 0); u.z = b.z + (wide ? k * .7 : k); u.face = Math.atan2(-b.z, -b.x); u.path = null; }
  base(team) { return this.map.base(team); }
  atHome(u) { return this.isBase(u, u.team); }
  isBase(p, team) { const b = this.map.base(team); return this.map.big ? Math.hypot(p.x - b.x, p.z - b.z) < 8 : Math.abs(p.x - b.x) < 4.5 && Math.abs(p.z) < 9; }
  inShop(u) { const b = this.map.base(u.team); return this.map.big ? Math.hypot(u.x - b.x, u.z - b.z) < 17 : Math.abs(u.x - b.x) < 11 && Math.abs(u.z) < 9.5; }   // the shop serves the whole base, up to the nexus: wider than the spring that heals (isBase), so that nobody stands beside the nexus with gold and is turned away
  canShop(u) { return !u.alive || (this.inShop(u) && (!this.map.brawl || this.time < 45 || u.fresh > this.time)); }   // in the brawl: at the start, when dead, and right after coming back

  stats(u) {
    const c = CHAMPIONS[u.champion], n = u.level - 1, s = {};
    const items = u.items.map(i => ITEMS[i]).concat(u.knack ? u.knack.stats(this, u) : []), sum = k => items.reduce((t, i) => t + (i[k] || 0), 0);
    u.buffs = u.buffs.filter(b => b.until > this.time);
    const buff = k => u.buffs.reduce((t, b) => t + (b[k] || 0), 0);
    const foe = u.team === 1 && this.level ? this.level.foe : 1;
    const oldMax = u.maxHp;
    u.maxHp = Math.round((c.base.hp + c.grow.hp * n + sum('hp') + buff('hp') + u.grown) * foe);
    if (u.maxHp > oldMax && u.alive) u.hp += u.maxHp - oldMax;
    u.hp = Math.min(u.hp, u.maxHp);
    u.maxMana = c.base.mana + c.grow.mana * n + sum('mana'); u.manaRegen = buff('regenMana') + sum('regenMana');
    u.ad = (c.base.ad + c.grow.ad * n + sum('ad') + buff('ad')) * foe; u.ap = (sum('ap') + buff('ap')) * foe * (1 + sum('power'));
    u.armor = c.base.armor + c.grow.armor * n + sum('armor') + buff('armor'); u.mr = c.base.mr + c.grow.mr * n + sum('mr') + buff('mr');
    u.as = Math.min(2.3, c.base.as * (1 + c.grow.as * n + sum('as') + buff('as')));
    u.crit = sum('crit'); u.steal = sum('steal'); u.haste = sum('haste') + buff('haste'); u.regen = 1.4 + n * 0.22 + sum('regen') + buff('regen'); u.purse = sum('purse');
    u.range = c.base.range + sum('reach') + buff('range'); u.ms = (c.base.ms + sum('ms')) * (1 + buff('ms') + sum('ghost'));
u.fx = {}; for (const k of ['burn', 'giant', 'bolt', 'thorns', 'veil', 'last', 'chill', 'revive', 'dull', 'tough', 'blade', 'bladeap', 'echo', 'rend', 'stasis', 'cruel', 'rime', 'drain', 'hit', 'hitap', 'shred', 'critx', 'cleave', 'lifeline', 'sprint', 'titan', 'vigor', 'stack', 'sun', 'aura', 'calm', 'bless', 'beast', 'skin', 'feast', 'tinder', 'lore', 'smite', 'pyre']) u.fx[k] = items.reduce((m, i) => k === 'veil' || k === 'echo' ? i[k] && (!m || i[k] < m) ? i[k] : m : Math.max(m, i[k] || 0), 0);   // effects do not add up; of two waits the shorter one counts
    u.fx.pierce = Math.min(.5, sum('pierce') + buff('pierce')); u.fx.drill = Math.min(.5, sum('drill') + buff('drill')); u.fx.nurse = sum('nurse'); u.fx.drain += buff('drain'); if (u.fx.titan) u.ad += u.maxHp * u.fx.titan;
    u.knack?.tune?.(this, u);
    return s;
  }

  // ---- Helpers for abilities
  knack(u) { return u.kind === 'hero' ? u.knack : null; }
  extra(u, t, n, type) { if (this.bonus || !t.alive) return; this.bonus = true; this.damage(u, t, n, type); this.bonus = false; }   // damage of a passive never sets off another one
  flat(u, t, n) { if (!t.alive) return; const b = this.bonus; this.bonus = this.exact = true; this.damage(u, t, n, 'true'); this.exact = false; this.bonus = b; }   // exactly n, whatever the map, the armor, and the items say: for the spells on D and F
  sear(u, t, total, s, of, type = 'true') {   // a fire that bites every half second for s seconds; the same fire from the same hand starts over instead of piling up
    const list = t.sears ||= [], b = list.find(q => q.of === of && q.by === u) || list[list.push({ by: u, of, next: this.time + .5 }) - 1]; Object.assign(b, { type, each: total / (s * 2), until: this.time + s + .01 });
  }
  later(s, f) { this.timers.push({ at: this.time + s, f }); }
  seek(u, from, t, o) { this.shots.push({ id: nextId++, src: u, team: u.team, via: this.named(u), x: from.x, z: from.z, y: 1.1, homing: t, ...o }); }
  push(t, from, d) { if (t.solid || t.boss) return; const n = dist(t, from) || 1; t.pulled = { x: t.x + (t.x - from.x) / n * d, z: t.z + (t.z - from.z) / n * d, until: this.time + 0.3 }; }
  fx(type, data) { this.events.push({ type, by: this.by, ...data }); }
  foes(u) { return this.units.filter(t => t.alive && t.team !== u.team); }
  enemies(u, r) { return this.units.filter(t => t.alive && t.team !== u.team && (t.kind === 'hero' || t.kind === 'minion' || t.kind === 'beast') && dist(u, t) < r + t.r); }
  friends(u, r) { return this.heroes.filter(h => h.alive && h.team === u.team && dist(u, h) < r); }
  champion(u, p, r) { return this.heroes.filter(h => h.alive && h.team !== u.team && this.visible(h) && dist(u, h) < r).sort((a, b) => dist(p, a) - dist(p, b))[0]; }
  mend(src, t, n) {
    if (!t.alive) return; if (src !== t && src.fx) n *= 1 + (src.fx.nurse || 0); if (t.fx) n *= 1 + (t.fx.vigor || 0); if (t.wound > this.time) n *= 0.6;
    const before = t.hp; t.hp = Math.min(t.maxHp, t.hp + n); if (t.hp - before > 1) this.fx('healed', { unit: t, src, amount: t.hp - before }); if (src !== t && this.time - t.lastFight < 6) src.provoke = this.time; this.blessed(src, t);
  }
  blessed(src, t) { if (src && src !== t && src.fx && src.fx.bless && t.kind === 'hero') { t.buffs = t.buffs.filter(b => b.of !== 'bless'); t.buffs.push({ of: 'bless', until: this.time + 4, as: src.fx.bless }); this.stats(t); } }
  // ---- Trouble: ways to lose control of yourself for a moment
  free(t) { return (t.veiled || 0) > this.time || (t.ice || 0) > this.time || t.solid || t.boss || !t.alive; }
  hold(t, s) { return s * (t.fx && t.fx.tough ? 1 - t.fx.tough : 1); }
  fear(t, from, s) { if (this.free(t)) return; t.scared = { x: from.x, z: from.z, until: this.time + this.hold(t, s) }; t.lured = null; t.dashing = null; this.stopRecall(t); this.fx('mood', { unit: t, mood: 'fear' }); }
  lure(t, to, s) { if (this.free(t)) return; t.lured = { to, until: this.time + this.hold(t, s) }; t.scared = null; t.dashing = null; this.stopRecall(t); this.fx('mood', { unit: t, mood: 'charm' }); }   // walks toward someone, helpless
  taunt(t, to, s) { if (this.free(t)) return; t.taunted = { to, until: this.time + this.hold(t, s) }; this.stopRecall(t); this.fx('mood', { unit: t, mood: 'taunt' }); }   // must attack someone
  mute(t, s) { if (this.free(t)) return; t.muted = Math.max(t.muted || 0, this.time + this.hold(t, s)); this.fx('mood', { unit: t, mood: 'mute' }); }
  morph(t, s) { if (this.free(t)) return; const q = this.time + this.hold(t, s); t.frog = Math.max(t.frog || 0, q); t.muted = Math.max(t.muted || 0, q); t.dashing = null; this.stopRecall(t); this.fx('mood', { unit: t, mood: 'frog' }); }
  sleep(t, s) { if (this.free(t)) return; const q = this.hold(t, s); this.stun(t, q); t.asleep = this.time + q; this.fx('mood', { unit: t, mood: 'sleep' }); }   // until something hurts
  blind(t, s) { if (this.free(t)) return; t.blinded = Math.max(t.blinded || 0, this.time + this.hold(t, s)); this.fx('mood', { unit: t, mood: 'blind' }); }
  lift(t, s) { if (this.free(t)) return; this.stun(t, s); this.toss(t); }   // knocked into the air
  ghost(u, s) { u.ice = Math.max(u.ice || 0, this.time + s); }   // nothing can hurt it for a while
  // Something that fights along: a turret, a wolf, a plant
  pet(u, type, p, o) { return this.add({ kind: 'minion', pet: u, type, team: u.team, lane: null, x: p.x, z: p.z, r: .45, ms: 5.2, mr: 0, armor: 10, as: 1, range: 1.4, gold: 12, xp: 12, ends: this.time + (o.lasts || 8), ...o }); }
  visible(u) { return !(u.hidden > this.time) || this.bared(u); }   // hidden, unless the true sight of an enemy light is on it (sight.js)
  open(t) {   // buildings can only be hurt in order: outer towers first, the nexus last
    if (!t.solid) return true;
    const stands = f => this.solids.some(o => o.alive && o.team === t.team && o !== t && f(o)), lanes = Object.keys(this.map.lanes);
    const clear = lane => !stands(o => o.lane === lane && (o.kind !== 'crystal' || (o.kind === 'crystal' && !o.fell)));   // a lane stays broken once its crystal fell
    if (t.kind === 'nexus') return !stands(o => o.lane === 'core') && lanes.some(clear);
    if (t.lane === 'core') return lanes.some(clear);
    return !stands(o => o.lane === t.lane && o.order > t.order);
  }
  blocked(u, t, w) {
    const L = dist(u, t), dx = (t.x - u.x) / L, dz = (t.z - u.z) / L;
    return this.units.some(m => m.alive && m.team !== u.team && m !== t && m.kind === 'minion' && (() => {
      const s = (m.x - u.x) * dx + (m.z - u.z) * dz;
      return s > 0 && s < L && Math.abs((m.x - u.x) * dz - (m.z - u.z) * dx) < w;
    })());
  }
  shoot(u, p, o) {
    const a = Math.atan2(p.z - u.z, p.x - u.x);
    this.shots.push({ id: nextId++, src: u, team: u.team, via: this.named(u), x: u.x + Math.cos(a) * 0.7, z: u.z + Math.sin(a) * 0.7, dx: Math.cos(a), dz: Math.sin(a), left: o.range, line: true, ...o });
  }
  named(u) { const v = this.via; return v && (v.by === u || v.by === u.pet) ? v.name : undefined; }   // the ability that is at work for this champion right now
  zone(u, p, o) { const z = { id: nextId++, src: u, team: u.team, via: this.named(u), x: p.x, z: p.z, at: this.time + o.delay, start: this.time, ...o }; this.zones.push(z); this.fx('zone', { zone: z }); return z; }
  beam(u, p, o) {
    const a = Math.atan2(p.z - u.z, p.x - u.x), z = { id: nextId++, src: u, team: u.team, via: this.named(u), x: u.x, z: u.z, a, beam: true, look: 'beam', at: this.time + o.delay, start: this.time, ...o };
    this.zones.push(z); this.fx('zone', { zone: z });
  }
  dash(u, p, o) {
    const a = Math.atan2(p.z - u.z, p.x - u.x), d = Math.min(o.range, Math.max(0.5, o.stop ? o.range : dist(u, p)));
    u.dashing = { dx: Math.cos(a), dz: Math.sin(a), left: d, ...o }; u.face = a;
  }
  place(u, p) { if (u.solid) return; this.bound(Object.assign(u, { x: p.x, z: p.z })); for (let i = 0; i < 3; i++) this.map.settle(u); this.bound(u); u.path = null; }
  bound(u) { const { W, D } = this.map; u.x = clamp(u.x, -W + 1, W - 1); u.z = clamp(u.z, -D + u.r, D - u.r); }
  stun(t, s) { if ((t.veiled || 0) > this.time) return; if (t.fx && t.fx.tough) s *= 1 - t.fx.tough; if (t.solid || !t.alive || t.boss) return; t.stunned = Math.max(t.stunned, this.time + s); t.dashing = null; this.stopRecall(t); }
  root(t, s) { t.rooted = Math.max(t.rooted, this.time + s); }
  slow(t, amount, s) { if ((t.veiled || 0) > this.time) return; if (t.fx && t.fx.tough) s *= 1 - t.fx.tough; if (!t.solid && !t.boss && t.slowed) t.slowed.push({ amount, until: this.time + s }); }
  toss(t) { if (!t.solid && !t.boss) t.tossed = this.time; }
  shield(t, amount, s) { const by = this.by; if (by && by.fx) amount *= 1 + (by.fx.nurse || 0); t.shields.push({ amount, until: this.time + s }); this.blessed(by, t); }
  pull(t, to, gap) { if (t.boss || t.solid) return; const d = dist(t, to); if (d > gap) t.pulled = { x: to.x + (t.x - to.x) / d * gap, z: to.z + (t.z - to.z) / d * gap, until: this.time + 0.3 }; }
  stopRecall(u) { if (u.recall) { u.recall = 0; if (u.portTo) { u.portTo = null; const i = u.spells.indexOf('port'); if (i >= 0) u.cds2[i] = u.port = Math.min(u.cds2[i], this.time + 60); } this.fx('recallStop', { unit: u }); } }   // a broken teleport is ready again after a minute

  damage(src, t, amount, type, basic) {
    if (t.kind === 'ward') return this.chip(src, t, basic);   // lanterns and watchfires: sight.js
    if (!t.alive || this.over) return 0;
    if ((t.ice || 0) > this.time && !t.solid) return 0;
    if (!this.open(t)) { this.fx('immune', { unit: t }); return 0; }
    if (basic && (src.blinded || 0) > this.time) { this.fx('miss', { unit: t }); return 0; }
    const gear = src.fx || {}, worn = t.fx || {}, spell = src.kind === 'hero' && !basic && type !== 'true';
    if (spell && worn.veil && (t.veilAt || 0) <= this.time) { t.veilAt = this.time + worn.veil; t.veiled = this.time + 0.4; this.fx('veil', { unit: t }); }
    if (spell && (t.veiled || 0) > this.time) return 0;
    if (src.kind === 'hero' && t.guard && t.guard.until > this.time && type !== 'true') { this.fx('parry', { unit: t }); if ((src.parried || 0) < this.time) { src.parried = this.time + 1; t.guard.hit(src); } return 0; }
    let resist = type === 'physical' ? t.armor || 0 : type === 'magic' ? t.mr || 0 : 0;
    resist *= 1 - (type === 'magic' ? gear.pierce || 0 : gear.drill || 0);
    if (basic && gear.giant && !t.solid) amount += Math.min(t.hp * gear.giant, 160);
    if (basic && gear.skin && t.kind === 'beast') amount += gear.skin;   // the Skinning Knife
    if (type === 'physical' && t.torn && t.torn.until > this.time) resist *= 1 - t.torn.n * .05;
    if (spell && t.asleep > this.time) amount *= 1.15;
    let n = amount * 100 / (100 + resist);
    if (basic && worn.dull) n *= 1 - worn.dull; if (basic === 'crit' && worn.calm) n *= 1 - worn.calm;
    if (src.kind === 'hero' && !t.solid) { if (gear.cruel && t.hp < t.maxHp * .4) n *= 1 + gear.cruel; if (gear.beast && t.kind === 'beast') n *= 1 + gear.beast; }
    if (src.kind === 'hero' && t.solid) n *= basic ? (this.map.big ? .55 : this.map.brawl ? .8 : 1) : .4;   // stone does not care much about champions, and even less about spells
    if (src.kind === 'hero' && t.kind === 'hero' && this.map.team > 3) n *= this.map.big ? 1.42 : 1.12;
    if (src.kind === 'minion' && t.kind === 'hero') n *= 0.75;
    // Backdoor protection: towers hardly care when no minions are around
    if (t.solid && src.kind === 'hero' && !this.units.some(m => m.alive && m.kind === 'minion' && m.team === src.team && dist(m, t) < 11)) n *= 0.35;
    if (t.kind === 'beast') { if (src.kind === 'hero' || src.pet) { if (!t.aim) t.aim = src; for (const b of this.units) if (b.camp === t.camp && b.kind === 'beast' && !b.aim) b.aim = src; n *= 1 + (CHAMPIONS[src.champion]?.beastBonus || 0) + (src.lane === 'jungle' ? 0.25 : 0); } }
    const P = this.bonus ? null : this.knack(src), Q = this.knack(t); if (P && P.more) n *= P.more(this, src, t, basic); if (Q && Q.less) n *= Q.less(this, t, src); if (t.evident && t.evident.until > this.time && t.evident.team === src.team) n *= 1.08;
    n = sway(this, src, t, n, type, basic);   // what dragons, gifts and plates add or take away
    if (this.exact) { n = amount; this.exact = false; } if (src.brand && src.brand.by === t && src.brand.until > this.time) n *= .8;   // flat(): just the number. Branded by a jungle blade: weaker against its bearer
    const total = n;
    for (const s of t.shields) { const take = Math.min(s.amount, n); s.amount -= take; n -= take; }
    t.hp -= n; t.hitAt = this.time;
    this.tally(src, t, total, type, basic);   // ledger.js: damage taken, and the log the death recap reads
    if (t.asleep > this.time) { t.asleep = 0; t.stunned = Math.min(t.stunned, this.time + .1); }
    if (src.kind === 'hero') {
      if (gear.rend && !t.solid) t.wound = this.time + 3;
      if (worn.rend && basic) src.wound = this.time + 3;
      if (gear.shred && type === 'physical' && !t.solid) t.torn = { n: Math.min(6, (t.torn && t.torn.until > this.time ? t.torn.n : 0) + 1), until: this.time + 5 };
      if (spell && gear.drain && !this.bonus) this.sip(src, total * gear.drain * (t.kind === 'hero' ? 1 : .4) * (src.wound > this.time ? .6 : 1));
      if (spell && gear.rime) this.slow(t, gear.rime, 1);
      if (gear.stack && t.kind === 'hero' && (src.stackAt || 0) < this.time) { src.stackAt = this.time + 4; src.grown += gear.stack; this.stats(src); }
    }
    if (src.kind === 'hero' && !this.bonus) {   // the jungle line: a knife that feeds, a charm that burns and fills the mana, a brand that makes attacks burn
      if (t.kind === 'beast') { if (basic && gear.feast) this.mend(src, src, gear.feast); if (gear.tinder) { this.sear(src, t, gear.tinder, 3, 'tinder', 'magic'); src.kindled = this.time + 3; } }
      if (basic && t.brand && t.brand.by === src && t.brand.until > this.time) this.sear(src, t, 40 + 4 * src.level, 2, 'brand');
    }
    if (t.kind === 'hero' && t.hp > 0) {
      if (worn.lifeline && t.hp < t.maxHp * .3 && (t.lifeAt || 0) < this.time) { t.lifeAt = this.time + 90; t.shields.push({ amount: t.maxHp * worn.lifeline, until: this.time + 4 }); this.fx('lifeline', { unit: t }); }
      if (worn.stasis && t.hp < t.maxHp * .2 && (t.iceAt || 0) < this.time) { t.iceAt = this.time + worn.stasis; this.ghost(t, 2); t.stunned = this.time + 2; t.dashing = null; this.fx('stasis', { unit: t }); }
    }
    if (t.kind === 'hero') {
      this.stopRecall(t); t.lastFight = this.time;
      if (src.kind === 'hero') { t.hurtBy.set(src, this.time); src.provoke = src.struck = this.time; src.lastFight = this.time; src.victim = t; src.dealt += total; }   // struck: the moment it last hurt a champion
    }
    if (src.kind === 'hero') { if (basic && src.steal) this.sip(src, total * src.steal * (src.wound > this.time ? .6 : 1)); }
    this.fx('hurt', { unit: t, src, amount: total, damage: type, crit: basic === 'crit', spell, via: basic ? undefined : this.named(src) });
    if (P && !t.solid && t.hp > 0) { if (basic && P.hit) P.hit(this, src, t, total); if (spell && P.spell) P.spell(this, src, t, total); } if (Q && Q.hurt && t.hp > 0) Q.hurt(this, t, src, total); if (!t.alive) return total;
    if (spell && gear.burn && t.kind !== 'minion') t.fire = { by: src, until: this.time + 3, each: t.maxHp * gear.burn / 6 * (t.boss ? 0.35 : 1), next: (t.fire && t.fire.until > this.time ? t.fire.next : this.time + 0.5) };
    if (src.kind === 'hero' && !this.bonus && !t.solid) {
      if (basic) {
        if (gear.hit) this.extra(src, t, gear.hit + gear.hitap * src.ap, 'magic'); if (!t.alive) return total;
        if (src.blade > this.time) { src.blade = 0; this.extra(src, t, CHAMPIONS[src.champion].base.ad * gear.blade + src.ap * gear.bladeap, 'physical'); this.fx('blade', { unit: t }); if (!t.alive) return total; }
        if (gear.cleave) for (const e of this.enemies({ ...src, x: t.x, z: t.z }, 2.4)) if (e !== t) this.extra(src, e, amount * gear.cleave, 'physical');
      } else if (spell && gear.echo && (src.echoAt || 0) < this.time && t.kind !== 'minion') { src.echoAt = this.time + gear.echo; for (const e of this.enemies({ ...src, x: t.x, z: t.z }, 2.6)) this.extra(src, e, 70 + src.ap * .12, 'magic'); this.fx('echo', { x: t.x, z: t.z, by: src }); if (!t.alive) return total; }
    }
    if (basic && worn.thorns && src.kind !== 'tower' && src.alive) this.damage(t, src, total * worn.thorns, 'true');
    if (basic && gear.bolt && src.kind === 'hero') { src.charge = (src.charge || 0) + 1; if (src.charge >= 4) { src.charge = 0; let from = t; const met = new Set([t]); for (let i = 0; i < 4; i++) { const e = i ? this.units.filter(x => x.alive && x.team !== src.team && !met.has(x) && !x.solid && dist(x, from) < 5 && this.visible(x)).sort((a, b) => dist(a, from) - dist(b, from))[0] : t; if (!e) break; met.add(e); this.fx('bolt', { from: i ? from : src, to: e }); if (e.alive) this.damage(src, e, gear.bolt * (1 + src.level * 0.06), 'magic', true); from = e; } } }
    if (t.hp <= 0 && t.alive) {
      if (worn.revive && (t.reviveAt || 0) <= this.time) { t.reviveAt = this.time + worn.revive; t.hp = t.maxHp * 0.45; t.stunned = this.time + 1.2; t.veiled = this.time + 1.2; t.fire = t.sears = null; t.dashing = null; this.fx('revive', { unit: t }); }
      else this.kill(t, src);
    }
    return total;
  }

  give(u, gold, xp) {   // the big valley is a long match: levels and gold come slower there
    u.gold += gold * (this.map.big ? .86 : 1);
    if (u.level < MAX_LEVEL) {
      u.xp += xp * (this.map.big ? .66 : this.map.brawl ? .85 : 1);
      while (u.level < MAX_LEVEL && u.xp >= XP[u.level]) { u.level++; u.points++; this.stats(u); this.fx('level', { unit: u }); if (!u.human) this.learnAI(u); }
    }
  }

  kill(t, src) {
    t.alive = false; t.hp = 0; t.diedAt = this.time; t.dashing = null; t.sears = null;
    this.fx('death', { unit: t, src });
    const near = this.heroes.filter(h => h.team !== t.team && h.alive && dist(h, t) < 18);
    if (src.pet) src = src.pet;
    if (t.kind === 'minion') {
      if (src.kind === 'hero') { src.cs++; this.give(src, t.gold, 0); this.fx('gold', { unit: src, x: t.x, z: t.z, amount: t.gold }); this.knack(src)?.slay?.(this, src, t, t.gold); } for (const h of near) this.knack(h)?.fallen?.(this, h, t);
      near.forEach(h => this.give(h, this.map.brawl && h !== src ? t.gold * .35 : 0, t.xp * (this.map.brawl ? 1.25 : 1) / (0.55 + near.length * 0.45)));
    } else if (t.kind === 'hero') {
      const spree = t.streak || 0;   // for the kill feed: how many it had slain in a row
      t.d++; t.recall = 0; t.order = null; t.respawn = this.time + (this.map.brawl ? 6 + t.level * 1.1 : this.map.big ? 6 + t.level * 1.25 + Math.min(16, this.time / 60 * .6) : 6 + t.level * 1.7 + Math.min(14, this.time / 60)); t.streak = 0;
      const helpers = [...t.hurtBy].filter(([h, when]) => this.time - when < 10 && h !== src).map(([h]) => h);
      let killer = src.kind === 'hero' ? src : helpers.shift();
      t.hurtBy.clear();
      if (killer) {
        killer.k++; killer.streak = (killer.streak || 0) + 1; this.kills[killer.team]++;
        killer.multi = this.time - (killer.lastKill || -99) < 11 ? (killer.multi || 1) + 1 : 1; killer.lastKill = this.time;
        const bounty = bountyOf(this, t, killer, helpers) + (this.firstBlood ? 0 : 120);
        this.give(killer, bounty, 90 + t.level * 42);
        this.fx('gold', { unit: killer, x: t.x, z: t.z, amount: bounty });
        for (const h of [killer, ...helpers]) if (h.alive) this.knack(h)?.takedown?.(this, h, t);
        helpers.filter(h => h !== killer).forEach(h => { h.a++; this.give(h, assist(bounty, helpers.length), 60 + t.level * 30); });
        near.filter(h => h !== killer && !helpers.includes(h)).forEach(h => this.give(h, 40, 50 + t.level * 24));
        this.fx('kill', { killer, victim: t, first: !this.firstBlood, multi: killer.multi, streak: killer.streak, assists: helpers, ended: spree });
        this.firstBlood = true;
      } else this.fx('kill', { killer: null, by: src, victim: t });
    } else if (t.kind === 'beast') {
      const b = BEASTS[t.type], team = src.team; t.camp.alive--; if (!t.camp.alive) t.camp.at = this.time + b.back;
      for (const h of near) this.knack(h)?.fallen?.(this, h, t); if (src.kind === 'hero') { src.cs++; this.give(src, b.gold, b.xp * 1.1 * (1 + (src.fx.lore || 0))); this.fx('gold', { unit: src, x: t.x, z: t.z, amount: b.gold }); this.knack(src)?.slay?.(this, src, t, b.gold); if (b.gift) { src.buffs = src.buffs.filter(q => q.of !== b.gift.of); src.buffs.push({ until: this.time + (b.gift.short || 100), gift: b.gift.of, ...b.gift }); this.stats(src); this.fx('gift', { unit: src, text: b.giftText }); } }
      near.filter(h => h !== src && h.team === team).forEach(h => this.give(h, b.gold * 0.3, b.xp * 0.4));
      if (b.team && team < 2) { for (const h of this.heroes) if (h.team === team) { h.buffs.push({ until: this.time + (b.stacks ? 1e6 : 150), ...b.team, ...(b.stacks ? { of: 'drake' } : {}) }); this.stats(h); if (h !== src) this.give(h, b.gold * 0.6, 0); } if (b.boon) this.boon[team] = this.time + b.boon; if (b.stacks) this.drakes[team]++; this.fx('boss', { team, name: b.name, text: b.teamText, beast: t.type, src }); }
      reap(this, t, src);
    } else if (t.kind === 'tower') {
      this.heroes.filter(h => h.team !== t.team).forEach(h => this.give(h, 200, 120));
      this.fx('tower', { unit: t, src });
    } else if (t.kind === 'crystal') {
      t.fell = true; t.back = this.time + 210; this.heroes.filter(h => h.team !== t.team).forEach(h => this.give(h, 100, 80)); this.fx('crystal', { unit: t });
    } else { this.over = { winner: 1 - t.team, time: this.time }; this.fx('end', { winner: 1 - t.team, unit: t }); }
  }

  // ---- Commands, used by the player and by the AI
  learn(u, i) {
    const max = i === 3 ? 3 : 5, need = i === 3 ? [6, 11, 16][u.ranks[3]] : u.ranks[i] * 2 + 1;
    if (!u.points || u.ranks[i] >= max || u.level < need) return false;
    u.ranks[i]++; u.points--; this.fx('learn', { unit: u, i }); return true;
  }
  canLearn(u, i) { const max = i === 3 ? 3 : 5, need = i === 3 ? [6, 11, 16][u.ranks[3]] : u.ranks[i] * 2 + 1; return u.points > 0 && u.ranks[i] < max && u.level >= need; }
  ready(u, i) { const s = face(u, CHAMPIONS[u.champion].skills[i]); return u.ranks[i] > 0 && u.cds[i] <= this.time && u.mana >= at(s.cost, u.ranks[i]); }
  cast(u, i, p) {
    if (!u.alive || this.over || u.stunned > this.time || (u.muted || 0) > this.time || u.dashing || !this.ready(u, i)) return false;
    const s = face(u, CHAMPIONS[u.champion].skills[i]), k = u.ranks[i];
    let q = { x: p.x, z: p.z };
    const d = dist(u, q);
    if (s.aim === 'point' && d > s.range) q = { x: u.x + (q.x - u.x) / d * s.range, z: u.z + (q.z - u.z) / d * s.range };
    if (s.aim !== 'self' && d > 0.05) u.face = Math.atan2(q.z - u.z, q.x - u.x);
    if (s.aim === 'line' && d <= 0.05) q = { x: u.x + Math.cos(u.face), z: u.z + Math.sin(u.face) };
    u.mana -= at(s.cost, k); u.cds[i] = this.time + at(s.cd, k) * 100 / (100 + u.haste); u.castAt = this.time; u.castKey = s.key;
    this.stopRecall(u); if (!s.escape && !s.stealth) u.hidden = 0;
    this.fx('cast', { unit: u, i, x: q.x, z: q.z, name: s.name }); if (this.via && this.via.by === u) this.via.name = s.name;   // name: the face of the key that is cast; whatever it sets in motion carries it as `via` (shots, zones, blows) so the interface can give each ability its own look (spellfx.js)
    this.by = u; const done = s.cast(this, u, q, k); this.by = null;
    if (done === false) { u.mana += at(s.cost, k); u.cds[i] = this.time + 0.3; return false; }
    if (u.fx.blade && (u.bladeAt || 0) < this.time) { u.bladeAt = this.time + 1.5; u.blade = this.time + 6; }
    this.knack(u)?.cast?.(this, u, i); return true;
  }
  release(u, key, p) { return release(this, u, key, p); }   // lets go of an ability that is being charged (kits2.js)
  spell(u, which, p) {   // one of the two spells the champion brought along (spells.js). u.cds2 says when they are ready again; u.skim, u.heal, u.port and the like repeat it under the name of the spell
    const s = SPELLS[which], i = u.spells.indexOf(which); if (!s || i < 0 || !u.alive || this.over || (u.stunned > this.time && !s.free)) return false;
    const again = u.cds2[i] > this.time; if (again && !(s.again && s.again(this, u))) return false;   // a second cast that the first one left open does not wait
    if (s.cast(this, u, p) === false) return false; if (!s.channel) this.stopRecall(u);
    if (!again) u.cds2[i] = u[which] = this.time + s.cd * (u.spellHaste || 1); return true;
  }
  drink(u) { if (!u.alive || !u.coffee || u.sipping > this.time) return false; u.coffee--; u.sipping = this.time + 8; this.fx('drink', { unit: u }); return true; }
  startRecall(u) { if (this.map.brawl) return; if (u.alive && !u.recall && !this.over && !this.atHome(u)) { u.order = null; u.recall = this.time + 5; this.fx('recall', { unit: u }); } }
  // Parts already in the bag count toward what is made of them
  price(u, id) { return quote(u.items, id); }
  buy(u, id) {
    const { cost, uses } = this.price(u, id), item = ITEMS[id];
    if (!this.canShop(u) || u.gold < cost) return false;
    if (id === 'coffee') { if (u.coffee >= 5) return false; u.coffee++; }
    else if (id === 'elixir') { if (u.buffs.some(b => b.of === 'elixir')) return false; u.buffs.push({ of: 'elixir', gift: 'elixir', until: this.time + 180, ad: 25, ap: 40, hp: 200 }); }
    else if (item.sight) { if (!this.takeSight(u, id)) return false; }   // a watchfire to carry, or the other trinket: sight.js
    else {
      const bag = u.items.slice(); for (const part of uses) bag.splice(bag.indexOf(part), 1);
      if (bag.length >= SLOTS || (item.shoes && bag.some(i => ITEMS[i].shoes)) || (item.tier === 3 && bag.includes(id)) || (item.start && bag.some(i => ITEMS[i].start)) || (item.jungle && (!u.spells.includes('smite') || bag.some(i => ITEMS[i].jungle)))) return false;
      bag.push(id); u.items = bag;
    }
    u.gold -= cost; this.stats(u); this.fx('buy', { unit: u, id, made: uses.length > 0 }); this.knack(u)?.bought?.(this, u, id); return true;
  }
  sell(u, slot) { const id = u.items[slot]; if (!id || !this.canShop(u)) return false; u.items.splice(slot, 1); u.gold += Math.round(ITEMS[id].cost * 0.7); this.stats(u); this.fx('buy', { unit: u, id }); return true; }

  // ---- One tick
  step(dt) {
    if (this.over) { this.time += dt; return; }
    this.time += dt;
    if (this.time >= this.nextWave) { this.spawnWave(); this.nextWave += this.map.wave; }
    for (const c of this.camps) if (!c.alive && this.time >= c.at) this.spawnCamp(c);
    if (this.time >= this.planAt) { this.planAt = this.time + 3; if (this.map.big) for (const t of [0, 1]) this.plan[t] = this.strategy(t); }
    if (this.time >= this.sightAt) { this.sightAt = this.time + 0.2; this.look(); }
    for (const u of this.units) if (u.alive) this.update(u, dt);
    for (const h of this.heroes) if (!h.alive && this.time >= h.respawn) {
      h.alive = true; this.stats(h); h.hp = h.maxHp; h.mana = h.maxMana; h.stunned = 0; h.slowed = []; h.shields = []; h.order = null; h.fresh = this.time + 20; this.home(h); this.fx('respawn', { unit: h });
    }
    if (this.timers.length) { const due = this.timers.filter(x => x.at <= this.time); this.timers = this.timers.filter(x => x.at > this.time); due.forEach(x => x.f()); }
    this.separate(); this.fly(dt); this.burst(); this.landmarks();
    tick(this, dt);
    this.units = this.units.filter(u => u.alive || (u.kind !== 'minion' && u.kind !== 'beast') || this.time - u.diedAt < 1.2);
  }

  // Fallen crystals grow back, and the relics on the bridge heal whoever walks over them
  landmarks() {
    for (const c of this.solids) if (c.kind === 'crystal' && !c.alive && this.time >= c.back) { c.alive = true; c.hp = c.maxHp; this.fx('regrow', { unit: c }); }
    for (const r of this.relics) if (this.time >= r.at) { const h = this.heroes.find(u => u.alive && Math.hypot(u.x - r.x, u.z - r.z) < 1.5 && u.hp < u.maxHp * .97); if (!h) continue; r.at = this.time + 65; this.fx('relic', { x: r.x, z: r.z, unit: h }); for (const f of this.friends(h, 7)) { this.mend(f, f, 70 + f.maxHp * .14); f.mana = Math.min(f.maxMana, f.mana + f.maxMana * .22); } }
  }
  spawnWave() {
    this.wave++;
    const n = this.wave, big = n % 3 === 0;
    for (const team of [0, 1]) for (const lane in this.map.lanes) {
      const broken = this.solids.some(o => o.kind === 'crystal' && o.team !== team && o.lane === lane && !o.alive);
      const types = ['melee', 'melee', 'melee', ...(broken ? ['super'] : big ? ['cannon'] : []), 'caster', 'caster', 'caster'], late = 1 + Math.max(0, this.time / 60 - (this.map.big ? 23 : this.map.brawl ? 12 : 6)) * (this.map.big ? 0.12 : 0.24), strong = (this.boon[team] > this.time ? 1.35 : 1) * late;   // long matches end themselves
      types.forEach((type, i) => {
        const g = Math.min(26, n), p = this.map.spot(lane, 5 + (types.length - i) * 1.1, team);
        const b = { melee: { maxHp: 440 + g * 21, ad: 13 + g * 1.1, range: 1.3, as: 0.95, gold: 23, xp: 58, armor: 5 + g * 0.8 }, caster: { maxHp: 280 + g * 13, ad: 21 + g * 1.7, range: 6, as: 0.7, gold: 17, xp: 34, armor: 0 },
          cannon: { maxHp: 820 + g * 40, ad: 38 + g * 2.4, range: 5, as: 0.8, gold: 62, xp: 95, armor: 15 + g }, super: { maxHp: 1500 + g * 70, ad: 70 + g * 4, range: 1.6, as: 0.85, gold: 60, xp: 95, armor: 60 + g } }[type];
        this.add({ kind: 'minion', type, team, lane, x: p.x, z: p.z + (i % 3 - 1) * 1.2, r: type === 'cannon' ? 0.75 : type === 'super' ? .8 : 0.45, ms: this.map.pace, mr: 0, strong: strong > 1.3, ...b, maxHp: b.maxHp * strong, ad: b.ad * strong });
      });
    }
  }
  spawnCamp(c) {
    const b = BEASTS[c.type], g = 1 + Math.min(b.boss ? 1.1 : 1.5, Math.max(0, this.time - (b.first || 0)) / 1000); c.alive = b.n;
    for (let i = 0; i < b.n; i++) { const a = i * 2.1, d = b.n > 1 ? 1.1 : 0; this.add({ kind: 'beast', type: c.type, team: 2, camp: c, x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, hx: c.x + Math.cos(a) * d, hz: c.z + Math.sin(a) * d, r: b.r, maxHp: b.maxHp * g, ad: b.ad * g, range: b.range, as: b.as, ms: b.ms, armor: b.armor, mr: b.armor, gold: b.gold, boss: b.boss, meek: b.meek }); }
    if (b.first) this.fx('arrive', { beast: c.type, name: b.name });
  }
  beastTurn(u, dt) {
    const home = Math.hypot(u.x - u.hx, u.z - u.hz);
    if (u.meek) { if (u.aim && u.aim.alive && home < 12 && dist(u, u.aim) < 9) { const a = Math.atan2(u.z - u.aim.z, u.x - u.aim.x); this.go(u, { x: u.x + Math.cos(a) * 3, z: u.z + Math.sin(a) * 3 }, dt); } else { u.aim = null; if (home > .5) this.go(u, { x: u.hx, z: u.hz }, dt); else u.moving = false; } return; }
    if (u.aim && (!u.aim.alive || home > 8 || dist(u, u.aim) > 11 || !this.visible(u.aim))) { u.aim = null; u.calm = this.time + 2; }
    if (u.aim) return this.attack(u, u.aim, dt);
    if (home > 0.4) this.go(u, { x: u.hx, z: u.hz }, dt); else u.moving = false; if (this.time > (u.calm || 0) - 2) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.12 * dt);
  }
  // What each team can see: anything near one of its own with no wall in between, unless it hides in brush nobody shares and keeps its hands still.
  // On top of that come the lights of sight.js: lanterns, watchfires, the true sight of towers, and whatever else is pushed onto this.lights
  look() {
    const M = this.map; this.shine(); if (!M.big && !M.brush.length) return; const eyes = [0, 1].map(t => this.units.filter(u => u.alive && u.team === t));
    if (M.brush.length) for (const u of this.units) if (u.alive && !u.solid) u.brush = M.inBrush(u);
    for (const u of this.wards.length ? this.units.concat(this.wards) : this.units) if (!u.solid && u.alive) for (const t of [0, 1]) if (u.team !== t && eyes[t].some(e => { const d = dist(e, u); return d < (!M.big ? 40 : e.kind === 'hero' ? 14.5 : e.kind === 'minion' ? 9 : 12) && (!u.brush || u.brush === e.brush || d < 1.6 || this.loud(u)) && this.sightline(e, u); })) (u.seen ||= [-9, -9])[t] = this.time;
  }
  spotted(u, team) { return u.team === team || u.solid || (!this.map.big && !u.brush) || this.time - ((u.seen || [-9, -9])[team]) < 0.7 || this.lit(u, team) > 0; }

  speed(u) {
    u.slowed = u.slowed.filter(s => s.until > this.time);
    return u.ms * (1 - u.slowed.reduce((m, s) => Math.max(m, s.amount), 0)) * (u.fx && u.fx.sprint && this.time - u.lastFight > 4 ? 1 + u.fx.sprint : 1) * (u.frog > this.time ? .6 : 1);
  }

  // The next point on the way to p, around the clutter
  nav(u, p) {
    if (this.map.clear(u, p)) { u.path = null; return p; }
    if (!u.path || !u.path.length || Math.hypot(u.goal.x - p.x, u.goal.z - p.z) > 1.6 || this.time > u.pathAt + 2.5) { u.path = this.map.route(u, p); u.goal = { x: p.x, z: p.z }; u.pathAt = this.time + this.random() * 0.5; }
    while (u.path.length > 1 && (dist(u, u.path[0]) < 0.5 || this.map.clear(u, u.path[1]))) u.path.shift();
    return u.path[0];
  }
  go(u, end, dt, stop = 0.1) {
    if (Math.hypot(end.x - u.x, end.z - u.z) <= stop) { u.moving = false; u.vx = u.vz = 0; return true; }
    const p = u.kind === 'hero' || u.kind === 'beast' ? this.nav(u, end) : end; if (p !== end) stop = 0;
    let dx = p.x - u.x, dz = p.z - u.z; const d = Math.hypot(dx, dz);
    if (d <= stop) { u.moving = false; u.vx = u.vz = 0; return true; }
    dx /= d; dz /= d;
    // Walk around towers and the nexus
    for (const o of this.solids) {
      if (!o.alive) continue;
      const ox = o.x - u.x, oz = o.z - u.z, along = ox * dx + oz * dz, side = ox * dz - oz * dx, gap = o.r + u.r + 0.35;
      if (along > 0 && along < Math.min(4.5, d) && Math.abs(side) < gap) {
        const turn = (side >= 0 ? -1 : 1) * (1 - Math.abs(side) / gap * 0.5) * 1.2, k = side === 0 ? 1 : turn, nx = dx - dz * -k * 0.9, nz = dz + dx * -k * 0.9, m = Math.hypot(nx, nz);
        dx = nx / m; dz = nz / m;
      }
    }
    const v = this.speed(u), n = Math.min(v * dt, d);
    u.vx = dx * v; u.vz = dz * v; u.x += dx * n; u.z += dz * n; u.moving = true; u.face = Math.atan2(dz, dx);
    this.bound(u); return false;
  }

  attack(u, t, dt) {   // walk into range, then swing
    const reach = u.range + t.r + (u.kind === 'hero' ? 0.2 : 0);
    if (dist(u, t) > reach) { if (u.kind !== 'tower' && u.rooted <= this.time && !u.still) this.go(u, t, dt, u.human ? reach - 0.05 : reach * 0.96); return; }
    u.moving = false; u.vx = u.vz = 0; if (u.kind !== 'tower') u.face = Math.atan2(t.z - u.z, t.x - u.x);
    if (u.cool > this.time || u.frog > this.time) return;
    u.cool = this.time + 1 / u.as; u.swingAt = this.time; u.swingFor = Math.min(0.5, 0.6 / u.as);
    this.stopRecall(u); u.hidden = 0; if (u.kind === 'hero') u.provoke = t.solid || t.kind === 'hero' ? this.time : u.provoke;
    let n = u.ad, kind = 'physical', basic = true;
    if (u.kind === 'hero') { if (u.empower) { n += u.empower; u.empower = 0; } if (u.lunge && u.lunge.until > this.time) { n += u.lunge.n; u.lunge = null; } if (u.crit && this.random() < u.crit) { n *= 1.9 + u.fx.critx; basic = 'crit'; } }
    if (u.kind === 'tower') { u.heat = t.kind === 'hero' && u.last === t ? Math.min(2.2, (u.heat || 1) + 0.35) : 1; u.last = t; n *= t.kind === 'hero' ? u.heat : t.type === 'cannon' ? 1.1 : 1.6; }
    if (u.kind === 'minion' && t.kind === 'tower') n *= u.strong ? 1.6 : 1.15;
    const ranged = u.kind === 'tower' || u.range > 3;
    this.fx('swing', { unit: u, target: t, ranged });
    if (ranged) this.shots.push({ id: nextId++, src: u, team: u.team, x: u.x, z: u.z, homing: t, speed: u.kind === 'tower' ? 17 : u.kind === 'hero' ? 21 : 13, look: u.kind === 'tower' ? 'tower' : u.kind === 'hero' ? 'auto' : u.type, y: u.kind === 'tower' ? 5.2 : 1.1, hit: () => this.damage(u, t, n, kind, basic) });
    else this.damage(u, t, n, kind, basic);
  }

  update(u, dt) {
    const now = this.time;
    u.shields = u.shields.filter(s => s.until > now && s.amount > 0);
    if (u.fire) { if (now > u.fire.until || !u.alive) u.fire = null; else if (now >= u.fire.next) { u.fire.next += 0.5; this.damage(u.fire.by, u, u.fire.each, 'true'); if (!u.alive) return; } }
    if (u.sears) { for (const b of u.sears) if (now >= b.next && b.next <= b.until) { b.next += .5; if (b.type === 'true') this.flat(b.by, u, b.each); else this.extra(b.by, u, b.each, b.type); this.fx('spell', { unit: u, id: 'ember' }); if (!u.alive) return; } if (u.sears.every(b => b.next > b.until)) u.sears = null; }
    if (u.kind === 'crystal' && now - (u.hitAt || -99) > 8) u.hp = Math.min(u.maxHp, u.hp + 14 * dt); if (u.kind === 'crystal') return;
    if (u.pet && (now > u.ends || !u.pet.alive && !u.stays)) { u.alive = false; u.hp = 0; u.diedAt = now; this.fx('fadeout', { unit: u }); return; }
    if (u.kind === 'nexus') { if (now - (u.hitAt || -99) > 8) u.hp = Math.min(u.maxHp, u.hp + 12 * dt); return; }
    if (u.kind === 'hero') {
      const h = this.atHome(u) && !this.map.brawl;
      u.hp = Math.min(u.maxHp, u.hp + (u.regen * (u.wound > now ? .6 : 1) + (h ? u.maxHp * 0.11 : 0) + (u.sipping > now ? 19 * (u.brew || 1) : 0)) * dt);
      u.mana = Math.min(u.maxMana, u.mana + (2.4 + u.level * 0.28 + (u.manaRegen || 0) + (h ? u.maxMana * 0.12 : 0)) * (u.kindled > now ? 3 : 1) * dt);
      if (now > 5) u.gold += ((this.map.brawl ? 6.2 : this.map.big ? 4.2 : 2.6) + (u.purse || 0)) * dt;
      if (u.fx.last && now - u.lastFight > 6 && now - (u.hitAt || -9) > 6) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * u.fx.last * dt);
      if (u.fx.chill && now > (u.chillAt || 0)) { u.chillAt = now + 0.5; for (const t of this.enemies(u, 5)) this.slow(t, u.fx.chill, 0.6); }
      if (u.fx.sun && now > (u.sunAt || 0)) { u.sunAt = now + 0.5; for (const t of this.enemies(u, 2.8)) this.extra(u, t, 6 + u.level * .9 + u.maxHp * .0035, 'magic'); }
      if (u.fx.pyre && now > (u.pyreAt || 0)) { u.pyreAt = now + 1; for (const t of this.enemies(u, 3.5)) if (t.kind !== 'beast' || t.aim) this.extra(u, t, (u.fx.pyre + u.level * 2) * (t.kind === 'hero' ? 1 : 2), 'magic'); }   // Embers of the jungle blades; beasts that sleep are left alone
      if (u.fx.aura && now > (u.auraT || 0)) { u.auraT = now + 1; for (const f of this.friends(u, 9)) { const had = f.buffs.some(b => b.of === 'aura'); f.buffs = f.buffs.filter(b => b.of !== 'aura'); f.buffs.push({ of: 'aura', until: now + 1.6, armor: u.fx.aura, mr: u.fx.aura }); if (!had) this.stats(f); } }
      if (now > (u.tickAt || 0)) { u.tickAt = now + 0.5; this.knack(u).tick?.(this, u); }
      if (u.buffs.some(b => b.until <= now)) this.stats(u);
      // The fountain burns intruders
      if (this.isBase(u, 1 - u.team)) { u.hp -= u.maxHp * 0.35 * dt; if (u.hp <= 0) return this.kill(u, { kind: 'fountain', team: 1 - u.team }); }
      if (!u.human) this.reflexAI(u);
      if (u.recall && now >= u.recall) { u.recall = 0; this.fx('blink', { x: u.x, z: u.z, color: 0x7fd0ff }); if (u.portTo) { this.place(u, u.portTo); u.portTo = null; } else this.home(u); this.fx('blink', { x: u.x, z: u.z, color: 0x7fd0ff }); u.order = null; }
    }
    if (u.pulled) { const k = Math.min(1, dt * 12); u.x += (u.pulled.x - u.x) * k; u.z += (u.pulled.z - u.z) * k; if (now > u.pulled.until) u.pulled = null; }
    if (u.dashing) {
      const d = u.dashing, n = Math.min(d.left, d.speed * dt); u.x += d.dx * n; u.z += d.dz * n; d.left -= n; u.moving = true;
      this.bound(u);
      if (d.through) for (const t of this.enemies(u, 0.8)) if (!(d.met ||= new Set()).has(t)) { d.met.add(t); d.through(t); }
      const t = d.hit && this.enemies(u, 0.7).find(e => e.kind === 'hero');
      if (t) d.hit(t);
      if (t || d.left <= 0.01) { u.dashing = null; this.place(u, u); if (d.land) d.land(); }
      return;
    }
    if (u.stunned > now) { u.moving = false; u.vx = u.vz = 0; return; }
    if (u.scared) { if (u.scared.until < now) u.scared = null; else { const a = Math.atan2(u.z - u.scared.z, u.x - u.scared.x); u.x += Math.cos(a) * this.speed(u) * .55 * dt; u.z += Math.sin(a) * this.speed(u) * .55 * dt; u.face = a; u.moving = true; this.bound(u); return; } }
    if (u.lured) { const l = u.lured; if (l.until < now || !l.to.alive) u.lured = null; else { const a = Math.atan2(l.to.z - u.z, l.to.x - u.x); if (dist(u, l.to) > 1.2) { u.x += Math.cos(a) * this.speed(u) * .6 * dt; u.z += Math.sin(a) * this.speed(u) * .6 * dt; } u.face = a; u.moving = true; this.bound(u); return; } }
    if (u.taunted) { const l = u.taunted; if (l.until < now || !l.to.alive) u.taunted = null; else { this.attack(u, l.to, dt); return; } }
    if (u.kind === 'tower') return this.towerTurn(u, dt);
    if (u.pet) return this.petTurn(u, dt);
    if (u.kind === 'minion') return this.minionTurn(u, dt);
    if (u.kind === 'beast') return this.beastTurn(u, dt);
    if (!u.human) { u.think -= dt; if (u.think <= 0) { u.think = this.mind(u).think * (0.7 + this.random() * 0.6); this.thinkAI(u); } }
    this.obey(u, dt);
  }

  obey(u, dt) {
    const o = u.order;
    if (u.recall) { u.moving = false; return; }
    const root = u.rooted > this.time;
    if (!o) {
      u.moving = false; u.vx = u.vz = 0;
      if (u.human && !this.atHome(u)) { const t = this.pick(u, u.range + 0.2, true); if (t && this.time - (u.idleSince || 0) > 0.35) this.attack(u, t, dt); }
      return;
    }
    if (o.type === 'attack') {
      if (!o.target.alive || (o.target.team !== u.team && (!this.visible(o.target) || !this.spotted(o.target, u.team)))) { u.order = u.human ? { type: 'hold' } : null; u.idleSince = this.time; return; }
      this.attack(u, o.target, dt);
    } else if (o.type === 'amove') {
      // The player hits what is within reach, closest to the click first, and never runs after anything; that keeps the distance while kiting
      const old = o.prey, t = !u.human ? this.pick(u, u.range + 2, false) : old && old.alive && this.visible(old) && dist(u, old) <= u.range + old.r + 0.2 ? old : o.prey = this.pick(u, u.range + 0.2, false, o);
      if (t) this.attack(u, t, dt); else if (!root && this.go(u, o, dt)) { u.order = null; u.idleSince = this.time; }
    } else if (o.type === 'move') { if (root) { u.moving = false; return; } if (this.go(u, o, dt)) { u.order = null; u.idleSince = this.time; } }
    else { u.order = null; u.idleSince = this.time; }
  }

  pick(u, r, heroesLast, near) {
    let best = null, score = 1e9;
    for (const t of this.units) {
      if (!t.alive || t.team === u.team || t.team === 2 || !this.visible(t) || !this.spotted(t, u.team) || !this.open(t)) continue;
      const d = dist(u, t) - t.r; if (d > r) continue;
      const s = near ? dist(near, t) - (t.kind === 'hero' ? 1.5 : 0) : d + (t.kind === 'hero' ? (heroesLast ? 4 : -3) : 0) + t.hp / t.maxHp;
      if (s < score) { score = s; best = t; }
    }
    return best;
  }

  towerTurn(u, dt) {
    const near = this.units.filter(t => t.alive && t.team !== u.team && (t.kind === 'hero' || t.kind === 'minion') && this.visible(t) && dist(u, t) < u.range + t.r);
    if (!near.length) { u.aim = null; return; }
    // Troops come first. Only a champion who hurts a defender under the tower is shot at, and then for as long as it stays in range.
    // Hitting the tower itself, or just standing there, never draws its fire while troops are around.
    const bully = near.find(t => t.kind === 'hero' && this.time - (t.struck || -9) < 1.5 && t.victim && t.victim.team === u.team && dist(t.victim, u) < u.range + 2);
    if (bully) u.angry = bully; if (u.angry && !near.includes(u.angry)) u.angry = null;
    const troops = near.filter(t => t.kind === 'minion');
    if (u.angry) u.aim = u.angry; else if (!u.aim || !near.includes(u.aim) || (u.aim.kind === 'hero' && troops.length)) u.aim = (troops.length ? troops : near).reduce((a, b) => dist(u, a) < dist(u, b) ? a : b);
    this.attack(u, u.aim, dt);
  }

  petTurn(u, dt) {   // stays near its master and bites whatever the master fights
    const m = u.pet; if (!u.aim || !u.aim.alive || !this.visible(u.aim) || dist(u, u.aim) > (u.still ? u.range + u.aim.r : 9) || (u.check || 0) < this.time) {
      u.check = this.time + .4; let best = null, score = 1e9; for (const t of this.units) { if (!t.alive || t.team === u.team || (t.team === 2 && !t.aim) || !this.visible(t) || !this.open(t)) continue; const d = dist(u, t) - t.r; if (d > (u.still ? u.range : 7.5)) continue; const s = d - (t === m.order?.target || t === m.victim ? 5 : 0) - (t.kind === 'hero' ? 2 : 0); if (s < score) { score = s; best = t; } } u.aim = best;
    }
    if (u.aim) this.attack(u, u.aim, dt); else if (!u.still && dist(u, m) > 2.5) this.go(u, { x: m.x + Math.cos(u.id) * 1.8, z: m.z + Math.sin(u.id) * 1.8 }, dt); else u.moving = false;
  }

  minionTurn(u, dt) {
    if (u.siege) return charge(this, u, dt);
    if (!u.aim || !u.aim.alive || !this.visible(u.aim) || dist(u, u.aim) > 9 || (u.check || 0) < this.time) {
      u.check = this.time + 0.5 + this.random() * 0.2;
      let best = null, score = 1e9;
      for (const t of this.units) {
        if (!t.alive || t.team === u.team || t.team === 2 || !this.visible(t) || !this.open(t)) continue;
        const d = dist(u, t) - t.r; if (d > 7.5) continue;
        const angry = t.kind === 'hero' && this.time - (t.struck || -9) < 1.5 && t.victim && t.victim.team === u.team;
        const s = d + (t.kind === 'hero' ? (angry ? -4 : 5) : t.kind === 'tower' ? 2 : 0) + (t === u.aim ? -1 : 0);
        if (s < score) { score = s; best = t; }
      }
      u.aim = best;
    }
    if (u.aim) this.attack(u, u.aim, dt);
    else {
      const here = this.map.along(u.lane, u.x, u.z, u.team); u.s = here.s;
      const next = this.map.spot(u.lane, here.s + 3.5, u.team); this.go(u, here.s > this.map.routes[u.lane].total - 4 ? this.map.core(1 - u.team) : { x: next.x + Math.cos(u.id * 1.7) * .9, z: next.z + Math.sin(u.id * 2.4) * .9 }, dt);
    }
  }

  separate() {
    const m = this.units.filter(u => u.alive && (u.kind === 'hero' || u.kind === 'minion' || u.kind === 'beast')), solid = this.solids.filter(u => u.alive);
    for (let i = 0; i < m.length; i++) {
      const a = m[i];
      for (let j = i + 1; j < m.length; j++) {
        const b = m[j]; if (Math.abs(a.x - b.x) > 3 || a.dashing || b.dashing) continue;
        const dx = b.x - a.x, dz = b.z - a.z, gap = (a.r + b.r) * (a.kind === 'hero' && b.kind === 'hero' ? 0.9 : a.kind === b.kind ? 0.95 : 0.6); let d = Math.hypot(dx, dz);
        if (d >= gap) continue;
        if (d < 0.01) d = 0.01;
        const push = (gap - d) * 0.35, nx = (dx || 0.01) / d, nz = (dz || (i % 2 ? 0.01 : -0.01)) / d, wa = b.kind === 'hero' && a.kind === 'minion' ? 0.9 : a.kind === 'hero' && b.kind === 'minion' ? 0.1 : 0.5;
        a.x -= nx * push * wa * 2; a.z -= nz * push * wa * 2; b.x += nx * push * (1 - wa) * 2; b.z += nz * push * (1 - wa) * 2;
      }
      for (const o of solid) {
        const dx = a.x - o.x, dz = a.z - o.z, d = Math.hypot(dx, dz) || 0.01, gap = o.r + a.r;
        if (d < gap) { a.x = o.x + dx / d * gap; a.z = o.z + (dz || 0.01) / d * gap; }
      }
      if (!a.dashing) this.map.settle(a); this.bound(a);
    }
  }

  fly(dt) {
    const walls = this.zones.filter(z => z.wall && z.on);
    for (const s of this.shots) {
      if (walls.length && s.look !== 'tower' && !s.done) { const w = walls.find(z => z.team !== s.team && dist(z, s) < z.r); if (w) { s.done = true; this.fx('impact', { x: s.x, z: s.z, look: s.look, team: s.team, src: s.src, unit: null }); continue; } }
      if (s.back) { const d = dist(s, s.src); if (d < 0.9 || !s.src.alive) { s.done = true; continue; } s.dx = (s.src.x - s.x) / d; s.dz = (s.src.z - s.z) / d; s.left = 9; }
      if (s.homing) {
        const t = s.homing, d = dist(s, t), n = s.speed * dt;
        if (!t.alive) { s.done = true; continue; }
        if (d <= n + t.r * 0.5) { s.hit(t); s.done = true; this.fx('impact', { x: t.x, z: t.z, look: s.look, team: s.team, src: s.src, unit: t }); }
        else { s.dx = (t.x - s.x) / d; s.dz = (t.z - s.z) / d; s.x += s.dx * n; s.z += s.dz * n; s.far = d; }
        continue;
      }
      const n = Math.min(s.left, s.speed * dt), x0 = s.x, z0 = s.z; s.x += s.dx * n; s.z += s.dz * n; s.left -= n;
      let hit = null, first = 1e9;
      for (const t of this.units) {
        if (!t.alive || t.team === s.team || t.solid || t.out > this.time) continue;
        const along = clamp((t.x - x0) * s.dx + (t.z - z0) * s.dz, 0, n), d = Math.hypot(t.x - x0 - s.dx * along, t.z - z0 - s.dz * along);
        if (d < s.r + t.r) { if (s.pierce) { if (!(s.met ||= new Set()).has(t)) { s.met.add(t); s.hit(t); } } else if (along < first) { first = along; hit = t; } }
      }
      if (hit) { s.hit(hit); s.done = true; this.fx('impact', { x: hit.x, z: hit.z, look: s.look, team: s.team, src: s.src, unit: hit }); }
      else if (s.returns && !s.back && s.left <= 0.01) { s.back = true; s.met = new Set(); }
      else if (s.left <= 0.01 || Math.abs(s.x) > this.map.W + 2 || Math.abs(s.z) > this.map.D + 6) s.done = true;
    }
    this.shots = this.shots.filter(s => !s.done);
  }

  burst() {
    for (const z of this.zones) {
      if (z.follow && z.src.alive) { z.x = z.src.x; z.z = z.src.z; }
      if (this.time < z.at) continue;
      if (z.every) { z.end ??= this.time + z.lasts; z.at += z.every; z.on = true; if (this.time > z.end || (z.follow && !z.src.alive)) { z.done = true; this.fx('fade', { zone: z }); continue; } }
      else { z.done = true; this.fx('burst', { zone: z }); }
      if (z.beam && !z.src.alive) continue;
      if (z.help) for (const h of this.heroes) if (h.alive && h.team === z.team && dist(z, h) < z.r + h.r) z.help(h);
      for (const t of this.units) {
        if (!t.alive || t.team === z.team || t.solid || t.out > this.time) continue;
        if (z.beam) {
          const dx = Math.cos(z.a), dz = Math.sin(z.a), along = (t.x - z.x) * dx + (t.z - z.z) * dz;
          if (along > 0 && along < z.range && Math.abs((t.x - z.x) * dz - (t.z - z.z) * dx) < z.r + t.r) z.fire(t);
        } else if (dist(z, t) < z.r + t.r * 0.6) z.fire(t);
      }
    }
    this.zones = this.zones.filter(z => !z.done);
  }
}
teach(Game, { CHAMPIONS, ITEMS, LEVELS }); watch(Game, { CHAMPIONS });
equip(Game, { CHAMPIONS });   // kits3.js: marks, untargetable states, cheating death, raised walls and the like hook in here
keep(Game);
