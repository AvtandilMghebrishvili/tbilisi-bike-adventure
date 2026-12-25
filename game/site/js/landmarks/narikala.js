// Narikala: the ruined fortress on its ridge, St Nicholas inside it, and Kartlis Deda on the Sololaki crest.
// Also holds the small workshop (Geo, stone, piece) that baths.js builds with.
import { turn, whole } from '../turn.js';
import * as T from '../../lib/three.module.js';
import { glb } from '../unpack.js';
import { W, along } from '../world.js';
import { shared } from '../sky.js';
import { OWN, SCALE } from '../textures.js';
import { wall as stopWall } from '../solids.js';

export const ids = ['narikala', 'mother'];
const LL = (x, z) => [x / (111320 * Math.cos(41.6934 * Math.PI / 180)) + 44.8015, 41.6934 - z / 111060];
export const clear = [[632, 609, 4], [600, 659, 3], [626, 640, 3], [636, 656, 3], [265, 595, 2.5]].map(([x, z, r]) => [...LL(x, z), r]);

// ---------- workshop ----------
const { PI, sin, cos, abs, min, max, hypot, floor: fl, atan2, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const vn = (x, y) => { const i = fl(x), j = fl(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
export const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1013904223 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
// Surfaces: 0-15 are the city's wall layers (textures.js), then ours
export const S = { plaster: 0, brick: 1, concrete: 2, ashlar: 3, tiles: 4, tin: 5, peeling: 6, thinbrick: 7, tuff: 8, eclar: 9, rough: 11, wood: 13, bitumen: 14, rubble: 16, majolica: 17, plain: 18, glass: 19, enamel: 20 };
export class Geo {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.M = []; this.I = []; this.n = 0; this.c = [1, 1, 1]; this.m = [1, 0, 0, 0]; this.at(0, 0, 0); }
  // surface, patches of brick in rubble (0-1) or region of the majolica sheet, night flood light (0-1)
  mat(layer, k = 0, flood = 0, own = true) { this.m = [layer, k, flood, 0]; if (own && layer < 16) this.c = [...OWN[layer]]; else if (own && layer === 16) this.c = [.45, .33, .215]; return this; }
  col(h, k = 1) { const c = new T.Color(h); this.c = [c.r * k, c.g * k, c.b * k]; return this; }
  tint(k, g = k, b = k) { this.c = [this.c[0] * k, this.c[1] * g, this.c[2] * b]; return this; }
  at(x, y, z, a = 0) { this.o = [x, y, z, cos(a), sin(a), a]; return this; }          // local +z looks along (sin a, cos a)
  v(x, y, z, nx, ny, nz, u, w, s = 1) { const [ox, oy, oz, c, q] = this.o; this.P.push(ox + x * c + z * q, oy + y, oz - x * q + z * c); this.N.push(nx * c + nz * q, ny, -nx * q + nz * c); this.C.push(this.c[0] * s, this.c[1] * s, this.c[2] * s); this.U.push(u, w); this.M.push(...this.m); return this.n++; }
  tri(a, b, c) { this.I.push(a, b, c); } quad(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
  // Flat polygon, points turning left seen from outside; picture runs level and up the slope
  poly(p, s = 1) { const [a, b] = p, c = p[2], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = hypot(...n) || 1; n = n.map(v => v / l); let r = hypot(n[0], n[2]) < .05 ? [1, 0, 0] : [n[2] / hypot(n[0], n[2]), 0, -n[0] / hypot(n[0], n[2])]; const up = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]], q = p.map((v, i) => this.v(...v, ...n, v[0] * r[0] + v[1] * r[1] + v[2] * r[2], v[0] * up[0] + v[1] * up[1] + v[2] * up[2], Array.isArray(s) ? s[i] : s)); for (let i = 1; i < q.length - 1; i++) this.tri(q[0], q[i], q[i + 1]); return this; }
  box(x, y, z, w, h, d, sb = 1, a = 0) { const c = cos(a), s = sin(a), X = w / 2, Z = d / 2, g = (u, v, t) => [x + u * c + t * s, y + v, z - u * s + t * c]; for (const [A, B] of [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]]) this.poly([g(A[0], 0, A[1]), g(B[0], 0, B[1]), g(B[0], h, B[1]), g(A[0], h, A[1])], [sb, sb, 1, 1]); return this.poly([g(-X, h, Z), g(X, h, Z), g(X, h, -Z), g(-X, h, -Z)]); }
  // Turned body: profile [[r, y, shade?], …] from below up; flat = facets
  lathe(pr, seg, o = {}) { const { x = 0, z = 0, a0 = 0, a1 = 2 * PI, flat = 0, wob = 0, us = 1 } = o; const L = [0]; for (let i = 1; i < pr.length; i++) L.push(L[i - 1] + hypot(pr[i][0] - pr[i - 1][0], pr[i][1] - pr[i - 1][1])); const R = max(...pr.map(p => p[0])); let prev = null;
    for (let i = 0; i <= seg; i++) { for (const side of flat ? (i === 0 ? [1] : i === seg ? [-1] : [-1, 1]) : [0]) { const t = a0 + (a1 - a0) * i / seg, tn = t + side * (a1 - a0) / seg / 2, row = pr.map((p, j) => { const q = pr[min(j + 1, pr.length - 1)], b = pr[max(j - 1, 0)], dy = q[1] - b[1], dr = q[0] - b[0], l = hypot(dy, dr) || 1, r = p[0] + (wob ? wob * (vn(t * R * .9 + 50, p[1] * .9) - .5) : 0); return this.v(x + sin(t) * r, p[1], z + cos(t) * r, sin(tn) * dy / l, -dr / l, cos(tn) * dy / l, t * R * us, L[j], p[2] ?? 1); }); if (prev && side <= 0) for (let j = 0; j < pr.length - 1; j++) this.quad(prev[j], row[j], row[j + 1], prev[j + 1]); prev = row; } } return this; }
  // Wall w × h standing at z = 0 with openings let in: { x, y, w, h, arch: 'round'|'point'|'persian'|'', d depth, fill(geo, hole), trim }
  panel(w, h, holes = [], o = {}) { const sh = new T.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(p => new T.Vector2(...p))); const uv = o.uv || ((x, y) => [x, y]); const H = holes.map(q => outline(q, o.fine ?? 1)); for (const p of H) sh.holes.push(new T.Path(p.map(a => new T.Vector2(...a)))); if (o.top) { const pts = o.top.map(p => new T.Vector2(...p)); sh.curves = []; sh.setFromPoints([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), ...pts]); }
    const g = new T.ShapeGeometry(sh), p = g.attributes.position, b = this.n; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); this.v(x, y, 0, 0, 0, 1, ...uv(x, y), o.base ? mix(o.base, 1, sst(0, 1.4, y)) : 1); } const ix = g.index.array; for (let i = 0; i < ix.length; i++) this.I.push(b + ix[i]);
    holes.forEach((q, k) => { const O = H[k], d = q.d ?? .3, keep = [this.c, this.m]; for (let i = 0; i < O.length; i++) { const a = O[i], c = O[(i + 1) % O.length], l = hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / l, ny = (c[0] - a[0]) / l; const A = this.v(a[0], a[1], 0, nx, ny, 0, a[1] + a[0], 0, .8), B = this.v(c[0], c[1], 0, nx, ny, 0, c[1] + c[0], 0, .8), C = this.v(c[0], c[1], -d, nx, ny, 0, c[1] + c[0], d, .45), D = this.v(a[0], a[1], -d, nx, ny, 0, a[1] + a[0], d, .45); this.quad(A, D, C, B); }
      if (q.trim) { const t = q.trim, G = outline({ ...q, w: q.w + 2 * t, h: q.h + t, y: q.y - (q.sill ? t : 0) }, o.fine ?? 1), e = q.ex ?? .07; if (q.tm) [this.c, this.m] = q.tm; for (let i = 0; i < O.length - (q.sill ? 0 : 1); i++) { const j = (i + 1) % O.length, a = O[i], c = O[j], A = G[i], C = G[j]; this.poly([[a[0], a[1], e], [c[0], c[1], e], [C[0], C[1], e], [A[0], A[1], e]].reverse()); this.poly([[C[0], C[1], 0], [C[0], C[1], e], [A[0], A[1], e], [A[0], A[1], 0]].reverse(), .8); this.poly([[a[0], a[1], -.02], [a[0], a[1], e], [c[0], c[1], e], [c[0], c[1], -.02]].reverse(), .8); } [this.c, this.m] = keep; }
      if (q.fill) q.fill(this, q, O, d); [this.c, this.m] = keep; }); return this; }
  geometry() { const g = new T.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); f('position', this.P, 3); f('normal', this.N, 3); f('color', this.C, 3); f('aU', this.U, 2); f('aM', this.M, 4); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
  mesh(mat) { const m = new T.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m; }
}
// Outline of an opening, bottom left first, going right: turns left
export function outline(q, fine = 1) {
  const { x, y, w, h, arch } = q, r = w / 2, L = [[x - r, y], [x + r, y]]; if (!arch) return [...L, [x + r, y + h], [x - r, y + h]]; const n = max(3, Math.round((w > 2 ? 9 : 6) * fine));
  if (arch === 'round') { const s = y + h - r; for (let i = 0; i <= 2 * n; i++) { const t = i / (2 * n) * PI; L.push([x + cos(t) * r, s + sin(t) * r]); } return L; }
  const k = arch === 'persian' ? .62 : .95, R = x + r, s = y + h - w * k; // four-centred Persian head, or a steep Gothic one
  const f = t => arch === 'persian' ? [r * (1 - t ** 2.6 * .42 - .58 * t ** 5.5), w * k * (t < .5 ? sin(t * PI * .5) * 1.06 * .8 : mix(sin(.25 * PI) * 1.06 * .8, 1, ((t - .5) * 2) ** 1.05))] : [-r + w * cos(t * PI / 3), w * k * sin(t * PI / 3) / .866]; // fraction t from spring to crown
  for (let i = 0; i <= n; i++) { const [a, b] = f(i / n); L.push([x + a, s + b]); } for (let i = n - 1; i >= 0; i--) { const [a, b] = f(i / n); L.push([x - a, s + b]); } return L;
}
// Ready-made fillings
export const FILL = {
  dark: (g, q, O, d) => { g.mat(S.plain).col(0x0d0c0b); g.poly(O.map(p => [p[0], p[1], -d + .01])); },
  // pane with bars; lit: share of light at night
  pane: (lit = .5, bars = 0x4a3526, nx = 2, ny = 3) => (g, q, O, d) => { g.mat(S.glass, lit).col(0x20282b); { const cy = q.y + q.h / 2; g.poly(O.map(p => [q.x + (p[0] - q.x) * 1.12, cy + (p[1] - cy) * 1.06, -d - .015])); } g.mat(S.wood, 0, 0, false).col(bars); const w = q.w, h = q.h, z = -d + .07; for (let i = 0; i <= nx; i++) { const x = q.x - w / 2 + w * i / nx, top = q.arch ? h - w * .5 * abs(i / nx * 2 - 1) - .06 : h; g.box(x + (i === 0 ? .04 : i === nx ? -.04 : 0), q.y, z, i % nx ? .05 : .09, top, .06); } for (let j = 0; j <= ny; j++) g.box(q.x, q.y + (h - (q.arch ? w * .45 : .08)) * j / ny, z, w, .06, .06); },
  door: (c = 0x5a3820) => (g, q, O, d) => { g.mat(S.wood, 0, 0, false).col(c); g.poly(O.map(p => [p[0], p[1], -d + .02])); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) g.box(q.x + (i - .5) * q.w * .48, q.y + .18 + j * (q.h * .72) / 3, -d + .05, q.w * .34, q.h * .72 / 3 - .14, .07); g.mat(S.enamel).col(0x8c6a30); g.box(q.x + .06, q.y + 1.02, -d + .1, .05, .16, .07); },
};
const dot = (...c) => Object.assign(new T.DataTexture(new Uint8Array([...c, 255]), 1, 1), { needsUpdate: true }), DOT = { uRub: [81, 59, 38], uRubN: [128, 128, 230], uTile: [26, 105, 125] };   // stand-ins until the pictures are here
let MAT = null; export const sheets = { uRub: { value: null }, uRubN: { value: null }, uTile: { value: null } };
export function stone(tex) {
  if (MAT) return MAT; const m = MAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, shadowSide: T.DoubleSide }); for (const k in sheets) sheets[k].value ||= dot(...DOT[k]);
  const u = { uTex: { value: tex.wall }, uNor: { value: tex.wallN }, uSc: { value: [...SCALE] } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, sheets, { uNight: shared.uNight });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aU; attribute vec4 aM; varying vec2 vQ; varying vec3 vW; flat varying vec4 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=aU; vM=aM; vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uTex,uNor; uniform sampler2D uRub,uRubN,uTile; uniform float uSc[16]; uniform float uNight; varying vec2 vQ; varying vec3 vW; flat varying vec4 vM; vec3 gN,gE; float gAO,gRo,gMe;
      float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vno(vec2 p){ vec2 i=floor(p),f=fract(p); f*=f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <map_fragment>', '').replace('#include <color_fragment>', `
      { int L=int(vM.x+.5); vec3 c=vColor.rgb; gN=vec3(0.,0.,1.); gE=vec3(0.); gAO=1.; gRo=.92; gMe=0.; vec2 dx=dFdx(vQ),dy=dFdy(vQ); float px=max(length(dx),length(dy)), fine=1.-smoothstep(.03,.12,px); vec3 wn=normalize(cross(dFdx(vW),dFdy(vW)));
        vec2 w2=vec2(vW.x+vW.z*.7,vW.y); float n1=vno(w2*.23),n2=vno(w2*1.1+7.),n3=vno(vec2(w2.x*2.3,vW.y*.22));
        if(L<16){ float sc=uSc[L]; vec3 q=vec3(vQ*sc,float(L)); c*=textureGrad(uTex,q,dx*sc,dy*sc).rgb*2.5; vec4 n=textureGrad(uNor,q,dx*sc,dy*sc); gN.xy=(n.xy*2.-1.)*fine; gAO=mix(1.,n.z,.75); gRo=mix(.9,n.w,.6); c*=.80+.26*n1+.14*n2; if(L==5) { gMe=.25; gRo=.55; } else c*=mix(1.,.72,smoothstep(.62,.9,n3)*(1.-abs(wn.y))); }
        else if(L==16){ float sc=.42; vec2 q=vQ*sc; vec3 a=textureGrad(uRub,q,dx*sc,dy*sc).rgb/vec3(.319,.232,.147); vec3 an=textureGrad(uRubN,q,dx*sc,dy*sc).rgb; vec3 b=textureGrad(uTex,vec3(vQ*.62,1.),dx*.62,dy*.62).rgb*2.5; vec4 bn=textureGrad(uNor,vec3(vQ*.62,1.),dx*.62,dy*.62);
          // courses of brick between the stone, and brick repairs
          float ed=(vno(w2*3.1)-.5)*.10+(n2-.5)*.10, band=smoothstep(.425,.445,abs(fract(vW.y*.17+n1*.08)-.5)+ed*.35), pat=smoothstep(.56,.60,vno(w2*.16+31.)*.75+n1*.2+ed); float k=clamp(max(band*step(.45,vno(vec2(w2.x*.07,3.)+vM.y*3.)),pat)*step(.01,vM.y)+step(.95,vM.y),0.,1.);
          c=mix(c*a,vec3(.375,.215,.135)*b*dot(c,vec3(1.1)),k); gN.xy=mix(an.xy*2.-1.,bn.xy*2.-1.,k)*fine*1.25; gAO=mix(an.z,bn.z,k); c*=.74+.32*n1+.20*n2; c=mix(c,c*vec3(.55,.55,.52),smoothstep(.58,.9,n3)*.75*(1.-abs(wn.y))); c=mix(c,vec3(.15,.155,.07),smoothstep(.45,.95,wn.y)*(.35+.6*n2)*.75); }
        else if(L==17){ int r=int(vM.y+.5); vec4 b=r==0?vec4(0.,0.,.5,.5):r==1?vec4(.5,0.,.5,.5):r==2?vec4(0.,.5,1.,.125):r==3?vec4(0.,.625,1.,.0625):r==4?vec4(0.,.6875,1.,.0625):vec4(0.,.75,1.,.25); vec2 f=fract(vQ); f=clamp(f,.004,.996); vec2 q=b.xy+vec2(f.x,1.-f.y)*b.zw; q.y=1.-q.y; c*=textureGrad(uTile,q,dx*b.zw,dy*b.zw).rgb; c*=.86+.2*n2; gRo=.24+.2*n2; gN.xy=(vec2(n2,n1)-.5)*.05; }
        else if(L==19){ float r=h21(floor(vW.xz*.45)+floor(vW.y*.3)); gRo=.07; gE=vec3(1.,.62,.30)*uNight*step(r,vM.y)*.5; }
        else if(L==20){ gRo=.38; c*=.9+.2*n2; } else { c*=.9+.2*n2; }
        // floodlights stand at the foot of the walls: warm, strongest low down
        gE+=c*vec3(1.,.66,.34)*uNight*vM.z*(1.+.5*n1)*(.35+.65*gAO); diffuseColor.rgb=clamp(c,0.,.92); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMe;')
      .replace('#include <normal_fragment_maps>', '{ vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), t=cross(up,normal); if(length(t)<.08) t=(viewMatrix*vec4(1.,0.,0.,0.)).xyz; t=normalize(t); vec3 b=cross(normal,t); normal=normalize(normal*max(gN.z,.2)+t*gN.x+b*gN.y); }')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gAO;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;');
  };
  m.customProgramCacheKey = () => 'lm-stone'; return m;
}
export async function sheet(k, url, srgb) { if (sheets[k].on) return sheets[k].on; return sheets[k].on = new T.TextureLoader().loadAsync(url).then(t => { if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; sheets[k].value = t; }).catch(e => { sheets[k].on = null; console.warn("sheet", url, e?.message || e?.type); }); }

// ---------- near and far ----------
// piece: { x, z, r, group, far, make: function* (group) }. Near parts are built bit by bit when the eye comes close and swapped in when ready.
const pieces = [], eye = { x: 1e9, y: 0, z: 0, on: false }, STILL = typeof location !== 'undefined' && location.search.includes('still'); let hooked = false;
export function piece(p) { pieces.push(p); return p; }
export function watch(group) { if (hooked) return; hooked = true; const go = () => { const s = group.parent; if (!s) return; const old = s.onBeforeRender; s.onBeforeRender = function (r, sc, cam, ...q) { old?.call(this, r, sc, cam, ...q); if (cam.isPerspectiveCamera) { const e = cam.matrixWorld.elements; eye.x = e[12]; eye.y = e[13]; eye.z = e[14]; eye.on = true; swap(); } }; }; go(); }
const LOADS = {}; export const early = (k, f) => LOADS[k] = f;   // pictures fetched from about 1.2 km
function swap() { for (const k in LOADS) if (pieces.some(p => p.d < 1100 && p.kind === k)) { LOADS[k](); delete LOADS[k]; } for (const p of pieces) { const d = hypot(eye.x - p.x, eye.z - p.z, eye.y - (p.y ?? eye.y)) - (p.r || 0), on = p.ready && d < (p.see || 350) * (p.on ? 1.08 : 1); if (on !== p.on) { p.on = on; p.near.visible = on; if (p.far) p.far.visible = !on; } p.d = d; } }
let when = -1; function work(t) {
  if (t === when) return; when = t; if (!eye.on) return; let best = null; for (const p of pieces) if (!p.ready && p.d < (p.see || 350) + 220 && (!best || p.d < best.d)) best = p; if (!best || !turn('narikala')) return; const p = best;
  if (!p.run) { p.near = new T.Group(); p.near.visible = false; p.group.add(p.near); p.run = p.make(p.near); } const t0 = performance.now(); do { const r = p.run.next(); if (r.done) { p.ready = true; p.near.traverse(m => m.updateMatrix()); break; } if (r.value === 'wait') break; } while (STILL || whole() || performance.now() - t0 < 2.5);
}
// What the bike bumps into, straight from point to point
export const fence = (solids, pts, r = .8) => { for (let i = 1; i < pts.length; i++) { stopWall(solids, pts[i - 1], pts[i], r); } };

// ---------- the fortress ----------
// Curtain walls: points [x, z, height, how whole (0 = rubble heap, 1 = stands to the battlements)]. Outside is on the left of the way.
const UP = [[509, 606, 9, .8], [523, 593, 8, .55], [545, 591, 9, .75], [564, 594, 7.5, .5], [583, 594, 7.5, .7], [601, 586, 7, .75], [612, 571.5, 7.5, .9], [630, 581, 7, .85], [647, 590, 7, .8], [659, 602, 7.5, .9], [670, 612, 7, .85], [664, 626, 7, 1], [659, 640, 6.5, .75], [655, 658, 6, .5], [650, 681, 6.5, .7]];
const LOW = [[646, 679, 6, .55], [638, 666, 5.5, .35], [621, 651, 6, .55], [602, 645.5, 6.5, .6], [590, 628, 7, .5], [575, 632, 7.5, .7], [558, 617, 8, .6], [548, 609, 8.5, .75], [527, 609, 9, .7], [509, 606, 9, .8]];
const TOWERS = [[509, 606, 5.2, 12, .75], [545, 591, 4.2, 11.5, .7], [583, 594, 3.9, 10.5, .55], [612, 571.5, 4.4, 11.5, .85], [647, 590, 3.8, 10, .8], [670, 612, 4.3, 11, .85], [655, 658, 3.6, 9, .35], [648, 681, 4.6, 11, .75], [602, 645.5, 4.0, 10.5, .6], [575, 632, 4.4, 12.5, .8], [548, 609, 4.0, 11.5, .5]];
const GATE = [664, 626, 1.16]; let ways = null;
const crossing = (x, z) => { if (!ways) { ways = []; for (const e of W.edges || []) if (!e.tu) for (let j = 1; j < e.k; j++) { const a = e.P[2 * j - 2], b = e.P[2 * j - 1]; if (a > 480 && a < 700 && b > 550 && b < 710) ways.push([a, b, e.P[2 * j] - a, e.P[2 * j + 1] - b, e.w / 2]); } } let d = 99; for (const [a, b, dx, dz, w] of ways) { const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1); d = min(d, hypot(x - a - dx * t, z - b - dz * t) - w); } return d; };
function* curtain(g, P, seed, fine, plants, solids) {
  let S0 = 0; const ds = fine ? .62 : 4.2, rows = fine ? 6 : 2, TH = 1.05; let prev = null;
  for (let i = 1; i < P.length; i++) { const [ax, az, ah, aw] = P[i - 1], [bx, bz, bh, bw] = P[i], l = hypot(bx - ax, bz - az), n = max(2, Math.round(l / ds)), dx = (bx - ax) / l, dz = (bz - az) / l, nx = dz, nz = -dx;   // n points outwards
    for (let j = i > 1 && 1; j <= n; j++) { const f = j / n, s = S0 + l * f, x = ax + (bx - ax) * f, z = az + (bz - az) * f, whole = mix(aw, bw, f), H = mix(ah, bh, f), gap = crossing(x, z), run = fl(s / 7.5), gy = max(W.h(x, z), W.h(ax + (bx - ax) * clamp((run * 7.5 + 3.7 - S0) / l, 0, 1), az + (bz - az) * clamp((run * 7.5 + 3.7 - S0) / l, 0, 1)) - 1.2);
      const bite = vn(s * .11 + seed, seed), chip = fl(vn(s * .55 + seed, 9 + seed) * 5) * .34; let h = H * mix(1, sst(.12, .62, bite) * .85 + .15, 1 - whole * .85) - chip * (1.4 - whole); if (gap < 2.4 && hypot(x - GATE[0], z - GATE[1]) > 9) h *= sst(.3, 2.4, gap) * .8; h = max(.25, Math.round(h / .34) * .34); const top = gy + h, go = W.h(x + nx * 1.6, z + nz * 1.6), gi = W.h(x - nx * 1.6, z - nz * 1.6);
      g.mat(S.rubble, .5, .55); const tone = .9 + .22 * vn(s * .07, seed + 3); const row = [], bump = (y, k) => (vn(s * 1.3 + k * 40, y * 1.3) - .5) * .20 + (vn(s * .35 + k * 9, y * .5) - .5) * .28, put = (o, y, a, b, c, u, v, sh) => row.push(g.v(x + nx * o, y, z + nz * o, nx * a, b, nz * a, u, v, sh * tone));
      const lean = (y, g0) => .55 * clamp(1 - (y - g0) / 5, 0, 1);
      for (let r = 0; r <= rows; r++) { const y = mix(go - 2, top, r / rows); put(TH + lean(y, go) + (fine ? bump(y, 0) : 0), y, 1, .06, 0, s, y, mix(.62, 1, sst(-.2, 1.8, y - go))); }
      const lip = whole > .5 && h > H * .7 ? .75 : 0; // wall walk behind a breast wall
      put(TH - .55, top + (fine ? (vn(s * 1.7, 5) - .5) * .5 : 0), 0, 1, 0, s, TH, .95); put(TH - .6, top - lip, -.7, .7, 0, s, TH + lip, .6); put(-TH, top - lip + (fine ? (vn(s * 1.7, 8) - .5) * .5 : 0), 0, 1, 0, s, TH * 3, .95);
      for (let r = 1; r <= rows; r++) { const y = mix(top - lip, gi - 2, r / rows); put(-TH - lean(y, gi) - (fine ? bump(y, 1) : 0), y, -1, .06, 0, -s, y, mix(.62, 1, sst(-.2, 1.8, y - gi))); }
      if (prev) for (let r = 0; r < row.length - 1; r++) g.quad(prev[r], prev[r + 1], row[r + 1], row[r]); prev = row;
      if (fine) { // battlements where the wall is whole
        const c = fl(s / 2.05); if (c !== curtain.c && lip && gap > 2 && h2(c, seed) < whole) { curtain.c = c; const mh = .75 + .55 * h2(c, seed + 1) * whole; g.mat(S.rubble, .97, .4); g.tint(.95); g.at(x + nx * (TH - .28), top - .25, z + nz * (TH - .28), atan2(nx, nz)); merlon(g, 1.3, mh + .25, .5, h2(c, seed + 2)); g.at(0, 0, 0); }
        if (plants && h2(fl(s * 1.6), seed + 7) < .07 && h > 2.5) plants.ivy.push([x + nx * (TH + .5), mix(go, top, .25), z + nz * (TH + .5), atan2(nx, nz), 1.6 + 2 * h2(c, 4)]); if (plants && h2(fl(s * 1.6), seed + 8) < .10) plants.tuft.push([x, top - lip + .05, z, s, .7]); if (plants && h2(fl(s * 1.6), seed + 9) < .07 && gap > 3) plants.bush.push([x + nx * 2.4, W.h(x + nx * 2.4, z + nz * 2.4) - .1, z + nz * 2.4, s, .7 + .6 * h2(c, 5)]); }
      if (solids && gap > 1.2 && h > 1 && j % 2) solids.push([x, z, 1.25]);
    } S0 += l; yield; }
}
function merlon(g, w, h, d, r) { const a = h * (.86 + .14 * r), X = w / 2, Z = d / 2; g.poly([[-X, 0, Z], [X, 0, Z], [X, a, Z], [X * .2, h, Z], [-X, h * .97, Z]], [.8, .8, 1, 1, 1]); g.poly([[X, 0, -Z], [-X, 0, -Z], [-X, h * .97, -Z], [X * .2, h, -Z], [X, a, -Z]], [.8, .8, 1, 1, 1]); g.poly([[X, 0, Z], [X, 0, -Z], [X, a, -Z], [X, a, Z]]); g.poly([[-X, 0, -Z], [-X, 0, Z], [-X, h * .97, Z], [-X, h * .97, -Z]]); g.poly([[-X, h * .97, Z], [X * .2, h, Z], [X * .2, h, -Z], [-X, h * .97, -Z]]); g.poly([[X * .2, h, Z], [X, a, Z], [X, a, -Z], [X * .2, h, -Z]]); }
function tower(g, [x, z, r, H, whole], seed, fine) {
  const seg = fine ? 44 : 12, rows = fine ? 11 : 3; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { const y = W.h(x + cos(i * .785) * r, z + sin(i * .785) * r); y0 = min(y0, y); y1 = max(y1, y); } const Y = max(y1 - 2, W.h(x, z) - 1), top = Y + H, rim = t => { const q = vn(cos(t) * 1.6 + seed * 3 + 9, sin(t) * 1.6 + seed); return top - (1 - whole) * H * .75 * sst(.35, .85, q) - fl(vn(t * r * .7, seed) * 4) * .32 * (1.3 - whole); };
  g.at(0, 0, 0); let po = null; g.mat(S.rubble, .42, .6); const tn = .92 + .2 * h2(seed, 2);
  for (let i = 0; i <= seg; i++) { const t = i / seg * 2 * PI, s = sin(t), c = cos(t), T1 = rim(t % (2 * PI)), row = []; const put = (R, y, n, ny, v, sh) => row.push(g.v(x + s * R, y, z + c * R, s * n, ny, c * n, t * r, v, sh * tn));
    for (let k = 0; k <= rows; k++) { const y = mix(y0 - 2, T1, k / rows), hh = (y - y0) / H; put(r * (1 + .13 * (1 - clamp(hh, 0, 1)) ** 2) + (fine ? (vn(t * r * 1.1 + seed * 7, y * 1.2) - .5) * .26 : 0), y, 1, .08, y, mix(.62, 1, sst(-.2, 1.8, y - y0))); }
    put(r - .85, T1 + (fine ? (vn(t * r * 1.5, 3) - .5) * .4 : 0), 0, 1, T1 + .85, .95); put(r - .9, min(T1 - .4, top - 2.1), -1, .1, T1 - 2, .5); if (po) for (let k = 0; k < row.length - 1; k++) g.quad(po[k], row[k], row[k + 1], po[k + 1]); po = row; }
  g.mat(S.rubble, 0, .1).tint(.8); g.lathe([[r - .7, top - 2.1], [.01, top - 1.9]], fine ? 24 : 8, { x, z });
  if (!fine) return; g.mat(S.rubble, .97, .5);
  for (let i = 0; i < Math.round(r * 2.9); i++) { const t = (i + .5) / Math.round(r * 2.9) * 2 * PI, y = rim(t); if (top - y > .9 || h2(i, seed + 5) > whole + .1) continue; g.at(x + sin(t) * (r - .27), y - .3, z + cos(t) * (r - .27), t); merlon(g, 1.25, 1.0 + .5 * h2(i, seed), .5, h2(i, seed + 1)); }
  for (const f of [.22, .55]) for (let i = 0; i < 5; i++) { const t = (i + f) / 5 * 2 * PI + seed, y = mix(y0 + 2.4, top - 3.4, f === .22 ? .15 : .85); if (rim(t % (2 * PI)) < y + 1.6) continue; const hh = (y - y0) / H, R = r * (1 + .13 * (1 - clamp(hh, 0, 1)) ** 2) + .07; g.at(x + sin(t) * R, y, z + cos(t) * R, t); loop(g); } g.at(0, 0, 0);
}
// A loophole: brick frame standing proud round a dark slit
function loop(g) { g.mat(S.rubble, .97, .5); const q = { x: 0, y: 0, w: .22, h: 1.15, arch: 'point' }, O = outline(q), A = outline({ x: 0, y: -.16, w: .74, h: 1.55, arch: 'point' }); for (let i = 0; i < O.length; i++) { const j = (i + 1) % O.length; g.poly([[O[i][0], O[i][1], .07], [A[i][0], A[i][1], .07], [A[j][0], A[j][1], .07], [O[j][0], O[j][1], .07]]); g.poly([[A[i][0], A[i][1], .07], [A[i][0], A[i][1], -.4], [A[j][0], A[j][1], -.4], [A[j][0], A[j][1], .07]], .8); } g.mat(S.plain).col(0x0b0a09); g.poly(O.map(p => [p[0], p[1], .03])); }
// A square tower with gates or windows, w × d, on sloping ground
function keep(g, x, z, a, w, d, H, whole, seed, fine, arch) {
  let y0 = 1e9, y1 = -1e9; for (const u of [-.5, .5]) for (const v of [-.5, .5]) { const X = x + u * w * cos(a) + v * d * sin(a), Z = z - u * w * sin(a) + v * d * cos(a), y = W.h(X, Z); y0 = min(y0, y); y1 = max(y1, y); } const Y = arch ? W.h(x, z) : y1, B = Y - y0 + 1.5;
  for (let s = 0; s < 4; s++) { const L = s % 2 ? d : w, D = s % 2 ? w : d, t = a + s * PI / 2; g.mat(S.rubble, .45, .6); g.at(x + sin(t) * D / 2, Y - B, z + cos(t) * D / 2, t); const top = []; const n = fine ? Math.ceil(L / .5) : 3; for (let i = 0; i <= n; i++) { const u = L / 2 - L * i / n; top.push([u, H + B - (1 - whole) * H * .8 * sst(.4, .9, vn(u * .4 + s * 3 + seed, seed)) - (fine ? fl(vn(u * 1.4 + s * 9, seed) * 3) * .33 : 0)]); }
    const holes = []; if (arch && s % 2 === 0) holes.push({ x: 0, y: B - .1, w: arch, h: arch * 1.12, arch: 'point', d: D * .5, trim: .5, ex: .1 }); else if (fine) for (const [u, v] of [[-.24, .32], [.24, .62], [0, .8]]) if (H * whole > 5) holes.push({ x: u * L, y: B + H * v - .6, w: .75, h: 1.5, arch: 'round', d: .6, trim: .22, ex: .05, fill: FILL.dark });
    g.panel(L, H + B, holes, { top, base: .7, fine: fine ? 1 : .4 }); if (fine) for (let i = 0; i < fl(L / 1.9); i++) { const u = (i + .5) / fl(L / 1.9) * L - L / 2, k = top[Math.round((L / 2 - u) / L * n)][1]; if (H + B - k < .8) { g.mat(S.rubble, .97, .4); const o = [...g.o]; g.at(x + sin(t) * (D / 2 - .25) + cos(t) * u, Y - B + k - .2, z + cos(t) * (D / 2 - .25) - sin(t) * u, t); merlon(g, 1.2, 1.1, .5, h2(i, s + seed)); g.o = o; } } }
  g.at(x, Y, z, a); g.mat(S.rubble, 0).tint(.7); if (!arch || H > 7) g.poly([[-w / 2, H * .8, d / 2], [w / 2, H * .8, d / 2], [w / 2, H * .8, -d / 2], [-w / 2, H * .8, -d / 2]]); g.at(0, 0, 0);
}
// ---------- St Nicholas: cross plan, twelve-sided drum, stone cone (rebuilt in 1996-97) ----------
function* church(g, x, z, a, fine) {
  const Y = max(W.h(x, z - 7), W.h(x, z + 7)) + .25, C = [.54, .40, .25], L = 19, B = 13, aw = 6.4, hs = 8.6, ha = 11.2, stoneC = (k = 1) => { g.mat(S.eclar, 0, .75); g.c = C.map(v => v * k); }, dk = 0x3a332b, roof = () => { g.mat(S.tin, 0, .1, false).col(0x77604c); }; const F = fine ? 1 : .5;
  const win = (x, y, w, h) => ({ x, y, w, h, arch: 'round', d: .45, trim: fine ? .2 : 0, ex: .09, fill: fine ? FILL.pane(.6, dk, 1, 4) : FILL.dark });
  // plinth and steps
  g.at(x, Y, z, a); g.mat(S.ashlar).tint(.8); g.box(0, -4, 0, L + 1.2, 4, B + 1.2, .7); g.box(0, 0, 0, L + .5, .45, B + .5);
  // four arms; [half length, width, height at eaves, front holes]
  const arm = (t, l, w, h) => { const q = a + t, o = (u, v) => g.at(x + sin(q) * v + cos(q) * u, Y + .45, z + cos(q) * v - sin(q) * u, q), rise = w * .42; stoneC(); o(0, l); const door = t === PI || t === 0; const H = [win(0, door ? 5 : 3.2, .62, 3)]; if (door) H.push({ x: 0, y: .02, w: 1.7, h: 3.2, arch: 'round', d: .5, trim: .42, ex: .14, fill: FILL.door(0x4a2f1c) }); g.panel(w, h, H, { top: [[w / 2, h], [0, h + rise], [-w / 2, h]], base: .75, fine: F });
    if (fine) { // blind arcade: thin shafts joined by arches, and a cross in the gable
      stoneC(1.08); for (const s of [-1, 1]) { for (const u of [.18, .47]) g.lathe([[.13, 0, .8], [.13, h * .82]], 8, { x: s * w * u, z: .06 }); const O = outline({ x: s * w * .325, y: 0, w: w * .29, h: h * .82 + w * .145, arch: 'round' }).slice(2); for (let i = 1; i < O.length; i++) { const A = O[i - 1], E = O[i], mx = (A[0] + E[0]) / 2, my = (A[1] + E[1]) / 2, ln = hypot(E[0] - A[0], E[1] - A[1]) + .02, ox = -(E[1] - A[1]) / ln * .1, oy = (E[0] - A[0]) / ln * .1; g.poly([[E[0] + ox, E[1] + oy, .13], [A[0] + ox, A[1] + oy, .13], [A[0] - ox, A[1] - oy, .13], [E[0] - ox, E[1] - oy, .13]].reverse()); g.poly([[A[0] - ox, A[1] - oy, 0], [E[0] - ox, E[1] - oy, 0], [E[0] - ox, E[1] - oy, .13], [A[0] - ox, A[1] - oy, .13]], .8); g.poly([[E[0] + ox, E[1] + oy, 0], [A[0] + ox, A[1] + oy, 0], [A[0] + ox, A[1] + oy, .13], [E[0] + ox, E[1] + oy, .13]]); } } g.box(0, h + rise * .16, .05, .16, rise * .62, .12); g.box(0, h + rise * .45, .05, .62, .16, .12); }
    stoneC(); for (const s of [-1, 1]) { const A = [s * w / 2, 0, 0], E = [s * w / 2, 0, -l]; g.poly(s > 0 ? [A, E, [E[0], h, -l], [A[0], h, 0]] : [E, A, [A[0], h, 0], [E[0], h, -l]], [.75, .75, 1, 1]); }
    // cornice and roof
    const e = .42, k = rise / (w / 2); for (const s of [-1, 1]) { const p = [[s * (w / 2 + e), h - e * k + .12, e], [0, h + rise + .12, e], [0, h + rise + .12, -l], [s * (w / 2 + e), h - e * k + .12, -l]]; roof(); g.poly(s > 0 ? [p[0], p[3], p[2], p[1]] : [p[0], p[1], p[2], p[3]]); stoneC(.95); const d = p.map(v => [v[0], v[1] - .32, v[2]]); g.poly(s > 0 ? [d[0], p[0], p[1], d[1]] : [d[1], p[1], p[0], d[0]]); g.poly(s > 0 ? [d[0], d[3], p[3], p[0]] : [d[3], d[0], p[0], p[3]]); g.poly(s > 0 ? [d[0], d[1], d[2], d[3]] : [d[3], d[2], d[1], d[0]], .5); } };
  arm(0, B / 2, aw, ha - 1); arm(PI, B / 2, aw, ha - 1); arm(PI / 2, L / 2, aw, ha - 1); arm(-PI / 2, L / 2, aw, ha - 1); yield;
  // lower corners between the arms
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const wx = (L - aw) / 2 - .5, wz = (B - aw) / 2 - .35, cx = sx * (aw / 2 + wx / 2), cz = sz * (aw / 2 + wz / 2); g.at(x + cos(a) * cx + sin(a) * cz, Y + .45, z - sin(a) * cx + cos(a) * cz, a); stoneC(.97); g.box(0, 0, 0, wx, hs - 1.6, wz, .75); const y = hs - 1.6, X = sx * (wx / 2 + .35), X0 = -sx * wx / 2, Z = sz * (wz / 2 + .35), Z0 = -sz * wz / 2; roof(); let p = [[X0, y + 1.5, Z0], [X, y + 1.5, Z0], [X, y + .05, Z], [X0, y + .05, Z]]; if (sx * sz > 0) p.reverse(); g.poly(p); stoneC(.9); p = [[X, y - .1, Z0], [X, y - .1, Z], [X, y + .05, Z], [X, y + 1.5, Z0]]; if (sx * sz > 0) p.reverse(); g.poly(p); p = [[X0, y - .22, Z], [X, y - .22, Z], [X, y + .06, Z], [X0, y + .06, Z]]; if (sz < 0) p.reverse(); g.poly(p); g.at(x + cos(a) * cx + sin(a) * (cz + sz * wz / 2), Y + .45, z - sin(a) * cx + cos(a) * (cz + sz * wz / 2), sz > 0 ? a : a + PI); }
  // drum and cone
  const r = 2.95, dy = ha + .9, dh = 5.4; g.at(x, Y, z, a); stoneC(); g.box(0, ha - 1, 0, aw * .97, 2.2, aw * .97); const fw = 2 * r * Math.tan(PI / 12); for (let i = 0; i < 12; i++) { const t = i * PI / 6 + PI / 12 * 0, q = a + t; g.at(x + sin(q) * r, Y + dy, z + cos(q) * r, q); stoneC(i % 2 ? 1 : .96); g.panel(fw + .01, dh, [win(0, 1.1, .5, 3.1)], { fine: F * .8 }); if (fine) { stoneC(1.1); g.lathe([[.11, 0], [.11, dh - .5], [.17, dh - .4], [.17, dh - .2]], 7, { x: fw / 2, z: .02 }); const O = outline({ x: 0, y: 0, w: fw, h: dh - .1, arch: 'round' }, .7).slice(2); for (let j = 1; j < O.length; j++) { const A = O[j - 1], E = O[j]; g.poly([[A[0], A[1], .1], [E[0], E[1], .1], [E[0] * .84, E[1] - .12, .1], [A[0] * .84, A[1] - .12, .1]]); g.poly([[A[0] * .84, A[1] - .12, .1], [E[0] * .84, E[1] - .12, .1], [E[0] * .84, E[1] - .12, 0], [A[0] * .84, A[1] - .12, 0]], .7); } } }
  g.at(x, Y + dy + dh, z, a + PI / 12); stoneC(.98); g.lathe([[r, -.25, .7], [r + .28, -.05, .8], [r + .42, .12], [r + .42, .3]], 12, { flat: 1 }); g.mat(S.tin, 0, .25, false).col(0x6e5a49); g.lathe([[r + .46, .3], [r * .62, 2.6], [.16, 5.5]], 12, { flat: 1 });
  g.mat(S.enamel, 0, .4).col(0xd6a53a); g.lathe([[.1, 5.4], [.3, 5.65], [.3, 5.85], [.08, 6.1], [.06, 6.4]], 10); g.box(0, 6.3, 0, .1, 1.5, .1); g.box(0, 7.1, 0, .8, .1, .1); g.at(0, 0, 0); yield;
}
function* fortress(near, ctx) {
  const mat = stone(ctx.tex), plants = { ivy: [], tuft: [], bush: [] };
  let g = new Geo(); yield* curtain(g, UP, 3, true, plants); yield* curtain(g, LOW, 11, true, plants); near.add(g.mesh(mat)); yield; g = new Geo(); for (let i = 0; i < TOWERS.length; i++) { tower(g, TOWERS[i], i + 1, true); yield; } keeps(g, true); near.add(g.mesh(mat)); yield; g = new Geo(); yield* church(g, 632, 609, .06, true); yard(g); near.add(g.mesh(mat)); yield;
  const green = ctx.group.parent?.userData.green; if (green) for (const k in plants) if (plants[k].length) try { green.put(near, k, plants[k]); } catch (e) { console.warn('narikala plants', e.message); } yield;
}
const keeps = (g, fine) => { keep(g, ...GATE, 8.5, 6.5, 9.5, .95, 5, fine, 4.3); keep(g, 600, 659, .15, 5, 5, 14, .9, 21, fine); keep(g, 626, 640, .62, 8.5, 7, 7, .35, 33, fine); keep(g, 636.5, 656, .5, 6.5, 8, 6, .2, 41, fine); };
// Inside: a paved apron round the church, benches, lamps, a low wall
function yard(g) {
  const Y = (x, z) => W.h(x, z); g.at(0, 0, 0); for (const [x, z, a] of [[617, 600, 1.5], [617, 607, 1.5], [617, 614, 1.5], [646, 606, -1.5]]) { g.at(x, Y(x, z), z, a); g.mat(S.wood, 0, 0, false).col(0x6b4a2e); for (let i = 0; i < 3; i++) g.box(0, .44, -.16 + i * .16, 1.7, .05, .13); g.mat(S.concrete); for (const s of [-1, 1]) g.box(s * .65, -.2, 0, .14, .64, .42); }
  for (const [x, z] of [[618, 597], [646, 598], [646, 618], [619, 620], [655, 632]]) { g.at(x, Y(x, z), z); g.mat(S.enamel).col(0x1c2422); g.lathe([[.16, -.2], [.16, .5], [.07, .7], [.05, 3.1], [.12, 3.2], [.05, 3.3]], 10); g.lathe([[.22, 3.95], [.03, 4.2]], 8); g.mat(S.glass, 1).col(0xd8d2c0); g.lathe([[.12, 3.3], [.2, 3.92]], 8); } g.at(0, 0, 0);
}

// ---------- Kartlis Deda ----------
const DEDA = [265.6, 597.6], A0 = PI - .2;
function aluminium() {
  const m = new T.MeshStandardMaterial({ color: 0xdde1e2, metalness: .16, roughness: .42, vertexColors: true });
  m.onBeforeCompile = s => { s.uniforms.uNight = shared.uNight; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=(modelMatrix*vec4(position,1.)).xyz-modelMatrix[3].xyz; vON=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO,vON; uniform float uNight; float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float nn(vec2 p){ vec2 i=floor(p),f=fract(p); f*=f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `float ao=vColor.r; // sheets of 1.15 m riveted over a frame: seams, each sheet a little different, rain streaks
        vec2 q=vec2(atan(vO.x,vO.z)*2.1,vO.y/1.15); float row=floor(q.y); q.x+=.37*row; vec2 f=fract(q), w=fwidth(vec2(q.x,q.y))+vec2(.012); float seam=max(1.-smoothstep(0.,w.x+.008,min(f.x,1.-f.x)),1.-smoothstep(0.,w.y+.008,min(f.y,1.-f.y)))*clamp(.03/max(w.y,.001),0.,1.)*(1.-smoothstep(13.7,14.2,vO.y));
        float id=hh(vec2(floor(q.x),row)), st=nn(vec2(q.x*7.,vO.y*.35)), bl=nn(vO.xy*1.4+vO.z); diffuseColor.rgb*=(.86+.14*id)*(1.-.30*seam)*(1.-.28*smoothstep(.55,.95,st))*(.9+.16*bl); diffuseColor.rgb*=mix(.62,1.,ao);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness+.14*(id-.5)+.22*smoothstep(.5,.95,st)+.12*bl,.2,1.);').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*ao;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.86,.93,1.)*uNight*ao*(.16+.30*clamp(1.-vO.y/19.,0.,1.))*(.35+.65*clamp(.5-vON.z*.6-vON.y*.35,0.,1.));'); };
  return m;
}
function terrace(g, fine) {
  const [x, z] = DEDA, Y = W.h(x, z) + .1; g.at(x, Y, z, A0); // granite-faced plinth in three steps on a paved round, retaining wall towards the slope
  g.mat(S.concrete).tint(.85); g.lathe([[8.2, -5, .6], [8.2, -.1], [8.2, .06], [.01, .07]], fine ? 48 : 16); g.mat(S.ashlar, 0, .5).tint(.8); g.box(0, .05, 0, 7.4, .35, 7); g.box(0, .4, 0, 6.6, .35, 6.2); g.mat(S.ashlar, 0, .8).tint(.95); g.box(0, .75, 0, 5.7, 2.5, 5.2, .8); g.mat(S.eclar, 0, .8).tint(.9); g.box(0, 3.25, 0, 6, .32, 5.5); if (!fine) return; 
  g.mat(S.ashlar); for (let i = 0; i < 22; i++) { const t = PI * .62 + i / 21 * PI * .76 + 0; g.box(sin(t) * 7.9, .05, cos(t) * 7.9, .28, .95, .28, .8, t); if (i < 21) { const u = t + PI * .76 / 42; g.box(sin(u) * 7.9, .85, cos(u) * 7.9, .95, .14, .3, 1, u); g.box(sin(u) * 7.9, .4, cos(u) * 7.9, .9, .08, .1, 1, u); } }
}
export function lab_statue(o) { return aluminium(o); }

export function build(ctx) {
  const { group, tex, solids, place } = ctx, mat = stone(tex); watch(group);
  { const g = new Geo(), run = it => { for (const _ of it); }; run(curtain(g, UP, 3, false, null, solids)); run(curtain(g, LOW, 11, false, null, solids)); TOWERS.forEach((t, i) => { tower(g, t, i + 1, false); solids.push([t[0], t[1], t[2] + .4]); }); keeps(g, false); run(church(g, 632, 609, .06, false)); const far = g.mesh(mat); group.add(far); fence(solids, [[624, 603.5], [641, 604], [640.5, 615], [623, 614.5], [624, 603.5]], 1); fence(solids, [[597.5, 656.5], [602.5, 656.5], [602.5, 661.5], [597.5, 661.5], [597.5, 656.5]], .7);
    const c = [600, 625]; early('rubble', () => { sheet('uRub', 'tex/lm-nari-d.webp', true); sheet('uRubN', 'tex/lm-nari-n.webp', false); }); piece({ kind: 'rubble', x: c[0], z: c[1], y: W.h(...c), r: 90, group, far, make: n => fortress(n, ctx) }); place('narikala', 632, 609, W.h(632, 609)); }
  { const [x, z] = DEDA, y = W.h(x, z) + 3.67, al = aluminium(), load = (u, on) => glb(u).then(q => { const G = new T.Group(); q.scene.traverse(m => { if (m.isMesh) { m.material = al; m.castShadow = m.receiveShadow = true; } }); G.add(q.scene); G.position.set(x, y, z); G.rotation.y = A0; G.updateMatrixWorld(true); on(G); }).catch(e => console.warn('mother', e.message));
    const far = new T.Group(), g = new Geo(); terrace(g, false); far.add(g.mesh(mat)); group.add(far); load('models/lm-nari-mother-far.bin', G => far.add(G)); solids.push([x, z, 4.2]);
    piece({ x, z, y: y + 8, r: 5, see: 420, group, far, make: function* (n) { const g = new Geo(); terrace(g, true); n.add(g.mesh(mat)); let ok = false; load('models/lm-nari-mother.bin', G => { n.add(G); ok = true; }); while (!ok) yield 'wait'; } }); place('mother', x, z, W.h(x, z)); }
}
export function update(t, e) { if (e?.isVector3) { eye.x = e.x; eye.y = e.y; eye.z = e.z; eye.on = true; swap(); } work(t); }

// ---------- lab ----------
export async function land(scene, tex, x0, z0, x1, z1, ground) { const w = await import('../world.js'); if (!w.W.h) { await w.load(() => { }); w.index(); } if (ground) ground.visible = false; const n = (x1 - x0) / 2, m = (z1 - z0) / 2, g = new T.PlaneGeometry(x1 - x0, z1 - z0, n, m).rotateX(-PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, w.W.h(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const t = tex.grass.clone(); t.repeat.set(n / 2, m / 2); t.needsUpdate = true; const M = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, color: 0xc9bfa0, roughness: 1 })); M.receiveShadow = true; scene.add(M); }
export async function bench(mod, { scene, tex, ground, p }, box) { await land(scene, tex, ...(p.box || box), ground); const G = new T.Group(); scene.add(G); const solids = [], ctx = { T, W, tex, group: G, solids, place() { } }; mod.build(ctx); console.log('solids', solids.length); for (let i = 0; i < 2; i++) await new Promise(r => setTimeout(r, 300)); return (t, s) => { const v = s.cam; if (s.far) { for (const k in LOADS) LOADS[k](); for (const p of pieces) { if (p.near) p.near.visible = false; if (p.far) p.far.visible = true; } return; } eye.x = v[0]; eye.y = v[1]; eye.z = v[2]; eye.on = true; for (const p of pieces) { p.d = hypot(v[0] - p.x, v[2] - p.z) - p.r; if (p.d < 570 && !p.ready) { p.near ||= (() => { const n = new T.Group(); G.add(n); return n; })(); p.run ||= p.make(p.near); for (let i = 0; i < 9999; i++) { const r = p.run.next(); if (r.done) { p.ready = true; break; } if (r.value === 'wait') break; } } } swap(); let q = 0; G.traverse(m => { if (m.isMesh && m.visible && m.parent.visible) q += m.geometry.index.count / 3; }); console.warn(s.n, 'own triangles', q); }; }
export async function lab(o) {
  if (o.p.statue) { const q = await glb('models/lm-nari-mother.bin'), q2 = await glb('models/lm-nari-mother-far.bin'), al = aluminium(); for (const [s, x] of [[q.scene, 0], [q2.scene, 30]]) { s.traverse(m => { if (m.isMesh) { m.material = al; m.castShadow = m.receiveShadow = true; } }); s.position.x = x; o.scene.add(s); } return; }
  return bench({ build }, o, [440, 540, 720, 720]);
}
