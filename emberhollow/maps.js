// The battlefields, plus the geometry that both the rules and the drawing need.
// Walls and brush are capsules (x1, z1, x2, z2, radius). Blue lives in the lower left corner, red in the upper right one.
// One quarter of the jungle is written down. Folding it over the middle lane gives the second quarter, turning both by half gives the red side.
const fold = w => w.map(([a, b, c, d, r]) => [-b, -a, -d, -c, r]), turn = w => w.map(([a, b, c, d, r]) => [-a, -b, -c, -d, r]), whole = q => { const h = [...q, ...fold(q)]; return [...h, ...turn(h)]; };
const jungle = [
  [-54.5, -36, -54, -24, 1.7], [-54.5, -10, -54.5, 8, 1.6], [-54, 20, -51.5, 32, 1.8],   // along the outer lane
  [-47, -32, -41, -26.5, 1.8], [-31, -18, -25, -12.5, 1.8], [-18, -5.5, -12.5, -.5, 1.7],   // along the river
  [-44, 33, -37.5, 26.5, 1.8], [-29, 18.5, -21, 10.5, 1.8],   // along the middle lane
  [-44.5, -19, -43.5, -9, 1.5], [-46.5, .5, -31, 2.5, 1.5], [-46.5, 11, -45, 21, 1.5], [-24, 1.5, -21, -2.5, 1.4]
];
// The dragon's nest: a horseshoe that opens toward the river. The wyrm lives in the one across.
const PIT = { x: 22.5, z: 33 }, nest = []; { let last = null; for (let i = 0; i <= 8; i++) { const a = (-45 + 72 + i * 27) * Math.PI / 180, p = [PIT.x + Math.cos(a) * 7.6, PIT.z + Math.sin(a) * 7.6]; if (last) nest.push([...last, ...p, 1.5]); last = p; } }
const rim = [[-73, -73, -73, 45, 3.4], [-73, -73, 45, -73, 3.4], [-75, 45, -75, 75, 1.5], [-75, 75, -45, 75, 1.5], [-56.5, 37.5, -48.5, 38.5, 1.5]];

export const MAPS = {
  valley: {
    name: 'Emberhollow Valley', note: '5 against 5. Three lanes, a river, a jungle full of beasts, a dragon, and a wyrm.', look: 'valley', W: 75, D: 75, team: 5, wave: 30, first: 14, big: true, pace: 4.5,
    home: [[-66, 66], [66, -66]], nexus: [[-57.5, 57.5], [57.5, -57.5]], guards: [[-58, 50.5], [-50.5, 58]],
    lanes: { top: [[-57.5, 57.5], [-61.5, 47], [-62.5, 34], [-62.5, -50], [-62.5, -62.5], [-50, -62.5], [34, -62.5], [47, -61.5], [57.5, -57.5]], mid: [[-57.5, 57.5], [0, 0], [57.5, -57.5]], bottom: [[-57.5, 57.5], [-47, 61.5], [-34, 62.5], [50, 62.5], [62.5, 62.5], [62.5, 50], [62.5, -34], [61.5, -47], [57.5, -57.5]] },
    towers: { top: [.125, .235, .385], mid: [.165, .28, .4], bottom: [.125, .235, .385] }, crystals: { top: .088, mid: .125, bottom: .088 }, roles: ['top', 'jungle', 'mid', 'carry', 'support'],
    walls: [...whole(jungle), ...nest, ...turn(nest), ...rim, ...fold([rim[4]]), ...turn([...rim, ...fold([rim[4]])])],
    brush: whole([[-57.3, -18, -57.3, -12.5, 1.5], [-57, 12, -57, 17, 1.4], [-37, -24.5, -34.5, -28.5, 1.5], [-17.5, 13.5, -14, 10, 1.5], [-49.5, 6.5, -46, 6.5, 1.3], [-27, -4, -27.5, .5, 1.3]]),
    camps: [['golem', -37, -6.5], ['toad', -50.5, -16], ['wolf', -38.5, 11], ['drake2', 6.5, 37], ['crab', 16, 50.5], ['bird', -11, 38.5], ['golem', 37, 6.5], ['toad', 50.5, 16], ['wolf', 38.5, -11], ['drake2', -6.5, -37], ['crab', -16, -50.5], ['bird', 11, -38.5], ['strider', 38, 37], ['strider', -38, -37], ['dragon', PIT.x, PIT.z], ['wyrm', -PIT.x, -PIT.z]]
  },
  bridge: {
    name: 'Frozen Brawl', note: '5 against 5 on one icy bridge. Random champions, no way home, nonstop fighting.', look: 'ice', W: 64, D: 9.5, team: 5, wave: 25, first: 6, brawl: true, pace: 4.3,
    home: [[-60.5, 0], [60.5, 0]], nexus: [[-52, 0], [52, 0]], guards: [[-46.5, -4.4], [-46.5, 4.4]], lanes: { mid: [[-52, 0], [52, 0]] }, towers: { mid: [.2, .34] }, crystals: { mid: .13 }, roles: ['mid', 'mid', 'mid', 'mid', 'mid'], walls: [], camps: [],
    brush: [[-9, -7.6, -4, -7.6, 1.5], [9, 7.6, 4, 7.6, 1.5], [-22, 7.8, -18.5, 7.8, 1.3], [22, -7.8, 18.5, -7.8, 1.3]], relics: [[-26, -6.5], [-9.5, 6.3], [9.5, -6.3], [26, 6.5]]
  },
  page: { name: 'Old Causeway', note: '3 against 3 on one lane. A quick round of about ten minutes.', look: 'causeway', W: 58, D: 9.5, team: 3, wave: 24, first: 6, pace: 3.9, home: [[-55.5, 0], [55.5, 0]], nexus: [[-49, 0], [49, 0]], guards: [], lanes: { mid: [[-46, 0], [46, 0]] }, towers: { mid: [.08, .315] }, roles: ['mid', 'mid', 'mid'], walls: [], brush: [], camps: [] }
};

export const BEASTS = {
  golem: { name: 'Azure Golem', n: 1, r: 1.1, maxHp: 1750, ad: 62, range: 1.8, as: .6, ms: 4.1, armor: 28, gold: 90, xp: 170, back: 100, gift: { regenMana: 7, haste: 12, of: 'azure' }, giftText: 'Azure gift: mana and faster abilities' },
  drake2: { name: 'Cinderback', n: 1, r: 1.05, maxHp: 1700, ad: 66, range: 1.7, as: .65, ms: 4.2, armor: 22, gold: 90, xp: 170, back: 100, gift: { regen: 6, sear: 1, of: 'cinder' }, giftText: 'Cinder gift: your attacks burn and slow' },
  wolf: { name: 'Grey Wolf', n: 3, r: .6, maxHp: 560, ad: 26, range: 1.4, as: .8, ms: 5, armor: 8, gold: 28, xp: 50, back: 75 },
  bird: { name: 'Thornbeak', n: 4, r: .5, maxHp: 400, ad: 19, range: 1.4, as: .95, ms: 5, armor: 0, gold: 22, xp: 40, back: 75 },
  toad: { name: 'Bog Toad', n: 1, r: 1, maxHp: 1650, ad: 60, range: 1.8, as: .65, ms: 4, armor: 15, gold: 80, xp: 150, back: 75 },
  crab: { name: 'Rock Crab', n: 2, r: .75, maxHp: 900, ad: 38, range: 1.5, as: .7, ms: 3.8, armor: 35, gold: 42, xp: 80, back: 75 },
  strider: { name: 'River Strider', n: 1, r: .8, maxHp: 1100, ad: 0, range: 1.4, as: .5, ms: 4.4, armor: 20, gold: 70, xp: 110, back: 120, meek: true },
  // The pits. What their slayers win is written in goals.js: the dragon comes in four kinds (the camp says which), the Bellwether keeps the wyrm's pit until the wyrm wakes, the ancient dragon follows the Heart
  dragon: { name: 'Ember Dragon', n: 1, r: 1.7, maxHp: 3800, ad: 90, range: 3.4, as: .65, ms: 4, armor: 30, gold: 100, xp: 220, first: 180, back: 150, boss: true },
  elder: { name: 'Ashwing the Ancient', n: 1, r: 1.9, maxHp: 7000, ad: 105, range: 3.4, as: .7, ms: 4, armor: 40, gold: 180, xp: 400, first: 1, back: 240, boss: true },
  ram: { name: 'Bellwether', n: 1, r: 1.3, maxHp: 3300, ad: 80, range: 2, as: .6, ms: 4.2, armor: 30, gold: 100, xp: 200, first: 300, back: 240, boss: true },
  wyrm: { name: 'Hollow Wyrm', n: 1, r: 2.1, maxHp: 10500, ad: 230, range: 3.4, as: .75, ms: 4, armor: 45, gold: 260, xp: 520, first: 840, back: 330, boss: true, team: { ad: 30, ap: 45, armor: 15, mr: 15, of: 'wyrm' }, boon: 150, teamText: 'The wyrm has fallen: the team and its troops are far stronger for a while' }
};

export class Field {
  constructor(id) {
    Object.assign(this, MAPS[id]); this.id = id; this.routes = {};
    for (const k in this.lanes) { const p = smooth(this.lanes[k]), len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.routes[k] = { p, len, total: len[len.length - 1] }; }
    this.at = this.nexus; this.cols = Math.ceil(this.W * 2); this.rows = Math.ceil(this.D * 2); this.grid = new Uint8Array(this.cols * this.rows);
    if (this.walls.length) for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) this.grid[r * this.cols + c] = this.wallGap(c + .5 - this.W, r + .5 - this.D) < .75 ? 1 : 0;
  }
  wallGap(x, z) { let best = 99; for (const w of this.walls) { const d = capsule(w, x, z); if (d.gap < best) best = d.gap; } return best; }
  base(team) { const [x, z] = this.home[team]; return { x, z }; }
  core(team) { const [x, z] = this.at[team]; return { x, z }; }
  // How far into the half of the given team a point lies: positive on its own side of the river
  half(p, team) { const c = this.core(team), n = Math.hypot(c.x, c.z); return (p.x * c.x + p.z * c.z) / n; }
  inBrush(p) { for (let i = 0; i < this.brush.length; i++) if (capsule(this.brush[i], p.x, p.z).gap < 0) return i + 1; return 0; }
  // Position on a lane, s meters from the base of the given team, and back
  spot(lane, s, team) {
    const { p, len, total } = this.routes[lane]; let v = Math.max(0, Math.min(total, team ? total - s : s)), i = 1; while (i < len.length - 1 && len[i] < v) i++;
    const k = (v - len[i - 1]) / (len[i] - len[i - 1] || 1); return { x: p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, z: p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k };
  }
  along(lane, x, z, team) {
    const { p, len, total } = this.routes[lane]; let best = 1e9, s = 0;
    for (let i = 1; i < p.length; i++) { const ax = p[i - 1][0], az = p[i - 1][1], ex = p[i][0] - ax, ez = p[i][1] - az, L = len[i] - len[i - 1] || 1, k = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (L * L))), d = Math.hypot(x - ax - ex * k, z - az - ez * k); if (d < best) { best = d; s = len[i - 1] + L * k; } }
    return { s: team ? total - s : s, off: best };
  }
  shut(x, z) { const c = Math.floor(x + this.W), r = Math.floor(z + this.D); return c < 0 || r < 0 || c >= this.cols || r >= this.rows || this.grid[r * this.cols + c] === 1; }
  clear(a, b) {
    if (!this.walls.length) return true; const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .45);
    for (let i = 1; i < n; i++) { const k = i / n; if (d * k > .7 && this.shut(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k)) return false; } return true;
  }
  // Shortest way around the clutter (A* on a one-meter grid)
  route(a, b) {
    const { cols, rows, grid } = this, cell = p => [Math.max(0, Math.min(cols - 1, Math.floor(p.x + this.W))), Math.max(0, Math.min(rows - 1, Math.floor(p.z + this.D)))];
    const [sc, sr] = cell(a); let [gc, gr] = cell(b);
    if (grid[gr * cols + gc]) { let best = 1e9, pick = [gc, gr]; for (let r = Math.max(0, gr - 5); r <= Math.min(rows - 1, gr + 5); r++) for (let c = Math.max(0, gc - 5); c <= Math.min(cols - 1, gc + 5); c++) { const d = (c - gc) ** 2 + (r - gr) ** 2 + ((c - sc) ** 2 + (r - sr) ** 2) * .001; if (!grid[r * cols + c] && d < best) { best = d; pick = [c, r]; } } [gc, gr] = pick; }
    const N = cols * rows, cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [], start = sr * cols + sc, goal = gr * cols + gc, h = i => { const dc = Math.abs(i % cols - gc), dr = Math.abs((i / cols | 0) - gr); return Math.max(dc, dr) + .414 * Math.min(dc, dr); };
    const push = (i, f) => { let k = heap.push([f, i]) - 1; while (k) { const q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } };
    const pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; let k = 0; for (;;) { let m = k; for (const q of [2 * k + 1, 2 * k + 2]) if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top[1]; };
    cost[start] = 0; push(start, h(start));
    while (heap.length) {
      const i = pop(); if (i === goal) break; if (done[i]) continue; done[i] = 1; const c = i % cols, r = i / cols | 0;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const c2 = c + dc, r2 = r + dr; if ((!dc && !dr) || c2 < 0 || r2 < 0 || c2 >= cols || r2 >= rows) continue; const j = r2 * cols + c2; if (grid[j] || (dc && dr && (grid[r * cols + c2] || grid[r2 * cols + c]))) continue;
        const g = cost[i] + (dc && dr ? 1.414 : 1); if (g < cost[j]) { cost[j] = g; from[j] = i; push(j, g + h(j)); }
      }
    }
    if (from[goal] < 0) return [b]; const path = []; for (let i = goal; i !== start && i >= 0; i = from[i]) path.push({ x: i % cols + .5 - this.W, z: (i / cols | 0) + .5 - this.D });
    path.reverse(); if (!this.shut(b.x, b.z)) path[path.length - 1] = { x: b.x, z: b.z }; return path;
  }
  // Terrain that comes and goes (a wall of pillars, a ridge of ice): raise(w) blocks walking and path finding like any other wall, until lower(w) takes it away again
  raise(w) { if (!this.own) { this.walls = this.walls.slice(); this.own = true; } this.walls.push(w); this.redo(w); return w; }
  lower(w) { const i = this.walls.indexOf(w); if (i >= 0) { this.walls.splice(i, 1); this.redo(w); } }
  redo([ax, az, bx, bz, r]) { const lo = v => Math.max(0, Math.floor(v - r - 1.5)), hi = (v, n) => Math.min(n - 1, Math.ceil(v + r + 1.5)); for (let q = lo(Math.min(az, bz) + this.D); q <= hi(Math.max(az, bz) + this.D, this.rows); q++) for (let c = lo(Math.min(ax, bx) + this.W); c <= hi(Math.max(ax, bx) + this.W, this.cols); c++) this.grid[q * this.cols + c] = this.wallGap(c + .5 - this.W, q + .5 - this.D) < .75 ? 1 : 0; }
  // Push a round body out of the clutter
  settle(u) { for (const w of this.walls) { const d = capsule(w, u.x, u.z); if (d.gap < u.r) { u.x += d.nx * (u.r - d.gap); u.z += d.nz * (u.r - d.gap); } } }
}
export function capsule([ax, az, bx, bz, r], x, z) { const ex = bx - ax, ez = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), dx = x - ax - ex * k, dz = z - az - ez * k, d = Math.hypot(dx, dz) || .001; return { gap: d - r, nx: dx / d, nz: dz / d }; }
function smooth(p) { for (let n = 0; n < 3 && p.length > 2; n++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(p[p.length - 1]); p = q; } return p; }
