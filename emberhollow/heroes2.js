// Five more champions, and what every champion can do without pressing a key.
// Written by hand; where a block of kits.js, kits2.js or kits3.js does the job, it is used inside.
import { strike, bless } from './kits.js';
import { combo, P } from './kits2.js';
import { counter, charge, clone, launch, vanish, reveal, mark, marks, P3 } from './kits3.js';
import { ink } from './heroes.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), at = (list, rank) => list[Math.min(rank, list.length) - 1], angle = (a, b) => Math.atan2(b.z - a.z, b.x - a.x);
const lead = (u, t, speed) => { const d = dist(u, t) / speed; return { x: t.x + (t.moving ? t.vx * d : 0) * .8, z: t.z + (t.moving ? t.vz * d : 0) * .8 }; }, flat = n => [n, n, n, n, n];
const weakest = (g, u, r) => g.friends(u, r).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
const dmg = (list, by = {}) => ['damage', list, by], heal = (list, by = {}) => ['healing', list, by];   // the numbers under an ability: [kind, per rank, { ad, ap, maxHp }]
// A stack that every use renews and that falls away after `time` seconds; give(n) is the buff it carries
const stack = (g, u, key, max, time, give) => { const s = u[key] && u[key].until > g.time ? u[key] : (u[key] = { n: 0 }); s.n = Math.min(max, s.n + 1); s.until = g.time + time; u.buffs = u.buffs.filter(b => b.of !== key); if (give) { u.buffs.push({ of: key, until: s.until, ...give(s.n) }); g.stats(u); } return s.n; };
const stacks = (g, u, key) => (u[key] && u[key].until > g.time ? u[key].n : 0);
// Ysolde: a thrust after a short step. An opening is a mark on a champion (attacks, the riposte and the needles make them; the second thrust uses them)
const OPEN = { max: 4, s: 5 }, thrust = (hop, e) => function (g, u, p, k) { const a = angle(u, p); g.dash(u, p, { range: hop, speed: 22, stop: true }); g.shoot(u, { x: u.x + Math.cos(a) * 5, z: u.z + Math.sin(a) * 5 }, { speed: 30, range: 5, r: .7, look: 'lunge', pierce: true, hit: t => strike(g, u, t, k, e) }); };
// Bruno: every attack and every ability hit warms him up
const warm = (g, u) => { const base = u.ad / (1 + .03 * stacks(g, u, 'boost')); return stack(g, u, 'boost', 8, 5, n => ({ ad: base * .03 * n })); };
// Mira: power from every ability that hits a champion, and from every blow that lands on her double
const reflect = (g, u) => stack(g, u, 'noise', 6, 8, n => ({ ap: n * 5 }));
// Vix: a ring that comes back to her hand counts like half an attack (Quick Hands)
const caught = (g, u, s) => { if (u.alive && s.back && dist(s, u) < 1.6) u.cds = u.cds.map(c => c - .2); };
// Luma: the tide rises with every ability and makes all her healing stronger; an ability is healed with the tide as it was before it
const tide = (g, u) => 1 + .1 * stacks(g, u, 'tide');

export const LATEST = {
  lemma: {
    role: 'Fighter', spot: 'top', color: 0x9cc4ff, ranged: false, difficulty: 3,
    base: { hp: 660, mana: 320, ad: 66, armor: 33, mr: 31, as: .72, range: 2, ms: 5.35, ap: 0 }, grow: { hp: 104, mana: 28, ad: 4.2, armor: 4.4, mr: 1.5, as: .03 },
    skills: [
      // Two thrusts on one key. The second one, within three seconds, takes the openings: 15% more damage for each
      { key: 'Q', icon: 72, ...combo([
        { aim: 'line', range: 5, width: .7, cd: [7, 6.5, 6, 5.5, 5], cost: flat(30), nums: [dmg([45, 72, 99, 126, 153], { ad: .55 })], cast: thrust(2.4, { dmg: [45, 72, 99, 126, 153], ad: .55 }), ai: (g, u, t) => dist(u, t) < 4.8 ? lead(u, t, 26) : null },
        { aim: 'line', range: 5, width: .7, nums: [dmg([25, 43, 61, 79, 97], { ad: .35 })], cast: thrust(1.6, { dmg: [25, 43, 61, 79, 97], ad: .35, per: { tag: 'opening', dmg: .15, use: true } }), ai: (g, u, t) => dist(u, t) < 4.8 && (marks(g, t, 'opening') >= 2 || t.hp < t.maxHp * .2) ? lead(u, t, 26) : null }], 3) },
      // A true counter: every attack for one second and the first ability are turned aside; the attacker is struck, stunned and left open, and half of the cooldown comes back
      { key: 'W', icon: 73, ...counter({ cd: [17, 15.5, 14, 12.5, 11], cost: 40, s: 1, basic: 'all', spell: 'first', reach: 6, refund: .5, color: 0xdcebff, e: { dmg: [70, 110, 150, 190, 230], ad: .5, stun: .75, tag: { name: 'opening', n: 2, ...OPEN } } }),
        ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 5 && g.time - (u.hitAt || -9) < .6 ? u : null },
      { key: 'E', icon: 74, aim: 'point', range: 4.5, cd: [12, 11, 10, 9, 8], cost: flat(35),
        cast(g, u, p) { g.dash(u, p, { range: 4.5, speed: 20 }); if ((u.again || 0) < g.time) { u.again = g.time + 3; u.cds[2] = g.time + .5; } else u.again = 0; }, ai: (g, u, t) => { const d = dist(u, t); return d > 2.8 && d < 8 ? lead(u, t, 20) : null; } },
      { key: 'R', icon: 75, aim: 'point', range: 8, radius: 2, cd: [85, 72, 60], cost: flat(100),
        cast(g, u, p, k) { for (let i = 0; i < 4; i++) { const a = u.face + .39 + i * .785, q = { x: p.x - Math.cos(a) * 6, z: p.z - Math.sin(a) * 6 }; g.beam({ ...u, x: q.x, z: q.z, real: u }, p, { src: u, range: 12, r: .8, delay: .55 + i * .14, fire: t => { g.damage(u, t, at([75, 120, 165], k) + u.ad * .35, 'physical'); g.slow(t, .35, .8); if (t.kind === 'hero') mark(g, u, t, 'opening', OPEN); } }); } },   // every needle leaves an opening
        nums: [dmg([75, 120, 165], { ad: .35 })], ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 7.5 && t.hp < t.maxHp * .65 ? lead(u, t, 11) : null }
    ]
  },
  bruno: {
    role: 'Jungler', spot: 'jungle', color: 0xff9440, ranged: false, difficulty: 2,
    base: { hp: 680, mana: 320, ad: 65, armor: 34, mr: 31, as: .7, range: 1.9, ms: 5.3, ap: 0 }, beastBonus: .4, grow: { hp: 108, mana: 28, ad: 4, armor: 4.6, mr: 1.6, as: .028 },
    skills: [
      { key: 'Q', icon: 76, aim: 'line', range: 3.4, cone: 1.1, cd: [5, 4.7, 4.4, 4.1, 3.8], cost: flat(25),
        cast(g, u, p, k) { u.rounds = (u.rounds || 0) % 3 + 1; const a = angle(u, p), big = u.rounds === 3; g.fx('cone', { x: u.x, z: u.z, a, r: big ? 4.4 : 3.4, color: big ? 0xff5a2a : 0xffb070 }); for (const t of g.enemies(u, big ? 4.2 : 3.4)) { const d = angle(u, t) - a; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 1.1 || dist(u, t) < 1.4) g.damage(u, t, (at([45, 70, 95, 120, 145], k) + u.ad * .5) * (big ? 2 : 1), 'physical'); } }, ai: (g, u, t) => dist(u, t) < 3.3 ? t : null },
      { key: 'W', icon: 77, aim: 'self', range: 0, radius: 4, cd: [14, 13, 12, 11, 10], cost: flat(40),
        cast(g, u, p, k) { g.shield(u, at([60, 95, 130, 165, 200], k) + u.maxHp * .05, 3); g.fx('slam', { x: u.x, z: u.z, r: 4, color: 0xffd08a }); for (const t of g.enemies(u, 4)) { g.damage(u, t, at([50, 80, 110, 140, 170], k) + u.ad * .3, 'magic'); g.slow(t, .4, 1.6); g.push(t, u, 2.2); } }, ai: (g, u, t) => dist(u, t) < 3.4 && (u.hp < u.maxHp * .7 || t.kind === 'hero') ? u : null },
      // The first champion in the way rides along on the nose of the rocket. Into rock: a crash. In the open: set down, dazed
      { key: 'E', icon: 78, ...charge({ cd: [15, 14, 13, 12, 11], cost: 45, range: 8, speed: 21, width: 1.1, champions: true, color: 0xff9440, e: { dmg: [60, 95, 130, 165, 200], ad: .45 }, pin: { dmg: [30, 45, 60, 75, 90], stun: 1.2 }, end: { stun: .5 } }) },
      { key: 'R', icon: 79, aim: 'point', range: 11, radius: 4, cd: [95, 82, 69], cost: flat(100),
        cast(g, u, p, k) { g.zone(u, p, { r: 4, delay: .95, look: 'ridge', fire: t => { g.damage(u, t, at([170, 270, 370], k) + u.ad * .8, 'physical'); g.stun(t, 1.1); g.toss(t); } }); u.tossed = g.time + .1; vanish(g, u, .9); g.root(u, .8); g.later(.85, () => { if (u.alive) { g.place(u, p); g.fx('slam', { x: p.x, z: p.z, r: 4, color: 0xff7a2a }); } }); },   // up there nothing reaches him
        nums: [dmg([170, 270, 370], { ad: .8 })], ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 10.5 && (t.hp < t.maxHp * .55 || g.enemies({ ...u, x: t.x, z: t.z }, 4).filter(h => h.kind === 'hero').length > 1) ? lead(u, t, 10) : null }
    ]
  },
  gan: {
    role: 'Mage', spot: 'mid', color: 0x54e6d8, ranged: true, difficulty: 3,
    base: { hp: 575, mana: 410, ad: 50, armor: 24, mr: 30, as: .66, range: 6, ms: 5.1, ap: 0 }, grow: { hp: 88, mana: 34, ad: 3, armor: 4, mr: 1.2, as: .02 },
    skills: [
      { key: 'Q', icon: 80, aim: 'line', range: 10, width: .6, cd: [6.5, 6, 5.5, 5, 4.5], cost: flat(50),
        cast(g, u, p, k) { g.shoot(u, p, { speed: 20, range: 10, r: .6, look: 'shard', hit: t => { g.damage(u, t, at([75, 115, 155, 195, 235], k) + u.ap * .7, 'magic'); const a = angle(u, t); for (const s of [-.45, 0, .45]) g.shoot({ ...u, x: t.x + Math.cos(a) * .9, z: t.z + Math.sin(a) * .9 }, { x: t.x + Math.cos(a + s) * 5, z: t.z + Math.sin(a + s) * 5 }, { src: u, speed: 20, range: 4.5, r: .45, look: 'shard', hit: e => { if (e !== t) g.damage(u, e, at([75, 115, 155, 195, 235], k) * .5 + u.ap * .35, 'magic'); } }); } }); }, ai: (g, u, t) => dist(u, t) < 9.4 && !g.blocked(u, t, .8) ? lead(u, t, 20) : null },
      // A double that can be struck, and that she can change places with while it stands. After three seconds, or when it is destroyed, it shatters
      { key: 'W', icon: 81, ...combo([
        { aim: 'self', range: 0, radius: 2.6, cd: [18, 17, 16, 15, 14], cost: flat(60), stealth: true, nums: [dmg([60, 95, 130, 165, 200], { ap: .5 })],
          cast(g, u, p, k) { const c = u.double = clone(g, u, { x: u.x, z: u.z }, { lasts: 3.3, deal: .25, take: 1.5, still: true, fool: .7 }); let seen = c.hitAt || 0;
            const z = c.glass = g.zone(u, c, { r: 2.6, delay: 3, look: 'copy', fire: t => { g.damage(u, t, at([60, 95, 130, 165, 200], k) + u.ap * .5, 'magic'); g.stun(t, .9); } });
            u.hidden = g.time + 1.2; u.buffs.push({ until: g.time + 1.6, ms: .25 }); g.stats(u);
            const watch = () => { if (z.done) { if (c.alive) g.kill(c, u); return; } if (!c.alive) { z.at = g.time; return; } if ((c.hitAt || 0) > seen) { seen = c.hitAt; reflect(g, u); } g.later(.1, watch); }; g.later(.1, watch); }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 4.5 ? u : null },
        { aim: 'self', range: 0, nums: [], cast(g, u) { const c = u.double; if (!c || !c.alive) return false; const q = { x: u.x, z: u.z }; g.fx('blink', { x: u.x, z: u.z, color: 0x54e6d8 }); g.place(u, c); g.place(c, q); if (c.glass) { c.glass.x = c.x; c.glass.z = c.z; } g.fx('blink', { x: u.x, z: u.z, color: 0x54e6d8 }); },
          ai: (g, u, t) => { const c = u.double; return c && c.alive && dist(c, t) > dist(u, t) + 2 && (u.hp < u.maxHp * .6 || dist(u, t) < 3) ? u : null; } }], 3) },
      { key: 'E', icon: 82, aim: 'point', range: 6, radius: 1.8, cd: [17, 15.5, 14, 12.5, 11], cost: flat(55), escape: true,
        cast(g, u, p, k) { g.fx('blink', { x: u.x, z: u.z, color: 0xff7ad8 }); g.zone(u, { x: u.x, z: u.z }, { r: 1.9, delay: .45, look: 'attention', fire: t => { g.damage(u, t, at([50, 80, 110, 140, 170], k) + u.ap * .4, 'magic'); g.slow(t, .4, 1.5); } }); g.place(u, p); g.fx('blink', { x: u.x, z: u.z, color: 0x54e6d8 }); } },
      { key: 'R', icon: 83, aim: 'point', range: 9, radius: 4, cd: [95, 80, 65], cost: flat(100),
        cast(g, u, p, k) { g.zone(u, p, { r: 4, delay: .5, every: .5, lasts: 3, look: 'mirrors', wall: true, lobs: true, fire: t => { g.damage(u, t, at([50, 78, 106], k) + u.ap * .2, 'magic'); g.slow(t, .45, .7); } }); },   // wall: enemy shots and thrown things break on the mirrors
        nums: [dmg([50, 78, 106], { ap: .2 })], ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 8.6 && (t.hp < t.maxHp * .6 || t.stunned > g.time) ? lead(u, t, 13) : null }
    ]
  },
  loop: {
    role: 'Marksman', spot: 'carry', color: 0xffb52e, ranged: true, difficulty: 3,
    base: { hp: 575, mana: 330, ad: 59, armor: 26, mr: 30, as: .72, range: 6.3, ms: 5.15, ap: 0 }, grow: { hp: 91, mana: 30, ad: 3.7, armor: 4, mr: 1.2, as: .034 },
    skills: [
      // The hoop hangs spinning at the end of its way for up to 1.2 seconds. A second press calls it back at once, from wherever it is. Coming back it slows
      { key: 'Q', icon: 84, ...combo([
        { aim: 'line', range: 9.5, width: .8, cd: [8, 7.5, 7, 6.5, 6], cost: flat(45), nums: [dmg([42, 66, 90, 114, 138], { ad: .45 })],
          cast(g, u, p, k) { const s = u.hoop = launch(g, u, u, angle(u, p), { speed: 19, range: 9.5, r: .8, look: 'loop', pierce: true, returns: true, hit: t => { g.damage(u, t, at([42, 66, 90, 114, 138], k) + u.ad * .45, 'physical'); if (s.back) g.slow(t, .35, 1.2); } });
            s.steer = (q, dt) => { if (s.back) return; if (!s.hang && s.left <= s.speed * dt + .02) { s.hang = g.time + 1.2; s.speed = 0; } if (s.call || (s.hang && g.time >= s.hang)) { s.speed = 22; s.left = 0; } }; s.end = () => caught(g, u, s); }, ai: (g, u, t) => dist(u, t) < 9 ? lead(u, t, 19) : null },
        { aim: 'self', range: 0, nums: [], cast(g, u) { const s = u.hoop; if (!s || s.done || s.back) return false; s.call = true; },   // the computer calls it when its prey stands between the hoop and the hand
          ai: (g, u, t) => { const s = u.hoop; if (!s || s.done || s.back) return null; const L = dist(u, s) || 1, k = ((t.x - u.x) * (s.x - u.x) + (t.z - u.z) * (s.z - u.z)) / (L * L); return k > 0 && k * L < L - 1 && Math.hypot(t.x - u.x - (s.x - u.x) * k, t.z - u.z - (s.z - u.z) * k) < 1.1 ? u : null; } }], 1.8, { gap: .15 }) },
      { key: 'W', icon: 85, aim: 'point', range: 8, needs: 'any', cd: [11, 10, 9, 8, 7], cost: flat(50),
        cast(g, u, p, k) { const t = g.enemies(u, 9).filter(e => g.visible(e)).sort((a, b) => dist(p, a) - dist(p, b))[0]; if (!t) return false; const met = new Set(); const hop = (from, e, n) => g.seek(u, from, e, { speed: 24, look: 'loop', hit: () => { met.add(e); g.damage(u, e, (at([38, 58, 78, 98, 118], k) + u.ad * .4) * (1 + n * .15), 'physical'); const next = n < 4 && g.enemies({ ...u, x: e.x, z: e.z }, 5.5).filter(x => x !== e && g.visible(x)).sort((a, b) => met.has(a) - met.has(b) || dist(e, a) - dist(e, b))[0]; if (next) hop({ x: e.x, z: e.z }, next, n + 1); } }); hop(u, t, 0); }, ai: (g, u, t) => dist(u, t) < 7.8 ? t : null },
      { key: 'E', icon: 86, aim: 'point', range: 4.5, cd: [13, 12, 11, 10, 9], cost: flat(35), escape: true,
        cast(g, u, p, k) { g.dash(u, p, { range: 4.5, speed: 19 }); u.empower = at([25, 45, 65, 85, 105], k) + u.ad * .4; u.cool = g.time; } },
      { key: 'R', icon: 87, aim: 'self', range: 0, radius: 8, cd: [90, 76, 62], cost: flat(100),
        cast(g, u, p, k) { const met = new Map(); for (let i = 0; i < 10; i++) { const s = launch(g, u, u, u.face + i * .628, { speed: 16, range: 8, r: .9, look: 'loop', pierce: true, returns: true, hit: t => { const n = met.get(t) || 0; met.set(t, n + 1); if (n < 4) g.damage(u, t, (at([110, 170, 230], k) + u.ad * .55) * [1, .6, .5, .4][n], 'physical'); } }); s.end = () => caught(g, u, s); } },   // ten rings to catch
        nums: [dmg([110, 170, 230], { ad: .55 })], ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 6 && t.hp < t.maxHp * .6 ? u : null }
    ]
  },
  luma: {
    role: 'Support', spot: 'support', color: 0xff9ae0, ranged: true, difficulty: 2,
    base: { hp: 585, mana: 460, ad: 46, armor: 27, mr: 33, as: .64, range: 5.8, ms: 5.05, ap: 0 }, grow: { hp: 89, mana: 38, ad: 2.7, armor: 4, mr: 1.4, as: .02 },
    skills: [
      { key: 'Q', icon: 88, aim: 'line', range: 9, width: .9, cd: [12, 11.3, 10.6, 9.9, 9.2], cost: flat(55),
        cast(g, u, p, k) { g.shoot(u, p, { speed: 13, range: 9, r: .9, look: 'bubble', hit: t => { g.damage(u, t, at([60, 100, 140, 180, 220], k) + u.ap * .5, 'magic'); g.stun(t, 1.2); g.toss(t); g.later(1.2, () => { if (t.alive) g.sleep(t, 1); }); } }); },   // helpless for 1.2 seconds, then asleep until something hurts
        ai: (g, u, t) => dist(u, t) < 8.4 && !g.blocked(u, t, 1) ? lead(u, t, 13) : null },
      // For the teammate under the pointer (aimed at herself: for her alone), and stronger with the tide
      { key: 'W', icon: 89, aim: 'point', range: 8, cd: [10, 9.5, 9, 8.5, 8], cost: flat(65), nums: [heal([62, 91, 120, 149, 178], { ap: .38 })],
        cast(g, u, p, k) { const f = dist(u, p) < 1.5 ? u : g.friends(u, 9).filter(h => h !== u).sort((a, b) => dist(a, p) - dist(b, p))[0] || u, n = (at([62, 91, 120, 149, 178], k) + u.ap * .38) * tide(g, u); g.mend(u, f, n); g.fx('tether', { from: u, to: f, color: 0xff9ae0 }); if (f !== u) g.mend(u, u, n * .5); }, ai: (g, u, t) => u.hp < u.maxHp * .65 ? u : null, aid: (g, u, f) => f.hp < f.maxHp * .72 && dist(u, f) < 8 ? f : null },
      { key: 'E', icon: 90, aim: 'point', range: 6, radius: 1.9, cd: [18, 17, 16, 15, 14], cost: flat(60),
        cast(g, u, p, k) { g.zone(u, p, { r: 1.9, delay: .1, every: .3, lasts: 3, look: 'barrier', wall: true, fire: t => { g.damage(u, t, at([10, 16, 22, 28, 34], k) + u.ap * .05, 'magic'); g.slow(t, .45, .5); } }); }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 9 && dist(u, t) > 3 ? { x: u.x + (t.x - u.x) * .4, z: u.z + (t.z - u.z) * .4 } : null },
      { key: 'R', icon: 91, aim: 'self', range: 0, radius: 5, cd: [115, 100, 85], cost: flat(100),
        cast(g, u, p, k) { const n = (at([14, 21, 28], k) + u.ap * .038) * tide(g, u); g.zone(u, u, { r: 5, delay: .05, every: .25, lasts: 2.5, follow: true, look: 'dome', fire: t => g.slow(t, .3, .5), help: t => { t.veiled = Math.max(t.veiled || 0, g.time + .4); g.mend(u, t, n); } });
          g.later(2.6, () => { if (!u.alive) return; g.fx('ring', { x: u.x, z: u.z, r: 5, color: 0xff9ae0 }); for (const t of g.enemies(u, 5)) if (t.kind === 'hero') g.sleep(t, at([1.25, 1.5, 1.75], k)); }); },   // the bell closes: champions still under it fall asleep
        nums: [heal([14, 21, 28], { ap: .038 })], ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 9 && g.friends(u, 5.5).some(h => h.hp < h.maxHp * .45) ? u : null }
    ]
  }
};

// Hooks: cast(g, u) after an ability; hit(g, u, t) after a basic attack; spell(g, u, t) after ability damage; more(g, u, t, basic) and less(g, u, src) scale damage; hurt(g, u, src) after being hit; tick(g, u) twice a second; takedown(g, u); count(g, u) for the number on the icon
const calm = (g, u, s) => g.time - u.lastFight > s && g.time - (u.hitAt || -99) > s;
export const PASSIVES = {
  rocky: { icon: 100, less: (g, u) => u.hp < u.maxHp * .35 ? .75 : 1 },
  forest: { icon: 101, ...P3.cheat({ cd: 240, egg: { s: 4, hp: .25, back: .3 } }), tick(g, u) { if (!u.egg && (calm(g, u, 4) || (u.bark && u.bark.until > g.time && u.bark.amount > 0))) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * .01); }, count: (g, u) => (u.cheatAt > g.time ? Math.ceil(u.cheatAt - g.time) : null) },
  hopper: { icon: 102, tick(g, u) { if (calm(g, u, 3)) { u.buffs = u.buffs.filter(b => b.of !== 'foot'); u.buffs.push({ of: 'foot', until: g.time + .7, ms: .12 }); g.stats(u); } }, cast(g, u) { bless(g, u, u, 1, { next: { n: 1, s: 4, dmg: { n: [2 + u.level * 1.5], ad: .08 }, dash: 2.5, reset: true } }); } },
  penny: { icon: 103, ...P.reload({ shots: 5, s: 1.5, last: { ad: 1 } }), more: (g, u, t, basic) => basic && dist(u, t) > 6 ? 1.15 : 1 },
  dot: { icon: 104, hit(g, u, t) { ink(g, u, t); } },
  prior: { icon: 105, spell(g, u, t) { t.evident = { team: u.team, until: g.time + 3 }; reveal(g, u.team, t, 3); } },
  cache: { icon: 106, tick(g, u) { if (g.time > 5) u.gold += .5; } },
  lemma: { icon: 107, cast(g, u) { u.buffs = u.buffs.filter(b => b.of !== 'grace'); u.buffs.push({ of: 'grace', until: g.time + 3, as: .25 }); g.stats(u); }, hit(g, u, t) { if (t.kind === 'hero') mark(g, u, t, 'opening', OPEN); } },
  bruno: { icon: 64, hit(g, u, t) { if (warm(g, u) >= 8 && t.alive) g.extra(u, t, 4 + u.level * 2, 'magic'); }, spell(g, u) { warm(g, u); }, count: (g, u) => stacks(g, u, 'boost') },
  gan: { icon: 65, spell(g, u, t) { if (t.kind === 'hero') reflect(g, u); }, count: (g, u) => stacks(g, u, 'noise') },
  loop: { icon: 66, hit(g, u) { u.cds = u.cds.map(c => c - .4); } },
  luma: { icon: 67, cast(g, u) { const k = tide(g, u), f = weakest(g, u, 7); stack(g, u, 'tide', 4, 6); if (f) g.mend(u, f, (10 + u.level * 3 + u.ap * .08) * k); }, count: (g, u) => stacks(g, u, 'tide') }
};
