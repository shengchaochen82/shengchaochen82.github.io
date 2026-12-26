// Seven more champions, so that every position on the big map has three to choose from.
// Written by hand; where a block of kits.js (what a hit does), kits2.js (how a cast flows) or kits3.js (what a champion is for a while) does the job, it is used inside.
import { cone, bolt } from './kits.js';
import { hold, charges, toggle, snipe, refill, scaled } from './kits2.js';
import { raise, swell, guard, link, light, stasis } from './kits3.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), at = (list, rank) => list[Math.min(rank, list.length) - 1], angle = (a, b) => Math.atan2(b.z - a.z, b.x - a.x);
const lead = (u, t, speed) => { const d = dist(u, t) / speed; return { x: t.x + (t.moving ? t.vx * d : 0) * .8, z: t.z + (t.moving ? t.vz * d : 0) * .8 }; };
const sweep = (g, u, p, r, wide, color, hit) => { const a = angle(u, p); let n = 0; g.fx('cone', { x: u.x, z: u.z, a, r, color }); for (const t of g.enemies(u, r)) { const d = angle(u, t) - a; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < wide || dist(u, t) < 1.4) n += hit(t) || 0; } return n; };
const flat = n => [n, n, n, n, n], ahead = (p, a, d) => ({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d }), hurt = (g, u, s = 1.5) => g.time - (u.hitAt || -9) < s;
// The numbers under an ability: [kind, per rank, { ad, ap, maxHp }]. A held ability (hold of kits2.js) shows the same lines while it is charged
const dmg = (list, by = {}) => ['damage', list, by], shield = (list, by = {}) => ['shield', list, by];
const held = (o, nums) => { const s = hold(o), ai = s.ai; s.nums = s.parts[0].nums = nums; s.ai = function (g, u, t) { return u.flee > g.time ? null : ai.call(this, g, u, t); }; return s; };   // a computer player on the run does not start to wind up
// Brock: every champion he slams into rock or throws with the ridge hardens him for a moment (Bedrock)
const bedrock = (g, u, t) => { if (t.kind !== 'hero') return; g.shield(u, 30 + u.maxHp * .05, 3); g.fx('passive', { unit: u, color: 0xffc07a }); };
// Octavia: ink from attacks and from ink abilities; the third layer bursts (Ink Mark)
export const ink = (g, u, t) => { if (!t.alive || t.solid) return; const l = t.layers && t.layers.until > g.time ? t.layers : (t.layers = { n: 0 }); l.until = g.time + 4; if (++l.n >= 3) { l.n = 0; g.extra(u, t, 18 + u.level * 6 + u.ad * .3, 'physical'); g.fx('splat', { x: t.x, z: t.z, r: 1, color: 0x5a56e8 }); } else if (t.kind === 'hero') g.fx('mark', { unit: t, n: l.n }); };
// Shelly: a teammate she takes into her shell (Safe House, Great Shell) pays for the room (Inn Money)
const tip = (g, u, f) => { u.gold += 10; g.fx('gold', { unit: u, x: f.x, z: f.z, amount: 10 }); };

const feather = link({ cd: [11, 10.5, 10, 9.5, 9], cost: 55, to: 'ally', range: 9, reach: 11, s: 4, color: 0xffdf9a, give: { shield: { n: [18, 26, 34, 42, 50], ap: .09, s: 1.6 } }, both: { ms: .15 } });   // Archon Strix, W
const room = guard({ cd: [14, 13, 12, 11, 10], cost: 55, range: 7, reach: 9, s: 2, when: .6, color: 0xe0b070 });   // Auntie Shelly, W

export const MORE = {
  rocky: {
    role: 'Fighter', spot: 'top', color: 0xff8a3c, ranged: false, difficulty: 2,
    base: { hp: 680, mana: 310, ad: 67, armor: 35, mr: 31, as: .66, range: 1.8, ms: 5.2, ap: 0 }, grow: { hp: 110, mana: 28, ad: 4.3, armor: 4.6, mr: 1.6, as: .024 },
    skills: [
      // Held for up to a second: farther and harder. A full swing knocks back, and whoever lands against rock is stunned
      { key: 'Q', icon: 36, ...held({ cd: [6.5, 6, 5.5, 5, 4.5], cost: 30, max: 1, range: [3.2, 4.4], power: [.7, 1.35], slow: .2, wait: .75,
        then: (range, x, f) => cone({ range, cone: 1.2, color: 0xffa35c, e: { ...scaled({ dmg: [65, 100, 135, 170, 205], ad: .7 }, x), push: f > .95 ? 2.8 : 0, wall: { dmg: [30, 45, 60, 75, 90], stun: 1, then: bedrock } }, each: { heal: { n: flat(0), lost: .1 } } }) },
        [dmg([65, 100, 135, 170, 205], { ad: .7 }), dmg([30, 45, 60, 75, 90])]) },
      { key: 'W', icon: 37, aim: 'self', range: 0, cd: [16, 15, 14, 13, 12], cost: flat(45),
        cast(g, u, p, k) { g.shield(u, at([70, 105, 140, 175, 210], k) + u.maxHp * .05, 3); u.buffs.push({ until: g.time + 3, armor: 30, mr: 30 }); g.stats(u); g.fx('ring', { x: u.x, z: u.z, r: 2, color: 0xffc07a }); }, ai: (g, u, t) => dist(u, t) < 4.5 ? u : null },
      { key: 'E', icon: 38, aim: 'line', range: 5.5, width: 1, cd: [13, 12, 11, 10, 9], cost: flat(45),
        cast(g, u, p, k) { g.dash(u, p, { range: 5.5, speed: 19, hit: t => { g.damage(u, t, at([55, 90, 125, 160, 195], k) + u.ad * .5, 'physical'); g.stun(t, .8); g.fx('slam', { x: t.x, z: t.z, r: 1.6, color: 0xffa35c }); } }); }, ai: (g, u, t) => { const d = dist(u, t); return d > 2 && d < 5.6 ? lead(u, t, 19) : null; } },
      { key: 'R', icon: 39, aim: 'line', range: 13, width: 2, cd: [85, 72, 60], cost: flat(100),
        cast(g, u, p, k) { const a = angle(u, p), x = u.x, z = u.z; g.fx('slam', { x, z, r: 2.4, color: 0xffa35c }); for (let i = 0; i < 6; i++) g.zone(u, { x: x + Math.cos(a) * (2 + i * 2.1), z: z + Math.sin(a) * (2 + i * 2.1) }, { r: 1.8, delay: .3 + i * .1, look: 'ridge', fire: t => { if ((t.ridge || 0) > g.time) return; t.ridge = g.time + 1; g.damage(u, t, at([170, 280, 390], k) + u.ad * .9, 'physical'); g.stun(t, 1); g.toss(t); bedrock(g, u, t); } });
          g.later(.85, () => raise(g, u, [x + Math.cos(a) * 2, z + Math.sin(a) * 2, x + Math.cos(a) * 12.5, z + Math.sin(a) * 12.5, .7], 3, { look: 'ridge' })); },   // the ridge stays: rock that nobody walks through
        nums: [dmg([170, 280, 390], { ad: .9 })], ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 11 && t.hp < t.maxHp * .6 ? lead(u, t, 20) : null }
    ]
  },
  forest: {
    role: 'Jungler', spot: 'jungle', color: 0x7fb84e, ranged: false, difficulty: 2,
    base: { hp: 690, mana: 350, ad: 60, armor: 35, mr: 32, as: .66, range: 1.8, ms: 5.25, ap: 0 }, beastBonus: .4, grow: { hp: 112, mana: 30, ad: 3.6, armor: 4.7, mr: 1.8, as: .025 },
    skills: [
      // The roots break out where they are aimed, and a hedge of them stays across the way: everybody is caught once
      { key: 'Q', icon: 40, aim: 'point', range: 8, radius: 1.9, cd: [9, 8.5, 8, 7.5, 7], cost: flat(45), nums: [dmg([70, 110, 150, 190, 230], { ad: .5 })],
        cast(g, u, p, k) { const a = angle(u, p) + Math.PI / 2, met = new Set(), grab = t => { if (met.has(t)) return; met.add(t); g.damage(u, t, at([70, 110, 150, 190, 230], k) + u.ad * .5, 'magic'); g.root(t, 1.1); };
          g.zone(u, p, { r: 1.9, delay: .5, look: 'roots', fire: grab }); for (let i = -1; i <= 1; i++) g.zone(u, ahead(p, a, i * 1.8), { r: .9, delay: .55, every: .25, lasts: 2.5, look: 'roots', fire: grab }); }, ai: (g, u, t) => dist(u, t) < 7.6 ? lead(u, t, 15) : null },
      { key: 'W', icon: 41, aim: 'self', range: 0, radius: 2.8, cd: [13, 12, 11, 10, 9], cost: flat(45),
        cast(g, u, p, k) { g.shield(u, at([70, 105, 140, 175, 210], k) + u.maxHp * .05, 4); u.bark = u.shields[u.shields.length - 1]; g.zone(u, u, { r: 2.8, delay: .1, every: .5, lasts: 3, follow: true, look: 'leaves', fire: t => g.damage(u, t, at([14, 22, 30, 38, 46], k) + u.ad * .12, 'magic') }); },   // while the bark holds, Regrowth works in a fight too
        nums: [shield([70, 105, 140, 175, 210], { maxHp: .05 }), dmg([14, 22, 30, 38, 46], { ad: .12 })], ai: (g, u, t) => dist(u, t) < 3.5 ? u : null },
      { key: 'E', icon: 42, aim: 'line', range: 7.5, width: 1.2, cd: [15, 14, 13, 12, 11], cost: flat(50),
        cast(g, u, p, k) { g.dash(u, p, { range: 7.5, speed: 18, hit: t => { g.damage(u, t, at([60, 95, 130, 165, 200], k) + u.ad * .45, 'physical'); g.stun(t, .75); g.fx('slam', { x: t.x, z: t.z, r: 1.8, color: 0xa7d36f }); } }); }, ai: (g, u, t) => { const d = dist(u, t); return d > 2.4 && d < 7.2 ? lead(u, t, 18) : null; } },
      // The grove grows: four rings of trees, each wider than the one before
      { key: 'R', icon: 43, ...swell({ cd: [95, 82, 69], cost: 100, follow: true, from: 3.4, to: 6.4, lasts: 5, stages: 4, every: .5, delay: .2, look: 'trees', e: { dmg: [22, 35, 48], hp: .007, type: 'magic', slow: [.3, .7] }, ally: { heal: { n: [13, 20, 27] } } }),
        ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 4.2 ? u : null }
    ]
  },
  hopper: {
    role: 'Jungler', spot: 'jungle', color: 0xe8e0c8, ranged: false, difficulty: 3, resource: { kind: 'energy' },   // energy, not mana: 200, ten a second
    base: { hp: 620, mana: 320, ad: 66, armor: 31, mr: 31, as: .74, range: 1.7, ms: 5.5, ap: 0 }, beastBonus: .35, grow: { hp: 95, mana: 28, ad: 4.1, armor: 4.2, mr: 1.4, as: .032 },
    skills: [
      { key: 'Q', icon: 44, aim: 'line', range: 3.2, cone: .9, cd: [5.5, 5, 4.5, 4, 3.5], cost: flat(40),
        cast(g, u, p, k) { sweep(g, u, p, 3.2, .9, 0xf4f0dc, t => g.damage(u, t, (at([50, 78, 106, 134, 162], k) + u.ad * .6) * (t.hp < t.maxHp * .35 ? 1.5 : 1), 'physical')); }, ai: (g, u, t) => dist(u, t) < 3.1 ? t : null },
      // Two hops in store
      { key: 'W', icon: 45, ...charges({ aim: 'point', range: 6.5, radius: 1.8, cd: flat(1.2), cost: flat(50), nums: [dmg([40, 62, 84, 106, 128], { ad: .35 })],
        cast(g, u, p, k) { g.dash(u, p, { range: 6.5, speed: 18, leap: true, land: () => { g.fx('slam', { x: u.x, z: u.z, r: 1.9, color: 0xe8dcc0 }); for (const t of g.enemies(u, 1.9)) { g.damage(u, t, at([40, 62, 84, 106, 128], k) + u.ad * .35, 'physical'); g.slow(t, .3, 1.2); } } }); }, ai: (g, u, t) => { const d = dist(u, t); return d > 2.6 && d < 7 ? lead(u, t, 18) : null; } }, { n: 2, every: [14, 13, 12, 11, 10] }) },
      { key: 'E', icon: 46, aim: 'self', range: 0, cd: [15, 14, 13, 12, 11], cost: flat(45),
        cast(g, u, p, k) { u.slowed = []; u.buffs.push({ until: g.time + 4, ms: .22, as: at([.3, .38, .46, .54, .62], k) }); g.stats(u); g.fx('ring', { x: u.x, z: u.z, r: 1.6, color: 0xbfe39a }); }, ai: (g, u, t) => dist(u, t) < 6 ? u : null },
      { key: 'R', icon: 47, aim: 'point', range: 7, radius: 1.5, needs: 'hero', cd: [80, 68, 56], cost: flat(60),
        cast(g, u, p, k) { const t = g.champion(u, p, 8.5); if (!t) return false; const a = angle(u, t); g.fx('blink', { x: u.x, z: u.z, color: 0xf4f0dc }); g.place(u, { x: t.x - Math.cos(a) * 1.3, z: t.z - Math.sin(a) * 1.3 }); u.face = a; g.fx('slash', { x: t.x, z: t.z, r: 2.6, a, color: 0xff7f6e }); g.damage(u, t, at([130, 220, 310], k) + u.ad * .8 + (t.maxHp - t.hp) * .22, 'physical'); if (!t.alive) { u.cds[3] = Math.min(u.cds[3], g.time + 6); g.mend(u, u, u.maxHp * .15); } }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 8 && t.hp < t.maxHp * .45 ? t : null }
    ]
  },
  penny: {
    role: 'Marksman', spot: 'carry', color: 0xf0c050, ranged: true, difficulty: 3,
    base: { hp: 560, mana: 330, ad: 64, armor: 25, mr: 30, as: .62, range: 7.6, ms: 4.95, ap: 0 }, grow: { hp: 88, mana: 30, ad: 4.2, armor: 3.9, mr: 1.2, as: .024 },
    skills: [
      // Held for up to 1.2 seconds: the bolt flies from 9 to 17 meters and hits from 65% to 135% as hard
      { key: 'Q', icon: 48, ...held({ cd: [9, 8.5, 8, 7.5, 7], cost: 50, max: 1.2, range: [9, 17], power: [.65, 1.35], slow: .3, wait: .55,
        then: (range, x) => bolt({ range, width: .7, speed: 34, pierce: true, look: 'staple', e: scaled({ dmg: [70, 115, 160, 205, 250], ad: .85 }, x) }) }, [dmg([70, 115, 160, 205, 250], { ad: .85 })]) },
      { key: 'W', icon: 50, aim: 'point', range: 8.5, radius: 1.7, cd: [15, 14, 13, 12, 11], cost: flat(45),
        cast(g, u, p, k) { g.zone(u, p, { r: 1.7, delay: .6, look: 'clip', from: { x: u.x, z: u.z }, fire: t => { g.damage(u, t, at([50, 80, 110, 140, 170], k) + u.ad * .3, 'physical'); g.root(t, 1.3); } }); }, ai: (g, u, t) => dist(u, t) < 7.8 ? lead(u, t, 13) : null },
      { key: 'E', icon: 49, aim: 'line', range: 6, cone: .7, cd: [16, 14.5, 13, 11.5, 10], cost: flat(50), escape: true,
        cast(g, u, p, k) { const a = angle(u, p); for (const s of [-.28, 0, .28]) g.shoot(u, { x: u.x + Math.cos(a + s) * 5, z: u.z + Math.sin(a + s) * 5 }, { speed: 26, range: 7, r: .55, look: 'staple', hit: t => { g.damage(u, t, at([40, 65, 90, 115, 140], k) + u.ad * .35, 'physical'); g.slow(t, .35, 1.3); } }); g.dash(u, { x: u.x - Math.cos(a) * 5, z: u.z - Math.sin(a) * 5 }, { range: 4.6, speed: 19 }); refill(g, u); }, back: true },   // and the crossbow is loaded again
      // Across the whole map: through troops, into the first champion
      { key: 'R', icon: 51, ...snipe({ cd: [80, 66, 52], cost: 100, width: .9, delay: .85, speed: 42, look: 'staple', far: .3, e: { dmg: [220, 350, 480], ad: 1.1, missing: .6 } }),
        ai: (g, u, t) => t.kind === 'hero' && dist(u, t) > 5 && t.hp < t.maxHp * .42 ? lead(u, t, 42) : null }
    ]
  },
  dot: {
    role: 'Marksman', spot: 'carry', color: 0x6f6cff, ranged: true, difficulty: 3, resource: { kind: 'heat', dmg: 6, per: 3, ap: 0 },   // heat, not mana: at 100 the keys lock for four seconds and the cannons fire faster and burn
    base: { hp: 585, mana: 340, ad: 57, armor: 26, mr: 30, as: .78, range: 6.2, ms: 5.1, ap: 0 }, grow: { hp: 92, mana: 30, ad: 3.4, armor: 4, mr: 1.2, as: .04 },
    skills: [
      { key: 'Q', icon: 52, aim: 'line', range: 9.5, width: .8, cd: [7, 6.5, 6, 5.5, 5], cost: flat(25), nums: [dmg([65, 100, 135, 170, 205], { ad: .65 })],
        cast(g, u, p, k) { g.shoot(u, p, { speed: 21, range: 9.5, r: .8, look: 'ink', hit: t => { for (const e of new Set([t, ...g.enemies({ ...u, x: t.x, z: t.z }, 2)])) { g.damage(u, e, at([65, 100, 135, 170, 205], k) + u.ad * .65, 'physical'); g.slow(e, .25, 1.3); ink(g, u, e); } g.fx('splat', { x: t.x, z: t.z, r: 2, color: 0x5a56e8 }); } }); }, ai: (g, u, t) => dist(u, t) < 9 && !g.blocked(u, t, .9) ? lead(u, t, 21) : null },
      // On and off. While on: faster attacks that hit harder and splash, and every one of them heats the cannons
      { key: 'W', icon: 53, ...toggle({ cd: 1, farm: true, color: 0x6f6cff, buff: { as: [.1, .13, .16, .19, .22] }, attack: { dmg: [8, 13, 18, 23, 28], ad: .15, splash: 2.2, share: .3, cost: 6, then: (g, u, t) => g.fx('drop', { from: u, to: t, color: 0x6f6cff }) } }) },
      { key: 'E', icon: 54, aim: 'point', range: 5, cd: [15, 13.5, 12, 10.5, 9], cost: flat(20), escape: true, nums: [dmg([14, 22, 30, 38, 46])],
        cast(g, u, p, k) { g.zone(u, { x: u.x, z: u.z }, { r: 2.2, delay: .1, every: .5, lasts: 2.5, look: 'puddle', fire: t => { g.damage(u, t, at([14, 22, 30, 38, 46], k), 'magic'); g.slow(t, .45, .7); } }); g.dash(u, p, { range: 5, speed: 20 }); } },
      { key: 'R', icon: 55, aim: 'line', range: 18, width: 2.6, cd: [90, 76, 62], cost: flat(40), nums: [dmg([180, 290, 400], { ad: .9 })],
        cast(g, u, p, k) { g.shoot(u, p, { speed: 14, range: 18, r: 2.4, look: 'tide', pierce: true, hit: t => { g.damage(u, t, at([180, 290, 400], k) + u.ad * .9, 'physical'); g.stun(t, .7); ink(g, u, t); } }); }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 13 && (t.hp < t.maxHp * .5 || g.enemies(u, 12).filter(h => h.kind === 'hero').length > 2) ? lead(u, t, 14) : null }
    ]
  },
  prior: {
    role: 'Support', spot: 'support', color: 0xffc46b, ranged: true, difficulty: 2,
    base: { hp: 580, mana: 450, ad: 47, armor: 26, mr: 33, as: .64, range: 6, ms: 5.05, ap: 0 }, grow: { hp: 88, mana: 38, ad: 2.8, armor: 3.9, mr: 1.4, as: .02 },
    skills: [
      // The ray leaves its light on the ground for a while: whoever stands in it cannot hide and stays Exposed
      { key: 'Q', icon: 56, aim: 'line', range: 9.5, width: .9, cd: [7.5, 7, 6.5, 6, 5.5], cost: flat(50),
        cast(g, u, p, k) { const a = angle(u, p), from = { x: u.x, z: u.z }; g.beam(u, p, { range: 9.5, r: .9, delay: .32, fire: t => { g.damage(u, t, at([65, 105, 145, 185, 225], k) + u.ap * .55, 'magic'); g.slow(t, .3, 1.2); } });
          g.later(.32, () => { if (u.alive) for (const d of [2.3, 5.3, 8.3]) { const c = ahead(from, a, d); light(g, u.team, c, 1.8, 2.5); g.zone(u, c, { r: 1.8, delay: .02, every: .5, lasts: 2.4, look: 'lantern', fire: t => { t.evident = { team: u.team, until: Math.max(g.time + 1, t.evident && t.evident.team === u.team ? t.evident.until : 0) }; } }); } }); }, ai: (g, u, t) => dist(u, t) < 9 ? lead(u, t, 24) : null },
      // A thread to the teammate under the pointer: a new layer of shield every half second and both run faster, for as long as they stay within 11 meters. Aimed at himself: one feather for him alone
      { key: 'W', icon: 57, ...feather, nums: [shield([18, 26, 34, 42, 50], { ap: .09 }), shield([85, 125, 165, 205, 245], { ap: .45 })],
        cast(g, u, p, k) { if (dist(u, p) > 1.5 && feather.cast.call(this, g, u, p, k) !== false) return; g.shield(u, at([85, 125, 165, 205, 245], k) + u.ap * .45, 3); u.buffs.push({ until: g.time + 2.5, ms: .18 }); g.stats(u); g.fx('ring', { x: u.x, z: u.z, r: 1.7, color: 0xffdf9a }); },
        ai: (g, u, t) => dist(u, t) < 8 && hurt(g, u) && !g.friends(u, 9).some(f => f !== u) ? u : null },
      { key: 'E', icon: 58, aim: 'point', range: 6, cd: [17, 15.5, 14, 12.5, 11], cost: flat(50), escape: true, cast(g, u, p) { g.dash(u, p, { range: 6, speed: 17, leap: true }); } },
      // Anywhere on the map: teammates there are shielded at once, the wings close a second later
      { key: 'R', icon: 59, aim: 'map', range: 999, radius: 3.6, global: true, cd: [100, 86, 72], cost: flat(100), nums: [shield([140, 220, 300], { ap: .5 }), dmg([140, 230, 320], { ap: .6 })],
        cast(g, u, p, k) { for (const f of g.friends({ ...u, x: p.x, z: p.z }, 3.6 + .65)) g.shield(f, at([140, 220, 300], k) + u.ap * .5, 4); g.zone(u, p, { r: 3.6, delay: 1, look: 'wings', fire: t => { g.damage(u, t, at([140, 230, 320], k) + u.ap * .6, 'magic'); g.stun(t, 1.4); } }); },
        ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 9.5 && (g.friends(u, 11).length > 1 || t.hp < t.maxHp * .5) ? lead(u, t, 9) : null,
        scout: (g, u) => { const f = g.heroes.filter(h => h.alive && h.team === u.team && h !== u && dist(u, h) > 12 && h.hp < h.maxHp * .45 && hurt(g, h, 2) && g.enemies(h, 5).some(e => e.kind === 'hero')).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; return f ? { x: f.x, z: f.z } : null; } }
    ]
  },
  cache: {
    role: 'Support', spot: 'support', color: 0xff6f6f, ranged: false, difficulty: 2,
    base: { hp: 700, mana: 380, ad: 54, armor: 37, mr: 33, as: .62, range: 1.9, ms: 5.0, ap: 0 }, grow: { hp: 110, mana: 32, ad: 3, armor: 5, mr: 2, as: .02 },
    skills: [
      { key: 'Q', icon: 60, aim: 'line', range: 10, width: .8, cd: [14, 13, 12, 11, 10], cost: flat(55),
        cast(g, u, p, k) { g.shoot(u, p, { speed: 20, range: 10, r: .8, look: 'ribbon', hit: t => { g.damage(u, t, at([60, 95, 130, 165, 200], k) + u.ap * .5, 'magic'); g.stun(t, .9); g.pull(t, u, 1.8); g.fx('tether', { from: u, to: t, color: 0xe0453a }); } }); }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) > 2.5 && dist(u, t) < 9.4 && !g.blocked(u, t, 1) ? lead(u, t, 20) : null },
      // A shield for herself. The teammate under the pointer gets it too and is taken into the shell: out of reach for as long as she stands still beside it
      { key: 'W', icon: 61, ...room, nums: [shield([70, 105, 140, 175, 210], { maxHp: .05 })],
        cast(g, u, p, k) { const n = at([70, 105, 140, 175, 210], k) + u.maxHp * .05, f = dist(u, p) > 1.5 && g.friends(u, 8).filter(h => h !== u).sort((a, b) => dist(a, p) - dist(b, p))[0]; g.shield(u, n, 3.5); g.fx('ring', { x: u.x, z: u.z, r: 1.6, color: 0xe0b070 }); if (f && room.cast.call(this, g, u, f, k) !== false) { g.shield(f, n, 3.5); tip(g, u, f); } },
        ai: (g, u, t) => dist(u, t) < 6 && (hurt(g, u) || u.hp < u.maxHp * .75) ? u : null },
      // For four seconds she leaves slime wherever she goes. Each patch lies for 2.5 seconds; nobody is bitten more than twice a second
      { key: 'E', icon: 62, aim: 'self', range: 0, radius: 2.3, cd: [14, 13, 12, 11, 10], cost: flat(50), nums: [dmg([12, 18, 24, 30, 36], { ap: .06 })],
        cast(g, u, p, k) { const met = new Map(), once = t => { if ((met.get(t) || 0) > g.time) return false; met.set(t, g.time + .45); return true; };
          for (let i = 0; i < 9; i++) g.later(i * .45, () => { if (u.alive) g.zone(u, { x: u.x, z: u.z }, { r: 2.3, delay: .1, every: .25, lasts: 2.5, look: 'slime', fire: t => { g.slow(t, .42, .7); if (once(t)) g.damage(u, t, at([12, 18, 24, 30, 36], k) + u.ap * .06, 'magic'); }, help: t => { t.buffs = t.buffs.filter(b => b.of !== 'slime'); t.buffs.push({ of: 'slime', until: g.time + .7, ms: .2 }); g.stats(t); } }); }); }, ai: (g, u, t) => dist(u, t) < 6 ? u : null },
      { key: 'R', icon: 63, aim: 'self', range: 0, radius: 5.5, cd: [105, 90, 75], cost: flat(100),
        cast(g, u, p, k) { const paid = new Set([u]); stasis(g, u, 1.5);   // she pulls her head in: nothing can hurt her, and she can do nothing
          g.zone(u, u, { r: 5.5, delay: .15, every: .6, lasts: 3, follow: true, look: 'dome', fire: t => { g.damage(u, t, at([24, 38, 52], k) + u.maxHp * .008, 'magic'); g.slow(t, .35, .8); }, help: t => { if (!paid.has(t)) { paid.add(t); tip(g, u, t); } if (t.shields.length < 5) g.shield(t, at([45, 70, 95], k) + u.maxHp * .015, 1.6); } }); },
        nums: [shield([45, 70, 95], { maxHp: .015 }), dmg([24, 38, 52], { maxHp: .008 })], ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 7 && g.friends(u, 6.5).some(h => h.hp < h.maxHp * .55) ? u : null }
    ]
  }
};
