// Emberhollow: the ledger. Rules only, like sim.js, so that it also runs headless.
// It keeps what the score table, the death recap and the results after a match are made of:
//   u.taken    all damage a champion took          u.duel    the part of it that came from champions (the sum over all
//   u.healed   health it gave back, to anybody               champions equals the sum of their u.dealt)
//   u.spent    gold that left the purse            u.hits    what hurt it lately: a short log, see tally()
// keep(Game) adds tally() and sip() to the game and lets every cast pass its name on to whatever it sets in motion,
// so that a bolt that lands two seconds later still knows which ability threw it. Nothing here changes a rule.
const WINDOW = 10, MOST = 96;   // the log reaches ten seconds back and never holds more than 96 lines

// f, called later (when a shot lands, a zone bursts, a dash arrives), runs under the name of the ability that made it
function carry(g, f) {
  const via = g.via; if (!via || typeof f !== 'function') return f;
  return function (...a) { const was = g.via; g.via = via; try { return f.apply(this, a); } finally { g.via = was; } };
}

export function keep(Game) {
  const P = Game.prototype, around = (name, make) => { P[name] = make(P[name]); };
  // ---- Who is casting what. g.via is { by, skill: 0…3 } or { by, spell: id } while an ability or a spell is being cast
  around('cast', old => function (u, i, p) { const was = this.via; this.via = { by: u, skill: i }; try { return old.call(this, u, i, p); } finally { this.via = was; } });
  around('spell', old => function (u, which, p) { const was = this.via; this.via = { by: u, spell: which }; try { return old.call(this, u, which, p); } finally { this.via = was; } });
  for (const [name, keys] of [['shoot', ['hit']], ['seek', ['hit']], ['zone', ['fire', 'help']], ['beam', ['fire']], ['dash', ['hit', 'through', 'land']]]) {
    around(name, old => function (...a) { const o = a[a.length - 1]; if (this.via && o && keys.some(k => typeof o[k] === 'function')) { const q = a[a.length - 1] = { ...o }; for (const k of keys) if (typeof o[k] === 'function') q[k] = carry(this, o[k]); } return old.apply(this, a); });
  }
  around('later', old => function (s, f) { return old.call(this, s, carry(this, f)); });
  around('sear', old => function (u, t, total, s, of, type) { old.call(this, u, t, total, s, of, type); const b = t.sears && t.sears.find(q => q.of === of && q.by === u); if (b) b.via = this.via && this.via.by === u ? this.via : null; });
  // ---- Healing and gold
  around('mend', old => function (src, t, n) { const was = t.hp; old.call(this, src, t, n); if (src && src.kind === 'hero' && t.hp > was) src.healed = (src.healed || 0) + t.hp - was; });
  for (const name of ['buy', 'sell']) around(name, old => function (u, x) { const was = u.gold, ok = old.call(this, u, x); if (ok) u.spent = (u.spent || 0) + was - u.gold; return ok; });
  // Health that comes back with a blow (lifesteal, drain): the same line as before, and it counts as healing
  P.sip = function (u, n) { const was = u.hp; u.hp = Math.min(u.maxHp, u.hp + n); if (u.hp > was) u.healed = (u.healed || 0) + u.hp - was; };

  // ---- Called by damage() for every blow that lands: n is what the blow was worth before shields
  P.tally = function (src, t, n, type, basic) {
    if (t.kind !== 'hero' || !(n > 0)) return;
    t.taken = (t.taken || 0) + n; if (src.kind === 'hero') t.duel = (t.duel || 0) + n;
    const by = src.pet || src, now = this.time; let via = this.via && this.via.by === by ? this.via : null;
    // a fire somebody lit earlier (sear) bites from update(): the bite that is due right now carries the name it was lit under
    if (!via && this.bonus && t.sears) { const b = t.sears.find(q => q.by === src && q.via && now >= q.next - .5 && now - (q.next - .5) < .05); if (b) via = b.via; }
    const label = by.kind !== 'hero' ? by.kind : src.pet ? 'pet' : via && via.spell ? 'd:' + via.spell : via ? 's:' + via.skill : basic ? 'basic' : 'fx';
    const log = t.hits ||= []; if (log.life !== t.d) { log.length = 0; log.life = t.d; }   // a new life starts a new log
    while (log.length && (now - log[0].at > WINDOW || log.length >= MOST)) log.shift();
    const kind = type === 'physical' || type === 'magic' ? type : 'true', sec = Math.floor(now), same = log.find(e => e.by === by && e.label === label && e.type === kind && e.sec === sec);
    if (same) { same.n += n; same.at = now; } else log.push({ at: now, sec, by, label, type: kind, n });   // blows of one kind within one second share a line
  };
}

// ---- Reading the ledger
export const earned = u => u.gold + (u.spent || 0);   // everything that ever came into the purse, the gold of the start included
export const towers = (g, team) => g.solids.filter(o => o.kind === 'tower' && o.team !== team && !o.alive).length;   // towers this team has brought down

// What hurt this champion in the ten seconds before `until`, the worst first. One row for each enemy champion (what its pets did
// included), one for towers, one for troops, one for each kind of beast: { by, kind, total, physical, magic, true, parts: [[label, n] × 3] }.
// A label is 's:2' (the third ability of that champion), 'd:kindle' (a spell on D or F), 'basic', 'pet', or 'fx' (passive, runes, items).
export function recap(u, until) {
  const rows = new Map();
  for (const e of u.hits || []) {
    if (until - e.at > WINDOW || e.at > until) continue;
    const key = e.by.kind === 'hero' ? e.by : e.by.kind === 'beast' ? 'beast ' + e.by.type : e.by.kind;
    let r = rows.get(key); if (!r) rows.set(key, r = { by: e.by, kind: e.by.kind, total: 0, physical: 0, magic: 0, true: 0, parts: new Map() });
    r.total += e.n; r[e.type] += e.n; r.parts.set(e.label, (r.parts.get(e.label) || 0) + e.n);
  }
  return [...rows.values()].sort((a, b) => b.total - a.total).map(r => ({ ...r, parts: [...r.parts].sort((a, b) => b[1] - a[1]).slice(0, 3) }));
}
