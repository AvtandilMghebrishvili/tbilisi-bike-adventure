// Mason's kit for the Parliament and its neighbour: walls with openings, arches, cornices, vaults; baked corner shade; packed file.
import fs from 'fs'; import zlib from 'zlib';
export const M = { tuff: 0, rough: 1, grey: 2, carved: 3, granite: 4, slabs: 5, glass: 6, paint: 7, tin: 8, water: 9, plain: 10, rust: 11, bark: 12, lamp: 13, bronze: 14 };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export class Mason {
  constructor(far) { this.far = far; this.V = []; this.I = []; this.map = new Map(); this.c = 0xffffff; this.m = 0; this.g = 0; this.thin = false; }
  set(m, c, g = 0) { this.m = m; this.c = c; this.g = g; return this; }
  vert(p, n, c, ctr) {
    const q = p.map(v => Math.round(v * 200)), k = q.join() + '|' + n.map(v => Math.round(v * 40)).join() + '|' + c + '|' + this.m + '|' + this.g; let i = this.map.get(k);
    if (i === undefined) { i = this.V.length; this.map.set(k, i); this.V.push({ p: q.map(v => v / 200), n, c, m: this.m, g: this.g, t: [0, 0, 0], k: 0 }); }
    const v = this.V[i], d = sub(ctr, p); for (let j = 0; j < 3; j++) v.t[j] += d[j]; v.k++; if (this.thin) v.thin = true; return i;
  }
  // corners counter-clockwise seen from outside; ns = own normals for round things, cs = own colours
  quad(a, b, c, d, ns, cs) { const x = cross(sub(c, a), sub(d, b)); if (Math.hypot(...x) < 1e-7) return; const n = unit(x), o = [0, 1, 2].map(i => (a[i] + b[i] + c[i] + d[i]) / 4), P = [a, b, c, d], I = P.map((p, i) => this.vert(p, ns ? unit(ns[i]) : n, cs ? cs[i] : this.c, o)); if (I[0] !== I[1] && I[1] !== I[2] && I[0] !== I[2]) this.I.push(I[0], I[1], I[2]); if (I[0] !== I[2] && I[2] !== I[3] && I[0] !== I[3]) this.I.push(I[0], I[2], I[3]); }
  tri(a, b, c) { this.quad(a, b, c, c); }
}
// A flat place to build on: s to the right, t up, d out of the wall
export class Face {
  constructor(b, o, a) { this.b = b; this.o = o; this.u = [Math.round(Math.cos(a) * 1e6) / 1e6, 0, -Math.round(Math.sin(a) * 1e6) / 1e6]; this.n = [-this.u[2], 0, this.u[0]]; }
  p(s, t, d = 0) { return [this.o[0] + this.u[0] * s + this.n[0] * d, this.o[1] + t, this.o[2] + this.u[2] * s + this.n[2] * d]; }
  v(s, t, d) { return [this.u[0] * s + this.n[0] * d, t, this.u[2] * s + this.n[2] * d]; }
  back(d) { const f = Object.create(this); f.o = this.p(0, 0, d); return f; }
  rect(s0, s1, t0, t1, d = 0) { this.b.quad(this.p(s0, t0, d), this.p(s1, t0, d), this.p(s1, t1, d), this.p(s0, t1, d)); }
  // box; skip lists faces nobody sees: f b l r u d
  box(s0, s1, t0, t1, d0, d1, skip = 'b') {
    const b = this.b, p = (s, t, d) => this.p(s, t, d), h = c => !skip.includes(c);
    if (h('f')) b.quad(p(s0, t0, d1), p(s1, t0, d1), p(s1, t1, d1), p(s0, t1, d1)); if (h('b')) b.quad(p(s1, t0, d0), p(s0, t0, d0), p(s0, t1, d0), p(s1, t1, d0));
    if (h('l')) b.quad(p(s0, t0, d0), p(s0, t0, d1), p(s0, t1, d1), p(s0, t1, d0)); if (h('r')) b.quad(p(s1, t0, d1), p(s1, t0, d0), p(s1, t1, d0), p(s1, t1, d1));
    if (h('u')) b.quad(p(s0, t1, d1), p(s1, t1, d1), p(s1, t1, d0), p(s0, t1, d0)); if (h('d')) b.quad(p(s0, t0, d0), p(s1, t0, d0), p(s1, t0, d1), p(s0, t0, d1));
  }
  // moulding: prof = [[out, height]…] from bottom to top; e0, e1: +1 outer corner, −1 inner corner, 0 cut off
  mould(s0, s1, t, prof, e0 = 0, e1 = 0) {
    if (this.b.far && prof.length > 4) prof = [prof[0], [Math.max(...prof.map(q => q[0])), prof[0][1] + .3], [Math.max(...prof.map(q => q[0])), prof.at(-1)[1]], prof.at(-1)];
    for (let i = 1; i < prof.length; i++) { const [a, x] = prof[i - 1], [c, y] = prof[i], n = this.b.far ? 1 : Math.max(1, Math.round((s1 - s0) / 6)); for (let j = 0; j < n; j++) { const q = (k, e) => k === 0 ? s0 - e * e0 : k === n ? s1 + e * e1 : s0 + (s1 - s0) * k / n; this.b.quad(this.p(q(j, a), t + x, a), this.p(q(j + 1, a), t + x, a), this.p(q(j + 1, c), t + y, c), this.p(q(j, c), t + y, c)); } }
    const cap = (s, side) => { for (let i = 1; i < prof.length; i++) { const A = this.p(s, t + prof[i - 1][1], 0), B = this.p(s, t + prof[i - 1][1], prof[i - 1][0]), C = this.p(s, t + prof[i][1], prof[i][0]), D = this.p(s, t + prof[i][1], 0); side ? this.b.quad(B, A, D, C) : this.b.quad(A, B, C, D); } };
    if (!e0) cap(s0, 0); if (!e1) cap(s1, 1);
  }
  // Wall with openings. hole: { s, w, t0, t1, arch, dep, soff (colour/material of the reveal) }; arch: t1 is where the round head starts
  wall(s0, s1, t0, t1, holes = [], cell = 3.2) {
    const b = this.b, far = b.far, E = 1e-4, S = new Set([s0, s1]), Tt = new Set([t0, t1]); holes = holes.filter(h => h.s + h.w / 2 > s0 && h.s - h.w / 2 < s1 && h.t1 > t0 && h.t0 < t1);
    for (const h of holes) { h.r = h.arch ? h.rise ?? h.w / 2 : 0; h.top = h.t1 + h.r; h.a = h.s - h.w / 2; h.e = h.s + h.w / 2; if (far && !h.thru) continue; S.add(h.a).add(h.e); for (const t of [h.t0, h.t1, h.top]) if (t > t0 && t < t1) Tt.add(t); }
    const fine = (set) => { const a = [...set].sort((x, y) => x - y).filter((v, i, A) => !i || v - A[i - 1] > E), r = [a[0]]; for (let i = 1; i < a.length; i++) { const n = far ? 1 : Math.ceil((a[i] - a[i - 1]) / cell); for (let j = 1; j <= n; j++) r.push(a[i - 1] + (a[i] - a[i - 1]) * j / n); } return r; }, A = fine(S), B = fine(Tt), cut = holes.filter(h => !far || h.thru);
    for (let j = 1; j < B.length; j++) { let run = null; for (let i = 1; i < A.length; i++) { const x = (A[i] + A[i - 1]) / 2, y = (B[j] + B[j - 1]) / 2, inn = cut.some(h => x > h.a && x < h.e && y > h.t0 && y < h.top); if (!inn) this.rect(A[i - 1], A[i], B[j - 1], B[j]); } }
    for (const h of cut) if (h.arch) { const n = far ? 6 : h.seg || 14, q = i => { const a = Math.PI * (1 - i / n); return [h.s + Math.cos(a) * h.w / 2, h.t1 + Math.sin(a) * h.r]; }; for (let i = 0; i < n; i++) { const [x, y] = q(i), [X, Y] = q(i + 1); b.quad(this.p(x, y), this.p(X, Y), this.p(X, h.top), this.p(x, h.top)); } }
    if (far) for (const h of holes) if (!h.thru && !h.blind) { const k = [b.m, b.c, b.g]; b.set(M.glass, 0x808080 | (Math.random() * 255 << 16)); this.rect(h.a, h.e, h.t0, h.t1 + h.r * .7, .02); b.set(...k); }
    return holes;
  }
  // The inner sides of an opening, dep metres deep
  reveal(h, dep, sill = true) {
    const b = this.b, p = (s, t, d) => this.p(s, t, d), z = -dep; b.quad(p(h.a, h.t0, z), p(h.a, h.t1, z), p(h.a, h.t1, 0), p(h.a, h.t0, 0)); b.quad(p(h.e, h.t0, 0), p(h.e, h.t1, 0), p(h.e, h.t1, z), p(h.e, h.t0, z)); if (sill) b.quad(p(h.a, h.t0, 0), p(h.e, h.t0, 0), p(h.e, h.t0, z), p(h.a, h.t0, z));
    if (!h.arch) { b.quad(p(h.a, h.t1, z), p(h.e, h.t1, z), p(h.e, h.t1, 0), p(h.a, h.t1, 0)); return; }
    const n = b.far ? 6 : h.seg || 14, q = i => { const a = Math.PI * (1 - i / n); return [h.s + Math.cos(a) * h.w / 2, h.t1 + Math.sin(a) * h.r, -Math.cos(a), -Math.sin(a)]; }; for (let i = 0; i < n; i++) { const A = q(i), B = q(i + 1), na = this.v(A[2], A[3], 0), nb = this.v(B[2], B[3], 0); b.quad(p(A[0], A[1], z), p(B[0], B[1], z), p(B[0], B[1], 0), p(A[0], A[1], 0), [na, nb, nb, na]); }
  }
  // A window set back in the wall: glass with its frame, a stone sill. o: { dep, cols, rail (height of the crossbar), frame, sill, trim }
  window(h, o = {}) { this.b.thin = true; this.window1(h, o); this.b.thin = false; }
  window1(h, o) {
    const b = this.b, k = [b.m, b.c, b.g], dep = o.dep ?? .32, f = this.back(-dep), fr = o.frame ?? 0x33261c, w = .075, id = (Math.random() * 255 | 0) << 16; if (b.far) return;
    this.reveal(h, dep); const top = h.t1 + (h.r || 0); b.set(M.glass, 0); const C = (s, t) => id | (Math.round(s * 255) << 8) | Math.round(t * 255), g = f.back(.015);
    if (h.arch) { const n = 8; b.quad(g.p(h.a, h.t0), g.p(h.e, h.t0), g.p(h.e, h.t1), g.p(h.a, h.t1), null, [C(0, 0), C(1, 0), C(1, .7), C(0, .7)]); for (let i = 0; i < n; i++) { const a = Math.PI * i / n, c = Math.PI * (i + 1) / n; b.quad(g.p(h.s, h.t1), g.p(h.s + Math.cos(a) * h.w / 2, h.t1 + Math.sin(a) * h.r), g.p(h.s + Math.cos(c) * h.w / 2, h.t1 + Math.sin(c) * h.r), g.p(h.s, h.t1), null, [C(.5, .7), C(.5, 1), C(.5, 1), C(.5, .7)]); } }
    else b.quad(g.p(h.a, h.t0), g.p(h.e, h.t0), g.p(h.e, h.t1), g.p(h.a, h.t1), null, [C(0, 0), C(1, 0), C(1, 1), C(0, 1)]);
    b.set(M.paint, fr); const bar = (s0, s1, t0, t1, d = .07, sk = 'b') => f.box(s0, s1, t0, t1, .015, d, sk);
    bar(h.a, h.a + w, h.t0, h.t1, .07, 'blud'); bar(h.e - w, h.e, h.t0, h.t1, .07, 'brud'); bar(h.a, h.e, h.t0, h.t0 + w, .07, 'blrd'); if (!h.arch) bar(h.a, h.e, h.t1 - w, h.t1, .07, 'blru');
    const cols = o.cols ?? 2; for (let i = 1; i < cols; i++) { const s = h.a + h.w * i / cols; bar(s - .045, s + .045, h.t0, h.arch ? h.t1 + h.r * .9 : h.t1, .075, 'bud'); } const rail = o.rail ?? .68; if (rail) { const t = h.arch ? h.t1 : h.t0 + (h.t1 - h.t0) * rail; bar(h.a, h.e, t - .035, t + .035, .07, 'blr'); }
    if (h.arch) for (let i = 0; i < 10; i++) { const a = Math.PI * i / 10, c = Math.PI * (i + 1) / 10, q = (a, r) => f.p(h.s + Math.cos(a) * (h.w / 2 - r), h.t1 + Math.sin(a) * (h.r - r), .07); b.quad(q(a, w), q(a, 0), q(c, 0), q(c, w)); }
    b.set(...k); if (o.sill !== 0) { b.set(M.carved, o.sillc ?? b.c, b.g); this.box(h.a - .08, h.e + .08, h.t0 - .13, h.t0, 0, .11); b.set(...k); }
  }
  // shaft or bell turned about an upright line; prof [[r, t]…], a0..a1 the part that shows; leaf: waves for carved foliage
  turn(s, d, prof, n = 8, a0 = 0, a1 = Math.PI * 2, leaf = 0) {
    const b = this.b; b.thin = true; const P = (i, j) => { const a = a0 + (a1 - a0) * i / n, r = prof[j][0] * (1 + leaf * (prof[j][2] || 0) * Math.cos(a * 8)); return [this.p(s + Math.cos(a) * r, prof[j][1], d + Math.sin(a) * r), a]; };
    for (let j = 1; j < prof.length; j++) { const dr = prof[j][0] - prof[j - 1][0], dt = prof[j][1] - prof[j - 1][1], l = Math.hypot(dr, dt) || 1, nr = dt / l, nt = -dr / l; for (let i = 0; i < n; i++) { const [A, a] = P(i, j - 1), [B, c] = P(i + 1, j - 1), [C] = P(i + 1, j), [D] = P(i, j), N = q => this.v(Math.cos(q) * nr, nt, Math.sin(q) * nr); b.quad(B, A, D, C, [N(c), N(a), N(a), N(c)]); } } b.thin = false;
  }
}
// Thick line through points in space
export function rope(b, pts, r, n = 6, flat = 1) { // flat: depth against width
  b.thin = true; const N = pts.length, run = k => { let m = 0; for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(unit(sub(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]))[k])); return m; }, up = [2, 0, 1].map(k => [run(k) - (k === 2 ? .15 : 0), k]).sort((a, b) => a[0] - b[0])[0][1] === 2 ? [0, 0, 1] : run(0) < run(1) ? [1, 0, 0] : [0, 1, 0], R = i => Array.isArray(r) ? r[i] : r, ring = i => { const t = unit(sub(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)])), x = unit(cross(t, up)), y = cross(x, t); return Array.from({ length: n }, (_, j) => { const a = j / n * 6.2832, c = Math.cos(a), s = Math.sin(a), v = [0, 1, 2].map(k => x[k] * c + y[k] * s); return [[0, 1, 2].map(k => pts[i][k] + v[k] * R(i) * (k === 2 ? flat : 1)), v]; }); };
  let A = ring(0); for (let i = 1; i < N; i++) { const B = ring(i); for (let j = 0; j < n; j++) { const k = (j + 1) % n; b.quad(A[j][0], B[j][0], B[k][0], A[k][0], [A[j][1], B[j][1], B[k][1], A[k][1]]); } A = B; } b.thin = false;
}
// ---- corner shade: rays from every vertex against everything (plus extra triangles such as the ground)
export function bake(b, extra, o = {}) {
  const T = []; const add = (a, c, d) => T.push([...a, ...sub(c, a), ...sub(d, a), ...[0, 1, 2].map(i => Math.min(a[i], c[i], d[i])), ...[0, 1, 2].map(i => Math.max(a[i], c[i], d[i]))]); for (let i = 0; i < b.I.length; i += 3) if (!b.V[b.I[i]].thin) add(b.V[b.I[i]].p, b.V[b.I[i + 1]].p, b.V[b.I[i + 2]].p); for (const e of extra || []) add(...e);
  const N = [], idx = T.map((_, i) => i), build = (l, r) => { const n = N.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]; for (let i = l; i < r; i++) { const t = T[idx[i]]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], t[9 + k]); hi[k] = Math.max(hi[k], t[12 + k]); const c = t[9 + k] + t[12 + k]; cl[k] = Math.min(cl[k], c); ch[k] = Math.max(ch[k], c); } } const q = { lo, hi, l, r, a: 0, b: 0 }; N.push(q); if (r - l > 6) { let k = 0; for (const j of [1, 2]) if (ch[j] - cl[j] > ch[k] - cl[k]) k = j; const S = idx.slice(l, r).sort((x, y) => T[x][9 + k] + T[x][12 + k] - T[y][9 + k] - T[y][12 + k]); for (let i = l; i < r; i++) idx[i] = S[i - l]; const m = (l + r) >> 1; q.a = build(l, m); q.b = build(m, r); } return n; }; build(0, idx.length);
  const st = new Int32Array(64), hit = (o, d, far) => { const ix = 1 / d[0], iy = 1 / d[1], iz = 1 / d[2]; let best = far, n = 0; st[n++] = 0; while (n) { const q = N[st[--n]], a = (q.lo[0] - o[0]) * ix, A = (q.hi[0] - o[0]) * ix, c = (q.lo[1] - o[1]) * iy, C = (q.hi[1] - o[1]) * iy, e = (q.lo[2] - o[2]) * iz, E = (q.hi[2] - o[2]) * iz, t0 = Math.max(Math.min(a, A), Math.min(c, C), Math.min(e, E), 0), t1 = Math.min(Math.max(a, A), Math.max(c, C), Math.max(e, E), best); if (t0 > t1) continue; if (q.a) { st[n++] = q.a; st[n++] = q.b; continue; } for (let i = q.l; i < q.r; i++) { const t = T[idx[i]], hx = d[1] * t[8] - d[2] * t[7], hy = d[2] * t[6] - d[0] * t[8], hz = d[0] * t[7] - d[1] * t[6], det = t[3] * hx + t[4] * hy + t[5] * hz; if (Math.abs(det) < 1e-9) continue; const f = 1 / det, sx = o[0] - t[0], sy = o[1] - t[1], sz = o[2] - t[2], u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * t[5] - sz * t[4], qy = sz * t[3] - sx * t[5], qz = sx * t[4] - sy * t[3], v = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (v < 0 || u + v > 1) continue; const w = f * (t[6] * qx + t[7] * qy + t[8] * qz); if (w > .004 && w < best) best = w; } } return best; };
  const R = o.rays || 40, D = o.dist || 14, dirs = Array.from({ length: R }, (_, i) => { const r = Math.sqrt((i + .5) / R), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]; });
  for (const v of b.V) { const n = v.n, x = unit(cross(Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], n)), y = cross(n, x), l = Math.hypot(...v.t) / v.k || 1, m = Math.min(.55, l * .4) / l / v.k, p = [0, 1, 2].map(k => v.p[k] + n[k] * .03 + v.t[k] * m); let s = 0; for (const d of dirs) { const q = [0, 1, 2].map(k => x[k] * d[0] + y[k] * d[1] + n[k] * d[2] + 1e-6); const h = hit(p, q, D); s += h >= D ? 1 : .75 * Math.pow(h / D, .8); } v.ao = s / R; }
}
// ---- file: header JSON length, header, then deflated planes (differences, low and high bytes apart)
export function pack(b, file, head = {}) {
  // order vertices as triangles use them
  const map = new Int32Array(b.V.length).fill(-1), V = [], I = []; for (const i of b.I) { if (map[i] < 0) { map[i] = V.length; V.push(b.V[i]); } I.push(map[i]); }
  const n = V.length, lo = [0, 1, 2].map(k => V.reduce((m, v) => Math.min(m, v.p[k]), 1e9)), sc = .005, out = [], plane16 = f => { const a = Buffer.alloc(n), c = Buffer.alloc(n); let p = 0; for (let i = 0; i < n; i++) { const v = f(V[i]), d = (v - p) & 65535; p = v; const z = ((d << 16 >> 16) << 1 ^ (d << 16 >> 16) >> 15) & 65535; a[i] = z & 255; c[i] = z >> 8; } out.push(a, c); }, plane8 = f => { const a = Buffer.alloc(n); let p = 0; for (let i = 0; i < n; i++) { const v = f(V[i]) & 255; a[i] = (v - p) & 255; p = v; } out.push(a); };
  for (let k = 0; k < 3; k++) plane16(v => Math.round((v.p[k] - lo[k]) / sc)); for (let k = 0; k < 3; k++) plane8(v => Math.round(v.n[k] * 127)); for (const s of [16, 8, 0]) plane8(v => v.c >> s & 255); plane8(v => Math.round((v.ao ?? 1) * 31) * 8); plane8(v => v.m); plane8(v => Math.round(v.g * 15) * 17);
  // indices: distance back from the highest used so far
  const a = Buffer.alloc(I.length), c = Buffer.alloc(I.length), e = Buffer.alloc(I.length); let hi = 0; I.forEach((v, i) => { const d = hi - v; a[i] = d & 255; c[i] = d >> 8 & 255; e[i] = d >> 16; if (v === hi) hi++; }); out.push(a, c, e);
  const h = Buffer.from(JSON.stringify({ n, i: I.length, lo, sc, ...head })), z = zlib.deflateSync(Buffer.concat(out), { level: 9 }), l = Buffer.alloc(4); l.writeUInt32LE(h.length); fs.writeFileSync(file, Buffer.concat([l, h, z])); console.log(file, 'triangles', I.length / 3, 'vertices', n, 'KB', ((z.length + h.length) / 1024).toFixed(0));
}
