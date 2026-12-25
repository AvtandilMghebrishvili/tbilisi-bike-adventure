import { raw } from './unpack.js';
// Recorded human motion on the common skeleton: walks, idles, sitting, bike. Format, clips and recipes: notes/moves.md
// Every joint's rest orientation is "no rotation" (y up, facing +z), so the same turns fit any body in the same A-pose.
export const JOINTS = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];
export const PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20], NJ = 22, STRIDE = 91; // int16 per frame: pelvis xyz, 22 quaternions
export let M = null; let loading = null;
/** Loads models/moves.json + moves.bin once. → { fps, joints, rest, clips:{name:{n,dur,loop,speed,feet,grip,…}}, data } */
export function loadMoves(base = new URL('../models/', import.meta.url).href) {
  return loading ||= (async () => { const [j, b] = await Promise.all([fetch(base + 'moves.json').then(r => r.json()), raw(base + 'moves.bin')]); return setMoves(j, b); })();
}
export function setMoves(j, buf) { M = j; M.data = new Int16Array(buf); M.body = makeBody(j.rest); for (const k in j.clips) { const c = j.clips[k]; c.name = k; c.dur = (c.loop ? c.n : c.n - 1) / j.fps; } return M; }

/** A body: joint positions at rest [[x,y,z]×22] in JOINTS order, feet on y=0. `scale` = how much longer its legs are than the default body's. */
export function makeBody(rest) {
  const pos = new Float32Array(rest.flat()), off = new Float32Array(66), d = i => Math.hypot(off[i * 3], off[i * 3 + 1], off[i * 3 + 2]);
  for (let i = 0; i < NJ; i++) for (let a = 0; a < 3; a++) off[i * 3 + a] = pos[i * 3 + a] - (i ? pos[PARENT[i] * 3 + a] : 0);
  const b = { pos, off, leg: pos[1], scale: 1, thigh: d(15), calf: d(16), arm: d(8), fore: d(9) }; if (M?.body) b.scale = b.leg / M.body.leg; return b;
}
/** Pose of a clip at t seconds (loops wrap, others hold their ends). outQ 88 floats xyzw local turns, outP 3 floats: pelvis in metres for the default body, ground at y=0. */
export function sample(clip, t, outQ, outP) {
  const c = typeof clip === 'string' ? M.clips[clip] : clip, D = M.data, n = c.n; let f = t * M.fps; f = c.loop ? ((f % n) + n) % n : Math.min(n - 1, Math.max(0, f));
  const i = Math.min(n - 1, f | 0), k = f - i, j = i + 1 < n ? i + 1 : c.loop ? 0 : i, A = (c.o + i) * STRIDE, B = (c.o + j) * STRIDE;
  for (let a = 0; a < 3; a++) outP[a] = (D[A + a] * (1 - k) + D[B + a] * k) * 1e-4;
  for (let q = 0; q < 88; q += 4) { const a = A + 3 + q, b = B + 3 + q, s = D[a] * D[b] + D[a + 1] * D[b + 1] + D[a + 2] * D[b + 2] + D[a + 3] * D[b + 3] < 0 ? -k : k, x = D[a] * (1 - k) + D[b] * s, y = D[a + 1] * (1 - k) + D[b + 1] * s, z = D[a + 2] * (1 - k) + D[b + 2] * s, w = D[a + 3] * (1 - k) + D[b + 3] * s, l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); outQ[q] = x * l; outQ[q + 1] = y * l; outQ[q + 2] = z * l; outQ[q + 3] = w * l; }
  return c;
}
/** Blend pose b into a (a is changed). `from`..`to`: only those joints, e.g. 1..13 = upper body. */
export function mix(qa, pa, qb, pb, w, from = 0, to = NJ - 1) {
  if (!from) for (let a = 0; a < 3; a++) pa[a] += (pb[a] - pa[a]) * w;
  for (let q = from * 4; q <= to * 4; q += 4) { const s = qa[q] * qb[q] + qa[q + 1] * qb[q + 1] + qa[q + 2] * qb[q + 2] + qa[q + 3] * qb[q + 3] < 0 ? -w : w; let l = 0; for (let a = q; a < q + 4; a++) { qa[a] = qa[a] * (1 - w) + qb[a] * s; l += qa[a] * qa[a]; } l = 1 / Math.sqrt(l); for (let a = q; a < q + 4; a++) qa[a] *= l; }
}
const mul = (o, k, a, i, b, j) => { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const turn = (o, k, q, i, x, y, z) => { const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), t = 2 * (a * y - b * x); o[k] = x + w * u + b * t - c * v; o[k + 1] = y + w * v + c * u - a * t; o[k + 2] = z + w * t + a * v - b * u; };
/** Joint positions (outPos 66) and turns in body space (outRot 88). */
export function solve(Q, P, outRot, outPos, body = M.body) {
  for (let a = 0; a < 4; a++) outRot[a] = Q[a]; for (let a = 0; a < 3; a++) outPos[a] = P[a] * body.scale;
  for (let i = 1; i < NJ; i++) { const p = PARENT[i]; mul(outRot, i * 4, outRot, p * 4, Q, i * 4); turn(outPos, i * 3, outRot, p * 4, body.off[i * 3], body.off[i * 3 + 1], body.off[i * 3 + 2]); for (let a = 0; a < 3; a++) outPos[i * 3 + a] += outPos[p * 3 + a]; }
}
const _r = new Float32Array(88), _p = new Float32Array(66);
/** Skinning matrices, column-major, 22×16 floats: skinned = Σ weight · matrix[joint] · restVertex (skinIndex counts in JOINTS order; use with identity bind matrices). */
export function boneMatrices(Q, P, out, body = M.body, at = 0) {
  solve(Q, P, _r, _p, body); const R = body.pos;
  for (let i = 0; i < NJ; i++) {
    const q = i * 4, x = _r[q], y = _r[q + 1], z = _r[q + 2], w = _r[q + 3], m = at + i * 16, rx = R[i * 3], ry = R[i * 3 + 1], rz = R[i * 3 + 2], a = 1 - 2 * (y * y + z * z), b = 2 * (x * y + z * w), c = 2 * (x * z - y * w), d = 2 * (x * y - z * w), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z + x * w), g = 2 * (x * z + y * w), h = 2 * (y * z - x * w), k = 1 - 2 * (x * x + y * y);
    out[m] = a; out[m + 1] = b; out[m + 2] = c; out[m + 3] = 0; out[m + 4] = d; out[m + 5] = e; out[m + 6] = f; out[m + 7] = 0; out[m + 8] = g; out[m + 9] = h; out[m + 10] = k; out[m + 11] = 0;
    out[m + 12] = _p[i * 3] - a * rx - d * ry - g * rz; out[m + 13] = _p[i * 3 + 1] - b * rx - e * ry - h * rz; out[m + 14] = _p[i * 3 + 2] - c * rx - f * ry - k * rz; out[m + 15] = 1;
  }
  return out;
}
/** For crowds on the graphics card: every frame of the named clips as rows of 22×3 RGBA texels (the rows of each 3×4 skin matrix).
 *  → { data:Float32Array, width:66, height, rows:{name:{y,n,dur,speed,loop}} }; row = y + fract(t/dur)*n, blend two neighbouring rows (wrap inside the clip if it loops). */
export function bake(names = Object.keys(M.clips), body = M.body) {
  let h = 0; const rows = {}; for (const k of names) { const c = M.clips[k]; rows[k] = { y: h, n: c.n, dur: c.dur, speed: c.speed * body.scale, loop: c.loop }; h += c.n; }
  const data = new Float32Array(66 * 4 * h), Q = new Float32Array(88), P = new Float32Array(3), m = new Float32Array(352); let o = 0;
  for (const k of names) for (let f = 0; f < M.clips[k].n; f++) { sample(k, f / M.fps, Q, P); boneMatrices(Q, P, m, body); for (let i = 0; i < NJ; i++) for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) data[o++] = m[i * 16 + c * 4 + r]; }
  return { data, width: 66, height: h, rows };
}
/** Is a foot ('l'|'r') on the ground at t? */
export function planted(clip, foot, t) { const c = typeof clip === 'string' ? M.clips[clip] : clip, f = c.loop ? (((t * M.fps) % c.n) + c.n) % c.n : t * M.fps; for (const [a, b] of c.feet?.[foot] || []) if (f >= a && f < b || f + c.n >= a && f + c.n < b) return true; return false; }

/* ---- On the bike: worked out, not recorded, so that hands and feet meet whatever bike is given ----
   Bike space: metres, z forward, +x the rider's left, wheels on y=0. */
export const FIT = { bb: [0, .30, -.03], crank: .168, pedal: .142, sole: .014, saddle: [0, .99, -.275], grip: [.335, 1.121, .200], bar: [.86, -.06, -.51], lift: .076 };
const pool = Array.from({ length: 4096 }, () => new Float64Array(4)); let pi = 0; // scratch vectors, handed out in turn: nothing is allocated while riding
const V = (x, y, z, w = 0) => { const v = pool[pi = pi + 1 & 4095]; v[0] = x; v[1] = y; v[2] = z; v[3] = w; return v; };
const add = (a, b, k = 1) => V(a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k), sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(dot(a, a)), unit = a => { const l = 1 / (len(a) || 1); return V(a[0] * l, a[1] * l, a[2] * l); }, cross = (a, b) => V(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]), lerp = (a, b, k) => V(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
const qm = (a, b) => { const o = V(0, 0, 0); mul(o, 0, a, 0, b, 0); return o; }, qi = a => V(-a[0], -a[1], -a[2], a[3]), qv = (q, v) => { const o = V(0, 0, 0); turn(o, 0, q, 0, v[0], v[1], v[2]); return o; }, ax = (x, y, z, a) => { const s = Math.sin(a / 2); return V(x * s, y * s, z * s, Math.cos(a / 2)); };
const qn = q => { const l = 1 / Math.hypot(q[0], q[1], q[2], q[3]); return V(q[0] * l, q[1] * l, q[2] * l, q[3] * l); }, ql = (a, b, k) => { const s = dot(a, b) + a[3] * b[3] < 0 ? -k : k; return qn(V(a[0] * (1 - k) + b[0] * s, a[1] * (1 - k) + b[1] * s, a[2] * (1 - k) + b[2] * s, a[3] * (1 - k) + b[3] * s)); };
function basis(d, s) { // turn whose x is d and whose y is s made square to d
  const x = unit(d), y = unit(add(s, x, -dot(s, x))), z = cross(x, y), a = x[0], b = y[0], c = z[0], d1 = x[1], e = y[1], f = z[1], g = x[2], h = y[2], k = z[2], t = a + e + k;
  return qn(t > 0 ? V(h - f, c - g, d1 - b, 1 + t) : a > e && a > k ? V(1 + a - e - k, b + d1, c + g, h - f) : e > k ? V(b + d1, 1 + e - a - k, f + h, c - g) : V(c + g, f + h, 1 + k - a - e, d1 - b));
}
const _w = Array.from({ length: NJ }, () => new Float64Array(4)), Rj = (b, i) => V(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]), off = (b, i) => V(b.off[i * 3], b.off[i * 3 + 1], b.off[i * 3 + 2]), setW = (i, q) => _w[i].set(q);
const bone = (b, i, dir, side, restSide) => qm(basis(dir, side), qi(basis(off(b, i + 1), restSide)));
/** Two bones from A towards T, bending to `pole`. → middle joint; T is pulled in if too far. */
function bend(A, T, l1, l2, pole) { const d = sub(T, A), D = Math.min(len(d), (l1 + l2) * .9995), u = unit(d), p = unit(add(pole, u, -dot(pole, u))), c = Math.min(1, Math.max(-1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D))), T2 = add(A, u, D), K = add(add(A, u, l1 * c), p, l1 * Math.sqrt(1 - c * c)); T[0] = T2[0]; T[1] = T2[1]; T[2] = T2[2]; return K; }
const Z = new Float64Array([0, 0, 1, 0]);
/** Builds a whole pose from places: g = { hip, hipQ, lean (rad, chest over hips), roll, headQ, hand:[l,r], handQ:[l,r], ankle:[l,r], footQ:[l,r], knee:[l,r], toe:[l,r] }. */
function build(g, b, outQ, outP) {
  const chest = qm(g.hipQ, qm(ax(0, 0, 1, g.roll || 0), ax(1, 0, 0, g.lean))); setW(0, g.hipQ); for (let i = 1; i < 4; i++) setW(i, ql(g.hipQ, chest, i / 3)); setW(4, ql(chest, g.headQ, .45)); setW(5, g.headQ);
  const S = _spine(g, b);
  for (let s = 0; s < 2; s++) {
    const m = s ? -1 : 1, cl = 6 + s * 4, up = cl + 1, lo = cl + 2, ha = cl + 3, th = 14 + s * 4, ca = th + 1, fo = th + 2, ba = th + 3;
    const reach = sub(g.hand[s], add(S, qv(chest, add(off(b, cl), off(b, up))))), f = qv(qi(chest), reach), cq = qm(chest, qm(ax(0, 1, 0, -m * Math.max(-.1, Math.min(.35, (f[2] - .3) * 1.1))), ax(0, 0, 1, m * Math.max(-.12, Math.min(.3, (f[1] + .25) * .5))))); setW(cl, cq);
    const A = add(add(S, qv(chest, off(b, cl))), qv(cq, off(b, up))), T = add(g.hand[s], Z, 0), E = bend(A, T, b.arm, b.fore, qv(chest, V(m * .55, -.75, -.45))), U = sub(E, A), F = sub(T, E), rh = cross(off(b, lo), off(b, ha)), hinge = cross(U, F); setW(up, bone(b, up, U, hinge, rh)); let fq = bone(b, lo, F, hinge, rh);
    { const rel = qm(qi(fq), g.handQ[s]), d = unit(off(b, ha)), t = dot(rel, d), w = rel[3] < 0 ? -1 : 1; fq = qm(fq, qn(V(d[0] * t * w, d[1] * t * w, d[2] * t * w, Math.abs(rel[3]) + Math.hypot(t, rel[3])))); } setW(lo, fq); setW(ha, g.handQ[s]);
    const H = add(g.hip, qv(g.hipQ, off(b, th))), N = add(g.ankle[s], Z, 0), K = bend(H, N, b.thigh, b.calf, g.knee[s]), kn = add(K, lerp(H, N, .5), -1), side = dot(kn, kn) > 1e-5 ? add(unit(kn), unit(g.knee[s]), .15) : g.knee[s]; setW(th, bone(b, th, sub(K, H), side, Z)); setW(ca, bone(b, ca, sub(N, K), side, Z)); setW(fo, g.footQ[s]); setW(ba, g.toe ? g.toe[s] : g.footQ[s]);
  }
  for (let i = 0; i < NJ; i++) { const q = i ? qm(qi(_w[PARENT[i]]), _w[i]) : _w[0]; outQ.set(q, i * 4); } for (let a = 0; a < 3; a++) outP[a] = g.hip[a] / b.scale;
}
function _spine(g, b) { let p = g.hip; for (let i = 1; i < 4; i++) p = add(p, qv(_w[i - 1], off(b, i))); return p; } // where the chest joint sits
function chestAt(g, b, lean) { const c = qm(g.hipQ, ax(1, 0, 0, lean)); let p = g.hip; for (let i = 1; i < 4; i++) p = add(p, qv(i > 1 ? ql(g.hipQ, c, (i - 1) / 3) : g.hipQ, off(b, i))); return add(p, qv(c, add(off(b, 6), off(b, 7)))); }
function leanFor(g, b, want, lo) { const R = (b.arm + b.fore) * want, d = a => len(sub(g.hand[0], chestAt(g, b, a))); if (d(lo) < R) return lo; let hi = 1.25; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; d(m) > R ? lo = m : hi = m; } return lo; }
const G = { hip: 0, hipQ: 0, lean: 0, roll: 0, headQ: 0, hand: [0, 0], handQ: [0, 0], ankle: [0, 0], footQ: [0, 0], knee: [0, 0], toe: null };
function hands(g, f, b, st) { // wrists behind the grips, fingers over them; st = how far the bars are turned (rad, + to the left)
  for (let s = 0; s < 2; s++) { const m = s ? -1 : 1, q = ax(0, 1, 0, st || 0), c = V(0, f.grip[1], f.grip[2] + .1), bar = qv(q, V(m * f.bar[0], f.bar[1], f.bar[2])), fw = unit(cross(bar, V(0, m, 0))), at = add(c, qv(q, sub(V(m * f.grip[0], f.grip[1], f.grip[2]), c))), d = unit(add(fw, V(0, -.32, 0))); if (d[2] < 0) { d[0] = -d[0]; d[2] = -d[2]; } g.hand[s] = add(add(at, d, -.078), V(0, .034, 0)); const i = 9 + s * 4; g.handQ[s] = qm(basis(d, V(-bar[0], -bar[1], -bar[2])), qi(basis(V(m * .0445, -.0506, .0765), V(-m * .030, .010, .047)))); }
}
const pedalAt = (f, s, a) => { const k = s ? -1 : 1; return V(k * f.pedal + f.bb[0], f.bb[1] + k * f.crank * Math.cos(a) + f.sole, f.bb[2] + k * f.crank * Math.sin(a)); };
function foot(g, b, s, ball, th) { // ball of the foot held at `ball`; the heel lifts as far as the leg needs. → how much too short the leg still is
  const i = 16 + s * 4, H = add(g.hip, qv(g.hipQ, off(b, i - 2))), t = off(b, i + 1), max = (b.thigh + b.calf) * .988, N = a => sub(ball, qv(ax(1, 0, 0, a), t)), over = a => len(sub(N(a), H)) - max;
  if (over(th) > 0) { let lo = th, hi = Math.max(th, .85); if (over(hi) > 0) lo = hi; for (let n = 0; n < 9; n++) { const m = (lo + hi) / 2; over(m) > 0 ? lo = m : hi = m; } th = hi; }
  g.footQ[s] = ax(1, 0, 0, th); g.ankle[s] = N(th); return Math.max(0, over(th));
}
function onPedal(g, f, b, s, a, down = 0) { const ball = pedalAt(f, s, a); ball[1] += b.pos[(17 + s * 4) * 3 + 1]; ball[2] += .012; g.knee[s] = V(s ? -.09 : .09, .25, 1); return foot(g, b, s, ball, .16 - .2 * Math.sin(a + s * Math.PI + .35) + down); }
/** Rider on the bike. o = { crank: rad, 0 = left pedal up, growing forwards; stand 0..1; wheelie 0..1; pitch: how far the bike is tipped back (rad), steer: rad + left, look: rad + left, tilt: bike's lean (rad, + to the left) }.
 *  The pose is in bike space: put the figure in the same group as the bike. */
export function ridePose(o, outQ, outP, fit = FIT, b = M.body) {
  const a = o.crank || 0, st = o.stand || 0, w = o.wheelie || 0, sw = Math.sin(a), g = G, S = fit.saddle, bob = Math.cos(2 * a - .9);
  g.hip = V(-sw * (.006 + .035 * st), S[1] + fit.lift + st * (.045 + .018 * bob) + w * .012, S[2] + .012 + st * (.215 + .015 * bob) - w * .075);
  g.hipQ = qm(ax(0, 1, 0, sw * .035 * (1 + st)), qm(ax(0, 0, 1, sw * (.03 + .06 * st)), ax(1, 0, 0, .2 + st * .3 + w * .1)));
  g.hip[1] -= Math.max(onPedal(g, fit, b, 0, a, st * .12), onPedal(g, fit, b, 1, a, st * .12)); hands(g, fit, b, o.steer);
  g.lean = leanFor(g, b, .925 - .03 * st + .065 * w, .12); g.roll = -sw * (.02 + .07 * st); const lk = o.look || 0; g.headQ = qm(ax(0, 1, 0, lk + (o.steer || 0) * .5), qm(ax(0, 0, 1, -(o.tilt || 0) * .6), ax(1, 0, 0, .05 + (o.pitch || 0) * .9)));
  g.toe = null; onPedal(g, fit, b, 0, a, st * .12); onPedal(g, fit, b, 1, a, st * .12); build(g, b, outQ, outP);
}
/* Getting on from the left, the way one does on a low city bike: right leg steps through between saddle and bars and finds its pedal,
   a moment astride with the left foot down, then up on to the saddle.
   One row a key: time, hip xyz, hip turn (yaw, roll, pitch), left sole xyz, right sole xyz, toes-down l r, right knee points to xyz */
const KEYS = [
  [0, .400, .872, .000, .10, 0, .10, .330, 0, .020, .480, 0, -.090, 0, 0, 0, .1, 1],
  [.25, .385, .870, -.015, .08, -.06, .12, .330, 0, .020, .470, .12, -.030, 0, .35, 0, .3, 1],
  [.50, .340, .868, -.035, .02, -.20, .16, .330, 0, .020, .290, .46, .010, 0, .25, -.1, .7, .7],
  [.72, .270, .868, -.050, -.04, -.28, .20, .320, 0, .020, .050, .52, .040, 0, .15, -.3, .7, .7],
  [.92, .175, .870, -.035, -.04, -.20, .20, .305, 0, .020, -.140, .48, .060, .05, .15, -.2, .5, .8],
  [1.15, .070, .870, .020, 0, -.08, .20, .290, 0, .020, -.175, .42, .110, .05, .1, -.1, .35, 1],
  [1.38, .025, .872, .060, 0, -.02, .20, .285, 0, .020, 0, 0, 0, 0, .1, -.1, .25, 1],
  [1.62, .010, .905, .040, 0, .03, .24, .285, .01, .010, 0, 0, 0, .35, .1, -.1, .25, 1],
  [1.92, .000, 1.03, -.150, 0, .02, .26, .200, .13, -.110, 0, 0, 0, .55, .1, -.1, .25, 1],
  [2.20, 0, 0, 0, 0, 0, .20, 0, 0, 0, 0, 0, 0, 0, 0, -.09, .25, 1]];
export const MOUNT = { dur: 2.2, crank: 4.29 }; // crank: where the pedals must stand meanwhile: right one forward and high, ready to push
const _k = new Float64Array(18), _q2 = new Float32Array(88), _p2 = new Float32Array(3), _o = { crank: MOUNT.crank };
/** Getting on (t 0→MOUNT.dur) or, played backwards, off. Keep the cranks at MOUNT.crank. */
export function mountPose(t, outQ, outP, fit = FIT, b = M.body) {
  const n = KEYS.length; t = Math.min(MOUNT.dur, Math.max(0, t)); let i = 0; while (i < n - 2 && t > KEYS[i + 1][0]) i++;
  const A = KEYS[Math.max(0, i - 1)], B = KEYS[i], C = KEYS[i + 1], D = KEYS[Math.min(n - 1, i + 2)], h = C[0] - B[0], u = (t - B[0]) / h, a = MOUNT.crank, g = G;
  // the seated end and the pedals come from the bike itself
  const seat = V(0, fit.saddle[1] + fit.lift, fit.saddle[2] + .012), pr = pedalAt(fit, 1, a), pl = pedalAt(fit, 0, a), val = (K, j) => { const q = K === KEYS[n - 1]; if (q && j < 4) return seat[j - 1]; if (q && j > 6 && j < 10) return pl[j - 7]; if (K[0] >= 1.3 && j > 9 && j < 13) return pr[j - 10]; return K[j]; };
  for (let j = 1; j < 18; j++) { const p1 = val(B, j), p2 = val(C, j), m1 = B === A ? 0 : (p2 - val(A, j)) / (C[0] - A[0]) * h, m2 = C === D ? 0 : (val(D, j) - p1) / (D[0] - B[0]) * h, u2 = u * u, u3 = u2 * u; _k[j] = (j > 6 && j < 13 && Math.abs(p1 - p2) < 1e-6) ? p1 : (2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * p2 + (u3 - u2) * m2; }
  const k = _k, s = b.scale; g.hip = V(k[1], k[2] * (t < 1.7 ? s : 1), k[3]); g.hipQ = qm(ax(0, 1, 0, -k[4]), qm(ax(0, 0, 1, k[5]), ax(1, 0, 0, k[6]))); hands(g, fit, b, 0); g.lean = leanFor(g, b, .95, .1); g.roll = -k[5] * .75; g.headQ = qm(ax(0, 1, 0, -k[4] * .5), ax(1, 0, 0, .22 * (1 - t / MOUNT.dur) + .05)); g.toe = null;
  for (let q = 0; q < 2; q++) { const z = 7 + q * 3, w = Math.max(0, (t - 1.92) / .28); let th = k[13 + q]; if (w) { onPedal(g, fit, b, q, a); th += (2 * Math.atan2(g.footQ[q][0], g.footQ[q][3]) - th) * w; } foot(g, b, q, V(k[z], k[z + 1] + b.pos[(17 + q * 4) * 3 + 1], k[z + 2] + .012), th); g.knee[q] = q ? V(k[15], k[16], k[17]) : V(.12, .15, 1); }
  build(g, b, outQ, outP); if (t > 1.92) { ridePose(_o, _q2, _p2, fit, b); mix(outQ, outP, _q2, _p2, (t - 1.92) / .28); } // ends exactly in the riding pose
}

/** Looks at the clips: p.clips = names, p.n = moments side by side, p.gap / p.row = metres apart, p.turn = facing. */
export async function lab({ scene, T, p }) {
  await loadMoves(); const mat = c => new T.MeshStandardMaterial({ color: c, roughness: .8 }), C = { l: mat(0xb8453a), r: mat(0x3d63a8), m: mat(0x4a4d52), s: mat(0xc79a78) }, up = new T.Vector3(0, 1, 0), v = new T.Vector3(), w = new T.Vector3(), figs = [], n = p.n || 8, names = p.clips || (p.ride ? [] : Object.keys(M.clips)), gap = p.gap || .9;
  const RAD = [0, .13, .125, .13, .055, .05, .05, .055, .046, .038, .05, .055, .046, .038, .08, .078, .056, .045, .08, .078, .056, .045];
  const fig = (x, z, fn) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = p.turn || 0; const parts = []; for (let i = 1; i < NJ; i++) { const m = new T.Mesh(new T.CapsuleGeometry(1, 1, 4, 10), C[JOINTS[i].slice(-2) === '_l' ? 'l' : JOINTS[i].slice(-2) === '_r' ? 'r' : 'm']); m.castShadow = true; g.add(m); parts.push(m); } const hd = new T.Mesh(new T.SphereGeometry(.1, 18, 14), C.s), nose = new T.Mesh(new T.SphereGeometry(.022, 8, 8), C.s); hd.scale.set(.82, 1.2, 1); hd.castShadow = true; g.add(hd, nose); const tips = [0, 1].map(s => { const m = new T.Mesh(new T.BoxGeometry(.03, .085, .16), C.s), t = new T.Mesh(new T.BoxGeometry(.085, .035, .11), C[s ? 'r' : 'l']); m.castShadow = t.castShadow = true; g.add(m, t); return [m, t]; }); scene.add(g); figs.push({ g, parts, hd, nose, tips, fn }); };
  names.forEach((k, r) => { for (let i = 0; i < n; i++) fig((i - (n - 1) / 2) * gap, -r * (p.row || 1.6), (q, P, t) => { const c = M.clips[k]; sample(k, t + c.dur * i / (c.loop ? n : n - 1), q, P); if (p.go) P[2] += c.speed * (c.dur * i / n); }); });
  if (p.ride) { // the real bike under figures: [{x, mount:t} or {x, crank, stand, wheelie, pitch, steer …}]
    const { glb } = await import('./unpack.js'), B = (await glb(new URL('../models/bike.bin', import.meta.url).href)).scene, grey = mat(0x55595e); grey.metalness = .3;
    for (const o of p.ride) { fig(o.x, o.z || 0, (q, P) => o.mount != null ? mountPose(o.mount, q, P) : ridePose(o, q, P)); const f = figs.at(-1).g, a = o.mount != null ? MOUNT.crank : o.crank || 0, put = (k, x, y, z, rx = 0, ry = 0) => { let m; B.traverse(e => { if (e.isMesh && e.name === k + 'L') m = e; }); if (!m) return; const g = new T.Group(), c = new T.Mesh(m.geometry, grey); m.updateMatrix(); c.applyMatrix4(m.matrix); c.castShadow = true; g.add(c); g.position.set(x, y, z); g.rotation.set(rx, ry, 0); f.add(g); };
      for (const k of ['bars', 'front', 'frame']) put(k, 0, 0, 0); put('wheelF', 0, .335, .62); put('wheelR', 0, .335, -.5); put('crank', ...FIT.bb, a); for (const m of [1, -1]) put('pedal', m * .087, FIT.bb[1] + m * .168 * Math.cos(a), FIT.bb[2] + m * .168 * Math.sin(a), 0, m < 0 ? Math.PI : 0); if (o.pitch) { const c = Math.cos(o.pitch), n = Math.sin(o.pitch), y = .335 - .335 * c + .5 * n, h = p.turn || 0, d = -.5 + .5 * c + .335 * n; f.rotation.set(-o.pitch, h, 0, 'YXZ'); f.position.x += Math.sin(h) * d; f.position.z += Math.cos(h) * d; f.position.y = y; } if (o.yaw != null) f.rotation.y = o.yaw; }
  }
  const Q = new Float32Array(88), P = new Float32Array(3), R = new Float32Array(88), X = new Float32Array(66), q = new T.Quaternion(), at = i => new T.Vector3(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]);
  return t => { for (const f of figs) { f.fn(Q, P, t); solve(Q, P, R, X); for (let i = 1; i < NJ; i++) { const a = at(PARENT[i]), b = at(i), m = f.parts[i - 1], L = a.distanceTo(b), r = RAD[i]; m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(up, b.sub(a).normalize()); m.scale.set(r, Math.max(.02, L / 3 + r * .33), r); } q.fromArray(R, 20); f.hd.position.copy(at(5)).add(v.set(0, .09, .02).applyQuaternion(q)); f.hd.quaternion.copy(q); f.nose.position.copy(at(5)).add(v.set(0, .075, .125).applyQuaternion(q)); [9, 13].forEach((h, s) => { q.fromArray(R, h * 4); f.tips[s][0].position.copy(at(h)).add(v.set((s ? -1 : 1) * .045, -.05, .075).applyQuaternion(q)); f.tips[s][0].quaternion.copy(q).multiply(new T.Quaternion().setFromUnitVectors(w.set(0, 0, 1), v.set((s ? -1 : 1) * .0445, -.0506, .0765).normalize())); q.fromArray(R, (17 + s * 4) * 4); f.tips[s][1].position.copy(at(17 + s * 4)).add(v.set(0, .009, .035).applyQuaternion(q)); f.tips[s][1].quaternion.copy(q); }); } };
}
