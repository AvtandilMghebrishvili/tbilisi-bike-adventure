// Fences, garden walls and gates of the whole city, goals and hoops on the pitches, cars on the car parks.
// The map's own fences and those of schools, works, pitches come from data/fences.bin; round private houses, where the map has nothing, they are made here,
// tile by tile, from streets and houses: along the street a fence with a gate, between neighbours a plainer one, vines and beds behind. Same place, same fence, always.
import * as T from '../lib/three.module.js';
import { W, TS, along, taken } from './world.js';
import { look } from './ground.js';
import { Solids } from './solids.js';
import { Mk, L, skin } from './landmarks/chronicle.js';
import { fences, tidy } from './plotdata.js';
const { min, max, abs, hypot, floor, ceil, sin, cos, atan2 } = Math, H1 = i => { const s = sin(i * 12.9898 + 4.1) * 43758.5453; return s - floor(s); };
const STILL = new URLSearchParams(location.search).has('still');
const K = { bars: 0, mesh: 1, tin: 2, plaster: 3, brick: 4, retain: 5, block: 6, hedge: 7, stone: 8, wood: 9, gate: 10, wicket: 11, plinth: 12, panel: 13, vine: 14, rail: 15 };
const PAINT = [0x5d6b62, 0x6a4f42, 0x4f6470, 0x7d8280, 0x4c5a4a, 0x80644c, 0x39474f, 0x8a8f8c], WALL = [0xc9bda6, 0xb9b0a0, 0xd3c6a8, 0xaaa59b, 0xc4ad92, 0xbdb7ac, 0xcfc9bb, 0xb39f88], IRON = [0x23272a, 0x2c3a33, 0x33404a, 0x4a4d4e, 0x23272a, 0x4b3328, 0x2b4a3a, 0x1f2224], LEAF = [0x4a5f2c, 0x54682f, 0x3f5528, 0x5d6b35];
// How each kind is built: layer of the wall textures, colours, thickness, coping
const HOW = { [K.tin]: [L.tin, PAINT, .06], [K.plaster]: [L.plaster, WALL, .24, 1], [K.brick]: [L.ceramic, [0x7d5547, 0x8a6552, 0x74503f, 0x93745f], .25, 1], [K.block]: [L.concrete, [0xb7b2a6, 0xa8a39a], .5], [K.stone]: [L.rough, [0xa79f92, 0xb3a894, 0x9b8f7c, 0xa8987c], .36, 1], [K.wood]: [L.wood, [0x8a6d50, 0x76634e, 0x6b5a48], .07], [K.panel]: [L.concrete, [0xb5b1a7, 0xa9a69e, 0xbab3a2], .14] };
// what a private house puts round itself: metal sheet most of all, then plastered block, bars on a low wall, brick, stone, netting
const taste = s => { const r = H1(s * 1.7), c = H1(s * 3.1) * 8 | 0; return r < .34 ? [K.tin, 1.9 + .3 * H1(s), c] : r < .55 ? [K.plaster, 1.8 + .5 * H1(s), c] : r < .69 ? [K.plinth, 1.7, c] : r < .79 ? [K.brick, 2, c] : r < .87 ? [K.stone, 1.7 + .4 * H1(s), c] : r < .95 ? [K.mesh, 1.6, c] : [K.wood, 1.6, c]; };
const beside = s => { const r = H1(s * 5.3); return r < .5 ? [K.mesh, 1.6, 1] : r < .8 ? [K.tin, 1.8, H1(s) * 8 | 0] : [K.plaster, 1.7, 3]; };

// ---------- thin things: one flat sheet, its bars, wires or leaves drawn by the shader so that far away they thin out into a veil ----------
class Sheets {
  constructor() { this.P = []; this.N = []; this.C = []; this.M = []; this.K = []; this.I = []; }
  add(ax, ay, az, bx, by, bz, h, u, l, kind, c, foot = .05) { const o = this.P.length / 3, nx = (bz - az) / l, nz = -(bx - ax) / l; for (const [x, y, z, q, v] of [[ax, ay, az, u, 0], [bx, by, bz, u + l, 0], [bx, by, bz, u + l, 1], [ax, ay, az, u, 1]]) { this.P.push(x, y + (v ? h : foot), z); this.N.push(nx, 0, nz); this.C.push(c.r, c.g, c.b); this.M.push(q, v ? h : foot); this.K.push(kind, h); } this.I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  mesh() { const g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k)); f('position', this.P, 3); f('normal', this.N, 3); f('color', this.C, 3); f('aM', this.M, 2); f('aK', this.K, 2); g.setIndex(this.I); const m = new T.Mesh(g, sheet()); m.receiveShadow = true; return m; }
}
let SHEET; const sheet = () => {
  if (SHEET) return SHEET; SHEET = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .1, transparent: true, depthWrite: false, side: T.DoubleSide });
  SHEET.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aM,aK; varying vec2 vM,vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM; vK=aK;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vM,vK; float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
float ln(float d,float hw,float w){ return clamp((hw+.5*w-abs(d))/min(w,2.*hw),0.,1.)*min(1.,2.*hw/w); }
float rep(float x,float p,float hw,float w){ return mix(ln((fract(x/p+.5)-.5)*p,hw,w),2.*hw/p,smoothstep(.3,.8,w/p)); }`).replace('#include <color_fragment>', `#include <color_fragment>
 { vec2 w=max(fwidth(vM),vec2(1e-4)); float h=vK.y,q=w.x+w.y,a;
 if(vK.x>1.5){ /* leaves on wires: thick in the middle, ragged above and below */ float y=vM.y/h,t=ns(vM*vec2(1.3,1.6))*.5+ns(vM*5.)*.3+mix(.1,ns(vM*17.)*.2,smoothstep(.25,.05,q)),k=clamp(q*.3,.03,.2); a=smoothstep(.40-k,.40+k,t+.24*(1.-abs(y-.68)*2.4))*step(.1,y); diffuseColor.rgb*=.55+.9*ns(vM*9.); a=max(a,rep(vM.x,2.5,.035,w.x)); }
 else { a=max(rep(vM.x,2.5,.03,w.x),max(ln(vM.y-h+.1,.022,w.y),ln(vM.y-.14,.022,w.y)));
 if(vK.x<.5) a=max(a,min(1.,rep(vM.x,.13,.012,w.x)*1.5)); else a=max(a,max(rep(vM.x+vM.y,.085,.0032,q),rep(vM.x-vM.y,.085,.0032,q))); }
 diffuseColor.a=a; if(a<.01) discard; }`);
  };
  return SHEET;
};

// ---------- what is where: a raster of half metres round one tile, used again for each ----------
const M = 40, N = (TS + 2 * M) * 2, G = new Uint8Array(N * N), ID = new Int32Array(N * N), ROAD = 1, HOUSE = 2, PATH = 4, WET = 8, FEN = 16, OWN = 32, PAVE = 64, LM = 128, BAD = ROAD | HOUSE | PATH | WET | FEN | OWN | PAVE | LM; let ox = 0, oz = 0;
const seg = (ax, az, bx, bz, r, v) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9, i0 = max(0, floor((min(ax, bx) - r - ox) * 2)), i1 = min(N - 1, ceil((max(ax, bx) + r - ox) * 2)), j0 = max(0, floor((min(az, bz) - r - oz) * 2)), j1 = min(N - 1, ceil((max(az, bz) + r - oz) * 2)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = ox + (i + .5) / 2, z = oz + (j + .5) / 2, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l2)); if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < r * r) G[j * N + i] |= v; } };
const poly = (P, f) => { let a = 1e9, b = -1e9; for (const p of P) { a = min(a, p[1]); b = max(b, p[1]); } for (let j = max(0, floor((a - oz) * 2)); j <= min(N - 1, ceil((b - oz) * 2)); j++) { const z = oz + (j + .5) / 2, X = []; for (let i = 0, k = P.length - 1; i < P.length; k = i++) if (P[i][1] > z !== P[k][1] > z) X.push(P[i][0] + (z - P[i][1]) / (P[k][1] - P[i][1]) * (P[k][0] - P[i][0])); X.sort((p, q) => p - q); for (let q = 0; q + 1 < X.length; q += 2) for (let i = max(0, ceil((X[q] - ox) * 2 - .5)); i <= min(N - 1, floor((X[q + 1] - ox) * 2 - .5)); i++) f(j * N + i); } };
const cell = (x, z) => { const i = floor((x - ox) * 2), j = floor((z - oz) * 2); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; }, at = (x, z) => { const c = cell(x, z); return c < 0 ? 255 : G[c]; };
const o4 = [0, 0, 0, 0], priv = b => b >= 0 && (W.b.kind[b] === 0 || W.b.kind[b] === 1 && W.b.h[b] < 8.5);

// Private houses with a shop in them stand open to the street
let SHOP; const shops = () => { if (SHOP) return SHOP; SHOP = new Set(); const B = W.b; for (const [x, z] of W.city.shops) { const t = floor((z - W.Z0) / TS) * W.TX + floor((x - W.X0) / TS); if (!(t >= 0 && t < W.TX * W.TZ)) continue; for (let b = W.bFirst[t]; b < W.bFirst[t + 1]; b++) if (priv(b) && hypot(B.x[b] - x, B.z[b] - z) < (B.w[b] + B.d[b]) / 4 + 3) SHOP.add(b); } return SHOP; };

// All fences of one tile as straight pieces: [kind, height, colour, ax, az, bx, bz, metres along, length, coping, first, last]
export function* derive(id, runs, due) {
  const x0 = W.X0 + id % W.TX * TS, z0 = W.Z0 + floor(id / W.TX) * TS, B = W.b, ti = id % W.TX, tj = floor(id / W.TX), out = []; ox = x0 - M; oz = z0 - M; G.fill(0); ID.fill(-1); const E = new Set();
  for (let j = max(0, tj - 1); j <= min(W.TZ - 1, tj + 1); j++) for (let i = max(0, ti - 1); i <= min(W.TX - 1, ti + 1); i++) { const t = j * W.TX + i; for (const e of W.tileEdges[t]) if (!e.tu && !e.un) E.add(e);
    for (let b = W.bFirst[t]; b < W.bFirst[t + 1]; b++) { const r = (B.w[b] + B.d[b]) / 2 + 2; if (B.mh[b] > 2.5 || B.x[b] < ox - r || B.z[b] < oz - r || B.x[b] > ox + TS + 2 * M + r || B.z[b] > oz + TS + 2 * M + r) continue; const P = W.outline(b), v = B.kind[b] === 8 ? LM : HOUSE; poly(P, v === HOUSE ? i => { G[i] |= v; ID[i] = b; } : i => G[i] |= v); if (v === HOUSE) P.forEach((p, i) => { const q = P[(i + 1) % P.length]; seg(p[0], p[1], q[0], q[1], .3, v); }); if (due()) yield; } }
  const list = [...E].sort((a, b) => a.i - b.i);
  for (const e of list) { const lk = e.c < 10 ? look(e) : null; for (let j = 1; j < e.k; j++) { const q = [e.P[2 * j - 2], e.P[2 * j - 1], e.P[2 * j], e.P[2 * j + 1]]; if (max(q[0], q[2]) < ox - 20 || min(q[0], q[2]) > ox + TS + 2 * M + 20 || max(q[1], q[3]) < oz - 20 || min(q[1], q[3]) > oz + TS + 2 * M + 20) continue; if (e.br) seg(...q, e.w / 2 + 2, WET); else if (lk) { seg(...q, e.w / 2 + .35, ROAD); seg(...q, e.w / 2 + max(.25, lk.pw), PAVE); } else seg(...q, max(.8, e.w / 2 + .15), PATH); } if (due()) yield; }
  for (const w of W.water) if (!w.r) { const P = w.p[0]; w.bb ||= P.reduce((b, p) => [min(b[0], p[0]), min(b[1], p[1]), max(b[2], p[0]), max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]); if (w.bb[0] < ox + TS + 2 * M && w.bb[2] > ox && w.bb[1] < oz + TS + 2 * M && w.bb[3] > oz) poly(P, i => G[i] |= WET); }
  if (W.riverSD) for (let j = 0; j < N; j += 8) for (let i = 0; i < N; i += 8) if (W.riverSD(ox + i / 2 + 2, oz + j / 2 + 2) < 5) for (let b = 0; b < 8; b++) for (let a = 0; a < 8; a++) G[(j + b) * N + i + a] |= WET;
  yield;
  // one line, cut into pieces that lie on the ground; kept where its middle is in this tile and no landmark stands
  const emit = (k, h, c, P, cope) => { let u = 0; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = hypot(bx - ax, bz - az); if (l < .12) continue; const ya = W.h(ax, az), yb = W.h(bx, bz); let bend = 0; for (let q = 2; q < l; q += 2) bend = max(bend, abs(W.h(ax + (bx - ax) * q / l, az + (bz - az) * q / l) - ya - (yb - ya) * q / l)); const n = k >= K.gate && k < K.plinth ? 1 : k === K.panel ? ceil(l / 3) : ceil(l / (bend > .5 ? 2.5 : bend > .12 ? 4.5 : 10));
      for (let j = 0; j < n; j++) { const p = j / n, q = (j + 1) / n, X0 = ax + (bx - ax) * p, Z0 = az + (bz - az) * p, X1 = ax + (bx - ax) * q, Z1 = az + (bz - az) * q, mx = (X0 + X1) / 2, mz = (Z0 + Z1) / 2; if (mx < x0 || mz < z0 || mx >= x0 + TS || mz >= z0 + TS || W.solid && !W.solid.free(mx, mz, .9) || W.noFence?.(mx, mz) || taken(mx, mz, .3)) continue; out.push([k, h, c, X0, Z0, X1, Z1, u + l * p, l / n, cope, i === 1 && !j, i === P.length - 1 && j === n - 1]); } u += l; } };
  const mark = (P, r, v) => { for (let i = 1; i < P.length; i++) seg(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], r, v); };
  for (const r of runs) { const P = []; for (let i = 0; i < r.P.length; i += 2) P.push([r.P[i], r.P[i + 1]]); emit(r.k, r.h, r.c, P, 1); mark(P, 1.5, FEN); if (due()) yield; }
  // ---- fronts of private plots
  const plots = [], houses = new Map(), shared = new Map(), shop = shops(); let group = 0, last = [], lastG = -1; const pt = (e, s, sd, off) => { along(e, s, o4); const nx = -o4[3] * sd, nz = o4[2] * sd; return [o4[0] + nx * off, o4[1] + nz * off, nx, nz]; };
  for (const e of list) { if (e.c > 9 || e.br || e.L < 4) continue; const off = e.w / 2 + max(.25, look(e).pw) + .6, n = floor(e.L);
    for (const sd of [1, -1]) { let run = []; const close = () => { if (run.length > 2) row(run); run = []; };
      const row = R => { group++; // whose garden is it: each step looks inwards for a house, gaps go to the nearer one
        const m = R.length, own = R.map(p => p[4]); let last = -1; for (let i = 0; i <= m; i++) { if (i < m && own[i] < 0) continue; const g = i - last - 1; if (g > 0) { const a = last < 0 ? -1 : own[last], b = i < m ? own[i] : -1; for (let q = last + 1; q < i; q++) own[q] = a >= 0 && b >= 0 ? (g > 18 ? (g <= 60 ? -3 : -1) : q - last <= i - q ? a : b) : a >= 0 && q - last < 7 ? a : b >= 0 && i - q < 7 ? b : -1; } last = i; }
        for (let i = 0; i < m;) { let j = i; while (j + 1 < m && own[j + 1] === own[i]) j++; if (own[i] !== -1 && own[i] !== -2 && j > i + 1) { const b = own[i], P = R.slice(i, j + 1); if (j + 1 < m && own[j + 1] !== -1) P.push(R[j + 1]); plots.push({ b, P, g: group }); } i = j + 1; } };
      for (let i = 0; i <= n; i++) { along(e, i, o4); if (o4[0] < ox + 3 || o4[1] < oz + 3 || o4[0] > ox + N / 2 - 3 || o4[1] > oz + N / 2 - 3) { close(); continue; } const p = pt(e, i, sd, off); if (at(p[0], p[1]) & (BAD & ~OWN)) { close(); continue; }
        let b = -1; for (let d = .5; d < 27; d += 1) { const c = cell(p[0] + p[2] * d, p[1] + p[3] * d); if (c < 0 || G[c] & (ROAD | PATH | WET | FEN | LM)) break; if (ID[c] >= 0) { b = priv(ID[c]) && d > 1 ? ID[c] : -2; break; } } if (b === -2) { close(); continue; } p.push(b); run.push(p); } close(); if (due()) yield; } }
  const free = (a, b, from = 0) => { const l = hypot(b[0] - a[0], b[1] - a[1]); let q = from; for (; q < l; q += .5) if (at(a[0] + (b[0] - a[0]) * q / l, a[1] + (b[1] - a[1]) * q / l) & BAD) break; return min(l, q - .5); };
  for (const p of plots) { // the front itself, with its gate, where nothing stands yet
    if (p.g !== lastG) { for (const q of last) mark(q, .9, OWN); last = []; lastG = p.g; } if (p.b >= 0 && shop.has(p.b)) { /* open before its windows, closed beside the house */ const [k, h, c] = taste(W.b.seed[p.b] + 1); let R = []; for (const q of [...p.P, null]) { if (q && q[4] < 0 && !(at(q[0], q[1]) & (OWN | FEN))) { R.push(q); continue; } if (R.length > 2) { emit(k, h, c, R, 1); last.push(R); } R = []; } p.P = null; continue; }
    const Q = p.P.filter(q => !(at(q[0], q[1]) & (OWN | FEN))); if (Q.length < Math.max(3, p.P.length * .7)) { p.P = null; continue; } const P = p.P = Q, s = p.s = p.b >= 0 ? W.b.seed[p.b] + 1 : floor(abs(P[0][0] * 3 + P[0][1] * 7)), m = P.length, [k, h, c] = p.b >= 0 ? taste(s) : [K.tin, 2, H1(s) * 8 | 0], line = (a, b) => { const A = P.slice(a, b + 1); if (A.length < 2) return; const t = [A[0]]; for (let i = 1; i < A.length - 1; i++) { const q = t.at(-1), r = A.at(-1), u = A[i], l = hypot(r[0] - q[0], r[1] - q[1]) || 1; if (abs((u[0] - q[0]) * (r[1] - q[1]) - (u[1] - q[1]) * (r[0] - q[0])) / l > .12) t.push(A[i]); } t.push(A.at(-1)); emit(k, h, c, t, 1); };
    const first = p.b >= 0 && !houses.has(p.b); if (first) houses.set(p.b, 1);
    if (first && m > 5) { const w = m > 8 ? 3 : 1, g = max(1, min(m - w - 2, floor(H1(s * 9.1) < .5 ? m * .12 + 1 : m * .85 - w))); line(0, g); emit(w > 1 ? K.gate : K.wicket, min(2.2, max(1.7, h)), c, [P[g], P[g + w]], 0); if (w > 1 && g + w + 3 < m && H1(s * 2.3) < .6) { emit(K.wicket, min(2.1, max(1.7, h)), c, [P[g + w], P[g + w + 1]], 0); line(g + w + 1, m - 1); } else line(g + w, m - 1); } else line(0, m - 1);
    last.push(P); if (due()) yield; }
  for (const q of last) mark(q, .9, OWN);
  // ---- between neighbours and behind
  for (const p of plots) { if (!p.P) continue; const P = p.P, s = p.s, deep = 17 + 11 * H1(s * 4.7), A = P[0], Z = P.at(-1), ends = [A, Z].map(q => { const id = Math.round(q[0] * 5) + ',' + Math.round(q[1] * 5), was = shared.get(id); if (was) return was; const a = [q[0] + q[2] * 1.5, q[1] + q[3] * 1.5], b = [q[0] + q[2] * deep, q[1] + q[3] * deep], l = free(a, b), r = { q, l, a, b: [a[0] + q[2] * l, a[1] + q[3] * l] }; shared.set(id, r); return r; }), [k, h, c] = beside(s);
    for (const e of ends) if (e.l > 2.2 && !e.done) { e.done = 1; emit(k, h, c, [[e.q[0] + e.q[2] * .15, e.q[1] + e.q[3] * .15], e.b], 0); mark([e.a, e.b], .8, OWN); }
    p.k = [k, h, c]; p.ends = ends; if (due()) yield; }
  for (const p of plots) { if (!p.P) continue; const [e, f] = p.ends, s = p.s, [k, h, c] = p.k, l = hypot(f.b[0] - e.b[0], f.b[1] - e.b[1]); if (e.l > 9 && f.l > 9 && l > 3 && l < 45) { const q = free(e.b, f.b, 1.5); if (q > 3) { emit(k, h, c, [e.b, [e.b[0] + (f.b[0] - e.b[0]) * q / l, e.b[1] + (f.b[1] - e.b[1]) * q / l]], 0); mark([e.b, f.b], .7, OWN); } }
    if (H1(s * 6.1) < .6 && p.b !== -1) { const A = p.P[0], Z = p.P.at(-1); for (let d = 4 + 3 * H1(s); d < 24; d += 2.4) { // rows of vines behind the house or before it
      const a = [A[0] + A[2] * d, A[1] + A[3] * d], b = [Z[0] + Z[2] * d, Z[1] + Z[3] * d], l = hypot(b[0] - a[0], b[1] - a[1]); let q0 = -1; for (let q = 1; q <= l; q += .5) { const bad = q + .5 > l - .8 || at(a[0] + (b[0] - a[0]) * q / l, a[1] + (b[1] - a[1]) * q / l) & BAD; if (!bad && q0 < 0) q0 = q; if (bad && q0 >= 0) { if (q - q0 > 4) { const R = [[a[0] + (b[0] - a[0]) * (q0 + .6) / l, a[1] + (b[1] - a[1]) * (q0 + .6) / l], [a[0] + (b[0] - a[0]) * (q - .8) / l, a[1] + (b[1] - a[1]) * (q - .8) / l]]; emit(K.vine, 1.7, s & 3, R, 0); mark(R, .6, OWN); } q0 = -1; } } } }
    if (due()) yield; }
  // what is left of the gardens inside the blocks: beds and short rows of vines, along the nearest house
  for (let z = z0 + 5; z < z0 + TS; z += 8.5) { if (due()) yield; for (let x = x0 + 5; x < x0 + TS; x += 8.5) { const s = floor(abs(x * 3.1 + z * 7.7)), X = x + 3 * H1(s) - 1.5, Z = z + 3 * H1(s + 1) - 1.5; if (H1(s + 2) < .35 || at(X, Z) & BAD) continue; let b = -1; for (let r = 5; r < 17 && b < 0; r += 4) for (let q = 0; q < 8 && b < 0; q++) { const c = cell(X + cos(q * .785) * r, Z + sin(q * .785) * r); if (c >= 0 && priv(ID[c])) b = ID[c]; } if (b < 0) continue;
    const C = cos(B.a[b]), S = sin(B.a[b]), L = 2.6 + 1.2 * H1(s + 3), R = 1.9 + 1.6 * H1(s + 4), to = (u, v) => [X + u * C - v * S, Z + u * S + v * C]; let ok = true; for (let u = -L - .6; u <= L + .6 && ok; u += .8) for (let v = -R - .6; v <= R + .6; v += .8) { const p = to(u, v); if (at(p[0], p[1]) & BAD) { ok = false; break; } } if (!ok) continue; const bed = H1(s + 5) < .6; for (let v = -R; v <= R + .01; v += bed ? 1.05 : 1.8) emit(K.vine, bed ? .45 + .3 * H1(s + 6) : 1.7, s + floor(v) & 3, [to(-L, v), to(L, v)], 0); } }
  return out;
}

// ---------- building ----------
const col = new T.Color();
function bank(k, ax, az, bx, bz, l, w, ya, yb, ha, hb, a0, b0, lo = .5) { // a wall that follows the ground: both faces, top, ends
  const nx = (bz - az) / l * w / 2, nz = -(bx - ax) / l * w / 2, A = [ax + nx, az + nz], B = [bx + nx, bz + nz], C = [bx - nx, bz - nz], D = [ax - nx, az - nz], v = ([x, z], y) => [x, y, z], S = lo > 0 ? [.62, .62, 1, 1] : 1;
  k.quad(v(B, yb - lo), v(A, ya - lo), v(A, ya + ha), v(B, yb + hb), S).quad(v(D, ya - lo), v(C, yb - lo), v(C, yb + hb), v(D, ya + ha), S); if (w > .1) k.quad(v(D, ya + ha), v(C, yb + hb), v(B, yb + hb), v(A, ya + ha), 1.04);
  if (w > .1 && a0) k.quad(v(A, ya - lo), v(D, ya - lo), v(D, ya + ha), v(A, ya + ha), S); if (w > .1 && b0) k.quad(v(C, yb - lo), v(B, yb - lo), v(B, yb + hb), v(C, yb + hb), S);
}
function* raise(id, list, tex, due) {
  const k = new Mk(), s = new Sheets(), X = W.X0 + id % W.TX * TS, Z = W.Z0 + floor(id / W.TX) * TS, H = W.h, walls = []; let n = 0, m = 0;
  const post = (x, z, h, w, c) => { k.lay(L.concrete, c); bank(k, x - X - w / 2, z - Z, x - X + w / 2, z - Z, w, w, H(x, z), H(x, z), h, h, 1, 1); n++; };
  for (const [ty, h, c, x0, z0, x1, z1, u, l, cope, a0, b0] of list) {
    const ax = x0 - X, az = z0 - Z, bx = x1 - X, bz = z1 - Z, nx = (z1 - z0) / l, nz = -(x1 - x0) / l, seed = floor(abs(x0 * 5 + z0 * 11)); let ya = H(x0, z0), yb = H(x1, z1); if (ty !== K.vine) walls.push([x0, z0, x1, z1, ty === K.hedge ? .4 : .14]);
    if (ty === K.bars || ty === K.mesh || ty === K.plinth) { const f = ty === K.plinth ? .55 : .05; col.setHex(ty === K.mesh ? (c & 1 ? 0x8c9291 : 0x5c7a5e) : IRON[c]); if (ty === K.plinth) { k.lay(L.concrete, WALL[c]); bank(k, ax, az, bx, bz, l, .24, ya, yb, f, f, a0, b0); n++; } s.add(ax, ya, az, bx, yb, bz, h, u, l, ty === K.mesh ? 1 : 0, col, f); m++; }
    else if (ty === K.vine) { const ux = nx * .42, uz = nz * .42; n++; k.lay(L.rough, 0x5f5038).quad([ax + ux, ya + .05, az + uz], [ax - ux, ya + .05, az - uz], [bx - ux, yb + .05, bz - uz], [bx + ux, yb + .05, bz + uz]); /* dug earth under the row */ col.setHex(LEAF[c & 3]).multiplyScalar(1.15); s.add(ax, ya, az, bx, yb, bz, h, u + x0, l, 2, col, .05); m++; }
    else if (ty === K.hedge) { n++; k.lay(L.rough, col.setHex(LEAF[c & 3]).multiplyScalar(.75 + .3 * H1(seed)).clone()); bank(k, ax, az, bx, bz, l, .7 + .15 * H1(seed + 1), ya, yb, h * (.92 + .16 * H1(floor(x0 * 3))), h * (.92 + .16 * H1(floor(x1 * 3))), a0, b0); }
    else if (ty === K.rail) { n++; k.lay(L.tin, 0x9a9d9b); bank(k, ax, az, bx, bz, l, .12, ya, yb, h, h, a0, b0, -.42); }
    else if (ty === K.gate || ty === K.wicket) { const w = ty === K.gate ? .4 : .28, y = max(ya, yb), g = [K.gate, K.wicket].includes(ty) && c % 3 === 0; k.lay(L.tin, col.setHex(PAINT[c]).multiplyScalar(.85).clone()); const q = (w / 2 + .02) / l, i = (a, b, t) => a + (b - a) * t; if (!g || ty === K.wicket) bank(k, i(ax, bx, q), i(az, bz, q), i(ax, bx, 1 - q), i(az, bz, 1 - q), l, .05, y, y, h - .1, h - .1, 0, 0, y - min(ya, yb) - .06); else { col.setHex(IRON[c]); s.add(ax, y, az, bx, y, bz, h - .1, 0, l, 0, col, .08); m++; } post(x0, z0, h + .2 + y - ya, w, WALL[c]); post(x1, z1, h + .2 + y - yb, w, WALL[c]); n++; }
    else if (ty === K.retain) { const f = (x, z) => { const p = H(x + nx * 2, z + nz * 2), q = H(x - nx * 2, z - nz * 2); return [min(p, q), max(p, q)]; }, a = f(x0, z0), b = f(x1, z1), top = ([lo, hi]) => min(max(hi - lo + .25, .7), 5); n++; k.lay(L.rough, HOW[K.stone][1][c & 3]); bank(k, ax, az, bx, bz, l, .42, a[0], b[0], top(a), top(b), a0, b0); }
    else { const [lay, C, w, cp] = HOW[ty] || HOW[K.plaster]; n++; k.lay(ty === K.plaster && c & 1 ? L.concrete : lay, col.setHex(C[c % C.length]).multiplyScalar(ty === K.panel ? .88 + .2 * H1(seed) : ty === K.tin || ty === K.wood ? .94 + .1 * H1(seed) : 1).clone()); bank(k, ax, az, bx, bz, l, w, ya, yb, h, h, a0, b0); if (cp && cope) { k.lay(L.concrete, 0xb9b3a6); bank(k, ax, az, bx, bz, l, w + .1, ya + h, yb + h, .07, .07, 0, 0, 0); } }
    if (due()) yield;
  }
  // goals, hoops, tennis nets
  for (const p of W.pitches.get(id) || []) { const C = cos(p.a), S = sin(p.a), to = (u, v) => [p.x + u * C - v * S, p.z + u * S + v * C], bar = (a, b, ya, yb, r) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || .01; bank(k, a[0] - X, a[1] - Z, b[0] - X, b[1] - Z, l, r, ya, yb, r, r, 1, 1, 0); }, pole = (x, z, h, w) => { bank(k, x - X - w / 2, z - Z, x - X + w / 2, z - Z, w, w, H(x, z), H(x, z), h, h, 1, 1, .2); }; n++;
    if (p.k === 0) for (const e of [1, -1]) { const w = p.l > 60 ? 3.66 : 1.5, h = p.l > 60 ? 2.44 : 2, u = e * (p.l / 2 - 1), a = to(u, -w), b = to(u, w), c = to(u + e * .9, -w), d = to(u + e * .9, w), y = H(...a); k.lay(L.plain, 0xe8e8e4); pole(...a, h, .1); pole(...b, h, .1); bar(a, b, y + h - .1, H(...b) + h - .1, .1); col.setHex(0xc9ccca); for (const [q, r] of [[c, d], [a, c], [b, d]]) { s.add(q[0] - X, H(...q), q[1] - Z, r[0] - X, H(...r), r[1] - Z, h - .1, 0, hypot(r[0] - q[0], r[1] - q[1]), 1, col); m++; } }
    else if (p.k === 1) for (const e of [1, -1]) { const u = e * (p.l / 2 - .7), a = to(u, 0), b = to(u - e * 1.1, 0), c = to(u - e * 1.12, -.9), d = to(u - e * 1.12, .9), r = to(u - e * 1.6, 0), y = H(...a); k.lay(L.plain, 0x4a5458); pole(...a, 3.4, .16); bar(a, b, y + 3.3, y + 3.3, .1); k.lay(L.plain, 0xe2e2dc); bank(k, c[0] - X, c[1] - Z, d[0] - X, d[1] - Z, 1.8, .11, y + 2.9, y + 2.9, 1.05, 1.05, 1, 1, 0); k.lay(L.plain, 0xc4552a); bar(b, r, y + 3.05, y + 3.05, .06); }
    else { const a = to(0, -p.w / 2 + 1), b = to(0, p.w / 2 - 1), y = H(...a); k.lay(L.plain, 0x3c4a44); pole(...a, 1.1, .09); pole(...b, 1.1, .09); col.setHex(0xe0e0da); s.add(a[0] - X, y, a[1] - Z, b[0] - X, H(...b), b[1] - Z, 1, 0, hypot(b[0] - a[0], b[1] - a[1]), 1, col); m++; } }
  yield; const g = new T.Group(); if (n) { g.solid = k.mesh(skin(tex)); g.solid.receiveShadow = true; g.solid.castShadow = false; g.add(g.solid); } if (m) { yield; g.add(g.thin = s.mesh()); } yield; g.position.set(X, 0, Z); g.updateMatrixWorld(); const so = new Solids([], walls); so.build(); return { g, so, X, Z, m: walls.length };
}

// ---------- round the eye ----------
export class Plots {
  // at: the point the rider or the flight is over (the eye itself hangs far behind it)
  constructor(scene, tex, at) { tidy(); this.scene = scene; this.tex = tex; this.at = at; this.tiles = new Map(); this.job = null; this.key = ''; this.queue = []; this.ready = STILL ? this.read() : null; if (!STILL) this.read(); W.fences = this; }
  async read() { try { this.map = await fences(); } catch (e) { console.warn('no fences', e.message); this.map = new Map(); } }
  want(x, z, h) {
    const R = h > 700 ? 0 : h > 60 ? 520 : 330, i0 = floor((x - W.X0) / TS), j0 = floor((z - W.Z0) / TS), r = ceil(R / TS), L = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = i0 + i, b = j0 + j; if (a < 0 || b < 0 || a >= W.TX || b >= W.TZ) continue; const X = W.X0 + a * TS, Z = W.Z0 + b * TS, d = hypot(max(X - x, 0, x - X - TS), max(Z - z, 0, z - Z - TS)); if (R && d < R) L.push([d, b * W.TX + a]); } L.sort((p, q) => p[0] - q[0]);
    const S = new Set(L.map(q => q[1])); for (const [id, t] of this.tiles) if (!S.has(id) && (h > 700 ? this.tiles.size > 40 : hypot(t.X + 100 - x, t.Z + 100 - z) > R + 260)) { this.scene.remove(t.g); t.g.traverse(o => o.geometry?.dispose()); this.tiles.delete(id); } this.queue = L.map(q => q[1]).filter(id => !this.tiles.has(id));
  }
  *make(id) { let t0 = performance.now(); const due = () => { const n = performance.now(); if (n - t0 < 1.5) return false; t0 = n; return true; }, list = yield* derive(id, this.map.get(id) || [], due); yield; t0 = performance.now(); const t = yield* raise(id, list, this.tex, due); this.tiles.set(id, t); this.scene.add(t.g); }
  update(t, eye, h) {
    if (!this.map) return; const p = this.at?.() || eye, key = floor(p.x / 40) + ',' + floor(p.z / 40) + ',' + (h > 700 ? 2 : h > 60 ? 1 : 0); if (key !== this.key) { this.key = key; this.want(p.x, p.z, h); }
    const end = performance.now() + (STILL ? 4e4 : 2.2); while (performance.now() < end) { if (!this.job) { const id = this.queue.shift(); if (id === undefined) break; this.job = this.make(id); } if (this.job.next().done) this.job = null; }
    for (const q of this.tiles.values()) { const d = hypot(max(q.X - eye.x, 0, eye.x - q.X - TS), max(q.Z - eye.z, 0, eye.z - q.Z - TS)); q.g.visible = d + max(0, h - 60) * .6 < (h > 60 ? 850 : 420); if (q.g.thin) q.g.thin.visible = d + h * .5 < 330; if (q.g.solid) q.g.solid.castShadow = h < 60 && d < 25; }
  }
  push(p, r) { for (const t of this.tiles.values()) if (p.x > t.X - 6 && p.z > t.Z - 6 && p.x < t.X + TS + 6 && p.z < t.Z + TS + 6) t.so.push(p, r); return p; }
}

// Cars on marked car parks round a point, as cars.js wants them: fuller by day in some, half empty in others, always the same car on the same place
export function bayCars(p) {
  const out = [], i0 = floor((p.x - W.X0) / TS), j0 = floor((p.z - W.Z0) / TS); if (!W.bays) return out;
  for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) for (const b of W.bays.get(j * W.TX + i) || []) { const s = floor(abs(b.x * 3 + b.z * 7)), full = .3 + .5 * H1(s); for (let q = 0; q < b.n; q++) { if (H1(s + q * 1.37) > full) continue; const u = (q + .5) * 2.5, nose = H1(s + q * 3.1) < .75 === !!b.f ? 1 : -1; out.push({ x: b.x + b.dx * u - b.dz * 2.5, z: b.z + b.dz * u + b.dx * 2.5, a: atan2(-b.dz * nose, b.dx * nose), s: s * 40 + q + 3 }); } }
  return out;
}
W.bayCars = bayCars;
