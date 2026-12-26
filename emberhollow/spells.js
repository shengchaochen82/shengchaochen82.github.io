// Emberhollow: the spells a champion brings along, two of them, on D and F. Rules only, like sim.js; g is the game.
// id: { name, text, icon, cd (seconds), aim, cast(g, u, p) }. cast returns false when there is nothing to cast at, and then nothing is spent.
// aim: 'point' (ground), 'line' (direction), 'self', 'tower' (one of your own), 'unit' (an enemy near the pointer: ok(g, u, t) says who qualifies).
// on(map): where the spell is offered. free: works while stunned. channel: the caster stands still for it. again(g, u): a second cast is waiting. also(u): one more line for the tooltip.
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ahead = (u, n) => ({ x: u.x + Math.cos(u.face) * n, z: u.z + Math.sin(u.face) * n });
// The enemy closest to the pointer among those in reach; without a pointer, the one closest to the caster
const pick = (g, u, p, r, ok) => { let best = null, far = 1e9; for (const t of g.units) if (t.alive && t.team !== u.team && !t.solid && ok(t) && g.visible(t) && g.spotted(t, u.team) && dist(u, t) < r + t.r) { const d = dist(p || u, t); if (d < far) { far = d; best = t; } } return best; };

export const SPELLS = {
  skim: { name: 'Blink', icon: 33, cd: 120, aim: 'point', range: 5, text: 'Jump a short distance toward the mouse.',
    cast(g, u, p) {
      p ||= ahead(u, 5); const d = Math.max(.01, dist(u, p)), n = Math.min(5, d);
      g.fx('blink', { x: u.x, z: u.z, color: 0xffe08a }); g.place(u, { x: u.x + (p.x - u.x) / d * n, z: u.z + (p.z - u.z) / d * n }); g.fx('blink', { x: u.x, z: u.z, color: 0xffe08a });
    } },
  heal: { name: 'Rally', icon: 34, cd: 100, aim: 'self', text: 'Heals you and nearby teammates, and speeds you up for a moment.',
    cast(g, u) {
      g.heroes.filter(h => h.team === u.team && h.alive && dist(h, u) < 9).forEach(h => { const n = 90 + u.level * 17; h.hp = Math.min(h.maxHp, h.hp + n); g.fx('healed', { unit: h, amount: n }); });
      u.buffs.push({ until: g.time + 1.5, ms: .25 }); g.stats(u);
    } },
  // Three and a half seconds of standing still, then beside the allied tower closest to the chosen point; without a point, the foremost one
  port: { name: 'Teleport', icon: 186, cd: 240, aim: 'tower', channel: true, on: m => !m.brawl, text: 'After three and a half seconds of standing still you appear beside the allied tower closest to the pointer. Pointing at the little map works too. Any hit breaks it.',
    cast(g, u, p) {
      if (u.recall) return false; const mine = g.solids.filter(o => o.alive && o.team === u.team && (o.kind === 'tower' || o.kind === 'crystal')); if (!mine.length) return false;
      const o = p ? mine.reduce((a, b) => dist(a, p) < dist(b, p) ? a : b) : mine.filter(q => q.kind === 'tower').reduce((a, b) => (b.order > a.order || (b.order === a.order && b.lane === u.lane)) ? b : a, mine[0]), home = g.map.base(u.team), a = Math.atan2(home.z - o.z, home.x - o.x);
      u.order = null; u.recall = g.time + 3.5; u.portTo = { x: o.x + Math.cos(a) * 2.6, z: o.z + Math.sin(a) * 2.6 }; g.fx('port', { unit: u, x: u.portTo.x, z: u.portTo.z });
    } },
  kindle: { name: 'Kindle', icon: 189, cd: 150, aim: 'unit', range: 6, none: 'No champion in range.', text: 'Sets an enemy champion near the pointer on fire: 70 true damage plus 20 per level over five seconds. Healing helps them 40% less meanwhile.',
    ok: (g, u, t) => t.kind === 'hero', n: u => 70 + 20 * u.level,
    cast(g, u, p) {
      const t = pick(g, u, p, this.range, q => q.kind === 'hero'); if (!t) return false;
      u.hidden = 0; t.wound = Math.max(t.wound || 0, g.time + 5); g.sear(u, t, this.n(u), 5, 'kindle'); g.fx('spell', { unit: t, id: 'kindle', from: u });
    } },
  bulwark: { name: 'Bulwark', icon: 109, cd: 150, aim: 'self', text: 'A shield for two and a half seconds that takes 100 damage plus 22 per level.', n: u => 100 + 22 * u.level,
    cast(g, u) { g.shield(u, this.n(u), 2.5); g.fx('spell', { unit: u, id: 'bulwark' }); } },
  // Beasts and troops always. Champions only with one of the jungle blades (items.js): u.fx.smite is 1 for frost, 2 for the brand
  smite: { name: 'Smite the Beast', icon: 132, cd: 40, aim: 'unit', range: 5.5, on: m => !m.brawl, none: 'No beast or troop in range.', text: 'Strikes a beast or a troop near the pointer for 400 true damage plus 40 per level, half as much against the dragon and the wyrm, and heals you by 70 plus 6% of your maximum health.',
    ok: (g, u, t) => t.kind === 'beast' || t.kind === 'minion' || (t.kind === 'hero' && u.fx.smite > 0), n: (u, t) => (400 + 40 * u.level) * (t && t.boss ? .5 : 1),
    also: u => ['Does nothing to champions without a jungle blade.', 'Smite the Beast also strikes enemy champions: 30 true damage plus 10 per level and a 25% slow for two seconds, without healing you.', 'Smite the Beast also marks enemy champions for four seconds: they deal 20% less damage to you, and your attacks burn them for 40 true damage plus 4 per level over two seconds.'][u.fx.smite || 0],
    cast(g, u, p) {
      const t = pick(g, u, p, this.range, q => this.ok(g, u, q)); if (!t) return false; const frost = u.fx.smite === 1; u.hidden = 0;
      if (t.kind !== 'hero') { g.flat(u, t, this.n(u, t)); g.mend(u, u, 70 + u.maxHp * .06); }
      else if (frost) { g.flat(u, t, 30 + 10 * u.level); g.slow(t, .25, 2); }
      else t.brand = { by: u, until: g.time + 4 };
      g.fx('spell', { unit: t, id: t.kind !== 'hero' ? 'smite' : frost ? 'frost' : 'brand', from: u });
    } },
  cleanse: { name: 'Break Free', icon: 182, cd: 180, aim: 'self', free: true, text: 'Ends every stun, root, slow, fear, charm, and silence on you at once, and you run 30% faster for two seconds. Works while you are stunned.',
    cast(g, u) {
      if ((u.ice || 0) > g.time) return false;   // frozen by one's own hourglass: that is no prison
      u.stunned = u.rooted = u.muted = u.frog = u.asleep = u.blinded = 0; u.slowed = []; u.scared = u.lured = u.taunted = null;
      u.buffs.push({ until: g.time + 2, ms: .3 }); g.stats(u); g.fx('spell', { unit: u, id: 'cleanse' });
    } },
  // Only in the Frozen Brawl. The ball flies through troops and stops at the first champion; for three seconds a second cast carries the thrower there
  snowball: { name: 'Snowball', icon: 135, cd: 60, aim: 'line', range: 12, on: m => !!m.brawl, text: 'Throws a snowball along a line. It marks the first enemy champion it hits for three seconds: cast again to dash to them.', n: u => 15 + 5 * u.level,
    again: (g, u) => !!u.snow && u.snow.until > g.time && u.snow.t.alive,
    cast(g, u, p) {
      if (this.again(g, u)) {
        const t = u.snow.t; if (u.rooted > g.time || u.dashing) return false; u.snow = null; u.hidden = 0; g.dash(u, t, { range: 60, speed: 30 });
        const d = u.dashing, until = g.time + 1.5, steer = () => { if (u.dashing !== d || !t.alive || g.time > until) return; const n = dist(u, t) || 1; d.dx = (t.x - u.x) / n; d.dz = (t.z - u.z) / n; d.left = Math.max(0, n - 1.2); u.face = Math.atan2(d.dz, d.dx); g.later(.05, steer); };
        steer(); g.fx('spell', { unit: u, id: 'snow' }); return;
      }
      p ||= ahead(u, 5); if (dist(u, p) < .05) p = ahead(u, 5); u.face = Math.atan2(p.z - u.z, p.x - u.x); u.hidden = 0;
      const hit = t => {
        if (s.done || t.kind !== 'hero') return; s.done = true; u.snow = { t, until: g.time + 3 }; g.flat(u, t, this.n(u));
        g.fx('impact', { x: t.x, z: t.z, look: 'orb', team: u.team, src: u, unit: t }); g.fx('spell', { unit: t, id: 'snow' });
        for (let i = 0; i < 6; i++) g.later(i * .5, () => { if (t.alive && u.snow && u.snow.t === t) g.fx('mark', { unit: t, n: 1 }); });
      };
      g.shoot(u, p, { speed: 14, range: this.range, r: .9, look: 'orb', pierce: true, hit }); const s = g.shots[g.shots.length - 1];
    } }
};

// Which spells a battlefield offers, what a player starts with there, and a pair that is sure to be valid: two different spells that are on offer
export const offered = map => Object.keys(SPELLS).filter(id => !SPELLS[id].on || SPELLS[id].on(map));
export const usual = (map, lane) => map.brawl ? ['skim', 'snowball'] : map.big && lane === 'jungle' ? ['skim', 'smite'] : ['skim', 'heal'];
export function fit(list, map, lane) {
  const ok = offered(map), out = [0, 1].map(i => Array.isArray(list) && ok.includes(list[i]) ? list[i] : null); if (out[0] === out[1]) out[1] = null;
  for (const i of [0, 1]) out[i] ||= [...usual(map, lane), ...ok].find(id => !out.includes(id));
  return out;
}
// What the computer players take: Blink, and with it whatever suits the position. Tanks and the sturdy kind of support a shield, other supports a heal
export function suit(c, lane, map) {
  const r = c.role, tank = r === 'Tank' || c.style === 'warden';
  return ['skim', map.brawl ? (tank ? 'bulwark' : /Support|Marksman/.test(r) ? 'heal' : /Mage|Artillery/.test(r) ? 'kindle' : 'snowball')
    : map.big && lane === 'jungle' ? 'smite' : map.big && lane === 'top' ? 'port' : tank ? 'bulwark' : r === 'Support' ? 'heal' : r === 'Marksman' ? 'cleanse' : 'kindle'];
}
