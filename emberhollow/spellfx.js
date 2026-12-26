// The look of every single ability, on top of what a cast, a shot and a zone show anyway (main.js). The tables live in fx/, one
// file per group of champions:
//
//   export const TOP = {
//     aldric: {
//       'Oath Sweep': {                 // the English name of the ability (of the face that is cast: 'Back Sweep', 'Overhead' …)
//         cast(c) { … },                // when it is cast: c.u the caster, c.x c.z the point aimed at, c.a the angle toward it, c.d the distance
//         hit(c) { … },                 // each time it hurts somebody: c.t the victim, c.amount; c.x c.z where the victim stands
//         zone(c) { … },                // a zone of the ability appears: c.zone (x, z, r, at: when it goes off, lasts, look)
//         burst(c) { … },               // that zone goes off (or strikes again)
//         fade(c) { … } },              // that zone ends
//       on(c) { … } } }                 // any other event that names the champion as e.unit (passive, mark, parry, stasis, revive …): c.e
//
// Every handler gets c = { e (the event), u (the champion), x, z, a, d, t, amount, zone, th: [color, second color, glyphs] of the
// champion's theme, mine (it is the player's own champion), k (rank of the key), now, magic (the effects of magic.js), game, me,
// sees(unit), shake(n, where), star(x, y, z, color, size), spray(x, y, z, dx, dz, color, n, speed), burst(x, y, z, color, n, speed, up, size),
// float(x, z, text, color, size), sound(name, where), views (unit id -> figure) }. A handler draws; it never changes the rules.
// Nothing is drawn for what the player's team cannot see. A handler that throws is switched off and named in the console once.
import { TOP } from './fx/top.js';
import { JUNGLE } from './fx/jungle.js';
import { MID } from './fx/mid.js';
import { CARRY } from './fx/carry.js';
import { SUPPORT } from './fx/support.js';
import { FIRST } from './fx/first.js';
import { OLDER } from './fx/older.js';
export const LOOKS = { ...TOP, ...JUNGLE, ...MID, ...CARRY, ...SUPPORT, ...FIRST, ...OLDER };
const broken = new Set();
export function spellFx(e, C) {
  let u = null, name = null, kind = e.type, x, z, t = null;
  if (kind === 'cast') { u = e.unit; name = e.name; x = e.x; z = e.z; }
  else if (kind === 'hurt') { if (!e.via) return; u = e.src.pet || e.src; name = e.via; kind = 'hit'; t = e.unit; x = t.x; z = t.z; }
  else if (kind === 'zone' || kind === 'burst' || kind === 'fade') { const q = e.zone; if (!q || !q.src) return; u = q.src.pet || q.src; name = q.via; x = q.x; z = q.z; if (!name) kind = 'on'; }
  else { u = e.unit; kind = 'on'; if (u) { x = e.x ?? u.x; z = e.z ?? u.z; } }
  const T = u && u.champion && LOOKS[u.champion]; if (!T) return;
  const f = kind === 'on' ? T.on : T[name] && T[name][kind]; if (!f) return;
  const id = u.champion + ' ' + (name || 'on') + ' ' + kind; if (broken.has(id)) return;
  const seen = kind === 'hit' ? C.sees(t) : e.zone ? e.zone.team === 0 || C.sees(u) || Math.hypot(x - C.me?.x, z - C.me?.z) < 16 : C.sees(u); if (!seen) return;
  const i = e.i ?? -1;
  try { f({ ...C, e, u, x, z, t, a: Math.atan2(z - u.z, x - u.x), d: Math.hypot(x - u.x, z - u.z), amount: e.amount, zone: e.zone, th: C.themeOf(u), mine: u === C.me, k: i >= 0 ? u.ranks[i] : 0, now: C.game.time }); }
  catch (err) { broken.add(id); console.error('spellfx ' + id + ': ' + err.message); }
}
