// Building blocks for abilities. A champion in roster.js is put together from these: how an ability travels
// (a bolt, a lob, a dash …), what it does to enemies it hits, and what it gives to friends.
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), at = (list, rank) => list[Math.min(rank, list.length) - 1], angle = (a, b) => Math.atan2(b.z - a.z, b.x - a.x);
const lead = (u, t, speed) => { const d = dist(u, t) / speed; return { x: t.x + (t.moving ? t.vx * d : 0) * .8, z: t.z + (t.moving ? t.vz * d : 0) * .8 }; };
const flat = n => [n, n, n, n, n], val = (x, k) => Array.isArray(x) ? at(x, k) : x, turn = d => Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
const weakest = (g, u, r) => g.friends(u, r).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
const heroes = (g, u, r) => g.enemies(u, r).filter(t => t.kind === 'hero');

// ---- What a hit does to an enemy. e: { dmg: [per rank], ad, ap, hp (of own maximum health), type, missing, leech, slow: [amount, seconds], stun, root, lift,
//      fear, charm, taunt, mute, frog, sleep, blind, push, pull, burn: [per rank], mark, then }
export function amount(u, e, k) { return at(e.dmg, k) + u.ad * (e.ad || 0) + u.ap * (e.ap || 0) + u.maxHp * (e.hp || 0); }
export const ext = {};   // kits3.js plugs in here: more keys for e and b (they are listed at the top of that file)
export function strike(g, u, t, k, e, scale = 1) {
  if (t.kind === 'ward') return;   // a lantern is only chipped by the attack itself (sight.js): no effect of an ability or of an empowered attack lands on it
  if (!e || !t.alive) return;
  if (ext.before && (scale = ext.before(g, u, t, k, e, scale)) === false) return;
  if (e.dmg) { let n = amount(u, e, k) * scale; if (e.missing) n *= 1 + e.missing * (1 - t.hp / t.maxHp); if (e.low && t.hp < t.maxHp * e.low[0]) n *= 1 + e.low[1]; if (e.far) n *= 1 + e.far * Math.min(1, dist(u, t) / 10); const dealt = g.damage(u, t, n, e.type || (e.ap && !e.ad ? 'magic' : 'physical')); if (e.leech && dealt) g.mend(u, u, dealt * e.leech * (t.kind === 'hero' ? 1 : .4)); }
  if (!t.alive) { if (e.slay) e.slay(g, u, t, k); return; }
  if (e.slow) g.slow(t, e.slow[0], e.slow[1]); if (e.stun) g.stun(t, val(e.stun, k)); if (e.root) { if (!g.free(t)) g.root(t, val(e.root, k)); } if (e.lift) g.lift(t, val(e.lift, k));
  if (e.fear) g.fear(t, u, val(e.fear, k)); if (e.charm) g.lure(t, u, val(e.charm, k)); if (e.taunt) g.taunt(t, u, val(e.taunt, k)); if (e.mute) g.mute(t, val(e.mute, k)); if (e.frog) g.morph(t, val(e.frog, k)); if (e.sleep) g.sleep(t, val(e.sleep, k)); if (e.blind) g.blind(t, val(e.blind, k));
  if (e.push) g.push(t, u, e.push); if (e.pull !== undefined) g.pull(t, e.at || u, e.pull);
  if (e.burn) burn(g, u, t, at(e.burn, k) + u.ap * (e.burnAp || 0) + u.ad * (e.burnAd || 0), e.burnFor || 3);
  if (e.mark) t.evident = { team: u.team, until: g.time + e.mark };
  if (e.then) e.then(g, u, t, k);
  if (ext.after) ext.after(g, u, t, k, e, scale);
}
// Damage over time, in half-second bites
export function burn(g, u, t, total, s = 3) { const n = Math.round(s * 2); t.aflame = Math.max(t.aflame || 0, g.time + s); for (let i = 1; i <= n; i++) g.later(i * .5, () => { if (t.alive) g.extra(u, t, total / n, 'magic'); }); }

// ---- What a friend gets. b: { heal: { n, ap, hp, lost }, shield: { n, ap, hp, ad, s }, buff: { …stats, s }, cleanse, ghost, hide, empower: { n, ad, ap }, big, spin }
export function bless(g, u, f, k, b) {
  if (!b || !f.alive) return;
  if (b.heal) { const h = b.heal; g.mend(u, f, at(h.n, k) + u.ap * (h.ap || 0) + u.maxHp * (h.hp || 0) + (f.maxHp - f.hp) * (h.lost || 0)); }
  if (b.shield) { const h = b.shield; g.shield(f, at(h.n, k) + u.ap * (h.ap || 0) + u.maxHp * (h.hp || 0) + u.ad * (h.ad || 0), h.s || 3); }
  if (b.buff) { const q = {}; for (const key in b.buff) if (key !== 's' && key !== 'of') q[key] = val(b.buff[key], k); if (b.buff.of) f.buffs = f.buffs.filter(x => x.of !== b.buff.of); f.buffs.push({ until: g.time + (b.buff.s || 4), of: b.buff.of, ...q }); g.stats(f); }
  if (b.cleanse) { f.slowed = []; f.stunned = Math.min(f.stunned, g.time); f.rooted = Math.min(f.rooted, g.time); f.scared = f.lured = f.taunted = null; f.muted = f.blinded = 0; }
  if (b.ghost) g.ghost(f, b.ghost); if (b.hide) f.hidden = g.time + b.hide;
  if (b.empower) f.empower = at(b.empower.n, k) + f.ad * (b.empower.ad || 0) + u.ap * (b.empower.ap || 0);
  if (b.big) f.big = g.time + b.big; if (b.spin) f.spin = g.time + b.spin;
  if (ext.bless) ext.bless(g, u, f, k, b);
}
const around = (g, u, p, r, k, e, scale) => { for (const t of g.enemies({ ...u, x: p.x, z: p.z }, r)) strike(g, u, t, k, e, scale); };
const allies = (g, u, p, r, k, b) => { if (b) for (const f of g.friends({ ...u, x: p.x, z: p.z }, r)) bless(g, u, f, k, b); };

// ---- The numbers shown under an ability
const line = (kind, n, o) => [kind, n, { ap: o.ap, ad: o.ad, maxHp: o.hp }];
function numsOf(o) { const out = []; for (const e of [o.e, o.land, o.burst, o.leave, o.end]) if (e?.dmg) out.push(line('damage', e.dmg, e)); for (const b of [o.self, o.ally, o.give]) { if (b?.heal) out.push(line('healing', b.heal.n, b.heal)); if (b?.shield) out.push(line('shield', b.shield.n, b.shield)); } return out; }
const make = (o, more) => ({ cd: o.cd, cost: Array.isArray(o.cost) ? o.cost : flat(o.cost ?? 40), ...more, nums: numsOf(o), ...(o.flags || {}) });
const near = (o, k = .93) => (g, u, t) => dist(u, t) < o.range * k;
const worthy = (g, u, t, o) => !o.big || (t.kind === 'hero' && (t.hp < t.maxHp * .7 || heroes(g, { ...u, x: t.x, z: t.z }, 5).length > 1));   // keep the great ones for champions

// ---- Ways to deliver
// A shot along a line. n shots fan out; pierce goes through; returns comes back; burst { r, e } explodes where it lands; hook 'in' pulls the victim, 'to' flies to it; chain jumps on
export function bolt(o) {
  const speed = o.speed || 22, w = o.width || .65;
  return make(o, { aim: 'line', range: o.range, width: w, cast(g, u, p, k) {
    const a = angle(u, p), n = o.n || 1; if (o.hold) g.root(u, o.hold);
    for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * (o.spread || .2), q = { x: u.x + Math.cos(b) * 5, z: u.z + Math.sin(b) * 5 }; g.shoot(u, q, { speed, range: o.range, r: w, look: o.look, pierce: o.pierce, returns: o.returns, hit: t => {
      strike(g, u, t, k, o.e, o.returns && n === 1 ? 1 : 1); if (o.burst) { g.fx('slam', { x: t.x, z: t.z, r: o.burst.r, color: o.color }); for (const e of g.enemies({ ...u, x: t.x, z: t.z }, o.burst.r)) if (e !== t) strike(g, u, e, k, o.burst.e || o.e, o.burst.scale || 1); }
      if (o.hook === 'in' && t.alive) g.pull(t, u, o.gap ?? 1.5); if (o.hook === 'to' && t.alive && u.alive) g.dash(u, t, { range: Math.max(.5, dist(u, t) - 1.2), speed: 28, leap: true });
      if (o.chain && t.alive !== undefined) hop(g, u, t, k, o, o.chain, new Set([t]));
    } }); }
    bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.range * .92 && (o.pierce || !g.blocked(u, t, w + .15)) ? lead(u, t, speed) : null });
}
function hop(g, u, from, k, o, left, seen) { if (left <= 0) return; const next = g.enemies({ ...u, x: from.x, z: from.z }, 5.5).filter(e => !seen.has(e)).sort((a, b) => dist(from, a) - dist(from, b))[0]; if (!next) return; seen.add(next); g.seek(u, from, next, { speed: 24, look: o.look, hit: t => { strike(g, u, t, k, o.e, o.fall || .8); hop(g, u, t, k, o, left - 1, seen); } }); }
// Something that lands on a spot after a moment. many spreads several of them over the area
export function lob(o) {
  const delay = o.delay ?? .75;
  return make(o, { aim: 'point', range: o.range, radius: o.radius, cast(g, u, p, k) {
    const drop = q => g.zone(u, q, { r: o.radius, delay: o.many ? delay + g.random() * (o.over || 1.2) : delay, look: o.look, from: o.arc ? { x: u.x, z: u.z } : undefined, fire: t => strike(g, u, t, k, o.center ? { ...o.e, at: q } : o.e), help: o.ally ? f => bless(g, u, f, k, o.ally) : undefined });
    if (o.many) for (let i = 0; i < o.many; i++) { const a = g.random() * 6.283, d = Math.sqrt(g.random()) * (o.spread || 3.5); drop({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d }); } else drop(p);
    bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.range + o.radius * .4 ? lead(u, t, 12 / Math.max(.3, delay)) : null, aid: o.ally ? (g, u, f) => f.hp < f.maxHp * .65 && dist(u, f) < o.range ? f : null : undefined });
}
// A patch of ground that keeps working: on a spot, or around the caster (follow)
export function field(o) {
  const every = o.every || .5;
  return make(o, { aim: o.follow ? 'self' : 'point', range: o.follow ? 0 : o.range, radius: o.radius, lasts: o.lasts, cast(g, u, p, k) {
    const q = o.follow ? u : p; g.zone(u, q, { r: o.radius, delay: o.delay ?? .25, every, lasts: o.lasts, follow: o.follow, look: o.look, wall: o.wall, fire: t => strike(g, u, t, k, o.e), help: o.ally ? f => bless(g, u, f, k, o.ally) : undefined });
    if (o.end) g.later(o.lasts + (o.delay ?? .25), () => { const c = o.follow ? u : q; if (o.follow && !u.alive) return; g.fx('slam', { x: c.x, z: c.z, r: o.radius, color: o.color }); around(g, u, c, o.radius, k, o.center ? { ...o.end, at: c } : o.end); });
    bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => worthy(g, u, t, o) && (o.follow ? dist(u, t) < o.radius + 1.2 : dist(u, t) < o.range + o.radius * .5) ? (o.follow ? u : lead(u, t, 14)) : null, aid: o.ally ? (g, u, f) => f.hp < f.maxHp * .6 && dist(u, f) < (o.follow ? o.radius : o.range) ? (o.follow ? u : f) : null : undefined });
}
// A ray that fires after a moment, along a line
export function beam(o) {
  const delay = o.delay ?? .6, w = o.width || .9;
  return make(o, { aim: 'line', range: o.range, width: w, cast(g, u, p, k) { if (o.hold !== 0) g.root(u, o.hold ?? delay); g.beam(u, p, { range: o.range, r: w, delay, fire: t => strike(g, u, t, k, o.e) }); bless(g, u, u, k, o.self); },
    ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.range * .9 ? lead(u, t, o.range / Math.max(.2, delay) * 1.4) : null });
}
// A swing or a breath in front
export function cone(o) {
  const half = o.cone || .9;
  return make(o, { aim: 'line', range: o.range, cone: half, cast(g, u, p, k) {
    const a = angle(u, p); g.fx(o.fx || 'cone', { x: u.x, z: u.z, a, r: o.range, color: o.color }); let hit = 0;
    for (const t of g.enemies(u, o.range)) if (turn(angle(u, t) - a) < half || dist(u, t) < 1.3) { strike(g, u, t, k, o.e); if (t.kind === 'hero') hit++; }
    if (o.each && hit) for (let i = 0; i < hit; i++) bless(g, u, u, k, o.each); bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.range * .9 ? t : null });
}
// A burst around the caster
export function nova(o) {
  return make(o, { aim: 'self', range: 0, radius: o.radius, cast(g, u, p, k) {
    const fire = () => { if (!u.alive) return; g.fx(o.fx || 'slam', { x: u.x, z: u.z, r: o.radius, color: o.color }); let hit = 0; for (const t of g.enemies(u, o.radius)) { strike(g, u, t, k, o.e); if (t.kind === 'hero') hit++; } allies(g, u, u, o.radius, k, o.ally); if (o.each && hit) for (let i = 0; i < hit; i++) bless(g, u, u, k, o.each); };
    bless(g, u, u, k, o.self); if (o.delay) { g.zone(u, u, { r: o.radius, delay: o.delay, follow: true, look: o.look, fire: () => {} }); g.later(o.delay, fire); } else fire();
  }, ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.radius * (o.delay ? .7 : .9) ? u : null, aid: o.ally ? (g, u, f) => f.hp < f.maxHp * .55 && dist(u, f) < o.radius ? u : null : undefined });
}
// A rush. stop: ends at the first champion; through: hurts everybody on the way; leap: over walls; land { r, e }: a burst on arrival
export function dash(o) {
  const speed = o.speed || 20;
  return make(o, { aim: 'line', range: o.range, width: o.width || 1, jump: true, cast(g, u, p, k) {
    const a = angle(u, p); bless(g, u, u, k, o.self);
    g.dash(u, p, { range: o.range, speed, leap: o.leap, stop: o.far, hit: o.stop ? t => strike(g, u, t, k, o.e) : undefined, land: o.land ? () => { g.fx('slam', { x: u.x, z: u.z, r: o.land.r, color: o.color }); around(g, u, u, o.land.r, k, o.land); } : undefined });
    if (o.through) g.shoot(u, { x: u.x + Math.cos(a) * 5, z: u.z + Math.sin(a) * 5 }, { speed: speed * 1.25, range: o.far ? o.range : Math.min(o.range, dist(u, p)), r: o.width || 1, look: 'lunge', pierce: true, hit: t => strike(g, u, t, k, o.e) });
  }, ai: (g, u, t) => { const d = dist(u, t); return worthy(g, u, t, o) && d > (o.min ?? 2.4) && d < o.range * (o.land || o.through ? 1.05 : 1.2) ? lead(u, t, speed) : null; } });
}
// A jump through thin air. leave { r, … } and land { r, … } hurt where the caster was and where it appears
export function blink(o) {
  return make(o, { aim: 'point', range: o.range, radius: o.land?.r, jump: true, cast(g, u, p, k) {
    const from = { x: u.x, z: u.z }; g.fx('blink', { x: u.x, z: u.z, color: o.color }); if (o.leave) { g.fx('slam', { x: from.x, z: from.z, r: o.leave.r, color: o.color }); around(g, u, from, o.leave.r, k, o.leave); }
    g.place(u, p); g.fx('blink', { x: u.x, z: u.z, color: o.color }); if (o.land) { g.fx('slam', { x: u.x, z: u.z, r: o.land.r, color: o.color }); around(g, u, u, o.land.r, k, o.land); } bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => { const d = dist(u, t); return o.land && worthy(g, u, t, o) && d > 2.5 && d < o.range + 1 ? t : null; } });
}
// Picks the enemy champion closest to the pointer. to: 'dash' | 'blink' | 'behind' brings the caster along; hits: several blows; reset: ready again after a takedown
export function duel(o) {
  return make(o, { aim: 'point', range: o.range, needs: true, jump: !!o.to, cast(g, u, p, k) {
    const t = g.champion(u, p, o.range + 2.5); if (!t || dist(u, t) > o.range + 1.5) return false; const a = angle(u, t);
    if (o.to === 'dash') g.dash(u, t, { range: Math.max(.5, dist(u, t) - 1.3), speed: 30, leap: true }); else if (o.to === 'blink') { g.fx('blink', { x: u.x, z: u.z, color: o.color }); g.place(u, { x: t.x - Math.cos(a) * 1.3, z: t.z - Math.sin(a) * 1.3 }); } else if (o.to === 'swap') { const q = { x: u.x, z: u.z }; g.fx('blink', { x: u.x, z: u.z, color: o.color }); g.place(u, t); g.place(t, q); g.fx('blink', { x: q.x, z: q.z, color: o.color }); } else if (o.to === 'behind') { g.fx('blink', { x: u.x, z: u.z, color: o.color }); g.place(u, { x: t.x + Math.cos(a) * 1.3, z: t.z + Math.sin(a) * 1.3 }); u.face = a + Math.PI; }
    const n = o.hits || 1, blow = () => { if (!u.alive || !t.alive) return; g.fx('slash', { x: t.x, z: t.z, a: g.random() * 6.283, r: 1.6, color: o.color }); strike(g, u, t, k, o.e, 1 / n); if (o.flip && t.alive && !g.free(t)) { g.place(t, { x: u.x - Math.cos(a) * 1.8, z: u.z - Math.sin(a) * 1.8 }); g.toss(t); g.stun(t, .4); } if (!t.alive && o.reset) { const i = 'QWER'.indexOf(o.key); if (i >= 0) u.cds[i] = Math.min(u.cds[i], g.time + o.reset); } };
    if (o.wait) { g.fx('tether', { from: u, to: t, color: o.color }); g.later(o.wait, blow); } else for (let i = 0; i < n; i++) i ? g.later(i * (o.gap || .22), blow) : blow();
    bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < o.range + .5 && (!o.finish || t.hp < t.maxHp * o.finish) ? t : null });
}
// For the caster alone, perhaps with a burst around
export function boon(o) {
  return make(o, { aim: 'self', range: 0, radius: o.radius, cast(g, u, p, k) { bless(g, u, u, k, o.self); if (o.hide) { u.hidden = g.time + o.hide; g.fx('smoke', { x: u.x, z: u.z }); } else g.fx('ring', { x: u.x, z: u.z, r: o.radius || 1.8, color: o.color }); if (o.e) around(g, u, u, o.radius, k, o.e); allies(g, u, u, o.radius || 0, k, o.ally); },
    ai: (g, u, t) => (o.hide ? t.kind === 'hero' && dist(u, t) < 9 && dist(u, t) > 3 : dist(u, t) < (o.reach || u.range + 2.5) && (t.kind === 'hero' || !o.big && u.hp < u.maxHp * .6)) && (!o.low || u.hp < u.maxHp * o.low) ? u : null, aid: o.ally ? (g, u, f) => f.hp < f.maxHp * .55 && dist(u, f) < o.radius ? u : null : undefined });
}
// For a friend: the one closest to the pointer, or the caster. also: the caster gets it too
export function aid(o) {
  return make(o, { aim: 'point', range: o.range, cast(g, u, p, k) {
    const f = g.friends(u, o.range + 1).filter(h => h !== u || !o.other).sort((a, b) => dist(a, p) - dist(b, p))[0] || u; g.fx('tether', { from: u, to: f, color: o.color }); bless(g, u, f, k, o.give); if (o.also && f !== u) bless(g, u, u, k, o.also === true ? o.give : o.also);
    if (o.to && f !== u) g.dash(u, f, { range: Math.max(.5, dist(u, f) - 1.2), speed: 26, leap: true });
  }, ai: (g, u, t) => !o.other && t.kind === 'hero' && dist(u, t) < 7 && (u.hp < u.maxHp * (o.when || .6) || !o.give.heal) ? u : null, aid: (g, u, f) => (f.hp < f.maxHp * (o.when || .6) || (!o.give.heal && g.time - (f.hitAt || -9) < 1 && f.hp < f.maxHp * .9)) && dist(u, f) < o.range && (f !== u || !o.other) ? f : null });
}
// Helpers that fight along
export function summon(o) {
  return make(o, { aim: 'point', range: o.range, lasts: o.lasts, cast(g, u, p, k) {
    for (let i = 0; i < (val(o.n, k) || 1); i++) { const a = i * 2.1, q = { x: p.x + Math.cos(a) * (i ? 1.2 : 0), z: p.z + Math.sin(a) * (i ? 1.2 : 0) }; g.pet(u, o.type, q, { maxHp: at(o.hp, k) + u.ap * (o.hpAp || 0) + u.maxHp * (o.hpHp || 0), ad: at(o.hit, k) + u.ap * (o.ap || 0) + u.ad * (o.ad || 0), range: o.reach || 1.4, as: o.as || 1, lasts: o.lasts, still: o.still, ms: o.ms || 5.4 }); g.fx('ring', { x: q.x, z: q.z, r: 1, color: o.color }); }
    bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => dist(u, t) < o.range + (o.reach || 1.4) && (t.kind === 'hero' || !o.big) ? { x: (u.x + t.x) / 2, z: (u.z + t.z) / 2 } : null });
}

// ---- Passives. Each returns the hooks the rules call
export const P = {
  // every nth attack on anything does more
  nth: (n, f) => ({ hit(g, u, t) { u.count = (u.count || 0) + 1; if (u.count >= n) { u.count = 0; f(g, u, t); } } }),
  // every attack on the same enemy adds a stack; at n it bursts
  stack: (n, f, s = 4) => ({ hit(g, u, t) { const m = t.marks && t.marks.by === u && t.marks.until > g.time ? t.marks : (t.marks = { by: u, n: 0 }); m.n++; m.until = g.time + s; if (m.n >= n) { t.marks = null; f(g, u, t); } else g.fx('mark', { unit: t, n: m.n }); } }),
  // attacks hurt more under a condition
  more: f => ({ more: (g, u, t, basic) => f(g, u, t, basic) }),
  less: f => ({ less: (g, u, src) => f(g, u, src) }),
  // a buff that every attack renews and grows
  ramp: (key, per, max, s = 4) => ({ hit(g, u) { const old = u.buffs.find(b => b.of === 'ramp'), n = Math.min(max, (old && old.until > g.time ? old.n : 0) + 1); u.buffs = u.buffs.filter(b => b.of !== 'ramp'); u.buffs.push({ of: 'ramp', n, until: g.time + s, [key]: per * n }); g.stats(u); } }),
  // after an ability, something for the caster
  after: f => ({ cast(g, u, i) { f(g, u, i); } }),
  // abilities that hit do something more
  spell: f => ({ spell(g, u, t) { f(g, u, t); } }),
  tick: f => ({ tick(g, u) { f(g, u); } }),
  takedown: f => ({ takedown(g, u) { f(g, u); } }),
  hurt: f => ({ hurt(g, u, src) { f(g, u, src); } }),
  join: (...list) => Object.assign({}, ...list)
};
export const calm = (g, u, s) => g.time - u.lastFight > s && g.time - (u.hitAt || -9) > s;
export const grow = (g, u, key, n, of, s = 5, max = 1e9) => { const old = u.buffs.find(b => b.of === of), have = old && old.until > g.time ? old[key] : 0; u.buffs = u.buffs.filter(b => b.of !== of); u.buffs.push({ of, until: g.time + s, [key]: Math.min(max, have + n) }); g.stats(u); };
export { dist, at, angle, lead, flat, weakest, heroes };
export { make, val, turn, worthy, around };

// ---------------------------------------------------------------- Fancier ways
// Two casts: the second one, within s seconds, does something else. The cooldown runs from the first
export function twice(first, second, s = 3) {
  return { ...first, nums: [...first.nums, ...(second.nums || [])], cast(g, u, p, k) {
    const i = 'QWER'.indexOf(this.key), list = u.again ||= [], open = list[i];
    if (open && open.until > g.time) { const r = second.cast.call(this, g, u, p, k, open); if (r === false) return false; list[i] = null; u.mana += at(this.cost, k); u.cds[i] = Math.max(g.time + 1, open.cd); return r; }
    const cd = u.cds[i], from = { x: u.x, z: u.z }; if (first.cast.call(this, g, u, p, k) === false) return false;
    const mark = list[i] = { until: g.time + s, cd, ...from }; u.cds[i] = g.time + .35; g.later(s, () => { if (list[i] === mark) { list[i] = null; u.cds[i] = Math.max(u.cds[i], mark.cd); } });
  }, ai(g, u, t) { const open = u.again && u.again['QWER'.indexOf(this.key)]; return open && open.until > g.time ? (second.ai ? second.ai(g, u, t, open) : null) : first.ai(g, u, t); } };
}
// A leash to an enemy champion: it works while both stay close, and something more happens if it holds to the end
export function leash(o) {
  return make(o, { aim: 'point', range: o.range, needs: true, cast(g, u, p, k) {
    const t = g.champion(u, p, o.range + 2.5); if (!t || dist(u, t) > o.range + 1.5) return false; const n = Math.round(o.s * 2); let on = true;
    for (let i = 0; i <= n; i++) g.later(i * .5, () => { if (!on) return; if (!u.alive || !t.alive || dist(u, t) > o.reach) { on = false; return; } g.fx('tether', { from: u, to: t, color: o.color }); if (i < n) strike(g, u, t, k, o.e, 1 / n); else strike(g, u, t, k, o.end); });
  }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < o.range ? t : null });
}
// Things that circle the caster and hit whoever they touch
export function orbit(o) {
  return make(o, { aim: 'self', range: 0, radius: o.radius + .9, lasts: o.lasts, cast(g, u, p, k) {
    const met = new Map(); g.zone(u, u, { r: o.radius + .9, delay: .15, every: .2, lasts: o.lasts, follow: true, look: o.look || 'swarm', fire: t => { if (dist(u, t) < o.radius - 1.1 || (met.get(t) || 0) > g.time) return; met.set(t, g.time + (o.beat || .7)); strike(g, u, t, k, o.e); } }); bless(g, u, u, k, o.self);
  }, ai: (g, u, t) => dist(u, t) < o.radius + 1.5 ? u : null });
}
// Something hidden on the ground that waits for a champion
export function trap(o) {
  return make(o, { aim: 'point', range: o.range, radius: o.radius, cast(g, u, p, k) {
    const z = g.zone(u, p, { trap: true, r: o.radius, delay: o.arm ?? 1, every: .25, lasts: o.lasts ?? 30, look: o.look || 'web', fire: t => { if (z.sprung || t.kind !== 'hero') return; z.sprung = true; z.end = g.time; g.fx('slam', { x: z.x, z: z.z, r: o.radius, color: o.color }); around(g, u, z, o.radius, k, o.e); } });
  }, ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < o.range + 1 ? lead(u, t, 8) : null });
}
// Back in time: after s seconds the caster returns to where it stood and regains part of the health lost meanwhile
export function rewind(o) {
  return make(o, { aim: 'self', range: 0, cast(g, u, p, k) { const then = { x: u.x, z: u.z, hp: u.hp }; g.fx('ring', { x: u.x, z: u.z, r: 1.6, color: o.color }); bless(g, u, u, k, o.self); g.later(o.s, () => { if (!u.alive) return; g.fx('blink', { x: u.x, z: u.z, color: o.color }); g.place(u, then); g.fx('blink', { x: u.x, z: u.z, color: o.color }); if (u.hp < then.hp) g.mend(u, u, (then.hp - u.hp) * o.back); }); },
    ai: (g, u, t) => t.kind === 'hero' && dist(u, t) < 7 && u.hp < u.maxHp * .75 ? u : null });
}
// Shot after shot, sweeping from one side to the other
export function barrage(o) {
  return make(o, { aim: 'line', range: o.range, width: o.width || .8, cast(g, u, p, k) { const a = angle(u, p), n = o.n; g.root(u, n * o.gap * .8);
    for (let i = 0; i < n; i++) g.later(i * o.gap, () => { if (!u.alive) return; const b = a + (i / (n - 1) - .5) * (o.sweep || 1); g.shoot(u, { x: u.x + Math.cos(b) * 5, z: u.z + Math.sin(b) * 5 }, { speed: o.speed || 20, range: o.range, r: o.width || .8, look: o.look, hit: t => { strike(g, u, t, k, o.e); if (o.burst) { g.fx('slam', { x: t.x, z: t.z, r: o.burst, color: o.color }); for (const e of g.enemies({ ...u, x: t.x, z: t.z }, o.burst)) if (e !== t) strike(g, u, e, k, o.e, .5); } } }); });
  }, ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.range * .8 ? t : null });
}
// Shots that find their own way to the enemies around, champions first
export function seekers(o) {
  return make(o, { aim: 'self', range: 0, radius: o.radius, cast(g, u, p, k) { const near = g.enemies(u, o.radius).sort((a, b) => (b.kind === 'hero') - (a.kind === 'hero') || dist(u, a) - dist(u, b)); if (!near.length) return false;
    for (let i = 0; i < o.n; i++) { const t = near[i % near.length]; g.later(i * .07, () => { if (u.alive && t.alive) g.seek(u, u, t, { speed: 17, look: o.look, hit: e => strike(g, u, e, k, o.e, i < near.length ? 1 : .4) }); }); } },
    ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.radius * .85 ? u : null });
}
// A shot that leaps on between enemies and friends: it hurts the ones and helps the others
export function ricochet(o) {
  const on = (g, u, from, k, left, seen) => { if (left <= 0) return; const c = { ...u, x: from.x, z: from.z }, next = [...g.enemies(c, 6), ...g.friends(c, 6)].filter(e => !seen.has(e)).sort((a, b) => dist(from, a) - dist(from, b))[0]; if (!next) return; seen.add(next);
    g.seek(u, from, next, { speed: 20, look: o.look, hit: t => { if (t.team === u.team) bless(g, u, t, k, o.give); else strike(g, u, t, k, o.e, .85); on(g, u, t, k, left - 1, seen); } }); };
  return make(o, { aim: 'line', range: o.range, width: o.width || .7, cast(g, u, p, k) { g.shoot(u, p, { speed: 22, range: o.range, r: o.width || .7, look: o.look, hit: t => { strike(g, u, t, k, o.e); on(g, u, t, k, o.n - 1, new Set([t, u])); } }); },
    ai: (g, u, t) => dist(u, t) < o.range * .92 && !g.blocked(u, t, .85) ? lead(u, t, 22) : null });
}
// Blow after blow marching away from the caster along a line
export function fissure(o) {
  return make(o, { aim: 'line', range: o.range, width: o.radius, cast(g, u, p, k) { const a = angle(u, p), n = o.n; for (let i = 0; i < n; i++) { const d = o.start + (o.range - o.start) * i / (n - 1); g.zone(u, { x: u.x + Math.cos(a) * d, z: u.z + Math.sin(a) * d }, { r: o.radius, delay: (o.delay ?? .5) + i * (o.step ?? .22), look: o.look, fire: t => strike(g, u, t, k, o.e) }); } bless(g, u, u, k, o.self); },
    ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.range * .9 ? lead(u, t, 10) : null });
}
// Two rings around the caster, one after the other: the first close by, the second wider
export function rings(o) {
  return make(o, { aim: 'self', range: 0, radius: o.radius, cast(g, u, p, k) { bless(g, u, u, k, o.self); [o.e, o.land].forEach((e, i) => g.later(i * (o.gap ?? .45), () => { if (!u.alive) return; const r = i ? o.radius : o.inner; g.fx(i ? 'ring' : 'slam', { x: u.x, z: u.z, r, color: o.color }); for (const t of g.enemies(u, r)) if (!i || dist(u, t) > o.inner - .5) strike(g, u, t, k, e); })); },
    ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.inner + .6 ? u : null });
}
// A row of burning, freezing, or thorny ground across the way
export function wall(o) {
  return make(o, { aim: 'point', range: o.range, radius: o.radius, lasts: o.lasts, cast(g, u, p, k) { const a = angle(u, p) + Math.PI / 2, n = o.n || 5; for (let i = 0; i < n; i++) { const d = (i - (n - 1) / 2) * o.radius * 1.8; g.zone(u, { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d }, { r: o.radius, delay: .3, every: .5, lasts: o.lasts, look: o.look, wall: o.block, fire: t => strike(g, u, t, k, o.e) }); } },
    ai: (g, u, t) => worthy(g, u, t, o) && dist(u, t) < o.range + 1 ? lead(u, t, 10) : null });
}
