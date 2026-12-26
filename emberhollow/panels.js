// Emberhollow: the panels around a match. main.js lends what they need (`my`), sim.js and ledger.js say what happened.
//   the loading screen · the score table (Tab) · the kill feed · the death screen with its recap · the target panel ·
//   the results after a match · and small things: the recall bar, ally portraits, team gold in the top bar, ability tooltips.
// Every sentence goes through t(); the Chinese is in words.js. The styles are the last block of arena.css.
import { CHAMPIONS, ITEMS, SPELLS } from './sim.js';
import { RUNES } from './runes.js';
import { BEASTS } from './maps.js';
import { MESHES } from './mesh.js';
import { t, lang } from './lang.js';
import { recap, earned, towers } from './ledger.js';

const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sleep = ms => new Promise(done => setTimeout(done, ms));
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const text = (e, v) => { if (e.textContent !== v) e.textContent = v; };
// Numbers the way the genre writes them: 12,345 in a purse, 12.3k for a whole team, 07:05 on the clock
export const num = n => Math.round(n).toLocaleString('en'), kilo = n => n < 1000 ? String(Math.floor(n)) : `${(Math.floor(n / 100) / 10).toFixed(1)}k`, clock = s => `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60 | 0).padStart(2, '0')}`;

// Small marks, drawn here so that no picture file is needed: 24 by 24, filled with the color of the text around them
const SHAPES = {
  sword: 'M17.500 2H22v4.500L11.300 17.200l-4.500-4.500zM4.300 12.200l2-2 7.500 7.500-2 2zM6.900 15.300l1.800 1.800-3.400 3.400a1.270 1.270 0 0 1-1.800-1.800z',
  tower: 'M6 3h3v2h2V3h2v2h2V3h3v5l-2 2v8h2v3H6v-3h2v-8L6 8z',
  beast: 'M2.500 2.500c.4 3.300 2 5.300 4.600 6.200C8.500 7.600 10.200 7 12 7s3.500.6 4.900 1.700c2.600-.9 4.200-2.900 4.600-6.200 2 4.200 1.200 8-1.700 10.500L18 18.500 15 21.500h-6l-3-3-1.800-5.500C1.300 10.500.5 6.700 2.500 2.500zM7.600 11.600l3.200 1.900-3.200 1.300zm8.800 0v3.200l-3.200-1.300zM10.300 18h3.400l-.7 1.300h-2z',
  drop: 'M12 2.500c3 4.200 6 7.600 6 11.300a6 6 0 0 1-12 0c0-3.700 3-7.100 6-11.300z',
  star: 'M12 2l2.300 7.700L22 12l-7.700 2.300L12 22l-2.300-7.700L2 12l7.700-2.300z',
  skull: 'M12 3a8 8 0 0 0-5 14.200V20h2.500v-2H11v2h2v-2h1.500v2H17v-2.800A8 8 0 0 0 12 3zM9 10.400a1.900 1.900 0 1 1 0 3.800 1.900 1.900 0 0 1 0-3.800zm6 0a1.900 1.900 0 1 1 0 3.800 1.900 1.900 0 0 1 0-3.800z',
  crown: 'M3 8l4.500 4L12 5l4.500 7L21 8l-2 10H5z',
  shield: 'M12 2.500l7.500 3v5.500c0 5-3.200 8.600-7.500 10.500-4.300-1.900-7.500-5.500-7.500-10.500V5.500z',
  gem: 'M12 2l6.500 8.500L12 22 5.500 10.500z',
  chart: 'M3 21V11h4.500v10zM9.800 21V3h4.500v18zM16.500 21v-7H21v7z'
};
const icon = (name, cls = '') => { const i = el('i', `ico ${name} ${cls}`.trim()); i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${SHAPES[name]}"/></svg>`; return i; };

const TIPS = ['Only the last hit on an enemy troop pays gold.', 'Towers shoot troops first. Go in behind your own troops.', 'A champion who falls hands gold to the other side. Step back in time.', 'Parts you already own lower the price of what they are made into.', 'Click or tap a champion, a troop or a tower to see its numbers.', 'After you fall, the death recap shows who hurt you and with what.'];
const KEY_TIPS = ['Hold Tab to see how both teams are doing.', 'Low on health? Press B somewhere safe to go home.'], BIG_TIPS = ['A broken lane crystal sends super troops down that lane.', 'The dragon makes the whole team stronger for good.'];
const MULTI = ['', '', 'Double kill!', 'Triple kill!', 'Quadruple kill!', 'All five of them!'], TROOPS = { melee: 'Melee troop', caster: 'Caster troop', cannon: 'Cannon troop', super: 'Super troop' };

// my, lent by main.js: { game, me, armed, paused, flow (all five read anew each time; flow is hud(game, me) of kits2.js), mobile, views, sees(unit), under(x, y, any), pool(unit) (what it pays with: { kind, value, max, hot }), faceStyle(id), iconStyle(n),
//   itemStyle(id), artOf(ability), styled(tag, css, class), numbers(ability, rank, unit), menu(), leave() }
export function panels(my) {
  const hudBox = $('#hud'), need = (id, tag = 'div', home = hudBox) => { let e = document.getElementById(id); if (!e) { e = el(tag); e.id = id; home.append(e); } return e; };
  const side = u => u.team === 0 ? 'blue' : u.team === 1 ? 'red' : 'wild', face = (h, cls = '') => my.styled('i', my.faceStyle(h.champion), cls);
  const tile = (s, cls = '') => { const i = my.styled('i', my.iconStyle(s.icon), cls); i.title = t(s.name); return i; };
  const badge = (kind, team) => { const b = icon({ tower: 'tower', minion: 'shield', beast: 'beast', crystal: 'gem', nexus: 'gem', fountain: 'drop' }[kind] || 'shield', `badge ${side({ team })}`); return b; };
  const named = (h, box) => { if (h === my.me) box.append(el('b', '', t('You')), ' · '); box.append(t(h.name)); return box; };

  // ---------------------------------------------------------------- The loading screen
  // Both teams as cards while the land and the figures are made. begin() in main.js reports every real step: to(share, hero)
  // after the land and after each figure, meshes() for the champions that load a file (mesh.js), done() when the picture is ready.
  function loading(g) {
    reset();
    const box = need('loading', 'section', document.body), cards = new Map(), rows = el('div', 'ld-rows'), head = el('header'), foot = el('footer'), bar = el('i'), track = el('div', 'ld-bar'), pct = el('b', '', '0%');
    box.textContent = ''; box.className = ''; box.hidden = false; box.style.setProperty('--n', g.map.team); box.setAttribute('aria-label', t('Loading…'));
    const card = h => {
      const c = CHAMPIONS[h.champion], a = el('article', `ld-card${h.human ? ' me' : ''}`), pic = el('div', 'ld-face'), kit = el('div', 'ld-kit');
      pic.append(face(h)); for (const id of h.spells) kit.append(tile(SPELLS[id])); kit.append(tile(RUNES[h.page.key], 'key'));
      a.append(pic, el('h3', '', t(c.name)), el('p', '', t(c.title)), kit); if (h.human) a.append(el('u', '', t('You'))); cards.set(h, a); return a;
    };
    for (const team of [0, 1]) { const row = el('div', `ld-team ${team ? 'red' : 'blue'}`); row.append(...g.heroes.filter(h => h.team === team).map(card)); rows.append(row); if (!team) { const v = el('div', 'ld-versus'); v.append(icon('sword'), icon('sword', 'flip')); rows.append(v); } }
    const tips = [...TIPS, ...(my.mobile ? [] : KEY_TIPS), ...(g.map.big ? BIG_TIPS : [])];
    head.append(el('i', 'crest'), el('h2', '', t(g.map.name))); track.append(bar); foot.append(track, pct, el('p', 'ld-tip', t('Tip: {s}', { s: t(tips[Math.random() * tips.length | 0]) }))); box.append(head, rows, foot);
    // the bar glides to wherever the work has got to; while a step gives no news of itself (toward) it creeps on
    let goal = 0, shown = 0, creep = 0, live = true, last = performance.now();
    const paint = now => { if (!live) return; const dt = Math.min(.1, (now - last) / 1000); last = now; if (creep > goal) goal += (creep - goal) * Math.min(1, dt * .9); shown += (goal - shown) * Math.min(1, dt * 12); bar.style.transform = `scaleX(${shown})`; text(pct, `${Math.round(shown * 100)}%`); requestAnimationFrame(paint); };
    requestAnimationFrame(paint);
    return {
      to(k, h) { goal = Math.max(goal, k); creep = 0; if (h) cards.get(h)?.classList.add('in'); },
      toward(k) { creep = k; },
      // champions drawn from a file: wait until the file has taken the place of the built figure, but not for ever
      async meshes(list, share = .1, limit = 6000) { const due = list.filter(v => v && MESHES.includes(v.id)), from = goal, until = performance.now() + limit; while (due.some(v => !v.mesh) && performance.now() < until) { goal = Math.max(goal, from + share * due.filter(v => v.mesh).length / due.length); await sleep(40); } goal = Math.max(goal, from + share); },
      async done() { goal = 1; creep = 0; for (const a of cards.values()) a.classList.add('in'); await sleep(260); live = false; bar.style.transform = 'scaleX(1)'; text(pct, '100%'); box.classList.add('out'); setTimeout(() => { if (box.classList.contains('out')) { box.hidden = true; box.textContent = ''; } }, 450); }
    };
  }

  // ---------------------------------------------------------------- The kill feed
  // At most four lines at the side; each fades after seven seconds. A kill is portraits: helpers small, the killer, a sword, the fallen.
  const feed = need('feed');
  function line(team, mine) { const p = el('div', `kf ${team ? 'r' : 'b'}${mine ? ' mine' : ''}`); feed.append(p); while (feed.children.length > 4) feed.firstChild.remove(); setTimeout(() => p.classList.add('gone'), 6600); setTimeout(() => p.remove(), 7200); return p; }
  const mug = (h, cls = '') => face(h, `kf-face ${side(h)} ${cls}`.trim()), note = (p, mark, words) => { const q = el('div', 'kf-note'); q.append(icon(mark), words); p.append(q); };
  function kill({ killer, by, victim, first, multi, assists = [], ended = 0 }) {
    const me = my.me, p = line(killer ? killer.team : 1 - victim.team, killer === me || victim === me || assists.includes(me)), row = el('div', 'kf-row');
    if (killer) row.append(...assists.slice(0, 4).map(h => mug(h, 'aid')), mug(killer)); else row.append(badge(by ? by.kind : 'minion', 1 - victim.team));
    row.append(icon('sword'), mug(victim, 'lost')); p.append(row); p.setAttribute('aria-label', `${killer ? t(killer.name) : ''}${t(' defeated ')}${t(victim.name)}`);
    if (killer && first) note(p, 'drop', t('First blood!')); if (killer && multi > 1) note(p, 'star', t(MULTI[Math.min(5, multi)])); if (killer && ended >= 3) note(p, 'skull', t('Shut down!'));
  }
  function razed({ unit, src }) { const p = line(1 - unit.team, false), row = el('div', 'kf-row'); if (src && src.kind === 'hero') row.append(mug(src)); row.append(badge('tower', unit.team), el('span', '', t('Tower destroyed'))); p.append(row); }
  function slain({ team, name, src }) { const p = line(team, src === my.me), row = el('div', 'kf-row'); if (src && src.kind === 'hero') row.append(mug(src)); row.append(badge('beast', 2), el('span', '', t('{n} slain', { n: t(name) }))); p.append(row); }

  // ---------------------------------------------------------------- The score table (Tab; on a phone the button beside the menu)
  const board = $('#table');
  // DRAGONS: how many dragons a team has slain belongs in the header, beside kills, towers and gold. Whoever builds the dragons fills this in.
  const dragons = (g, team) => { const S = g.goals && g.goals.side && g.goals.side[team]; return S ? String(S.list.length) + (S.heart ? ' ♥' : '') : '–'; };   // goals.js keeps the dragons of each side, and its Heart
  const stat = (mark, cls, name) => { const s = el('span', `sb-stat ${cls}`); s.title = t(name); s.append(mark === 'coin' ? el('i', 'coin') : icon(mark), el('b')); return s; };
  function scoreboard() {
    const g = my.game, head = el('header', 'sb-head'), cols = el('div', 'sb-cols sb-grid'); board.textContent = ''; board.className = 'panel board'; board.stamp = lang();
    for (const team of [0, 1]) {
      const d = el('div', `sb-side ${team ? 'red' : 'blue'}`), drakes = stat('beast', 'sb-drakes', 'Dragons'); drakes.dataset.slot = 'dragons';
      d.append(el('h3', '', t(team ? 'Red team' : 'Blue team')), stat('sword', 'sb-kills', 'Kills'), stat('tower', 'sb-towers', 'Towers'), stat('coin', 'sb-gold', 'Team gold'), drakes); head.append(d); if (!team) head.append(el('time', 'sb-clock'));
    }
    cols.append(el('span'), el('span', '', t('Champion')), el('span', '', t('Spells and rune')), el('span', '', 'K / D / A'), el('span', '', my.game.heroes.some(h => h.trinket) ? `${t('Troops')} · ${t('Vision')}` : t('Troops')), el('span', '', t('Gold')), el('span', '', t('Items'))); board.append(head, cols);
    for (const team of [0, 1]) {
      const list = el('div', `sb-team ${team ? 'red' : 'blue'}`);
      for (const h of g.heroes.filter(h => h.team === team)) {
        const r = el('div', `sb-row sb-grid${h === my.me ? ' me' : ''}`), pic = el('span', 'sb-face'), kit = el('span', 'sb-kit'); r.hero = h;
        pic.append(face(h), el('u'), el('b')); for (const id of h.spells) kit.append(tile(SPELLS[id])); kit.append(tile(RUNES[h.page.key], 'key'));
        r.append(pic, named(h, el('span', 'sb-name')), kit, el('span', 'sb-kda'), el('span', 'sb-cs'), el('span', 'sb-gold'), el('span', 'sb-items')); list.append(r);
      }
      board.append(list);
    }
    board.hidden = false; refresh();
  }
  function refresh() {   // the numbers of the open table, a few times a second
    const g = my.game; if (board.hidden || !board.classList.contains('board')) return; if (board.stamp !== lang()) return scoreboard();
    text(board.querySelector('.sb-clock'), clock(g.time));
    board.querySelectorAll('.sb-side').forEach((d, team) => { text(d.querySelector('.sb-kills b'), String(g.kills[team])); text(d.querySelector('.sb-towers b'), String(towers(g, team))); text(d.querySelector('.sb-gold b'), kilo(g.heroes.reduce((n, h) => n + (h.team === team ? earned(h) : 0), 0))); text(d.querySelector('.sb-drakes b'), dragons(g, team)); });
    for (const r of board.querySelectorAll('.sb-row')) {
      const h = r.hero, c = r.children, bag = h.items.join(); r.classList.toggle('out', !h.alive);
      text(c[0].children[1], String(h.level)); text(c[0].children[2], h.alive ? '' : String(Math.max(1, Math.ceil(h.respawn - g.time)))); text(c[3], `${h.k} / ${h.d} / ${h.a}`); text(c[4], h.trinket ? `${h.cs} · ${Math.round(h.vision || 0)}` : String(h.cs));   // where lanterns are set (sight.js), the vision score stands beside the troops text(c[5], num(Math.floor(earned(h))));
      if (r.bag !== bag) { r.bag = bag; c[6].textContent = ''; for (let i = 0; i < 6; i++) { const id = h.items[i], s = el('i'); if (id) { s.style.cssText = my.itemStyle(id); s.title = t(ITEMS[id].name); } c[6].append(s); } }
    }
  }
  const peek = need('scores', 'button'); peek.className = 'touch'; peek.setAttribute('aria-label', t('Scores')); peek.append(icon('chart'));
  peek.onclick = () => { if (!my.me || my.game.over) return; if (board.hidden) scoreboard(); else board.hidden = true; };
  board.addEventListener('click', () => { if (my.mobile && board.classList.contains('board')) board.hidden = true; });

  // ---------------------------------------------------------------- The results after a match
  // Bars are as long as the share of the best in the match; the crown goes to the one of the winning side who did most
  function results(title, verdict) {
    const g = my.game, win = g.over ? g.over.winner : 0, COLS = [['Damage to champions', h => h.dealt, 'dealt'], ['Damage taken', h => h.taken || 0, 'taken'], ['Healing', h => h.healed || 0, 'healed'], ['Gold', h => Math.floor(earned(h)), 'gold'], ['Troops', h => h.cs, 'cs']];
    const top = COLS.map(([, f]) => Math.max(1, ...g.heroes.map(f))), worth = h => h.k * 2 + h.a - h.d * 1.5 + h.dealt / 1500 + (h.taken || 0) / 4000 + (h.healed || 0) / 3000 + h.cs / 40, star = g.heroes.filter(h => h.team === win).sort((a, b) => worth(b) - worth(a))[0];
    const head = el('div', 'rs-cols rs-grid'); head.append(el('span'), el('span', '', t('Champion')), el('span', '', 'K / D / A'), ...COLS.map(([n]) => el('span', '', t(n))));
    board.textContent = ''; board.className = `panel results ${win ? 'lost' : 'won'}`; board.append(el('h2', '', t(title)), el('p', 'verdict', t(verdict)), head);
    for (const team of [0, 1]) {
      const list = el('div', `rs-team ${team ? 'red' : 'blue'}`);
      for (const h of g.heroes.filter(h => h.team === team)) {
        const r = el('div', `rs-row rs-grid${h === my.me ? ' me' : ''}${h === star ? ' star' : ''}`), pic = el('span', 'sb-face'), name = el('span', 'rs-name');
        pic.append(face(h), el('u', '', String(h.level))); name.append(named(h, el('span'))); if (h === star) { const m = el('em'); m.append(icon('crown'), t('Best player')); name.append(m); }
        r.append(pic, name, el('span', 'rs-kda', `${h.k} / ${h.d} / ${h.a}`));
        COLS.forEach(([, f, cls], i) => { const c = el('span', `rs-bar ${cls}`), fill = el('i'); fill.style.width = `${f(h) / top[i] * 100}%`; c.append(fill, el('b', '', num(f(h)))); r.append(c); });
        list.append(r);
      }
      board.append(list);
    }
    const foot = el('div', 'row'); for (const [n, f, c] of [['Play again', my.menu, 'primary'], ['Back to the homepage', my.leave, '']]) { const b = el('button', c, t(n)); b.onclick = f; foot.append(b); }
    board.append(foot); board.hidden = false; select(null);
  }
  const score = (title, verdict) => title ? results(title, verdict) : scoreboard();

  // ---------------------------------------------------------------- The death screen
  // The picture is grey already (post.grey in main.js). Here: the countdown, and who and what did it in the last ten seconds.
  const fallen = need('fallen'); fallen.hidden = true; let lastDeath = null;
  const part = (r, label) => label.startsWith('s:') ? CHAMPIONS[r.by.champion].skills[+label.slice(2)] : label.startsWith('d:') ? SPELLS[label.slice(2)] : { name: { basic: 'Basic attacks', pet: 'Companions' }[label] || 'Passive, runes and items' };
  function mourn() {
    const g = my.game, me = my.me, d = lastDeath && lastDeath.victim === me ? lastDeath : null, killer = d && d.killer, src = d && d.by, rows = recap(me, me.diedAt ?? g.time), most = rows.length ? rows[0].total : 1;
    const count = el('div', 'fl-count'), box = el('aside', 'fl-recap'), by = el('p', 'fl-by'), sum = rows.reduce((n, r) => n + r.total, 0); fallen.textContent = '';
    count.append(el('small', '', t('Back in')), el('b'), el('p', '', t(my.mobile ? 'A good moment for the shop: tap the gold.' : 'A good moment for the shop (P).')));
    if (killer) by.append(face(killer, side(killer)), t('Slain by {n}', { n: t(killer.name) })); else by.append(t(!src ? 'You have fallen' : src.kind === 'tower' ? 'Slain by a tower' : src.kind === 'beast' ? 'Slain by a beast' : src.kind === 'minion' ? 'Slain by troops' : src.kind === 'fountain' ? 'Burned by the enemy fountain' : 'You have fallen'));
    box.append(el('h3', '', t('Death recap')), by);
    for (const r of rows.slice(0, 4)) {
      const hero = r.kind === 'hero', s = el('div', `fl-src${r.by === killer ? ' killer' : ''}`), top = el('div', 'fl-head'), bar = el('div', 'fl-bar'), fill = el('div');
      top.append(hero ? face(r.by, side(r.by)) : badge(r.kind, r.kind === 'beast' ? 2 : 1 - me.team), el('b', '', t(hero ? r.by.name : r.kind === 'tower' ? 'Enemy tower' : r.kind === 'minion' ? 'Enemy troops' : BEASTS[r.by.type]?.name || 'Beast of the jungle')), el('span', '', num(r.total)));
      fill.style.width = `${Math.max(4, r.total / most * 100)}%`; for (const k of ['physical', 'magic', 'true']) if (r[k] > 0) { const i = el('i', k); i.style.flexGrow = r[k]; fill.append(i); } bar.append(fill); s.append(top, bar);
      if (hero) { const list = el('ul'); for (const [label, n] of r.parts) { const p = part(r, label), li = el('li'); li.append(p.icon !== undefined || p.item ? my.styled('i', my.artOf(p)) : icon(label === 'basic' ? 'sword' : 'star'), el('span', '', t(p.name)), el('b', '', num(n))); list.append(li); } s.append(list); }
      box.append(s);
    }
    if (rows.length) { const key = el('p', 'fl-key'); for (const [k, n] of [['physical', 'Physical damage'], ['magic', 'Magic damage'], ['true', 'True damage']]) { const q = el('span', '', t(n)); q.prepend(el('i', k)); key.append(q); } box.append(key, el('p', 'fl-sum', t('{n} damage in the last ten seconds', { n: num(sum) }))); }
    else box.append(el('p', 'fl-sum', t('Nothing hurt you in the last ten seconds.')));
    fallen.append(count, box);
  }
  function grieve() {
    const g = my.game, me = my.me, on = !me.alive && !g.over, stamp = lang() + me.d; if (on && (fallen.hidden || fallen.stamp !== stamp)) { fallen.stamp = stamp; mourn(); } fallen.hidden = !on;
    if (on) text(fallen.querySelector('.fl-count b'), String(Math.max(0, Math.ceil(me.respawn - g.time))));
  }

  // ---------------------------------------------------------------- The target panel
  // A plain left click (or a tap) on a champion, a troop, a beast or a building shows what it is made of; Escape or a click on the ground closes it
  const target = need('target'); target.hidden = true; fallen.before(target); let aim = null;   // before the death screen, so that the recap can make room for it (arena.css)
  function select(u) { if (u && u.clone && u.team !== my.me.team && u.pet) u = u.pet;   // a copy of an enemy must not be told from the real one
    aim = u || null; target.hidden = !aim; target.stamp = ''; if (aim) inspect(); }
  function inspect() {
    const g = my.game, u = aim; if (!u) return; if (!g.units.includes(u) || (!u.alive && u.kind !== 'hero')) return select(null);
    const hero = u.kind === 'hero', seen = u.team === my.me.team || u.solid || (my.sees(u) && g.visible(u)), R = Math.round; target.classList.toggle('lost', !seen && u.alive); if (!seen && u.alive && target.stamp) return;   // out of sight: what was last known stays
    const stamp = [u.id, lang(), u.alive, hero ? u.level + u.items.join() + [u.k, u.d, u.a] : '', R(u.ad || 0), R(u.ap || 0), R(u.armor || 0), R(u.mr || 0), R((u.as || 0) * 100), u.ms ? R(g.speed(u) * 10) : 0].join();
    if (stamp !== target.stamp) {
      target.stamp = stamp; target.textContent = ''; target.className = `${side(u)}${u.alive ? '' : ' out'}`;
      const who = el('div', 'tg-who'), pic = el('span', 'tg-face'), words = el('div'), shut = el('button', 'tg-x', '×'), stats = el('div', 'tg-stats');
      const [name, sub] = hero ? [t(u.name), t(CHAMPIONS[u.champion].title)] : u.pet ? [t('Companion'), t(u.pet.name)] : u.kind === 'minion' ? [t(TROOPS[u.type] || 'Troop'), t(u.team ? 'Red team' : 'Blue team')] : u.kind === 'beast' ? [t(BEASTS[u.type]?.name || 'Beast of the jungle'), t('Beast of the jungle')] : [t(u.kind === 'tower' ? 'Tower' : u.kind === 'crystal' ? 'Lane crystal' : 'Great crystal'), t(u.team ? 'Red team' : 'Blue team')];
      pic.append(hero ? face(u) : badge(u.kind, u.team)); if (hero) pic.append(el('u', '', String(u.level))); words.append(el('b', '', name), el('small', '', sub)); who.append(pic, words); if (hero) words.append(el('span', 'tg-kda', `${u.k} / ${u.d} / ${u.a}`));
      shut.setAttribute('aria-label', t('Close')); shut.onclick = () => select(null);
      const row = (mark, label, value) => { const s = el('span'); s.title = t(label); s.append(el('i', '', mark), String(value)); stats.append(s); };
      if (u.ad) row('⚔', 'Attack damage', R(u.ad)); if (hero) row('✦', 'Ability power', R(u.ap)); row('⛨', 'Armor', R(u.armor || 0)); row('❖', 'Resistance', R(u.mr || 0)); if (u.as && u.ad) row('➶', 'Attack speed', u.as.toFixed(2)); if (u.ms) row('➤', 'Speed', g.speed(u).toFixed(1)); else if (u.range) row('◎', 'Range', u.range.toFixed(1));
      target.append(who, shut, meter('tg-hp'), ...(hero ? [meter('tg-mp')] : []), stats);
      if (hero) { const bag = el('div', 'tg-items'); for (let i = 0; i < 6; i++) { const id = u.items[i], s = el('i'); if (id) { s.style.cssText = my.itemStyle(id); s.title = t(ITEMS[id].name); } bag.append(s); } target.append(bag); }
      target.append(el('p', 'tg-lost', t('Out of sight')));
    }
    const fill = (cls, a, b) => { const m = target.querySelector(cls); if (!m) return; m.firstChild.style.transform = `scaleX(${b ? clamp(a / b, 0, 1) : 0})`; text(m.lastChild, `${num(clamp(Math.ceil(a), 0, Math.round(b)))} / ${num(b)}`); };
    fill('.tg-hp', u.hp, u.maxHp); if (hero) { const P = my.pool(u), m = target.querySelector('.tg-mp'); if (m.dataset.kind !== P.kind) { m.dataset.kind = P.kind; m.hidden = !P.max; } if (P.max) fill('.tg-mp', P.value, P.max); }   // mana, energy, fury or heat; no second bar for those who pay with health or with nothing
  }
  const meter = cls => { const m = el('div', `tg-meter ${cls}`); m.append(el('i'), el('b')); return m; };
  const world = $('#world'), open = () => my.game && my.me && !my.game.over && !my.paused;
  if (!my.mobile) world.addEventListener('pointerdown', e => { if (e.button === 0 && !my.armed && open()) select(my.under(e.clientX, e.clientY, true)); }, true);   // before main.js gives the order: a click that is an attack command (A, then click) selects nothing
  else { let down = null; world.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, at: performance.now(), id: e.pointerId }; }); world.addEventListener('pointerup', e => { if (!down || e.pointerId !== down.id) return; const tap = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12 && performance.now() - down.at < 350; down = null; if (!tap || !open()) return; const u = my.under(e.clientX, e.clientY, true); if (u || aim) select(u); }); }

  // ---------------------------------------------------------------- Small things
  // Ally portraits at the side: health, mana, level, a dot when the ultimate is ready, the seconds until they are back
  const allies = need('allies');
  function friends() {
    const g = my.game, me = my.me, list = g.heroes.filter(h => h.team === me.team && h !== me), stamp = list.map(h => h.id).join() + lang();
    if (allies.stamp !== stamp) { allies.stamp = stamp; allies.textContent = ''; for (const h of list) { const b = el('button', 'al'); b.title = t(h.name); b.append(face(h), el('u'), el('b'), el('em'), el('s', 'hp'), el('s', 'mp')); b.children[4].append(el('span')); b.children[5].append(el('span')); b.onclick = () => { select(h); b.blur(); }; allies.append(b); } }
    list.forEach((h, i) => { const b = allies.children[i], c = b.children; b.classList.toggle('out', !h.alive); const ult = h.ranks[3] > 0 && !(CHAMPIONS[h.champion].skills[3].forms && CHAMPIONS[h.champion].skills[3].forms.swap), P = my.pool(h); b.classList.toggle('has', ult); b.classList.toggle('ult', h.alive && ult && h.cds[3] <= g.time); if (c[5].dataset.kind !== P.kind) c[5].dataset.kind = P.kind; text(c[1], String(h.level)); text(c[2], h.alive ? '' : String(Math.max(1, Math.ceil(h.respawn - g.time)))); c[4].firstChild.style.width = `${h.alive ? clamp(h.hp / h.maxHp, 0, 1) * 100 : 0}%`; c[5].firstChild.style.width = `${h.alive && P.max ? clamp(P.value / P.max, 0, 1) * 100 : 0}%`; });
  }
  // The top bar: beside the kills of each team its gold and the towers it has brought down
  const purse = [0, 1].map(team => { const s = el('span', `purse ${team ? 'red' : 'blue'}`), gold = el('span'), fell = el('span'); gold.append(el('i', 'coin'), el('b')); fell.append(icon('tower'), el('b')); s.append(gold, fell); return s; });
  $('#kb').after(purse[0]); $('#kr').before(purse[1]);
  function coffers() { const g = my.game; purse.forEach((s, team) => { text(s.firstChild.lastChild, kilo(g.heroes.reduce((n, h) => n + (h.team === team ? earned(h) : 0), 0))); text(s.lastChild.lastChild, String(towers(g, team))); }); }
  // The way home takes five seconds (a teleport three and a half): a bar in the middle of the screen. The same bar for an ability that is channelled
  // (its name, how far it is, the seconds left) and for one that is charged up (it fills until it is full)
  const channel = need('channel'); channel.hidden = true; channel.append(el('span'), el('div'), el('b')); channel.children[1].append(el('i'));
  function chant() {
    const g = my.game, me = my.me, F = my.flow, home = !!me.recall && me.alive, ch = !home && F ? F.channel : null, hd = !home && !ch && F ? F.hold : null, on = home || !!ch || !!hd, kind = home ? '' : ch ? 'spell' : 'hold';
    if (home && (channel.hidden || channel.kind)) { channel.total = Math.max(.5, me.recall - g.time); channel.port = !!me.portTo; } channel.hidden = !on; if (!on) return; if (channel.kind !== kind) { channel.kind = kind; channel.className = kind; }
    const left = home ? Math.max(0, me.recall - g.time) : ch ? ch.left : 0, done = home ? 1 - left / channel.total : ch ? ch.done : hd.done;
    text(channel.firstChild, home ? t(channel.port ? 'Teleporting' : 'Returning to base') : t(ch ? ch.name : hd.name)); channel.children[1].firstChild.style.transform = `scaleX(${clamp(done, 0, 1)})`; text(channel.lastChild, hd ? `${Math.round(hd.done * 100)}%` : left.toFixed(1)); channel.classList.toggle('full', !!hd && hd.done >= 1);
  }
  // What an ability button says when the pointer rests on it: its rank, what it does, its numbers with the present rank picked out,
  // what it costs and how long it rests now, haste counted in. stamp() changes whenever one of those numbers may have changed.
  const stamp = () => { const me = my.me; return `|${Math.round(me.ap)}|${Math.round(me.ad)}|${me.maxHp}|${Math.round(me.haste)}|${me.level}`; };
  // K: what kits2.js says about the key (main.js passes it for Q W E R): then s is the face the key shows right now, and the price is named after what the champion pays with
  const PRICE = { mana: 'Cost {m} mana · cooldown {s} s', energy: 'Cost {m} energy · cooldown {s} s', heat: 'Adds {m} heat · cooldown {s} s', blood: 'Costs {m}% of current health · cooldown {s} s', none: 'No cost · cooldown {s} s' };
  function about(info, s, k, also, K) {
    const me = my.me, i = Math.max(0, k - 1), top = el('div', 'tt-top'), at = list => list[Math.min(i, list.length - 1)]; info.textContent = ''; top.append(el('b', '', t(s.name))); if (s.cost) top.append(el('small', '', k ? t('Rank {n}', { n: k }) : t('Not learned yet'))); info.append(top, el('p', '', t(s.text)));
    if (s.cost) {
      for (const l of my.numbers(s, Math.max(1, k), me)) { const p = el('p', 'num'), m = k && l.match(/^(.*?)(\d[\d.]*(?: \/ \d[\d.]*)+)(.*)$/); if (!m) p.textContent = l; else { p.append(m[1]); m[2].split(' / ').forEach((v, n, all) => { p.append(n === Math.min(k, all.length) - 1 ? el('b', '', v) : v, n < all.length - 1 ? ' / ' : ''); }); p.append(m[3]); } info.append(p); }
      const cost = K ? K.cost : at(s.cost), pays = K ? (cost ? K.pays : 'none') : 'mana'; info.append(el('p', 'cost ' + pays, t(PRICE[pays] || PRICE.mana, { m: cost, s: Math.round(at(s.cd) * 1000 / (100 + me.haste)) / 10 })));
      for (const h of how(s, K)) info.append(el('p', 'how', h));
    }
    if (also) info.append(el('p', 'num', t(also))); if (s.slot !== undefined) info.append(el('p', 'cost', t('Recharges in {s} s', { s: Math.round(s.long) })));
  }

  // How an ability of kits2.js is used, in one line each: a charge-up, a channel, the steps of a combo, a toggle, a stronger version at enough fury, a swap, anywhere on the map
  function how(s, K) {
    const out = [], say = (text, fill) => out.push(t(text, fill)), F = my.flow;
    if (s.held) say(s.next ? (my.mobile ? 'Let go to fire.' : 'Let go of the key to fire.') : my.mobile ? 'Hold the button to charge, let go to fire.' : 'Hold the key to charge, let go to fire.');
    if (s.channel) say(s.channel.move ? 'Channelled for {s} s: you may walk slowly meanwhile.' : 'Channelled for {s} s: moving or another ability ends it.', { s: s.channel.s });
    if (s.steps) say('Step {a} of {b}: every next press must follow within {s} s.', { a: K && K.recast ? K.recast.step : 1, b: s.steps.n, s: Array.isArray(s.steps.window) ? s.steps.window[0] : s.steps.window });
    if (s.toggle) say(s.next ? 'It is on: press again to switch it off.' : 'Stays on until you press it again.');
    if (s.fierce) say('The stronger version: it spends {n} fury.', { n: s.like && s.like.furious ? s.like.furious.spend : s.need }); else if (s.furious && s.furious.need) say('From {n} fury on it is cast in a stronger version.', { n: s.furious.need });
    if (s.forms && s.forms.swap && F && F.forms) say('Now: {a}. Changes to {b}.', { a: t(F.forms[F.form] || ''), b: t(F.forms[F.form ? 0 : 1] || '') });
    if (s.aim === 'map') say(my.mobile ? 'Reaches anywhere on the map.' : 'Reaches anywhere: point at the ground or at the little map.');
    return out;
  }

  // ---------------------------------------------------------------- What main.js calls
  function event(e) {   // every event of the rules passes here before main.js draws it
    const me = my.me; if (!me) return;
    if (e.type === 'kill') { if (e.victim === me) lastDeath = e; kill(e); } else if (e.type === 'tower') razed(e); else if (e.type === 'boss') slain(e);
    else if (e.type === 'level' && e.unit === me) { const box = $('#skills'); box.classList.remove('lvl'); void box.offsetWidth; box.classList.add('lvl'); }   // the buttons that can be learned flash
  }
  let slowAt = 0;
  function tick() {   // once a frame, from hud()
    if (!my.game || !my.me) return; grieve(); chant(); inspect();
    const now = performance.now(); if (now < slowAt) return; slowAt = now + 200; friends(); coffers(); refresh(); peek.setAttribute('aria-label', t('Scores'));
  }
  function escape() { if (aim) { select(null); return true; } if (my.mobile && !board.hidden && board.classList.contains('board')) { board.hidden = true; return true; } return false; }
  function reset() { lastDeath = null; aim = null; target.hidden = fallen.hidden = channel.hidden = true; target.stamp = fallen.stamp = allies.stamp = ''; feed.textContent = ''; slowAt = 0; }
  return { loading, event, tick, score, escape, reset, select, about, stamp, clock, gold: n => num(Math.floor(n)) };
}
