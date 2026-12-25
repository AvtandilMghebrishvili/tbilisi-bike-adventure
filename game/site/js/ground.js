import { lattice, latticeGLSL, cover, PATIENT, SMALL } from './textures.js';
import * as T from '../lib/three.module.js';
import { W, TS, along, deckY, halfAt, nearest, rand, tileOf } from './world.js';
import { BN, BS } from './roadline.js';
import { shared } from './sky.js';
import { river, riverGLSL, initRiver } from './water.js';

export const flagGLSL = `uniform sampler2D uFlags; uniform vec4 uFlagBox; float tileLoaded(vec2 p){ return texture2D(uFlags,(p-uFlagBox.xy)/uFlagBox.zw).r; }`;
export function initFlags() {
  const d = new Uint8Array(W.TX * W.TZ), t = new T.DataTexture(d, W.TX, W.TZ, T.RedFormat); t.unpackAlignment = 1; t.needsUpdate = true;
  shared.uFlags.value = t; shared.uFlagBox.value.set(W.X0, W.Z0, W.TX * TS, W.TZ * TS); W.flags = d; W.flagV = 0; W.flag = (i, on) => { d[i] = on ? 255 : 0; if (!on && W.sunk) W.sunk[i] = null; t.needsUpdate = true; W.flagV = (W.flagV || 0) + 1; };
}
const N = (x, z, o, c = W.C) => { const h = W.h0 || W.h, a = h(x - c, z) - h(x + c, z), b = h(x, z - c) - h(x, z + c), l = Math.hypot(a, 2 * c, b); o[0] = a / l; o[1] = 2 * c / l; o[2] = b / l; return o; };
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v;

// ---- Which kind of street is this
const KERB = .13, OLD = (x, z) => Math.hypot(x, z + 50) < 1200 || Math.hypot(x - 850, z - 600) < 650;
let grand = null, setts = null; const turn = a => Math.round((a + 6.2832) % Math.PI / Math.PI * 60) % 60;
const midOf = e => { const j = (e.k >> 1) * 2; return [e.P[j], e.P[j + 1]]; };
// { cob: cobbled, kerb: has raised kerbs, pw: pavement width, pk: paving 0 tiles 1 basalt 2 broken concrete 3 blocks }
export function look(e) {
  if (e.lk) return e.lk;
  grand ||= new Set((W.names || []).flatMap((n, i) => /^(Shota Rustaveli Avenue|Freedom Square|David Aghmashenebeli Avenue|Ilia Chavchavadze Avenue|Vazha.Pshavela Avenue)/.test(n[1]) ? [i + 1] : []));
  setts ||= new Set((W.names || []).flatMap((n, i) => /^(Archil Jorjadze Street|Geronti Kikodze Street)$/.test(n[1]) ? [i + 1] : [])); // cobbled in photographs
  const [x, z] = midOf(e), old = OLD(x, z), cob = e.c === 9 || e.c < 8 && setts.has(e.n) || old && (e.c === 7 || e.c === 5 && e.w < 5.6), h = (Math.imul((e.n || e.i) + 11, 2654435761) >>> 8) % 100;
  // a walk beside a street is laid with the same stones, in the same direction
  if (e.c > 9) { const r = nearest(x, z, 14, q => !q.tu && q.c < 8), j = (e.k >> 1) * 2, dx = e.P[j] - e.P[j - 2], dz = e.P[j + 1] - e.P[j - 1], l = Math.hypot(dx, dz) || 1; if (r) return e.lk = { cob: false, kerb: false, pw: 0, pk: look(r.e).pk, kind: 2, h, ti: Math.abs(dx * r.dx + dz * r.dz) / l > .93 ? turn(Math.atan2(r.dz, r.dx)) : -1 }; }
  const kerb = e.c < 8 && !(cob && e.w < 4), pw = kerb ? e.c < 5 ? 3.2 : 1.8 : e.c === 9 && grand.has(e.n) ? 4.4 : 0, pk = grand.has(e.n) || old && e.c < 9 ? 1 : e.c < 5 ? (h < 60 ? 0 : 3) : e.c < 9 ? (h < 45 ? 2 : h < 75 ? 0 : 3) : h < 50 ? 3 : 0;
  return e.lk = { cob, kerb, pw, pk, kind: cob ? kerb ? 3 : 1 : kerb ? 0 : 2, h };
}
// Streets that run straight on through a junction belong together; the others end there and get rounded corners.
const isRoad = e => e.c < 10 && !e.tu;
function joints(n) {
  const L = W.nodeEdges[n]; if (L.jt) return L.jt; const A = L.filter((e, i) => isRoad(e) && L.indexOf(e) === i), d = A.map(e => { const s = e.a === n, i = s ? 0 : e.k - 1, j = s ? 1 : e.k - 2, x = e.P[2 * j] - e.P[2 * i], z = e.P[2 * j + 1] - e.P[2 * i + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }), P = [];
  if (A.length === 2) return L.jt = { deg: 2, A, P: [[A[0], A[1]]] };
  for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const c = d[i][0] * d[j][0] + d[i][1] * d[j][1]; if (c < -.8) P.push([c - (A[i].w + A[j].w) * .02, i, j]); }
  P.sort((a, b) => a[0] - b[0]); const used = new Set(), R = []; for (const [, i, j] of P) if (!used.has(i) && !used.has(j)) { used.add(i); used.add(j); R.push([A[i], A[j]]); } return L.jt = { deg: A.length, A, P: R };
}
const goesOn = (e, n) => { const j = joints(n); return j.deg < 2 || j.P.some(p => p[0] === e || p[1] === e); };
// How far lane lines stop before the end of a street: nothing where only yards and lanes join in
const setback = (e, n) => { const j = joints(n); if (j.deg < 3) return 0; let m = 0; for (const q of j.A) if (q !== e && q.c < 8 && !j.P.some(p => p[0] === e && p[1] === q || p[1] === e && p[0] === q)) m = Math.max(m, q.w / 2); return m ? m + 1.6 : 0; };

// Where two one-way roads join or part, the edge line of one must not run over the asphalt of the other
const LP = [0, 0, 0, 0], laps = (e, s, u) => { const n = s < 45 ? e.a : e.L - s < 45 ? e.b : -1; if (n < 0 || W.nodeEdges[n].length < 3) return false; along(e, s, LP); const x = LP[0] - LP[3] * u, z = LP[1] + LP[2] * u; for (const q of W.nodeEdges[n]) { if (q === e || q.tu || q.c > 7 || !q.ow) continue; const r = q.w / 2 - .5; for (let j = 1; j < q.k; j++) { const ax = q.P[2 * j - 2], az = q.P[2 * j - 1], dx = q.P[2 * j] - ax, dz = q.P[2 * j + 1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r) return true; } } return false; };

// The green strip between two carriageways that run side by side: samples every four metres [x, z, half width of the strip, dx, dz, metres to the nearer junction]
const MED = new Map();
export function medians(id) {
  let R = MED.get(id); if (R) return R; MED.set(id, R = []); const L = (W.tileEdges[id] || []).filter(e => !e.tu && !e.br && e.c < 7 && e.w > 4), o = [0, 0, 0, 0], done = new Set(); if (L.length < 2 || !L.some(e => e.c < 5)) return R;
  const bx = new Map((W.tileEdges[id] || []).map(e => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let j = 0; j < e.k; j++) { a = Math.min(a, e.P[2 * j]); c = Math.max(c, e.P[2 * j]); b = Math.min(b, e.P[2 * j + 1]); d = Math.max(d, e.P[2 * j + 1]); } return [e, [a, b, c, d]]; })), out = (e, x, z, r) => { const b = bx.get(e); return x < b[0] - r || z < b[1] - r || x > b[2] + r || z > b[3] + r; }, X0 = W.X0 + id % W.TX * TS, Z0 = W.Z0 + (id / W.TX | 0) * TS, bare = new Set(W.names?.flatMap((n, i) => /Chavchavadze Ave/.test(n[1]) ? [i + 1] : []));
  const hit = (q, x, z, nx, nz) => { let b = null; for (let j = 1; j < q.k; j++) { const ax = q.P[2 * j - 2] - x, az = q.P[2 * j - 1] - z, dx = q.P[2 * j] - q.P[2 * j - 2], dz = q.P[2 * j + 1] - q.P[2 * j - 1], l = Math.hypot(dx, dz) || 1, c = nx * dz - nz * dx; if (Math.abs(c) < l * .955) continue; const t = (ax * dz - az * dx) / c, u = (ax * nz - az * nx) / c; if (t > 0 && u >= 0 && u <= 1 && (!b || t < b[0])) b = [t, dx / l, dz / l, q.S[j - 1] + u * (q.S[j] - q.S[j - 1])]; } return b; };
  for (const e of L) { if (e.c > 4 || W.ave?.has(e) || bare.has(e.n)) continue; done.add(e); for (const sd of [-1, 1]) for (let s = 2; s < e.L; s += 4) {
    along(e, s, o); const [x, z, dx, dz] = o; if (x < X0 - 30 || z < Z0 - 30 || x > X0 + TS + 30 || z > Z0 + TS + 30) continue; const nx = -dz * sd, nz = dx * sd; let b = null, q0 = null; for (const q of L) { if (q === e || out(q, x, z, 27)) continue; const h = hit(q, x, z, nx, nz); if (h && h[0] < 26 && (!b || h[0] < b[0])) { b = h; q0 = q; } }
    if (!b || done.has(q0)) continue; const a = e.w / 2, g = b[0] - a - q0.w / 2; if (g < 1.4 || g > 13 || q0.c > 4 && g < 2.4) continue; const m = a + g / 2, px = x + nx * m, pz = z + nz * m; if (px < X0 - 8 || pz < Z0 - 8 || px > X0 + TS + 8 || pz > Z0 + TS + 8) continue;
    if (W.tileEdges[id].some(k => k !== e && k !== q0 && !k.tu && !k.br && k.c < 10 && !out(k, px, pz, 14) && (() => { for (let j = 1; j < k.k; j++) { const ax = k.P[2 * j - 2], az = k.P[2 * j - 1], ex = k.P[2 * j] - ax, ez = k.P[2 * j + 1] - az, t = Math.min(1, Math.max(0, ((px - ax) * ex + (pz - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(px - ax - ex * t, pz - az - ez * t) < k.w / 2 + 2.5) return true; } return false; })())) continue;
    if (W.noStrip?.(px, pz)) continue; // a landmark knows better: only posts there
    R.push([px, pz, g / 2, dx, dz, Math.min(s, e.L - s, b[3], q0.L - b[3])]); } }
  return R;
}

// ---- Half floats by table
const HF = new Uint16Array(2048), HI = new Uint16Array(2048); for (let i = 0; i < 2048; i++) { HF[i] = T.DataUtils.toHalfFloat(i / 128 - 8); HI[i] = T.DataUtils.toHalfFloat(i); }
const work = {}, field = S => work[S] ||= (n => ({ R: new Float32Array(n), P: new Float32Array(n), Q: new Float32Array(n), M: new Float32Array(n), G: new Float32Array(n), K: new Float32Array(n), t: new Uint16Array(n), c: new Uint16Array(n) }))((S + 1) * (S + 1));

// Signed distances of one tile: R to the carriageway's edge, P to the paving's edge, K how deep the carriageway lies
function* distances(id, S, zebras, due) {
  const F = field(S), { R, P, Q, M, G, K, t, c } = F, m = S + 1, st = TS / S, x0 = W.X0 + id % W.TX * TS, z0 = W.Z0 + Math.floor(id / W.TX) * TS;
  R.fill(8); P.fill(8); Q.fill(8); M.fill(8); G.fill(9); t.fill(960 | (W.tileTurn?.[id] || 0)); c.fill(1 << 9 | 2 << 7);
  const E = W.tileEdges[id].filter(e => !e.tu && !e.br && e.c < 15), roads = E.filter(e => e.c < 10), par = new Map(roads.map(e => [e, e])), find = e => { while (par.get(e) !== e) e = par.get(e); return e; };
  for (const e of roads) for (const n of [e.a, e.b]) for (const [a, b] of joints(n).P) if (par.has(a) && par.has(b) && look(a).kerb === look(b).kerb) { /* a kerbed street and a flush lane apart: joined, the lane would lie low in one tile and high in the next */ const p = find(a), q = find(b); if (p !== q) par.set(p, q); }
  const groups = new Map(); for (const e of roads) { const g = find(e); groups.has(g) ? groups.get(g).push(e) : groups.set(g, [e]); }
  const box = [0, 0, 0, 0];
  const sweep = (e, reach, put) => {
    const hw = Math.max(e.w / 2, e.ta || 0, e.tb || 0), slim = e.la || e.lb ? s => hw - halfAt(e, s) : null, m0 = goesOn(e, e.a) ? 0 : 1, m1 = goesOn(e, e.b) ? 0 : 1; let bx = 1e9, bz = 1e9;
    for (let j = 1, base = 9; j < e.k; j++) {
      const ax = e.P[2 * j - 2] - x0, az = e.P[2 * j - 1] - z0, bx2 = e.P[2 * j] - x0, bz2 = e.P[2 * j + 1] - z0, dx = bx2 - ax, dz = bz2 - az, l = Math.hypot(dx, dz); if (l < .01) continue; const ux = dx / l, uz = dz / l;
      let a = Math.atan2(uz, ux); a = (a + 6.2832) % Math.PI; if (Math.abs(a - base) > .12 && Math.abs(Math.abs(a - base) - Math.PI) > .12) base = a; const ti = turn(base), r = hw + reach;
      const i0 = Math.max(0, Math.ceil((Math.min(ax, bx2) - r) / st)), i1 = Math.min(S, Math.floor((Math.max(ax, bx2) + r) / st)), j0 = Math.max(0, Math.ceil((Math.min(az, bz2) - r) / st)), j1 = Math.min(S, Math.floor((Math.max(az, bz2) + r) / st)); if (i0 > i1 || j0 > j1) continue;
      box[0] = Math.min(box[0], i0); box[1] = Math.min(box[1], j0); box[2] = Math.max(box[2], i1); box[3] = Math.max(box[3], j1);
      const first = j === 1 && m0, last = j === e.k - 1 && m1, r2 = r * r;
      for (let v = j0; v <= j1; v++) { const pz = v * st - az, k = v * m; let u0 = i0, u1 = i1; // only the slice of the row that the band crosses
        if (Math.abs(uz) > .02) { const w = r / Math.abs(uz), mid = pz * ux / uz + ax; u0 = Math.max(i0, Math.ceil((mid - w) / st)); u1 = Math.min(i1, Math.floor((mid + w) / st)); }
        for (let u = u0; u <= u1; u++) { const px = u * st - ax, s = px * ux + pz * uz; let d; if (s <= 0) { d = px * px + pz * pz; if (d > r2) continue; d = Math.sqrt(d) - hw; if (first) d -= s * 1.2; } else if (s >= l) { const qx = px - dx, qz = pz - dz; d = qx * qx + qz * qz; if (d > r2) continue; d = Math.sqrt(d) - hw; if (last) d += (s - l) * 1.2; } else { d = Math.abs(px * uz - pz * ux); if (d > r) continue; d -= hw; } const S_ = e.S[j - 1] + (s < 0 ? 0 : s > l ? l : s); put(k + u, slim ? d + slim(S_) : d, ti, S_); } }
    }
  };
  for (const [, g] of groups) {
    let wd = 0; for (const e of g) wd = Math.max(wd, e.w); const k = Math.min(5, Math.max(1.6, wd * .55)); box[0] = box[1] = S; box[2] = box[3] = 0; const kerbed = [];
    for (const e of g) { const L = look(e), code = Math.round(e.w * 5) | L.kind << 7 | L.pk << 9, ja = joints(e.a).A.filter(q => q.c < 8).length > 2 ? 0 : -99, jb = joints(e.b).A.filter(q => q.c < 8).length > 2 ? 0 : -99; kerbed.push(L.kerb);
      sweep(e, 4.6, (i, d, ti, s) => { if (d < G[i]) G[i] = d; const pd = d - L.pw; if (L.pw && pd < P[i]) P[i] = pd; if (d < M[i]) { M[i] = d; c[i] = code; const q = Math.min(s - ja, e.L - s - jb) - 5; t[i] = ti | (q <= 0 ? 0 : q >= 10 ? 15 : q * 1.5 | 0) << 6; } }); }
    const kb = kerbed.some(Boolean);
    for (let v = box[1]; v <= box[3]; v++) for (let i = v * m + box[0], e = v * m + box[2]; i <= e; i++) { const d = G[i]; if (d > 8) continue; G[i] = 9; const r = R[i], h = Math.max(0, k - Math.abs(d - r)) / k; R[i] = Math.min(d, r) - h * h * k * .25; if (kb) { const q = Q[i], h2 = Math.max(0, k - Math.abs(d - q)) / k; Q[i] = Math.min(d, q) - h2 * h2 * k * .25; } }
    if (due()) yield;
  }
  for (const e of E) if (e.c === 10 || e.c === 11 || e.c === 14) { const L = look(e), code = 2 << 7 | L.pk << 9; sweep(e, 1.5, (i, d, ti) => { if (d < P[i]) P[i] = d; if (R[i] > .8 && d < M[i]) { M[i] = d; c[i] = code; t[i] = L.ti >= 0 ? L.ti : ti; } }); if (due()) yield; }
  // the strip between two carriageways is land, also where the corners' rounding has run them together
  for (const [x, z, h, dx, dz, s] of medians(id)) { if (s < 7) continue; const w = Math.max(h, 1.05), r = w + 1.4, X = x - x0, Z = z - z0, i0 = Math.max(0, Math.ceil((X - r - 2.2) / st)), i1 = Math.min(S, Math.floor((X + r + 2.2) / st)), j0 = Math.max(0, Math.ceil((Z - r - 2.2) / st)), j1 = Math.min(S, Math.floor((Z + r + 2.2) / st)); for (let v = j0; v <= j1; v++) for (let u = i0; u <= i1; u++) { const px = u * st - X, pz = v * st - Z, q = Math.max(0, Math.abs(px * dx + pz * dz) - 2.1), d = w - Math.hypot(q, px * dz - pz * dx), i = v * m + u; if (d > R[i]) R[i] = d; } }
  // a square that is one open sheet of asphalt, whatever ways cross it (W.sheets, from a landmark): no islands, kerb only round its rim
  for (const { P: L, box: b } of W.sheets || []) { if (b[0] - 8 > x0 + TS || b[2] + 8 < x0 || b[1] - 8 > z0 + TS || b[3] + 8 < z0) continue; const i0 = Math.max(0, Math.floor((b[0] - 6 - x0) / st)), i1 = Math.min(S, Math.ceil((b[2] + 6 - x0) / st)), j0 = Math.max(0, Math.floor((b[1] - 6 - z0) / st)), j1 = Math.min(S, Math.ceil((b[3] + 6 - z0) / st));
    for (let v = j0; v <= j1; v++) { if (due()) yield; const z = z0 + v * st; for (let u = i0; u <= i1; u++) { const x = x0 + u * st, i = v * m + u; let q = 1e9, o = false; for (let j = 0, k = L.length - 1; j < L.length; k = j++) { const ax = L[k][0], az = L[k][1], ex = L[j][0] - ax, ez = L[j][1] - az, w = sat(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)), px = x - ax - ex * w, pz = z - az - ez * w; q = Math.min(q, px * px + pz * pz); if (L[j][1] > z !== az > z && x < -ex * (z - L[j][1]) / -ez + L[j][0]) o = !o; }
      const d = (o ? -1 : 1) * Math.sqrt(q); if (d > 5) continue; if (d < R[i]) R[i] = d; if (d < Q[i]) Q[i] = d; if (d - 3.2 < P[i]) P[i] = d - 3.2; if (d < 0) { c[i] = 127 | c[i] & ~511; t[i] &= 63; } } } }
  if (due()) yield; for (let i = 0; i < K.length; i++) K[i] = R[i] < 1.2 && Q[i] < 2.4 ? KERB * (1 - sat((Q[i] - .6) / 1.8)) : 0;
  // Level with the pavement where people cross and where a bridge begins
  const near = (x, z, r, f) => { const a = Math.max(0, Math.ceil((x - x0 - r) / st)), b = Math.min(S, Math.floor((x - x0 + r) / st)), p = Math.max(0, Math.ceil((z - z0 - r) / st)), q = Math.min(S, Math.floor((z - z0 + r) / st)); for (let v = p; v <= q; v++) for (let u = a; u <= b; u++) f(v * m + u, u * st + x0 - x, v * st + z0 - z); };
  for (const y of zebras) near(y.x, y.z, y.e.w / 2 + 3, (i, dx, dz) => { const s = Math.abs(dx * y.dx + dz * y.dz), w = sat((3.1 - s) / 1.2) * sat((R[i] + .9) / .9); if (w > 0) K[i] *= 1 - .86 * w; });
  for (const e of W.tileEdges[id]) if (e.br && e.c < 12) for (const j of [0, e.k - 1]) near(e.P[2 * j], e.P[2 * j + 1], 10, (i, dx, dz) => { K[i] *= sat((Math.hypot(dx, dz) - 4) / 6); });
  yield; return F;
}

// Where people cross: the map's crossings and lights, and the arms of main junctions that have none. Settled junction by junction for the whole city,
// so that two tiles never disagree about a crossing on the line between them
export function crossings(id) {
  if (!W.zebras) { W.zebras = new Map(); const near = new Map(), key = (x, z) => Math.floor(x / 20) * 8192 + Math.floor(z / 20), o = [0, 0, 0, 0], all = [];
    const add = (e, s, far) => { along(e, s, o); if (W.noZebra?.(o[0], o[1])) return; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of near.get(key(o[0] + i * 20, o[1] + j * 20)) || []) if (Math.hypot(q.x - o[0], q.z - o[1]) < (q.e === e ? far : 6)) return; const q = { e, s, x: o[0], z: o[1], dx: o[2], dz: o[3], light: false }, k = key(q.x, q.z); (near.get(k) || near.set(k, []).get(k)).push(q); all.push(q); }, ok = e => !e.tu && !e.br && e.c > 0 && e.c < 7, room = (e, s) => { const a = setback(e, e.a), b = setback(e, e.b), z = e.L - b; return z - a > 5 ? Math.min(Math.max(s, a ? a + 1.7 : 0), b ? z - 1.7 : e.L) : s; };
    for (const k of ['crossing', 'traffic_signals']) for (const p of W.city?.points?.[k] || []) { const n = nearest(p[0], p[1], 6, ok); if (n) add(n.e, room(n.e, n.s), 7); }
    for (const e of W.edges) if (ok(e) && e.c < 6 && e.w > 5.8) for (const n of [e.a, e.b]) { const q = setback(e, n), j = joints(n); if (!q || e.L < q + 14 || !j.A.some(a => a.c < 5) || j.A.filter(a => a.c < 7).length < 3) continue; add(e, n === e.a ? q + 1.7 : e.L - q - 1.7, 16); }
    // over both carriageways of an avenue people go straight on
    for (const q of all) { if (q.set || !q.e.ow) continue; let b = null, bd = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of near.get(key(q.x + i * 20, q.z + j * 20)) || []) { if (p.e === q.e || !p.e.ow || p.set || Math.abs(p.dx * q.dx + p.dz * q.dz) < .94) continue; const x = p.x - q.x, z = p.z - q.z, l = Math.abs(x * q.dx + z * q.dz), w = Math.abs(x * q.dz - z * q.dx); if (w > (q.e.w + p.e.w) / 2 && w < 30 && l < bd) { bd = l; b = p; } } if (!b || bd < .4) continue; const s = room(b.e, b.s - ((b.x - q.x) * q.dx + (b.z - q.z) * q.dz) * Math.sign(b.dx * q.dx + b.dz * q.dz)); if (s < 0 || s > b.e.L) continue; along(b.e, s, o); Object.assign(b, { s, x: o[0], z: o[1], dx: o[2], dz: o[3] }); q.set = b.set = 1; }
    for (const q of all) { const T_ = new Set(); for (const a of [-9, 9]) for (const b of [-9, 9]) T_.add(tileOf(q.x + a, q.z + b)); for (const t of T_) (W.zebras.get(t) || W.zebras.set(t, []).get(t)).push(q); } }
  return W.zebras.get(id) || [];
}

// ---- The look of the surfaces, shared by the land and by bridge decks
// the same numbers as h1 below
const hash = (x, y) => { let n = Math.imul(x + 40000, 1597334677) ^ Math.imul(y + 40000, 3812015801); n = Math.imul(n ^ n >>> 15, 2246822519); return ((n ^ n >>> 13) & 0xffffff) / 16777215; };
const SURF = `
uniform highp sampler2DArray uD; uniform vec3 uC[12]; uniform vec3 uX[12];
vec3 sC; vec2 sN; float sR;
float h1(vec2 p){ uvec2 q=uvec2(ivec2(p)+40000); uint n=q.x*1597334677u^q.y*3812015801u; n=(n^(n>>15))*2246822519u; return float((n^(n>>13))&0xffffffu)/16777215.; }
${latticeGLSL('uNoise', 512)}
void lay(int i, vec2 p, vec2 dx, vec2 dy, out vec3 c, out vec2 n, out float l){ if(abs(dx.x*dy.y-dx.y*dy.x)<=.002*length(dx)*length(dy)+1e-12){ float m=max(length(dx),length(dy))+1e-5; dx=vec2(m,0.); dy=vec2(0.,m); } vec4 t=textureGrad(uD,vec3(p,float(i)),dx,dy); l=t.r*2.; l*=l; c=max(uC[i]*l+uX[i]*(t.a*2.-1.),vec3(.002)); n=t.gb*2.-1.; }
// lp: along and across the street in metres, u: distance from its middle, hw: half its width, open: 1 away from junctions
void asphalt(vec2 lp, vec2 lx, vec2 ly, vec2 w, float u, float hw, float open, float px, float quiet){
  vec3 a,b; vec2 n,m; float l,k; float big=vn(w*.043), mid=vn(w*.31), fine=vn(w*2.3), str=vn(w*.0061+3.);
  float fr=smoothstep(.56,.62,str+.10*(big-.5));
  if(fr>.5) lay(0,lp/1.9,lx/1.9,ly/1.9,a,n,l); else { lay(1,lp/2.3,lx/2.3,ly/2.3,a,n,l); }
  a*=mix(.80+.36*big+.14*(mid-.5), .92+.16*big, fr);
  float ck=(1.-fr)*smoothstep(.52,.60,vn(w*.027+17.)+.18*(mid-.5));
  if(ck>.01){ lay(2,lp.yx/3.1,lx.yx/3.1,ly.yx/3.1,b,m,k); m=m.yx; b*=.85+.3*big; a=mix(a,mix(a,b,.8),ck); n=mix(n,m*1.2,ck); l=mix(l,k,ck); }
  a*=mix(1.,clamp(l*1.02,.35,2.1),.34*smoothstep(.05,.004,px)); // light and dark stones of the mix, for the eye close to them
  float ro=.93-.04*fr;
  // long cracks across and along the street, wandering, some of them sealed with a snake of tar
  { vec2 g=lp/vec2(7.3,5.1); vec2 c=floor(g); float r=h1(c+41.); if(r<.40*(1.-.8*fr)){ bool al=r<.18; float t=al?lp.x:lp.y, o=(vn(vec2(t*.55,c.x*7.+c.y*3.))-.5)*1.5+(vn(vec2(t*2.9,c.y*5.+c.x))-.5)*.34+(vn(vec2(t*11.,c.x))-.5)*.09; vec2 q=(g-c-.5)*vec2(7.3,5.1); float d=abs((al?q.y:q.x)-o), en=smoothstep(1.,.6,abs(al?q.x/3.65:q.y/2.55)); bool tar=h1(c+77.)<.42; float w=tar?.024+.012*vn(vec2(t*3.,1.)):.0055+.006*vn(vec2(t*6.,2.)); float k=smoothstep(w+px,w*.55,d)*clamp(w*1.6/px,0.,1.)*en; a=mix(a,tar?vec3(.024,.025,.027):a*.22,k*(tar?.92:.85)); ro=mix(ro,.9,tar?k*.8:0.); n*=1.-(tar?k:0.); if(!tar) a*=1.-.16*smoothstep(.10,.0,d)*en; } }
  // mended rectangles, cut along the street, with a poured edge
  for(int i=0;i<2;i++){ vec2 g=i==0?vec2(17.,3.4):vec2(6.3,2.6), q=lp/g+float(i)*7.37, c=floor(q); float r=h1(c+float(i)*91.); if(r>(i==0?.15:.085)*(1.-.7*fr)*(.45+1.2*str)) continue; vec2 e=vec2(.16+.3*h1(c+5.),.24+.24*h1(c+9.)), p=(abs(q-c-.5)-e)*g; float d=max(p.x,p.y)+(fine-.5)*.03; float in_=smoothstep(px,-px,d), rim=smoothstep(.035+px,.015,abs(d))*clamp(.05/px,0.,1.); vec3 v; vec2 vm; float vl; lay(0,lp/1.6+.4,lx/1.6,ly/1.6,v,vm,vl); float t=.62+.95*h1(c+3.); a=mix(a,v*t,in_); n=mix(n,vm,in_); a=mix(a,vec3(.03),rim*.6*step(.3,h1(c+71.))); ro=mix(ro,.6,rim*.7); }
  // wheels polish two bands in each lane, engines drip between them
  a*=mix(vec3(.80,.845,.90),vec3(1.),fr); // worn stone is cool grey, not sand
  float ln=max(1.,floor(hw/3.05+.35)), lw=hw/ln, q=fract(u/lw), t1=(abs(q-.5)-.25)/.085, t2=(q-.5)/.10; if(hw<2.9){ t1=(u-.78)/.3; t2=u/.35; } float tr=exp(-t1*t1), oil=exp(-t2*t2);
  float on=open*(1.-quiet)*(.55+.6*vn(vec2(lp.x*.05,floor(u/lw))));
  a*=1.+on*(.15*tr-.27*oil*(.4+1.*mid)); { vec2 g=lp/2.3, c=floor(g); float r=h1(c+19.); if(r<.13&&px<.05){ float d=length(g-c-.3-.4*vec2(h1(c+2.),h1(c+6.)))*2.3; a*=1.-.5*smoothstep(.06+r*2.2,.02,d+(fine-.5)*.12)*(1.-.5*open*0.); } } // drips and spills ro-=.10*on*tr; n*=1.-.35*on*tr;
  // seam down the middle of the paving job, sealed here and there
  float sm=abs(u-(hw>4.?lw:0.)+(vn(vec2(lp.x*.7,3.))-.5)*.07), sw=step(.45,vn(vec2(lp.x*.06,floor(w.x*.004)))); a=mix(a,vec3(.03),smoothstep(.028+px,.012,sm)*clamp(.03/px,0.,1.)*sw*.75*open*(1.-quiet));
  sC=a; sN=n; sR=ro;
}`;
const chunk = (s, a, b) => { if (!s.includes(a)) console.warn('ground: missing', a); return s.replace(a, b); };

export class Ground {
  constructor(scene, tex, above) {
    this.scene = scene; this.above = above; above.anisotropy = 8;
    // The carriageway lies a kerb's height under the land: whoever asks for the height gets the road where a road is.
    if (!W.h0) { W.h0 = W.h; W.sunk = new Array(W.TX * W.TZ).fill(null); W.h = (x, z) => { const u = (x - W.X0) / TS, v = (z - W.Z0) / TS, i = Math.floor(u), j = Math.floor(v), s = W.sunk[j * W.TX + i]; if (!s || i < 0 || i >= W.TX) return W.h0(x, z); const p = (u - i) * 400, q = (v - j) * 400, a = p | 0, b = q | 0, k = b * 401 + a, f = p - a, g = q - b; return W.h0(x, z) - ((s[k] * (1 - f) + s[k + 1] * f) * (1 - g) + (s[k + 401] * (1 - f) + s[k + 402] * f) * g) / 1000; }; W.marked = true; }
    const macro = { uAbove: { value: above }, uAboveBox: { value: new T.Vector4(W.X0, W.Z0, W.X1 - W.X0, W.Z1 - W.Z0) } };
    initRiver();
    this.uni = { uNoise: { value: lattice(hash, 512) }, uD: { value: null }, uC: { value: Array.from({ length: 12 }, () => new T.Vector3(.2, .2, .2)) }, uX: { value: Array.from({ length: 12 }, () => new T.Vector3()) }, ...macro };
    const flat = new T.DataArrayTexture(new Uint8Array(12 * 4).map((_, i) => 128), 1, 1, 12); flat.needsUpdate = true; this.uni.uD.value = flat;
    this.cells = null; this.canvas = document.createElement('canvas'); this.decalMat = this.decals(); const all = cover.then(() => this.surfaces()); this.ready = PATIENT ? all : Promise.resolve(); all.catch(e => { if (!PATIENT) console.error('ground', e); });
  }
  // Twelve scanned surfaces in one stack: brightness, two slopes, place on the surface's own colour axis
  async surfaces() {
    const [J, l, n, a, an] = await Promise.all([fetch('tex/road.json').then(r => r.json()), ...['road-l.jpg', 'road-n.jpg', 'road-a.webp', 'road-an.jpg'].map(async f => createImageBitmap(await (await fetch('tex/' + f)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))]);
    const S = n.width >> (SMALL ? 3 : 2), Q = n.width >> 2, d = new Uint8Array(S * S * 48), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true });
    for (let i = 0; i < 12; i++) { const x = i % 4 * Q, y = (i >> 2) * Q, o = i * S * S * 4; g.drawImage(n, x, y, Q, Q, 0, 0, S, S); const p = g.getImageData(0, 0, S, S).data; g.drawImage(l, x, y, Q, Q, 0, 0, S, S); const q = g.getImageData(0, 0, S, S).data; for (let k = 0; k < S * S * 4; k += 4) { d[o + k] = q[k]; d[o + k + 1] = p[k]; d[o + k + 2] = p[k + 1]; d[o + k + 3] = p[k + 2]; } }
    const t = new T.DataArrayTexture(d, S, S, 12); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };
    J.layers.forEach((y, i) => { this.uni.uC.value[i].fromArray(y.c); this.uni.uX.value[i].fromArray(y.a); }); this.uni.uD.value = t; this.cells = J.cells;
    const tx = (b, srgb) => { const q = new T.Texture(b); q.flipY = false; q.premultiplyAlpha = false; if (srgb) q.colorSpace = T.SRGBColorSpace; q.minFilter = T.LinearMipmapLinearFilter; q.anisotropy = 8; q.needsUpdate = true; return q; };
    this.decalMat.map = tx(a, true); this.decalN.value = tx(an, false); this.decalMat.needsUpdate = true;
    // tiles made before the pictures came get their signs now
    for (const m of this.waiting || []) if (m.parent) for (const _ of this.addDecals(m, () => false)); this.waiting = null;
  }
  material(mask) {
    const m = new T.MeshStandardMaterial({ roughness: .9, envMapIntensity: .7 }), u = this.uni;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u, shared, river, { uMask: { value: mask.t }, uF: { value: mask.f }, uOrg: { value: mask.o }, uS: { value: mask.S } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; varying vec3 vP; varying float vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vS=aS;');
      s.fragmentShader = chunk(chunk(chunk(chunk(s.fragmentShader, '#include <common>', `#include <common>
        varying vec3 vP; varying float vS; uniform sampler2D uMask,uAbove; uniform highp sampler2D uF; uniform vec4 uAboveBox; uniform vec2 uOrg; uniform float uS; ${riverGLSL} ${SURF}`),
      '#include <map_fragment>', `
        if(riverSD(vP.xz)<-.25) discard; vec2 w=vP.xz, uv=(w-uOrg)/${TS}., fc=uv*uS; vec2 wx=dFdx(w), wy=dFdy(w); float px=max(length(wx),length(wy))*.7+.0005, far=length(vViewPosition);
        vec2 F=textureLod(uF,(fc+.5)/(uS+1.),0.).rg; vec2 I=texelFetch(uF,ivec2(clamp(fc+.5,vec2(0.),vec2(uS))),0).ba; float lod=log2(px*1.4); vec3 k=textureLod(uMask,uv,max(0.,lod+log2(float(textureSize(uMask,0).x)/200.))).rgb;
        int cd=int(I.y+.5), tj=int(I.x+.5), kind=(cd>>7)&3, pk=(cd>>9)&3; float hw=max(1.,float(cd&127)*.1), open=float(tj>>6)/15., th=float(tj&63)*${(Math.PI / 60).toFixed(7)};
        vec2 e1=vec2(cos(th),sin(th)), e2=vec2(-e1.y,e1.x), lp=vec2(dot(w,e1),dot(w,e2)), lx=vec2(dot(wx,e1),dot(wx,e2)), ly=vec2(dot(wy,e1),dot(wy,e2));
        float d=F.x, big=vn(w*.07)*.6+vn(w*.31)*.4, mid=vn(w*1.3), dirt=vn(w*.55+9.)*.6+vn(w*4.1)*.4;
        float dr=d+(kind==2?(vn(w*2.1)-.5)*.30+(vn(w*9.)-.5)*.08:0.), aa=clamp(px,.012,3.);
        float road=vS>.5?1.:vS<-.5?0.:smoothstep(aa,-aa,dr);
        float plaza=smoothstep(.5-.5*clamp(px/.4,.2,1.),.5+.5*clamp(px/.4,.2,1.),k.r), dp=plaza>.5?-2.:F.y, pav=max(plaza,smoothstep(aa,-aa,dp+(mid-.5)*.12)), med=smoothstep(.55,.8,min(k.g,k.b)); pav*=1.-med*smoothstep(.17-aa,.17+aa,d);
        
        float gr=smoothstep(.38,.62,k.g+(dirt-.5)*.25*(1.-smoothstep(30.,120.,far)))*(1.-pav);
        vec2 aq=(w-uAboveBox.xy)/uAboveBox.zw; float ml0=max(0.,lod+log2(float(textureSize(uAbove,0).x)/uAboveBox.z)); vec3 mac=mix(textureLod(uAbove,vec2(aq.x,1.-aq.y),ml0).rgb,textureLod(uAbove,vec2(aq.x,1.-aq.y),max(ml0,4.)).rgb,.55); /* half of it blurred away: its own light and dark made blotches of forty metres */
        vec3 C=vec3(0.); vec2 Nn=vec2(0.); float Ro=.95; vec3 c; vec2 n; float l;
        if(vS>1.5){ // face of the kerb: 2 at the top edge, 3 at the gutter
          float t=vS-2.; lay(8,vec2(lp.x+lp.y,vP.y)*.8,(lx.xx+ly.yy)*.4,vec2(0.,length(vec2(dFdx(vP.y),dFdy(vP.y))))*.8,c,n,l); float jt=abs(fract(lp.x)-.5)*1.; c*=(.92+.25*big)*mix(1.12,.5,smoothstep(.0,1.,t))*(1.-.65*smoothstep(.012+px,.004,.5-jt)*clamp(.02/px,0.,1.));
          c=mix(c,uC[10]*.5,smoothstep(.55,1.,t+(dirt-.5)*.5)*.7); float yk=step(h1(vec2(floor(lp.x/11.),7.)),.05)*step(.36,vn(lp*7.)*.6+mid*.4); c=mix(c,vec3(.52,.36,.03)*(.7+.4*l),yk*(kind==0?.9:0.)); C=c; Ro=.85; Nn=vec2(0.);
        } else {
        if(road<.999){
          if(pav>.001){
            vec3 pc; vec2 pn; float ro=.88;
            if(pk==0) lay(3,lp/2.4,lx/2.4,ly/2.4,pc,pn,l); else if(pk==1){ lay(4,lp/2.6,lx/2.6,ly/2.6,pc,pn,l); pc*=1.05+.25*(h1(floor(lp/.65))-.5); ro=.72; pn*=1.3; } else if(pk==2) lay(5,lp/2.9,lx/2.9,ly/2.9,pc,pn,l); else lay(7,lp/1.25,lx/1.25,ly/1.25,pc,pn,l);
            if(pk==2){ float bk=smoothstep(.47,.56,vn(w*.11+40.)); if(bk<.99){ vec3 q; vec2 qn; float ql; lay(1,lp/2.,lx/2.,ly/2.,q,qn,ql); q*=vec3(1.5,1.44,1.34); vec2 sl=abs(fract(lp/vec2(1.5,1.5))-.5)*1.5; float jn=.75-max(sl.x,sl.y); q*=(.95+.12*(h1(floor(lp/1.5))-.5))*(1.-.6*smoothstep(.012+px,.004,jn)*clamp(.02/px,0.,1.)); pc=mix(q,pc,bk); pn=mix(qn*.6,pn,bk); } }
            { vec2 sz=pk==1?vec2(1.30,.65):pk==0?vec2(1.2):pk==3?vec2(1.25):vec2(1.5), sl=lp/sz; if(pk==1) sl.x+=.5*mod(floor(sl.y),2.); vec2 sc=floor(sl), sf=(.5-abs(fract(sl)-.5))*sz; float t1=h1(sc+13.), t2=h1(sc+29.), nr=clamp(.05/px,0.,1.); if(pk<2){ pc*=mix(1.,.84+.31*t1,nr); pc*=mix(vec3(1.),t2<.3?vec3(1.05,1.,.92):t2>.75?vec3(.95,.99,1.06):vec3(1.),nr); float jn=min(sf.x,sf.y); pc*=1.-.62*smoothstep(.011+px,.003,jn)*clamp(.022/px,0.,1.); pc*=1.-.16*smoothstep(.09,.0,jn)*nr; float hr=h1(sc+53.); if(hr<.10&&px<.03){ float cd=abs((fract(sl.x)-.5)*sz.x*(hr<.05?1.:-1.)+(fract(sl.y)-.5)*sz.y*1.4+(vn(lp*5.)-.5)*.22); pc*=1.-.6*smoothstep(.006+px,.002,cd); } } }
            pc*=.78+.38*big; pc*=1.-.34*smoothstep(.52,.82,dirt)*(1.-.4*float(pk==1)); pc*=1.-.22*smoothstep(.60,.74,vn(w*.9+33.)*.6+vn(w*3.7)*.4);
            vec2 gq=w/.42, gc=floor(gq); float gh=h1(gc); if(gh<.30&&px<.03){ float gd=length(gq-gc-vec2(.25)-.5*vec2(h1(gc+3.),h1(gc+8.)))*.42; pc*=1.-.42*smoothstep(.020,.014,gd-.012*gh); }
            // granite kerb along the edge, one stone a metre, a joint behind it
            if(kind!=2&&d<.24&&d>-.6&&(cd&127)>0){ float kb=smoothstep(.17+px*.5,.17-px*.5,d)*(kind==1?.0:1.); vec3 q; vec2 qn; lay(8,lp*.8,lx*.8,ly*.8,q,qn,l); float jt=.5-abs(fract(lp.x)-.5); q*=(.95+.25*big)*(1.-.65*smoothstep(.012+px,.004,jt)*clamp(.02/px,0.,1.))*(1.+.18*smoothstep(.03,.0,d)); float yk=step(h1(vec2(floor(lp.x/11.),7.)),.05)*step(.36,vn(lp*7.)*.6+mid*.4); q=mix(q,vec3(.52,.36,.03)*(.7+.4*l),yk*(kind==0?.9:0.)); pc=mix(pc,q,kb); pn=mix(pn,qn*.6,kb); pc*=1.-.55*smoothstep(.014+px,.004,abs(d-.178))*clamp(.02/px,0.,1.); }
            // earth creeps in from the outer side
            pc=mix(pc,uC[10]*.8,smoothstep(-.55,.02,dp+(dirt-.5)*.8)*.65*(1.-plaza)); C=pc; Nn=pn; Ro=ro; }
          if(pav<.999){
            vec3 so; vec2 sn; lay(10,w/2.7,wx/2.7,wy/2.7,so,sn,l); so=mix(so*(.72+.5*big),mac*1.2*(.6+.4*l),.42+.2*smoothstep(150.,600.,far)); float gv=max(smoothstep(.45,.62,vn(w*.19+5.)+.2*(mid-.5)),smoothstep(1.3,.2,d+mid*.6)); gv*=.75*smoothstep(.25,.8,l+gv*.6-.2); if(gv>.01){ vec3 q; vec2 qn; lay(11,w/1.7,wx/1.7,wy/1.7,q,qn,l); q*=.62+.35*big; so=mix(so,q,gv); sn=mix(sn,qn,gv); }
            float tuft=max(gr,smoothstep(.56,.80,vn(w*.8+60.)*.45+big*.3+dirt*.25)*.7*(1.-smoothstep(60.,200.,far))); tuft=max(tuft,smoothstep(120.,400.,far)*.45*smoothstep(.15,.85,vn(w*.045+31.)*.5+big*.2+mid*.3)); if(tuft>.01){ vec3 q,q2; vec2 qn; lay(9,w/1.6,wx/1.6,wy/1.6,q,qn,l); q*=mix(vec3(1.05,1.,.8),vec3(1.5,1.12,.75),smoothstep(.4,.75,big))*(.7+.5*big); { float ml=dot(mac,vec3(.3,.6,.1)); vec3 lawn=ml*mix(vec3(.80,1.16,.46),vec3(1.0,1.1,.5),smoothstep(.35,.7,vn(w*.03+11.))); q=mix(q,mix(mac,lawn,.75)*(.55+.45*l),.30+.45*smoothstep(40.,300.,far)); } float bare=smoothstep(.60,.74,vn(w*.47+80.)*.7+dirt*.3)*.6*(1.-smoothstep(25.,110.,far)); float g=tuft*(1.-bare); so=mix(so,q,g); sn=mix(sn,qn,g); }
            { // open land keeps its grain from far off: dry tufts, low scrub and pale stones, each fading only when smaller than a pixel
              float wild=1.-.75*smoothstep(.3,.8,k.g), g1=1.-smoothstep(3.,9.,px), g2=1.-smoothstep(.9,2.6,px), g3=1.-smoothstep(.25,.9,px);
              so*=1.+wild*((vn(w*.29+17.)-.5)*.46*g1+(vn(w*.95+3.)-.5)*.50*g2+(vn(w*3.1)-.5)*.40*g3);
              vec2 cb=w/13., ci=floor(cb); float ch=h1(ci+23.), cd=length(cb-ci-vec2(h1(ci+2.),h1(ci+6.))*.5-.25)*13.+(vn(w*.7)-.5)*5.+(vn(w*2.3)-.5)*1.6, cr=1.2+3.*fract(ch*13.); so=mix(so,vec3(dot(so,vec3(.33)))*vec3(.60,.70,.40),wild*step(ch,.34)*smoothstep(cr+.8+px*.5,cr-.8-px*.5,cd)*g1*.75); // thickets
              vec2 b=w/4.6, bi=floor(b), bo=vec2(h1(bi+3.),h1(bi+8.))*.5+.25; float bh=h1(bi+41.), bd=length(b-bi-bo)*4.6+(vn(w*1.9)-.5)*1.1, br=.45+1.1*fract(bh*7.); so=mix(so,vec3(dot(so,vec3(.33)))*vec3(.62,.72,.38),wild*step(bh,.30)*smoothstep(br+.25+px*.5,br-.25-px*.5,bd)*g1*.8);
              vec2 s=w/1.7, si=floor(s), sf=s-si-vec2(h1(si+5.),h1(si+9.))*.5-.25; float sh=h1(si+77.), sr=.05+.16*fract(sh*31.); so=mix(so,vec3(.42,.39,.34)*(.8+.4*mid),wild*step(sh,.13)*smoothstep(sr+.03+px*.4,sr-.03-px*.4,length(sf*vec2(1.,1.35)))*g2*.85); }
            C=mix(so,C,pav); Nn=mix(sn,Nn,pav); Ro=mix(.96,Ro,pav); }
        }
        // asphalt is worked out once, for the yard or for the street: a compiler writes the whole of it out at every call
        float as=road<.999?smoothstep(.3,.7,k.b)*(1.-pav)*(1.-med):0.; bool yard=as>0.&&road<.5;
        if(road>.001||yard){
          float u=max(0.,d+hw);
          // where cobbles meet asphalt: a smooth line through the half-metre cells, and the asphalt laps over the joints before the stones
          float cb=yard?0.:float(kind&1); if(px<.25&&!yard){ vec2 g=fc*.5, gi=floor(g), f=g-gi; vec2 w0=.5*(1.-f)*(1.-f), w2=.5*f*f, w1=1.-w0-w2; cb=0.; for(int j=0;j<3;j++) for(int i=0;i<3;i++){ ivec2 q=ivec2(clamp((gi+vec2(float(i),float(j))-1.)*2.+1.,vec2(0.),vec2(uS))); cb+=(i==0?w0.x:i==1?w1.x:w2.x)*(j==0?w0.y:j==1?w1.y:w2.y)*float((int(texelFetch(uF,q,0).a+.5)>>7)&1); } cb+=(vn(w*1.7)-.5)*.22*step(.02,cb)*step(cb,.98); }
          vec3 kC=vec3(0.); vec2 kN=vec2(0.); float kR=0.; if(cb<.68) asphalt(yard?w:lp,yard?wx:lx,yard?wy:ly,w,yard?9.:u,yard?6.:hw,yard?1.:open,px,yard||kind==2?1.:0.);
          if(cb>.32){ kC=sC; kN=sN; kR=sR; bool sw=kind==3&&pk==0; /* grey setts laid in courses across the street: Varaziskhevi */ vec2 sp=sw?lp.yx:lp; lay(6,sp/1.45,(sw?lx.yx:lx)/1.45,(sw?ly.yx:ly)/1.45,sC,sN,l); float st=vn(lp*6.4); sC*=(.68+.42*big)*mix(vec3(1.),mix(vec3(.82,.9,1.05),vec3(1.12,.96,.82),st),.55); if(sw) sC=mix(sC,vec3(dot(sC,vec3(.33)))*vec3(.94,.99,1.06),.7); sN*=1.5; sR=.80-.22*smoothstep(1.,2.,l);
            if(cb<.68){ float lum=dot(sC,vec3(.33)), up=smoothstep(.45,1.5,lum/max(dot(uC[6],vec3(.33)),.01)), cv=smoothstep(.12,-.12,cb-.50+(up-.5)*.30); sC=mix(sC,kC*(1.-.25*smoothstep(.0,.5,cv)*smoothstep(1.,.5,cv)),cv); sN=mix(sN,kN,cv); sR=mix(sR,kR,cv); } }
          C=mix(C,sC*(.85+.3*big),as); Nn=mix(Nn,sN,as); Ro=mix(Ro,sR,as); if(road>.001){
          float in_=-d; if(kind!=2&&kind!=1&&vS>.5){ // dust and damp in the gutter
            sC=mix(sC,uC[10]*(.45+.4*mid),smoothstep(.75,.03,in_+(dirt-.4)*.9)*.62); sC*=.52+.48*smoothstep(.0,.16,in_); }
          else if(kind==2) sC=mix(sC,uC[11]*.62,smoothstep(.7,.05,in_+(dirt-.4)*.8)*.75*(1.-smoothstep(.2,.6,k.b))); // no strip of dust where a lane runs through a yard of asphalt
          float pd=smoothstep(.735,.765,vn(w*.31+21.)*.72+vn(w*1.1)*.28)*smoothstep(1.7,.5,in_)*step(.66,vn(w*.009+70.)); if(pd>.01){ sC*=1.-.45*pd; sR=mix(sR,.42,pd); sN*=1.-.7*pd; } /* a damp place, not a mirror: it is dry weather */
          C=mix(C,sC,road); Nn=mix(Nn,sN,road); Ro=mix(Ro,sR,road);
          if(uS<300.&&hw>3.1&&kind==0&&open>.6) C=mix(C,vec3(.4),smoothstep(.10+px,.05,u)*clamp(.12/px,0.,1.)*road*.7*step(.5,fract(lp.x/6.)));
        } } }
        diffuseColor.rgb=C; vec2 gt=road>.5||pav>.5?e1*Nn.x-e2*Nn.y:vec2(Nn.x,-Nn.y); gt*=smoothstep(55.,6.,far);`),
      '#include <roughnessmap_fragment>', 'float roughnessFactor=Ro;'),
      '#include <normal_fragment_maps>', 'if(vS<1.5) normal=normalize(normal+(viewMatrix*vec4(gt.x,0.,gt.y,0.)).xyz*.9);'); };
    m.side = T.DoubleSide; m.shadowSide = T.FrontSide; return m;
  }
  // For street.js: bridge decks. Needs attribute uv = (metres from the middle, metres along) and hw = half the carriageway.
  deckMaterial() {
    if (this.deckMat) return this.deckMat; const m = this.deckMat = new T.MeshStandardMaterial({ roughness: .9, envMapIntensity: .7, side: T.DoubleSide }), u = this.uni;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float hw; varying vec2 vU; varying float vH; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv; vH=hw; vP=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = chunk(chunk(chunk(s.fragmentShader, '#include <common>', `#include <common>\nvarying vec2 vU; varying float vH; varying vec3 vP; ${SURF}`), '#include <map_fragment>', `vec2 lp=vU.yx, lx=dFdx(lp), ly=dFdy(lp); float px=max(length(lx),length(ly))*.7+.0005; asphalt(lp,lx,ly,vP.xz,abs(vU.x),vH,1.,px,0.); float in_=vH-abs(vU.x); sC=mix(sC,uC[10]*.5,smoothstep(.7,.03,in_+(vn(vP.xz*2.)-.4)*.8)*.6); diffuseColor.rgb=sC;`), '#include <roughnessmap_fragment>', 'float roughnessFactor=sR;'); };
    return m;
  }
  // What lies round the houses where the map says nothing. Blocks stand in lawn with a drive of asphalt along one side and cars' places by the service roads;
  // old and grand houses have a hard court, sheds and showrooms a forecourt, private houses a garden. Bare earth is left for hills and building sites.
  yards(g, id, ox, oz, k) {
    const B = W.b; if (!B || !W.outline) return; const L = [], ti = id % W.TX, tj = id / W.TX | 0;
    for (let j = Math.max(0, tj - 1); j <= Math.min(W.TZ - 1, tj + 1); j++) for (let i = Math.max(0, ti - 1); i <= Math.min(W.TX - 1, ti + 1); i++) { const t = j * W.TX + i; for (let b = W.bFirst[t]; b < W.bFirst[t + 1]; b++) { const q = B.kind[b], r = (B.w[b] + B.d[b]) / 2 + 24; if (q === 6 || q === 8 || B.mh[b] > 3 || B.x[b] < ox - r || B.x[b] > ox + TS + r || B.z[b] < oz - r || B.z[b] > oz + TS + r) continue; L.push([b, q, W.outline(b)]); } }
    const ring = (O, w, c) => { g.strokeStyle = c; g.lineWidth = w * 2; g.beginPath(); g.moveTo(O[0][0], O[0][1]); for (let i = 1; i < O.length; i++) g.lineTo(O[i][0], O[i][1]); g.closePath(); g.stroke(); }, hue = (q, b) => q === 3 || q === 4 && B.h[b] > 24;
    if (Math.hypot(ox + 800, oz + 1100) > 2600) { g.strokeStyle = '#0f0'; for (const e of W.tileEdges[id]) if (!e.tu && !e.br && e.c < 4) { g.lineWidth = e.w + 26; g.beginPath(); g.moveTo(e.P[0], e.P[1]); for (let j = 1; j < e.k; j++) g.lineTo(e.P[2 * j], e.P[2 * j + 1]); g.stroke(); } } // verges of the big roads
    for (const [b, q, O] of L) if (hue(q, b)) ring(O, B.h[b] > 9 ? 20 : 12, '#0f0'); else if (q === 0) ring(O, 13, '#007b00'); // gardens: half grass, half dug earth
    for (const [b, q, O] of L) if (q === 0) ring(O, 1.5, '#00b');
    for (const [b, q, O] of L) if (q === 1 || q === 2) ring(O, 8, '#00f'); else if (q === 5) ring(O, 5, '#00f'); else if ((q === 4 || q === 7) && !hue(q, b)) ring(O, 11, '#00f');
    // drives and places for cars, broken by trees and beds
    const line = (e, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(e.P[0], e.P[1]); for (let j = 1; j < e.k; j++) g.lineTo(e.P[2 * j], e.P[2 * j + 1]); g.stroke(); };
    g.strokeStyle = '#00f'; g.lineCap = 'butt'; for (const e of W.tileEdges[id]) if (!e.tu && !e.br && e.c === 8) { line(e, e.w + 1.6); g.setLineDash([17, 9 + e.i % 7]); line(e, e.w + 9); g.setLineDash([]); }
    for (const [b, q, O] of L) if (hue(q, b)) { ring(O, 1.3, '#00f'); // the strip that keeps rain off the wall, then the drive before the entrances
      let m = 0, l = 0, A = 0; for (let i = 0; i < O.length; i++) { const p = O[i], n = O[(i + 1) % O.length], d = Math.hypot(n[0] - p[0], n[1] - p[1]); A += p[0] * n[1] - n[0] * p[1]; if (d > l + .5) { l = d; m = i; } } if (l < 18) continue;
      const p = O[m], n = O[(m + 1) % O.length], s = (A > 0 ? 1 : -1) / l, x = (n[1] - p[1]) * s, z = (p[0] - n[0]) * s, d = 6.2; g.lineWidth = 3.8; g.beginPath(); g.moveTo(p[0] + x * d, p[1] + z * d); g.lineTo(n[0] + x * d, n[1] + z * d); g.stroke(); if (l > 34) { g.lineWidth = 5; g.setLineDash([12, 15]); g.beginPath(); g.moveTo(p[0] + x * (d + 4), p[1] + z * (d + 4)); g.lineTo(n[0] + x * (d + 4), n[1] + z * (d + 4)); g.stroke(); g.setLineDash([]); } }
    g.lineCap = 'round';
  }
  // Lawns, squares and dirt paths of one tile painted from above: red paving, green grass
  paint(ti, tj, size) {
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'), k = size / TS, ox = W.X0 + ti * TS, oz = W.Z0 + tj * TS, id = tj * W.TX + ti, FC = { 1: '#0f0', 2: '#0f0', 3: '#f00', 4: '#0f0', 6: '#000', 7: '#0f0', 8: '#f00', 9: '#00f', 10: '#008', 11: '#080', 12: '#00f' }; // 9, 12: a yard of asphalt; 10: dusty concrete of works and hospitals; 11: orchards
    g.fillStyle = '#000'; g.fillRect(0, 0, size, size); g.setTransform(k, 0, 0, k, -ox * k, -oz * k); g.lineJoin = g.lineCap = 'round'; this.yards(g, id, ox, oz, k);
    for (const p of W.tileGround[id]) { if (!FC[p.k]) continue; g.fillStyle = FC[p.k]; g.beginPath(); for (const r of p.r) { g.moveTo(r[0], r[1]); for (let j = 2; j < r.length; j += 2) g.lineTo(r[j], r[j + 1]); g.closePath(); } g.fill('evenodd'); }
    g.fillStyle = '#00f'; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const b of W.bays?.get(id + j * W.TX + i) || []) { g.beginPath(); for (const [u, v] of [[-.8, -3.2], [b.n * 2.5 + .8, -3.2], [b.n * 2.5 + .8, 8.2], [-.8, 8.2]]) g.lineTo(b.x + b.dx * u - b.dz * v, b.z + b.dz * u + b.dx * v); g.fill(); } // bays and the lane before them
    g.strokeStyle = '#000'; for (const e of W.tileEdges[id]) if (!e.tu && !e.br && (e.c === 12 || e.c === 13 || e.c === 15)) { g.lineWidth = e.w; g.beginPath(); g.moveTo(e.P[0], e.P[1]); for (let j = 1; j < e.k; j++) g.lineTo(e.P[2 * j], e.P[2 * j + 1]); g.stroke(); }
    g.strokeStyle = '#0ff'; g.lineCap = 'butt'; for (const [x, z, h, dx, dz, s] of medians(id)) if (s >= 7) { g.lineWidth = Math.max(h, 1.05) * 2 + .5; g.beginPath(); g.moveTo(x - dx * 2.3, z - dz * 2.3); g.lineTo(x + dx * 2.3, z + dz * 2.3); g.stroke(); } // green and blue together: lawn up to the kerb, no paving
    return cv;
  }
  // Made in slices: main.js steps it inside its frame budget
  *tile(ti, tj, size) {
    let t0 = performance.now(); const due = () => { const n = performance.now(); if (n - t0 < 2.5) return false; t0 = n; return true; };
    const id = tj * W.TX + ti, x0 = W.X0 + ti * TS, z0 = W.Z0 + tj * TS, near = size >= 1024, S = near ? 400 : 200, zeb = near ? crossings(id) : [], F = yield* distances(id, S, zeb, due), { R, P, K, t, c } = F, m = S + 1;
    const tx = new Uint16Array(m * m * 4), enc = v => v <= -8 ? 0 : v >= 7.99 ? 2047 : (v + 8) * 128 | 0; for (let i = 0, o = 0; i < m * m; i++, o += 4) { tx[o] = HF[enc(R[i])]; tx[o + 1] = HF[enc(P[i])]; tx[o + 2] = HI[t[i]]; tx[o + 3] = HI[c[i]]; if ((i & 32767) === 0 && due()) yield; }
    yield;
    const f = new T.DataTexture(tx, m, m, T.RGBAFormat, T.HalfFloatType); f.minFilter = f.magFilter = T.LinearFilter; f.generateMipmaps = false; f.needsUpdate = true;
    if (near) { const s = new Uint8Array(m * m); for (let i = 0; i < s.length; i++) s[i] = R[i] < 0 ? K[i] * 1000 + .5 : 0; W.sunk[id] = s; } else if (W.sunk) W.sunk[id] = null;
    yield; const g = yield* this.surface(x0, z0, F, near, due), cv = this.paint(ti, tj, (near ? 512 : 256) >> (SMALL ? 1 : 0)), mt = new T.CanvasTexture(cv); mt.flipY = false; mt.colorSpace = T.NoColorSpace; mt.addEventListener('dispose', () => f.dispose());
    const mask = { t: mt, f, S, o: new T.Vector2(x0, z0) }, me = new T.Mesh(g, this.material(mask)); me.receiveShadow = true; me.matrixAutoUpdate = false; me.userData = { mask, size, ti, tj, zeb, id };
    if (near) { yield; if (this.cells) yield* this.addDecals(me, due); else (this.waiting ||= []).push(me); } return me;
  }
  // The land of one tile; near by the carriageways are cut out along their edge and set down, with the kerb's face between
  *surface(x0, z0, { R, K }, near, due) {
    const C = W.C, D = W.bed?.(Math.floor((z0 + 1 - W.Z0) / TS) * W.TX + Math.floor((x0 + 1 - W.X0) / TS)), up = D?.D ? (a, b) => W.bedAt(D.D, a / BS, b / BS) : null, n = TS / C, i0 = Math.round((x0 - W.X0) / C), j0 = Math.round((z0 - W.Z0) / C), NG = new Float32Array((n + 1) * (n + 1) * 3), o = [0, 0, 0]; let cap = 1 << 14, V = new Float32Array(cap * 3), Q = new Float32Array(cap * 3), A = new Float32Array(cap), nv = 0; const I = [];
    for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k += 3) { N(x0 + i * C, z0 + j * C, o); /* the bed of a street is level, whatever the slope beside it does */ NG[k] = o[0]; NG[k + 1] = o[1]; NG[k + 2] = o[2]; }
    const vert = (x, y, z, a, b, c, s) => { if (nv === cap) { cap *= 2; const g = (q, l) => { const r = new Float32Array(l); r.set(q); return r; }; V = g(V, cap * 3); Q = g(Q, cap * 3); A = g(A, cap); } const k = nv * 3; V[k] = x; V[k + 1] = y; V[k + 2] = z; Q[k] = a; Q[k + 1] = b; Q[k + 2] = c; A[nv] = s; return nv++; };
    const BW = BN + 1, LN = near && up ? new Float32Array(BW * BW * 3) : null, m3 = [0, 1, 0]; if (LN) { const p = [0, 0, 0]; for (let j = 0, k = 0; j < BW; j++) { if (due()) yield; for (let i = 0; i < BW; i++, k++) { const w = D.A[k] / 255; if (!w) { LN[3 * k + 1] = -1; continue; } const x = x0 + i * BS, z = z0 + j * BS; N(x, z, o, BS); N(x, z, p); for (let c = 0; c < 3; c++) LN[3 * k + c] = o[c] * w + p[c] * (1 - w); } } }
    const nrm = (a, b) => { const u = Math.min(BN - .001, Math.max(0, a / BS)), v = Math.min(BN - .001, Math.max(0, b / BS)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = (j * BW + i) * 3, l = k + BW * 3; if (LN[k + 1] < 0 || LN[k + 4] < 0 || LN[l + 1] < 0 || LN[l + 4] < 0) return null; for (let c = 0; c < 3; c++) m3[c] = (LN[k + c] * (1 - f) + LN[k + 3 + c] * f) * (1 - g) + (LN[l + c] * (1 - f) + LN[l + 3 + c] * f) * g; const L = Math.hypot(m3[0], m3[1], m3[2]) || 1; m3[0] /= L; m3[1] /= L; m3[2] /= L; return m3; };
    const lift = new Float32Array(121), sag = (b, a, e) => { const A = lift[b * 11 + a], d = (lift[b * 11 + e] - A) / (e - a); for (let x = a + 1; x < e; x++) if (Math.abs(lift[b * 11 + x] - A - d * (x - a)) > .012) return true; return false; };
    const ST = 2, q = C, W1 = 401, G = .03; /* pieces overlap by three centimetres: edges of unequal length let the sky through as white dots */ // cells of one metre, on every second distance
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (!i && due()) yield; const h = (j0 + j) * W.NX + i0 + i, h00 = W.H[h], h10 = W.H[h + 1], h01 = W.H[h + W.NX], h11 = W.H[h + W.NX + 1], g0 = (j * (n + 1) + i) * 3, g1 = g0 + 3, g2 = g0 + (n + 1) * 3, g3 = g2 + 3, X = x0 + i * C, Z = z0 + j * C, base = near ? (j * q * W1 + i * q) * ST : 0;
      const at = (a, b, down, s) => { const u = a / q, v = b / q, y = u + v < 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v), p = (1 - u) * (1 - v), r = u * (1 - v), w = (1 - u) * v, e = u * v; const f = up ? up(Math.min(TS, Math.max(0, i * C + a)), Math.min(TS, Math.max(0, j * C + b))) : 0; if (near && up) { const m = nrm(i * C + a, j * C + b); if (m) return vert(X + a * C / q, y + f - down, Z + b * C / q, m[0], m[1], m[2], s); } return vert(X + a * C / q, y + f - down, Z + b * C / q, NG[g0] * p + NG[g1] * r + NG[g2] * w + NG[g3] * e, NG[g0 + 1] * p + NG[g1 + 1] * r + NG[g2 + 1] * w + NG[g3 + 1] * e, NG[g0 + 2] * p + NG[g1 + 2] * r + NG[g2 + 2] * w + NG[g3 + 2] * e, s); };
      let cut = false; if (near) for (let b = 0; b <= q && !cut; b++) for (let a = 0, k = base + b * ST * W1; a <= q; a++, k += ST) if (R[k] < 0 && K[k] > .005) { cut = true; break; }
      let bent = false; if (near && up) { for (let b = 0, k = (j * 4 * BW + i * 4); b < 5 && !bent; b++, k += BW) for (let a = 0; a < 5; a++) if (D.D[k + a]) { bent = true; break; } if (cut && bent) for (let b = 0; b < 11; b++) for (let a = 0; a < 11; a++) { const u = a / 10, v = b / 10; lift[b * 11 + a] = up(i * C + a, j * C + b) + (u + v < 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v)); } }
      if (!cut && bent) { for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const A = a * 2.5 - G, B = b * 2.5 - G, A1 = a * 2.5 + 2.5 + G, B1 = b * 2.5 + 2.5 + G, p = at(A, B, 0, 0), r = at(A1, B, 0, 0), u = at(A, B1, 0, 0), v = at(A1, B1, 0, 0); I.push(p, u, r, r, u, v); } continue; }
      if (!cut) { const a = at(-G, -G, 0, 0), b = at(q + G, -G, 0, 0), c = at(-G, q + G, 0, 0), d = at(q + G, q + G, 0, 0); I.push(a, c, b, b, c, d); continue; }
      for (let b = 0; b < q; b++) for (let a = 0; a < q;) {
        const k = base + (b * W1 + a) * ST, k1 = k + ST, k2 = k + ST * W1, k3 = k2 + ST, a0 = R[k] < 0, a1 = R[k1] < 0, a2 = R[k2] < 0, a3 = R[k3] < 0;
        if (a0 === a1 && a1 === a2 && a2 === a3) {
          const d = K[k], fl = v => !a0 || Math.abs(K[v] - d) < .003, flat = fl(k1) && fl(k2) && fl(k3); let e = a + 1;
          if (flat && a + b !== q - 1) while (e < q && e + b !== q - 1) { if (bent && (sag(b, a, e + 1) || sag(b + 1, a, e + 1))) break; const p = base + (b * W1 + e + 1) * ST, r = p + ST * W1; if (R[p] < 0 !== a0 || R[r] < 0 !== a0 || !fl(p) || !fl(r)) break; e++; }
          const s = a0 ? 1 : -1, y = v => a0 ? K[v] : 0, p = at(a - G, b - G, y(k), s), r = at(e + G, b - G, y(base + (b * W1 + e) * ST), s), u = at(a - G, b + 1 + G, y(k2), s), v = at(e + G, b + 1 + G, y(base + ((b + 1) * W1 + e) * ST), s); I.push(p, u, r, r, u, v); a = e; continue;
        }
        // the edge passes through: walk round the four corners, collecting road and land
        const cx = [a, a, a + 1, a + 1], cz = [b, b + 1, b + 1, b], kk = [k, k2, k3, k1], IN = [], OUT = []; let cur = null, firstOut = null;
        for (let w = 0; w < 4; w++) { const w2 = (w + 1) & 3, r0 = R[kk[w]], r1 = R[kk[w2]], i0 = r0 < 0, i1 = r1 < 0; if (i0) IN.push([cx[w], cz[w], K[kk[w]]]); else { if (!cur) { cur = { p: [], e: null, x: null }; firstOut ||= cur; OUT.push(cur); } cur.p.push([cx[w], cz[w]]); }
          if (i0 !== i1) { const f = r0 / (r0 - r1), p = [cx[w] + (cx[w2] - cx[w]) * f, cz[w] + (cz[w2] - cz[w]) * f, K[kk[w]] + (K[kk[w2]] - K[kk[w]]) * f]; IN.push(p); if (i0) { cur = { p: [p], e: p, x: null }; OUT.push(cur); } else { cur.p.push(p); cur.x = p; cur = null; } } }
        if (cur && firstOut && cur !== firstOut && !firstOut.e) { firstOut.p = cur.p.concat(firstOut.p); firstOut.e = cur.e; OUT.splice(OUT.indexOf(cur), 1); }
        const fan = (L, s) => { const v = L.map(p => at(p[0], p[1], s > 0 ? p[2] : 0, s)); for (let w = 2; w < v.length; w++) I.push(v[0], v[w - 1], v[w]); }; fan(IN, 1);
        for (const O of OUT) { fan(O.p, -1); const p = O.x, r = O.e; if (!p || !r || p[2] + r[2] < .008) continue; let tx = r[0] - p[0], tz = r[1] - p[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const pt = at(p[0], p[1], 0, 2), pb = at(p[0], p[1], p[2], 3), rb = at(r[0], r[1], r[2], 3), rt = at(r[0], r[1], 0, 2); for (const v of [pt, pb, rb, rt]) { Q[v * 3] = -tz; Q[v * 3 + 1] = .12; Q[v * 3 + 2] = tx; } I.push(pt, pb, rb, pt, rb, rt); }
        a++;
      }
    }
    // Aprons hide the gap to coarser neighbours
    const top = near ? KERB + .02 : .03, skirt = (f, flip) => { let l = -1; for (let i = 0; i <= n; i++) { const [x, z] = f(i), y = W.h0(x, z); N(x, z, o); const a = vert(x, y - top, z, o[0], o[1], o[2], 0); vert(x, y - 6, z, o[0], o[1], o[2], 0); if (l >= 0) flip ? I.push(l, a, l + 1, l + 1, a, a + 1) : I.push(l, l + 1, a, a, l + 1, a + 1); l = a; } };
    skirt(i => [x0 + i * C, z0], 0); skirt(i => [x0 + i * C, z0 + TS], 1); skirt(i => [x0, z0 + i * C], 1); skirt(i => [x0 + TS, z0 + i * C], 0);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(V.slice(0, nv * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(Q.slice(0, nv * 3), 3)); g.setAttribute('aS', new T.BufferAttribute(A.slice(0, nv), 1)); g.setIndex(new T.BufferAttribute(new Uint32Array(I), 1)); return g;
  }
  // ---- Paint, covers, grates, stains and leaves: one mesh a tile, one picture for all
  decals() {
    const m = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, vertexColors: true, roughness: .8, envMapIntensity: .7 }), u = this.uni; this.decalN = { value: null };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { uNoise: u.uNoise, uD: u.uD, uC: u.uC, uX: u.uX, uAN: this.decalN });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float vK; varying vec3 vP; varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vK=aK; vU=uv;')
        // drawn a little nearer to the eye, so that folds of the land never swallow it
        .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q=mvPosition; q.xyz*=1.-min(.03/length(q.xyz),.2)-.0025; vec4 p=projectionMatrix*q; gl_Position.z=p.z/p.w*gl_Position.w; }');
      s.fragmentShader = chunk(chunk(chunk(chunk(s.fragmentShader, '#include <common>', `#include <common>\nvarying float vK; varying vec3 vP; varying vec2 vU; uniform sampler2D uAN; ${SURF}`),
        '#include <color_fragment>', `#include <color_fragment>
          float Ro=.85; if(vK>.5){ // thermoplastic: worn off the high stones, flaking in patches, more under wheels
            vec2 w=vP.xz; vec3 c; vec2 n; float l; lay(0,w/1.9,dFdx(w)/1.9,dFdy(w)/1.9,c,n,l); float wear=vK-1., px=length(fwidth(w)), a=vn(w*2.7)*.42+vn(w*9.3)*.30+vn(w*31.)*.28, g=mix(a+.10*(l-1.),.5,smoothstep(.02,.25,px)*.6), th=.16+.34*wear+.20*(vn(w*.33)-.5); float k=smoothstep(th-.02-px*.3,th+.03+px*.3,g);
            diffuseColor.a*=mix(k,1.-.8*wear*.5,smoothstep(.05,.4,px)*.7)*.94; diffuseColor.rgb*=(.80+.16*l)*(.82+.28*vn(w*.9)); Ro=.62; }`),
        '#include <roughnessmap_fragment>', 'float roughnessFactor=vK<-.5?.82:Ro;'),
        '#include <normal_fragment_maps>', `if(vK<.5){ vec2 t=texture2D(uAN,vU).rg*2.-1.; vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition); vec2 u1=dFdx(vU),u2=dFdy(vU); vec3 a=cross(p2,normal),b=cross(normal,p1),A=a*u1.x+b*u2.x,B=a*u1.y+b*u2.y; float q=inversesqrt(max(max(dot(A,A),dot(B,B)),1e-20)); normal=normalize(normal+(A*t.x-B*t.y)*q*1.1); }`); };
    return m;
  }
  *addDecals(me, due) {
    const { id, zeb } = me.userData, x0 = W.X0 + id % W.TX * TS, z0 = W.Z0 + Math.floor(id / W.TX) * TS, B = [[], [], []], o = [0, 0, 0, 0], CE = this.cells;
    const inside = (x, z) => x >= x0 && x < x0 + TS && z >= z0 && z < z0 + TS;
    // One rectangle on the ground: centre, direction, length along it, width across; the picture's top points along
    const rect = (b, y, x, z, dx, dz, l, w, cell, col, a, k, turn) => { if (!inside(x, z)) return; const n = Math.max(1, Math.ceil(l / 2.2)), m = w > 2.4 ? Math.ceil(w / 2.2) : 1, [cx, cy, cw, ch] = CE[cell], p = cell === 'solid' ? 20 : 1; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = []; for (const [f, g] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const s = ((i + f) / n - .5) * l, t = ((j + g) / m - .5) * w, X = x + dx * s - dz * t, Z = z + dz * s + dx * t; let U = (j + g) / m, V = 1 - (i + f) / n; if (turn) [U, V] = turn > 0 ? [(i + f) / n, (j + g) / m] : [(i + f) / n, 1 - (j + g) / m]; q.push(X, y(X, Z), Z, (cx + p + (cw - 2 * p) * U) / 2048, (cy + p + (ch - 2 * p) * V) / 2048); } B[b].push([q, col, a, k]); } };
    const land = (x, z) => W.h0(x, z) + .004, road = (x, z) => W.h(x, z) + .004, WH = [.78, .78, .76], YE = [.72, .49, .05];
    // car parks: a white line between every two cars; pitches: their colour and their lines
    for (const b of W.bays?.get(id) || []) { if (due()) yield; const y = b.f ? 0 : 1; for (let i = 0; i <= b.n; i++) rect(1, land, b.x + b.dx * i * 2.5 - b.dz * 2.5, b.z + b.dz * i * 2.5 + b.dx * 2.5, -b.dz, b.dx, 4.8, .11, 'solid', WH, 1, 1.35); const u = b.n * 1.25, v = y ? .06 : 4.94; rect(1, land, b.x + b.dx * u - b.dz * v, b.z + b.dz * u + b.dx * v, b.dx, b.dz, b.n * 2.5, .11, 'solid', WH, 1, 1.35); }
    for (const p of W.pitches?.get(id) || []) { if (due()) yield; const C = Math.cos(p.a), S = Math.sin(p.a), box = (b, u, v, l, w, c, a = 1, k = 1.18) => rect(b, land, p.x + u * C - v * S, p.z + u * S + v * C, C, S, l, w, 'solid', c, a, k), l = p.l - 1.4, w = p.w - 1.4, hl = l / 2, hw = w / 2, f = (u, v, a, b) => { for (const s of [1, -1]) { box(1, u, v + s * b / 2, a, .1, WH); box(1, u + s * a / 2, v, .1, b, WH); } }, big = Math.floor(p.x + p.z & 3), arc = (u, v, r, a0, a1) => { const n = Math.ceil(r * (a1 - a0) / 1.1); for (let i = 0; i < n; i++) { const t = a0 + (a1 - a0) * (i + .5) / n, c = Math.cos(t), s = Math.sin(t); rect(1, land, p.x + (u + c * r) * C - (v + s * r) * S, p.z + (u + c * r) * S + (v + s * r) * C, -s * C - c * S, -s * S + c * C, r * (a1 - a0) / n + .04, .1, 'solid', WH, 1, 1.18); } };
      box(0, 0, 0, p.l, p.w, p.hard ? [[.30, .09, .06], [.05, .20, .13], [.06, .15, .28], [.24, .10, .07]][big] : [.055, .19, .05], .93, 1.05);
      f(0, 0, l, w); if (p.k === 2) { const c = Math.min(hw, 5.5) * .75; for (const s of [1, -1]) { box(1, 0, s * c, l, .06, WH); box(1, s * Math.min(6.4, hl * .54), 0, .06, c * 2, WH); } box(1, 0, 0, Math.min(12.8, l * .54), .06, WH); continue; }
      box(1, 0, 0, .1, w, WH); arc(0, 0, p.k ? 1.8 : Math.min(9.15, w * .13), 0, 6.2832); for (const s of [1, -1]) if (p.k) { f(s * (hl - 2.9), 0, 5.8, Math.min(4.9, w * .4)); arc(s * (hl - 1.5), 0, Math.min(6.5, hw - .4), s > 0 ? 1.571 : -1.571, s > 0 ? 4.712 : 1.571); } else { const d = Math.min(16.5, l * .16), b = Math.min(40, w * .6); f(s * (hl - d / 2), 0, d, b); f(s * (hl - d / 6), 0, d / 3, b * .46); } }
    for (const e of W.tileEdges[id]) {
      if (e.tu || e.c > 11 || e.L < 1) continue; if (due()) yield; const L = look(e), r = rand(e.i * 7 + 5), hw = e.w / 2, taper = e.la || e.lb, y = e.br ? null : road;
      const put = (b, s, u, l, w, cell, col, a, k, turn, back) => { along(e, s, o); if (b && W.unpainted?.(o[0] - o[3] * u, o[1] + o[2] * u)) return; /* no lanes, drains or leaves on an open sheet */ if (taper) u *= halfAt(e, s) / hw; const Y = e.br ? (X, Z) => deckY(e, Math.min(e.L, Math.max(0, s + (X - o[0]) * o[2] + (Z - o[1]) * o[3]))) + .026 : Math.abs(u) > hw ? land : y; const f = back ? -1 : 1; rect(b, Y, o[0] - o[3] * u, o[1] + o[2] * u, o[2] * f, o[3] * f, l, w, cell, col, a, k, turn); };
      const line = (s0, s1, u, w, col, wear) => { const n = Math.ceil((s1 - s0) / 4.4), d = (s1 - s0) / n; for (let i = 0; i < n; i++) put(1, s0 + (i + .5) * d, u, d + .02, w, 'solid', col, 1, 1 + wear); }, dash = (s0, s1, u, on, off, w, wear) => { for (let s = s0; s + on <= s1; s += on + off) put(1, s + on / 2, u, on, w, 'solid', WH, 1, 1 + wear); };
      if (e.c === 10) { for (let s = 0; s < e.L; s += 4) { const l = Math.min(4, e.L - s); put(0, s + l / 2, 0, l, e.w - .24, 'solid', [.06, .24, .12], .9, 1.12); } for (const u of [-1, 1]) line(0, e.L, u * (hw - .06), .1, WH, .3); for (let s = 6; s < e.L - 3; s += 32) put(1, s, 0, 1.5, 1.2, 'bike', WH, 1, 1.25); continue; }
      if (e.c > 9) continue;
      const sa = setback(e, e.a), sb = setback(e, e.b), z = zeb.filter(q => q.e === e), wear = .25 + .6 * L.h / 100, main = e.c < 5; let a = sa, b = e.L - sb; for (const q of z) { if (q.s < e.L / 2 && q.s - 0 < sa + 6) a = Math.max(a, q.s + 3.4); if (q.s > e.L / 2 && q.s > e.L - sb - 6) b = Math.min(b, q.s - 3.4); }
      const marked = !L.cob && e.c > -1 && e.c < 8 && (main || e.w >= 6.4 && L.h < 45), nl = Math.max(1, Math.round(hw / 3.1)), lw = hw / nl;
      if (marked && b - a > 4) {
        const stop = e.c < 6 || L.h < 30, gaps = (s, l) => z.some(q => Math.abs(q.s - s) < 2.4 + l / 2);
        const seg = (u, on, off, w) => { for (let s = a + .6; s + on <= b; s += on + off) if (!gaps(s + on / 2, on)) put(1, s + on / 2, u, on, w, 'solid', WH, 1, 1 + wear); };
        if (e.mid) { // Chavchavadze: bus lane by the middle, against the cars; cycle lane at the kerb
          const bus = -hw + 3.35, out = e.bk ? hw - 1.75 : hw, m = Math.max(1, Math.round((out - bus) / 3.3)), end = b - .5, full = (u, w, col) => { for (let s = a + .3; s + 4 <= b; s += 4) if (!gaps(s + 2, 4)) put(1, s + 2, u, 4.02, w, 'solid', col, 1, 1 + wear * .7); };
          if (!e.isl) full(-hw + .28, .12, WH); full(bus, .15, YE); for (let s = a + 14; s < b - 6; s += 44) if (!gaps(s, 5)) put(1, s, -hw + 1.75, 4, 1.5, 'bus', YE, 1, 1 + wear * .6, 0, 1);
          if (e.bk) { full(out, .12, WH); for (let s = a + 8; s < b - 3; s += 32) if (!gaps(s, 2)) put(1, s, hw - .95, 1.5, 1.1, 'bike', WH, 1, 1.25); }
          for (let i = 1; i < m; i++) seg(bus + i * (out - bus) / m, 3, 5, .13); if (sb && stop) { put(1, end, (bus + out) / 2, .4, out - bus - .4, 'solid', WH, 1, 1 + wear); if (b - a > 26) for (let i = 0; i < m; i++) put(1, b - 9, bus + (i + .5) * (out - bus) / m, 4.4, 1.2, i === m - 1 ? 'sright' : 'straight', WH, 1, 1 + wear * .8); }
        }
        else if (e.ow) { const n = Math.max(1, Math.round(e.w / 3.2)); for (let i = 1; i < n; i++) seg(-hw + i * e.w / n, main ? 3 : 2, main ? 5 : 4, .13); if (sb && stop && !W.noStop?.(e.P[2 * e.k - 2], e.P[2 * e.k - 1]) && !W.noHalt?.(e, 1)) { /* noStop: where streams only join or part, nobody halts */ put(1, b - .5, 0, .4, e.w - .5, 'solid', WH, 1, 1 + wear); if (e.c < 5 && b - a > 26) for (let i = 0; i < n; i++) put(1, b - 9, -hw + (i + .5) * e.w / n, 4.4, 1.2, i === 0 && n > 1 ? 'left' : i === n - 1 && n > 1 ? 'sright' : 'straight', WH, 1, 1 + wear * .8); } }
        else {
          if (e.c < 4 && e.w >= 9) for (const u of [-.13, .13]) seg(u, 4, 0, .12); else { const s1 = sb ? Math.max(a, b - 12) : b, s0 = sa ? Math.min(b, a + 12) : a; if (main) { if (s0 > a && s0 <= s1) line(a + .6, s0, 0, .12, WH, wear); if (s1 < b && s0 <= s1) line(s1, b - .4, 0, .12, WH, wear); } for (let s = main ? s0 + 2 : a + 1; s + 3 <= (main ? s1 : b); s += main ? 6 : 8) if (!gaps(s + 1.5, 3)) put(1, s + 1.5, 0, main ? 3 : 2, .12, 'solid', WH, 1, 1 + wear); }
          for (let i = 1; i < nl; i++) for (const u of [-1, 1]) seg(u * i * lw, 3, 5, .12);
          // traffic keeps right: on the right of the direction of travel lies +u
          if (sb && stop && !W.noHalt?.(e, 1)) { /* noHalt(edge, which end): the same for one street of a junction */ put(1, b - .5, hw / 2, .4, hw - .35, 'solid', WH, 1, 1 + wear); if (e.c < 5 && b - a > 26) for (let i = 0; i < nl; i++) put(1, b - 9, (i + .5) * lw, 4.4, 1.1, nl > 1 && i === 0 ? 'left' : i === nl - 1 ? nl > 1 ? 'right' : 'sright' : 'straight', WH, 1, 1 + wear * .8); }
          if (sa && stop && !W.noHalt?.(e, 0)) { put(1, a + .5, -hw / 2, .4, hw - .35, 'solid', WH, 1, 1 + wear); if (e.c < 5 && b - a > 26) for (let i = 0; i < nl; i++) put(1, a + 9, -(i + .5) * lw, 4.4, 1.1, nl > 1 && i === 0 ? 'left' : i === nl - 1 ? nl > 1 ? 'right' : 'sright' : 'straight', WH, 1, 1 + wear * .8, 0, 1); }
        }
        if (e.c < 3) for (const u of [-1, 1]) { const bus = nl > 1 && e.w >= 12 && !e.ow; for (let s = a + (sa ? 5 : .5); s < b - (sb ? 9 : 4.5); s += 4.4) if (!gaps(s + 2, 4) && !(e.ow && laps(e, s + 2.2, u * (hw - .32)))) put(1, s + 2.2, u * (hw - .32), 4.42, .11, 'solid', bus ? YE : WH, 1, 1 + wear); if (bus) for (let s = a + 22; s < b - 16; s += 48) put(1, s, u * (hw - lw / 2), 4, 1.5, 'bus', YE, 1, 1 + wear * .7, 0, u < 0); }
      }
      for (const q of z) { const n = Math.max(3, Math.floor((e.w - .3) / .95)); for (let i = 0; i < n; i++) put(1, q.s, -hw + .15 + (i + .5) * (e.w - .3) / n, 3.4, .5, 'solid', WH, 1, 1 + wear * .85); if (e.c < 6) for (const u of e.mid && !e.isl ? [1] : [-1, 1]) for (let i = -2; i <= 2; i++) for (let j = 0; j < 2; j++) put(1, q.s + i * .5, u * (hw + .45 + j * .5), .5, .5, 'tact', [1, 1, 1], 1, 0); }
      if (e.br) continue;
      // iron, stains and leaves
      if (e.c < 9) for (let s = 5 + r() * 22; s < e.L - 3; s += 24 + r() * 30) { const cv = 'cover' + (1 + (r() * 4 | 0)), g = r() < .5 ? 0 : .5, t = .8 + r() * .8; if (hw > 1.6) put(2, s, (r() < .5 ? -1 : 1) * Math.min(hw - .8, (g + .5) * lw * t), .72, .72, cv, [1, 1, 1], 1, 0); if (r() < .3) put(2, s + 6, (r() < .5 ? -1 : 1) * (hw + L.pw * .55 + .2), .62, .62, 'cover' + (1 + (r() * 2 | 0)), [1.1, 1.1, 1.1], L.kerb ? 1 : 0, 0); }
      if (L.kerb) for (let s = 9 + r() * 10; s < e.L - 5; s += 30 + r() * 14) for (const u of e.mid && !e.isl ? [1] : [-1, 1]) if (s > a + 2 && s < b - 2) put(2, s, u * (hw - .24), .56, .36, 'drain', [1, 1, 1], 1, 0, 1);
      if (e.c < 8 && !L.cob) { for (let s = r() * 30; s < e.L - 4; s += 16 + r() * 34) { const q = r(), u = (r() * 2 - 1) * (hw - 1.4); if (q < .3) put(0, s, u, 2.2 + r() * 1.6, 2 + r() * 1.4, 'croc', [1, 1, 1], .9, 0); else if (q < .62) put(0, s, (r() < .5 ? -1 : 1) * lw / 2, 1 + r() * 1.2, .7 + r() * .7, 'oil', [1, 1, 1], .85, -1); else put(0, s, u, 4 + r() * 5, .4, 'tar', [1, 1, 1], 1, -1, 1); if (r() < .35) { along(e, s + 3, o); rect(0, road, o[0], o[1], -o[3], o[2], e.w - .3, .4, 'tar', [1, 1, 1], 1, -1, 1); } } }
      if (L.kerb) for (const u of e.mid && !e.isl ? [1] : [-1, 1]) for (let s = a + 1.2; s < b - 1.2; s += 2.1) { const q = Math.sin(s * .07 + e.i) * .5 + Math.sin(s * .023 + e.i * 2.3) * .5; if (r() > .34 + .38 * q) continue; put(2, s, u * (hw - .32), 2.1, .66, r() < .35 + .4 * q ? 'leaf1' : 'leaf2', [1, 1, 1], 1, 0, u); if (r() < .22) put(2, s, u * (hw + .5 + r() * (L.pw - .7)), 1.3, 1.3, 'leaf3', [1, 1, 1], 1, 0); }
    }
    const L = B.flat(); if (!L.length) return; const n = L.length, P = new Float32Array(n * 12), Q = new Float32Array(n * 12), U = new Float32Array(n * 8), C = new Float32Array(n * 16), A = new Float32Array(n * 4), I = new Uint32Array(n * 6), nn = [0, 0, 0];
    L.forEach(([q, col, a, k], i) => { N(q[0], q[2], nn, 3); for (let j = 0; j < 4; j++) { P.set([q[5 * j], q[5 * j + 1], q[5 * j + 2]], i * 12 + 3 * j); Q.set(nn, i * 12 + 3 * j); U[i * 8 + 2 * j] = q[5 * j + 3]; U[i * 8 + 2 * j + 1] = q[5 * j + 4]; C.set([col[0], col[1], col[2], a], i * 16 + 4 * j); A[i * 4 + j] = k; } const b = i * 4; I.set([b, b + 2, b + 1, b, b + 3, b + 2], i * 6); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('color', new T.BufferAttribute(C, 4)); g.setAttribute('aK', new T.BufferAttribute(A, 1)); g.setIndex(new T.BufferAttribute(I, 1));
    const d = new T.Mesh(g, this.decalMat); d.receiveShadow = true; d.matrixAutoUpdate = false; d.renderOrder = 1; me.add(d);
  }
}

// A made-up crossing on a gentle slope: avenue, side streets, a cobbled lane, a yard drive and a cycle way
export async function lab({ scene, tex, ground, T: _, p }) {
  if (ground) ground.visible = false; const NX = 101, H = new Float32Array(NX * NX); Object.assign(W, { X0: -400, Z0: -400, C: 10, NX, NZ: NX, H, X1: 600, Z1: 600, TX: 5, TZ: 5, names: [['', 'Shota Rustaveli Avenue'], ['', 'Low Street'], ['', 'Side']], water: [], decks: [], b: { n: 0, kind: [], x: [], z: [], w: [], d: [], a: [], h: [], mh: [], y: [], fill: [] }, bFirst: new Uint32Array(26), tFirst: new Uint32Array(26), t: { n: 0, x: [], z: [], k: [] }, city: { points: { traffic_signals: [], bicycle_parking: [], subway_station: [] }, shops: [] } });
  for (let j = 0; j < NX; j++) for (let i = 0; i < NX; i++) { const x = i * 10 - 400, z = j * 10 - 400; H[j * NX + i] = 3 * Math.sin(x / 90) + 2 * Math.cos(z / 70) - 2; }
  W.h = (x, z) => { let u = (x + 400) / 10, v = (z + 400) / 10; const i = u | 0, j = v | 0, k = j * NX + i; u -= i; v -= j; const a = H[k], b = H[k + 1], c = H[k + NX], e = H[k + NX + 1]; return u + v < 1 ? a + (b - a) * u + (c - a) * v : e + (c - e) * (1 - u) + (b - e) * (1 - v); };
  const node = [], E = W.edges = [], at = q => { let i = node.findIndex(n => Math.hypot(n[0] - q[0], n[1] - q[1]) < .1); if (i < 0) { i = node.length; node.push(q); } return i; }; W.nodeEdges = [];
  const way = (c, w, n, ow, ...q) => { const P = new Float32Array(q.flat()), S = new Float32Array(q.length); for (let j = 1; j < q.length; j++) S[j] = S[j - 1] + Math.hypot(P[2 * j] - P[2 * j - 2], P[2 * j + 1] - P[2 * j - 1]); const e = { i: E.length, a: at(q[0]), b: at(q.at(-1)), n, c, w, br: 0, tu: 0, ow, P, S, k: q.length, L: S.at(-1), h0: 0, h1: 0 }; E.push(e); for (const v of [e.a, e.b]) (W.nodeEdges[v] ||= []).push(e); };
  way(2, 13, 1, 0, [-90, 60], [-20, 57], [20, 60]); way(2, 13, 1, 0, [20, 60], [100, 70]); way(2, 13, 1, 0, [100, 70], [190, 90]); way(5, 7, 2, 0, [20, 60], [24, 100], [40, 150], [70, 190]); way(5, 7, 2, 0, [20, 60], [14, 20], [10, -60]); way(6, 6.5, 3, 0, [40, 150], [100, 140], [160, 150]); way(8, 4, 0, 0, [14, 20], [60, 14]); way(9, 6, 0, 0, [100, 70], [110, 110], [100, 140]); way(10, 2.4, 0, 0, [120, 20], [190, 40]); way(11, 2.4, 0, 0, [60, 14], [120, 20]);
  W.ground = [{ k: 1, r: [new Float32Array([60, 22, 150, 30, 150, 60, 62, 52])], box: [60, 22, 150, 60] }, { k: 3, r: [new Float32Array([120, 100, 160, 100, 160, 130, 120, 130])], box: [120, 100, 160, 130] }]; W.city = { points: { crossing: [], traffic_signals: [[20, 60]] }, shops: [], marks: [] }; for (const k of ['bicycle_parking', 'bus_stop', 'bench', 'waste_basket', 'subway_station', 'fountain', 'artwork', 'bollard', 'drinking_water', 'waste_disposal']) W.city.points[k] = [];
  const { index } = await import('./world.js'); index(); initFlags(); const g = new Ground(scene, tex, tex.above); await g.ready; let slow = 0; const all = (i, j, s) => { const q = g.tile(i, j, s); for (;;) { const a = performance.now(), v = q.next(); slow = Math.max(slow, performance.now() - a); if (v.done) return v.value; } }, t0 = performance.now(), L = []; for (let j = 1; j < 4; j++) for (let i = 1; i < 4; i++) L.push(all(i, j, i === 2 && j === 2 ? 1024 : 512)); const t1 = performance.now(); slow = 0; for (let i = 0; i < 5; i++) all(2, 2, 1024); console.warn('nine tiles', (t1 - t0).toFixed(0), 'ms; near tile', ((performance.now() - t1) / 5).toFixed(1), 'ms, longest slice', slow.toFixed(1), 'ms; triangles', L[4].geometry.index.count / 3, 'decals', L[4].children[0]?.geometry.index.count / 6);
  L.forEach(m => scene.add(m)); const K = (await import('./kit.js')).Kit, k = new K(); k.color(0x7f8a90).at(26, W.h(26, 62.5) + .75, 62.5).box(4.2, 1.3, 1.8).color(0x444444).at(10, W.h(10, 49) + 3, 49).cyl(.1, .08, 6); scene.add(k.mesh(new T.MeshStandardMaterial({ vertexColors: true })));
}
