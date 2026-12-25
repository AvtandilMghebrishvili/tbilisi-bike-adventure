/* Rike: the Bridge of Peace, the concert and exhibition tubes, and the cable car up to Narikala.
   Everything is made here from formulas; the only pictures are the shared wall layers. Coordinates are world metres. */
import * as T from '../../lib/three.module.js';
import { W, deckY, along, floor, rand } from '../world.js';
import { shared } from '../sky.js';
import { WALLS, SCALE } from '../textures.js';

// ---------- a small mesh builder shared with clocktower.js ----------
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const lin = new T.Color(); export const rgb = (h, k = 1) => { lin.set(h); return [lin.r * k, lin.g * k, lin.b * k]; };
// Smooth curve through given points (monotone between them, so nothing swings over)
export const spline = (X, Y) => { const n = X.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]); for (let i = 0; i < n; i++) m[i] = i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]); return x => { x = Math.min(X[n - 1], Math.max(X[0], x)); let i = 0; while (i < n - 2 && x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * Y[i] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * Y[i + 1] + (b - a) * h * m[i + 1]; }; };
// m = [wall layer or -1, roughness, metalness, glow at night]
export const PAINT = [-1, .45, .1, 0], stone = (name, r = 1) => [WALLS.indexOf(name), r, 0, 0];
export class Shape {
  constructor(o = [0, 0, 0], comps = 3) { this.o = o; this.P = []; this.N = []; this.C = []; this.U = []; this.M = []; this.I = []; this.n = 0; this.k = comps; this.c = [1, 1, 1]; this.m = PAINT; this.f = null; this.tint = null; }
  as(c, m) { this.c = typeof c === 'number' ? rgb(c) : c; if (m) this.m = m; return this; }
  frame(m) { this.f = m; return this; }                                  // Matrix4 or null
  v(p, n, u = 0, w = 0) {
    let c = this.c; if (this.tint) c = this.tint(p, c); const f = this.f; if (f) { const e = f.elements, [x, y, z] = p, [a, b, d] = n; p = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; n = [e[0] * a + e[4] * b + e[8] * d, e[1] * a + e[5] * b + e[9] * d, e[2] * a + e[6] * b + e[10] * d]; }
    const o = this.o; this.P.push(p[0] - o[0], p[1] - o[1], p[2] - o[2]); this.N.push(n[0], n[1], n[2]); this.C.push(c[0], c[1], c[2]); if (this.k > 3) this.C.push(c[3] ?? 1); const l = this.m[0], s = l < 0 ? 1 : SCALE[l]; this.U.push(u * s, w * s); if (this.k === 3) this.M.push(this.m[0], this.m[1], this.m[2], this.m[3]); return this.n++;
  }
  // corners counter-clockwise from outside; picture x from a to b, y from a to d, in metres unless uv is given
  quad(a, b, c, d, uv) { const n = norm(cross(sub(c, a), sub(d, b))), w = len(sub(b, a)), h = len(sub(d, a)), q = uv || [0, 0, w, 0, len(sub(c, d)), h, 0, h], i = this.v(a, n, q[0], q[1]); this.v(b, n, q[2], q[3]); this.v(c, n, q[4], q[5]); this.v(d, n, q[6], q[7]); this.I.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
  tri(a, b, c, uv = [0, 0, 1, 0, 0, 1]) { const n = norm(cross(sub(b, a), sub(c, a))), i = this.v(a, n, uv[0], uv[1]); this.v(b, n, uv[2], uv[3]); this.v(c, n, uv[4], uv[5]); this.I.push(i, i + 1, i + 2); return this; }
  box(x, y, z, w, h, d, ry = 0, skip = '') {
    const c = Math.cos(ry), s = Math.sin(ry), p = (a, b, e) => [x + a * w / 2 * c + e * d / 2 * s, y + b * h / 2, z - a * w / 2 * s + e * d / 2 * c], q = (n, ...k) => { if (!skip.includes(n)) this.quad(...k.map(k => p(...k))); };
    q('f', [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]); q('k', [1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]); q('r', [1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]); q('l', [-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]); q('t', [-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]); q('b', [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]); return this;
  }
  // square bar, w across and h along the up direction
  bar(a, b, w, h = w, up = [0, 1, 0], caps = false) { const t = norm(sub(b, a)); let s = cross(t, up); if (len(s) < 1e-3) s = cross(t, [1, 0, 0]); s = norm(s); const u = cross(s, t), p = (o, i, j) => add(add(o, s, i * w / 2), u, j * h / 2), L = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const [x, y] = L[i], [X, Y] = L[(i + 1) % 4]; this.quad(p(a, X, Y), p(a, x, y), p(b, x, y), p(b, X, Y)); } if (caps) { this.quad(...L.map(l => p(a, ...l))); this.quad(...L.slice().reverse().map(l => p(b, ...l))); } return this; }
  // round pipe through points; r a number or (i) => radius
  pipe(pts, r, s = 8) {
    let u = null, base = this.n; const n = pts.length, R = typeof r === 'function' ? r : () => r; let L = 0;
    for (let i = 0; i < n; i++) { const t = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])); if (!u) u = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; const b = norm(cross(t, u)); u = cross(b, t); if (i) L += len(sub(pts[i], pts[i - 1])); for (let j = 0; j <= s; j++) { const a = j / s * 6.2832, d = add([b[0] * Math.cos(a), b[1] * Math.cos(a), b[2] * Math.cos(a)], u, Math.sin(a)); this.v(add(pts[i], d, R(i)), d, a * R(i), L); if (i && j < s) { const k = base + i * (s + 1) + j; this.I.push(k, k + 1, k - s - 1, k + 1, k - s, k - s - 1); } } } return this;
  }
  // turned body round a vertical axis: [[radius, height]…]
  lathe(x, y, z, pts, s = 16) { const base = this.n; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nr = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; for (let j = 0; j <= s; j++) { const t = j / s * 6.2832, c = Math.cos(t), e = Math.sin(t); this.v([x + c * pts[i][0], y + pts[i][1], z + e * pts[i][0]], [c * nr, ny, e * nr], t * Math.max(.3, pts[i][0]), pts[i][1]); if (i && j < s) { const k = base + i * (s + 1) + j; this.I.push(k, k + 1, k - s - 1, k + 1, k - s, k - s - 1); } } } return this; }
  mesh(mat, shadow = true) { const g = new T.BufferGeometry(), a = (n, d, k) => g.setAttribute(n, new T.Float32BufferAttribute(d, k)); a('position', this.P, 3); a('normal', this.N, 3); a('color', this.C, this.k); a('uv', this.U, 2); if (this.k === 3) a('skin', this.M, 4); g.setIndex(this.I); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.position.set(...this.o); m.castShadow = shadow; m.receiveShadow = true; this.P = this.N = this.C = this.U = this.M = this.I = null; return m; }
}
// One lit material for steel, stone, plaster, wood: what it is stands in the vertices
let SOLID = null; export function solidMat(tex) {
  if (SOLID) return SOLID; const m = SOLID = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uW: { value: tex.wall }, uWN: { value: tex.wallN }, uNight: shared.uNight }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 skin; varying vec4 vS; varying vec2 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=skin; vT=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vS; varying vec2 vT; uniform mediump sampler2DArray uW,uWN; uniform float uNight;`).replace('#include <color_fragment>', `#include <color_fragment>
float ly=max(0.,floor(vS.x+.5)), on=step(-.5,vS.x); vec4 ta=texture(uW,vec3(vT,ly)), tn=texture(uWN,vec3(vT,ly)); diffuseColor.rgb*=mix(vec3(1.),ta.rgb*2.5*mix(.55,1.,tn.b),on);`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(vS.y,clamp(tn.a*vS.y,.05,1.),on);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vS.z;').replace('#include <normal_fragment_maps>', `if(on>.5){ vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vT),s1=dFdy(vT); vec3 a1=cross(q1,normal),a0=cross(normal,q0); vec3 tt=a1*s0.x+a0*s1.x, bb=a1*s0.y+a0*s1.y; float dt=max(dot(tt,tt),dot(bb,bb)); vec2 sl=(tn.rg-.5)*2.; if(dt>0.) normal=normalize(normal-(tt*sl.x+bb*sl.y)*inversesqrt(dt)*1.1); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vS.w*smoothstep(.05,.6,uNight);');
  }; return m;
}
let GLASS = null; export function glassMat() {
  if (GLASS) return GLASS; const m = GLASS = new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: 0, transparent: true, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.3 }); m.onBeforeCompile = s => { s.uniforms.uNight = shared.uNight; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*.16*smoothstep(.1,.7,uNight);'); }; return m;
}
export const lod = (near, far, at, d) => { const L = new T.LOD(); L.position.set(...at); for (const g of [near, far]) for (const m of g.children) m.position.sub(L.position); L.addLevel(near, 0); L.addLevel(far, d, .04); return L; };
export const group = (...m) => { const g = new T.Group(); for (const o of m) if (o) g.add(o); return g; };

// ---------- the place ----------
const E0 = [469, 51], EX = norm([150.5, 0, -7.3]), AX = [EX[0], EX[2]], AN = [-EX[2], EX[0]];    // the bridge's axis from the old town to Rike; AN points south
const DECK = [], LIFT = 1.15;    // the three pieces of the deck in the road network; the canopy's height above its first drawing
const bez = (P, t) => { const c = new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p)), false, 'centripetal'); return c.getPointAt(t); };
// The tubes: [x, height of the axis above ground 0, z], half width and half height along the way from the retaining wall to the mouth
// Plan after the outline in the open map (way 235147306): both start at the retaining wall under the edge of the road from Avlabari, none crosses it
const TUBES = [
  { pts: [[761, 408.2, -126], [750, 407.6, -112], [738, 407.4, -99], [722, 407.8, -85], [703, 408.8, -68]], w: [11.5, 9.6, 8, 7.8, 9.2], h: [7, 6.6, 6.4, 7, 8.6], n: 34, stairs: true },
  { pts: [[753, 408, -153.5], [736, 407.4, -147.5], [718, 407, -141], [700, 407.4, -136.5], [680, 408.4, -131.5]], w: [17, 17.5, 17, 15.5, 14], h: [7.4, 8, 8.2, 8.6, 9.4], n: 34 }];
// The edge of that road: [x, z] every few metres, 11 m from its middle
const EDGE = Array.from({ length: 25 }, (_, i) => { const s = -14 + i * 5; return [757 + .344 * s - .939 * 11, -179 + .939 * s + .344 * 11]; });
let ready = false;
// Before the city is built: the deck gets its true height (it crosses the embankment road and steps down to both quays) and the park's trees move out of the way of the tubes.
function site() {
  if (ready || !W.edges) return; ready = true; const pick = (id, a, b) => { const e = W.edges[id]; if (!e?.br || Math.hypot(e.P[0] - a, e.P[1] - b) > 3) return null; return e; };
  for (const [id, x, z] of [[71315, 543, 47], [71314, 584, 45], [71313, 620, 44], [71298, 523, 33], [71299, 543, 47], [71300, 603, 61], [71301, 584, 45]]) { const e = pick(id, x, z); if (e) { e.own = 1; if (e.c < 14) DECK.push(e); } }
  // the forecourt before the great mouth stays open: no lamp of the park paths on it
  for (const e of W.edges) if (e.c === 11 && e.P[0] > 660 && e.P[0] < 730 && e.P[1] > -110 && e.P[1] < -48) for (let j = 0; j < e.k; j++) if (Math.hypot(e.P[2 * j] - 694, e.P[2 * j + 1] + 59) < 22) { e.bare = 1; break; }
  // the park's trees step aside, out to where neither a tube nor the road is
  const t = W.t, R = rand(77), C = TUBES.flatMap(U => Array.from({ length: 21 }, (_, i) => { const p = bez(U.pts, i / 20), k = i / 5, j = Math.min(3, k | 0); return [p.x, p.z, U.w[j] + (U.w[j + 1] - U.w[j]) * (k - j) + 3.2]; })), free = (x, z) => C.every(p => Math.hypot(p[0] - x, p[1] - z) > p[2]) && Math.hypot(x - 692, z + 57) > 14 && (x - 757) * .939 - (z + 179) * .344 < -14.5;
  for (let i = 0; i < t.n; i++) { if (t.x[i] < 655 || t.x[i] > 775 || t.z[i] < -188 || t.z[i] > -45 || (t.x[i] - 757) * .939 - (t.z[i] + 179) * .344 > -9 || free(t.x[i], t.z[i])) continue; for (let n = 0; n < 60; n++) { const x = 672 + R() * 90, z = -188 + R() * 140; if (free(x, z)) { t.x[i] = x; t.z[i] = z; break; } } }
}
export const ids = ['peace', 'rike', 'cable'];
export const clear = { *[Symbol.iterator]() { site(); yield [44.808122, 41.692983, 16]; yield* [[766.6, 157.2], [486.7, 584.4], [720, -88]].map(([x, z]) => [44.8015 + x / (111320 * Math.cos(41.6934 * Math.PI / 180)), 41.6934 - z / 111060, 2]); } };

// ---------- the bridge ----------
const S0 = 36, S1 = 150.8, cY = spline([36, 46, 58, 74, 92, 110, 126, 140, 150.8], [414.4, 412.1, 410.6, 412.9, 415, 413.6, 410, 410.6, 412.6]), cE = spline([36, 42, 56, 74, 92, 112, 131, 144, 150.8], [414.1, 408.2, 403.7, 407.4, 409.2, 407.2, 402.5, 406.8, 412.3]), cW = spline([36, 38.5, 45, 56, 74, 92, 112, 131, 143, 148.5, 150.8], [.5, 3.4, 7, 9.5, 7.2, 6.2, 7, 9.3, 6.6, 3.2, .5]);
const at = (s, u, y) => [E0[0] + AX[0] * s + AN[0] * u, y, E0[1] + AX[1] * s + AN[1] * u];
// canopy: s along the bridge, v -1…1 across
const shell = (s, v) => { const a = v * 1.32, w = cW(s), k = Math.max(0, (Math.cos(a) - Math.cos(1.32)) / (1 - Math.cos(1.32))), e = cE(s) + LIFT; return at(s, Math.sin(a) / Math.sin(1.32) * w, e + (cY(s) + LIFT - e) * Math.pow(k, .92)); };
// The deck lies on the heights that the road network gives it, so the wheels touch what is seen; without the network (tools/look.mjs) on a curve like it
const deckH = s => { const x = E0[0] + AX[0] * s; for (const e of DECK) { const a = e.P[0], b = e.P[2 * e.k - 2]; if (x <= Math.max(a, b) + .01 && x >= Math.min(a, b) - .01) return deckY(e, (x - a) / (b - a) * e.L) - .105; } return (x < 469 ? 403.4 : x < 520 ? 403.4 + 2.2 * Math.sin((x - 469) / 51 * Math.PI / 2) : 405.6 - 3.1 * ((x - 520) / 100) ** 1.2 * (x > 520)) - .105; };
function bridge(tex, near) {
  const O = [544, 400, 47], B = new Shape(O), G = new Shape(O, 4), n = near ? 76 : 26, m = near ? 14 : 6, white = rgb(0xeef1f0), WH = [-1, .38, .15, .26], leds = [], V = [];
  for (let i = 0; i <= n; i++) { V[i] = []; for (let j = 0; j <= m; j++) V[i][j] = shell(S0 + (S1 - S0) * i / n, j / m * 2 - 1); }
  const R = rand(5), out = (i, j) => norm(sub(shell(S0 + (S1 - S0) * i / n, (j / m * 2 - 1) * 1.0001), at(S0 + (S1 - S0) * i / n, 0, cE(S0 + (S1 - S0) * i / n) + LIFT - 1)));
  // glass: every triangle its own pane, a finger's width apart, lifted off the net
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = V[i][j], b = V[i + 1][j], c = V[i + 1][j + 1], d = V[i][j + 1], alt = (i + j) & 1, o = out(i, j), g = (x, y, z) => { const q = [0, 1, 2].map(k => (x[k] + y[k] + z[k]) / 3), l = near ? .955 : 1, f = p => add(lerp3(q, p, l), o, near ? .14 : 0), k = .86 + R() * .22; G.as([.30 * k, .56 * k, .55 * k, near ? .5 + R() * .1 : .6]); G.tri(f(x), f(z), f(y)); };
    if (alt) { g(a, b, c); g(a, c, d); } else { g(a, b, d); g(b, c, d); }
    if (near || i % 2 === 0) { B.as(white, WH); const w = near ? .085 : .16, h = near ? .13 : .16; if (j) B.bar(a, b, w * .8, h, o); if (i) B.bar(a, d, w, h, o); if (near) alt ? B.bar(a, c, w * .8, h, o) : B.bar(b, d, w * .8, h, o); }
    if (near) { if (i && j) leds.push(...add(a, o, -.1)); }
  }
  // thick edge pipes sweep from tip to tip and close the mouths
  B.as(white, WH); const M = near ? 90 : 24; for (const v of [-1, 1]) B.pipe(Array.from({ length: M + 1 }, (_, i) => shell(S0 + (S1 - S0) * i / M, v)), near ? .24 : .26, near ? 10 : 5); if (near) for (const s of [S0, S1]) B.pipe(Array.from({ length: 9 }, (_, i) => shell(s, i / 4 - 1)), .22, 8);
  // four leaning columns under each of the four corners
  for (const s of [56, 131]) for (const v of [-1, 1]) { const foot = at(s, v * 9.7, 0), y = W.h(foot[0], foot[2]); foot[1] = y - .3; B.as(white, WH); for (const d of [-7.5, -2.6, 2.6, 7.5]) { const top = shell(s + d, v * .985), f = add(foot, [AX[0] * d * .09, 0, AX[1] * d * .09]); B.pipe([f, lerp3(f, top, .35), lerp3(f, top, .7), top], near ? i => [.17, .24, .23, .14][i] : .2, near ? 10 : 5); } if (near) { B.as(rgb(0xb9b7b0), stone('concrete')).lathe(foot[0], y - .6, foot[2], [[1.75, 0], [1.75, .85], [1.6, .98], [.01, 1]], 20); B.as(rgb(0x9aa0a0), [-1, .4, .8, 0]).lathe(foot[0], y + .38, foot[2], [[.95, 0], [.95, .07], [.3, .1]], 18); } }
  // deck
  const D0 = 0, D1 = 151, q = near ? 1.6 : 7.5, nd = Math.round((D1 - D0) / q), hw = 3.2, st = [-1, .5, .1, 0];
  const slab = rgb(0xa9a7a0), band = rgb(0x6f6d69), stoneL = stone('ashlar', .9), top = s => deckH(s) + .105;
  for (let i = 0; i < nd; i++) {
    const s = D0 + (D1 - D0) * i / nd, e = D0 + (D1 - D0) * (i + 1) / nd, a = top(s), b = top(e), belly = z => .5 + .55 * Math.max(0, 1 - ((z - 92) / 40) ** 2);
    if (near) for (let k = 0; k < 4; k++) { const u0 = -hw + k * hw / 2, u1 = u0 + hw / 2 - .012, dk = i % 4 === 3 ? band : slab, r = .9 + R() * .2; B.as(dk.map(c => c * r), stoneL).quad(at(s, u1, a), at(e - .012, u1, b), at(e - .012, u0, b), at(s, u0, a)); } else B.as(slab, stoneL).quad(at(s, hw, a), at(e, hw, b), at(e, -hw, b), at(s, -hw, a));
    B.as([.03, .03, .03], st).quad(at(s, hw, a - .02), at(e, hw, b - .02), at(e, -hw, b - .02), at(s, -hw, a - .02));
    B.as(rgb(0xdfe3e2), [-1, .4, .2, 0]); for (const v of [-1, 1]) { const o = v * (hw + .06), f = v * 1.5, p = (z, u, y) => at(z, u, y), F = (...k) => v > 0 ? B.quad(...k) : B.quad(k[1], k[0], k[3], k[2]); F(p(s, o, a - .42), p(e, o, b - .42), p(e, o, b + .06), p(s, o, a + .06)); F(p(s, f, a - belly(s) - .3), p(e, f, b - belly(e) - .3), p(e, o, b - .42), p(s, o, a - .42)); }
    B.quad(at(s, -1.5, a - belly(s) - .3), at(e, -1.5, b - belly(e) - .3), at(e, 1.5, b - belly(e) - .3), at(s, 1.5, a - belly(s) - .3));
    if (s < 5) continue;                                                    // the first metres lie on the street
    const open = near && (s > 67 && s < 72 || s > 114.5 && s < 119.5);                                      // stairs leave here
    if (open) continue; for (const v of [-1, 1]) {
      const u = v * (hw - .06); G.as([.45, .66, .64, .3]).quad(at(s + .03, u, a + .08), at(e - .03, u, b + .08), at(e - .03, u, b + 1.08), at(s + .03, u, a + 1.08));
      B.as(rgb(0xc9cdcc), [-1, .28, .9, 0]); if (near) { B.bar(at(s, u, a - .05), at(s, u, a + 1.12), .045, .07); B.bar(at(s, u, a + 1.13), at(e, u, b + 1.13), .06, .05); B.as([1, .93, .8], [-1, .5, 0, 3.2]).bar(at(s, u - v * .03, a + 1.09), at(e, u - v * .03, b + 1.09), .02, .02).as([.55, .8, 1], [-1, .5, 0, 1.6]).bar(at(s, u - v * .05, a + .04), at(e, u - v * .05, b + .04), .03, .03); leds.push(...at(s, u, a + 1.1)); }
    }
  }
  // hangers carry the deck from the edge pipes
  if (near) { B.as(rgb(0xd5dad9), [-1, .3, .7, 0]); for (let s = 64; s < 124; s += 3.2) for (const v of [-1, 1]) { const e = shell(s, v); B.bar(at(s, v * (hw + .06), deckH(s)), e, .035); } }
  // piers beside the embankment road; over the river it swings free from quay to quay
  B.as(rgb(0xb4b1a8), stone('concrete')); for (const s of [28, 53.5]) for (const v of [-1, 1]) { const p = at(s, v * 1.7, 0), g = W.h(p[0], p[2]) - .5; B.lathe(p[0], g, p[2], [[.42, 0], [.42, deckH(s) - g - .7]], near ? 16 : 6); }
  // stairs down to the quays
  if (near) for (const [x0, z0, x1, z1] of [[543, 47, 523, 33], [543, 47, 524, 63], [584, 45, 603, 61], [584, 45, 603, 27]]) {
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, across = Math.abs(dx * AN[0] + dz * AN[1]), lead = 3.25 / across, yT = deckH(((x0 - 469) + dx * lead) * 1.001) + .1, yB = W.h(x1, z1) + .02, ns = Math.round((yT - yB) / .165), run = (L - lead) / ns, ry = Math.atan2(-dz, dx), P = (d, u, y) => [x0 + dx * d - dz * u, y, z0 + dz * d + dx * u];
    for (let i = 0; i < ns; i++) { const y = yT - (i + 1) * (yT - yB) / ns, d = lead + (i + .5) * run, c = P(d, 0, y - .045); B.as(rgb(i % 9 === 8 ? 0x8a8882 : 0xaeaca5), stoneL).box(c[0], c[1], c[2], run + .05, .09, 2.3, ry); B.as(rgb(0x4c4f4e), [-1, .6, .2, 0]).box(...P(d - run / 2 + .02, 0, y + .06), .02, .15, 2.2, ry); }
    for (const v of [-1, 1]) { const u = v * 1.2; B.as(rgb(0xe3e6e5), [-1, .4, .2, 0]).bar(P(lead - .2, u, yT - .2), P(L, u, yB - .1), .1, .42); const N = Math.round((L - lead) / 1.35); for (let i = 0; i < N; i++) { const a = lead + (L - lead) * i / N, b = lead + (L - lead) * (i + 1) / N, h = d => yT + (yB - yT) * (d - lead) / (L - lead); G.as([.45, .66, .64, .3]).quad(P(a + .04, u, h(a) + .1), P(b - .04, u, h(b) + .1), P(b - .04, u, h(b) + 1.05), P(a + .04, u, h(a) + 1.05)); B.as(rgb(0xc9cdcc), [-1, .28, .9, 0]).bar(P(a, u, h(a) - .1), P(a, u, h(a) + 1.1), .045).bar(P(a, u, h(a) + 1.1), P(b, u, h(b) + 1.1), .06, .05); B.as([1, .93, .8], [-1, .5, 0, 3]).bar(P(a, u, h(a) + 1.06), P(b, u, h(b) + 1.06), .02); } B.as(rgb(0xc9cdcc), [-1, .28, .9, 0]).bar(P(L, u, yB - .1), P(L, u, yB + 1.1), .045); }
  }
  const g = G.mesh(glassMat(), false); g.receiveShadow = false; g.renderOrder = 3; return { g: group(B.mesh(solidMat(tex)), g), leds };
}
// The net of lights: each node winks on its own while slow waves run over the glass
function lights(P) {
  const g = new T.BufferGeometry(), O = [544, 408, 47], n = P.length / 3, Q = new Float32Array(P.length), S = new Float32Array(n), R = rand(77); for (let i = 0; i < n; i++) { Q[3 * i] = P[3 * i] - O[0]; Q[3 * i + 1] = P[3 * i + 1] - O[1]; Q[3 * i + 2] = P[3 * i + 2] - O[2]; S[i] = R(); } g.setAttribute('position', new T.BufferAttribute(Q, 3)); g.setAttribute('seed', new T.BufferAttribute(S, 1)); g.computeBoundingSphere();
  const m = new T.ShaderMaterial({ uniforms: { uNight: shared.uNight, uTime: shared.uTime, uH: { value: 700 } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: 'attribute float seed; uniform float uTime,uNight,uH; varying float k; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float d=-p.z, w=.5+.5*sin(position.x*.11-uTime*1.1+seed*.8), t=.5+.5*sin(uTime*(2.+5.*seed)+seed*60.); float px=.24*uH*projectionMatrix[1][1]/d; gl_PointSize=clamp(px,2.2,30.); k=uNight*(.35+1.3*w*t)*min(1.,.5+px*.4)*exp(-d*.0004); if(uNight<.1) gl_Position=vec4(0.,0.,-2.,1.); }',
    fragmentShader: 'varying float k; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; gl_FragColor=vec4(vec3(.82,.93,1.)*k*(pow(1.-r,3.)*3.2+smoothstep(.25,0.,r)*2.5),0.); }' });
  const p = new T.Points(g, m); p.position.set(...O); p.renderOrder = 5; p.onBeforeRender = r => { m.uniforms.uH.value = r.domElement.height / 2; }; return p;
}

// ---------- concert hall and exhibition centre ----------
function panels() {
  const S = 512, N = 4, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), R = rand(31), q = S / N; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = i * q, y = j * q, t = (A, k) => { const v = 196 + k * 34; g.fillStyle = `rgb(${v - 4},${v},${v + 1})`; g.beginPath(); A.forEach(p => g.lineTo(x + p[0] * q, y + p[1] * q)); g.fill(); }; t([[0, 0], [1, 0], [0, 1]], R() - .5); t([[1, 0], [1, 1], [0, 1]], R() - .5); }
  for (let i = 0; i < 260; i++) { const x = R() * S, y = R() * S, l = 20 + R() * 90; const k = g.createLinearGradient(0, y, 0, y + l); k.addColorStop(0, 'rgba(90,88,80,.10)'); k.addColorStop(1, 'rgba(90,88,80,0)'); g.fillStyle = k; g.fillRect(x, y, 1 + R() * 5, l); }
  g.strokeStyle = 'rgba(38,42,44,.9)'; g.lineWidth = 2.6; for (let i = 0; i <= N; i++) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, S); g.moveTo(0, i * q); g.lineTo(S, i * q); g.stroke(); } g.lineWidth = 1.8; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { g.beginPath(); g.moveTo((i + 1) * q, j * q); g.lineTo(i * q, (j + 1) * q); g.stroke(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function section(U, t) {      // ring frame at t: centre, side, up, tangent, half sizes
  U.c ||= new T.CatmullRomCurve3(U.pts.map(p => new T.Vector3(...p)), false, 'centripetal'); const p = U.c.getPointAt(t), d = U.c.getTangentAt(t), l = Math.hypot(d.x, d.z), f = [d.x / l, 0, d.z / l], T4 = [0, .25, .5, .75, 1]; U.sw ||= spline(T4, U.w); U.sh ||= spline(T4, U.h); return { o: [p.x, p.y, p.z], f, s: [-f[2], 0, f[0]], a: U.sw(t), b: U.sh(t) };
}
// point of the tube: t along, v 0…1 round (from the bottom), k size factor. The mouth leans: its brow hangs forward.
function hull(U, t, v, k = 1) { const q = section(U, t), a = v * 6.28319 - Math.PI / 2, x = Math.cos(a) * q.a * k, y = Math.sin(a) * q.b * k, m = Math.max(0, (t - .72) / .28), lean = y * .42 * m * m; return [q.o[0] + q.s[0] * x + q.f[0] * lean, q.o[1] + y, q.o[2] + q.s[2] * x + q.f[2] * lean]; }
function halls(tex) {
  const O = [745, 405, -135], K = new Shape(O), B = new Shape(O), G = new Shape(O, 4), m = 28, near = group(), white = rgb(0xdfe2df), WH = [-1, .5, .1, .22], conc = stone('concrete');
  K.as([1, 1, 1]);
  for (const U of TUBES) {
    const n = U.n; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = hull(U, i / n, j / m), b = hull(U, (i + 1) / n, j / m), c = hull(U, (i + 1) / n, (j + 1) / m), d = hull(U, i / n, (j + 1) / m), u = i / 4, v = j / 4, q = .25; K.tri(a, d, b, [u, v, u, v + q, u + q, v]); K.tri(b, d, c, [u + q, v, u, v + q, u + q, v + q]); }
    // the mouth's concrete lip: a broad band, turned inwards
    const L = 56; B.as(rgb(0xc3c2bb), conc); for (let j = 0; j < L; j++) { const v0 = j / L, v1 = (j + 1) / L, ring = [[1, 1.012], [1.013, 1.03], [1.016, 1.0], [1.013, .955], [.985, .94], [.965, .955]]; for (let k = 0; k < ring.length - 1; k++) { const r = (g, v) => { const [t, s] = ring[g], p = hull(U, Math.min(1, t), v, s); if (t > 1) { const f = section(U, 1).f; return add(p, f, (t - 1) * 62); } return p; }; B.quad(r(k, v0), r(k, v1), r(k + 1, v1), r(k + 1, v0)); } }
    // inside: white triangular steel net before dark panels, back to the glass wall
    const tb = .8, ni = 11, mj = 36, skin = (i, j, k) => hull(U, 1 - (1 - tb) * i / ni, j / mj, k); for (let i = 0; i < ni; i++) for (let j = 0; j < mj; j++) { const v = j / mj, low = v < .12 || v >= .88; const a = skin(i, j, .955), b = skin(i + 1, j, .955), c = skin(i + 1, j + 1, .955), d = skin(i, j + 1, .955); if (low || (v > .73 && v < .88)) B.as(rgb(0xd9d8d2), stone('plaster')).quad(a, b, c, d); else { B.as([.085, .11, .11], [-1, .35, .2, .25]).quad(a, b, c, d); const o = norm(sub(section(U, .9).o, a)), e = p => add(p, o, .16); B.as(white, WH).bar(e(a), e(b), .11, .26, o).bar(e(a), e(d), .13, .3, o); (i + j) & 1 ? B.bar(e(a), e(c), .11, .24, o) : B.bar(e(b), e(d), .11, .24, o); } }
    // glass wall with mullions, doors, warm light behind
    const back = section(U, tb), fl = back.o[1] - back.b * .52, P = (x, y, z = 0) => [back.o[0] + back.s[0] * x + back.f[0] * z, y, back.o[2] + back.s[2] * x + back.f[2] * z], half = y => back.a * .95 * Math.sqrt(Math.max(0, 1 - ((y - back.o[1]) / back.b / .95) ** 2)), yT = back.o[1] + back.b * .94;
    for (let i = 0; i < 12; i++) { const y0 = fl + (yT - fl) * i / 12, y1 = fl + (yT - fl) * (i + 1) / 12, h0 = half(y0), h1 = half(y1); B.as(i < 5 ? [.1, .06, .025] : [.07, .055, .035], [-1, .08, .4, i < 5 ? 1.6 : .8]); B.quad(P(h0, y0, -.05), P(-h0, y0, -.05), P(-h1, y1, -.05), P(h1, y1, -.05)); }
    for (let x = -Math.floor(back.a / 1.4) * 1.4; x < back.a; x += 1.4) { const y = back.o[1] + back.b * .94 * Math.sqrt(Math.max(0, 1 - (x / back.a / .95) ** 2)); if (y > fl + .5) { B.as(rgb(0x5a6163), [-1, .4, .6, 0]).bar(P(x, fl, .05), P(x, y, .05), .08, .2, back.f); if (y > fl + 5) B.as([1, .78, .5], [-1, .9, 0, 2.2]).box(...P(x + .7, fl + 3.4, .02), .9, .1, .05, Math.atan2(back.f[0], back.f[2])); } } for (const y of [3, 6, 9]) if (fl + y < yT) { const h = half(fl + y); B.as(rgb(0x5a6163), [-1, .4, .6, 0]).bar(P(-h, fl + y, .05), P(h, fl + y, .05), .1, .16); }
    for (let k = -2; k < 2; k++) { const x = k * 1.7 + .85; B.as(rgb(0xb8c0c2), [-1, .3, .8, 0]).bar(P(x - .8, fl, .16), P(x - .8, fl + 2.7, .16), .09).bar(P(x + .8, fl, .16), P(x + .8, fl + 2.7, .16), .09).bar(P(x - .8, fl + 2.7, .16), P(x + .8, fl + 2.7, .16), .1); B.as([.24, .42, .5], [-1, .1, .3, 1.1]).quad(P(x + .76, fl + .05, .14), P(x - .76, fl + .05, .14), P(x - .76, fl + 2.65, .14), P(x + .76, fl + 2.65, .14)); B.as(rgb(0xd8dcdd), [-1, .2, 1, 0]).bar(P(x + .55, fl + .9, .24), P(x + .55, fl + 1.5, .24), .04); }
    // floor inside and the stairs that pour out of the mouth
    const mo = section(U, 1), my = mo.o[1] - mo.b, gp = [mo.o[0] + mo.f[0] * 6, mo.o[2] + mo.f[2] * 6], g0 = W.h(...gp), fw = back.a * .8, dist = Math.hypot(mo.o[0] - back.o[0], mo.o[2] - back.o[2]), F = (d, u, y) => [back.o[0] + (mo.o[0] - back.o[0]) / dist * d - (mo.o[2] - back.o[2]) / dist * u, y, back.o[2] + (mo.o[2] - back.o[2]) / dist * d + (mo.o[0] - back.o[0]) / dist * u], ry = Math.atan2(mo.o[0] - back.o[0], mo.o[2] - back.o[2]);
    const tread = rgb(0xcfc8b9), ts = stone('ashlar', .95); B.as(tread, ts).quad(F(3.2, fw, fl), F(3.2, -fw, fl), F(-.2, -fw, fl), F(-.2, fw, fl));
    if (U.stairs) {
      const land = fl - (fl - g0) * .45, n1 = Math.round((fl - land) / .16), n2 = Math.round((land - g0) / .16), d1 = 3.2 + n1 * .36, d2 = d1 + 2.6;
      const flight = (d, n, y0, y1, w0, w1) => { for (let i = 0; i < n; i++) { const y = y0 - (i + 1) * (y0 - y1) / n, w = w0 + (w1 - w0) * i / n, c = F(d + (i + .5) * .36, 0, y - .5); B.as(tread.map(c => c * (.92 + (i * 7 % 5) * .03)), ts).box(c[0], c[1], c[2], w * 2, 1, .38, ry, 'kb'); B.as([.05, .048, .045], [-1, .9, 0, 0]).box(...F(d + (i + 1) * .36 + .004, 0, y - .075), w * 2, .025, .01, ry, 'kbtlr'); } };
      flight(3.2, n1, fl, land, fw, fw * .95); B.as(tread, ts).box(...F((d1 + d2) / 2, -.0, land - .5), fw * 1.9, 1, d2 - d1 + .1, ry); flight(d2, n2, land, g0 + .03, fw * .95, fw * .95);
      for (const v of [-1, 1]) { const u = v * (fw * .95 + .35); B.as(rgb(0xc9c7bf), conc).bar(F(3, u, fl - .25), F(d1, u, land - .1), .55, 1.3).bar(F(d1, u, land - .1), F(d2, u, land - .1), .55, 1.3).bar(F(d2, u, land - .1), F(d2 + n2 * .36, u, g0 - .2), .55, 1.3, [0, 1, 0], true); }
    } else {                                                                 // the theatre looks at the old town through its great window; a stage-high plinth under it
      B.as(rgb(0xcdcbc3), conc).box(...F(dist * .5, 0, fl - .4), fw * 1.9, .8, dist * .95, ry); for (const v of [-1, 1]) { B.as(rgb(0xc9cdcc), [-1, .3, .9, 0]); for (let d = 1; d < dist; d += 1.5) B.bar(F(d, v * fw * .9, fl), F(d, v * fw * .9, fl + 1.1), .05); B.bar(F(1, v * fw * .9, fl + 1.1), F(dist - 1, v * fw * .9, fl + 1.1), .06); } B.bar(F(dist - 1, -fw * .9, fl + 1.1), F(dist - 1, fw * .9, fl + 1.1), .06); G.as([.45, .6, .62, .3]).quad(F(dist - 1, -fw * .9, fl), F(dist - 1, fw * .9, fl), F(dist - 1, fw * .9, fl + 1.05), F(dist - 1, -fw * .9, fl + 1.05));
    }
    // concrete saddles under the belly
    for (const t of [.3, .55, .8, .95]) { const q = section(U, t), y = q.o[1] - q.b * .8, g = W.h(q.o[0], q.o[2]); if (y > g - .2) B.as(rgb(0xb0aea6), conc).box(q.o[0], (y + g) / 2 - .4, q.o[2], q.a * 1.1, y - g + 1.4, 1.1, Math.atan2(q.f[0], q.f[2])); }
  }
  // the retaining wall the two are joined to, with its cornice and buttresses
  const wall = (F, fine) => { for (let i = 0; i + 1 < EDGE.length; i++) { const [ax, az] = EDGE[i], [bx, bz] = EDGE[i + 1], mx = (ax + bx) / 2, mz = (az + bz) / 2, top = Math.max(W.h(ax + 2, az - .7), W.h(bx + 2, bz - .7), W.h(mx, mz)) + .12, low = Math.min(W.h(mx - 7, mz + 2.6), W.h(mx - 3, mz + 1)) - 1.5, ry = Math.atan2(bx - ax, bz - az); if (top - low < 2) continue;
    F.as(rgb(0xb7ae9c), stone('rough')).box(mx, (low + top) / 2, mz, 1, top - low, 5.04, ry); F.as(rgb(0xc9c2b2), stone('ashlar')).box(mx, top + .1, mz, 1.3, .24, 5.04, ry); if (!fine) { F.box(mx, top + .6, mz, .3, .9, 5.04, ry); continue; } F.box(mx, top + 1.02, mz, .42, .18, 5.04, ry); F.box(ax, top + .6, az, .5, .95, .5, ry); F.as(rgb(0xd2cbbb), stone('concrete')); for (let k = 1; k < 9; k++) F.lathe(ax + (bx - ax) * k / 9, top + .2, az + (bz - az) * k / 9, [[.11, 0], [.13, .1], [.08, .26], [.13, .46], [.11, .74]], 6); F.as(rgb(0xada491), stone('rough')).box(ax - .55, (low + top) / 2, az + .2, .7, top - low, 1, ry); } }; wall(B, true);
  // forecourt before the entrance: granite slabs on the ground, benches of white stone, lamps
  const R = rand(12), mo = section(TUBES[0], 1); for (let i = -12; i < 12; i++) for (let j = 0; j < 14; j++) { const s = 1.15, x = i * s, z = 2 + j * s, r = Math.hypot(x, z - 7) / 13; if (r > 1 || (Math.abs(x) < 7.4 && z < 2.4)) continue; const p = (u, v) => { const X = mo.o[0] + mo.s[0] * u + mo.f[0] * v, Z = mo.o[2] + mo.s[2] * u + mo.f[2] * v; return [X, W.h(X, Z) + .07, Z]; }, k = .85 + R() * .22, g = .012; B.as(rgb(0x9b9890, k), stone('ashlar')).quad(p(x + s - g, z + s - g), p(x + g, z + s - g), p(x + g, z + g), p(x + s - g, z + g)); }
  for (const [u, v] of [[-10.5, 9], [-9.5, 12.5], [10.5, 8], [9.6, 12]]) { const x = mo.o[0] + mo.s[0] * u + mo.f[0] * v, z = mo.o[2] + mo.s[2] * u + mo.f[2] * v, y = W.h(x, z); B.as(rgb(0xd8d2c4), stone('ashlar')).box(x, y + .3, z, 1.9, .34, .6, u).box(x, y + .1, z, 1.5, .3, .45, u); }
  const lamps = [[mo.o[0] - 11, mo.o[2] + 13], [mo.o[0] + 8, mo.o[2] + 15], [664, -117], [661, -144]]; for (const [x, z] of lamps) { const y = W.h(x, z); B.as(rgb(0x9da3a4), [-1, .4, .7, 0]).lathe(x, y, z, [[.11, 0], [.07, .4], [.05, 4.6]], 10).as(rgb(0x3d4244), [-1, .5, .5, 0]).lathe(x, y + 4.6, z, [[.05, 0], [.12, .05], [.55, .22], [.56, .27], [.01, .3]], 20).as([1, .9, .7], [-1, .5, 0, 5]).lathe(x, y + 4.62, z, [[.01, .02], [.2, .03], [.42, .14]], 16); }
  near.add(B.mesh(solidMat(tex)), G.mesh(glassMat(), false));
  const map = panels(), pm = new T.MeshStandardMaterial({ map, color: 0xdfe4e3, roughness: .32, metalness: .38, side: T.DoubleSide, envMapIntensity: 1.1 }); const skin = K.mesh((K.k = 3, pm)); skin.geometry.deleteAttribute('skin'); skin.geometry.deleteAttribute('color');
  // from afar: lip, dark throat, wall
  const F = new Shape(O); for (const U of TUBES) { F.as(rgb(0xd3d3cd), PAINT); for (let j = 0; j < 24; j++) { const a = j / 24, b = (j + 1) / 24; F.quad(hull(U, 1, a, 1.02), hull(U, 1, b, 1.02), hull(U, 1, b, .94), hull(U, 1, a, .94)); } for (let i = 0; i < 5; i++) for (let j = 0; j < 20; j++) { const t = i => 1 - .04 * i; F.as(j % 2 ? [.12, .14, .14] : [.45, .47, .46], [-1, .5, .1, .25]).quad(hull(U, t(i), j / 20, .95), hull(U, t(i), (j + 1) / 20, .95), hull(U, t(i + 1), (j + 1) / 20, .95), hull(U, t(i + 1), j / 20, .95)); } const q = section(U, .8); F.as([.06, .08, .085], [-1, .15, .4, .4]); for (let j = 0; j < 20; j++) F.tri(q.o, hull(U, .8, j / 20, .96), hull(U, .8, (j + 1) / 20, .96)); }
  wall(F, false); return { near, far: group(F.mesh(solidMat(tex))), skin };
}

// ---------- the cable car ----------
const LINE = [[771.3, 156.2, 6.2], [758.5, 175.5, 9.5], [728.7, 220.2, 25], [487.3, 576.5, 15], [474.7, 594.9, 6.4]];     // real pylons: x, z, rope above ground
function cable(tex) {
  const O = [700, 400, 250], B = new Shape(O), G = new Shape(O, 4), P = LINE.map(([x, z, h]) => [x, W.h(x, z) + h, z]), dir = norm([P[4][0] - P[0][0], 0, P[4][2] - P[0][2]]), side = [-dir[2], 0, dir[0]], gauge = 2.6, steel = rgb(0xe4e7e6), S = [-1, .4, .3, 0], path = [];
  // one rope, up on one side and down on the other
  for (let i = 0; i < 4; i++) { const a = P[i], b = P[i + 1], l = len(sub(b, a)), sag = l * l * 6.2e-5, n = Math.max(2, Math.ceil(l / 14)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, p = lerp3(a, b, t); p[1] -= 4 * sag * t * (1 - t); path.push(p); } }
  B.as([.05, .05, .05], [-1, .5, .6, 0]); for (const v of [-1, 1]) B.pipe(path.map(p => add(p, side, v * gauge)), .032, 4); const A = [0]; for (let i = 1; i < path.length; i++) A[i] = A[i - 1] + len(sub(path[i], path[i - 1])); const L = A.at(-1);
  const on = d => { let i = 1; while (i < path.length - 1 && A[i] < d) i++; return lerp3(path[i - 1], path[i], (d - A[i - 1]) / (A[i] - A[i - 1])); };
  for (const p of P.slice(1, 4)) { const g = W.h(p[0], p[2]), h = p[1] - g; B.as(rgb(0xb5b2aa), stone('concrete')).lathe(p[0], g - 1, p[2], [[1.5, 0], [1.5, 1.5], [1.35, 1.6], [.01, 1.62]], 20).as(steel, S).lathe(p[0], g + .5, p[2], [[.72, 0], [.72, .1], [.55, .14], [.36, h - .3], [.01, h - .3]], 20); const t = add(p, [0, 1.05, 0]); B.bar(add(t, side, -3.3), add(t, side, 3.3), .42, .5, [0, 1, 0], true); B.bar(add(t, side, -2), add(p, [0, -1.4, 0]), .2).bar(add(t, side, 2), add(p, [0, -1.4, 0]), .2);
    for (const v of [-1, 1]) { const q = add(p, side, v * gauge); B.as(steel, S).bar(add(add(q, dir, -2), [0, -.2, 0]), add(add(q, dir, 2), [0, -.2, 0]), .1, .16).bar(add(q, [0, 1.05, 0]), add(q, [0, -.2, 0]), .18).bar(add(add(q, side, v * .9), [0, .35, 0]), add(add(q, side, v * .9), dir, 1.6).map((c, i) => i === 1 ? c + .35 : c), .5, .04); B.as([.04, .04, .04], [-1, .8, 0, 0]); for (let k = -4; k < 4; k++) { const c = add(add(q, dir, .25 + k * .5), [0, -.2, 0]); B.pipe([add(c, side, -.05), add(c, side, .05)], .16, 10).pipe([add(c, side, -.06), add(c, side, .06)], .05, 6); } } B.as(steel, S); for (let y = .8; y < h - 1; y += .5) B.bar(add([p[0], g + y, p[2]], add([0, 0, 0], dir, .62)), add(add([p[0], g + y, p[2]], dir, .62), side, .4), .03); for (const u of [0, .4]) B.bar(add(add([p[0], g + .6, p[2]], dir, .62), side, u), add(add([p[0], g + h - .8, p[2]], dir, .62), side, u), .04); }
  // stations: a platform, a ring of white posts, glass, a shell roof open towards the rope, the great wheel
  for (const [p, d, w, l] of [[P[0], dir, 9.2, 19], [P[4], dir.map(c => -c), 8, 14]]) {
    const g = W.h(p[0], p[2]), s = [-d[2], 0, d[0]], ry = Math.atan2(d[0], d[2]), at = (u, y, v) => [p[0] + s[0] * u + d[0] * v, g + y, p[2] + s[2] * u + d[2] * v], v0 = -l * .62, v1 = l * .38; let low = 0; for (const [u, v] of [[-w, v0], [w, v0], [-w, v1], [w, v1]]) { const q = at(u, 0, v); low = Math.min(low, W.h(q[0], q[2]) - g); }
    const mid = (v0 + v1) / 2; B.as(rgb(0xb9b4a8), stone('ashlar')).box(...at(0, (low + .1) / 2 - .4, mid), w * 2, .9 - low, l, ry); B.as(rgb(0x8f8c86), stone('ashlar')).box(...at(0, .12, mid), w * 2 - .5, .04, l - .5, ry);
    const roof = (a, v) => { const k = a * 1.0, e = (v - v0) / (v1 - v0); return at(k * (w + .9), 5.6 + 2.8 * (1 - a * a) + e * 1.9 - .5 * Math.sin(e * 3.14), v0 - .8 + (v1 - v0 + 2.6 - 1.6 * a * a) * e); }; B.as(rgb(0xe9ebe9), [-1, .4, .15, .06]); const nu = 14, nv = 8; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = (i / nu) * 2 - 1, b = ((i + 1) / nu) * 2 - 1, y0 = v0 + (v1 - v0) * j / nv, y1 = v0 + (v1 - v0) * (j + 1) / nv; B.quad(roof(a, y0), roof(a, y1), roof(b, y1), roof(b, y0)); const dn = q => [q[0], q[1] - .32, q[2]]; B.quad(dn(roof(b, y0)), dn(roof(b, y1)), dn(roof(a, y1)), dn(roof(a, y0))); if (!i) B.quad(dn(roof(a, y0)), dn(roof(a, y1)), roof(a, y1), roof(a, y0)); if (i === nu - 1) B.quad(roof(b, y0), roof(b, y1), dn(roof(b, y1)), dn(roof(b, y0))); if (!j) B.quad(dn(roof(b, y0)), dn(roof(a, y0)), roof(a, y0), roof(b, y0)); if (j === nv - 1) B.quad(dn(roof(a, y1)), dn(roof(b, y1)), roof(b, y1), roof(a, y1)); }
    for (let i = 0; i <= 5; i++) for (const u of [-1, 1]) { const v = v0 + .6 + (l - 1.2) * i / 5, q = roof(u * .93, v); B.as(steel, S).pipe([at(u * (w - .5), .1, v), [q[0], q[1] - .3, q[2]]], .13, 10); if (i < 5) { const e = v0 + .6 + (l - 1.2) * (i + 1) / 5, z = 3.4; B.as(rgb(0x596063), [-1, .4, .6, 0]).bar(at(u * (w - .5), z, v), at(u * (w - .5), z, e), .08).bar(at(u * (w - .5), .2, v), at(u * (w - .5), .2, e), .08).bar(at(u * (w - .5), .2, (v + e) / 2), at(u * (w - .5), z, (v + e) / 2), .06); G.as([.3, .45, .46, .42]).quad(at(u * (w - .5), .2, v), at(u * (w - .5), .2, e), at(u * (w - .5), z, e), at(u * (w - .5), z, v)); } }
    B.as(rgb(0xc33b30), [-1, .45, .1, 0]).box(...at(0, 1.6, v0 + .5), 4.4, 3, .16, ry).as([.7, .8, .82], [-1, .1, .3, 1.4]).box(...at(-1.1, 1.75, v0 + .4), 1.7, 1.5, .1, ry).box(...at(1.1, 1.75, v0 + .4), 1.7, 1.5, .1, ry); const c = [p[0], p[1] + .1, p[2]]; B.as(rgb(0x8c9294), [-1, .4, .7, 0]); const W0 = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832; W0.push(add(add(c, s, Math.cos(a) * gauge), d, Math.sin(a) * gauge)); } B.pipe(W0, .12, 6); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; B.bar(c, add(add(c, s, Math.cos(a) * gauge), d, Math.sin(a) * gauge), .12, .16); } B.pipe([[c[0], g, c[2]], add(c, [0, .9, 0])], .45, 14); B.as([1, .93, .8], [-1, .6, 0, 4]); for (let i = 0; i < 4; i++) B.box(...at((i % 2 ? 1 : -1) * w * .5, 5.75, v0 + 3 + (i >> 1) * 6), 1.6, .06, .25, ry);
  }
  // cabins: smooth eight-seaters, mostly window
  const c = new Shape([0, 0, 0]), q = new Shape([0, 0, 0], 4), prof = [[.62, -3.15], [.86, -3.02], [.97, -2.7], [1.02, -2.2], [1.0, -1.6], [.9, -1.1], [.7, -.85], [.3, -.76]], sq = (r, a) => { const C = Math.cos(a), D = Math.sin(a), k = Math.pow(Math.pow(Math.abs(C), 4) + Math.pow(Math.abs(D), 4), -.25); return [C * k * r, D * k * r * 1.12]; }, N = 24;
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < N; j++) { const a = j / N * 6.2832, b = (j + 1) / N * 6.2832, [r, y] = prof[i], [R, Y] = prof[i + 1], p = (r, y, a) => { const e = sq(r, a); return [e[0], y, e[1]]; }, k = [p(r, y, b), p(r, y, a), p(R, Y, a), p(R, Y, b)], pillar = j % 6 === 2 || j % 6 === 3; if (i > 1 && i < 5 && !(pillar && j % 6 === 3 && 0)) { q.as([.1, .17, .19, .62]).quad(...k); if (pillar) c.as(rgb(0xe8eaea), [-1, .3, .2, 0]).bar(p(r * 1.005, y, a + (j % 6 === 2 ? .26 : 0)), p(R * 1.005, Y, a + (j % 6 === 2 ? .26 : 0)), .07, .05); } else c.as(i > 4 ? rgb(0xe8eaea) : rgb(0xb7342b), [-1, .25, .2, 0]).quad(...k); }
  c.as(rgb(0x35393b), [-1, .7, 0, 0]).box(0, -2.62, .5, 1.6, .1, .42).box(0, -2.62, -.5, 1.6, .1, .42).box(0, -2.3, .72, 1.6, .6, .07).box(0, -2.3, -.72, 1.6, .6, .07).box(0, -3.02, 0, 1.5, .05, 1.7).as([1, .9, .7], [-1, .6, 0, 2.5]).box(0, -.93, 0, .6, .04, .2); c.as(rgb(0x9aa0a2), [-1, .35, .8, 0]).pipe([[0, -.8, 0], [.28, -.5, 0], [.34, -.2, 0], [.05, .03, 0]], .045, 8).box(0, .03, 0, .16, .14, .5).as(rgb(0xc9cdcc), [-1, .3, .8, 0]).bar([1.06, -2.4, -.5], [1.06, -2.4, .5], .04).bar([-1.06, -2.4, -.5], [-1.06, -2.4, .5], .04);
  const n = 14, inst = [c.mesh(solidMat(tex)), q.mesh(glassMat(), false)].map(o => { const m = new T.InstancedMesh(o.geometry, o.material, n); m.castShadow = o.castShadow; m.frustumCulled = false; m.renderOrder = o.castShadow ? 0 : 3; return m; }), M = new T.Matrix4(), yaw = Math.atan2(dir[0], dir[2]);
  const move = t => { for (let i = 0; i < n; i++) { let u = (t * 4.2 + i * (2 * L) / n) % (2 * L); const v = u < L ? 1 : -1; if (u > L) u = 2 * L - u; const p = add(on(u), side, v * gauge); M.makeRotationY(yaw + (v > 0 ? 0 : Math.PI)); M.setPosition(p[0], p[1], p[2]); inst[0].setMatrixAt(i, M); inst[1].setMatrixAt(i, M); } inst[0].instanceMatrix.needsUpdate = inst[1].instanceMatrix.needsUpdate = true; }; move(0); { const b = new T.Box3(new T.Vector3(...on(0)), new T.Vector3(...on(0))); for (let i = 1; i <= 20; i++) b.expandByPoint(new T.Vector3(...on(L * i / 20))); b.expandByScalar(8); for (const m of inst) { m.boundingBox = b.clone(); m.boundingSphere = b.getBoundingSphere(new T.Sphere()); m.frustumCulled = true; m.userData.rings = 7; } } // the whole way of the cabins
  return { g: group(B.mesh(solidMat(tex)), G.mesh(glassMat(), false), ...inst), move };
}

let tick = null;
export function build(ctx) {
  site(); const { tex, group: G, solids } = ctx, t0 = performance.now(), a = bridge(tex, true), b = bridge(tex, false); G.add(lod(a.g, b.g, [544, 404, 47], 400), lights(a.leds)); ctx.place('peace', 544, 47, 403);
  const h = halls(tex); G.add(lod(h.near, h.far, [735, 405, -130], 380), h.skin); ctx.place('rike', 690, -54, W.h(690, -54)); for (const U of TUBES) for (let i = 0; i <= 16; i++) { const q = section(U, i / 16); solids.push([q.o[0], q.o[2], Math.max(3, q.a * .8)]); }
  for (const s of [56, 131]) for (const v of [-1, 1]) { const p = at(s, v * 9.7, 0); solids.push([p[0], p[2], 1.7]); }
  const c = cable(tex); G.add(c.g); tick = c.move; for (const [x, z] of LINE.slice(1, 4)) solids.push([x, z, 1.4]); solids.push([771.3, 156.2, 8], [776, 149, 7.5]);
  // clipped hedges and oleander round the entrance
  const green = G.parent?.userData.green; if (green?.put) { const mo = section(TUBES[0], 1), P = (u, v) => { const x = mo.o[0] + mo.s[0] * u + mo.f[0] * v, z = mo.o[2] + mo.s[2] * u + mo.f[2] * v; return [x, W.h(x, z), z]; }, hed = [], box = [], bush = [], R = rand(4), yaw = Math.atan2(mo.s[0], mo.s[2]); for (const v of [-1, 1]) { for (let i = 0; i < 7; i++) hed.push([...P(v * 13.2, 1 + i * .95), yaw + Math.PI / 2, 1.1]); for (let i = 0; i < 4; i++) box.push([...P(v * (12 + i * .4), 9.5 + i * 1.6), i, 1.2]); for (let i = 0; i < 9; i++) bush.push([...P(v * (14 + R() * 5), -4 + R() * 16), R() * 6, 1.1 + R() * .7]); } const g = new T.Group(); G.add(g); green.put(g, 'hedge', hed); green.put(g, 'boxball', box); green.put(g, 'bush', bush); }
  if (ctx.log) { for (const m of [...a.g.children, ...b.g.children, ...h.near.children, ...h.far.children, h.skin, ...c.g.children]) console.warn('tri', m.geometry.index.count / 3 * (m.count || 1)); console.warn('rike built', (performance.now() - t0).toFixed(0), 'ms'); }
}
export function update(t) { tick?.(t); }

// tools/look.mjs: the real ground is not there, so a flat one stands in at the right heights
export async function lab({ scene, tex, p, ground }) {
  ground.visible = false; W.h = (x, z) => p.part === 'cable' ? 399 + Math.max(0, z - 300) * .25 : z < -60 ? 401 + Math.max(0, x - 745) * .25 : x > 535 && x < 576 ? 391.3 : 399.6 + Math.max(0, 500 - x) * .09; const G = new T.Group(); scene.add(G); build({ tex, group: G, solids: [], place() { }, log: 1 });
  const g = new T.PlaneGeometry(700, 900, 140, 180).rotateX(-Math.PI / 2).translate(650, 0, 150), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, W.h(q.getX(i), q.getZ(i))); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x8b8a76, roughness: .95 })); m.receiveShadow = true; scene.add(m); return t => update(t);
}
