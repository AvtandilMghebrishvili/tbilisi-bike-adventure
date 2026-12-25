// Rustaveli Avenue and Kostava Street, as a place of their own: planes in real rows, their planting pits, paving up to the house walls, cars at the kerb.
// avenue() runs once, after the streets are read and the landmarks have cleared their ground, before the land and the trees are drawn.
import * as T from '../lib/three.module.js';
import { W, TS, tileOf, along, nearest } from './world.js';
import { look } from './ground.js';
import { flock } from './cull.js';

const NAME = /^(Shota Rustaveli Avenue|Merab Kostava Street)$/, PITS = [];
const PLANES = /^(Petre Melikishvili Avenue|Giorgi Leonidze Street|Mikheil Lermontovi Street|Ivane Machabeli Street)$/, SHADY = /^(Giorgi Akhvlediani Street|Vasil Petriashvili Street|Lado Asatiani Street|Pavle Ingorokva Street|Besarion Belinski Street|Amaghleba Street|Daniel Chonkadze Street)$/;
// Places where no tree stands today: the open front of the Parliament, the Opera's portal, the Academy's and theatre's doors are left to the spacing below
const PC = Math.cos(2.04832), PS = Math.sin(2.04832), atParliament = (x, z) => { const a = x + 237.15, b = z + 393.9, u = PC * a - PS * b, v = PS * a + PC * b; return Math.abs(u) < 47 && v > -5 && v < 40; };
// Lawns, and yards of asphalt (kind 9), that the open map does not have: lists of x, z
const LAWNS = [[-283, -504, -275, -496, -285, -488, -297, -472, -302, -477, -307, -491], [-296, -466, -283, -475, -265, -492, -248, -468, -280, -458, -292, -455]];
const YARDS = [[-738, -1161, -656, -1104, -692, -1062, -767, -1122]];

const box = r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]); } return [a, b, c, d]; };
const lay = (k, r, first) => { const g = { k, r: [Float32Array.from(r)], box: box(r) }, [a, b, c, d] = g.box; for (let j = Math.floor((b - W.Z0) / TS); j <= Math.floor((d - W.Z0) / TS); j++) for (let i = Math.floor((a - W.X0) / TS); i <= Math.floor((c - W.X0) / TS); i++) { const L = W.tileGround[j * W.TX + i]; if (L) first ? L.unshift(g) : L.push(g); } };

export async function avenue() {
  if (!W.tileGround || W.ave) return;
  // stairs of the map that lie on level ground (a step or two in truth) would be drawn as a row of planks: walk there on the flat
  for (const e of W.edges) if (e.c === 14 && !e.br && !e.tu && Math.hypot(e.P[0] + 700, e.P[1] + 1000) < 1600 && Math.abs(W.h(e.P[0], e.P[1]) - W.h(e.P[2 * e.k - 2], e.P[2 * e.k - 1])) < e.L * .09) e.c = 11;
  const names = new Set(W.names.flatMap((n, i) => NAME.test(n[1]) ? [i + 1] : []));
  const mine = W.ave = new Set(W.edges.filter(e => e.c === 2 && !e.tu && names.has(e.n) && Math.hypot(e.P[0] + 700, e.P[1] + 1000) < 1500));
  level(mine);
  // Pieces between junctions are joined into long lines, so that the rows keep their step
  const lines = [], used = new Set(), dir = (e, n) => { const f = e.a === n, i = f ? 0 : e.k - 1, j = f ? 1 : e.k - 2, x = e.P[2 * j] - e.P[2 * i], z = e.P[2 * j + 1] - e.P[2 * i + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  for (const e0 of mine) {
    if (used.has(e0)) continue; used.add(e0); const L = [[e0, 1]];
    for (const end of [1, 0]) for (let [e, f] = end ? L.at(-1) : L[0]; ;) { const n = end === f ? e.b : e.a, d = dir(e, n); let best = null, bd = -.75; for (const q of W.nodeEdges[n]) if (mine.has(q) && !used.has(q) && !q.br === !e.br) { const g = dir(q, n), c = g[0] * d[0] + g[1] * d[1]; if (c < bd) { bd = c; best = q; } } if (!best) break; used.add(best); f = best.a === n ? end : 1 - end; e = best; end ? L.push([e, f]) : L.unshift([e, f]); }
    lines.push(L);
  }
  const o = [0, 0, 0, 0], X = [], Z = [], S = [], free = room(), cross = [...W.city.points.crossing, ...W.city.points.bus_stop || [], ...W.city.points.traffic_signals].filter(p => Math.hypot(p[0] + 700, p[1] + 1000) < 2600), near = (L, x, z, r) => { for (const p of L) if (Math.abs(p[0] - x) < r && Math.abs(p[1] - z) < r && Math.hypot(p[0] - x, p[1] - z) < r) return true; return false; };
  const rest = () => new Promise(r => setTimeout(r)); let t0 = performance.now(); // the cover moves meanwhile
  for (const L of lines) for (const row of [0, 1]) for (const sd of [-1, 1]) {
    if (performance.now() - t0 > 60) { await rest(); t0 = performance.now(); }
    let next = 6, s0 = 0; for (const [e, f] of L) {
      for (; next < s0 + e.L; next += 1) {
        const s = next - s0; along(e, f ? s : e.L - s, o); const k = f ? sd : -sd, u = e.w / 2 + (row ? 8.3 : 1.55), x = o[0] - o[3] * u * k, z = o[1] + o[2] * u * k;
        if (atParliament(x, z) || W.treeless?.(x, z) || near(cross, x, z, 4.6)) continue; const r = free(x, z, row); if (!r) continue; let ok = true; for (let i = 0; i < X.length && ok; i++) { const p = X[i] - x, q = Z[i] - z, r = row ? 7.4 : 8.6; ok = p * p + q * q > r * r; } if (!ok) continue;
        const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; X.push(x); Z.push(z); S.push(Math.min(.94 + .24 * h, .62 + r * .085)); PITS.push([x, z, Math.atan2(o[2], o[3])]); next += 7.9;
      }
      s0 += e.L;
    }
  }
  // Other streets of the centre whose photographs show trees at the kerb: a looser row on both sides, planes where they are planes
  const kinds = X.map(() => 3); { const side = new Map(W.names.flatMap((n, i) => PLANES.test(n[1]) ? [[i + 1, 3]] : SHADY.test(n[1]) ? [[i + 1, 0]] : [])); let i0 = 0; for (const e of W.edges) { if (++i0 % 4000 === 0) await rest(); if (!side.has(e.n) || e.tu || e.br || e.c > 7 || e.L < 14 || Math.hypot(e.P[0] + 700, e.P[1] + 800) > 1500) continue; const K = side.get(e.n), gap = K ? 11 : 15;
    for (const sd of [-1, 1]) for (let s = 7; s < e.L - 5; s += 1) { along(e, s, o); const u = e.w / 2 + (K ? 1.3 : .95), x = o[0] - o[3] * u * sd, z = o[1] + o[2] * u * sd; if (W.treeless?.(x, z) || near(cross, x, z, 4.6)) continue; const r = free(x, z, 2); if (!r) continue; let ok = true; for (let i = 0; i < X.length && ok; i++) ok = Math.hypot(X[i] - x, Z[i] - z) > gap * .8; if (!ok) continue; const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; if (h < (K ? .1 : .3)) { s += gap * .6; continue; } X.push(x); Z.push(z); kinds.push(K); S.push(Math.min(.72 + .22 * h, .5 + r * .08)); if (K) PITS.push([x, z, Math.atan2(o[2], o[3])]); s += gap; } } }
  const wood = []; for (const r of LAWNS) { const [a, b, c, d] = box(r); for (let x = a + 3; x < c; x += 8.5) for (let z = b + 3; z < d; z += 8.5) { const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, p = x + h * 4, q = z + h * 17 % 4; let on = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > q !== r[j + 1] > q && p < (r[j] - r[i]) * (q - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) on = !on; const n = nearest(p, q, 6); if (on && !(n && n.d < n.e.w / 2 + 1.5)) wood.push([p, q]); } }
  await rest(); plant(X, Z, S, mine, wood, kinds); await rest();
  // Paved from wall to wall instead of bare earth; lawns, paths and carriageways lie on top of it
  for (const e of mine) for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], bx = e.P[2 * j], bz = e.P[2 * j + 1], l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l, q = 46, a = 8; lay(3, [ax - ux * a - uz * q, az - uz * a + ux * q, bx + ux * a - uz * q, bz + uz * a + ux * q, bx + ux * a + uz * q, bz + uz * a - ux * q, ax - ux * a + uz * q, az - uz * a - ux * q], true); }
  for (const e of mine) for (const j of [0, e.k - 1]) { const t = tileOf(e.P[2 * j], e.P[2 * j + 1]); for (const g of W.tileGround[t]) if (g.k === 6 && nearest((g.box[0] + g.box[2]) / 2, (g.box[1] + g.box[3]) / 2, 70, q => mine.has(q))) g.k = 3; }
  for (const r of LAWNS) lay(1, r); for (const r of YARDS) lay(9, r);
  // the stones far from any kerb lie in line with the avenue too
  W.tileTurn = {}; for (const e of mine) { const j = (e.k >> 1) * 2, t = tileOf(e.P[j], e.P[j + 1]), a = Math.atan2(e.P[j + 1] - e.P[j - 1], e.P[j] - e.P[j - 2]), n = Math.round((a + 6.2832) % Math.PI / Math.PI * 60) % 60; for (const q of [t, t - 1, t + 1, t - W.TX, t + W.TX]) if (q === t || W.tileTurn[q] === undefined) W.tileTurn[q] = n; }
  // one kind of stone from wall to wall: a change of kind shows a ragged seam in the middle of a square
  for (const e of W.edges) { if (e.tu || e.c > 13 || Math.hypot(e.P[0] + 700, e.P[1] + 1000) > 1600) continue; const j = (e.k >> 1) * 2, n = mine.has(e) ? 1 : nearest((e.P[j] + e.P[j - 2]) / 2, (e.P[j + 1] + e.P[j - 1]) / 2, 55, q => mine.has(q)); if (!n) continue; const k = look(e); k.pk = 1; if (e.c > 9 && n.e) k.ti = Math.round((Math.atan2(n.dz, n.dx) + 6.2832) % Math.PI / Math.PI * 60) % 60; }
  // cars stand along the longer pieces, away from stops
  for (const e of mine) if (!e.br && e.L > 55) { along(e, e.L / 2, o); if (!near(W.city.points.bus_stop || [], o[0], o[1], e.L / 2 + 6)) e.park = true; }
}
// Kostava Street runs along a slope; where the measured land has a bank or a dip inside the street itself, the street is laid level again
function level(mine) {
  const { H, NX, C, X0, Z0 } = W, o = [0, 0, 0, 0], old = W.h, at = new Map(), from = e => !e.br && e.P[0] < -1180;
  const mid = (e, s) => { let q = 0, w = 0; for (let d = -10; d <= 10; d += 2.5) { let f = e, t = s + d; if (t < 0 || t > e.L) { const n = t < 0 ? e.a : e.b, g = W.nodeEdges[n].find(k => k !== e && mine.has(k) && !k.br); if (!g) continue; const over = t < 0 ? -t : t - e.L; f = g; t = Math.min(g.L, g.a === n ? over : g.L - over); if (t < 0) continue; } along(f, t, o); const k = 11 - Math.abs(d); q += old(o[0], o[1]) * k; w += k; } return q / w; };
  for (const e of mine) if (from(e)) for (let s = 0; s <= e.L; s += 2) { along(e, s, o); const i0 = Math.round((o[0] - X0) / C), j0 = Math.round((o[1] - Z0) / C), y = [mid(e, s)]; along(e, s, o); for (let j = j0 - 4; j <= j0 + 4; j++) for (let i = i0 - 4; i <= i0 + 4; i++) { const d = Math.hypot(X0 + i * C - o[0], Z0 + j * C - o[1]), k = j * NX + i; if (!(at.get(k)?.[0] <= d)) at.set(k, [d, y[0], e.w / 2]); } }
  const put = []; for (const [k, [d, y, w]] of at) { const lim = Math.min(d, w + 3.4) * .035 + Math.max(0, d - w - 3.4) * .5, q = H[k] - y; if (Math.abs(q) > lim) put.push([k, y + Math.sign(q) * lim]); } for (const [k, y] of put) H[k] = y;
}
// How far the nearest wall is (0: no room for a tree here)
function room() {
  const cells = new Map(), poly = b => W.outline(b);
  const at = t => { if (cells.has(t)) return cells.get(t); const L = []; for (let b = W.bFirst[t]; b < W.bFirst[t + 1]; b++) { const P = poly(b); let r = 0; for (const p of P) r = Math.max(r, Math.hypot(p[0] - W.b.x[b], p[1] - W.b.z[b])); L.push({ P, x: W.b.x[b], z: W.b.z[b], r }); } cells.set(t, L); return L; };
  return (x, z, row) => {
    const n = nearest(x, z, 20, e => !e.tu && e.c < 9); // the closest middle line
    const t = tileOf(x, z); for (const e of W.tileEdges[t]) { if (e.tu || e.c > 8) continue; const r = e.w / 2 + (row === 2 ? .8 : W.ave.has(e) ? 1.3 : 2.6); for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, q = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), u = x - ax - dx * q, v = z - az - dz * q; if (u * u + v * v < r * r) return 0; } }
    if (row === 1 && (!n || !W.ave.has(n.e))) return 0; let m = 12;
    for (const q of [t - W.TX - 1, t - W.TX, t - W.TX + 1, t - 1, t, t + 1, t + W.TX - 1, t + W.TX, t + W.TX + 1]) for (const b of at(q)) { { const p = b.x - x, q = b.z - z, r = b.r + 12; if (p * p + q * q > r * r) continue; } let inside = false; for (let i = 0, j = b.P.length - 1; i < b.P.length; j = i++) { const [ax, az] = b.P[j], [bx, bz] = b.P[i], dx = bx - ax, dz = bz - az, u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); { const p = x - ax - dx * u, q = z - az - dz * u, d = p * p + q * q; if (d < m * m) m = Math.sqrt(d); } if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside; } if (inside) return 0; }
    return m < (row === 2 ? 1 : row ? 4.2 : 2.3) ? 0 : m;
  };
}
// New rows in, the map's scattered street trees beside them out; what stays along the avenue and on its two squares becomes a plane
function plant(X, Z, S, mine, wood, kinds) {
  const t = W.t, nt = W.TX * W.TZ, F = new Uint32Array(nt + 1), add = new Map(), x = [], z = [], k = [], s = []; X.forEach((a, i) => { const q = tileOf(a, Z[i]); (add.get(q) || add.set(q, []).get(q)).push(i); });
  for (let q = 0; q < nt; q++) {
    for (let i = W.tFirst[q]; i < W.tFirst[q + 1]; i++) { const a = t.x[i], b = t.z[i]; let K = t.k[i], sz = 0;
      if (Math.hypot(a + 700, b + 1000) < 1500) { let d = 99; const n = nearest(a, b, 30, e => mine.has(e)); if (n) d = n.d - n.e.w / 2; const own = W.lone && Math.hypot(a - W.lone[0], b - W.lone[1]) < 1.2; if (!own && (d < 5 || d < 26 && atParliament(a, b) || X.some((c, j) => Math.abs(c - a) < 6 && Math.abs(Z[j] - b) < 6 && Math.hypot(c - a, Z[j] - b) < 5.6))) continue; if (K === 0 && (d < 17 || Math.hypot(a, b) < 170 || Math.hypot(a + 750, b + 1080) < 130)) { K = 3; sz = .8 + .25 * Math.abs(Math.sin(a * 7.3 + b)); } }
      x.push(a); z.push(b); k.push(K); s.push(sz); }
    for (const [a, b] of wood) if (tileOf(a, b) === q) { x.push(a); z.push(b); k.push(0); s.push(0); }
    for (const i of add.get(q) || []) { x.push(X[i]); z.push(Z[i]); k.push(kinds[i]); s.push(S[i]); } F[q + 1] = x.length;
  }
  W.tFirst = F; W.t = { n: x.length, x: Float32Array.from(x), z: Float32Array.from(z), k: Uint8Array.from(k), s: Float32Array.from(s) };
}
// Every plane stands in a square of dark earth inside a low granite frame
export function pits(scene) {
  if (!PITS.length) return; const P = [], C = [], I = [], quad = (a, b, c, d, col) => { const o = P.length / 3; for (const p of [a, b, c, d]) { P.push(...p); C.push(...col); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }, r = .92, q = .74, h = .17, G = [.31, .30, .285], D = [.17, .165, .16], E = [.095, .07, .048];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), p = (x, y, z) => [x * c + z * s, y, -x * s + z * c]; quad(p(-r, -.35, r), p(r, -.35, r), p(r, h, r), p(-r, h, r), D); quad(p(-r, h, r), p(r, h, r), p(q, h, q), p(-q, h, q), G); quad(p(-q, h, q), p(q, h, q), p(q, h - .08, q), p(-q, h - .08, q), D); }
  const n = 5; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const e = (a, b) => [(a / n * 2 - 1) * q, h - .07 + (a % n && b % n ? .035 + .03 * Math.sin(a * 5 + b * 3) : 0), (b / n * 2 - 1) * q], v = .8 + .7 * Math.abs(Math.sin(i * 7.3 + j * 13.1) * 9.7 % 1); quad(e(i, j + 1), e(i + 1, j + 1), e(i + 1, j), e(i, j), E.map(c => c * v)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), PITS.length), M = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Quaternion(), up = new T.Vector3(0, 1, 0), N = new T.Vector3(), one = new T.Vector3(1, 1, 1), h0 = W.h0 || W.h;
  PITS.forEach(([x, z, a], i) => { N.set(h0(x - .9, z) - h0(x + .9, z), 1.8, h0(x, z - .9) - h0(x, z + .9)).normalize(); Q.setFromUnitVectors(up, N).multiply(Y.setFromAxisAngle(up, a)); m.setMatrixAt(i, M.compose(new T.Vector3(x, h0(x, z), z), Q, one)); });
  m.receiveShadow = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; m.userData.reach = 260; scene.add(m); return flock(m);
}
