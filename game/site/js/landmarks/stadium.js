// Dinamo Arena, the Sports Palace and the first building of the university; and the small building kit station.js shares.
// Everything is made here out of numbers: no model file is loaded. The near version is built in slices once the eye is within 1.2 km.
import { turn, whole } from '../turn.js';
import { shared } from '../sky.js';
import { W } from '../world.js';
import * as T from '../../lib/three.module.js';
import { wall as stopWall } from '../solids.js';

export const inv = (x, z) => [44.8015 + x / 111320 / Math.cos(41.6934 * Math.PI / 180), 41.6934 - z / 111060];
export const LY = { plaster: 0, brick: 1, concrete: 2, ashlar: 3, tiles: 4, tin: 5, tuff: 8, eclar: 9, ceramic: 10, rough: 11, wood: 13, bitumen: 14, gravel: 15, paint: 20, glass: 21, lamp: 22, dark: 23, seat: 24, pitch: 25, metal: 26, pave: 27, sign: 28 };
const lin = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, memo = {}, hex = h => memo[h] ||= lin(h), S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
const still = /[?&](still|m=)/.test(globalThis.location?.search || '');
let shift = 7; export const rnd = () => (shift = shift * 16807 % 2147483647) / 2147483647;

// ---------- the kit: quads with a material number, metres as texture coordinates, corner shade in the colour
export class Mk {
  constructor(lo) { this.lo = lo; this.P = []; this.N = []; this.K = []; this.U = []; this.A = []; this.I = []; this.n = 0; this.m = [1, 0, 0, 0, 0]; this.st = []; this.l = 2; this.c = [.4, .4, .4]; this.g = 0; this.r = 0; this.ao = null; }
  s(l, h, g = 0) { this.l = LY[l] ?? l; this.c = hex(h ?? 0xffffff); this.g = g; return this; }
  push(x, y, z, a = 0) { const [c, s, X, Y, Z] = this.m, c2 = C(a), s2 = S(a); this.st.push(this.m); this.m = [c * c2 - s * s2, c * s2 + s * c2, X + c * x + s * z, Y + y, Z - s * x + c * z]; return this; }
  pop() { this.m = this.st.pop(); return this; }
  v(p, nx, ny, nz, u, v) { const [c, s, X, Y, Z] = this.m, x = X + c * p[0] + s * p[2], y = Y + p[1], z = Z - s * p[0] + c * p[2], q = Math.min(1, Math.max(.12, this.ao ? this.ao(x, y, z, ny) : 1)); this.P.push(x, y, z); this.N.push(c * nx + s * nz, ny, -s * nx + c * nz); this.K.push(this.c[0] * q, this.c[1] * q, this.c[2] * q); this.U.push(u, v); this.A.push(this.l, this.r, this.g); return this.n++; }
  // Four corners; out = a direction it must look towards (turns it round when needed); uv optional
  q(a, b, c, d, out, uv) {
    let ax = c[0] - a[0], ay = c[1] - a[1], az = c[2] - a[2], bx = d[0] - b[0], by = d[1] - b[1], bz = d[2] - b[2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz); if (l < 1e-9) return this; nx /= l; ny /= l; nz /= l;
    let flip = out && nx * out[0] + ny * out[1] + nz * out[2] < 0; if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    const f = Math.abs(ny) > .75, h = Math.hypot(nx, nz) || 1, tx = nz / h, tz = -nx / h, k = [a, b, c, d].map((p, i) => uv ? this.v(p, nx, ny, nz, uv[i][0], uv[i][1]) : this.v(p, nx, ny, nz, f ? p[0] : p[0] * tx + p[2] * tz, f ? p[2] : p[1] / Math.max(.4, h)));
    flip ? this.I.push(k[0], k[2], k[1], k[0], k[3], k[2]) : this.I.push(k[0], k[1], k[2], k[0], k[2], k[3]); return this;
  }
  // no: sides to leave out, letters of l r b t k f (left, right, bottom, top, back, front)
  box(x0, x1, y0, y1, z0, z1, no = 'b') {
    const h = s => !no.includes(s);
    if (h('f')) this.q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); if (h('k')) this.q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    if (h('r')) this.q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); if (h('l')) this.q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (h('t')) this.q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); if (h('b')) this.q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); return this;
  }
  // A flat outline [x, y] given thickness from z0 to z1
  prism(P, z0, z1, side = true) {
    let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) P = [...P].reverse();
    const F = T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[0], p[1])), []); for (const [z, s] of [[z1, 1], [z0, -1]]) { const k = P.map(p => this.v([p[0], p[1], z], 0, 0, s, p[0] * s, p[1])); for (const [a, b, c] of F) s > 0 ? this.I.push(k[a], k[b], k[c]) : this.I.push(k[a], k[c], k[b]); }
    if (side) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; this.q([a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]); } return this;
  }
  // A plan outline [x, z] between two heights; holes are left open in the lid
  plan(P, y0, y1, o = {}) {
    let A = 0; const m = P.length; for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) P = [...P].reverse();
    if (o.side !== 0) for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m]; this.q([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]); }
    if (o.lid !== 0) { const H = o.holes || [], all = [P, ...H].flat(), F = T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[0], p[1])), H.map(h => h.map(p => new T.Vector2(p[0], p[1])))); const k = all.map(p => this.v([p[0], y1, p[1]], 0, 1, 0, p[0], p[1])); for (const [a, b, c] of F) this.I.push(k[a], k[c], k[b]); } return this;
  }
  // Turned shapes: profile [radius, height] from the bottom up, seen from outside; soft = rounded in the upright sense too
  lathe(x, z, R, n = 12, o = {}) {
    const a0 = o.a0 || 0, a1 = o.a1 ?? TAU, N = R.slice(1).map((r, i) => { const d = r[0] - R[i][0], h = r[1] - R[i][1], l = Math.hypot(d, h) || 1; return [h / l, -d / l]; }); let run = 0;
    for (let i = 1; i < R.length; i++) {
      const p = R[i - 1], q = R[i], s = N[i - 1], u = o.soft ? N[Math.max(0, i - 2)] : s, w = o.soft ? N[Math.min(N.length - 1, i)] : s, na = [(s[0] + u[0]) / 2, (s[1] + u[1]) / 2], nb = [(s[0] + w[0]) / 2, (s[1] + w[1]) / 2], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ru = Math.max(p[0], q[0]); let last;
      for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * j / n, sx = S(a), cz = C(a), k = [this.v([x + sx * p[0], p[1], z + cz * p[0]], sx * na[0], na[1], cz * na[0], a * ru, run), this.v([x + sx * q[0], q[1], z + cz * q[0]], sx * nb[0], nb[1], cz * nb[0], a * ru, run + L)]; if (j) { if (p[0] > 1e-4) this.I.push(last[0], k[0], k[1]); if (q[0] > 1e-4) this.I.push(last[0], k[1], last[1]); } last = k; } run += L;
    } return this;
  }
  cyl(x, z, y0, y1, r0, r1 = r0, n = 10, cap = true) { return this.lathe(x, z, cap ? [[r0, y0], [r1, y1], [0, y1]] : [[r0, y0], [r1, y1]], n); }
  // A thin bar between two points
  bar(a, b, w, n = 4) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, e = d.map(v => v / l); let u = Math.abs(e[1]) > .9 ? [1, 0, 0] : [e[2], 0, -e[0]]; const m = Math.hypot(...u); u = u.map(v => v / m * w / 2); const t = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]], R = i => { const q = (i + .5) / n * TAU, c = C(q) * 1.2, s = S(q) * 1.2; return [u[0] * c + t[0] * s, u[1] * c + t[1] * s, u[2] * c + t[2] * s]; }; for (let i = 0; i < n; i++) { const p = R(i), q = R(i + 1), o = [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; this.q([a[0] + p[0], a[1] + p[1], a[2] + p[2]], [b[0] + p[0], b[1] + p[1], b[2] + p[2]], [b[0] + q[0], b[1] + q[1], b[2] + q[2]], [a[0] + q[0], a[1] + q[1], a[2] + q[2]], o); } return this; }
  with(l, h, f, g = 0) { const o = [this.l, this.c, this.g, this.r]; this.s(l, h, g); f(); [this.l, this.c, this.g, this.r] = o; return this; }
  // A piece of wall in the plane z = 0, looking to +z, with one opening o = { x, y, w, h, arch, d: depth, fill: win|dark|gate|door|none, fr: frame colour, trim }
  pan(x0, x1, y0, y1, o) {
    const f = (a, b, c, d) => { if (b - a > .001 && d - c > .001) this.q([a, c, 0], [b, c, 0], [b, d, 0], [a, d, 0]); };
    if (!o) { f(x0, x1, y0, y1); return this; } const { x, y, w, h } = o, l = x - w / 2, r = x + w / 2, ar = o.arch ? w / 2 : 0, sp = y + h - ar, top = y + h, D = o.d ?? .25;
    if (this.lo) { f(x0, x1, y0, y1); this.with(o.fill === 'win' || o.fill === 'door' ? 'glass' : 'dark', o.fill === 'win' || o.fill === 'door' ? 0x46505a : 0x1c1b1a, () => { this.r = rnd(); this.q([l, y, .05], [r, y, .05], [r, top - ar * .3, .05], [l, top - ar * .3, .05]); }); return this; }
    f(x0, l, y0, y1); f(r, x1, y0, y1); f(l, r, y0, y); const E = [[l, y], [r, y]], n = ar ? 8 : 1;
    if (ar) { const A = []; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; A.push([x + C(t) * ar, sp + S(t) * ar]); } for (let i = 0; i < n; i++) { const a = A[i], b = A[i + 1]; this.q([b[0], b[1], 0], [a[0], a[1], 0], [a[0], y1, 0], [b[0], y1, 0]); } E.push(...A); } else { f(l, r, top, y1); E.push([r, top], [l, top]); }
    const c0 = this.c; for (let i = 0; i < E.length; i++) { const a = E[i], b = E[(i + 1) % E.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4) continue; const s = b[1] - a[1] > .01 || a[1] - b[1] > .01 ? .8 : a[1] > y + .1 ? .5 : 1; this.c = c0.map(v => v * s); this.q([a[0], a[1], 0], [a[0], a[1], -D], [b[0], b[1], -D], [b[0], b[1], 0], [(x - (a[0] + b[0]) / 2), (y + h / 2 - (a[1] + b[1]) / 2), 0]); } this.c = c0;
    const lid = z => { const k = E.map(p => this.v([p[0], p[1], z], 0, 0, 1, p[0], p[1])); for (let i = 1; i + 1 < E.length; i++) this.I.push(k[0], k[i], k[i + 1]); };
    if (o.fill !== 'none') this.with('dark', 0x121110, () => {
      if (o.fill === 'win' || o.fill === 'door') {
        this.s('glass', 0x46505a); this.r = rnd(); lid(-D); this.s('paint', o.fr ?? 0xe9e6de); const z0 = -D + .01, z1 = -D + .07, t = Math.min(.09, w * .07), in_ = ar ? 0 : 0;
        this.box(l, l + t, y, sp + in_, z0, z1, 'bk').box(r - t, r, y, sp + in_, z0, z1, 'bk').box(l, r, y, y + t, z0, z1, 'k'); if (!ar) this.box(l, r, top - t, top, z0, z1, 'k'); const m = o.mul ?? Math.max(1, Math.round(w / .9) - 1); for (let i = 1; i <= m; i++) { const q = l + w * i / (m + 1), hh = ar ? sp + Math.sqrt(Math.max(0, ar * ar - (q - x) ** 2)) : top; this.box(q - .035, q + .035, y, hh, z0, z1, 'bk'); }
        const tr = ar ? sp : y + h * (h > 2.6 ? .7 : .66); this.box(l, r, tr - .035, tr + .035, z0, z1, 'k'); if (h > 4.4) this.box(l, r, y + h * .36, y + h * .36 + .09, z0, z1, 'k');
        if (o.fill === 'door') { this.s('wood', o.dr ?? 0x4a2f1f); const dh = Math.min(h * .62, 3); this.box(l + t, r - t, y, y + dh, z0, z1 + .02, 'k'); this.s('dark', 0x151210); this.box(x - .012, x + .012, y, y + dh, z1, z1 + .025, 'k'); this.s('metal', 0xb9a26a); for (const s of [-1, 1]) this.box(x + s * .1 - .02, x + s * .1 + .02, y + 1, y + 1.35, z1 + .02, z1 + .07, 'k'); }
      } else { lid(-D); if (o.fill === 'gate') { this.s('metal', o.fr ?? 0x2f4a66); const nb = Math.round(w / .24); for (let i = 1; i < nb; i++) { const q = l + w * i / nb; this.box(q - .014, q + .014, y, Math.min(sp + (ar ? Math.sqrt(Math.max(0, ar * ar - (q - x) ** 2)) : ar), y + 2.9), -.2, -.17, 'bk'); } for (const e of [.15, 1.45, 2.85]) this.box(l, r, y + e, y + e + .06, -.21, -.16, 'k'); this.box(x - .05, x + .05, y, y + 2.9, -.22, -.15, 'bk'); } }
    });
    if (o.trim) { const t = o.trim, e = .07; this.with(o.tl ?? this.l, o.tc ?? 0xd8d2c4, () => { this.box(l - t, l, y, sp, 0, e, 'kb').box(r, r + t, y, sp, 0, e, 'kb'); if (ar) { for (let i = 0; i < n; i++) { const p = i / n * Math.PI, q = (i + 1) / n * Math.PI, R = ar + t, g = (a, m, z) => [x + C(a) * m, sp + S(a) * m, z]; this.q(g(p, ar, e), g(p, R, e), g(q, R, e), g(q, ar, e), [0, 0, 1]); this.q(g(p, R, 0), g(p, R, e), g(q, R, e), g(q, R, 0), [C((p + q) / 2), S((p + q) / 2), 0]); } this.box(x - .16, x + .16, top - .02, top + t + .14, 0, .14, 'k'); } else { this.box(l - t, r + t, top, top + t, 0, e, 'k'); this.box(l - t - .08, r + t + .08, top + t, top + t + .1, 0, .2, 'k'); } this.box(l - t - .06, r + t + .06, y - .14, y, 0, .16, 'k'); }); }
    return this;
  }
  geo() {
    const g = new T.BufferGeometry(), n = this.n, N8 = new Int8Array(n * 4), K8 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { N8[4 * i + j] = this.N[3 * i + j] * 127; K8[4 * i + j] = Math.min(255, Math.sqrt(this.K[3 * i + j]) * 255); }     // colour as a square root: eight bits then reach far enough down
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new T.BufferAttribute(N8, 4, true)); g.setAttribute('aC', new T.BufferAttribute(K8, 4, true)); g.setAttribute('uv', new T.Float32BufferAttribute(this.U, 2)); g.setAttribute('aL', new T.Float32BufferAttribute(this.A, 3)); g.setIndex(n > 65535 ? new T.Uint32BufferAttribute(this.I, 1) : new T.Uint16BufferAttribute(this.I, 1)); g.computeBoundingSphere(); this.P = this.N = this.K = this.U = this.A = this.I = null; return g;
  }
}

// ---------- one material for all of it
const SC = '.45,.5,.4,.333,.385,.37,.4,.75,.36,.5,.55,.5,.5,.6,.1,.55';
let mat, signTex;
function signs() {     // letters painted once the Georgian face has come
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), t = signTex = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const row = (i, bg, fg, s, z = 78) => { g.fillStyle = bg; g.fillRect(0, i * 128, 1024, 128); g.fillStyle = fg; g.font = `700 ${z}px "Borbali Sans",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 512, i * 128 + 68, 990); };
  const draw = () => { row(0, '#e4e2da', '#b5201c', 'თბილისის ცენტრალური სადგური', 70); row(1, '#e4e2da', '#c03a1e', 'ელექტრონიკა   •   ოქროს ბაზარი', 66); row(2, '#1d3466', '#f1f0ea', 'ტანსაცმელი  და  ფეხსაცმელი', 70); row(3, '#7d1f24', '#f2e9da', 'საყოფაცხოვრებო  ტექნიკა', 72); row(4, '#101318', '#ffc24a', 'დინამო  2 : 1  სტუმრები', 82); row(5, '#c9d6d8', '#23424c', 'სალაროები   ბაქანი 1–6   გასასვლელი', 60); row(6, '#17386f', '#ffffff', 'დინამო   არენა', 92); row(7, '#e2b32c', '#2b2018', 'ხილი   ყვავილები   ყავა   პური', 70); t.needsUpdate = true; };
  draw(); document.fonts?.load('700 80px "Borbali Sans"', 'ა').then(draw, () => { }); return t;
}
export function stone(tex) {
  if (mat) return mat; mat = new T.MeshStandardMaterial({ roughness: .9 }); mat.shadowSide = T.FrontSide; signs();
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uNight: shared.uNight, uTex: { value: tex.wall }, uNor: { value: tex.wallN }, uSign: { value: signTex } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aL; attribute vec4 aC; varying vec2 vF; varying vec3 vC,vW; varying float vG; flat varying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=uv; vL=aL.xy; vG=aL.z; vC=aC.rgb*aC.rgb; vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      uniform highp sampler2DArray uTex,uNor; uniform sampler2D uSign; uniform float uNight; varying vec2 vF; varying vec3 vC,vW; varying float vG; flat varying vec2 vL;
      const float SC[16]=float[16](${SC}); vec3 gE,gN; float gRo,gMe,gAO,gF;
      float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
      float ln(float d,float w,float p){ return clamp((w-abs(d))/p+.5,0.,1.)*min(1.,2.*w/p+.15); }`)
      .replace('#include <map_fragment>', `gE=vec3(0.); gN=vec3(0.,0.,1.); gRo=.6; gMe=0.; gAO=1.; gF=0.; { int k=int(vL.x+.5); vec3 c=vC; vec2 fw=max(fwidth(vF),vec2(1e-4)); float px=max(fw.x,fw.y);
        if(k<16||k==27){ float l=k==27?2.:vL.x, sc=SC[int(l+.5)]; vec3 t=texture(uTex,vec3(vF*sc,l)).rgb; vec4 n=texture(uNor,vec3(vF*sc,l)); vec3 t2=texture(uTex,vec3(vF.yx*sc*.31+.37,l)).rgb; c*=t*2.5*mix(vec3(1.),t2*2.5,.35); gN=vec3((n.xy*2.-1.)*(k==9?.7:1.),1.); gAO=mix(1.,n.z,.8); gRo=n.w;
          float up=abs(normalize(cross(dFdx(vW),dFdy(vW))).y); // rain streaks and blotches on upright faces, dirt in the open on flat ones
          float big=vn(vec2(vF.x*.11,vF.y*.13)+3.), st=vn(vec2(vF.x*2.7,vF.y*.16))*.6+vn(vec2(vF.x*7.3,vF.y*.3))*.4; c*=.94+.26*big; if(up<.5) c*=mix(vec3(1.),vec3(.70,.67,.62),smoothstep(.52,.86,st)*.62); else c*=.80+.3*vn(vF*.35);
          if(k==27){ vec2 q=vF/.6,g=abs(fract(q)-.5); float j=max(clamp((g.x-.485)/max(fw.x/.6,.004),0.,1.),clamp((g.y-.485)/max(fw.y/.6,.004),0.,1.))*clamp(.25/(px/.6+.01),0.,1.); c*=(.86+.24*h1(floor(q)))*(1.-.5*j); } }
        else if(k==20){ c*=.93+.1*vn(vF*1.7); gRo=.42; }
        else if(k==21){ gRo=.06; gF=1.; float r=vL.y, cu=step(.55,fract(r*7.3)); vec2 q=fract(vF*vec2(1.1,.36)+r); vec3 in_=mix(mix(vec3(.030,.034,.038),vec3(.085,.080,.070),vn(vF*vec2(1.7,.9)+r*50.)*smoothstep(.25,.9,fract(r*17.))),vec3(.16,.15,.13)*(.75+.25*sin(vF.x*26.+r*9.)),cu*smoothstep(.30,.36,abs(q.x-.5)+.12*r)); c=c*.12+in_; float on=step(.62,r); gE=mix(vec3(1.,.66,.34),vec3(.95,.92,.80),step(.86,r))*on*uNight*(.35+.9*fract(r*31.))*(.55+.45*vn(vF*1.3+r*40.))*(1.-.45*cu)*.9; }
        else if(k==22){ gE=c*(.10+uNight*vL.y*9.); gRo=.25; }
        else if(k==23){ gRo=.95; }
        else if(k==26){ gRo=.42+.25*vn(vF*3.); gMe=.35; c*=.8+.3*vn(vF*vec2(5.,.7)); }
        else if(k==24){ float bw=vL.y*20., p2=px/.5, a=clamp(1.-p2*1.4,0.,1.); vec3 con=vec3(.21,.20,.185)*(.8+.35*vn(vF*2.)); float s=abs(fract(vF.x*2.)-.5), gap=smoothstep(.40,.46,s)*a+(1.-a)*.14, v=vF.y; float body=v<1.?smoothstep(.42,.46,v):smoothstep(1.97,1.9,v); vec3 sc=c*(.82+.3*h1(vec2(floor(vF.x*2.),floor(vW.y*3.))))*(v<1.?.82:1.)*(1.-.28*smoothstep(.2,.5,s)*a); sc=mix(sc,vec3(.03),gap); c=mix(con,sc,body); float ai=max(step(vF.x,.62),step(bw-.62,vF.x)); c=mix(c,con*(v<1.?1.12:.8),ai); gRo=.5; gE=c*uNight*vG; }
        else if(k==25){ vec2 p=vF,a=abs(p); float w=px*1.2, cap=length(vec2(a.x,max(0.,a.y-42.2))), tr=cap-36.5; vec3 g0=mix(vec3(.050,.115,.022),vec3(.075,.155,.032),smoothstep(-.12,.12,sin(p.y*3.14159/5.25))); g0*=.72+.5*vn(p*.21)*vn(p*1.7+5.)+.2*vn(p*9.);
          float L=0.; bool f=a.x<34.1&&a.y<52.6; if(f){ L=max(ln(a.x-34.,.06,w),ln(a.y-52.5,.06,w)); L=max(L,ln(p.y,.06,w)); L=max(L,ln(length(p)-9.15,.06,w)); L=max(L,ln(length(p),.2,w)); float e=52.5-a.y; if(a.x<20.22) L=max(L,ln(e-16.5,.06,w)); if(e<16.56) L=max(L,ln(a.x-20.16,.06,w)); if(a.x<9.2) L=max(L,ln(e-5.5,.06,w)); if(e<5.56) L=max(L,ln(a.x-9.16,.06,w)); L=max(L,ln(length(vec2(a.x,e-11.)),.12,w)); if(e>16.5) L=max(L,ln(length(vec2(a.x,e-11.))-9.15,.06,w)); L=max(L,ln(length(vec2(a.x-34.,e))-1.,.06,w)); }
          c=mix(g0,vec3(.72),L*.85); if(!f&&(a.x>36.3||a.y>55.)) c*=.86; if(tr>0.&&tr<9.8){ c=vec3(.255,.075,.045)*(.75+.4*vn(p*.4)*vn(p*3.)+.12*vn(p*14.)); float q=fract(tr/1.22)*1.22; c=mix(c,vec3(.62),max(ln(q,.03,w),ln(q-1.22,.03,w))*.75); } else if(tr>=9.8) c=vec3(.17,.165,.155)*(.75+.4*vn(p*.8)); gRo=.92; gE=c*uNight*vG; }
        else if(k==28){ c=texture(uSign,vF).rgb; gE=c*uNight*1.1; gRo=.4; }
        if(k<21||k>25) gE+=c*vec3(1.,.74,.46)*uNight*vG; diffuseColor.rgb=clamp(c,0.,.9); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMe;')
      .replace('#include <normal_fragment_maps>', `{ vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition); vec2 u=dFdx(vF),v=dFdy(vF); vec3 q=cross(b,normal),p=cross(normal,a),tg=q*u.x+p*v.x,bt=q*u.y+p*v.y; float m=max(dot(tg,tg),dot(bt,bt)); if(m>0.) normal=normalize(normal+(tg*gN.x+bt*gN.y)*inversesqrt(m)*.8); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColorBlended=mix(material.specularColorBlended,vec3(.16),gF);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=mix(gAO*.7,1.,gF);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;');
  };
  return mat;
}

// ---------- far model always there, near model made piece by piece when the eye comes and shown inside `show` metres of the edge
export class Spot extends T.Object3D {
  constructor(o, tex) { super(); this.isLOD = true; this.autoUpdate = true; this.o = o; this.m = stone(tex); this.position.set(o.x, o.y, o.z); this.rotation.y = o.a || 0; const k = new Mk(true); for (const _ of o.make(k, 0)); this.far = this.mesh(k); this.add(this.far); this.updateMatrixWorld(true); }
  mesh(k) { const t = k.I.length / 3, m = new T.Mesh(k.geo(), this.m); m.castShadow = m.receiveShadow = true; m.userData.tris = t; return m; }
  update(cam) {     // called by the renderer for every picture
    const e = cam.matrixWorld.elements, o = this.o, d = Math.max(0, Math.hypot(e[12] - o.x, e[14] - o.z, Math.max(0, e[13] - o.y - 30)) - o.r);
    if (!this.near && d < 1000 && turn(this)) { if (!this.job) { this.k = new Mk(false); this.job = o.make(this.k, 1); } const t0 = performance.now(), all = still || d < 60 && whole(); let q; do q = this.job.next(); while (!q.done && (all || performance.now() - t0 < 2)); if (q.done) { this.near = this.mesh(this.k); this.near.visible = false; this.add(this.near); this.k = this.job = null; this.near.updateMatrixWorld(true); } }
    if (this.near) { const w = this.near.visible; this.near.visible = d < (o.show || 350) * (w ? 1.06 : 1); this.far.visible = !this.near.visible; }
    if (o.plants && !this.green && d < 260) { const g = globalThis.window && this.parent?.parent?.userData.green; if (g?.put) { const G = new T.Group(); G.matrixAutoUpdate = false; let ok = 0; try { for (const [kind, L] of Object.entries(o.plants())) if (L.length) { g.put(G, kind, L); ok = 1; } } catch { ok = 0; } if (ok) { this.green = G; G.position.set(0, 0, 0); this.parent.add(G); } else this.green = null; } }
    if (this.green) this.green.visible = d < 300;
  }
}
// Changes the ground's grid under a site before anything is built on it: f(x, z, h) → new height
export function level(x, z, r, f) { const { X0, Z0, C: c, NX, NZ, H } = W, i0 = Math.max(0, Math.floor((x - r - X0) / c)), i1 = Math.min(NX - 1, Math.ceil((x + r - X0) / c)), j0 = Math.max(0, Math.floor((z - r - Z0) / c)), j1 = Math.min(NZ - 1, Math.ceil((z + r - Z0) / c)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) H[j * NX + i] = f(X0 + i * c, Z0 + j * c, H[j * NX + i]); }
// More ground shapes and trees than the open map knows; before anything reads them
export const lawn = P => { const g = { k: 1, r: [new Float32Array(P.flat())], box: [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))] }; W.ground.push(g); if (W.tileGround) for (let j = Math.floor((g.box[1] - W.Z0) / 200); j <= Math.floor((g.box[3] - W.Z0) / 200); j++) for (let i = Math.floor((g.box[0] - W.X0) / 200); i <= Math.floor((g.box[2] - W.X0) / 200); i++) W.tileGround[j * W.TX + i].push(g); };
export const trees = L => { const t = W.t, F = W.tFirst, nt = F.length - 1, by = new Map(); for (const q of L) { const i = Math.floor((q[1] - W.Z0) / 200) * W.TX + Math.floor((q[0] - W.X0) / 200); (by.get(i) || by.set(i, []).get(i)).push(q); } const n = t.n + L.length, x = new Float32Array(n), z = new Float32Array(n), k = new Uint8Array(n), G = new Uint32Array(nt + 1); let o = 0, from = 0; const copy = e => { x.set(t.x.subarray(from, e), o); z.set(t.z.subarray(from, e), o); k.set(t.k.subarray(from, e), o); o += e - from; from = e; }; let added = 0; for (let i = 0; i < nt; i++) { G[i] = F[i] + added; const m = by.get(i); if (m) { copy(F[i + 1]); for (const q of m) { x[o] = q[0]; z[o] = q[1]; k[o++] = q[2] || 0; } added += m.length; } } G[nt] = F[nt] + added; copy(t.n); W.t = { n, x, z, k }; W.tFirst = G; };
// The list of cleared houses; walking through it also levels the ground, once (landmarks.js does so right after the land is read)
export const cleared = (L, first) => { let done = false; return { *[Symbol.iterator]() { if (!done && W.H) { done = true; first(); } for (const [x, z, r] of L) yield [...inv(x, z), r || 3]; } }; };
export const free = (x, z, m = 1) => { const t = W.tileEdges?.[Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200)]; if (!t) return true; for (const e of t) { if (e.tu || e.c > 14) continue; for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, l = dx * dx + dz * dz || 1, q = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l)); if (Math.hypot(x - ax - dx * q, z - az - dz * q) < e.w / 2 + m) return false; } } return true; };
export const local = (x, z, a) => { const c = C(a), s = S(a); return { to: (u, w) => [x + c * u + s * w, z - s * u + c * w], from: (X, Z) => [(X - x) * c - (Z - z) * s, (X - x) * s + (Z - z) * c] }; };
export const lamp = (k, x, y, z, h = 9, two = true, a = 0) => { k.push(x, y, z, a); k.s('metal', 0xb9bcbc).cyl(0, 0, -.2, .5, .16, .14, 8).cyl(0, 0, .5, h, .09, .055, 8); for (const s of two ? [-1, 1] : [1]) { k.s('metal', 0xb9bcbc).bar([0, h - .1, 0], [s * 1.5, h + .45, 0], .07); k.box(s * 1.75 - .38, s * 1.75 + .38, h + .42, h + .54, -.13, .13); k.s('lamp', 0xfff0d2); k.r = 1; k.box(s * 1.75 - .3, s * 1.75 + .3, h + .39, h + .42, -.1, .1, 'ktflr'); } k.pop(); };
export const bench = (k, x, y, z, a) => { k.push(x, y, z, a).s('concrete', 0x9b978f); for (const s of [-.75, .75]) k.box(s - .08, s + .08, -.1, .42, -.22, .22); k.s('wood', 0x7a4c2a); for (let i = 0; i < 4; i++) k.box(-1, 1, .42, .46, -.23 + i * .12, -.13 + i * .12, ''); for (let i = 0; i < 2; i++) k.box(-1, 1, .62 + i * .16, .74 + i * .16, -.29, -.25, ''); k.s('metal', 0x2b2c2b); for (const s of [-.7, .7]) k.bar([s, .42, -.24], [s, .92, -.31], .05); k.pop(); };
export const rail = (k, a, b, h = 1, col = 0x2c3134) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]); k.s('metal', col).bar([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], .055).bar([a[0], a[1] + .12, a[2]], [b[0], b[1] + .12, b[2]], .035); const n = Math.max(1, Math.round(l / .14)); for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t, w = i % 14 ? .012 : .03; k.box(x - w, x + w, y + (i % 14 ? .12 : -.2), y + h, z - w, z + w, i % 14 ? 'bt' : 'b'); } };

// ================================================================ Dinamo Arena
const A = { x: -973.1, z: -3289.7, y: 417, a: 94, b: 114.8, ia: 56.6, ib: 91.6, N: 84 }, PW = 2 / 2.1;
const oval = (a, b, q) => { const c = C(q), s = S(q); return [Math.sign(c) * Math.abs(c) ** PW * a, Math.sign(s) * Math.abs(s) ** PW * b]; };
const ringT = (x, z) => { const f = (a, b) => (Math.abs(x / a) ** 2.1 + Math.abs(z / b) ** 2.1) ** (1 / 2.1), i = f(A.ia, A.ib), o = f(A.a, A.b); if (i <= 1) return 0; const ri = 1 / i, ro = 1 / o; return (1 - ri) / (ro - ri); };
const angles = (() => { const n = 4000, L = [0], Q = [0]; let p = oval(A.a, A.b, 0), s = 0; for (let i = 1; i <= n; i++) { const q = oval(A.a, A.b, i / n * TAU); s += Math.hypot(q[0] - p[0], q[1] - p[1]); L.push(s); p = q; } let j = 0; return u => { u = (u % 1 + 1) % 1; const w = u * s; let lo = 0, hi = n; while (hi - lo > 1) { const m = lo + hi >> 1; L[m] <= w ? lo = m : hi = m; } return (lo + (w - L[lo]) / (L[hi] - L[lo])) / n * TAU; }; })();
const stadium = function* (k, near) {
  const { N } = A, gr = q => { const p = oval(A.a * .94, A.b * .94, q); return W.h ? W.h(A.x + p[0], A.z + p[1]) - A.y : 3; }, sub = near ? 3 : 1, M = N * sub, Q = [], G = []; for (let i = 0; i <= M; i++) { const q = angles(i / M); Q.push([oval(A.ia, A.ib, q), oval(A.a, A.b, q)]); G.push(gr(q)); }
  const at = (i, t) => { const [a, b] = Q[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }, P = (i, t, y) => { const p = at(i, t); return [p[0], y, p[1]]; };
  // a band all round: two edges [t, y]; dir 1 looks inwards or up, -1 outwards or down
  const band = (t0, y0, t1, y1, out, uv) => { const f = t => Array.isArray(t) ? t : null; for (let i = 0; i < M; i++) { const a = P(i, t0, f(y0) ? y0[i] : y0), b = P(i + 1, t0, f(y0) ? y0[i + 1] : y0), c = P(i + 1, t1, f(y1) ? y1[i + 1] : y1), d = P(i, t1, f(y1) ? y1[i] : y1), o = [a[0] * out[0], out[1], a[2] * out[0]]; const u0 = i * 7.8 / sub, u1 = (i + 1) * 7.8 / sub, h = Math.hypot(c[1] - b[1], Math.hypot(c[0] - b[0], c[2] - b[2])); k.q(a, b, c, d, o, uv ? uv(i, a, b, c, d) : [[u0, 0], [u1, 0], [u1, h], [u0, h]]); } };
  // the field, one flat fan; its lines, stripes and lanes are drawn by the material
  k.g = .5; k.l = LY.pitch; k.c = [1, 1, 1]; { const c = k.v([0, 0, 0], 0, 1, 0, 0, 0); let last; for (let i = 0; i <= M; i++) { const p = at(i, .06), v = k.v([p[0], 0, p[1]], 0, 1, 0, p[0], p[1]); if (i) k.I.push(c, v, last); last = v; } }
  // wall round the field
  k.s('concrete', 0x8d8a82); band(.03, 0, .03, 1.25, [-1, 0]); band(.03, 1.25, .045, 1.25, [0, 1]); yield;
  // seats, row by row. Dinamo's blue with white blocks
  const blue = hex(0x1b4a92), white = hex(0xd9dcdc), navy = hex(0x12305f), tier = (t0, y0, t1, y1, n, up, r0 = 0, r1 = n) => { for (let r = r0; r < r1; r++) { const a = t0 + (t1 - t0) * r / n, b = t0 + (t1 - t0) * (r + 1) / n, ya = y0 + (y1 - y0) * r / n, yb = y0 + (y1 - y0) * (r + 1) / n; k.l = LY.seat; k.g = .30;
    for (let i = 0; i < M; i++) { const bay = Math.floor(i / sub), w = Math.hypot(...[0, 1].map(j => at(Math.min(M, bay * sub + sub), a)[j] - at(bay * sub, a)[j])), f0 = (i % sub) / sub * w, f1 = f0 + w / sub, chev = up ? (bay + (r > n * .55 ? 3 : 0)) % 12 < 2 : bay % 7 === 3; k.c = chev ? white : up && r > n * .82 ? navy : blue; k.r = w / 20;
      if (!near) { k.q(P(i, a, ya), P(i + 1, a, ya), P(i + 1, b, yb), P(i, b, yb), [0, 1, 0], [[f0, 1.05], [f1, 1.05], [f1, 1.9], [f0, 1.9]]); continue; }
      k.q(P(i, a, ya), P(i + 1, a, ya), P(i + 1, b, ya), P(i, b, ya), [0, 1, 0], [[f0, 0], [f1, 0], [f1, 1], [f0, 1]]); const c = P(i, b, ya); k.q(c, P(i + 1, b, ya), P(i + 1, b, yb), P(i, b, yb), [-c[0], 0, -c[2]], [[f0, 1], [f1, 1], [f1, 2], [f0, 2]]); } } };
  if (near) { for (let r = 0; r < 18; r += 2) { tier(.045, 1.25, .40, 9, 18, 0, r, r + 2); yield; } } else tier(.045, 1.25, .40, 9, 2, 0);
  k.s('concrete', 0x8f8b83); band(.40, 9, .45, 9, [0, 1]); band(.45, 9, .45, 12, [-1, 0]); band(.45, 12, .46, 12, [0, 1]);
  if (near) { // ways in from behind, between the tiers
    for (let b = 0; b < N; b += 2) { const i = b * sub + 1, p = P(i, .45, 9), q = P(i + 1, .45, 9), a = Math.atan2(-p[0] - q[0], -p[2] - q[2]); k.push((p[0] + q[0]) / 2, 9, (p[2] + q[2]) / 2, a).s('dark', 0x0d0d0e).box(-1.15, 1.15, 0, 2.35, 0, .03, 'k').s('paint', 0xd8dad8).box(-1.3, -1.15, 0, 2.5, 0, .08, 'k').box(1.15, 1.3, 0, 2.5, 0, .08, 'k').box(-1.3, 1.3, 2.35, 2.5, 0, .08, 'k').pop(); }
    k.s('metal', 0xc9cccc); for (const [t, y] of [[.402, 9], [.452, 12], [.04, 1.25]]) for (let i = 0; i < M; i++) { k.bar(P(i, t, y + .95), P(i + 1, t, y + .95), .06, 3); k.bar(P(i, t, y + .5), P(i + 1, t, y + .5), .035, 3); if (i % 3 === 0) k.bar(P(i, t, y), P(i, t, y + .95), .06, 3); } yield;
  }
  if (near) for (let r = 0; r < 22; r += 2) { tier(.46, 12, .975, 27.2, 22, 1, r, r + 2); yield; } else tier(.46, 12, .975, 27.2, 3, 1);
  // rim: a thin dark ring over pale concrete
  k.s('concrete', 0xcbc7bc, .1); band(.975, 27.2, .975, 28.5, [-1, 0]); band(.975, 28.5, 1, 28.5, [0, 1]); k.s('concrete', 0x5d5a55); band(1.0, 27.5, 1.0, 28.5, [1, 0]); k.s('concrete', 0x77736c); band(.985, 26.9, 1.0, 27.5, [0, -1]);
  // the stepped underside of the upper tier: lit edges, dark soffits
  const J = near ? 13 : 1; for (let r = 0; r < J; r++) { const a = .70 + .285 * r / J, b = .70 + .285 * (r + 1) / J, ya = 14.2 + 12.7 * r / J, yb = 14.2 + 12.7 * (r + 1) / J; if (!near) { k.s('concrete', 0x817d76, .1); band(a, ya, b, yb, [1, -1]); break; } k.s('concrete', 0x5c5954, .08); band(a, ya, b, ya + .12, [0, -1]); k.s('concrete', 0xbdb9af, .14); band(b, ya + .12, b, yb, [1, 0]); } yield;
  // legs: a leaning blade at every bay, wide at the head, its horn standing over the rim
  for (let b = 0; b < N; b++) {
    const i = b * sub, p = at(i, 0), e = at(i, 1), g = G[i], a = -Math.atan2(e[1] - p[1], e[0] - p[0]), L = Math.hypot(e[0] - p[0], e[1] - p[1]), X = t => t * L; k.push(p[0], 0, p[1], a); k.s('concrete', 0xdedacf, .26);
    const out = [[X(.80), g - 1.5], [X(.80) + 1.5, g - 1.5], [X(.80) + 1.6, g + .2], [X(1) - .2, 25.4], [X(1) + .35, 27.0], [X(1) + .35, 28.7], [X(1) - 1.2, 29.7], [X(1) - 1.6, 28.4], [X(.965), 26.4], [X(.86), 21.6], [X(.79), 17.9], [X(.80) - .1, 15.5]];
    if (near) k.prism(out, -.36, .36); else k.prism([out[0], out[1], out[4], out[6], out[9]], -.36, .36, b % 2 < 2 && false).prism([out[0], out[1], out[4], out[9]], -.3, .3);
    if (near) { k.s('concrete', 0x8b877e).box(X(.80) - .4, X(.80) + 2, g - 1.5, g + .35, -.7, .7); } k.pop(); if (b % 14 === 13) yield;
  }
  // the older ring behind them: two storeys of arches
  for (let b = 0; b < N; b++) {
    const i = b * sub, p = at(i, .70), q = at(Math.min(M, i + sub), .70), g = Math.min(G[i], G[Math.min(M, i + sub)]), w = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(p[0] + q[0], p[1] + q[1]), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; // z axis outwards
    const dx = q[0] - p[0], dz = q[1] - p[1], yaw = Math.atan2(-dz, dx) + Math.PI; k.push(mx, 0, mz, yaw); k.ao = near ? (x, y, z) => .5 + .5 * Math.min(1, Math.max(0, (13.6 - y) / 6)) : null; k.s('concrete', 0xc6c0b2, .3); const aw = Math.min(4.7, w - 1.5), h1 = Math.min(6.2, aw / 2 + 3.7), y2 = g + h1 + 1.1, h2 = 14.4 - y2, main = b % 7 === 3;
    if (!near) { k.pan(-w / 2, w / 2, g - 2, 14.4, { x: 0, y: g, w: aw, h: h1, arch: 1, fill: 'dark' }); k.pop(); continue; }
    k.pan(-w / 2, w / 2, g - 2, y2 - .5, { x: 0, y: g + .02, w: aw, h: h1, arch: 1, d: 1.3, fill: main ? 'gate' : b % 3 === 1 ? 'win' : 'gate', fr: main ? 0x1b4a92 : b % 3 === 1 ? 0xb9bab5 : 0x2f3a44, trim: .32, tc: 0xd2ccbe, mul: 3 });
    k.s('concrete', 0xd2ccbe, .28).box(-w / 2, w / 2, y2 - .5, y2, 0, .3, 'klr'); k.s('concrete', 0xc6c0b2, .28); if (h2 > 2.4) k.pan(-w / 2, w / 2, y2, 14.4, { x: 0, y: y2 + .55, w: Math.min(3.2, aw - .8), h: Math.min(h2 - .9, 3.6), arch: h2 > 3.4, d: .5, fill: 'win', fr: 0xd3d1ca, mul: 2 }); else k.pan(-w / 2, w / 2, y2, 14.4);
    if (main) { k.s('sign', 0xffffff); const u0 = 0, u1 = 1, v0 = 1 - 7 / 8, v1 = 1 - 6 / 8; k.q([-2.6, g + h1 + .2, .36], [2.6, g + h1 + .2, .36], [2.6, g + h1 + .86, .36], [-2.6, g + h1 + .86, .36], null, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); }
    k.ao = null; k.pop(); if (b % 6 === 5) yield;
  }
  // light galleries on the rim of both long sides, and the two scoreboards
  for (const s of [-1, 1]) for (let j = 0; j < 9; j++) { const u = (s > 0 ? 0 : .5) + (j - 4) * .021, q = angles(u), p = oval(A.a * .985, A.b * .985, q), a = Math.atan2(-p[0], -p[1]); k.push(p[0], 28.4, p[1], a); k.s('metal', 0x8b9094); if (near) { for (const x of [-4.6, 0, 4.6]) k.bar([x, 0, -1.4], [x, 4.6, 0], .16).bar([x, 0, .9], [x, 4.6, 0], .12); k.box(-5.6, 5.6, 2.9, 3.0, -1.3, .1, ''); k.bar([-5.6, 3.9, -1.2], [5.6, 3.9, -1.2], .05); }
    k.s('metal', 0x4b5054).box(-5.7, 5.7, 3.4, 5.9, -.12, .06, ''); k.s('lamp', 0xf4f8ff); k.r = 1; if (near) for (let r = 0; r < 2; r++) for (let c = 0; c < 9; c++) k.push(-5 + c * 1.25, 4 + r * 1.2, .08).lathe(0, 0, [[.0, 0]], 3).q([-.45, -.45, .16], [.45, -.45, .16], [.45, .45, .16], [-.45, .45, .16]).pop(); else k.q([-5.5, 3.6, .1], [5.5, 3.6, .1], [5.5, 5.7, .1], [-5.5, 5.7, .1]); k.pop(); }
  for (const s of [.25, .75]) { const p = oval(A.a * .97, A.b * .965, angles(s)), a = Math.atan2(-p[0], -p[1]); k.push(p[0], 28.4, p[1], a).s('metal', 0x33383d); for (const x of [-8, 8]) k.box(x - .3, x + .3, 0, 2, -.9, -.3); k.box(-11, 11, 1.6, 9, -.9, 0, ''); k.s('sign', 0xffffff); k.q([-10.6, 3.6, .02], [10.6, 3.6, .02], [10.6, 6.6, .02], [-10.6, 6.6, .02], null, [[.1, 3 / 8], [.9, 3 / 8], [.9, .5], [.1, .5]]); k.pop(); } yield;
  if (near) {
    // goals, benches under covers, boards round the field
    for (const s of [-1, 1]) { k.push(0, 0, s * 52.5, s > 0 ? 0 : Math.PI).s('paint', 0xf2f2ee); k.bar([-3.66, 0, 0], [-3.66, 2.44, 0], .12, 8).bar([3.66, 0, 0], [3.66, 2.44, 0], .12, 8).bar([-3.66, 2.44, 0], [3.66, 2.44, 0], .12, 8); for (let i = 0; i <= 18; i++) { const x = -3.66 + i * .4067; k.bar([x, 2.44, 0], [x, 2.2, .9], .02, 3).bar([x, 2.2, .9], [x, 0, 2], .02, 3); } for (let i = 0; i < 7; i++) { const t = i / 6; k.bar([-3.66, 2.2 - 2.2 * t, .9 + 1.1 * t], [3.66, 2.2 - 2.2 * t, .9 + 1.1 * t], .02, 3); } k.pop(); }
    for (const s of [-1, 1]) { k.push(-37.6, 0, s * 12, Math.PI / 2).s('metal', 0xc8ccce); for (let i = 0; i < 6; i++) { const f = t => [C(t) * 1.7 - .9, S(t) * 2.1], t0 = .25 + i * .3, a = f(t0), b = f(t0 + .3); k.q([-4, a[1], a[0] - .6], [4, a[1], a[0] - .6], [4, b[1], b[0] - .6], [-4, b[1], b[0] - .6], [0, 1, .2]); k.q([-4, a[1] - .02, a[0] - .6], [4, a[1] - .02, a[0] - .6], [4, b[1] - .02, b[0] - .6], [-4, b[1] - .02, b[0] - .6], [0, -1, -.2]); } k.s('paint', 0x1b4a92).box(-3.8, 3.8, .3, .5, -1.6, -1.1).box(-3.8, 3.8, .5, 1.1, -1.75, -1.65); k.pop(); }
    const col = [0x17386f, 0xd9d9d2, 0x8a1e24, 0xd9d9d2, 0x1f5f46, 0xe2b32c]; for (let i = 0; i < 26; i++) for (const s of [-1, 1]) if (i < 25) k.s('paint', col[(i + (s > 0 ? 2 : 0)) % 6], .15).box(s * 36 - .06, s * 36 + .06, .05, .95, -50 + i * 4, -46.1 + i * 4, '');
    k.s('paint', 0xf0c020); for (const x of [-34, 34]) for (const z of [-52.5, 52.5]) k.bar([x, 0, z], [x, 1.6, z], .04, 4);
    // floor behind the arches and the walk round the ring
    yield; k.s('pave', 0xa8a49b); for (let i = 0; i < M; i++) { const g0 = G[i], g1 = G[i + 1], h = (i, t) => { const p = at(i, t); return W.h ? Math.max(W.h(A.x + p[0], A.z + p[1]) - A.y + .035, t < .8 ? G[i] - 2 : -9) : g0; }; for (const [a, b] of [[.66, .78], [.78, .9], [.9, 1.02]]) k.q(P(i, a, h(i, a)), P(i + 1, a, h(i + 1, a)), P(i + 1, b, h(i + 1, b)), P(i, b, h(i, b)), [0, 1, 0]); if (i % 60 === 59) yield; }
    // blue railing with stone posts and gates, ticket huts, lamps and benches on the forecourt
    const F = 82 * 2; let prev = null; for (let i = 0; i <= F; i++) { const q = angles(i / F), p = oval(A.a + 9, A.b + 9, q), X = A.x + p[0], Z = A.z + p[1], ok = free(X, Z, 1.2) && !inHouse(X, Z), y = W.h ? W.h(X, Z) - A.y : 3, gate = i % 41 < 2; if (ok && !gate) { if (prev) { const [a, b] = [prev, [p[0], y, p[1]]]; k.s('metal', 0x2a5b9b).bar([a[0], a[1] + 1.75, a[2]], [b[0], b[1] + 1.75, b[2]], .05).bar([a[0], a[1] + .2, a[2]], [b[0], b[1] + .2, b[2]], .05); for (let j = 1; j < 7; j++) { const t = j / 7, x = a[0] + (b[0] - a[0]) * t, yy = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; k.bar([x, yy + .2, z], [x, yy + 1.95, z], .028, 3); } } if (i % 4 === 0) k.s('concrete', 0xb0aa9c).box(p[0] - .22, p[0] + .22, y - .6, y + 2.05, p[1] - .22, p[1] + .22).s('concrete', 0x8d887d).box(p[0] - .3, p[0] + .3, y + 2.05, y + 2.18, p[1] - .3, p[1] + .3, ''); prev = [p[0], y, p[1]]; } else prev = null; if (i % 60 === 59) yield; }
    for (let i = 0; i < 28; i++) { const q = angles((i + .5) / 28), p = oval(A.a + 5.5, A.b + 5.5, q), X = A.x + p[0], Z = A.z + p[1]; if (!free(X, Z, 1.5) || inHouse(X, Z)) continue; const y = W.h ? W.h(X, Z) - A.y : 3, a = Math.atan2(p[0], p[1]); if (i % 2) lamp(k, p[0], y, p[1], 8, true, a); else bench(k, p[0], y, p[1], a); if (i % 7 === 3) { k.push(p[0] * .985, y, p[1] * .985 + 4, a); k.s('paint', 0xe9e9e4).box(-1.6, 1.6, 0, 2.7, -1.1, 1.1).s('paint', 0x1b4a92).box(-1.8, 1.8, 2.7, 2.95, -1.3, 1.5, ''); k.push(0, 0, 1.12).pan(-.01, .01, 0, .01).s('glass', 0x46505a); k.r = .9; k.q([-1.2, 1, 0], [1.2, 1, 0], [1.2, 2.1, 0], [-1.2, 2.1, 0]); k.pop().pop(); } } yield;
  }
};
const inHouse = (x, z) => { const B = W.b; if (!B) return false; const t = Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200); for (let i = W.bFirst[t]; i < W.bFirst[t + 1]; i++) { if (B.kind[i] === 8 || Math.hypot(B.x[i] - x, B.z[i] - z) > B.w[i] + B.d[i]) continue; const O = W.outline(i); let c = false; for (let a = 0, b = O.length - 1; a < O.length; b = a++) if (O[a][1] > z !== O[b][1] > z && x < (O[b][0] - O[a][0]) * (z - O[a][1]) / (O[b][1] - O[a][1]) + O[a][0]) c = !c; if (c) return true; } return false; };
export { inHouse }; export const PARTS = {};
const stadiumPlants = () => { const L = { bush: [], hedge: [], boxball: [] }; for (let i = 0; i < 170; i++) { const q = angles(i / 170), p = oval(A.a + 7.2, A.b + 7.2, q), x = A.x + p[0], z = A.z + p[1]; if (i % 61 < 3 || !free(x, z, 1.8) || inHouse(x, z)) continue; const y = W.h(x, z); if (i % 3 === 0) L.bush.push([x, y - .1, z, i, 1.15, 0, 0, 4.6 + (i * 7 % 5) * .4]); else L.hedge.push([x, y - .05, z, -Math.atan2(oval(A.a, A.b, q + .01)[1] - oval(A.a, A.b, q - .01)[1], oval(A.a, A.b, q + .01)[0] - oval(A.a, A.b, q - .01)[0]), 1]); } return L; };

// ================================================================ Sports Palace: a square hall under a wide shallow shell
const SP = { x: -1820.7, z: -2908.2, y: 449.2, a: -(-1.80 + Math.PI / 2) - Math.PI / 2 };
const palace = function* (k, near) {
  // local axes: x along the side facing the square in the south-west, z out of it
  const w = 45.4, H = 10.4, gl = (x, z) => { const [X, Z] = SL.to(x, z); return W.h ? W.h(X, Z) - SP.y : -1; };
  for (let s = 0; s < 4; s++) { k.push(0, 0, 0, s * Math.PI / 2); const n = 14, b = 2 * (w - 5) / n;
    // stone base to the falling ground, broad steps on the main side
    const lo = Math.min(gl(0, 0), ...[-1, 0, 1].map(u => { const c = C(s * Math.PI / 2), q = S(s * Math.PI / 2), x = u * w, z = w; return gl(c * x + q * z, -q * x + c * z); })) - 1.5;
    k.s('rough', 0x8f897d).q([-w, lo, w - 1], [w, lo, w - 1], [w, 0, w - 1], [-w, 0, w - 1]); k.s('pave', 0xaaa598).q([-w, 0, w - 1], [w, 0, w - 1], [w, 0, w - 9], [-w, 0, w - 9], [0, 1, 0]);
    k.s('concrete', 0xb5afa2); k.box(-w, w, -.35, 0, w - 1.2, w - .8, 'kb');
    // glazed gallery between piers
    k.ao = near ? (x, y) => .55 + .45 * Math.min(1, Math.max(0, (H + .5 - y) / 3.5)) : null;
    for (let i = 0; i < n; i++) { const x = -w + 5 + b * (i + .5); k.push(x, 0, w - 6); k.s('concrete', 0xc7c0b1, .25); if (!near) { k.pan(-b / 2, b / 2, 0, H, { x: 0, y: .3, w: b - 1, h: H - 1.2, fill: 'win' }); k.pop(); continue; }
      k.pan(-b / 2, b / 2, 0, 4.1, { x: 0, y: i % 3 === 1 ? .05 : .7, w: b - .9, h: i % 3 === 1 ? 3.4 : 2.75, d: .4, fill: i % 3 === 1 ? 'door' : 'win', dr: 0x53402f, fr: 0x5d5a52, mul: 3 }); k.pan(-b / 2, b / 2, 4.1, H, { x: 0, y: 4.5, w: b - .9, h: H - 5.1, d: .4, fill: 'win', fr: 0x5d5a52, mul: 3 });
      k.s('concrete', 0xd2ccbe, .3).prism([[-.3, 0], [.3, 0], [.62, H - .6], [-.62, H - .6]], 0, 3.4); k.s('concrete', 0xb5afa2, .2).box(-b / 2, b / 2, 4.0, 4.35, 0, .5, 'klr'); k.pop(); }
    k.ao = null; k.s('concrete', 0xc7c0b1, .2); for (const x of [-w + 2.5, w - 2.5]) k.box(x - 2.5, x + 2.5, 0, H, w - 6 - .01, w - 5.5, 'kbt');
    // eaves slab, raised a little in the middle of each side like a flat gable
    const m = near ? 16 : 6; k.s('concrete', 0xd6d1c5, .2); for (let i = 0; i < m; i++) { const f = u => H + .2 + 2.6 * (1 - (u / w) ** 2), a = -w + 2 * w * i / m, c = -w + 2 * w * (i + 1) / m; k.q([a, f(a) - 1.5 - (a / w) ** 2 * 0, w], [c, f(c) - 1.5, w], [c, f(c), w], [a, f(a), w]); k.q([a, f(a) - 1.5, w], [c, f(c) - 1.5, w], [c, H - .6, w - 6], [a, H - .6, w - 6], [0, -1, 0]); if (!near || i % 1 === 0) { k.with('tin', 0x8e9290, () => k.q([a, f(a), w], [c, f(c), w], [c * .72, H + 4.4, w * .72], [a * .72, H + 4.4, w * .72], [0, 1, 0])); } } k.pop(); yield; }
  k.s('tin', 0x8e9290).q([-w * .73, H + 4.38, w * .73], [w * .73, H + 4.38, w * .73], [w * .73, H + 4.38, -w * .73], [-w * .73, H + 4.38, -w * .73], [0, 1, 0]); k.s('concrete', 0xc7c0b1).lathe(0, 0, [[35.5, H + 3], [35.5, H + 6.1], [36.6, H + 6.2], [36.6, H + 6.9]], near ? 72 : 32); if (near) { for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; k.push(S(a) * 35.55, H + 4.3, C(a) * 35.55, a).s('glass', 0x46505a); k.r = rnd(); k.q([-1.15, 0, .03], [1.15, 0, .03], [1.15, 1.5, .03], [-1.15, 1.5, .03]); k.pop(); } yield; }
  const D = [], n = near ? 14 : 6, R = 36.6, rise = 9.5, rr = (R * R + rise * rise) / 2 / rise; for (let i = 0; i <= n; i++) { const r = R * (1 - i / n); D.push([r, H + 6.9 + Math.sqrt(rr * rr - r * r) - (rr - rise)]); } k.s('tin', 0xa4aaa9).lathe(0, 0, D, near ? 72 : 32, { soft: 1 });
  if (near) { k.s('tin', 0xb6bbb9); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; for (let j = 0; j < n - 2; j++) k.bar([S(a) * D[j][0], D[j][1] + .03, C(a) * D[j][0]], [S(a) * D[j + 1][0], D[j + 1][1] + .03, C(a) * D[j + 1][0]], .09, 3); } k.s('metal', 0xaeb2b0).cyl(0, 0, H + 16, H + 17.6, 2.6, 2.6, 20).cyl(0, 0, H + 17.6, H + 18, 3, .4, 20); yield;
    const st = [12, 15, .16, .36]; k.s('concrete', 0xb1aca0); for (const s of [0, 3]) { k.push(0, 0, 0, s * Math.PI / 2); const c = C(s * Math.PI / 2), q = S(s * Math.PI / 2), g = x => gl(q * (w + 5) + c * x, c * (w + 5) - q * x); const n2 = Math.max(3, Math.ceil(-Math.min(g(0), g(-14), g(14)) / .16) + 1); for (let i = 0; i < Math.min(n2, 34); i++) k.box(-16, 16, -(i + 1) * .16 - .6, -i * .16 - .16, w - 1 + i * .34, w - 1 + (i + 1) * .34 + .02, 'k'); for (const x of [-16.6, 16.6]) k.prism([[0, 0]].length ? [[x - .5, -7], [x + .5, -7], [x + .5, .5], [x - .5, .5]] : [], w - 1, w + 1.5); k.pop(); }
    for (let i = 0; i < 8; i++) { const [x, z] = i < 4 ? [-36 + i * 24, w + 13] : [w + 13, -36 + (i - 4) * 24], [X, Z] = SL.to(x, z); if (free(X, Z, 1.4) && !inHouse(X, Z)) lamp(k, x, gl(x, z), z, 7.5); } }
};
const SL = local(SP.x, SP.z, SP.a);

// ================================================================ University, first building: the true outline, white classical fronts, portico towards the garden
const U = { x: -1882, z: -1827.5, y: 457.4, a: 0 };     // middle of the portico; x along the front, z out into the garden
const UO = [[-1870.6, -1837.1], [-1876.1, -1838.5], [-1875, -1842.7], [-1880.1, -1844], [-1875.2, -1863], [-1872.9, -1862.4], [-1869.1, -1877.4], [-1899.4, -1884.7], [-1899.2, -1885.3], [-1911.8, -1888.5], [-1911.9, -1888], [-1942, -1896.4], [-1947.6, -1875.3], [-1944.5, -1874.5], [-1947.8, -1862], [-1953.8, -1863.6], [-1962, -1832.8], [-1955.9, -1831.2], [-1959.2, -1818.8], [-1961.9, -1819.5], [-1967.5, -1798.5], [-1953.2, -1794.7], [-1953, -1795.3], [-1936.6, -1791], [-1936.7, -1790.4], [-1908.4, -1783.5], [-1908.6, -1782.9], [-1894.5, -1779.3], [-1890.5, -1794.6], [-1892.5, -1795.1], [-1887.8, -1813.3], [-1883.1, -1812.1], [-1882, -1816.6], [-1876.3, -1815.2]];
{ const d = [-1870.6 + 1876.3, -1837.1 + 1815.2], l = Math.hypot(...d); U.a = Math.atan2(-d[1] / l, d[0] / l); U.x = (-1870.6 - 1876.3) / 2; U.z = (-1837.1 - 1815.2) / 2; }
const UL = local(U.x, U.z, U.a);
const uni = function* (k, near) {
  const O = UO.map(p => UL.from(...p)), gl = (x, z) => { const p = UL.to(x, z); return W.h ? W.h(...p) - U.y : -1; }, W0 = 0xe6e2d6, TR = 0xf0ede4, y1 = 1.2, y2 = 6.0, y3 = 10.6, y4 = 15.1, glow = .12;
  let ar = 0; for (let i = 0; i < O.length; i++) { const a = O[i], b = O[(i + 1) % O.length]; ar += a[0] * b[1] - b[0] * a[1]; } const P = ar > 0 ? [...O].reverse() : O;     // now walls run left to right for somebody outside
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) continue; const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), portico = Math.abs(a[1]) < .5 && Math.abs(b[1]) < .5 && L > 20; k.push((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, yaw); const lo = Math.min(gl(...a), gl(...b), gl((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) - 1, h = L / 2;
    if (portico) { k.pop(); continue; }
    k.ao = near ? (x, y) => .72 + .28 * Math.min(1, Math.max(0, (y - lo - 1) / 2.5)) : null; k.s('rough', 0x6f6a61).q([-h, lo, .12], [h, lo, .12], [h, y1, .12], [-h, y1, .12]); k.s('ashlar', 0x9a958a).box(-h, h, y1, y1 + .22, 0, .2, 'klr');
    const n = Math.max(1, Math.round(L / 3.7)), w = L / n; for (let j = 0; j < n; j++) { const x = -h + w * (j + .5), ok = L > 2.6; k.push(x, 0, 0); 
      k.s('plaster', W0, glow); const ww = Math.min(1.5, w * .42); k.pan(-w / 2, w / 2, y1 + .22, y2, ok ? { x: 0, y: y1 + 1.2, w: ww, h: 2.5, arch: near, d: .32, fill: 'win', fr: 0xe6e3da, mul: 1 } : null); k.pan(-w / 2, w / 2, y2, y3, ok ? { x: 0, y: y2 + 1, w: ww, h: 2.7, d: .28, fill: 'win', trim: near && .2, tc: TR, fr: 0xe6e3da, mul: 1 } : null); k.pan(-w / 2, w / 2, y3, y4, ok ? { x: 0, y: y3 + .9, w: ww, h: 2.3, d: .28, fill: 'win', trim: near && .16, tc: TR, fr: 0xe6e3da, mul: 1 } : null);
      if (near) { // banded courses below, flat pilasters above
        k.s('plaster', TR, glow); for (let q = 0; q < 6; q++) { const yy = y1 + .45 + q * .72; for (const s of [-1, 1]) { const xa = s * (ww / 2 + .16), xb = s * w / 2; if (Math.abs(xb) - Math.abs(xa) > .1) k.box(Math.min(xa, xb), Math.max(xa, xb), yy, yy + .6, 0, .06, 'klr' + (s < 0 ? '' : '')); } } if (L > 9) { k.box(-w / 2 - .26, -w / 2 + .26, y2 + .3, y4 - .3, 0, .13, 'kb'); k.box(-w / 2 - .36, -w / 2 + .36, y4 - .75, y4 - .3, 0, .22, 'k'); k.box(-w / 2 - .34, -w / 2 + .34, y2 + .3, y2 + .7, 0, .2, 'kb'); } }
      k.pop(); }
    k.s('plaster', TR, glow); if (near) { k.box(-h, h, y2 - .12, y2 + .3, 0, .18, 'klr').box(-h - .1, h + .1, y4 - .3, y4 + .35, 0, .2, 'k').box(-h - .3, h + .3, y4 + .6, y4 + .9, 0, .62, 'k'); const m = Math.round(L / .55); for (let j = 0; j < m; j++) { const x = -h + L * (j + .5) / m; k.box(x - .13, x + .13, y4 + .35, y4 + .6, 0, .42, 'k'); } } else k.box(-h, h, y4, y4 + .9, 0, .5, 'k'); k.q([-h, y4, 0], [h, y4, 0], [h, y4 + 1.9, 0], [-h, y4 + 1.9, 0]); if (near) { k.box(-h, h, y4 + 1.75, y4 + 1.9, -.35, .12, 'b'); k.q([h, y4 + .8, -.3], [-h, y4 + .8, -.3], [-h, y4 + 1.8, -.3], [h, y4 + 1.8, -.3]); } k.ao = null; k.pop(); yield;
  }
  // roof of painted sheet round two courts
  const holes = [[[-20, -26], [-20, -60], [-4, -60], [-4, -26]], [[14, -26], [14, -60], [30, -60], [30, -26]]]; k.s('tin', 0x7d4a3c); k.plan(P, 0, y4 + .85, { side: 0, holes }); for (const h of holes) { const [x0, z1] = h[0], [x1, z0] = h[2]; for (const [a, b, c, d, o] of [[x0, z0, x1, z0, [0, 0, 1]], [x0, z1, x1, z1, [0, 0, -1]], [x0, z0, x0, z1, [1, 0, 0]], [x1, z0, x1, z1, [-1, 0, 0]]]) { const L = Math.hypot(c - a, d - b), n = Math.round(L / 4); k.push((a + c) / 2, 0, (b + d) / 2, Math.atan2(o[0], o[2])); for (let j = 0; j < n; j++) { k.push(-L / 2 + L * (j + .5) / n, 0, 0).s('plaster', 0xd9cfae); for (let f = 0; f < 3; f++) { const y = 1.4 + f * 4.7; k.pan(-L / n / 2, L / n / 2, f ? y : -1, f === 2 ? y4 + .85 : y + 4.7, near ? { x: 0, y: y + 1, w: 1.4, h: 2.4, d: .2, fill: 'win', mul: 1 } : f ? { x: 0, y: y + 1, w: 1.6, h: 2.4, fill: 'win' } : null); } k.pop(); } k.pop(); } k.s('pave', 0x8d897f).q([x0, .1, z1], [x1, .1, z1], [x1, .1, z0], [x0, .1, z0], [0, 1, 0]); } yield;
  // hipped ridges so that it does not read as one flat lid from above
  k.s('tin', 0x8a5444); for (const [x0, x1, z0, z1] of [[-47, 44, -21, -8], [-47, 44, -78, -65], [-2, 12, -62, -24]]) { const alongX = x1 - x0 > z1 - z0, y = y4 + .9, t = y + 2.3, r = Math.min(x1 - x0, z1 - z0) / 2; if (alongX) { const m = (z0 + z1) / 2; k.q([x0, y, z1], [x1, y, z1], [x1 - r, t, m], [x0 + r, t, m], [0, 1, 0]).q([x0, y, z0], [x1, y, z0], [x1 - r, t, m], [x0 + r, t, m], [0, 1, 0]).q([x0, y, z0], [x0, y, z1], [x0 + r, t, m], [x0 + r, t, m - .01], [0, 1, 0]).q([x1, y, z0], [x1, y, z1], [x1 - r, t, m], [x1 - r, t, m - .01], [0, 1, 0]); } else { const m = (x0 + x1) / 2; k.q([x0, y, z0], [x0, y, z1], [m, t, z1], [m, t, z0], [0, 1, 0]).q([x1, y, z0], [x1, y, z1], [m, t, z1], [m, t, z0], [0, 1, 0]); } }
  // portico: six columns standing on the ground floor's arcade, plain attic above
  const h = 11.2, g = 5.6; k.s('plaster', W0, .3); const n = 7, w = 2 * h / n;
  for (let j = 0; j < n; j++) { const x = -h + w * (j + .5); k.push(x, 0, 0); k.s('plaster', W0, .3).pan(-w / 2, w / 2, -2, y2, { x: 0, y: y1, w: 1.9, h: 3.9, arch: near, d: .8, fill: j > 1 && j < 5 ? 'door' : 'win', dr: 0x5a3b26, fr: 0xddd9ce, trim: near && .22, tc: TR, mul: 1 }); k.push(0, 0, -g); k.pan(-w / 2, w / 2, y2, y4, { x: 0, y: y2 + .25, w: 1.7, h: 5.4, arch: near, d: .3, fill: 'win', fr: 0xe6e3da, trim: near && .2, tc: TR, mul: 1 }); k.pop().pop(); }
  for (const s of [-1, 1]) { k.push(s * h, 0, -g / 2, s * Math.PI / 2).s('plaster', W0, .2).pan(-g / 2, g / 2, y2, y4, near ? { x: 0, y: y2 + .4, w: 1.9, h: 6, arch: 1, d: .3, fill: 'win', mul: 1 } : null).q([-g / 2, -2, 0], [g / 2, -2, 0], [g / 2, y2, 0], [-g / 2, y2, 0]); k.pop(); if (near) k.push(s * (h - .45), 0, -g / 2, -s * Math.PI / 2).s('plaster', W0, .2).pan(-g / 2, g / 2, y2, y4, { x: 0, y: y2 + .4, w: 1.9, h: 6, arch: 1, d: .1, fill: 'win', trim: .16, tc: TR, mul: 1 }).pop(); } k.s('pave', 0xb9b4a8).q([-h, y2 + .02, 0], [h, y2 + .02, 0], [h, y2 + .02, -g], [-h, y2 + .02, -g], [0, 1, 0]);
  for (let j = 0; j <= n - 1; j++) if (j) { const x = -h + w * j; k.s('plaster', TR, .4); near ? k.box(x - .68, x + .68, y2, y2 + .3, -1.55, -.2).lathe(x, -.87, [[.64, y2 + .3], [.66, y2 + .42], [.58, y2 + .5], [.52, y2 + .62], [.52, y2 + 3], [.43, y4 - 1.25], [.5, y4 - 1.2], [.43, y4 - 1.1]], 20).lathe(x, -.87, [[.43, y4 - 1.1], [.5, y4 - .8], [.72, y4 - .32], [.62, y4 - .3]], 12).box(x - .72, x + .72, y4 - .32, y4 - .12, -1.6, -.14, '') : k.cyl(x, -.87, y2, y4, .55, .45, 6, false); if (near) for (let q = 0; q < 8; q++) { const a = q / 8 * TAU; k.bar([x + S(a) * .46, y4 - 1, -.87 + C(a) * .46], [x + S(a) * .74, y4 - .42, -.87 + C(a) * .74], .13, 3); } }
  k.s('plaster', TR, .3); if (near) { k.box(-h - .1, h + .1, y2 - .1, y2 + .02, -.1, .3, 'k'); for (let j = 0; j < n; j++) { const x0 = -h + w * j + .8, x1 = x0 + w - 1.6; k.box(x0, x1, y2 + .02, y2 + .16, -.55, -.25, '').box(x0, x1, y2 + .98, y2 + 1.12, -.6, -.2, ''); for (let q = 0; q < 6; q++) k.lathe(x0 + (x1 - x0) * (q + .5) / 6, -.4, [[.08, y2 + .16], [.12, y2 + .35], [.06, y2 + .7], [.09, y2 + .98]], 7); } }
  k.box(-h - .25, h + .25, y4 - .12, y4 + 1.1, -g, 0, '').box(-h - .7, h + .7, y4 + 1.1, y4 + 1.5, -g, .7, '').box(-h, h, y4 + 1.5, y4 + 3.3, -g, -.35, 'b').box(-h - .15, h + .15, y4 + 3.3, y4 + 3.55, -g - .1, -.2, ''); if (near) for (let j = 0; j < 40; j++) k.box(-h + 2 * h * (j + .5) / 40 - .14, -h + 2 * h * (j + .5) / 40 + .14, y4 + .85, y4 + 1.1, 0, .42, 'k'); yield;
  if (near) { // steps, cheek walls with lamps, walk, statues of the founders, lawns with hedges
    const gy = gl(0, 9), nst = Math.max(6, Math.ceil((y1 - gy) / .155)); k.s('ashlar', 0xa8a296); for (let i = 0; i < nst; i++) k.box(-8, 8, y1 - (i + 1) * .155 - 1, y1 - i * .155 - .01, 0 + i * .34 + (i ? 1.4 : 0), 1.4 + (i + 1) * .34 + .02, 'k'); for (const s of [-1, 1]) { const zz = 1.4 + nst * .34; k.s('ashlar', 0xb4aea1).push(s * 8.6, 0, 0).box(-.6, .6, gy - 1, y1 + .5, 0, zz * .55).box(-.6, .6, gy - 1, gy + 1, zz * .55, zz + .3).pop(); k.push(s * 8.6, gy + 1, zz - .3).s('metal', 0x23282a).cyl(0, 0, 0, .4, .22, .12, 10).cyl(0, 0, .4, 2.6, .07, .05, 8).s('lamp', 0xffe9c2); k.r = .8; k.lathe(0, 0, [[.0, 2.6], [.17, 2.7], [.22, 2.95], [.14, 3.18], [0, 3.22]], 12, { soft: 1 }); k.pop(); }
    for (let i = 0; i < 22; i++) { const z0 = 6 + i * 1.6, z1 = z0 + 1.6; k.s('pave', 0xa9a498).q([-3.2, gl(-3.2, z0) + .04, z0], [3.2, gl(3.2, z0) + .04, z0], [3.2, gl(3.2, z1) + .04, z1], [-3.2, gl(-3.2, z1) + .04, z1], [0, 1, 0]); }
    for (const [x, tall] of [[-13, 0], [13, 1]]) { const z = 11, y = gl(x, z); k.push(x, y, z).s('ashlar', 0x8f8a80).box(-1.5, 1.5, -.5, .25, -1.5, 1.5).box(-.75, .75, .25, 2.5, -.75, .75).box(-.9, .9, 2.5, 2.68, -.9, .9, ''); figure(k, 2.68, 1.35, 0x3a3d35); k.pop(); }
    for (let i = 0; i < 8; i++) { const x = (i % 2 ? 1 : -1) * 4.6, z = 11 + (i >> 1) * 7, p = UL.to(x, z); if (free(...p, .3)) i % 4 < 2 ? bench(k, x, gl(x, z), z, i % 2 ? -Math.PI / 2 : Math.PI / 2) : lamp(k, x, gl(x, z), z, 4.4, false); } }
};
// A standing man in a long coat, cast in bronze
export const figure = (k, y, s = 1, col = 0x3c3f38) => { k.push(0, y, 0).s('metal', col); const e = R => R.map(([r, h]) => [r * s, h * s]); k.lathe(0, 0, e([[.3, 0], [.34, .06], [.27, .5], [.25, .95], [.27, 1.15], [.29, 1.4], [.2, 1.52], [.075, 1.56], [.07, 1.64]]), 12, { soft: 1 }).lathe(0, .015 * s, e([[.0, 1.6], [.08, 1.64], [.105, 1.74], [.1, 1.84], [.05, 1.91], [0, 1.92]]), 12, { soft: 1 }); for (const q of [-1, 1]) k.bar([q * .28 * s, 1.42 * s, 0], [q * .36 * s, 1.08 * s, .05 * s], .14 * s, 6).bar([q * .36 * s, 1.1 * s, .05 * s], [q * .16 * s, .98 * s, .27 * s], .11 * s, 6); k.box(-.12 * s, .1 * s, .9 * s, 1.15 * s, .24 * s, .3 * s, ''); k.pop(); };
const uniPlants = () => { const L = { hedge: [], bush: [], boxball: [], geranium: [] }, put = (t, x, z, a, s, o) => { const p = UL.to(x, z); if (free(...p, 1) && !inHouse(...p)) L[t].push([p[0], W.h(...p) - .04, p[1], a, s, 0, 0, o || 1]); }; for (let i = 0; i < 26; i++) for (const s of [-1, 1]) { put('hedge', s * 3.9, 8 + i, U.a + Math.PI / 2, 1); if (i < 24) put('hedge', s * (5 + i), 7.5, U.a, 1); } for (let i = 0; i < 12; i++) { put('boxball', (i % 2 ? 1 : -1) * 6, 9 + (i >> 1) * 4, i, 1.1); put('geranium', (i % 2 ? 1 : -1) * (11.4 + (i >> 1) * .7), 8.8, i, 1.1); put('bush', (i % 2 ? 1 : -1) * (16 + (i >> 1) * 5), 5, i, 1.7); } return L; };

Object.assign(PARTS, { stadium, palace, uni });
// ================================================================
export const ids = ['stadium', 'sportspalace', 'university'];
export const clear = cleared([[-972.1, -3376.5], [-970.2, -3202], [-903.7, -3290.7], [-1044.2, -3289.3], [SP.x, SP.z], [-1915.7, -1837.2], [-1884.9, -1829.1], [-1877, -1826.8, 5]], () => {
  // the field lies in a hollow: flat inside the ring, rising to the streets under the stands
  level(A.x, A.z, 125, (x, z, h) => { const t = ringT(x - A.x, z - A.z), s = Math.min(1, t / .68); return h + (A.y - .2 - h) * (1 - s * s * (3 - 2 * s)); });
  // the university's garden: lawns either side of the walk, planes, cedars and limes between them
  for (const s of [-1, 1]) lawn([[4.4, 8], [40, 8], [40, 22], [4.4, 22]].map(([x, z]) => UL.to(s * x, z))), lawn([[4.4, 25], [38, 25], [36, 44], [4.4, 44]].map(([x, z]) => UL.to(s * x, z)));
  const L = []; for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, x = s * (8 + (i >> 1) % 6 * 5.6 + (i * 7 % 5) * .5), z = [13.5, 29, 40][(i >> 1) / 6 | 0] + (i * 3 % 4) - 1.5; if (Math.abs(x) < 17 && z < 16) continue; const p = UL.to(x, z); if (free(...p, .8) && !inHouse(...p)) L.push([...p, i % 5 === 2 ? 1 : 0]); } trees(L);
});
export const ring = (sol, L, r) => { for (let i = 0; i < L.length; i++) stopWall(sol, L[i], L[(i + 1) % L.length], r); };
export function build(ctx) {
  const { group, tex, solids } = ctx, add = (id, o) => { group.add(new Spot(o, tex)); ctx.place(id, o.x, o.z, o.y); };
  add('stadium', { x: A.x, y: A.y, z: A.z, r: 104, make: stadium, plants: stadiumPlants }); add('sportspalace', { x: SP.x, y: SP.y, z: SP.z, a: SP.a, r: 50, make: palace }); add('university', { x: U.x, y: U.y, z: U.z, a: U.a, r: 60, make: uni, plants: uniPlants });
  for (let i = 0; i < 180; i++) { const q = angles(i / 180), p = oval(A.ia + (A.a - A.ia) * .68, A.ib + (A.b - A.ib) * .68, q); solids.push([A.x + p[0], A.z + p[1], 2]); } for (let i = 0; i < A.N; i++) { const q = angles(i / A.N), a = oval(A.ia, A.ib, q), b = oval(A.a, A.b, q); solids.push([A.x + a[0] + (b[0] - a[0]) * .82, A.z + a[1] + (b[1] - a[1]) * .82, .9]); }
  const w = 41; ring(solids, [[-w, -w], [w, -w], [w, w], [-w, w]].map(p => SL.to(...p)), 2.4); ring(solids, UO.map(p => { const [x, z] = UL.from(...p); return UL.to(x * .975, z - (z > -30 ? 2 : -2)); }), 2);
}
export function update() { }
// One by itself for the lab: { "p": { "what": "stadium" } }, standing on flat ground
export async function lab({ scene, tex, p, ground }) {
  const o = { stadium: { r: 104, make: stadium }, palace: { r: 50, make: palace }, uni: { r: 60, make: uni } }[p.what || 'stadium']; if (ground) ground.position.y = p.what === 'stadium' || !p.what ? 3 : -1.02; if (ground) { ground.scale.set(4, 1, 4); if (!p.what || p.what === 'stadium') ground.visible = false; } const s = new Spot({ x: 0, y: 0, z: 0, show: p.far ? -1 : 900, ...o }, tex); scene.add(s); if (p.ground !== undefined) ground.position.y = p.ground; window.spot = s;
}
