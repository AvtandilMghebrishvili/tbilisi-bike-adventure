// Two pieces of land put right, with what stands on their edge.
// 1. The Wissol island on Tamarashvili Avenue: both carriageways climb side by side, the forecourt between them is nearly level (street photographs 2023-2024).
// 2. The rock bank between Kostava Street and Nikoladze Street, going down to Heroes' Square: concrete wall, then bedded rock under ivy. Line: the retaining wall of OpenStreetMap; look and height: photographs of 2017.
import * as T from '../../lib/three.module.js';
import { W, rand, along, deckY } from '../world.js';
import { wall as stopWall } from '../solids.js';
import { Spot, cleared, level } from './stadium.js';
import { restand } from '../stand.js';
import { rockSkin } from './ztamar.js';
import { fell } from './oldchurches.js';

const { hypot, min, max, floor, sin, cos, atan2, PI } = Math, sat = v => min(1, max(0, v)), soft = v => { v = sat(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
const line = (L, v) => { let i = 1; while (i < L.length - 1 && L[i][0] < v) i++; const a = L[i - 1], b = L[i]; return mix(a[1], b[1], sat((v - a[0]) / (b[0] - a[0]))); };

// ---------- 1. the eastern carriageway as surveyed, [z, height]; the island and the western one follow it
const EAST = [[-2600, 478.5], [-2590, 479.9], [-2580, 481.2], [-2570, 482.3], [-2560, 483], [-2540, 483.3], [-2530, 483], [-2520, 482.3], [-2510, 481.4], [-2500, 480.3], [-2490, 479.2], [-2480, 478], [-2470, 476.9], [-2460, 475.9], [-2450, 475.1], [-2440, 474.6], [-2430, 474.3], [-2420, 474.05], [-2410, 473.9], [-2380, 473.7]];
const lift = (box, f, skip = []) => { for (const e of W.edges) { if (!e.H || skip.includes(e.i)) continue; const P = e.P, m = e.H.length - 1; if (max(P[0], P[2 * e.k - 2]) < box[0] || min(P[0], P[2 * e.k - 2]) > box[2] || max(P[1], P[2 * e.k - 1]) < box[1] || min(P[1], P[2 * e.k - 1]) > box[3]) continue; for (let i = 0; i <= m; i++) { along(e, e.L * i / m, o4); e.H[i] = f(o4[0], o4[1], e.H[i]); } } }, o4 = [0, 0, 0, 0]; // the streets were graded before
const isle = (x, z, h) => {
  if (x < -4715 || x > -4635 || z < -2615 || z > -2385) return h; const t = line(EAST, z) + .5 * sat((-4640 - x) / 35), up = z < -2503;
  const w = soft((z + 2615) / 28) * soft((-2385 - z) / 14) * (x > -4645 ? (z < -2480 ? 0 : 1) : x >= -4691 ? 1 : up ? 0 : line([[-4712, 0], [-4691, .9]], x)); return h + (t - h) * w; };
const island = () => { level(-4670, -2490, 125, isle); lift([-4715, -2615, -4635, -2385], (x, z, h) => x > -4645 ? h : isle(x, z, h)); restand(W, -4715, -2615, -4635, -2385); };

// ---------- 2. the ground above the rock
const KOSTAVA = [31962, 32006, 132681, 32007, 32008, 132682, 32103], EDGE = [[-1450, -1880], [-1462, -1912], [-1475, -1955], [-1486, -1990], [-1508, -2024], [-1540, -2064], [-1570, -2085]], NIK = [[31973, -1455, -1911], [132680, -1460, -1922]];
let K = null, nik = null; const here = (i, x, z) => { const e = W.edges[i]; return e && hypot(e.P[0] - x, e.P[1] - z) < 6 ? e : null; };
const inland = (x, z) => { let d = 1e9, s = 1; for (let i = 1; i < EDGE.length; i++) { const [ax, az] = EDGE[i - 1], [bx, bz] = EDGE[i], dx = bx - ax, dz = bz - az, t = sat(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), q = hypot(x - ax - dx * t, z - az - dz * t); if (q < d) { d = q; s = (x - ax) * dz - (z - az) * dx < 0 ? -1 : 1; } } return d * s; };
function bank() {
  K = null; const [a, b] = NIK.map(q => here(...q)); if (!a || !b || a.b !== b.a && a.b !== b.b || !here(31962, -1439, -1889)) return;
  const up = (x, z, h, r = 0) => { const d = inland(x, z) + r; if (d <= 0 || z > -1885) return h; const t = line([[-2060, 447], [-1960, 446.7], [-1922, 441.8], [-1905, 441.5]], z) , top = d > 22 ? mix(t, 447, soft((d - 22) / 14)) : t, w = soft((d - 3) / (z < -2000 ? 20 : 9)) * (1 - soft((-1545 - x) / 55)) * soft((-1885 - z) / 18) * soft((z + 2085) / 30); return top > h ? h + (top - h) * w : h; };
  level(-1520, -1975, 130, up); lift([-1610, -2090, -1450, -1885], (x, z, h) => up(x, z, h, 9), KOSTAVA);
  // Nikoladze Street climbs away on top of the wall: a narrow shelf that keeps its own height, eleven metres beside the falling Kostava Street
  a.w = 6; b.w = 5.8; b.sd = .9; const m = 10; b.Y = Float32Array.from({ length: m + 1 }, (_, j) => mix(441.7, 446.6, j / m)); b.h0 = b.Y[0]; b.h1 = b.Y[m]; if (!b.br) { b.br = 1; b.un = 0; b.ramp = 16; W.decks.push(b); } b.H = undefined; nik = b; a.H = a.H.map((y, i) => mix(a.H[0], 441.7, i / (a.H.length - 1)));
  for (const [i, x, z] of [[31977, -1494, -1949], [31976, -1498, -1951], [31972, -1476, -1963], [31966, -1478, -1954]]) { const e = here(i, x, z); if (e) e.tu = 2; }   // paths the map draws across the wall and the slope
  { const c = W.edges[31974]; if (c?.H) for (let i = 0; i < c.H.length; i++) c.H[i] = mix(446.6, c.H[i], soft(i / (c.H.length - 1) * 1.4)); }
  for (const i of [31973, 31974, 31975]) W.edges[i].only = (x, z) => z > -1916 || inland(x, z) > -4.5;
  K = KOSTAVA.map(i => W.edges[i]); restand(W, -1610, -2090, -1450, -1885);
}
export const ids = ['yland'];
export const clear = cleared([], () => { island(); bank(); if (K) fell((x, z) => { const d = inland(x, z); return d > -2 && d < 14 && z < -1918 && z > -2004; }, [[-1475, -1960, 50]]); });

// one row every two metres along Kostava Street: foot of the wall, height of the street, height of the land above
function rows() {
  const R = []; let all = 0; for (const e of K) { for (let s = 0; s < e.L; s += 2) { along(e, s, o4); const nx = o4[3], nz = -o4[2], sg = nx * -1 + nz * .35 > 0 ? 1 : -1, f = e.w / 2 + 1.9; if (o4[1] > -1921 || o4[1] < -2062) continue; const X = nx * sg, Z = nz * sg; R.push({ x: o4[0] + X * f, z: o4[1] + Z * f, X, Z, y: W.h(o4[0] + X * (f - 1.2), o4[1] + Z * (f - 1.2)), s: all + s }); } all += e.L; }
  for (const r of R) { let u = null; if (nik && r.z > -1961) { let bd = 9; for (let s = 0; s <= nik.L; s += 1) { along(nik, s, o4); const d = hypot(o4[0] - r.x, o4[1] - r.z); if (d < bd) { bd = d; u = deckY(nik, s) - .1; r.lap = max(.2, d - nik.w / 2 - (nik.sd || 0) + .15); } } }
    r.h = u ?? mix(r.y + 1, max(r.y + 1, W.h(r.x + r.X * 16, r.z + r.Z * 16) + .3), soft((r.z + 2003) / 14)); r.H = max(.5, r.h - r.y); }
  return R;
}
const ih = (a, b) => { let n = Math.imul(a, 374761393) ^ Math.imul(b, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }, vn = (x, y) => { const i = floor(x), j = floor(y), a = soft(x - i), b = soft(y - j); return mix(mix(ih(i, j), ih(i + 1, j), a), mix(ih(i, j + 1), ih(i + 1, j + 1), a), b); };
const SOLID = -1943;   // before this the wall is concrete, after it rock
function rock(R) {
  const L = R.filter(r => r.z < SOLID + 2 && r.z > -2006), M = 9, P = [], C = [], G = [], I = [], c = new T.Color(), A = new T.Color('#b9ab92'), B = new T.Color('#857a69'), D = new T.Color('#6f7540'); let n = 0;
  L.forEach((r, i) => { const back = (() => { for (let d = 3; d < 26; d += 1) if (W.h(r.x + r.X * d, r.z + r.Z * d) > r.h - .25) return d + 1; return 26; })();
    for (let j = 0; j <= M + 3; j++) { const t = min(1, j / M), y0 = r.y - .5 + (r.H + .5) * t, bed = y0 + r.s * .22, led = (bed / 1.5) % 1, q = r.lap !== undefined ? min(r.lap, .4 + 1.3 * t) : .2 + r.H * .28 * t; let d = q - (j ? .55 * vn(r.s / 3.1, y0 / 2) + .35 * led + .3 * vn(r.s / 1.3, y0) : 0) * (j > M - 1 ? .3 : 1) * min(1, r.H / 4), y = y0; if (j > M) { const k = (j - M) / 3; d = mix(q, r.lap !== undefined ? r.lap + .4 : back, k); y = r.h + (r.lap !== undefined ? 0 : .35 * sin(k * PI)); }
      P.push(r.x + r.X * d, y, r.z + r.Z * d); const g = j > M ? .9 : .75 * soft(t * 1.6 - .7 + vn(r.s / 4, y0 / 3) * .8 - .3), sh = .8 + .35 * vn(r.s / 2, y0 / 1.4); c.copy(A).lerp(B, vn(bed * .8, r.s / 25)).lerp(D, g); C.push(c.r * sh, c.g * sh, c.b * sh); G.push(g); if (i && j) { const a = n - 1, b = n, e = n - M - 5, f = n - M - 4; I.push(e, b, a, e, f, b); } n++; } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aG', new T.Float32BufferAttribute(G, 1)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal, k = 4 * (M + 4) + 4; if (N.getX(k) * L[4].X + N.getZ(k) * L[4].Z > 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); }
  const m = new T.Mesh(g, rockSkin()); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'rock'; return m;
}
let row = null, body = null;
export function build(ctx) {
  if (!K) return; const { group, tex, solids } = ctx; row = rows(); if (row.length < 20) return; const at = { x: -1472, z: -1972, y: 436 };
  group.add(body = rock(row)); const wall = row.filter(r => r.z >= SOLID - 1), low = row.filter(r => r.z < -2004);
  const make = function* (k, near) {
    const p = (r, d, y) => [r.x + r.X * d - at.x, y - at.y, r.z + r.Z * d - at.z], out = r => [-r.X, 0, -r.Z];
    for (let i = 1; i < wall.length; i++) { const a = wall[i - 1], b = wall[i]; k.s('concrete', i % 2 ? 0x8f8b83 : 0x969289); k.q(p(a, 0, a.y - .5), p(b, 0, b.y - .5), p(b, .25, b.h), p(a, .25, a.h), out(a)); k.q(p(a, .25, a.h), p(b, .25, b.h), p(b, b.lap ?? .6, b.h), p(a, a.lap ?? .6, a.h), [0, 1, 0]); if (near) { k.s('concrete', 0x6f6c65); k.q(p(a, -.02, a.y), p(a, .22, a.h), [...p(a, .22, a.h)].map((v, n) => v + (n === 0 ? a.Z * .05 : n === 2 ? -a.X * .05 : 0)), [...p(a, -.02, a.y)].map((v, n) => v + (n === 0 ? a.Z * .05 : n === 2 ? -a.X * .05 : 0)), out(a)); } }
    { const e = wall.at(-1); k.s('concrete', 0x8a867e).q(p(e, 0, e.y - .5), p(e, 2.6, e.y - .5), p(e, 2.6, e.h), p(e, .25, e.h), [e.Z, 0, -e.X]).q(p(e, 0, e.y - .5), p(e, 2.6, e.y - .5), p(e, 2.6, e.h), p(e, .25, e.h), [-e.Z, 0, e.X]); }
    for (let i = 1; i < low.length; i++) { const a = low[i - 1], b = low[i]; k.s('concrete', 0x9b968c); k.q(p(a, 0, a.y - .5), p(b, 0, b.y - .5), p(b, 0, b.y + 1), p(a, 0, a.y + 1), out(a)).q(p(a, 0, a.y + 1), p(b, 0, b.y + 1), p(b, .4, b.y + 1), p(a, .4, a.y + 1), [0, 1, 0]).q(p(a, .4, a.y - .5), p(b, .4, b.y - .5), p(b, .4, b.y + 1), p(a, .4, a.y + 1), [a.X, 0, a.Z]); } yield;
  };
  const plants = () => { const R = rand(77), ivy = [], bush = []; for (const r of row) { if (r.H < 1.6) continue; const a = atan2(-r.X, -r.Z), conc = r.z >= SOLID - 1, S = conc ? 0 : r.lap !== undefined ? .75 : r.H * .28;
      for (let y = conc ? r.H * .55 : 0; y < r.H - .4; y += 1.1) { const t = y / r.H, th = conc ? .45 : vn(r.s / 7, y / 5) * .9 + .55 * t - .28; if (R() > th) continue; ivy.push([r.x + r.X * (S * t - .3) + (R() - .5), r.y + y, r.z + r.Z * (S * t - .3) + (R() - .5), a + (R() - .5) * .4, 1.5 + R() * .9]); }
      if (!conc && r.lap === undefined && R() < .8) { const d = r.H * .28 + .6 + R() * 5; bush.push([r.x + r.X * d, r.h - .1, r.z + r.Z * d, R() * 6, .8 + R() * .7, 0, 0, 1]); } } return { ivy, bush }; };
  group.add(new Spot({ ...at, r: 60, show: 170, make, plants }, tex));
  for (let i = 0; i + 2 < row.length; i += 2) { const a = row[i], b = row[i + 2]; stopWall(solids, [a.x + a.X * .3, a.z + a.Z * .3], [b.x + b.X * .3, b.z + b.Z * .3], .35, min(a.y, b.y) - 2, max(a.h, b.h) - .8); }
}
export function update(t, eye) { if (body && eye) body.visible = hypot(eye.x + 1475, eye.z + 1975) < 2200; }
