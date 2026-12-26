// The computer players. Mixed into the game, so "this" is the game.
import { BEASTS } from './maps.js';
import { nextBuy } from './items.js';
import { SPELLS } from './spells.js';
import { objective, rally, lure } from './goals.js';
import { kit, face, lull } from './kits2.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), at = (list, rank) => list[Math.min(rank, list.length) - 1];
let CHAMPIONS, ITEMS, LEVELS;
export function teach(game, data) { ({ CHAMPIONS, ITEMS, LEVELS } = data); Object.assign(game.prototype, brain); }

const brain = {
  // Teammates of a human player are never worse than normal, whatever the difficulty
  mind(u) { return this.player && u.team === this.player.team && this.level === LEVELS.easy ? LEVELS.normal : this.level; },
  learnAI(u) { while (u.points) { if (!([3, 0, 1, 2].some(i => (u.ranks.slice(0, 3).some((r, n) => !r && n !== i) && u.level < 4 && u.ranks[i] ? false : this.learn(u, i))) || [0, 1, 2].some(i => this.learn(u, i)))) break; } },
  // What to buy, in this order. Whoever brings Smite the Beast to a map with a jungle starts with a piece of the jungle line and takes it to its end early
  wishes(u) { const b = CHAMPIONS[u.champion].build; if (!this.map.camps.length || !u.spells.includes('smite')) return b; const [first, ...rest] = this.hunt(u); return [first, b[0], ...rest, ...b.slice(1)]; },
  // The jungle line from where the champion stands: a starter, a blade, and the finish that suits the build (mages Echoes, tanks Embers, the rest Fang)
  hunt(u) {
    const c = CHAMPIONS[u.champion], own = u.items.find(i => ITEMS[i].jungle), tier = own ? ITEMS[own].tier : 0; if (tier === 3) return [own];
    const end = c.magic ? 'Echoes' : c.role === 'Tank' || /bruiser|colossus|warden/.test(c.style) ? 'Embers' : 'Fang', blade = tier === 2 ? own : end === 'Echoes' || (end === 'Fang' && (c.ranged || c.style === 'hunter')) ? 'frostbite' : 'brawler';   // frost for those who chase, the brand for those who stand and trade
    return tier === 2 ? [own, blade + end] : [own || (c.magic ? 'kindling' : 'skinner'), blade, blade + end];
  },
  shopAI(u) {
    const list = u.wish ||= this.wishes(u).slice();
    // Armor or resistance first? Depends on who hurts more on the other side
    const a = list.indexOf('thorn', u.buildAt), b = list.indexOf('mist', u.buildAt);
    if (a >= 0 && b >= 0) { let magic = 0; for (const h of this.heroes || []) if (h.team !== u.team) magic += (h.ap > 20 || /Mage|Artillery/.test(CHAMPIONS[h.champion].role) ? 1 : -1) * (1 + h.k * .4); if (magic > 0 !== b < a) [list[a], list[b]] = [list[b], list[a]]; }
    for (let n = 0; n < 12 && u.buildAt < list.length; n++) { const goal = list[u.buildAt], id = nextBuy(u.items, goal, u.gold); if (!id || !this.buy(u, id)) break; if (id === goal) u.buildAt++; }
    if (u.coffee < 2 && u.gold > 400) this.buy(u, 'coffee');
    this.shopSight(u);   // a watchfire now and then, the glass for junglers: sight.js
  },

  strategy(team) {
    const alive = this.heroes.filter(h => h.team === team && h.alive), foes = this.heroes.filter(h => h.team !== team && h.alive), plan = { lane: null, boss: null, help: null, up: alive.length - foes.length }, old = this.plan[team] || {};
    const hit = t => t.alive && t.team === team && this.time - (t.hitAt || -99) < 3;
    plan.nexus = this.solids.find(t => t.kind === 'nexus' && hit(t)) || null;
    plan.help = this.solids.find(t => hit(t) && this.units.some(e => e.alive && e.team === 1 - team && e.kind === 'hero' && dist(e, t) < 12)) || null;
    plan.boss = objective(this, team, plan, old);   // dragons, the Bellwether, the wyrm: goals.js weighs them
    if (this.time > 480) {
      const worth = lane => { const t = this.goalOf(lane, team), front = this.front(lane, team); return (t.kind === 'nexus' ? .1 : t.hp / t.maxHp + (t.order < 1 ? .1 : t.order < 3 ? .2 : .35)) - front / this.map.routes[lane].total * .6 - (old.lane === lane ? .35 : 0); };
      plan.lane = Object.keys(this.map.lanes).sort((a, b) => worth(a) - worth(b))[0];
    }
    return plan;
  },
  goalOf(lane, team) { let best = null; for (const t of this.solids) if (t.alive && t.team !== team && (t.lane === lane || t.lane === 'core' || t.kind === 'nexus') && !(t.kind === 'crystal' && t.fell && !this.open(t))) { const v = t.lane === lane ? 10 + t.order : t.lane === 'core' ? 5 : 0; if (!best || v > best.v) best = { t, v }; } return best.t; },
  front(lane, team) { let best = 0; for (const m of this.units) if (m.alive && m.kind === 'minion' && m.team === team && m.lane === lane) { const s = m.s ?? this.map.along(lane, m.x, m.z, team).s; if (s > best) best = s; } return best; },

  // Damage u could do to t in the next two or three seconds
  threat(u, t) {
    const c = kit(CHAMPIONS[u.champion], u); let n = u.ad * u.as * 2.4 * 100 / (100 + t.armor);
    c.skills.forEach((s, i) => { if (!s.escape && !s.stealth && s.aim !== 'none' && u.ranks[i] && u.cds[i] <= this.time + .4 && u.mana >= at(s.cost, u.ranks[i])) n += ((i === 3 ? 110 + u.ranks[3] * 90 : 30 + u.ranks[i] * 32) + u.ap * .55 + u.ad * .45) * 100 / (100 + t.mr) * (s.aim === 'self' ? .6 : .75); });
    return n * (this.map.big ? 1.42 : 1);
  },
  life(h) { return h.hp + h.shields.reduce((s, x) => s + x.amount, 0); },

  thinkAI(u) {
    if (this.over) return;   // the nexus fell earlier in this very step: there is nothing left to aim for
    const now = this.time, mind = this.mind(u), c = kit(CHAMPIONS[u.champion], u), hp = u.hp / u.maxHp, plan = this.plan[u.team] || {}, big = this.map.big, brawl = this.map.brawl, back = this.base(u.team), rnd = () => this.random();
    if (c.flowing && lull(this, u)) return;   // a channel is running: stay (kits2.js)
    if (this.canShop(u)) this.shopAI(u);
    if (this.atHome(u) && !plan.nexus && !brawl && (hp < .92 || u.mana < u.maxMana * .8)) { u.order = null; return; }
    let lane = u.lane === 'jungle' ? null : u.lane; const support = c.role === 'Support';
    if (plan.lane && (u.lane !== 'top' || now > 840) && (u.lane !== 'jungle' || now > 660)) lane = plan.lane;
    if (lane && !plan.nexus && this.atHome(u) && u.spells.includes('port')) { const t = this.solids.find(o => o.alive && o.team === u.team && o.kind === 'tower' && o.lane === lane && now - (o.hitAt || -99) < 4 && dist(u, o) > 30); if (t && this.spell(u, 'port', t)) return; }   // healthy at home while a tower of the lane is under attack: Teleport there
    const all = this.heroes.filter(h => h.alive && h.team !== u.team), foes = all.filter(h => this.visible(h) && this.spotted(h, u.team)), near = foes.filter(h => dist(u, h) < 13).sort((a, b) => dist(u, a) - dist(u, b));
    const mates = this.heroes.filter(h => h.alive && h.team === u.team && h !== u), allies = mates.filter(h => dist(u, h) < 11);
    const towers = this.solids.filter(t => t.alive && t.kind === 'tower' && t.team !== u.team), mine = t => { let n = 0; for (const m of this.units) if (m.alive && m.kind === 'minion' && m.team === u.team && dist(m, t) < t.range) n++; return n; };
    const guard = p => towers.find(t => dist(p, t) < t.range + 1.4), danger = p => { const t = guard(p); return !!t && mine(t) < 2; };
    if (brawl && hp < .6 && this.relics.length && !u.dashing) { const r = this.relics.filter(q => q.at <= now + 2 && dist(u, q) < 16 && !danger(q) && !near.some(h => dist(h, q) < dist(u, q))).sort((a, b) => dist(u, a) - dist(u, b))[0]; if (r) { u.order = { type: 'move', x: r.x, z: r.z }; return; } }
    if (u.recall) { if (near.some(h => dist(u, h) < 11)) this.stopRecall(u); else return; }
    if (hp < .6 && u.coffee && u.sipping <= now && !this.atHome(u)) this.drink(u);
    const move = (x, z) => { u.order = { type: 'move', x, z }; }, step = (p, n) => { const d = dist(u, p) || 1; move(u.x + (p.x - u.x) / d * n, u.z + (p.z - u.z) / d * n); };
    const run = n => { const p = this.nav(u, back), d = dist(u, p) || 1; return { x: u.x + (p.x - u.x) / d * n, z: u.z + (p.z - u.z) / d * n }; };

    // Going nowhere for a second? Take a step to the side and look again.
    if (!u.mark || now - u.mark.t > 1) { if (u.mark && u.order && u.order.type === 'move' && dist(u, u.mark) < .3 && u.stunned < now && u.rooted < now && u.mark.busy) { u.path = null; const a = rnd() * 6.283; move(u.x + Math.cos(a) * 2, u.z + Math.sin(a) * 2); u.mark = { x: u.x, z: u.z, t: now, busy: false }; return; } u.mark = { x: u.x, z: u.z, t: now, busy: !!u.order && u.order.type === 'move' && dist(u, u.order) > 1.5 }; }

    // Sidestep what is about to land
    if (rnd() < mind.dodge) {
      for (const s of this.shots) if (s.team !== u.team && !s.homing) { const ax = u.x - s.x, az = u.z - s.z, along = ax * s.dx + az * s.dz, off = ax * s.dz - az * s.dx; if (along > 0 && along < 8.5 && Math.abs(off) < s.r + .9) { const q = off >= 0 ? 1 : -1; return move(u.x + s.dz * q * 2.8, u.z - s.dx * q * 2.8); } }
      for (const z of this.zones) if (z.team !== u.team && z.src !== u && !(z.secret && !(z.shown > now)) && !this.buried(z, u.team)) {   // a trap nobody on the team can see is not sidestepped
        if (z.beam) { const dx = Math.cos(z.a), dz = Math.sin(z.a), ax = u.x - z.x, az = u.z - z.z, along = ax * dx + az * dz, off = ax * dz - az * dx; if (along > -1 && along < z.range && Math.abs(off) < z.r + 1) { const q = off >= 0 ? 1 : -1; return move(u.x + dz * q * 3, u.z - dx * q * 3); } }
        else if (dist(u, z) < z.r + .6 && (!z.follow || hp < .5)) { const d = dist(u, z) || 1; return move(z.x + (u.x - z.x || .1) / d * (z.r + 1.8), z.z + (u.z - z.z || .1) / d * (z.r + 1.8)); }
      }
    }

    const power = h => this.life(h) * (1 + h.level * .09 + h.items.length * .06) * (h.stunned > now ? .75 : 1);
    const ours = power(u) + allies.reduce((s, h) => s + power(h) * .85, 0), theirs = near.reduce((s, h) => s + power(h) * (dist(u, h) > 10 ? .7 : 1), 0) * (near.length && danger(near[0]) ? 1.7 : 1);
    const shotAt = towers.find(t => t.aim === u);
    this.spellsAI(u, hp, near, danger, ours >= theirs * .9);

    // A teammate in trouble comes first for supports
    if (support || c.skills.some(s => s.aid)) for (const f of [...allies, u]) for (let i = 0; i < 4; i++) { const s = c.skills[i]; if (s.aid && this.ready(u, i)) { const p = s.aid(this, u, f); if (p && this.cast(u, i, p)) return; } }

    // ---- Run when weak or outnumbered, and keep running until it is safe
    const incoming = near.reduce((s, h) => s + (dist(u, h) < 9 ? this.threat(h, u) * .55 : 0), 0), weak = near[0], easy = weak && this.life(weak) < this.threat(u, weak) * .8 && dist(u, weak) < u.range + 3 && !danger(weak);
    const scared = near.length && !easy && (hp < .22 || (hp < .55 && theirs > ours * 1.35) || theirs > ours * 1.9 || (incoming > this.life(u) * 1.05 && theirs > ours * .9));
    if (scared) u.flee = now + 1.4;
    if (near.length && (scared || (u.flee > now && !easy))) {
      const chaser = near[0], d = dist(u, chaser);
      if (hp < .3 && d < 9) this.spell(u, 'heal');
      if (d < 6.5) {
        const e = c.skills.findIndex(s => s.escape);
        if (e >= 0 && hp < .6 && this.ready(u, e)) { if (this.cast(u, e, c.skills[e].back ? chaser : run(7))) return; }
        if (hp < .2 && d < 5) this.spell(u, 'skim', run(7));
        for (const i of [1, 2, 0]) { const s = c.skills[i]; if (!s.escape && this.ready(u, i) && (s.aim === 'self' || (c.ranged && d < 6) || (s.aim === 'point' && s.radius))) { if (s.aim === 'self') { if (this.cast(u, i, u)) break; } else if (!(s.range > 5 && !c.ranged && s.aim === 'line') && !(i === 1 && u.champion === 'hopper') && !(u.champion === 'webb' && i === 2) && this.tryCast(u, i, chaser)) break; } }
      }
      u.order = { type: 'move', ...back }; return;
    }
    if (shotAt && !(near[0] && this.life(near[0]) < this.threat(u, near[0]) * .7 && hp > .5)) { const cover = mine(shotAt); if (cover < 2 || hp < .5 || this.time - (u.provoke || -9) < 1.2) return step(back, 7); }
    if (hp < .2 && !near.length && this.enemies(u, 7).some(t => t.kind === 'minion')) { u.order = { type: 'move', ...back }; return; }
    const next = (u.wish || c.build)[u.buildAt], rich = next && u.gold > Math.min(this.price(u, next).cost + 60, 1500);
    if (!brawl && !near.length && !plan.nexus && now > 30 && (hp < .34 || (hp < .55 && u.mana < u.maxMana * .15) || (rich && (hp < .7 || u.mana < u.maxMana * .35 || u.gold > 3600)))) {
      if (this.enemies(u, 9).some(t => t.kind === 'minion' || t.aim === u)) u.order = { type: 'move', ...back }; else this.startRecall(u);
      return;
    }

    // ---- The base is under attack: everybody home
    if (plan.nexus && !near.length && dist(u, plan.nexus) > 12) { if (dist(u, plan.nexus) > 42 && !this.enemies(u, 9).length) this.startRecall(u); else { const n = plan.nexus; const b = this.map.base(u.team), q = Math.hypot(b.x, b.z); move(n.x - b.x / q * 4 + (u.slot - 2) * 1.1, n.z - b.z / q * 4 + (u.slot - 2) * 1.1); } return; }

    // ---- Fight
    const kill = h => this.life(h) < this.threat(u, h) + allies.reduce((s, a) => s + (dist(a, h) < a.range + 3 ? this.threat(a, h) * .6 : 0), 0);
    const dive = h => { const t = guard(h); return t && hp > .6 && this.life(h) < this.threat(u, h) * .75 && dist(u, h) < u.range + 3 && u.hp > t.ad * 4; };
    const value = h => h.hp / h.maxHp + dist(u, h) * .06 - (kill(h) ? .5 : 0) - (h.stunned > now ? .15 : 0) - (allies.some(a => a.victim === h && now - (a.provoke || -9) < 1.5) ? .2 : 0) + (CHAMPIONS[h.champion].role === 'Tank' ? .15 : 0) - (h === u.prey ? .1 : 0);
    const prey = near.filter(h => !danger(h) || dive(h)).sort((a, b) => value(a) - value(b))[0]; u.prey = prey;
    if (prey) {
      const d = dist(u, prey), deadly = kill(prey), brave = deadly || ours > theirs * (c.ranged ? .8 : .85), finish = deadly && hp > .28 && theirs < ours * 1.7;
      if (u.mana > u.maxMana * .25 || deadly) for (const i of [3, 2, 1, 0]) {
        const s = c.skills[i]; if (s.escape) continue; const jump = s.jump || !c.ranged && (s.aim === 'line' && s.range > 4.4 || (s.aim === 'point' && !s.lasts && /Hop|Walk|Link|Prun|Coll/.test(s.name)));
        if ((jump ? brave && !(danger(prey) && !dive(prey)) : brave || (c.ranged && i < 3)) && this.tryCast(u, i, prey)) return;
      }
      if (support) { const e = c.skills.findIndex(s => s.escape && s.aim === 'self'); if (e >= 0 && brave && allies.length && d > 6 && this.ready(u, e) && u.mana > u.maxMana * .5) this.cast(u, e, u); }
      if (brave && d < (finish ? 12 : c.ranged ? u.range + 3 : 8)) {
        // Between two shots, ranged champions step back from danger or forward after prey
        const close = near.find(h => dist(u, h) < (h.range < 3 ? 4.2 : 3));
        if (c.ranged && u.cool > now + .18 && mind.dodge > 0) {
          if (close && !finish) { const p = run(3), a = Math.atan2(u.z - close.z, u.x - close.x); return move(u.x + (p.x - u.x) * .4 + Math.cos(a) * 1.6, u.z + (p.z - u.z) * .4 + Math.sin(a) * 1.6); }
          if (d < u.range - 1.4 && !finish) { const a = Math.atan2(u.z - prey.z, u.x - prey.x) + (u.id % 2 ? .7 : -.7); return move(u.x + Math.cos(a) * 1.4, u.z + Math.sin(a) * 1.4); }
        }
        u.order = { type: 'attack', target: prey }; return;
      }
    }

    // ---- Help: a teammate fights close by, and together we would be stronger
    if (hp > .5 && now > 100 && !near.length) {
      const reach = u.lane === 'jungle' || now > 480 ? 42 : u.lane === 'mid' || support ? 24 : 16;
      const f = mates.filter(h => now - h.lastFight < 1.6 && dist(u, h) < reach && h.hp > h.maxHp * .2).sort((a, b) => dist(u, a) - dist(u, b))[0];
      if (f) { const e = foes.filter(h => dist(h, f) < 11 && !danger(h)); if (e.length && power(u) + power(f) + mates.filter(h => h !== f && dist(h, f) < 10).reduce((s, h) => s + power(h), 0) > e.reduce((s, h) => s + power(h), 0) * 1.05) return move(e[0].x, e[0].z); }
    }

    if (this.wardAI(u, { near, hp, danger, plan })) return;   // lanterns, watchfires, the glass, and breaking enemy lanterns: sight.js
    if (big) {
      if (plan.help && dist(u, plan.help) > 9 && dist(u, plan.help) < (now > 480 ? 55 : 32) && theirs <= ours) return move(plan.help.x + (back.x - plan.help.x) * .03, plan.help.z + (back.z - plan.help.z) * .03);
      if (plan.boss && hp > .5 && rally(this, u, c, plan, mates)) return;
      const t = (u.lane === 'jungle' || (u.lane === 'mid' && now > 170)) && hp > .55 && u.level > 2 && this.lonely(u, foes, u.lane === 'jungle' ? 46 : 28); if (t) return move(t.x, t.z);
      if (!lane) { if (this.jungleAI(u, c, hp)) return; lane = 'mid'; }
    }

    // ---- Lane: last hits, a poke at the enemy, then push together with the troops
    lane ||= 'mid'; const total = this.map.routes[lane].total, goal = this.goalOf(lane, u.team), cover = goal.kind === 'tower' ? mine(goal) : 9, core = this.map.core(1 - u.team);
    const minions = this.enemies(u, 10).filter(t => t.kind === 'minion' && !danger(t)), carry = support && mates.some(h => dist(u, h) < 9 && CHAMPIONS[h.champion].role !== 'Support');
    const last = minions.filter(m => m.hp < u.ad * 100 / (100 + m.armor) * 1.12 + (dist(u, m) > u.range ? 12 : 0)).sort((a, b) => dist(u, a) - dist(u, b))[0];
    if (last && !carry) { u.order = { type: 'attack', target: last }; return; }
    const poke = near.find(h => dist(u, h) < u.range + h.r && !danger(u)); if (poke && c.ranged && u.cool <= now + .1 && ours > theirs * .6) { u.order = { type: 'attack', target: poke }; return; }
    if (minions.length >= 3 && u.mana > u.maxMana * .55 && u.level > 2) { const m = minions.slice().sort((a, b) => minions.filter(o => dist(o, b) < 2.4).length - minions.filter(o => dist(o, a) < 2.4).length)[0]; for (const i of [0, 2, 1]) if (!c.skills[i].escape && !c.skills[i].stealth && !c.skills[i].aid && this.tryCast(u, i, m)) return; }
    if (dist(u, goal) < 13 && cover >= 2 && this.open(goal) && theirs < ours * 1.3) { u.order = { type: 'attack', target: goal }; return; }
    const front = Math.max(this.front(lane, u.team), total * (big ? .36 : .3)), gs = this.map.along(lane, goal.x, goal.z, u.team).s;
    let s = Math.min(front, cover >= 2 ? 999 : gs - (goal.range || 4) - 2.5);
    // Alone and with enemies missing from the map, do not walk deep into their half
    if (big && now > 180 && all.length - foes.length >= 2 && allies.length < 2 && all.length > 2) s = Math.min(s, Math.max(total * .5, front - 2));
    if (minions.length && this.random() < .85 && !(carry && rnd() < .5)) { const m = minions.sort((a, b) => dist(u, a) - dist(u, b))[0], safe = !near.some(h => dist(h, m) < h.range + 1) || ours > theirs; if (safe && dist(u, m) < u.range + 3) { u.order = { type: 'attack', target: m }; return; } }
    if (goal.lane === 'core' && s > total - 30 && ours >= theirs) { move(core.x + (goal.x - core.x) * 2, core.z + (goal.z - core.z) * 2); return; }
    const p = this.map.spot(lane, s - (c.ranged ? 3.2 : .6) - (carry ? 1 : 0), u.team), wide = big ? 2.4 : 5.5;
    // Never freeze: keep pacing around the good spot, as real players do
    const w = now * .8 + u.id * 1.7, spot = { x: p.x + Math.cos(w) * 1.3, z: p.z + (big ? (u.slot % 2 ? 1 : -1) * 1.2 : (u.slot - (this.map.team - 1) / 2) * (brawl ? 2.2 : 2.8)) + Math.sin(w * .9) * wide * .6 }; move(spot.x, spot.z);
  },
  // The spells on D and F. Blink and Rally are cast where the champion runs, Teleport where it leaves the base; the others are decided here.
  // Bulwark when low in a fight, Kindle on someone who would die from it, Smite to finish a beast (bosses first, and champions too with a jungle blade), a Snowball to get at somebody
  spellsAI(u, hp, near, danger, strong) {
    const now = this.time, has = id => { const i = u.spells.indexOf(id); return i >= 0 && u.cds2[i] <= now; }, fight = now - u.lastFight < 2.5, foe = near[0];
    if (hp < .35 && foe && fight && has('bulwark')) this.spell(u, 'bulwark');
    if (foe && has('kindle')) { const n = SPELLS.kindle.n(u), t = near.find(h => dist(u, h) < 6 + h.r && this.life(h) < n * .95 + (fight && u.victim === h ? this.threat(u, h) * .4 : 0) && !(dist(u, h) < u.range + h.r && this.life(h) < u.ad * .6)); if (t) this.spell(u, 'kindle', t); }
    if (has('smite')) {
      const S = SPELLS.smite, close = t => dist(u, t) < S.range + t.r - .3, fought = this.units.some(b => b.alive && b.boss && (b.aim || b.hp < b.maxHp));   // a boss somebody is fighting: Smite waits for it
      const b = this.units.filter(t => t.alive && t.kind === 'beast' && close(t) && t.hp <= S.n(u, t) && (t.boss || !fought)).sort((a, c) => c.maxHp - a.maxHp)[0];
      if (b) this.spell(u, 'smite', b); else if (u.fx.smite && foe && fight && close(foe) && !fought && this.spotted(foe, u.team)) this.spell(u, 'smite', foe);
    }
    if (u.spells.includes('snowball')) {
      const S = SPELLS.snowball, d = foe ? dist(u, foe) : 99;
      if (S.again(this, u)) { if (strong && hp > .45 && !danger(u.snow.t)) this.spell(u, 'snowball'); }
      else if (has('snowball') && strong && hp > .5 && d > 4 && d < 11 && !danger(foe)) { const s = d / 14, miss = this.mind(u).aim * d / 9; this.spell(u, 'snowball', { x: foe.x + (foe.moving ? foe.vx * s : 0) * .8 + (this.random() - .5) * 2 * miss, z: foe.z + (foe.moving ? foe.vz * s : 0) * .8 + (this.random() - .5) * 2 * miss }); }
    }
  },
  // Looked at on every tick, because a stunned champion does not think: Break Free when held for a while with an enemy close
  reflexAI(u) {
    const i = u.spells.indexOf('cleanse'), now = this.time; if (i < 0 || u.cds2[i] > now || (u.ice || 0) > now || (u.veiled || 0) > now) return;
    const held = Math.max(u.stunned, u.frog || 0, u.scared ? u.scared.until : 0, u.lured ? u.lured.until : 0, u.taunted ? u.taunted.until : 0) - now;
    if (held > .7 && this.heroes.some(h => h.alive && h.team !== u.team && dist(u, h) < 9)) this.spell(u, 'cleanse');
  },
  wander(u, p, r) { const a = this.time * .5 + u.id * 1.4; u.order = { type: 'move', x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }; },

  lonely(u, foes, reach) { return foes.filter(h => dist(u, h) < reach && this.friends({ ...h, team: u.team }, 11).length && h.hp < h.maxHp * (u.lane === 'jungle' ? .9 : .7) && !this.solids.some(o => o.alive && o.kind === 'tower' && o.team !== u.team && dist(o, h) < o.range + 1)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; },
  jungleAI(u, c, hp) {
    const beast = this.enemies(u, 7).filter(t => t.kind === 'beast' && t.aim && !BEASTS[t.type].boss).sort((a, b) => a.hp - b.hp)[0];
    if (beast && hp > .3) { if (u.mana > u.maxMana * .2) for (const i of [1, 0, 2]) if (!c.skills[i].escape && !c.skills[i].stealth && this.tryCast(u, i, beast)) return true; u.order = { type: 'attack', target: beast }; return true; }
    const camp = this.camps.filter(k => k.alive && !BEASTS[k.type].boss && (this.map.half(k, u.team) > -3 || (u.level > 7 && hp > .8))).sort((a, b) => lure(this, u, a) - lure(this, u, b))[0];
    if (camp && hp > .4) { const b = this.units.find(t => t.alive && t.camp === camp); if (b) { u.order = dist(u, b) < 9 ? { type: 'attack', target: b } : { type: 'move', x: b.x, z: b.z }; return true; } }
    if (hp <= .45) { this.startRecall(u); return true; }
    return false;   // nothing to hunt: help in the middle
  },

  tryCast(u, i, t) {
    if (!this.ready(u, i)) return false; const s = face(u, CHAMPIONS[u.champion].skills[i]), p = s.ai && s.ai(this, u, t); if (!p) return false;
    const miss = this.mind(u).aim * dist(u, t) / 9 * (t.stunned > this.time || t.rooted > this.time ? .2 : 1);
    return this.cast(u, i, { x: p.x + (this.random() - .5) * 2 * miss, z: p.z + (this.random() - .5) * 2 * miss });
  }
};
