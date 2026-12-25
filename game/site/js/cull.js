// Who is drawn when. One hook in front of every draw call of the city's scene: what stands behind the houses round the rider, what is smaller than a pixel
// and what a ring of the sun's shadow picture cannot hold is left out. Three helpers:
//   sorted(mesh)  - sorts a big mesh of a tile by place (25 m cells) and by size of its parts, so that a pass draws only the pieces it needs, still in one call;
//   Pack          - thousands of far things (houses, roofs) kept by tile and copied into one instanced mesh for what is in view;
//   userData.rings on an object or a group above it: bits of the shadow rings it throws a shadow in (1 nearest … 8 farthest).
import * as T from '../lib/three.module.js';
import { W, TS } from './world.js';
import { shared } from './sky.js';
const STILL = typeof location !== 'undefined' && /[?&]still/.test(location.search);
export const now = { on: false, pass: -1, eye: new T.Vector3(), dir: new T.Vector3(), focal: 700, high: 0, texel: 0, half: 0, planes: null, off: /[?&]nocull/.test(globalThis.location?.search || ''), px: 1.7, frame: 0, ref: false }, packs = [];
let px0 = 1.7, thrift = 0; export const quality = l => { px0 = { low: 2.6, mid: 1.9, high: 1.4, max: 1 }[l] || 1.6; now.px = px0 * (1 + .3 * thrift); };
// 0-3: how much must be saved right now (main.js, by the measured frame time): small far parts go first, without new shaders and without a jerk
export const spare = n => { thrift = n; now.px = px0 * (1 + .3 * n); };

/* ---------- the skyline round the eye ---------- */
// For N directions the lowest line under which nothing behind the houses can be seen, for houses nearer than BAND[b]. Only walls that fill a direction completely count.
const N = 720, BAND = [22, 45, 85, 150, 260], NB = BAND.length, HOR = BAND.map(() => new Float32Array(N)), TAU = Math.PI * 2, wrap = a => a - TAU * Math.floor(a / TAU + .5); let hx0 = 1e9, hy0 = 0, hz0 = 0, hv = -1, useful = false;
function skyline(p) {
  const B = W.b; useful = false; if (!B || now.high > 90) return; if (Math.abs(p.x - hx0) + Math.abs(p.y - hy0) + Math.abs(p.z - hz0) < .02 && hv === W.flagV) { useful = true; return; } hx0 = p.x; hy0 = p.y; hz0 = p.z; hv = W.flagV; useful = true; for (const h of HOR) h.fill(-9);
  const R = 262, i0 = Math.max(0, Math.floor((p.x - R - W.X0) / TS)), i1 = Math.min(W.TX - 1, Math.floor((p.x + R - W.X0) / TS)), j0 = Math.max(0, Math.floor((p.z - R - W.Z0) / TS)), j1 = Math.min(W.TZ - 1, Math.floor((p.z + R - W.Z0) / TS)), bin = N / TAU;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let t = j * W.TX + i, b = W.bFirst[t]; b < W.bFirst[t + 1]; b++) {
    if (B.kind[b] === 8 || B.mh[b] > .5 || B.fill[b] < .88) continue; const dx = B.x[b] - p.x, dz = B.z[b] - p.z, dd = dx * dx + dz * dz; if (dd > R * R) continue; const f = B.fill[b] * .98, hx = B.w[b] / 2 * f, hz = B.d[b] / 2 * f, a = B.a[b], c = Math.cos(a), s = Math.sin(a), ex = -(dx * c + dz * s), ez = dx * s - dz * c;
    if (Math.abs(ex) < hx + .3 && Math.abs(ez) < hz + .3) continue; const top = B.y[b] + B.h[b] - .3 - p.y, m = Math.atan2(-ez, -ex); let lo = 0, hi = 0; for (let q = 0; q < 4; q++) { const w = wrap(Math.atan2((q & 1 ? hz : -hz) - ez, (q & 2 ? hx : -hx) - ex) - m); if (w < lo) lo = w; if (w > hi) hi = w; } if (hi - lo > 3.1) continue;
    const k0 = Math.ceil((m + a + lo) * bin), k1 = Math.floor((m + a + hi) * bin); if (k1 <= k0) continue; let last = 0;
    for (let k = k0; k <= k1; k++) { const g = k / bin - a, u = Math.cos(g), v = Math.sin(g), tx = u > 1e-6 ? (-hx - ex) / u : u < -1e-6 ? (hx - ex) / u : -1e9, tz = v > 1e-6 ? (-hz - ez) / v : v < -1e-6 ? (hz - ez) / v : -1e9, d = Math.max(tx, tz, .5); if (k > k0) { const far = Math.max(d, last), e = top > 0 ? top / far : top / Math.min(d, last); let q = 0; while (q < NB && BAND[q] < far) q++; if (q < NB) { const o = ((k - 1) % N + N) % N, H = HOR[q]; if (e > H[o]) H[o] = e; } } last = d; }
  }
  for (let q = 1; q < NB; q++) { const A = HOR[q - 1], H = HOR[q]; for (let k = 0; k < N; k++) if (A[k] > H[k]) H[k] = A[k]; }
}
// Is the box x0..x1, z0..z1, up to height top, wholly behind houses?
export function hidden(x0, z0, x1, z1, top) {
  if (!useful || now.ref) return false; const p = now.eye, nx = Math.max(x0 - p.x, 0, p.x - x1), nz = Math.max(z0 - p.z, 0, p.z - z1), dn = Math.hypot(nx, nz); if (dn < BAND[0]) return false; let q = NB - 1; while (BAND[q] > dn) q--;
  const h = top - p.y, e = h > 0 ? h / dn : h / Math.hypot(Math.max(Math.abs(x0 - p.x), Math.abs(x1 - p.x)), Math.max(Math.abs(z0 - p.z), Math.abs(z1 - p.z))), m = Math.atan2((z0 + z1) / 2 - p.z, (x0 + x1) / 2 - p.x); let lo = 0, hi = 0;
  for (let c = 0; c < 4; c++) { const w = wrap(Math.atan2((c & 1 ? z1 : z0) - p.z, (c & 2 ? x1 : x0) - p.x) - m); if (w < lo) lo = w; if (w > hi) hi = w; } const H = HOR[q], k1 = Math.floor((m + hi) * N / TAU); for (let k = Math.floor((m + lo) * N / TAU); k <= k1; k++) if (H[(k % N + N) % N] < e) return false; return true;
}
const outside = (P, x0, y0, z0, x1, y1, z1, m = 0) => { for (let i = 0; i < 6; i++) { const n = P[i].normal; if ((n.x > 0 ? x1 : x0) * n.x + (n.y > 0 ? y1 : y0) * n.y + (n.z > 0 ? z1 : z0) * n.z + P[i].constant < -m) return true; } return false; };

/* ---------- a mesh sorted by place and size ---------- */
const CELL = 25, SIZE = [1.2, .5, .22, .1, 0], NC = SIZE.length, BIG = 1500 * 3; let upS = new Int32Array(0), bbS = new Float32Array(0), taken = false;
export function* sorting(mesh, parts = true) {
  const g = mesh.geometry, I = g.index, A = g.attributes.position; if (!I || !A || g.userData.cells || I.count < BIG || g.isInstancedBufferGeometry || mesh.isInstancedMesh || g.groups.length || g.drawRange.start || g.drawRange.count !== Infinity) return; g.userData.cells = { n: 0 };
  const X = I.array, n = I.count, V = A.count, off = A.offset || 0, st = A.data?.stride || A.itemSize, P = A.data?.array || A.array, q = A.normalized ? 1 / (P instanceof Int16Array ? 32767 : P instanceof Uint16Array ? 65535 : 127) : 1; 
  // two of these may be under way at once (a tile and a landmark): the second one brings its own paper
  const mine = !taken && parts; if (mine) { taken = true; if (upS.length < V) { upS = new Int32Array(V * 1.3 | 0); bbS = new Float32Array(upS.length * 6); } } const up = mine ? upS : new Int32Array(parts ? V : 0), bb = mine ? bbS : new Float32Array(parts ? V * 6 : 0), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, REST = 65535 * 3; try {
  if (parts) { for (let i = 0; i < V; i++) up[i] = i; for (let i = 0; i < n; i += 3) { if (i % REST === 0 && i) yield; const a = root(X[i]), b = root(X[i + 1]); if (a !== b) up[b] = a; const c = root(X[i + 2]); if (c !== a) up[c] = a; } yield; }
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0, o = off; i < V; i++, o += st) { const x = P[o] * q, z = P[o + 2] * q; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } const nx = Math.max(1, Math.min(16, Math.ceil((x1 - x0) / CELL))), nz = Math.max(1, Math.min(16, Math.ceil((z1 - z0) / CELL))), kx = nx / Math.max(x1 - x0, .01), kz = nz / Math.max(z1 - z0, .01);
  if (parts) { for (let i = 0; i < V; i++) { const o = i * 6; bb[o] = bb[o + 1] = bb[o + 2] = 1e9; bb[o + 3] = bb[o + 4] = bb[o + 5] = -1e9; } for (let i = 0, o = off; i < V; i++, o += st) { const r = root(i) * 6; for (let k = 0; k < 3; k++) { const v = P[o + k] * q; if (v < bb[r + k]) bb[r + k] = v; if (v > bb[r + k + 3]) bb[r + k + 3] = v; } } yield; }
  const m = n / 3, key = new Uint16Array(m), cnt = new Uint32Array(nx * nz * NC + 1), cell = (x, z) => Math.min(nz - 1, (z - z0) * kz | 0) * nx + Math.min(nx - 1, (x - x0) * kx | 0);
  for (let i = 0; i < m; i++) {
    if (i % 40000 === 39999) yield; let c, l = 0; const a = X[i * 3]; if (parts) { const r = root(a) * 6, ex = bb[r + 3] - bb[r], ey = bb[r + 4] - bb[r + 1], ez = bb[r + 5] - bb[r + 2], M = Math.max(ex, ey, ez), s = ex + ey + ez - M - Math.min(ex, ey, ez), z = Math.max(Math.sqrt(M * s), M * .3); while (z < SIZE[l]) l++; if (M < 30) c = cell((bb[r] + bb[r + 3]) / 2, (bb[r + 2] + bb[r + 5]) / 2); }
    if (c === undefined) { const b = X[i * 3 + 1], d = X[i * 3 + 2]; c = cell((P[off + a * st] + P[off + b * st] + P[off + d * st]) * q / 3, (P[off + a * st + 2] + P[off + b * st + 2] + P[off + d * st + 2]) * q / 3); } key[i] = c * NC + l; cnt[key[i] + 1]++;
  } yield;
  for (let i = 1; i < cnt.length; i++) cnt[i] += cnt[i - 1]; const at = cnt.slice(), Y = new X.constructor(n), C = nx * nz, box = new Float32Array(C * 6); for (let c = 0; c < C; c++) { box[c * 6] = box[c * 6 + 1] = box[c * 6 + 2] = 1e9; box[c * 6 + 3] = box[c * 6 + 4] = box[c * 6 + 5] = -1e9; }
  for (let i = 0; i < m; i++) { if (i % 40000 === 39999) yield; const o = at[key[i]]++ * 3, b = (key[i] / NC | 0) * 6; for (let k = 0; k < 3; k++) { const v = Y[o + k] = X[i * 3 + k], p = off + v * st; for (let e = 0; e < 3; e++) { const w = P[p + e] * q; if (w < box[b + e]) box[b + e] = w; if (w > box[b + e + 3]) box[b + e + 3] = w; } } }
  X.set(Y); if (I.addUpdateRange) I.needsUpdate = true; const id = []; for (let c = 0; c < C; c++) if (cnt[(c + 1) * NC] > cnt[c * NC]) id.push(c); g.userData.cells = { n: id.length, id, cnt, box, S: new Int32Array(id.length), E: new Int32Array(id.length) }; } finally { if (mine) taken = false; }
}
export const sorted = (mesh, parts) => { for (const _ of sorting(mesh, parts)); };
export function* sortAll(group) { const L = []; group.traverse(m => { if (m.isMesh) L.push(m); }); for (const m of L) yield* sorting(m); group.userData.sort = 1; }
const wait = [];
// the boxes of a mesh that is turned or scaled, in the world; made again only if it moves
function turned(o, C, e) {
  const u = o.userData; let w = u._w; if (w && w.C === C && w.a === e[0] && w.x === e[12] && w.y === e[13] && w.z === e[14]) return w.box; const n = C.box.length, B = new Float32Array(n); for (let i = 0; i < n; i += 6) for (let k = 0; k < 3; k++) { let m = e[12 + k], r = 0; for (let j = 0; j < 3; j++) { const a = e[j * 4 + k]; m += a * (C.box[i + j] + C.box[i + j + 3]) / 2; r += Math.abs(a) * (C.box[i + j + 3] - C.box[i + j]) / 2; } B[i + k] = m - r; B[i + k + 3] = m + r; } u._w = { C, a: e[0], x: e[12], y: e[13], z: e[14], box: B }; return B;
}
function cells(g, o, gl) { // which stretches of the index this pass needs; false = none
  if (g.userData.cells.pick) return g.userData.cells.pick(g.userData.cells, now, outside, hidden); const C = g.userData.cells, e = o.matrixWorld.elements, flat = e[0] === 1 && e[5] === 1 && e[10] === 1, X = flat ? e[12] : 0, Y = flat ? e[13] : 0, Z = flat ? e[14] : 0, box = flat ? C.box : turned(o, C, e), P = now.planes, main = now.pass < 0, p = now.eye, { S, E, cnt, id } = C; let r = 0, last = -1, pre = NC; if (!main) { pre = 0; while (pre < NC && (now.ref || (pre ? SIZE[pre - 1] : 9) > now.texel * 1.25)) pre++; pre ||= 1; }
  for (let i = 0; i < C.n; i++) {
    const c = id[i], b = c * 6, x0 = box[b] + X, y0 = box[b + 1] + Y, z0 = box[b + 2] + Z, x1 = box[b + 3] + X, y1 = box[b + 4] + Y, z1 = box[b + 5] + Z; if (outside(P, x0, y0, z0, x1, y1, z1)) continue;
    if (main) { if (hidden(x0, z0, x1, z1, y1)) continue; const d = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(y0 - p.y, 0, p.y - y1), Math.max(z0 - p.z, 0, p.z - z1)), s = now.ref ? 0 : d * now.px / now.focal; pre = 1; while (pre < NC && SIZE[pre - 1] > s) pre++; }
    const a = cnt[c * NC] * 3, z = cnt[c * NC + pre] * 3; if (z <= a) continue; if (a === last) E[r - 1] = z; else { S[r] = a; E[r++] = z; } last = z;
  } return C.r = r;
}

/* ---------- things by the thousand, by tile ---------- */
// attrs: { name: [Array, size, normalized] } for n things sorted by tile and, inside a tile, big before small; first[tile] = where a tile starts; size[i] in metres.
export class Pack {
  constructor(base, attrs, first, size, tall, material, depth, o = {}) {
    Object.assign(this, { base, attrs, first, size, px: o.px || 1.6, skip: o.skip || (() => false), depth }); const nt = W.TX * W.TZ; this.y0 = new Float32Array(nt).fill(1e9); this.y1 = new Float32Array(nt).fill(-1e9); for (let t = 0; t < nt; t++) for (let i = first[t]; i < first[t + 1]; i++) { const [a, b] = tall(i); if (a < this.y0[t]) this.y0[t] = a; if (b > this.y1[t]) this.y1[t] = b; }
    this.used = []; for (let t = 0; t < nt; t++) if (first[t + 1] > first[t]) this.used.push(t); this.g = new T.Group(); this.sets = []; for (let i = -1; i < (o.cast ? 4 : 0); i++) { const m = new T.Mesh(this.geo(16), material); m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = i < 0; m.castShadow = i >= 0; m.customDepthMaterial = depth; m.userData.only = i; this.g.add(m); this.sets.push({ m, cap: 16, n: 0 }); } packs.push(this);
  }
  geo(cap) { const g = new T.InstancedBufferGeometry(); g.index = this.base.index; for (const k in this.base.attributes) g.attributes[k] = this.base.attributes[k]; for (const k in this.attrs) { const [a, s, z] = this.attrs[k], b = new T.InstancedBufferAttribute(new a.constructor(cap * s), s, z); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); } g.instanceCount = 0; return g; }
  // pick(t) → smallest size wanted of tile t, or -1 for none
  fill(i, pick) {
    const S = this.sets[i], L = this.L ||= []; L.length = 0; let n = 0; const F = this.first, z = this.size; for (const t of this.used) { if (this.skip(t)) continue; const s = pick(t); if (s < 0) continue; let a = F[t], b = F[t + 1]; if (s > 0) { let lo = a, hi = b; while (lo < hi) { const m = lo + hi >> 1; if (z[m] >= s) lo = m + 1; else hi = m; } b = lo; } if (b > a) { const q = L.length; if (q && L[q - 1] === a) L[q - 1] = b; else L.push(a, b); n += b - a; } }
    if (n > S.cap) { S.cap = n * 1.25 | 0; const g = this.geo(S.cap), o = S.m.geometry; S.m.geometry = g; for (const k in this.base.attributes) delete o.attributes[k]; o.index = null; o.dispose(); }
    const g = S.m.geometry; for (const k in this.attrs) { const [a, s] = this.attrs[k], b = g.attributes[k]; let o = 0; for (let q = 0; q < L.length; q += 2) { b.array.set(a.subarray(L[q] * s, L[q + 1] * s), o); o += (L[q + 1] - L[q]) * s; } b.clearUpdateRanges(); if (o) { b.addUpdateRange(0, o); b.needsUpdate = true; } } g.instanceCount = S.n = n;
  }
  main() {
    const p = now.eye, P = now.planes, low = now.high < 90, f = now.focal / this.px / (now.px / 1.9) / (low ? 1 : 1.3), F = this; this.fill(0, t => {
      const x0 = W.X0 + t % W.TX * TS - 14, z0 = W.Z0 + (t / W.TX | 0) * TS - 14, x1 = x0 + TS + 28, z1 = z0 + TS + 28, y0 = F.y0[t], y1 = F.y1[t], d = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(y0 - p.y, 0, p.y - y1), Math.max(z0 - p.z, 0, p.z - z1));
      if (outside(P, x0, y0, z0, x1, y1, z1, 6 + d * .06) || low && hidden(x0, z0, x1, z1, y1)) return -1; return now.ref ? 0 : d / f; });
  }
  ring(i, h, eye) { const s = now.ref ? 0 : now.texel * 1.6, P = now.planes; if (this.sets.length > 1) this.fill(i + 1, t => { const x0 = W.X0 + t % W.TX * TS, z0 = W.Z0 + (t / W.TX | 0) * TS; return outside(P, x0, this.y0[t], z0, x0 + TS, this.y1[t], z0 + TS, 10) ? -1 : s; }); }
}

/* ---------- parts by the thousand, tile by tile ---------- */
// Window frames, pipes, balconies, bushes: every tile has its own instanced mesh of each kind, and a card can only draw such a mesh whole. A Flock takes all meshes of one kind (flock(mesh, key)), sorts what is in them
// by 25 m cells and size, and copies the cells a picture needs, down to parts of a pixel or two, into one mesh for the whole neighbourhood. The meshes themselves stay in their tiles, for disposal and .visible, but are not drawn.
// Their numbers must not change after they were handed in. Shadows only in the two near rings.
const flocks = now.flocks = new Map(), NOW = new T.Vector3(), one1 = o => { const e = o.matrixWorld.elements; return Math.abs(e[0] - 1) + Math.abs(e[5] - 1) + Math.abs(e[10] - 1) < 1e-6; };
export const flock = (mesh, key = mesh.geometry.uuid + mesh.material.uuid) => { if (now.off || !mesh) return mesh; let f = flocks.get(key); if (!f) flocks.set(key, f = new Flock(mesh)); f.S.push({ m: null, w: new WeakRef(mesh) /* a tile may be thrown away before anybody saw it */, on: false }); return mesh; };
const slim = m => ({ name: m.name, geometry: m.geometry, material: m.material, castShadow: m.castShadow, customDepthMaterial: m.customDepthMaterial, renderOrder: m.renderOrder, position: m.position.clone() }); // without its tile
class Flock {
  constructor(m) { this.like = slim(m); this.S = []; this.inst = !!m.isInstancedMesh; this.st = this.inst ? 16 : m.geometry.attributes.iP.data.stride; this.at = this.inst ? 12 : 0; this.O = new T.Vector3(); this.sets = null; this.sig = -1; this.parts = !this.inst && m.renderOrder < 2; }
  start(scene) {
    const l = this.like, G = l.geometry; if (!this.inst) this.O.copy(l.position); else { G.boundingSphere || G.computeBoundingSphere(); this.R = G.boundingSphere.radius + G.boundingSphere.center.length(); }
    this.sets = [-1, 0, 1].map(i => { if (i >= 0 && !l.castShadow) return null; let m; if (this.inst) m = new T.InstancedMesh(G, l.material, 256); else m = new T.Mesh(this.geo(256), l.material); m.name = 'flock' + (l.name || ''); m.frustumCulled = m.matrixAutoUpdate = false; m.receiveShadow = i < 0; m.castShadow = i >= 0; m.customDepthMaterial = l.customDepthMaterial; m.renderOrder = l.renderOrder; m.userData.only = i; scene.add(m); return { m, i, n: 0, cap: 256, x: 1e9, y: 0, z: 0, d: new T.Vector3(), sig: -1 }; });
    this.move();
  }
  geo(cap) { const g = new T.InstancedBufferGeometry(), b = this.like.geometry, B = this.base ||= Object.fromEntries(Object.entries(b.attributes).filter(a => !a[1].isInterleavedBufferAttribute).map(([k, a]) => [k, new T.BufferAttribute(a.array, a.itemSize, a.normalized)])); g.index = this.index ||= new T.BufferAttribute(b.index.array, 1); for (const k in B) g.attributes[k] = B[k]; const ib = new T.InstancedInterleavedBuffer(new Float32Array(cap * this.st), this.st); ib.setUsage(T.DynamicDrawUsage); for (const k in b.attributes) { const a = b.attributes[k]; if (a.isInterleavedBufferAttribute) g.setAttribute(k, new T.InterleavedBufferAttribute(ib, a.itemSize, a.offset, a.normalized)); } g.instanceCount = 0; g.userData.ib = ib; return g; }
  move() { for (const s of this.sets) if (s) { if (!this.inst) s.m.position.copy(this.O); s.m.updateMatrix(); s.m.updateMatrixWorld(true); s.sig = -1; } }
  // the numbers of one mesh, by cell and size
  take(s) {
    const { m } = s, st = this.st, A = this.inst ? m.instanceMatrix.array : m.geometry.attributes.iP.data.array, n = this.inst ? m.count : m.geometry.instanceCount, e = m.matrixWorld.elements, dx = e[12] - this.O.x, dy = e[13] - this.O.y, dz = e[14] - this.O.z, /* instanced ones too: plants put into a group that is set down somewhere were all drawn at Freedom Square */ ox = this.inst ? 0 : this.O.x, oy = this.inst ? 0 : this.O.y, oz = this.inst ? 0 : this.O.z, at = this.at; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0, o = at; i < n; i++, o += st) { const x = A[o], z = A[o + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } const nx = Math.max(1, Math.min(12, Math.ceil((x1 - x0) / CELL))), nz = Math.max(1, Math.min(12, Math.ceil((z1 - z0) / CELL))), kx = nx / Math.max(x1 - x0, .01), kz = nz / Math.max(z1 - z0, .01), C = nx * nz, cnt = new Uint32Array(C * NC + 1), key = new Uint16Array(n), box = new Float32Array(C * 6);
    for (let c = 0; c < C; c++) { box[c * 6] = box[c * 6 + 1] = box[c * 6 + 2] = 1e9; box[c * 6 + 3] = box[c * 6 + 4] = box[c * 6 + 5] = -1e9; }
    for (let i = 0; i < n; i++) { const o = i * st, x = A[o + at], y = A[o + at + 1], z = A[o + at + 2]; let l = 0, r; if (this.inst) r = this.R * Math.max(Math.hypot(A[o], A[o + 1], A[o + 2]), Math.hypot(A[o + 4], A[o + 5], A[o + 6])); else { const a = Math.abs(A[o + 3]), b = Math.abs(A[o + 4]), c = Math.abs(A[o + 5]); r = Math.hypot(a, b, c) * .75; if (this.parts) { const M = Math.max(a, b, c), q = a + b + c - M - Math.min(a, b, c), v = Math.max(Math.sqrt(M * q), M * .3); while (v < SIZE[l]) l++; } }
      const c = Math.min(nz - 1, (z - z0) * kz | 0) * nx + Math.min(nx - 1, (x - x0) * kx | 0), b = c * 6; key[i] = c * NC + l; cnt[key[i] + 1]++; if (x - r < box[b]) box[b] = x - r; if (y - r < box[b + 1]) box[b + 1] = y - r; if (z - r < box[b + 2]) box[b + 2] = z - r; if (x + r > box[b + 3]) box[b + 3] = x + r; if (y + r > box[b + 4]) box[b + 4] = y + r; if (z + r > box[b + 5]) box[b + 5] = z + r; }
    for (let i = 1; i < cnt.length; i++) cnt[i] += cnt[i - 1]; const to = cnt.slice(), D = new Float32Array(n * st); for (let i = 0; i < n; i++) { const o = i * st, p = to[key[i]]++ * st; for (let k = 0; k < st; k++) D[p + k] = A[o + k]; D[p + at] += dx; D[p + at + 1] += dy; D[p + at + 2] += dz; }
    const id = []; for (let c = 0; c < C; c++) if (cnt[(c + 1) * NC] > cnt[c * NC]) id.push(c); for (const c of id) { const b = c * 6; for (const k of [0, 3]) { box[b + k] += dx + ox; box[b + k + 1] += dy + oy; box[b + k + 2] += dz + oz; } } Object.assign(s, { D, cnt, box, id, reach: m.userData.reach || 1e9 }); m.layers.mask = 0; if (!this.inst) m.geometry.attributes.iP.data.array = D; /* one copy is enough */ else m.instanceMatrix.array = D;
  }
  // who is in the scene and shown; one new mesh of a kind a picture is sorted, all kinds together for some 2.5 ms
  roll(scene, eager) {
    let sig = 7, busy = eager ? 1e9 : 1; const S = this.S; for (let i = S.length - 1; i >= 0; i--) { const s = S[i]; let v = true; if (!s.m && !eager && (i + now.frame) % 8) continue; const m = s.m || s.w.deref(); let q = m; while (q && q !== scene) { if (!q.visible) v = false; q = q.parent; } if (!q) { if (s.m || !m) S.splice(i, 1); s.on = false; continue; } s.m = m; if (!s.D && v) { if (busy-- > 0 && (eager || performance.now() - tick < 2.5)) { if (!this.sets) { this.like = slim(s.m); this.start(scene); } if (this.inst && !one1(s.m)) { S.splice(i, 1); continue; } this.take(s); s.no = ++uid; } else continue; } s.on = v && !!s.D; if (s.on) sig = (sig * 31 + s.no) | 0; } this.sig = sig;
    if (!this.inst && this.sets && Math.abs(now.eye.x - this.O.x) + Math.abs(now.eye.z - this.O.z) > 2200) { const x = Math.round(now.eye.x / TS) * TS, z = Math.round(now.eye.z / TS) * TS, dx = this.O.x - x, dz = this.O.z - z; for (const s of S) if (s.D) for (let o = 0; o < s.D.length; o += this.st) { s.D[o] += dx; s.D[o + 2] += dz; } this.O.x = x; this.O.z = z; this.move(); }
  }
  fill(t, force) {
    const p = now.eye, main = t.i < 0, d = now.dir; if (!force && t.sig === this.sig && Math.abs(p.x - t.x) + Math.abs(p.y - t.y) + Math.abs(p.z - t.z) < (main ? 1.6 : 2) && (d.dot(t.d) > .9975 || !main && d.dot(t.d) > .985)) return; t.sig = this.sig; t.x = p.x; t.y = p.y; t.z = p.z; t.d.copy(d);
    const P = now.planes, L = LIST; L.length = 0; let n = 0, pre = NC; if (!main) { pre = 1; while (pre < NC && (now.ref || SIZE[pre - 1] > now.texel * 1.25)) pre++; }
    for (const s of this.S) { if (!s.on) continue; const { box, cnt } = s; for (const c of s.id) { const b = c * 6, x0 = box[b], y0 = box[b + 1], z0 = box[b + 2], x1 = box[b + 3], y1 = box[b + 4], z1 = box[b + 5], d = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(y0 - p.y, 0, p.y - y1), Math.max(z0 - p.z, 0, p.z - z1)); if (d > s.reach || outside(P, x0, y0, z0, x1, y1, z1, main ? 2 + d * .075 : 4)) continue; if (main) { if (hidden(x0, z0, x1, z1, y1)) continue; const z = now.ref || !this.parts ? 0 : d * now.px / now.focal; pre = 1; while (pre < NC && SIZE[pre - 1] > z) pre++; } const a = cnt[c * NC], e = cnt[c * NC + (this.parts ? pre : NC)]; if (e > a) { const q = L.length; if (q && L[q - 3] === s && L[q - 1] === a) L[q - 1] = e; else L.push(s, a, e); n += e - a; } } }
    const st = this.st; let m = t.m; if (n > t.cap) { t.cap = n * 1.3 | 0; if (this.inst) { m.dispose(); m.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(t.cap * 16), 16); m.instanceMatrix.setUsage(T.DynamicDrawUsage); } else { const g = m.geometry; m.geometry = this.geo(t.cap); for (const k in this.base) delete g.attributes[k]; g.index = null; g.dispose(); } }
    const B = this.inst ? m.instanceMatrix : m.geometry.userData.ib; let o = 0; for (let q = 0; q < L.length; q += 3) { const a = L[q + 1] * st, e = L[q + 2] * st; B.array.set(L[q].D.subarray(a, e), o); o += e - a; } L.length = 0; B.clearUpdateRanges(); if (o) { B.addUpdateRange(0, o); B.needsUpdate = true; } t.n = n; if (this.inst) m.count = n; else m.geometry.instanceCount = n; m.visible = n > 0 || !main;
  }
}
const LIST = []; let uid = 0, tick = 0;
// Things that move one by one (cars): was this place in the last picture, or near enough to come into the next one?
export const seen = (x, y, z, r) => { const P = now.main; if (!P || now.off || now.ref) return true; const d = Math.hypot(x - now.eye.x, z - now.eye.z), m = r + 3 + d * .1; if (d < 14) return true; for (let i = 0; i < 6; i++) if (P[i].distanceToPoint(NOW.set(x, y, z)) < -m) return false; return now.high > 60 || !hidden(x - r, z - r, x + r, z + r, y + 2.6); };

// The far trees of green.js are some 180 meshes that share one quad and one material. The blocks a picture needs are copied into one mesh for it; which part of each block, green.js decides as before.
class Herd {
  constructor(far, scene) { this.far = far; this.c = 0; const o = far.children[0]; this.m = [-1, 0, 1, 2, 3].map(i => { const m = new T.Mesh(this.geo(4096), o.material); m.name = 'fartrees'; m.frustumCulled = m.matrixAutoUpdate = false; m.receiveShadow = i < 0; m.castShadow = i >= 0; m.customDepthMaterial = o.customDepthMaterial; m.userData.only = i; scene.add(m); return m; }); }
  geo(cap) { const b = this.far.children[0].geometry, g = new T.InstancedBufferGeometry(); g.index = b.index; for (const k of ['position', 'normal', 'uv']) g.attributes[k] = b.attributes[k]; for (const [k, C, z] of [['iT', Float32Array, false], ['iU', Uint8Array, true]]) { const a = new T.InstancedBufferAttribute(new C(cap * 4), 4, z); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0; g.userData.cap = cap; return g; }
  fill(i, count) {
    const L = this.far.children, N = this.N ||= new Int32Array(L.length); let n = 0; for (let j = 0; j < L.length; j++) n += N[j] = count(L[j]); const m = this.m[i + 1]; let g = m.geometry;
    if (n > g.userData.cap) { for (const k of ['position', 'normal', 'uv']) delete g.attributes[k]; g.index = null; g.dispose(); g = m.geometry = this.geo(n * 1.3 | 0); } const { iT, iU } = g.attributes; let o = 0;
    for (let j = 0; j < L.length; j++) if (N[j]) { const a = L[j].geometry.attributes; iT.array.set(a.iT.array.subarray(0, N[j] * 4), o); iU.array.set(a.iU.array.subarray(0, N[j] * 4), o); o += N[j] * 4; }
    for (const a of [iT, iU]) { a.clearUpdateRanges(); if (o) { a.addUpdateRange(0, o); a.needsUpdate = true; } } g.instanceCount = n;
  }
  sum() { let s = 0; for (const m of this.far.children) s += m.userData.c; return s; }
  main() { const P = now.planes; this.c = this.sum(); this.fill(-1, m => { const u = m.userData, x0 = u.x - u.h - 8, x1 = u.x + u.h + 8, z0 = u.z - u.h - 8, z1 = u.z + u.h + 8; return !this.far.visible || outside(P, x0, u.y0 - 2, z0, x1, u.y1 + 26, z1, 4) || hidden(x0, z0, x1, z1, u.y1 + 14) ? 0 : u.c; }); }
  ring(i, cam) { const P = now.planes; this.fill(i, m => { const u = m.userData; if (!this.far.visible || outside(P, u.x - u.h - 8, u.y0 - 2, u.z - u.h - 8, u.x + u.h + 8, u.y1 + 26, u.z + u.h + 8, 4)) return 0; m.onBeforeShadow(null, m, null, cam); const n = m.geometry.instanceCount; m.onAfterShadow(); return n; }); }
}
let herd = null;
const isBlock = o => o.userData.c !== undefined && o.userData.y1 !== undefined && !!o.geometry?.attributes.iT;
/* ---------- the hook ---------- */
const fr = new T.Frustum(), M = new T.Matrix4(), box = new T.Box3(), last = { x: 1e9, y: 0, z: 0, d: new T.Vector3(), v: -1, f: 0, px: 0 }; let ext, G;
const ringsOf = o => { for (let q = o; q; q = q.parent) if (q.userData.rings !== undefined) return q.userData.rings; return 15; };
// The box of something that stands still (all that is in a sorted group): much tighter against a small ring than the sphere round a whole tile
function solid(o, g) { if (!o.frustumCulled) return null; let q = o; while (q && !q.userData.sort) q = q.parent; if (!q) return null; if (o.isInstancedMesh) { o.boundingBox || o.computeBoundingBox(); return o.boundingBox.clone().applyMatrix4(o.matrixWorld); } g.boundingBox || g.computeBoundingBox(); return g.boundingBox.clone().applyMatrix4(o.matrixWorld); }
function wants(o, g) {
  const u = o.userData, ring = now.pass; if (u.only !== undefined) return u.only === ring && !(o.isInstancedMesh ? o.count === 0 : g.instanceCount === 0); if (g.userData.speck || o.isInstancedMesh && !o.count || g.instanceCount === 0) return false; /* only there to be asked once a frame */ if (herd && o.parent === herd.far) return false; if (now.ref) return true; const small = now.high > 100 && (u._r ??= ringsOf(o)) < 15; // from the air nobody sees the shadow of a railing, from high up not even the railing
  if (small && (ring >= 0 || now.high > 700 || now.high > 350 && u._r < 4 && o.isInstancedMesh && !o.frustumCulled)) return false;
  if (ring >= 0) { const r = u._r ??= ringsOf(o); if (!(r >> ring & 1)) return false; const b = u._b === undefined ? u._b = solid(o, g) : u._b; if (b && outside(now.planes, b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, .5)) return false; }
  // wires, panes and other crumbs of a tile are less than a pixel from up here, yet each would cost a draw
  if (now.high > 60 && ring < 0) { if (u._t === undefined) { let q = o; while (q && !q.userData.tile) q = q.parent; u._t = q ? 1 : 0; } if (u._t && (g.attributes.way || (g.index ? g.index.count : g.attributes.position.count) * (o.isInstancedMesh ? o.count : 1) < 400)) return false; }
  // a cluster of equal things that stand still
  if (o.isInstancedMesh && o.frustumCulled) { const b = u._i ||= (o.boundingBox || o.computeBoundingBox(), o.boundingBox.clone().applyMatrix4(o.matrixWorld)), e = now.eye; if (ring >= 0) return Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) > now.texel * 4 && !outside(now.planes, b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, .5); return !hidden(b.min.x, b.min.z, b.max.x, b.max.z, b.max.y) && !(u.near && Math.hypot(Math.max(b.min.x - e.x, 0, e.x - b.max.x), Math.max(b.min.z - e.z, 0, e.z - b.max.z)) > u.near); }
  if (o.isInstancedMesh || !o.frustumCulled || !o.isMesh || !g.boundingSphere) return true; const s = g.boundingSphere, e = o.matrixWorld.elements, x = e[0] * s.center.x + e[4] * s.center.y + e[8] * s.center.z + e[12], y = e[1] * s.center.x + e[5] * s.center.y + e[9] * s.center.z + e[13], z = e[2] * s.center.x + e[6] * s.center.y + e[10] * s.center.z + e[14], r = s.radius * Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[8], e[9], e[10]));
  if (ring >= 0) return r * 2 > now.texel * (ring > 1 ? 4 : 1.5); const p = now.eye, d = Math.hypot(x - p.x, y - p.y, z - p.z); if (d - r > 40 && r * 2 * now.focal / d < now.px * .7) return false; if (u.near && d - r > u.near) return false; if (now.high < 40 && d - r > 1300 && !g.isInstancedBufferGeometry) { g.boundingBox || g.computeBoundingBox(); if ((g.boundingBox.max.y - g.boundingBox.min.y) * e[5] * now.focal < now.px * 2.5 * (d - r)) return false; /* from the street a quay or a row of stalls miles away is a line two or three pixels high */ } if (d < 60 || !useful) return true;
  // far trees know their own box; others have one round their points
  if (u.h && u.y1 !== undefined) return !hidden(u.x - u.h, u.z - u.h, u.x + u.h, u.z + u.h, u.y1 + 14); if (g.isInstancedBufferGeometry || Math.abs(e[1]) + Math.abs(e[9]) + Math.abs(e[4]) > .01) return !(r < 400 && hidden(x - r, z - r, x + r, z + r, y + r)); g.boundingBox || g.computeBoundingBox(); box.copy(g.boundingBox).applyMatrix4(o.matrixWorld); return !hidden(box.min.x, box.min.z, box.max.x, box.max.z, box.max.y);
}
export function start(scene) {
  if (scene.userData.cull) return; scene.userData.cull = now; const old = scene.onBeforeRender, after = scene.onAfterRender;
  scene.onBeforeRender = (R, s, cam, rt) => { old.call(scene, R, s, cam, rt); if (!R._cull) hook(R, scene); now.on = !now.off && cam.isPerspectiveCamera; if (now.on) view(R, cam, scene); };
  scene.onAfterRender = (...a) => { now.on = false; after.apply(scene, a); };
}
function view(R, cam, scene) {
  now.pass = -1; now.frame++; now.eye.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(now.dir); const t = R.getRenderTarget(); now.focal = (t ? t.height : R.domElement.height) * cam.projectionMatrix.elements[5] / 2; now.high = Math.max(0, now.eye.y - (W.H ? W.h(now.eye.x, now.eye.z) : 0));
  now.planes = fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes; now.main ||= now.planes; skyline(now.eye); let t0 = performance.now(); while (wait.length && (STILL || performance.now() - t0 < 1.2)) { if (wait[0].next().done) wait.shift(); }
  tick = performance.now(); for (const f of flocks.values()) { f.roll(scene, STILL); if (f.sets) f.fill(f.sets[0], last.v !== W.flagV || last.f !== now.focal || last.px !== now.px || now.ref); }
  const p = now.eye, mv = Math.abs(p.x - last.x) + Math.abs(p.y - last.y) + Math.abs(p.z - last.z), sg = now.dir.dot(last.d); if (mv > .4 + now.high * .012 || sg < .9996 || last.v !== W.flagV || last.f !== now.focal || last.px !== now.px) { last.x = p.x; last.y = p.y; last.z = p.z; last.d.copy(now.dir); last.v = W.flagV; last.f = now.focal; last.px = now.px; for (const k of packs) k.main(); herd?.main(); } else if (herd && herd.c !== herd.sum()) herd.main();
  if (!herd) for (const o of scene.children) for (const g of [o, ...o.children]) if (!herd && g.children.length > 1 && isBlock(g.children[0])) { herd = new Herd(g, scene); herd.main(); }
}
function hook(R, scene) {
  R._cull = now; G = R.getContext(); ext = R.extensions.get('WEBGL_multi_draw'); const draw = R.renderBufferDirect, sm = R.shadowMap, rs = sm.render;
  const one = G.drawElements, many = { S: null, L: null, n: 0 }; G.drawElements = function (mode, count, type, at) { const n = many.n; if (!n) return one.call(G, mode, count, type, at); if (ext) ext.multiDrawElementsWEBGL(mode, many.L, 0, type, many.S, 0, n); else for (let i = 0; i < n; i++) one.call(G, mode, many.L[i], type, many.S[i]); };
  // The four rings of sky.js are asked for one after the other; that is where this pass learns which one is being drawn
  sm.render = function (lights, s, cam) {
    const S = now.on && lights[0]?.shadow; if (!S?.cams) return rs.call(sm, lights, s, cam); const main = now.planes, gf = S.getFrustum, ring = (i, P) => { now.pass = i; now.planes = P; now.half = S.cams[i].right; now.texel = 2 * now.half / S.mapSize.x; };
    // lists first, for all rings due: three.js sends an object's numbers to the card only once a picture
    for (const i of S.due) { ring(i, S.fr[i].planes); for (const k of packs) k.ring(i); herd?.ring(i, S.cams[i]); if (i < 2) for (const f of flocks.values()) if (f.sets?.[i + 1]) f.fill(f.sets[i + 1]); }
    S.getFrustum = f => { const F = gf.call(S, f); ring(S.due[f], F.planes); return F; };
    try { rs.call(sm, lights, s, cam); } finally { delete S.getFrustum; now.pass = -1; now.planes = main; }
  };
  R.renderBufferDirect = function (cam, sc, g, m, o, grp) {
    if (!now.on) { if (o.userData.only === undefined || o.userData.only < 0 && o.name !== 'fartrees') draw.call(R, cam, sc, g, m, o, grp); return; } if (!wants(o, g)) return; const C = g.userData.cells;
    if (C === undefined && g.index?.count > BIG && g.userData.own === undefined) { let q = o; while (q && !q.userData.sort && !q.userData.place && !q.userData.cells) q = q.parent; g.userData.own = 1; if (q && !m.transparent && !(q.userData.place && (o.frustumCulled === false || Array.isArray(o.material)))) { const s = sorting(o, !q.userData.cells); if (STILL) for (const _ of s); else wait.push(s); } }
    if (!C?.n) return draw.call(R, cam, sc, g, m, o, grp); const n = cells(g, o); if (!n) return;
    let sum = 0; for (let i = 0; i < n; i++) sum += C.E[i] - C.S[i]; if (n === 1 || sum > g.index.count * .85) { if (n > 1) { C.S[0] = 0; C.E[0] = g.index.count; } g.drawRange.start = C.S[0]; g.drawRange.count = C.E[0] - C.S[0]; draw.call(R, cam, sc, g, m, o, grp); g.drawRange.start = 0; g.drawRange.count = Infinity; return; }
    // three.js sets everything up and issues one draw; that one is swapped for a draw of all stretches at once
    const by = g.index.array.BYTES_PER_ELEMENT, S = C.B ||= new Int32Array(C.n), L = C.L ||= new Int32Array(C.n); for (let i = 0; i < n; i++) { S[i] = C.S[i] * by; L[i] = C.E[i] - C.S[i]; }
    g.drawRange.count = sum; many.S = S; many.L = L; many.n = n; draw.call(R, cam, sc, g, m, o, grp); many.n = 0; g.drawRange.count = Infinity;
  };
}
export const report = () => ({ useful, packs: packs.map(p => p.sets.map(s => s.n)), wait: wait.length });
