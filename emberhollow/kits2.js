// Building blocks for the FLOW of casting: charges, charge-ups, two forms, channels, combos, toggles, resources other
// than mana, a magazine for basic attacks, abilities aimed anywhere on the map, and one hud() for the interface.
// They compose with the blocks of kits.js: a builder takes one options object (or wraps a finished ability) and returns
// an ability { cd, cost, aim, range, cast, ai, nums, … } for hero() in roster.js. cd and cost may be one number or a list
// per rank. Tests, with eight champions that use all of it: _tools/tests/kits2.test.mjs and kits2.stage.mjs.
//
// ---------------------------------------------------------------- Reference (D, L, U, L3 are the list helpers of roster.js)
// 1  charges(skill, { n, every })  n uses in store; one comes back every `every` s (haste shortens it). The cd of the
//      ability is the pause between two uses. n and every may be lists per rank. For plain abilities.
//      charges(bolt({ cd: 1, cost: 30, range: 9, e: { dmg: D(50, 20), ad: .5 } }), { n: 3, every: L(12, 8) })
// 2  hold(o)  charge-up. The first press starts it (slowed, no basic attacks); the second press of the key,
//      g.release(u, key, p), or the maximum lets go. then(range, power, f, k) builds what goes off at charge f = 0..1 from
//      any block; range and power are [at once, at full] (or k => […] per rank), max the seconds to full. over: 'fire'
//      (default) fires by itself at the maximum; over: 'fizzle' waits linger s (2) more and then gives up: refund (.5)
//      of the cost back, back (.5) of the cooldown. Hard crowd control cancels it like a fizzle. The cooldown runs from
//      the release. slow: .3, min: .2 (seconds before it can be let go), wait: .5 (charge at which computers shoot).
//      hold({ cd: L(12, 8), cost: 60, max: 1.5, range: [6, 15], power: [.6, 1.5], then: (range, x) => bolt({ range, pierce: true, e: scaled({ dmg: D(70, 35), ad: .9 }, x) }) })
// 3  forms(a, b, o)  two sets of three abilities and one key that swaps them (o.key, 'R' by default: no cost, rank 1 from
//      level 1, ranks 2 and 3 at levels 11 and 16). Returns the four abilities in key order: spread them into hero().
//      Each set keeps its own cooldowns; ranks are shared; the same ability in both sets is shared. o: { cd,
//      range: [a, b] (reach of the basic attack per form; over 3 m it shoots), stats: [{…}, {…}] (bonuses per form, named
//      like those of items), swap: bless on every swap, enter: [bless, bless], names: ['Bow', 'Blade'], start: 1,
//      reset: true (the swap readies the basic attack), then(g, u, form, k), ai(g, u, t, form) }.
//      ...forms([q1, w1, e1], [q2, w2, e2], { cd: 4, range: [6.6, 1.9], stats: [{}, { armor: 20 }], swap: { shield: { n: [40, 70, 100], s: 2 } }, names: ['Bow', 'Blade'] })
// 4  channel(o)  the caster stands for up to s seconds and every `every` s something happens: e on enemies and ally on
//      friends in the area, self on the caster. The area follows the aim: range + radius: around a spot; radius alone:
//      around the caster; width: a beam of range × width. rain: n makes n scattered drops of it; tick(g, u, p, k, n, st)
//      replaces all of it. No basic attacks meanwhile. It ends on any order or other cast (move: .5 — may walk at half
//      speed and cast other things), is interrupted by hard crowd control (stun, silence, fear, charm, taunt, toad), and
//      the cooldown starts when it ends. start: bless at the beginning; end: a last blow if it ran through; stop(g, u, why, st).
//      channel({ cd: L(16, 12), cost: 70, range: 9, radius: 3, s: 3, every: .5, e: { dmg: D(18, 8), ad: .2 }, look: 'die' })
// 5  combo([a, b, c], window, o)  twice() for any number of steps. Each step is an ability of its own: aim, range, name,
//      icon, ai(g, u, t, state). After a step the key answers again for `window` s; the last step or a missed window puts
//      it on cooldown, counted from the first step (o.cd: 'end': from the end). Only the first step costs.
//      combo([cone({ cd: L(9, 6), cost: 40, … }), dash({ … }), nova({ … })], 3)
// 6  toggle(o)  on / off. While on it takes drain a second and works: buff { stats for the caster }, e and ally in
//      radius every `every` s, self every `every` s, attack: { dmg, ad, ap, type, splash, share, slow, cost, then } on
//      every basic attack that lands. Off on the next press, when the resource runs out, on death; cd: the pause after.
//      toggle({ cd: 1, drain: D(8, 2), radius: 3, e: { dmg: D(10, 4), ap: .05, type: 'magic' }, buff: { ms: .1 }, attack: { dmg: D(8, 4), ap: .1, type: 'magic', splash: 2, share: .4 } })
// 7  resource: { kind, … }  an option of the champion (hero(role, spot, { resource }, …)); numbers as in RESOURCES below.
//      energy: 200, ten a second; cost is energy; mana from items does nothing.   fury: 0..100, from attacking and from
//      being hit, falls out of combat; abilities cost nothing; flags: { fury: 15 } gives fury on cast; a plain ability
//      with furious: { cast, … } or a whole ability there (enraged(skill, strong, { need, spend }) writes it for you) is
//      cast in that version from need (50) fury on and spends it; the key shows its face then.   heat: cost is
//      the heat an ability adds; at 100 every key is locked for some seconds while the attacks are faster and deal bonus
//      magic damage; heat cools when nothing is cast.   blood: cost is a percent of current health.   none.
//      u.mana and u.maxMana hold mana or energy. For fury, heat, blood, none they are both 1: a full dummy pool, so that
//      every `u.mana > u.maxMana * x` in the rules and the AI holds; the value is u.flow.fury or u.flow.heat, and
//      fury(g, u, n) / heat(g, u, n) add or take.
//      hero('Fighter', 'top', { resource: { kind: 'fury' } }, enraged(cone({ … }), cone({ …stronger })), boon({ … }), dash({ …, flags: { fury: 15 } }), …)
// 8  P.reload({ shots, s, last, idle })  a magazine of basic attacks. The last shot gets last: { crit: true } or { dmg,
//      ad, ap, more }; then no attacks for s seconds (walking and casting are free). idle: seconds without a shot after
//      which it fills by itself. refill(g, u) in any ability fills it at once.
//      P.join(P.reload({ shots: 4, s: 1.6, last: { crit: true } }), P.spell(…))      after(dash({ … }), (g, u) => refill(g, u))
// 9  aim: 'map'  snipe(o): a shot along a line across the whole map (through troops, ends at the first champion);
//      shell(o): lob() on any spot, with its warning circle; rescue(o): bless for the friend closest to the pointer or, if
//      none is within pick (4) m of it, the weakest one anywhere; anywhere(skill): any other ability without its range.
//      THE INTERFACE passes any world point: g.cast(u, i, { x, z }) — the pointer on the little map in world coordinates,
//      as for Teleport (`mapAim || aim` in use() of main.js), else the ground under the pointer. The rules never clamp
//      it. Computer players look over the whole map with skill.scout(g, u).
//      snipe({ cd: L3(100, 70), cost: 100, width: 1.2, e: { dmg: U(200, 120), ad: 1 } })      rescue({ cd: L3(120, 90), give: { heal: { n: U(150, 100), ap: .5 } } })
// 10 texts  in tales*.js a line `Q2 name | zh | text | zh` (Q3 … Q9, the same for W E R) names the further faces of a
//      key, in this order: form a then form b, the steps of a combo, the furious face right after its plain one. The
//      faces carry name and text; skill.faces lists them all; a face without a line keeps the text of its key.
// 11 hud(g, u)  everything the interface needs to draw the ability bar of u: see the end of this file.
// Also: after(skill, f) — f(g, u, p, k, face) after every successful cast (face.next: a follow-up press); scaled(e, x);
//      enraged(skill, strong, { need, spend }); g.release(u, key, p); quit(g, u, test, why) stops what is going on.
//
// How it hangs together. face(u, skill) is the ability a key holds for u right now (its form, the step of a combo, the
// release of a charge, the off of a toggle); ready() and cast() of sim.js and the computer players go through it.
// sim.js calls enroll(id, champion, powers) once per champion: that gives every face its key, icon and text, turns
// `cost` into the resource of the champion, and joins the hooks below to the passive, where the runes are heard too.
// Only champions that use something from here get them. What a champion carries is in u.flow: { form, hold, channel,
// fury, heat, hot (overheated until), mag (magazine), bench (cooldowns of the other form), live (what is going on) }.
// Every press goes through g.cast(): each one sets off the `cast` hook of passive and runes and the 'cast' effect.
import { strike, bless, amount, P, dist, at, angle, lead, flat, heroes, lob } from './kits.js';

const QWER = 'QWER', zeros = () => [0, 0, 0, 0, 0], list = x => Array.isArray(x) ? x : flat(x), one = x => Array.isArray(x) ? x : [x], val = (x, k) => Array.isArray(x) ? at(x, k) : x;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (r, f) => Array.isArray(r) ? r[0] + (r[1] - r[0]) * f : r, by = (x, k) => typeof x === 'function' ? x(k) : x;
const slot = s => QWER.indexOf(s.key), hasted = (u, s) => s * 100 / (100 + (u.haste || 0)), turn = d => Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
const KITS = {};   // every champion that went through enroll()
let serial = 0; const uid = () => ++serial;

// ---- What a champion carries: its form, what it holds or channels, its fury or heat, its magazine, and one memory per ability
export const flowOf = u => u.flow ||= { form: 0, mem: new Map(), live: [], bench: [0, 0, 0, 0], fury: 0, heat: 0, hot: 0, hold: null, channel: null, mag: null, at: 0 };
const mem = (u, id) => { const m = flowOf(u).mem; let s = m.get(id); if (!s) m.set(id, s = {}); return s; }, seen = (u, id) => u.flow ? u.flow.mem.get(id) : undefined;
// Whatever is going on (a hold, a channel, a toggle, an open combo) is one entry in u.flow.live: { kind, i, tick(dt), hit(t, n), stop(why) }
const live = (u, e) => { flowOf(u).live.push(e); return e; }, drop = (u, e) => { const n = u.flow.live.indexOf(e); if (n >= 0) u.flow.live.splice(n, 1); };
export function quit(g, u, test, why) { if (u.flow) for (const e of u.flow.live.slice()) if (!test || test(e)) e.stop(why); }
const held = (g, u) => u.stunned > g.time || (u.muted || 0) > g.time || (u.frog || 0) > g.time || !!(u.scared && u.scared.until > g.time) || !!(u.lured && u.lured.until > g.time) || !!(u.taunted && u.taunted.until > g.time);   // hard crowd control
const unslow = (u, m) => { if (m) u.slowed = u.slowed.filter(x => x !== m); };
// The ability a key holds for u right now: the form it is in, the step of a combo, the release of a charge …
export function face(u, s) { for (let n = 0; s && s.face && n < 9; n++) { const f = s.face(u); if (!f || f === s) break; s = f; } return s; }
const nodes = s => [s, ...(s.parts || []).flatMap(nodes), ...(s.rage ? [s.rage] : [])];
const faces = s => { const own = (s.parts || []).filter(q => !q.same); return own.length ? own.flatMap(faces) : s.rage ? [s, s.rage] : [s]; };
// Wraps an ability and every face of it
function over(skill, wrap) {
  const copy = s => { s = plain(s); return wrap({ ...s }, s); }; if (!skill.parts) return copy(skill);
  const map = new Map(skill.parts.map(q => [q, over(q, wrap)])), out = copy(skill); out.parts = [...map.values()]; for (const q of out.parts) if (q.like === skill) q.like = out;
  if (skill.face) out.face = u => { const f = skill.face(u); return f && f !== skill ? map.get(f) || f : undefined; };
  return out;
}
const line = (kind, n, o) => [kind, n, { ap: o.ap, ad: o.ad, maxHp: o.hp }];
export function numsOf(o) { const out = []; for (const e of [o.e, o.land, o.burst, o.end, o.attack]) if (e && e.dmg) out.push(line('damage', e.dmg, e)); for (const b of [o.self, o.ally, o.give, o.start, o.swap]) { if (b && b.heal) out.push(line('healing', b.heal.n, b.heal)); if (b && b.shield) out.push(line('shield', b.shield.n, b.shield)); } return out; }
// An effect of strike(), x times as strong
export const scaled = (e, x) => ({ ...e, dmg: e.dmg && e.dmg.map(n => Math.round(n * x)), ad: e.ad && +(e.ad * x).toFixed(3), ap: e.ap && +(e.ap * x).toFixed(3), hp: e.hp && +(e.hp * x).toFixed(4) });
export const after = (skill, f) => over(skill, (c, s) => { c.cast = function (g, u, p, k, x) { const r = s.cast.call(this, g, u, p, k, x); if (r !== false) f(g, u, p, k, this); return r; }; return c; });

// ---------------------------------------------------------------- 1. Charges
export function charges(skill, { n = 2, every = 10 } = {}) {
  if (skill.parts) throw Error('charges() takes a plain ability: put it inside forms() or combo(), not around them'); skill = plain(skill);
  const id = uid(), see = (g, u, k) => {
    const st = mem(u, id), max = val(n, k); if (st.n === undefined) { st.n = max; st.at = 0; }
    while (st.n < max && g.time >= st.at) { st.n++; st.at = st.n < max ? st.at + hasted(u, val(every, k)) : 0; }
    return st;
  };
  return { ...skill, flow: true, stock: { id, n, every, see }, nums: [...(skill.nums || []), ['charges', one(n), {}], ['seconds per charge', one(every), {}]],
    cast(g, u, p, k, x) {
      const i = slot(this), st = see(g, u, k);
      if (st.n < 1) { g.later(0, () => { u.cds[i] = Math.max(u.cds[i], st.at); }); return false; }
      if (skill.cast.call(this, g, u, p, k, x) === false) return false;
      if (st.n >= val(n, k)) st.at = g.time + hasted(u, val(every, k));   // the first one missing starts the clock
      if (--st.n < 1) u.cds[i] = Math.max(u.cds[i], st.at);
    } };
}

// ---------------------------------------------------------------- 2. Charge-up
export function hold(o) {
  const id = uid(), over = o.over || 'fire', min = o.min ?? .2, linger = o.linger ?? (over === 'fire' ? 0 : 2);
  const shot = (f, k) => o.then(mix(by(o.range, k), f), mix(by(o.power ?? 1, k), f), f, k), full = shot(1, 5), charge = (g, st) => clamp((g.time - st.since) / st.max, 0, 1);
  const finish = (u, st) => { unslow(u, st.mark); if (u.flow.hold === st) u.flow.hold = null; drop(u, st.live); };
  const release = { ...full, cd: o.cd, cost: zeros(), flow: true, same: true, next: true, held: { id },
    cast(g, u, p, k) {
      const st = u.flow && u.flow.hold; if (!st || st.id !== id) return false;
      const f = charge(g, st), s = shot(f, k), d = dist(u, p), q = s.aim === 'point' && d > s.range ? { x: u.x + (p.x - u.x) / d * s.range, z: u.z + (p.z - u.z) / d * s.range } : p;
      if (s.cast.call(this, g, u, q, k, f) === false) return false;
      finish(u, st); u.cds[st.i] = g.time + st.cd; st.f = f;
    },
    ai(g, u, t) {
      const st = u.flow && u.flow.hold; if (!st || st.id !== id) return null; st.t = t; const f = charge(g, st), s = shot(f, st.k), p = s.ai ? s.ai(g, u, t) : null;
      return p && (f >= (o.wait ?? .5) || t.hp < t.maxHp * .25) ? p : over !== 'fire' && g.time - st.since > st.max + linger - .5 ? { x: t.x, z: t.z } : null;   // better a poor shot than none
    } };
  const press = { ...full, cd: o.cd, cost: list(o.cost ?? 40), flow: true, held: { id }, parts: [release], face: u => u.flow && u.flow.hold && u.flow.hold.id === id ? release : undefined,
    cast(g, u, p, k) {
      const F = flowOf(u), i = slot(this); if (F.hold || F.channel) return false;
      const st = F.hold = { id, i, key: this.key, name: this.name, k, since: g.time, min, max: by(o.max ?? 1.5, k), range: by(o.range, k), p: { x: p.x, z: p.z }, t: mem(u, id).t, cd: u.cds[i] - g.time, paid: at(this.cost, k) };
      if (o.slow !== 0) u.slowed.push(st.mark = { amount: o.slow ?? .3, until: g.time + st.max + linger + 1.5 });
      u.cds[i] = g.time + min; u.cool = Math.max(u.cool, g.time + .12);   // the cooldown starts when it is let go; until then the key answers again
      st.live = live(u, { kind: 'hold', i,
        tick() {
          if (held(g, u)) return this.stop('interrupt');
          u.cool = Math.max(u.cool, g.time + .12); const el = g.time - st.since;
          if (st.want && el >= min) { g.cast(u, i, st.want); if (F.hold !== st) return; }
          if (el < st.max + linger) return; if (over !== 'fire') return this.stop('fizzle');
          const t = st.t, aim = !u.human && t && t.alive && g.visible(t) ? lead(u, t, 24) : st.p;
          if (!g.cast(u, i, aim) && F.hold === st && el > st.max + linger + 1) this.stop('fizzle');
        },
        stop(why) { finish(u, st); if (why !== 'death') u.mana = Math.min(u.maxMana, u.mana + st.paid * (o.refund ?? .5)); u.cds[i] = Math.max(u.cds[i], g.time + st.cd * (why === 'death' ? 1 : o.back ?? .5)); st.why = why; } });
    },
    ai(g, u, t) { const s = shot(1, Math.max(1, u.ranks[slot(this)])), p = s.ai ? s.ai(g, u, t) : null; if (p) mem(u, id).t = t; return p; }, ...(o.flags || {}) };
  release.like = press; return press;
}
export function release(g, u, key, p) {
  const h = u.flow && u.flow.hold; if (!h || !u.alive || (key !== undefined && key !== null && key !== h.key && key !== h.i)) return false;
  if (g.time - h.since < h.min) { h.want = p || h.p; return true; }   // too early: it goes off as soon as it may
  return g.cast(u, h.i, p || h.p);
}

// ---------------------------------------------------------------- 3. Two forms
export function forms(a, b, o = {}) {
  if (a.length !== 3 || b.length !== 3) throw Error('forms() takes three abilities for each form');
  const id = uid(), key = QWER.indexOf(o.key || 'R'), others = [0, 1, 2, 3].filter(i => i !== key), slots = others.filter((i, j) => a[j] !== b[j]), r = o.range;
  const spec = { id, swap: true, slots, names: o.names || null, range: r, stats: o.stats, start: o.start ? 1 : 0 }, out = [];
  others.forEach((i, j) => { out[i] = a[j] === b[j] ? a[j] : { ...a[j], parts: [a[j], b[j]], flow: true, forms: { id }, face: u => (u.flow && u.flow.form ? b[j] : a[j]) }; });
  out[key] = { aim: 'self', range: 0, cd: list(o.cd ?? 3), cost: zeros(), free: true, flow: true, forms: spec, nums: numsOf({ swap: o.swap }),
    cast(g, u, p, k) {
      const F = flowOf(u); quit(g, u, e => slots.includes(e.i), 'swap');
      for (const i of slots) { const m = Array.isArray(u.again) && u.again[i]; if (m) { u.cds[i] = Math.max(u.cds[i], m.cd); u.again[i] = null; } const c = u.cds[i]; u.cds[i] = F.bench[i] || 0; F.bench[i] = c; }   // each set keeps its own cooldowns
      F.form = F.form ? 0 : 1; g.stats(u); g.fx('ring', { x: u.x, z: u.z, r: 1.8, color: o.color });
      bless(g, u, u, k, o.swap); bless(g, u, u, k, o.enter && o.enter[F.form]); if (o.reset) u.cool = Math.min(u.cool, g.time + .1); if (o.then) o.then(g, u, F.form, k);
    },
    ai(g, u, t) {
      const F = flowOf(u), f = F.form, d = dist(u, t), now = g.time, hp = u.hp / u.maxHp; if (F.hold || F.channel) return null; if (o.ai) return o.ai(g, u, t, f) ? u : null;
      const spent = slots.every(i => !u.ranks[i] || u.cds[i] > now + 1), fresh = slots.filter(i => u.ranks[i] && (F.bench[i] || 0) <= now).length >= 2;
      if (!r || r[0] === r[1]) return spent && fresh ? u : null;
      const far = r[0] > r[1] ? 0 : 1, edge = o.near ?? r[1 - far] + 3.2;   // the long arm from afar, the short one up close
      if (f === far) return d < edge && hp > .35 || (spent && fresh && d < edge + 2) ? u : null;
      return d > edge + 2.5 || hp < .25 || (spent && fresh && d > edge - 1) ? u : null;
    }, ...(o.flags || {}) };
  return out;
}

// ---------------------------------------------------------------- 4. Channel
export function channel(o) {
  const id = uid(), every = o.every ?? .5, s = o.s ?? 3, n = Math.round(s / every), shape = o.aim || (o.width ? 'line' : o.range ? 'point' : 'self'), w = o.width || 1, heals = !o.e && !!(o.ally || o.self);
  const spot = (u, st) => shape === 'self' ? u : st.p, around = (g, u, st) => ({ ...u, x: spot(u, st).x, z: spot(u, st).z });
  const beat = (g, u, st, k) => {
    if (o.tick) return o.tick(g, u, st.p, k, st.n, st);
    bless(g, u, u, k, o.self);
    if (shape === 'line') g.beam(u, { x: u.x + Math.cos(st.a) * 5, z: u.z + Math.sin(st.a) * 5 }, { range: o.range, r: w, delay: o.delay ?? .2, fire: t => strike(g, u, t, k, o.e) });
    else if (o.rain) for (let j = 0; j < o.rain; j++) { const a = g.random() * 6.283, d = Math.sqrt(g.random()) * o.radius; g.zone(u, { x: st.p.x + Math.cos(a) * d, z: st.p.z + Math.sin(a) * d }, { r: o.drop || 1.3, delay: (o.delay ?? .3) + g.random() * every * .6, look: o.look, from: { x: u.x, z: u.z }, fire: t => strike(g, u, t, k, o.e) }); }
    else g.zone(u, spot(u, st), { r: o.radius, delay: o.delay ?? .2, look: o.look, follow: shape === 'self', fire: t => strike(g, u, t, k, o.e), help: o.ally ? f => bless(g, u, f, k, o.ally) : undefined });
  };
  // Is it still good for something? Computer players break it off when it is not
  const use = (g, u, st) => {
    if (o.e && (shape === 'line' ? g.enemies(u, o.range).some(t => turn(angle(u, t) - st.a) < .5) : g.enemies(around(g, u, st), o.radius + 1.5).length)) return true;
    if (o.ally && g.friends(around(g, u, st), o.radius + 1).some(f => f.hp < f.maxHp * .95)) return true;
    return !!(o.self && o.self.heal && u.hp < u.maxHp * .97) || !!o.tick;
  };
  return { cd: o.cd, cost: list(o.cost ?? 40), aim: shape, range: shape === 'self' ? 0 : o.range, radius: o.radius, width: shape === 'line' ? w : undefined, lasts: s, flow: true, channel: { id, s, every, n, move: o.move || 0, heals }, nums: numsOf(o),
    cast(g, u, p, k) {
      const F = flowOf(u), i = slot(this); quit(g, u, e => e.kind === 'hold' || e.kind === 'channel', 'cancel');   // one thing at a time
      const st = F.channel = { id, i, key: this.key, name: this.name, skill: this, k, p: shape === 'self' ? u : { x: p.x, z: p.z }, a: shape === 'self' ? u.face : angle(u, p), since: g.time, until: g.time + s, next: g.time + (o.first ?? every), n: 0, total: n };
      u.order = null; u.cool = Math.max(u.cool, g.time + .12); if (o.move) u.slowed.push(st.mark = { amount: 1 - o.move, until: st.until + .3 }); bless(g, u, u, k, o.start);
      st.live = live(u, { kind: 'channel', i, use: () => use(g, u, st),
        tick() {
          if (held(g, u)) return this.stop('interrupt');
          if (u.recall || (!o.move && (u.order || u.castAt > st.since))) return this.stop('move');
          u.cool = Math.max(u.cool, g.time + .12);
          while (st.n < st.total && g.time >= st.next - 1e-6) { st.n++; st.next += every; beat(g, u, st, k); }
          if (st.n >= st.total) this.stop('done');
        },
        stop(why) {
          if (F.channel !== st) return; F.channel = null; drop(u, this); unslow(u, st.mark); st.why = why; u.cds[i] += g.time - st.since;   // the cooldown starts when it ends
          if (why === 'done' && o.end && u.alive) { const c = spot(u, st); g.fx('slam', { x: c.x, z: c.z, r: o.radius || 2, color: o.color }); for (const t of g.enemies(around(g, u, st), o.radius || 2)) strike(g, u, t, k, o.end); }
          if (o.stop) o.stop(g, u, why, st);
        } });
    },
    ai(g, u, t) { if (!o.e && !o.tick || (o.big && t.kind !== 'hero') || (u.flow && u.flow.hold)) return null; const d = dist(u, t); return shape === 'self' ? (d < o.radius * .8 ? u : null) : shape === 'line' ? (d < o.range * .85 ? t : null) : d < o.range + o.radius * .4 ? lead(u, t, 10) : null; },
    aid: heals ? (g, u, f) => !(u.flow && u.flow.hold) && f.hp < f.maxHp * (o.when ?? .5) && (shape === 'self' ? (o.ally ? dist(u, f) < o.radius : f === u) : dist(u, f) < o.range) && !heroes(g, u, o.move ? 4 : 8).length && g.time - (u.hitAt ?? -9) > 1.5 ? (shape === 'self' ? u : f) : null : undefined, ...(o.flags || {}) };   // healing: only in a quiet moment
}

// ---------------------------------------------------------------- 5. Combo
export function combo(steps, window = 3, o = {}) {
  if (steps.some(s => s.parts)) throw Error('combo() takes plain abilities as its steps'); steps = steps.map(plain);
  const id = uid(), n = steps.length, first = steps[0];
  const end = (g, u, st, i) => { st.j = 0; if (st.live) { drop(u, st.live); st.live = null; } u.cds[i] = Math.max(g.time + (o.rest ?? 1), o.cd === 'end' ? g.time + st.dur : st.cd); };
  const F = steps.map((s, j) => ({ ...s, cd: first.cd, cost: j ? zeros() : s.cost, flow: true, next: j > 0, steps: { id, n, window }, nums: j ? s.nums || [] : steps.flatMap(q => q.nums || []),
    cast(g, u, p, k) {
      const i = slot(this), st = mem(u, id); if ((st.j || 0) !== j) return false;
      const cd = u.cds[i]; if (s.cast.call(this, g, u, p, k, st) === false) return false;
      if (!j) { st.cd = cd; st.dur = cd - g.time; st.x = u.x; st.z = u.z; }   // the cooldown runs from the first step
      if (j === n - 1) return void end(g, u, st, i);
      st.j = j + 1; st.until = g.time + val(window, j + 1); u.cds[i] = g.time + (o.gap ?? .35);
      if (!st.live) st.live = live(u, { kind: 'combo', i, tick() { if (g.time > st.until) end(g, u, st, i); }, stop() { end(g, u, st, i); } });
    },
    ai(g, u, t) {   // a step that is free and about to lapse is taken anyway
      const st = seen(u, id), near = dist(u, t) < (s.range || s.radius || 3) + 1, p = s.ai ? s.ai(g, u, t, st) : near ? t : null;
      return p || (j && st && st.j === j && near && st.until - g.time < .8 ? (s.aim === 'self' ? u : { x: t.x, z: t.z }) : null);
    } }));
  return { ...F[0], parts: F, face: u => { const st = seen(u, id); return F[(st && st.j) || 0]; } };
}

// ---------------------------------------------------------------- 6. Toggle
// What it takes: mana or energy by the point, fury by the point, heat added, or percent of current health
const DRAIN = { mana: 'mana drained per second', energy: 'energy drained per second', fury: 'fury drained per second', heat: 'heat per second', blood: 'percent of health per second' };
function spend(g, u, n) {
  const R = KITS[u.champion] && KITS[u.champion].resource, kind = R ? R.kind : 'mana', F = flowOf(u);
  if (kind === 'mana' || kind === 'energy') { if (u.mana < n) return false; u.mana -= n; return true; }
  if (kind === 'fury') { if (F.fury < n) return false; F.fury -= n; return true; }
  if (kind === 'heat') { if (F.hot > g.time) return false; heat(g, u, n); return true; }
  if (kind === 'blood') { const d = u.hp * n / 100; if (u.hp - d < u.maxHp * .1) return false; u.hp -= d; return true; }
  return true;
}
export function toggle(o) {
  const id = uid(), every = o.every ?? .5, tag = 'toggle' + id, reach = u => (o.radius || u.range) + 2, cd = list(o.cd ?? 1);
  const off = { aim: 'self', range: 0, radius: o.radius, cd, cost: zeros(), flow: true, same: true, next: true, toggle: { id, drain: o.drain }, nums: [],
    cast(g, u) { const st = seen(u, id); if (!st || !st.on) return false; st.live.stop('off'); }, ai: () => null };
  const on = { aim: 'self', range: 0, radius: o.radius, cd, cost: list(o.cost ?? 0), flow: true, toggle: { id, drain: o.drain }, parts: [off], face: u => { const st = seen(u, id); return st && st.on ? off : undefined; },
    nums: [...(o.drain ? [[DRAIN.mana, one(o.drain), {}]] : []), ...numsOf(o)],
    cast(g, u, p, k) {
      const i = slot(this), st = mem(u, id); if (st.on) return false;
      st.on = { since: g.time, k }; st.next = g.time + every; u.cds[i] = g.time + (o.min ?? .5);
      if (o.buff) { const q = {}; for (const key in o.buff) q[key] = val(o.buff[key], k); u.buffs.push({ of: tag, until: g.time + 1e7, ...q }); g.stats(u); }
      if (o.radius && (o.e || o.ally)) st.zone = g.zone(u, u, { r: o.radius, delay: o.delay ?? .2, every, lasts: 1e7, follow: true, look: o.look, fire: t => strike(g, u, t, k, o.e), help: o.ally ? f => bless(g, u, f, k, o.ally) : undefined });
      else g.fx('ring', { x: u.x, z: u.z, r: 1.8, color: o.color });
      if (o.on) o.on(g, u, k);
      st.live = live(u, { kind: 'toggle', i, id,
        idle: () => !g.enemies(u, reach(u) + 3).some(t => g.visible(t) && (t.kind === 'hero' || o.farm)),   // nobody left to use it on
        tick(dt) { if (o.drain && !spend(g, u, val(o.drain, k) * dt)) return this.stop('dry'); if (o.self && g.time >= st.next) { st.next += every; bless(g, u, u, k, o.self); } },
        hit(t) {
          const a = o.attack; if (!a) return; if (a.cost && !spend(g, u, val(a.cost, k))) return this.stop('dry');
          const type = a.type || (a.ap && !a.ad ? 'magic' : 'physical'), more = a.dmg ? amount(u, a, k) : 0; if (more) g.extra(u, t, more, type);
          if (a.splash) { g.fx('splat', { x: t.x, z: t.z, r: a.splash, color: o.color || 0xffc070 }); for (const e of g.enemies({ ...u, x: t.x, z: t.z }, a.splash)) if (e !== t) g.extra(u, e, u.ad * (a.share ?? .5) + more, type); }
          if (a.slow && t.alive) g.slow(t, a.slow[0], a.slow[1]); if (a.then) a.then(g, u, t, k);
        },
        stop(why) {
          st.on = null; drop(u, this); if (o.buff) { u.buffs = u.buffs.filter(b => b.of !== tag); g.stats(u); } if (st.zone) { st.zone.end = g.time; st.zone = null; }
          u.cds[i] = Math.max(u.cds[i], g.time + hasted(u, val(cd, k))); if (o.off) o.off(g, u, why);
        } });
    },
    ai(g, u, t) { return (o.when ? o.when(g, u, t) : dist(u, t) < reach(u) && (t.kind === 'hero' || !!o.farm) && u.mana > u.maxMana * .3) ? u : null; }, ...(o.flags || {}) };
  off.like = on; return on;
}

// ---------------------------------------------------------------- 7. Other resources than mana
export const RESOURCES = {
  mana: { name: 'Mana', color: 0x4f9bff },
  energy: { name: 'Energy', color: 0xf2d24a, max: 200, regen: 10 },   // regen: a second, all in
  fury: { name: 'Fury', color: 0xe8553a, max: 100, hit: 6, hurt: 3, calm: 5, decay: 6, need: 50 },   // hit: per basic attack; hurt: per hit taken (half from troops); after calm seconds without either it falls by decay a second
  heat: { name: 'Heat', color: 0xff8a2a, max: 100, cool: 14, calm: 1.5, hot: 4, as: .5, dmg: 10, per: 4, ap: .25 },   // cool: lost a second after calm seconds without a cast; hot: seconds overheated; as and dmg + per × level + ap: what the attacks get meanwhile
  blood: { name: 'Health', color: 0xc0283c },
  none: { name: '', color: 0x8a8a96 }
};
const kindOf = u => (KITS[u.champion] && KITS[u.champion].resource) || { kind: 'mana' };
export function fury(g, u, n) { const R = kindOf(u), F = flowOf(u); if (R.kind !== 'fury') return 0; F.fury = clamp(F.fury + n, 0, R.max); if (n > 0) F.furyAt = g.time; return F.fury; }
export function heat(g, u, n) {
  const R = kindOf(u), F = flowOf(u); if (R.kind !== 'heat' || F.hot > g.time) return 0;
  F.heat = clamp(F.heat + n, 0, R.max); if (n > 0) F.heatAt = g.time;
  if (F.heat >= R.max) {   // overheated: every key is locked, the hands are not
    F.hot = g.time + R.hot; for (let i = 0; i < 4; i++) { if (!F.hold || F.hold.i !== i) u.cds[i] = Math.max(u.cds[i], F.hot); F.bench[i] = Math.max(F.bench[i] || 0, F.hot); }
    u.buffs = u.buffs.filter(b => b.of !== 'hot'); u.buffs.push({ of: 'hot', until: F.hot, as: R.as }); g.stats(u); g.fx('passive', { unit: u, color: 0xff5a2a });
  }
  return F.heat;
}
// A stronger version of a plain ability: from `need` fury on it is cast instead and spends `spend` fury. strong is a whole ability or only
// the fields that differ (cast, ai, name, text, icon, nums, aim, range, radius, width). Writing { ...skill, furious: strong } means the same.
// The choice is made inside cast(), so charges(), combo() and after() around it still count. flags: { fury: n } on any ability gives fury on cast
export function enraged(skill, strong, o = {}) {
  if (skill.parts) throw Error('enraged() takes a plain ability');
  const need = o.need ?? strong.need ?? 50, spend = o.spend ?? strong.spend ?? need, hot = u => !!u.flow && u.flow.fury >= need, show = {};
  for (const k of ['name', 'text', 'icon', 'nums', 'aim', 'range', 'radius', 'width', 'cone']) if (strong[k] !== undefined) show[k] = strong[k];
  return { ...skill, enraged: true, furious: { need, spend, show }, aid: skill.aid,
    cast(g, u, p, k, x) { if (!hot(u)) return skill.cast.call(this, g, u, p, k, x); const r = (strong.cast || skill.cast).call(this, g, u, p, k, x); if (r !== false) fury(g, u, -spend); return r; },
    ai(g, u, t, x) { const s = hot(u) && strong.ai ? strong : skill; return s.ai ? s.ai.call(this, g, u, t, x) : null; } };
}
const plain = s => s.furious && !s.enraged ? enraged(s, s.furious) : s;   // for the wrappers: what they wrap must already choose by itself
// The face the key shows while there is enough fury: the looks of the strong version, the cast of the ability itself
function rage(q) {
  if (!q.enraged) Object.assign(q, enraged({ ...q }, q.furious)); const z = q.furious, inner = q.face;
  const f = q.rage = { ...q, ...z.show, name: z.show.name, text: z.show.text, furious: undefined, face: undefined, fierce: true, like: q, need: z.need };
  q.face = u => (u.flow && u.flow.fury >= z.need ? f : inner ? inner(u) : undefined);
}
// cost means: mana, energy, heat added, or percent of current health. Fury and none cost nothing
function price(q, R) {
  if (q.priced) return; q.priced = true; if (R.kind === 'mana' || R.kind === 'energy' || !q.cost) return;
  const paid = q.cost, cast = q.cast; q.cost = zeros(); if (R.kind === 'heat') q.heat = paid; else if (R.kind === 'blood') q.blood = paid.map(n => n / 100);
  if (q.toggle && q.nums) q.nums = q.nums.filter(l => l[0] !== DRAIN.mana || DRAIN[R.kind]).map(l => l[0] === DRAIN.mana ? [DRAIN[R.kind], l[1], l[2]] : l);
  if (cast && (q.heat || q.blood || q.fury)) q.cast = function (g, u, p, k, x) {
    const hp = q.blood ? u.hp * at(q.blood, k) : 0, r = cast.call(this, g, u, p, k, x); if (r === false) return r;
    if (hp > 0) u.hp = Math.max(1, u.hp - hp); if (q.heat) heat(g, u, at(q.heat, k)); if (q.fury) fury(g, u, q.fury); return r;
  };
}

// ---------------------------------------------------------------- 8. A magazine for basic attacks
const arm = (g, u, rl, m) => {   // the last shot of the magazine is the special one
  const on = m.n === 1 && !m.until, L = rl.last || {}; if (L.crit && !!m.crit !== on) { m.crit = on; g.stats(u); }
  if (on && (L.dmg || L.ad || L.ap || L.more)) u.lunge = { n: val(L.dmg || 0, u.level) + u.ad * (L.ad || 0) + u.ap * (L.ap || 0) + u.ad * ((L.more || 1) - 1), until: g.time + 1e6 };
};
P.reload = ({ shots = 6, s = 2, last = { crit: true }, idle = 0 } = {}) => ({ reload: { shots, s, last, idle }, count: (g, u) => { const m = u.flow && u.flow.mag; return m ? (m.until > g.time ? 0 : m.n) : shots; } });
export function refill(g, u, n) {
  const rl = KITS[u.champion] && KITS[u.champion].passive.reload, m = u.flow && u.flow.mag; if (!rl || !m) return;
  if (m.until) { m.until = 0; u.cool = Math.min(u.cool, g.time); } m.n = Math.min(rl.shots, n ? m.n + n : rl.shots); arm(g, u, rl, m);
}
export { P };

// ---------------------------------------------------------------- 9. Anywhere on the map
const far = (g, u, ok) => g.heroes.filter(h => h.alive && h.team !== u.team && g.visible(h) && g.spotted(h, u.team) && ok(h)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
const ahead = (t, s) => ({ x: t.x + (t.moving ? t.vx : 0) * s * .7, z: t.z + (t.moving ? t.vz : 0) * s * .7 }), stuck = (g, t, s) => t.stunned > g.time + s || t.rooted > g.time + s;
// A shot along a line across the whole map. It flies through troops (they take the troops share) and ends at the first champion, unless through
export function snipe(o) {
  const speed = o.speed || 36, w = o.width || 1, range = o.range || 400, delay = o.delay ?? 0;
  return { cd: o.cd, cost: list(o.cost ?? 100), aim: 'map', range, width: w, global: true, nums: numsOf(o),
    cast(g, u, p, k) {
      const a = angle(u, p), fire = () => {
        if (!u.alive) return; let shot = null;
        g.shoot(u, { x: u.x + Math.cos(a) * 5, z: u.z + Math.sin(a) * 5 }, { speed, range, r: w, look: o.look, pierce: true, hit: t => {
          if (t.kind !== 'hero') return strike(g, u, t, k, o.e, o.troops ?? .5);
          strike(g, u, t, k, o.e); if (o.burst) { g.fx('slam', { x: t.x, z: t.z, r: o.burst.r, color: o.color }); for (const e of g.enemies({ ...u, x: t.x, z: t.z }, o.burst.r)) if (e !== t) strike(g, u, e, k, o.burst.e || o.e, o.burst.scale || 1); }
          if (!o.through && shot) shot.left = 0;
        } });
        shot = g.shots[g.shots.length - 1];
      };
      if (delay) { g.root(u, delay); g.later(delay, fire); } else fire(); bless(g, u, u, k, o.self);
    },
    ai: (g, u, t) => t.kind === 'hero' && t.hp < t.maxHp * (o.below ?? .4) ? lead(u, t, speed) : null,
    scout: (g, u) => { const t = far(g, u, h => h.hp < h.maxHp * (o.far ?? .3) && dist(u, h) > 12); return t ? lead(u, t, speed) : null; }, ...(o.flags || {}) };
}
// A strike on a far spot after a delay. Everything lob() knows (many, spread, ally, center …) works here too
export function shell(o) {
  const delay = o.delay ?? 1.6, s = lob({ ...o, delay, range: 999 }), good = (g, t) => stuck(g, t, delay * .5) || t.hp < t.maxHp * (o.below ?? .35) || heroes(g, { ...t, team: 1 - t.team }, o.radius + 1).length > 1;
  return { ...s, cost: list(o.cost ?? 100), aim: 'map', range: 999, global: true,
    ai: (g, u, t) => t.kind === 'hero' && good(g, t) ? (stuck(g, t, 0) ? { x: t.x, z: t.z } : ahead(t, delay)) : null, aid: undefined,
    scout: (g, u) => { const t = far(g, u, h => dist(u, h) > 12 && good(g, h)); return t ? (stuck(g, t, 0) ? { x: t.x, z: t.z } : ahead(t, delay)) : null; }, ...(o.flags || {}) };
}
// A blessing over any distance: on the friend closest to the pointer or, if none is within pick meters of it, on the weakest one anywhere
export function rescue(o) {
  const when = o.when ?? .35, mates = (g, u) => g.heroes.filter(h => h.alive && h.team === u.team && (h !== u || !o.other));
  return { cd: o.cd, cost: list(o.cost ?? 100), aim: 'map', range: 999, radius: o.radius, global: true, nums: numsOf(o),
    cast(g, u, p, k) {
      const all = mates(g, u); if (!all.length) return false;
      const f = all.filter(h => dist(h, p) < (o.pick ?? 4)).sort((a, b) => dist(a, p) - dist(b, p))[0] || all.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      g.fx('tether', { from: u, to: f, color: o.color }); g.fx('ring', { x: f.x, z: f.z, r: o.radius || 2, color: o.color }); bless(g, u, f, k, o.give); if (o.also && f !== u) bless(g, u, u, k, o.also === true ? o.give : o.also);
      if (o.e) for (const t of g.enemies({ ...u, x: f.x, z: f.z }, o.radius || 3)) strike(g, u, t, k, o.e);
    },
    ai: (g, u, t) => !o.other && t.kind === 'hero' && u.hp < u.maxHp * when ? u : null, aid: (g, u, f) => f.hp < f.maxHp * when && (f !== u || !o.other) ? f : null,
    scout: (g, u) => mates(g, u).filter(h => h.hp < h.maxHp * when && g.time - (h.hitAt ?? -9) < 3).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || null, ...(o.flags || {}) };
}
// Any other ability, freed from its range. scout(g, u) tells computer players where on the map to use it
export const anywhere = (skill, o = {}) => over(skill, (c, s) => { if (s.aim === 'self') return c; c.aim = 'map'; c.global = true; if (s.aim === 'point') c.range = 999; c.scout = o.scout || ((g, u) => { const t = far(g, u, h => h.hp < h.maxHp * (o.below ?? .35) && dist(u, h) > 12); return t ? ahead(t, o.lead ?? .5) : null; }); return c; });

// ---------------------------------------------------------------- Putting a champion together
// Called once per champion by sim.js, after the texts were read. Hands keys, icons and texts to every face of every key,
// turns cost into the resource of the champion, and hooks what needs watching into the passive, where the runes are too.
export function enroll(id, c, powers = {}) {
  KITS[id] = c; if (c.enrolled) return c; c.enrolled = true; c.passive ||= {};
  const R = c.resource = { kind: 'mana', ...RESOURCES[(c.resource && c.resource.kind) || 'mana'], ...(c.resource || {}) };
  let flowing = R.kind !== 'mana' || !!c.passive.reload;
  c.skills.forEach((s, i) => {
    s.key ||= QWER[i]; for (const q of nodes(s)) if (q.furious && !q.parts && !q.rage) rage(q);
    const all = nodes(s), L = faces(s);
    for (const q of all) { q.key = s.key; q.icon ??= s.icon; if (typeof q.cd === 'number') q.cd = flat(q.cd); if (typeof q.cost === 'number') q.cost = flat(q.cost); if (q.flow || q.fierce || q.global) flowing = true; }
    L.forEach((f, n) => { f.no = n + 1; const t = powers[s.key + (n ? n + 1 : '')]; if (t) Object.assign(f, t); });   // Q, Q2, Q3 … in the order of the faces
    for (const q of all) { const like = q.like || s; q.name ??= like.name ?? s.name; q.text ??= like.text ?? s.text; q.no ??= like.no || 1; }
    if (L.length > 1) s.faces = L; for (const q of all) price(q, R);
    if (s.forms && s.forms.swap) c.forms = s.forms;
  });
  if (!flowing) return c; c.flowing = true;
  const add = (k, f) => { const old = c.passive[k]; c.passive[k] = !old ? f : k === 'stats' ? (g, u) => [...old.call(c.passive, g, u), ...f(g, u)] : function (...a) { old.apply(this, a); f(...a); }; };
  add('start', (g, u) => {
    const F = flowOf(u); c.skills.forEach((s, i) => { if (s.free) u.ranks[i] = Math.max(1, u.ranks[i]); }); if (c.forms && c.forms.start) { F.form = 1; g.stats(u); }
    const loop = () => { if (g.over) return; pulse(g, u, c); g.later(0, loop); }; g.later(0, loop);   // once every step, for as long as the match runs
  });
  add('hit', (g, u, t, n) => { const F = u.flow; if (!F) return; for (const e of F.live.slice()) if (e.hit) e.hit(t, n); if (F.hot > g.time && t.alive) g.extra(u, t, R.dmg + R.per * u.level + u.ap * R.ap, 'magic'); });
  if (R.kind === 'fury') add('hurt', (g, u, src) => { const F = u.flow; if (F && g.time - (F.hurtAt ?? -9) > .25) { F.hurtAt = g.time; fury(g, u, src.kind === 'hero' || src.kind === 'tower' ? R.hurt : R.hurt / 2); } });
  if (R.kind !== 'mana') add('tune', (g, u) => { if (R.kind === 'energy') { u.maxMana = R.max; u.manaRegen = R.regen - 2.4 - u.level * .28; } else { u.maxMana = 1; u.manaRegen = 0; u.mana = 1; } u.mana = Math.min(u.mana, u.maxMana); });
  if (c.forms || c.passive.reload) add('stats', (g, u) => {
    const F = u.flow, out = [], sp = c.forms, f = F ? F.form : 0, own = sp && sp.stats && sp.stats[f];
    if (sp) out.push({ ...own, reach: (sp.range ? sp.range[f] - c.base.range : 0) + ((own && own.reach) || 0) }); if (F && F.mag && F.mag.crit) out.push({ crit: 1 }); return out;
  });
  return c;
}
// Dead, or back from the dead: nothing is held, nothing burns, the magazine is full
function rest(g, u, rl) {
  const F = u.flow; F.fury = 0; F.heat = 0; F.swing = u.swingAt; if (F.hot) { F.hot = 0; u.buffs = u.buffs.filter(b => b.of !== 'hot'); }
  if (F.mag) { F.mag.n = rl.shots; F.mag.until = 0; F.mag.crit = false; u.lunge = null; arm(g, u, rl, F.mag); } g.stats(u);
}
function pulse(g, u, c) {
  const F = u.flow, now = g.time, dt = clamp(now - F.at, 0, .2), R = c.resource, rl = c.passive.reload; F.at = now;
  if (!u.alive) { if (!F.dead) { F.dead = true; quit(g, u, null, 'death'); rest(g, u, rl); } return; }
  if (F.dead) { F.dead = false; rest(g, u, rl); }
  const swung = u.swingAt !== undefined && u.swingAt !== F.swing; if (swung) F.swing = u.swingAt;
  if (R.kind === 'fury') { if (swung) fury(g, u, R.hit); else if (F.fury > 0 && now - (F.furyAt ?? -99) > R.calm) F.fury = Math.max(0, F.fury - R.decay * dt); }
  else if (R.kind === 'heat') { if (F.hot) { if (now >= F.hot) { F.hot = 0; F.heat = 0; } } else if (F.heat > 0 && now - (F.heatAt ?? -99) > R.calm) F.heat = Math.max(0, F.heat - R.cool * dt); }
  if (rl) {
    if (!F.mag) arm(g, u, rl, F.mag = { n: rl.shots, until: 0, at: now }); const m = F.mag;
    if (m.until && now >= m.until) { m.until = 0; m.n = rl.shots; arm(g, u, rl, m); }   // reloaded; a shot fired in this very step counts already
    if (m.until) u.cool = Math.max(u.cool, m.until);
    else if (swung) { m.at = now; if (--m.n <= 0) { m.n = 0; m.until = now + rl.s; u.cool = Math.max(u.cool, m.until); } arm(g, u, rl, m); }
    else if (rl.idle && m.n < rl.shots && now - m.at > rl.idle) { m.n = rl.shots; arm(g, u, rl, m); }
  }
  for (const e of F.live.slice()) if (e.tick) e.tick(dt);
}

// ---------------------------------------------------------------- For the computer players (ai.js)
// The champion as u has it right now: the abilities of its form, the step of each combo, and whether it fights from afar
export function kit(c, u) { return c.flowing ? { ...c, ranged: c.forms ? u.range > 3 : c.ranged, skills: c.skills.map(s => face(u, s)) } : c; }
// Looked at before anything else in a turn of thought. True: stay as you are (a channel that needs standing still is running)
export function lull(g, u) {
  const F = u.flow, c = KITS[u.champion]; if (!F || !c || !u.alive) return false; const st = F.channel;
  if (st) {
    const sp = st.skill.channel; if (sp.move) return false;   // it walks along: think as always
    const shot = g.time - (u.hitAt ?? -9) < .7 && (heroes(g, u, 8).length > 0 || g.solids.some(t => t.alive && t.aim === u)), hp = u.hp / u.maxHp;   // somebody is hitting us
    if (g.time - st.since > sp.every * 1.5 && !st.live.use() || shot && (sp.heals || hp < .35)) st.live.stop('move'); else { u.order = null; return true; }
  }
  for (const e of F.live.slice()) if (e.kind === 'toggle' && e.idle()) g.cast(u, e.i, u);   // a toggle that burns for nobody is switched off
  if (!u.recall) c.skills.forEach((s0, i) => { const s = face(u, s0); if (s.scout && g.ready(u, i)) { const p = s.scout(g, u); if (p) g.cast(u, i, p); } });   // far abilities look over the whole map
  return false;
}

// ---------------------------------------------------------------- 11. For the interface
// hud(g, u) → {
//   keys: [ for Q W E R: { key, i, skill (the face the key holds now), name, icon, text, nums ([kind, list per rank, { ap, ad, maxHp }]),
//           face (1 … which face of the key), faces (how many it has), rank, max (ranks), learn (a point can go here),
//           aim, range (grows while charging), radius, width, cone, cost (now: mana, energy, heat, or percent of health), pays ('mana' |
//           'energy' | 'heat' | 'blood' | 'none'), dry (cannot pay), ready, left (seconds of cooldown), total (seconds of the whole
//           cooldown, for the veil), charges: null | { have, max, next (seconds to the next one), every }, recast: null | { left, until
//           (game time), step, steps }, on (toggled on), drain (a second while on), charging: null | 0..1, channeling, locked
//           (overheated), furious (the fury version shows), other: null | seconds left on the same key of the other form } ],
//   resource: { kind, name, value, max, color, mark (fury needed for the stronger versions), hot (seconds overheated) },
//   form: null | 0 | 1, forms: null | [name, name],
//   channel: null | { key, i, name, done 0..1, left, ticks, of }, hold: null | { key, i, name, done 0..1 },
//   magazine: null | { have, max, reloading (seconds left, 0 if not), s }, counter: null | number or string for the passive icon
//   (count(g, u) of the passive; P.reload brings one), passive: { name, icon, text } }
// For every champion of the game, old or new: left, total, ready, dry and cost are what main.js works out by itself today. All faces
// of a key, for the champion page: CHAMPIONS[id].skills[i].faces (absent when there is only one).
export function hud(g, u) {
  const c = KITS[u.champion]; if (!c || u.kind !== 'hero') return null;
  const F = u.flow, now = g.time, R = c.resource || { kind: 'mana', ...RESOURCES.mana }, busy = !!F && u.alive, hot = busy && F.hot > now;
  const keys = c.skills.map((s0, i) => {
    const s = face(u, s0), rank = u.ranks[i], k = Math.max(1, rank); let left = Math.max(0, u.cds[i] - now), total = hasted(u, val(s.cd, k));
    const o = { key: s0.key || QWER[i], i, skill: s, name: s.name, icon: s.icon, text: s.text, nums: s.nums || [], face: s.no || 1, faces: s0.faces ? s0.faces.length : 1, rank, max: i === 3 ? 3 : 5, learn: g.canLearn(u, i),
      aim: s.aim, range: s.range, radius: s.radius, width: s.width, cone: s.cone, cost: s.blood ? Math.round(at(s.blood, k) * 100) : s.heat ? at(s.heat, k) : at(s.cost, k), pays: s.blood ? 'blood' : s.heat ? 'heat' : R.kind === 'mana' || R.kind === 'energy' ? R.kind : 'none',
      dry: rank > 0 && u.mana < at(s.cost, k), ready: u.alive && g.ready(u, i), charges: null, recast: null, on: false, drain: 0, charging: null, channeling: false, locked: hot, furious: !!s.fierce, other: null };
    if (s.stock) { const st = s.stock.see(g, u, k), max = val(s.stock.n, k), every = hasted(u, val(s.stock.every, k)); o.charges = { have: st.n, max, next: st.n < max ? Math.max(0, st.at - now) : 0, every }; if (!st.n) { left = Math.max(left, st.at - now); total = every; } }
    const two = Array.isArray(u.again) ? u.again[i] : null, cs = s.steps && F ? F.mem.get(s.steps.id) : null;
    if (cs && cs.j && busy) o.recast = { left: Math.max(0, cs.until - now), until: cs.until, step: cs.j + 1, steps: s.steps.n }; else if (two && two.until > now && u.alive) o.recast = { left: two.until - now, until: two.until, step: 2, steps: 2 };
    if (s.toggle) { const st = busy ? F.mem.get(s.toggle.id) : null; o.on = !!(st && st.on); o.drain = s.toggle.drain ? val(s.toggle.drain, k) : 0; }
    if (s.held && busy && F.hold && F.hold.id === s.held.id) { const h = F.hold, f = clamp((now - h.since) / h.max, 0, 1); o.charging = f; o.range = mix(h.range, f); left = 0; }
    if (busy && F.channel && F.channel.i === i) { o.channeling = true; left = total = Math.max(0, u.cds[i] - F.channel.since); }
    if (s0.forms && !s0.forms.swap && F) o.other = Math.max(0, (F.bench[i] || 0) - now);
    o.left = left; o.total = total; return o;
  });
  const resource = R.kind === 'fury' ? { kind: 'fury', name: R.name, value: F ? F.fury : 0, max: R.max, color: R.color, mark: R.need, hot: 0 }
    : R.kind === 'heat' ? { kind: 'heat', name: R.name, value: hot ? R.max : F ? F.heat : 0, max: R.max, color: hot ? 0xff3a2a : R.color, mark: 0, hot: hot ? F.hot - now : 0 }
    : R.kind === 'blood' || R.kind === 'none' ? { kind: R.kind, name: R.name, value: 0, max: 0, color: R.color, mark: 0, hot: 0 } : { kind: R.kind, name: R.name, value: u.mana, max: u.maxMana, color: R.color, mark: 0, hot: 0 };
  const ch = busy && F.channel, hd = busy && F.hold, m = F && F.mag, rl = c.passive && c.passive.reload;
  return { keys, resource, form: c.forms ? (F ? F.form : c.forms.start) : null, forms: c.forms ? c.forms.names : null,
    channel: ch ? { key: ch.key, i: ch.i, name: ch.name, done: clamp((now - ch.since) / (ch.until - ch.since), 0, 1), left: Math.max(0, ch.until - now), ticks: ch.n, of: ch.total } : null,
    hold: hd ? { key: hd.key, i: hd.i, name: hd.name, done: clamp((now - hd.since) / hd.max, 0, 1) } : null,
    magazine: rl ? { have: m ? (m.until > now ? 0 : m.n) : rl.shots, max: rl.shots, reloading: m && m.until > now ? m.until - now : 0, s: rl.s } : null,
    counter: c.passive && c.passive.count ? c.passive.count(g, u) : null, passive: c.passive ? { name: c.passive.name, icon: c.passive.icon, text: c.passive.text } : null };
}
