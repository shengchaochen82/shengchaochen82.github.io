// Champions drawn from a generated mesh instead of the figure put together in models.js.
// The mesh (mesh/<id>.glb, written by _tools/mesh.py) has no bones of its own: it stands in an A-pose, faces +x like every figure,
// and carries a few measured joints. Here it gets the same joints the built figures have (body, head, two arms and two legs
// of two parts each, a cape), so animate() in models.js moves it without knowing the difference.
import * as T from './three.module.min.js';
import { ease } from './sculpt.js';

export const MESHES = ['aldric'];   // champions that have a file in mesh/
const BODY = 0, HEAD = 1, ARM = 2, LEG = 6, CAPE = 10, HAND = 11, BONES = 13, ready = new Map();
const V = a => new T.Vector3(a[0], a[1], a[2]), joint = (parent, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
// turn a joint so that its own "down" runs along d (given in the frame of its parent)
const aim = (j, d) => j.rotation.set(Math.atan2(-d.z, -d.y), 0, Math.asin(Math.max(-1, Math.min(1, d.x))));

// ---- Which joints every point of the skin follows, worked out from where the point is in the A-pose
function weigh(geometry, rig) {
  const P = geometry.attributes.position, n = P.count, who = new Uint16Array(n * 4), how = new Float32Array(n * 4), k = rig.height / 2.25, v = new T.Vector3(), d = new T.Vector3(), w = new Float32Array(BONES), behind = new Float32Array(n);
  const [hx, hy, hr] = rig.head, cape = rig.cape, capeTop = cape ? cape[cape.length - 1][0] + .03 * k : 0;
  const capeAt = y => { let i = 0; while (i < cape.length - 2 && y > cape[i + 1][0]) i++; const [y0, x0] = cape[i], [y1, x1] = cape[i + 1], f = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); return x0 + (x1 - x0) * f; };
  const arms = rig.arms.map(a => { const p = [V(a.shoulder), V(a.elbow), V(a.wrist), V(a.tip)], seg = [0, 1, 2].map(i => ({ from: p[i], dir: p[i + 1].clone().sub(p[i]).normalize(), len: p[i].distanceTo(p[i + 1]) })); return { seg, thick: a.thick * 1.35, pit: a.pit }; }), free = rig.free || [0, 0];
  const legs = rig.legs.map(g => ({ s: g.side, hip: g.hip, knee: g.knee, ankle: g.ankle }));
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i); const { x, y, z } = v; w.fill(0); let rest = 1;
    // the head: above the neck, as wide as the head is, so that a collar or the points of a mantle stay where they are
    w[HEAD] = ease(hy - .045 * rig.height, hy - .008 * rig.height, y) * (1 - ease(hr * 1.3, hr * 1.3 + .1 * k, Math.hypot(x - hx, z))); rest -= w[HEAD];
    // a cape: what hangs free behind the back, more of it the further down
    if (cape) { const cx = capeAt(y); behind[i] = x < cx ? 1 : 0; w[CAPE] = rest * behind[i] * ease(capeTop, capeTop - .42 * k, y); rest -= w[CAPE]; }
    // the arms: near the line from shoulder to finger tips, split at the elbow; the shoulder blends over a hand's width
    let got = 0;
    for (let s = 0; s < 2; s++) {
      const a = arms[s]; let best = 1e9, t = 0, far = 0;
      for (let q = 0; q < 3; q++) { const g = a.seg[q]; d.copy(v).sub(g.from); const along = d.dot(g.dir), c = Math.max(q === 0 ? -1 : 0, Math.min(q === 2 ? g.len + 1 : g.len, along)), r = Math.sqrt(Math.max(0, d.lengthSq() - 2 * along * c + c * c)); if (r < best) { best = r; t = far + c; } far += g.len; }
      // below the armpit the file says which points are the arm (they come first); above it, whatever lies close to the line
      const mine = s ? i >= free[0] && i < free[0] + free[1] : i < free[0], on = ease(-.09 * k, .09 * k, t) * (mine ? 1 : i < free[0] + free[1] ? 0 : (1 - ease(a.thick, a.thick + .08 * k, best)) * (free[s] ? ease(a.pit - .12 * k, a.pit, y) : 1)); if (on <= 0) continue;
      // the forearm turns over its length, as a real one does, so that the hand can face another way than it was made
      const l1 = a.seg[0].len, l2 = a.seg[1].len, low = ease(l1 - .07 * k, l1 + .07 * k, t), turn = ease(l1 + l2 * .2, l1 + l2, t); w[ARM + s * 2] = rest * on * (1 - low); w[ARM + s * 2 + 1] = rest * on * low * (1 - turn); w[HAND + s] = rest * on * low * turn; got += rest * on;
    }
    rest -= got; got = 0;
    // the legs: under the hips, each side its own, split at the knee; cloth that hangs in front is shared between the two
    const under = ease(legs[0].hip[1] + .1 * k, legs[0].hip[1] - .12 * k, y);
    if (under > 0) for (let s = 0; s < 2; s++) {
      const g = legs[s], f = y > g.knee[1] ? [g.knee, g.hip] : [g.ankle, g.knee], m = Math.min(1, Math.max(0, (y - f[0][1]) / (f[1][1] - f[0][1]))), ax = f[0][0] + (f[1][0] - f[0][0]) * m, az = f[0][2] + (f[1][2] - f[0][2]) * m;
      const share = .03 * k + .09 * k * ease(.12 * k, .2 * k, x - ax), side = ease(-share, share, z * g.s), reach = .26 * k + .6 * k * ease(g.knee[1] + .12 * k, g.knee[1] - .1 * k, y), near = 1 - ease(reach, reach + .08 * k, Math.hypot(x - ax, z - az)), on = rest * under * side * near; if (on <= 0) continue;
      const low = ease(g.knee[1] + .07 * k, g.knee[1] - .07 * k, y); w[LEG + s * 2] = on * (1 - low); w[LEG + s * 2 + 1] = on * low; got += on;
    }
    w[BODY] = Math.max(0, rest - got);
    // the four joints that pull hardest
    let sum = 0; for (let q = 0; q < 4; q++) { let b = 0; for (let j = 1; j < BONES; j++) if (w[j] > w[b]) b = j; who[i * 4 + q] = b; how[i * 4 + q] = w[b]; sum += w[b]; w[b] = -1; }
    for (let q = 0; q < 4; q++) how[i * 4 + q] = Math.max(0, how[i * 4 + q]) / (sum || 1);
  }
  // where a cape has grown onto the body, the triangles between the two would be pulled into a web when the cape flies: they go
  if (cape) { const I = geometry.index, keep = []; for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), e = I.getX(t + 2), ca = behind[a], cb = behind[b], ce = behind[e]; if ((ca === cb && cb === ce) || Math.max(P.getY(a), P.getY(b), P.getY(e)) > capeTop) keep.push(a, b, e); } geometry.setIndex(keep); }
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(who, 4)); geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(how, 4));
}

// ---- The file, read once: one skin and one material for every figure of this champion
function load(id, finish) {
  if (!ready.has(id)) ready.set(id, import('./GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(new URL(`./mesh/${id}.glb`, import.meta.url).href)).then(file => {
    let skin = null; file.scene.traverse(o => { if (o.isMesh && !skin) skin = o; }); const rig = file.scene.userData.rig, material = skin.material; weigh(skin.geometry, rig);
    material.roughness = .6; material.metalness = .2; if (material.map) material.map.anisotropy = 4; if (finish) finish(material); return { geometry: skin.geometry, material, rig };
  }));
  return ready.get(id);
}

// ---- One figure: its own joints under the shared skin. Returns what figure() in models.js returns
function stand({ geometry, material, rig }) {
  const root = new T.Group(), body = joint(root, 0, 0, 0), p = { body }, bones = [body], H = rig.height, d = new T.Vector3(), hands = [];
  p.head = joint(body, rig.head[0], rig.head[1] - .02 * H, 0); bones.push(p.head);
  for (const a of rig.arms) {
    const S = V(a.shoulder), E = V(a.elbow), W = V(a.wrist), up = joint(body, S.x, S.y, S.z); aim(up, d.copy(E).sub(S).normalize());
    const low = joint(up, 0, -S.distanceTo(E), 0); aim(low, d.copy(W).sub(E).normalize().applyQuaternion(up.quaternion.clone().invert())); p[a.side < 0 ? 'armL' : 'armR'] = { a: up, b: low }; bones.push(up, low); hands.push([joint(low, 0, -E.distanceTo(W), 0), V(a.palm), a.side * (a.twist || 0)]);
  }
  for (const g of rig.legs) { const up = joint(body, ...g.hip), low = joint(up, g.knee[0] - g.hip[0], g.knee[1] - g.hip[1], g.knee[2] - g.hip[2]); p[g.side < 0 ? 'legL' : 'legR'] = { a: up, b: low }; bones.push(up, low); }
  const cape = rig.cape; p.cape = joint(body, cape ? cape[cape.length - 1][1] : 0, cape ? cape[cape.length - 1][0] + .08 * H : 1, 0); bones.push(p.cape, hands[0][0], hands[1][0]); if (!cape) delete p.cape;
  root.updateMatrixWorld(true); const mesh = new T.SkinnedMesh(geometry, material); mesh.bind(new T.Skeleton(bones), new T.Matrix4()); mesh.boundingSphere = new T.Sphere(new T.Vector3(0, H * .5, 0), H * 1.1); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
  // where the palms are in the frame of the forearms, for whatever the figure holds; how far the arms stood out when the skin was made
  p.hands = hands.map(([hand, at, turn]) => ({ hand, at: hand.worldToLocal(at), turn })); p.spread = Math.max(0, Math.abs(p.armR.a.rotation.x) - .27); p.gait = .78;
  // from here on the arms hang as animate() wants them: the forearm keeps only its sideways bend, and the hands turn their palms to the body
  for (const q of [p.armL, p.armR]) { q.a.rotation.set(0, 0, 0); q.b.rotation.z = 0; } for (const h of p.hands) h.hand.rotation.y = h.turn;
  return { root, part: p, height: H + .12 };
}

// The built figure v gives way to the mesh as soon as the file is there. What the built figure held in its hands (kept in its
// part as `held`: [joint, 'L' | 'R']) moves over to the new hands, and so do the flags animate() reads (heavy, staff, bow …)
export function dress(v, id, finish) {
  if (!MESHES.includes(id)) return null;
  return load(id, finish).then(file => {
    const m = stand(file), old = v.part, p = m.part, mine = v.own || v.root.children.slice();
    for (const key in old) if (!(key in p) && !['tail', 'veil', 'spider', 'tent', 'snail', 'held'].includes(key)) p[key] = old[key];
    // what was held lies in the new palm; it keeps the direction animate() gives it although the hand under it is turned,
    // and a heavy weapon stands in the hand, leaning away from the head, instead of lying along the forearm, so that the swing comes down from above
    for (const [j, side] of old.held || []) { const h = p.hands[side === 'L' ? 0 : 1]; h.hand.add(j); j.scale.setScalar(.84);   // weapons were enlarged for the big-headed built figures: back to scale for a figure of real proportions
      j.position.set(j.position.x + h.at.x, h.at.y + (j.position.y + .3), j.position.z + h.at.z); j.rotation.order = 'YZX'; j.rotation.y = -h.turn; if (p.heavy) { j.rotation.z = -1.15; j.rotation.x = (side === 'L' ? -1 : 1) * (p.spread + .3); } }
    for (const o of mine) { v.root.remove(o); o.traverse(q => { if (q.isMesh) q.geometry.dispose(); if (q.isSkinnedMesh) q.skeleton.dispose(); }); }
    for (const o of m.root.children.slice()) v.root.add(o);
    v.part = p; v.height = m.height; v.far = p.heavy ? 1.12 : 1.04;   // far: how much further back the camera of the pick stage stands
    v.own = v.root.children.filter(o => o === p.body || o.isSkinnedMesh); v.mesh = true; if (v.onswap) v.onswap(v); return v;
  }).catch(e => { console.warn('mesh', id, e); return v; });
}
