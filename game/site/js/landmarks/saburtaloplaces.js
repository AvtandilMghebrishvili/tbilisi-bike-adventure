// Saburtalo: the fences, garden walls, retaining walls and hedges of the open map along its streets, the iron fence and the flags of the Medical University,
// and the ribs of the university's tall house (the City Mall: w11mall.js).
// Seen on street photographs of 2023-2026; lines from OpenStreetMap. Notes: notes/r-saburtalo.md
import * as T from '../../lib/three.module.js';
import { W, nearest, tileOf } from '../world.js';
import { wall as stop } from '../solids.js';
import { onStreet, cleared, free } from './stadium.js';
import { Mk, L, skin, spot } from './chronicle.js';

export const ids = ['saburtalo'];
const { min, max, abs, hypot, floor, ceil, round, sin, PI } = Math, sat = v => min(1, max(0, v)), soft = v => { v = sat(v); return v * v * (3 - 2 * v); };
const STILL = new URLSearchParams(location.search).has('still');
const hh = (x, z) => { const s = sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - floor(s); };
const vn = (x, z) => { const i = floor(x), j = floor(z), f = soft(x - i), g = soft(z - j); return (hh(i, j) * (1 - f) + hh(i + 1, j) * f) * (1 - g) + (hh(i, j + 1) * (1 - f) + hh(i + 1, j + 1) * f) * g; };

// ---------- trees the photographs show: tall conifers behind the fence of the Medical University, pines between the two roadways of Tamarashvili Avenue ----------
export const clear = cleared([], () => {
  const add = new Map(), t = W.t, F = W.tFirst, nt = F.length - 1, out = { x: [], z: [], k: [], s: [] }, G = new Uint32Array(nt + 1), put = (x, z, k) => { if (!free(x, z, 1.6)) return; const i = tileOf(x, z); (add.get(i) || add.set(i, []).get(i)).push([x, z, k]); };
  for (let i = 0; i < 19; i++) { const x = -4026 + i * 7.6 + 2 * hh(i, 1), d = i % 2 ? 6 : 12; put(x, -3671.6 - (x + 3957) * .134 - d - 2 * hh(i, 2), hh(i, 4) < .5 ? 76 : 75); }
  for (let i = 0; i < 24; i++) { const z = -2532 - i * 6.2, u = (z + 2534) / -145; put(-4643.5 + 13 * u + 3.4 * (hh(i, 7) - .5) - (i % 3 ? 0 : 5), z, hh(i, 8) < .6 ? 43 : 44); }
  for (let q = 0; q < nt; q++) { for (let i = F[q]; i < F[q + 1]; i++) { out.x.push(t.x[i]); out.z.push(t.z[i]); out.k.push(t.k[i]); out.s.push(t.s?.[i] || 0); } for (const [x, z, k] of add.get(q) || []) { out.x.push(x); out.z.push(z); out.k.push(k); out.s.push(0); } G[q + 1] = out.x.length; }
  W.t = { ...t, n: out.x.length, x: Float32Array.from(out.x), z: Float32Array.from(out.z), k: Uint8Array.from(out.k), s: Float32Array.from(out.s) }; W.tFirst = G;
});

// ---------- iron work: one flat sheet, its bars drawn by the shader so that far away they thin out into a veil ----------
const SHEET = { b: 0, p: -1, m: 1, x: 2 };
class Sheets {
  constructor() { this.P = []; this.N = []; this.C = []; this.M = []; this.K = []; this.I = []; }
  add(ax, ay, az, bx, by, bz, h, u, l, kind, c, foot = .05) { const o = this.P.length / 3, nx = (bz - az) / l, nz = -(bx - ax) / l; for (const [x, y, z, q, v] of [[ax, ay, az, u, 0], [bx, by, bz, u + l, 0], [bx, by, bz, u + l, 1], [ax, ay, az, u, 1]]) { this.P.push(x, y + (v ? h : foot), z); this.N.push(nx, 0, nz); this.C.push(c.r, c.g, c.b); this.M.push(q, v ? h : foot); this.K.push(kind, h); } this.I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  mesh() { const g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k)); f('position', this.P, 3); f('normal', this.N, 3); f('color', this.C, 3); f('aM', this.M, 2); f('aK', this.K, 2); g.setIndex(this.I); const m = new T.Mesh(g, iron()); m.receiveShadow = true; return m; }
}
let IRON; const iron = () => {
  if (IRON) return IRON; IRON = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25, transparent: true, depthWrite: false, side: T.DoubleSide });
  IRON.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aM,aK; varying vec2 vM,vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM; vK=aK;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vM,vK;
float ln(float d,float hw,float w){ return clamp((hw+.5*w-abs(d))/min(w,2.*hw),0.,1.)*min(1.,2.*hw/w); }
float rep(float x,float p,float hw,float w){ return mix(ln((fract(x/p+.5)-.5)*p,hw,w),2.*hw/p,smoothstep(.3,.8,w/p)); }`).replace('#include <color_fragment>', `#include <color_fragment>
 { vec2 w=max(fwidth(vM),vec2(1e-4)); float h=vK.y,a=max(vK.x<-.5?0.:rep(vM.x,2.5,.03,w.x),max(ln(vM.y-h+.12,.024,w.y),ln(vM.y-(vK.x<-.5?.62:.14),.024,w.y)));
 if(vK.x<.5) { float t=vK.x<-.5?.019:.013; a=max(a,min(1.,rep(vM.x,.13,t,w.x)*1.5)); }
 else if(vK.x<1.5){ float q=w.x+w.y; a=max(a,max(rep(vM.x+vM.y,.085,.0032,q),rep(vM.x-vM.y,.085,.0032,q))); }
 else { float x=(fract(vM.x/1.25)-.5)*1.25,y=(vM.y-.14)/(h-.26)-.5,q=w.x+w.y; a=max(a,step(abs(y),.5)*max(ln(x-y*1.25,.018,q),ln(x+y*1.25,.018,q))); }
 diffuseColor.a=a; if(a<.01) discard; }`);
  };
  return IRON;
};

// ---------- the lines ----------
const TS = 160, COL = { b: [0x23272a, 0x2c3a33, 0x4a4d4e, 0x23272a, 0x5b3a2c], m: [0x5c7a5e, 0x8c9291], t: [0x6d5a4b, 0x5e7a86, 0x8f9490], c: [0xb7afa1, 0xc6bba6, 0xa8a39a, 0xbfae92], r: [0xa79f92, 0xb3a894, 0x9b968c], j: [0xc3bcae], k: [0x9a5b43, 0xa66a4c], h: [0x3c5426, 0x4a622c, 0x34491f] };
const tiles = new Map(); let group, state = 0, solids;
const parse = J => {
  for (const q of J) {
    const [k, h10] = q, h = h10 / 10, seed = abs(q[2] * 7 + q[3] * 13), P = [[q[2] / 10, q[3] / 10]]; for (let i = 4, x = q[2], z = q[3]; i < q.length; i += 2) P.push([(x += q[i]) / 10, (z += q[i + 1]) / 10]);
    if (W.lineSkip?.(P.flat())) continue;   // w8heroes.js: walls of paths that are gone
    const onRoad = (x, z) => { const r = nearest(x, z, 14, e => !e.tu && e.c < 9); return r && r.d < r.e.w / 2 + .2; };
    if (k === 'x') { for (let i = P.length - 1; i > 0; i--) { const [ax, az] = P[i - 1], [bx, bz] = P[i], n = ceil(hypot(bx - ax, bz - az) / 5), M = []; for (let j = 1; j < n; j++) M.push([ax + (bx - ax) * j / n, az + (bz - az) * j / n]); P.splice(i, 0, ...M); } // the rail stands on the kerb, wherever lanes.js puts that, and leaves the mouths of side streets open
      for (const p of P) { const r = nearest(p[0], p[1], 14, e => !e.tu && e.c < 5) || nearest(p[0], p[1], 14, e => !e.tu && e.c < 9), u = r && r.e.w / 2 + .5; if (r && r.d < u) { p[0] = r.x - r.dz * r.side * u; p[1] = r.z + r.dx * r.side * u; } } }
    let u = 0; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = hypot(bx - ax, bz - az); if (l < .15 || k === 'x' && (onRoad((ax + bx) / 2, (az + bz) / 2) || onRoad(ax, az) || onRoad(bx, bz))) continue; const n = ceil(l / 5), cut = j => { const a = j / n, d = 1 / n; return k !== 'x' && [.1, .5, .9].some(t => onStreet(ax + (bx - ax) * (a + d * t), az + (bz - az) * (a + d * t), -.35)); };
      for (let j = 0, from = -1; j < n; j++) { if (cut(j)) continue; const x0 = ax + (bx - ax) * j / n, z0 = az + (bz - az) * j / n, x1 = ax + (bx - ax) * (j + 1) / n, z1 = az + (bz - az) * (j + 1) / n; if (from < 0) from = j; if (j === n - 1 || cut(j + 1)) { stop(solids, [ax + (bx - ax) * from / n, az + (bz - az) * from / n], [x1, z1], k === 'h' ? .4 : .14); from = -1; } const id = floor((x0 + x1) / 2 / TS) + ',' + floor((z0 + z1) / 2 / TS); let t = tiles.get(id); if (!t) { const [a, b] = id.split(',').map(Number); tiles.set(id, t = { x: (a + .5) * TS, z: (b + .5) * TS, L: [] }); } t.L.push([k, h, x0, z0, x1, z1, u + l * j / n, l / n, seed, i === 1 && !j, i === P.length - 1 && j === n - 1]); } u += l; }
  }
};
const col = new T.Color();
function bank(k, ax, az, bx, bz, l, w, ya, yb, ha, hb, a0, b0) { // a wall that follows the ground: both faces, back, ends
  const nx = (bz - az) / l * w / 2, nz = -(bx - ax) / l * w / 2, A = [ax + nx, az + nz], B = [bx + nx, bz + nz], C = [bx - nx, bz - nz], D = [ax - nx, az - nz], lo = .5, v = ([x, z], y) => [x, y, z];
  k.quad(v(B, yb - lo), v(A, ya - lo), v(A, ya + ha), v(B, yb + hb), [.62, .62, 1, 1]).quad(v(D, ya - lo), v(C, yb - lo), v(C, yb + hb), v(D, ya + ha), [.62, .62, 1, 1]).quad(v(D, ya + ha), v(C, yb + hb), v(B, yb + hb), v(A, ya + ha), 1.04);
  if (a0) k.quad(v(A, ya - lo), v(D, ya - lo), v(D, ya + ha), v(A, ya + ha), [.62, .62, 1, 1]); if (b0) k.quad(v(C, yb - lo), v(B, yb - lo), v(B, yb + hb), v(C, yb + hb), [.62, .62, 1, 1]);
}
function make(t, tex) {
  const k = new Mk(), s = new Sheets(), ox = t.x, oz = t.z, G = W.h; let any = 0, sheet = 0;
  for (const [ty, h, x0, z0, x1, z1, u, l, seed, a0, b0] of t.L) {
    const ax = x0 - ox, az = z0 - oz, bx = x1 - ox, bz = z1 - oz, c = COL[ty]?.[seed % COL[ty].length], nx = (z1 - z0) / l, nz = -(x1 - x0) / l; let ya = G(x0, z0), yb = G(x1, z1);
    if (ty in SHEET) {
      col.setHex(ty === 'p' ? 0x17191a : ty === 'x' ? 0x55595a : c); let f = .05; if (ty === 'p' || ty === 'b' && seed % 3 === 0) { f = ty === 'p' ? .45 : .35; k.lay(L.concrete, ty === 'p' ? 0x8f8a80 : 0xa9a294); bank(k, ax, az, bx, bz, l, .26, ya, yb, f, f, a0, b0); any = 1; }
      s.add(ax, ya, az, bx, yb, bz, h, u, l, SHEET[ty], col, f); sheet = 1;
      if (ty === 'p') { k.lay(L.plain, 0x17191a).at(ax, ya + h / 2 + .1, az, Math.atan2(nx, nz)).box(.26, h + .2, .26); k.lay(L.plain, 0x17191a).at(ax, ya + h + .24, az, Math.atan2(nx, nz)).box(.36, .1, .36); k.lay(L.plain, 0xa8803a).at(ax, ya + h + .4, az).ball(.12, 8); any = 1; }
    } else if (ty === 'h') { any = 1; const n = ceil(l / .9), w = .75; k.lay(L.rough); for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, f = e => { const X = ax + (bx - ax) * e, Z = az + (bz - az) * e, r = vn((X + ox) * 1.7, (Z + oz) * 1.7); return [X, Z, ya + (yb - ya) * e, h * (.82 + .3 * r), w * (.8 + .4 * vn(X + ox + 7, Z + oz))]; }, a = f(p), b = f(q); k.color(col.setHex(c).multiplyScalar(.75 + .6 * vn(a[0] * 2, a[1] * 2)).clone()); bank(k, a[0], a[1], b[0], b[1], l / n, (a[4] + b[4]) / 2, a[2], b[2], a[3], b[3], !i && a0, i === n - 1 && b0); } }
    else {
      any = 1; let ha = h, hb = h, w = ty === 'k' ? .28 : .3;
      if (ty === 'r') { const f = (x, z) => { const p = G(x + nx * 2, z + nz * 2), q = G(x - nx * 2, z - nz * 2); return [min(p, q), max(p, q)]; }, a = f(x0, z0), b = f(x1, z1), top = ([lo, hi]) => min(max(hi - lo + .25, .7), 5); ha = top(a); hb = top(b); ya = a[0]; yb = b[0]; w = .42; }
      if (ty === 'j') { k.lay(L.concrete, c); bank(k, ax, az, bx, bz, l, .58, ya, yb, .28, .28, a0, b0); bank(k, ax, az, bx, bz, l, .24, ya, yb, h, h, a0, b0); continue; }
      k.lay(ty === 't' ? L.tin : ty === 'k' ? L.ceramic : seed % 3 ? L.concrete : L.plaster, c); bank(k, ax, az, bx, bz, l, ty === 't' ? .06 : w, ya, yb, ha, hb, a0, b0);
      if (ty !== 't') { k.lay(L.concrete, 0xb9b3a6); bank(k, ax, az, bx, bz, l, w + .1, ya + ha + .5, yb + hb + .5, .07, .07, a0, b0); }
    }
  }
  const g = new T.Group(); if (any) { const m = k.mesh(skin(tex)); m.receiveShadow = true; g.add(m); } if (sheet) g.add(s.mesh()); g.position.set(ox, 0, oz); return g;
}

// ---------- Medical University: flags behind the fence ----------
const FL = [-4024, -3890], FC = [0xc62f36, 0xf2f1ec, 0x2456a5, 0x2f8a4c, 0xf0c02e, 0xd9762c, 0x7fb4dc, 0x1d2430];
function flags(k, x0, z0) {
  const n = 40; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = FL[0] + (FL[1] - FL[0]) * t, z = -3672.9 - (x + 3957) * .134, y = W.h(x, z), r = hh(i, 3) - .5; k.lay(L.plain, 0x9a9d9d).at(x - x0, y + 2.2, z - z0).cyl(.03, .02, 4.4, 5); const v = hh(i, 1) > .55, a = floor(hh(i, 5) * 8), P = [0, 3, 5].map(q => FC[(a + q) % 8]); k.push(x - x0, y + 4.35, z - z0, r * 2.2 + .4);
    for (let j = 0; j < 3; j++) { k.lay(L.plain, P[j]); const f = (u, w) => [u * 1.05, -.62 * w - u * u * .35, sin(u * 5 + i) * .1 * u]; for (let q = 0; q < 3; q++) { const [u0, u1, w0, w1] = v ? [(j + q / 3) / 3, (j + (q + 1) / 3) / 3, 0, 1] : [q / 3, (q + 1) / 3, j / 3, (j + 1) / 3], A = f(u0, w1), B = f(u1, w1), C = f(u1, w0), D = f(u0, w0); k.quad(A, B, C, D).quad(B, A, D, C); } } k.pop(); }
}

// ---------- the tall house of the university: upright ribs, round stairs with caps ----------
function ribs(x0, z0) {
  const k = new Mk(), y = W.h(-6634, -2728); k.lay(L.eclar, 0xd3c6ab); for (const z of [-2719, -2738]) for (let i = 0; i <= 23; i++) { const x = -6669 + i * 3.04; if (z > -2730 && (abs(x + 6609) < 5 || abs(x + 6659) < 5)) continue; k.at(x - x0, y + 23.4, z - z0).box(.42, 46.8, .9); } for (const s of [-2718.8, -2738]) k.at(-6634.2 - x0, y + 47, s - z0).box(72, 1.3, 1.1);
  for (const x of [-6608.8, -6659.3]) k.lay(L.tin, 0x8f9a94).at(x - x0, W.h(x, -2728) + 50, -2728.2 - z0).dome(4.5, 20, .62); return k;
}

export function build(ctx) {
  const { tex } = ctx, G = ctx.group, m = skin(tex); solids = ctx.solids; group = new T.Group(); G.add(group);
  { const [x, z] = [-6634, -2728], g = spot(ribs(x, z).mesh(m)); g.position.set(x, 0, z); G.add(g); }
  { const x = -4010, z = -3665, k = new Mk(); flags(k, x, z); FLAG = spot(k.mesh(m)); FLAG.position.set(x, 0, z); FLAG.visible = STILL; G.add(FLAG); }
  tx = tex; if (STILL) load();
}
let FLAG, tx;
const load = () => { state = 1; fetch('data/saburtalo.json').then(r => { if (!r.ok) throw new Error('data/saburtalo.json ' + r.status); return r.json(); }).then(J => { parse(J); state = 2; }).catch(e => console.warn('no fences in Saburtalo', e)); };
let last = -1; const NEAR = 300;
export function update(t, eye) {
  if (!eye || !tx) return; if (!state) { if (eye.x > -9200 && eye.x < -100 && eye.z > -5700 && eye.z < -1000) load(); return; }
  FLAG.visible = hypot(eye.x + 4010, eye.z + 3665) < 260;
  if (state < 2) return; let made = 0; for (const q of tiles.values()) { const d = max(abs(eye.x - q.x), abs(eye.z - q.z)) - TS / 2, on = d < 170 && eye.y - W.h(q.x, q.z) < 160; if (on && !q.g && (STILL || !made)) { q.g = make(q, tx); q.L = null; group.add(q.g); made = 1; } if (q.g) { q.g.visible = on; const c = q.g.children[0]; if (c && c.material !== IRON) c.castShadow = d < 40; } }
}
