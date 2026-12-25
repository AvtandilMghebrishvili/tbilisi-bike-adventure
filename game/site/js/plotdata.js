// What lies on the plots, from tools/plots/: car parks with their bays, yards, pitches, a few houses newer than the map (data/plots.bin), and the city's fences (data/fences.bin).
import { inflated } from './unpack.js';
import { W, TS, tileOf, nearest } from './world.js';
// numbers of seven bits a byte, one stream for each field, places as differences in decimetres
class Unpack {
  constructor(buf) { const l = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, l))); this.S = {}; let o = 4 + l; for (const [k, n] of H) { this.S[k] = { b: new Uint8Array(buf, o, n), p: 0 }; o += n; } this.x = this.z = 0; }
  u(k) { const s = this.S[k]; let v = 0, h = 0, b; do { b = s.b[s.p++]; v |= (b & 127) << h; h += 7; } while (b > 127); return v >>> 0; }
  i(k) { const v = this.u(k); return v >>> 1 ^ -(v & 1); }
  line() { const n = this.u('n'), P = new Float32Array(n * 2); for (let i = 0; i < n; i++) { this.x += this.i(i ? 'x' : 'X'); this.z += this.i(i ? 'z' : 'Z'); P[2 * i] = this.x / 10; P[2 * i + 1] = this.z / 10; } return P; }
}
const box = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < P.length; i += 2) { a = Math.min(a, P[i]); c = Math.max(c, P[i]); b = Math.min(b, P[i + 1]); d = Math.max(d, P[i + 1]); } return [a, b, c, d]; };
const into = (M, x, z, v) => { const t = tileOf(x, z); (M.get(t) || M.set(t, []).get(t)).push(v); };
// Called while the world is read, before its index is made: the yards go under the map's own lawns and squares. Kinds: 10 dusty concrete, 11 garden land, 12 asphalt of a car park
export async function plots() {
  W.bays = new Map(); W.pitches = new Map(); W.newer = []; try {
    const q = new Unpack(await inflated('data/plots.bin')), G = []; for (let n = q.u('c'); n--;) { const k = q.u('k'), P = q.line(); G.push({ k: k === 9 ? 12 : k, r: [P], box: box(P), yard: 1 }); } W.ground = [...G, ...W.ground];
    for (let n = q.u('c'); n--;) { const [x, z] = q.line(), a = q.i('a') / 1000, m = q.u('m'); into(W.bays, x, z, { x, z, dx: Math.cos(a), dz: Math.sin(a), n: m >> 1, f: m & 1 }); }
    for (let n = q.u('c'); n--;) { const [x, z] = q.line(), a = q.i('a') / 1000, l = q.u('m') / 10, w = q.u('m') / 10, k = q.u('k'); into(W.pitches, x, z, { x, z, a, l, w, k: k >> 1, hard: k & 1 }); }
    for (let n = q.u('c'); n--;) { const h = q.u('m') / 10, k = q.u('k'); W.newer.push({ h, k, P: q.line() }); }
  } catch (e) { console.warn('no plots', e.message); }
}
// Places made by hand have their own bays and pitches: where one stands, ours goes
export function tidy() {
  const key = (x, z) => Math.round(x / 8) * 65536 + Math.round(z / 8), H = new Set(); for (const q of W.lots || []) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) H.add(key(q.x + i * 8, q.z + j * 8));
  if (H.size) for (const [t, L] of W.bays) W.bays.set(t, L.filter(b => { for (let q = .5; q < b.n; q++) if (H.has(key(b.x + b.dx * q * 2.5 - b.dz * 2.5, b.z + b.dz * q * 2.5 + b.dx * 2.5))) return false; return true; }));
  const C = W.ground.filter(g => g.k === 9 && !g.yard && g.box[2] - g.box[0] < 160); for (const [t, L] of W.pitches) W.pitches.set(t, L.filter(p => !C.some(g => Math.hypot((g.box[0] + g.box[2]) / 2 - p.x, (g.box[1] + g.box[3]) / 2 - p.z) < 6)));
}
// No tree stands on a pitch
function mow() {
  const t = W.t, F0 = W.tFirst, nt = F0.length - 1, S = new Map(), out = new Set(); for (const [q, l] of W.pitches) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const o = q + j * W.TX + i; S.set(o, [...S.get(o) || [], ...l]); }
  for (const [q, P] of S) for (let i = F0[q]; i < F0[q + 1]; i++) if (P.some(p => { const x = t.x[i] - p.x, z = t.z[i] - p.z, c = Math.cos(p.a), s = Math.sin(p.a); return Math.abs(x * c + z * s) < p.l / 2 + .7 && Math.abs(z * c - x * s) < p.w / 2 + .7; })) out.add(i);
  const gone = [...out].sort((a, b) => a - b), o = { ...t, n: t.n - gone.length }; for (const k of ['x', 'z', 'k', 's']) if (t[k]) { const a = o[k] = new t[k].constructor(o.n); let to = 0, from = 0; for (const g of [...gone, t.n]) { a.set(t[k].subarray(from, g), to); to += g - from; from = g + 1; } }
  const F = new Uint32Array(nt + 1); for (let q = 0, g = 0; q <= nt; q++) { while (g < gone.length && gone[g] < F0[q]) g++; F[q] = F0[q] - g; } W.t = o; W.tFirst = F;
}
// Houses that the map did not have yet. Set in after the landmarks have cleared their places, for those know houses by number
export function newer() {
  mow();
  const L = W.newer || [], B = W.b, nt = W.TX * W.TZ; if (!L.length) return; const by = new Map(), add = L.length, n = B.n + add, first = new Uint32Array(nt + 1), at = new Int32Array(B.n), src = new Int32Array(n);
  for (const q of L) { const [a, b, c, d] = box(q.P); q.x = (a + c) / 2; q.z = (b + d) / 2; let best = 0, A = 0, s = 0; const m = q.P.length; for (let i = 0; i < m; i += 2) { const x = q.P[(i + 2) % m] - q.P[i], z = q.P[(i + 3) % m] - q.P[i + 1], l = Math.hypot(x, z); s += q.P[i] * q.P[(i + 3) % m] - q.P[(i + 2) % m] * q.P[i + 1]; if (l > best) { best = l; A = Math.atan2(z, x); } } q.a = A; const C = Math.cos(A), S = Math.sin(A); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < m; i += 2) { const x = q.P[i] - q.x, z = q.P[i + 1] - q.z, u = x * C + z * S, v = z * C - x * S; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2; q.x += mu * C - mv * S; q.z += mu * S + mv * C; q.w = u1 - u0; q.d = v1 - v0; q.fill = Math.min(1, Math.abs(s / 2) / (q.w * q.d || 1)); into(by, q.x, q.z, q); }
  let o = 0; for (let t = 0; t < nt; t++) { first[t] = o; for (let i = W.bFirst[t]; i < W.bFirst[t + 1]; i++) { at[i] = o; src[o++] = i; } for (const q of by.get(t) || []) { q.i = o; src[o++] = -1; } } first[nt] = o;
  let nv = W.bv.length; const bv = new Int16Array(nv + L.reduce((a, q) => a + q.P.length, 0)); bv.set(W.bv);
  for (const k in B) { const a = B[k]; if (!a?.BYTES_PER_ELEMENT) continue; const c = new a.constructor(o); for (let i = 0; i < o; i++) if (src[i] >= 0) c[i] = a[src[i]]; B[k] = c; } B.n = o; W.bFirst = first; W.bv = bv;
  for (const q of L) { const i = q.i; if (i === undefined) continue; const s = Math.abs(Math.round(q.x * 7 + q.z * 13)) % 65521; B.x[i] = q.x; B.z[i] = q.z; B.w[i] = q.w; B.d[i] = q.d; B.a[i] = q.a; B.h[i] = q.h; B.kind[i] = q.k; B.seed[i] = s; B.fill[i] = q.fill; B.col[i] = B.roof[i] = -1; B.nv[i] = q.P.length / 2; B.vo[i] = nv; B.y[i] = W.h(q.x, q.z); for (let j = 0; j < q.P.length; j += 2) { bv[nv++] = Math.round((q.P[j] - q.x) * 20); bv[nv++] = Math.round((q.P[j + 1] - q.z) * 20); } }
  if (W.real) W.real = new Map([...W.real].map(([i, v]) => [at[i], v])); if (W.let) W.let = new Set([...W.let].map(i => at[i])); W.newer = []; W.at = at;
}
// Wire net and sheet metal (kinds 1, 2) are guesses where the map says only "fence": on the pavement of a main street in the old centre there are none
const MAIN = /Rustaveli Av|Chavchavadze Av|Kostava|Agmashenebeli Av|Melikishvili/;
const onAvenue = P => { const n = P.length, x = (P[0] + P[n - 2]) / 2, z = (P[1] + P[n - 1]) / 2; if (x < -3600 || x > 1500 || z < -3300 || z > 900) return false; main ||= new Set(W.names.flatMap((q, i) => MAIN.test(q[1]) ? [i + 1] : [])); return !!nearest(x, z, 32, e => !e.tu && e.c < 9 && main.has(e.n)); }; let main;
// The fences of the map and round schools, works, pitches…: by tile, each { k: kind, c: colour, h, P }
export async function fences() {
  const M = new Map(), q = new Unpack(await inflated('data/fences.bin')); let t0 = performance.now();
  for (let n = q.u('c'), i = 0; i < n; i++) { const v = q.u('k'), h = q.u('h') / 10, P = q.line(), r = { k: v >> 3, c: v & 7, h, P }, [a, b, c, d] = box(P); if (W.fenceSkip?.(P) || (r.k === 1 || r.k === 2) && onAvenue(P)) continue; for (let j = Math.floor((b - 42 - W.Z0) / TS); j <= Math.floor((d + 42 - W.Z0) / TS); j++) for (let e = Math.floor((a - 42 - W.X0) / TS); e <= Math.floor((c + 42 - W.X0) / TS); e++) { const t = j * W.TX + e; (M.get(t) || M.set(t, []).get(t)).push(r); } if (i % 500 === 499 && performance.now() - t0 > 6) { await new Promise(r => setTimeout(r)); t0 = performance.now(); } } return M;
}
