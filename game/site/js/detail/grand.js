/* Real relief on the grand houses: avenue blocks of the 19th century and of the 1950s (kind 2), public buildings (7) and churches (6).
   Parts come from models/grand-kit.glb (tools/grand_kit.py), carvings from the sheet tex/grand-*.webp (tools/grand_ornament.py), long mouldings are drawn here.
   Everything of a tile is one solid mesh and one cut-out mesh (iron, carving with a free outline). */
import * as T from '../../lib/three.module.js';
import { glb } from '../unpack.js';
import { W, rand } from '../world.js';
import { shared } from '../sky.js';
import { grid } from '../grid.js';
import { OWN, SCALE } from '../textures.js';
export const name = 'grand';
const WALL = 0, IRON = 1, WOOD = 2, GLASS = 3, GILT = 4, ROOF = 5, GLOW = 6, ORN = 7, DOOR = 8, CUT = 9, ICUT = 10, RED = 11, STONE = 12, FOOT = 13, BLOCK = 14;   // STONE, FOOT: wall stuff in another colour
const MAX = 90000, SHEET = 2048, STRIP = { rinceau: [8, 160], chain: [184, 160], vine: [360, 160], eggs: [536, 64], key: [616, 80], beads: [712, 48], swag: [776, 192] };
let kit = null, mats = null; const waiting = [];

// ---------- material ----------------------------------------------------------------------------------------
const VERT = `attribute vec2 aT; attribute vec4 aC,aM; varying vec2 vT; varying vec3 vC; varying vec4 vW; flat varying vec4 vM;`;
const cutGLSL = `uniform sampler2D uOA; float cutAt(vec2 t){ vec2 a=dFdx(t)*${SHEET}.,b=dFdy(t)*${SHEET}.; float l=max(0.,.5*log2(max(max(dot(a,a),dot(b,b)),1e-6))); float c=texture2D(uOA,t).g; return (c-mix(.45,.16,min(l/4.,1.)))/max(fwidth(c),.02)+.5; }`;
function material(tex, on, oa, cut) {
  const m = new T.MeshStandardMaterial({ roughness: .9, side: cut ? T.DoubleSide : T.FrontSide }); m.shadowSide = cut ? T.DoubleSide : T.FrontSide;
  const uni = { uTex: { value: tex.wall }, uNor: { value: tex.wallN }, uON: { value: on }, uOA: { value: oa } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni, { uNight: shared.uNight });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT; vC=aC.rgb*aC.rgb; vW=vec4(position,aC.a); vM=floor(aM*255.+.5);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; varying vec2 vT; varying vec3 vC; varying vec4 vW; flat varying vec4 vM; uniform sampler2DArray uTex,uNor; uniform sampler2D uON; uniform float uNight; ${cutGLSL}
      const float SC[16]=float[16](${SCALE.map(v => v.toFixed(3)).join(',')}); float gRo,gMet,gAO; vec3 gE,gN;
      float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float vn(vec2 p){ vec2 i=floor(p),f=p-i; f*=f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }`)
      .replace('#include <map_fragment>', `
      int mt=int(vM.x); float px=max(length(dFdx(vW.xyz)),length(dFdy(vW.xyz))), fine=smoothstep(.06,.008,px), sd=vM.w; bool orn=mt>=7&&mt<=10; gE=vec3(0.); gRo=.9; gMet=0.; gAO=vW.a; gN=vec3(0.,0.,1.); vec3 c=vC*vM.z/128.;
      ${cut ? 'if(cutAt(vT)<.5) discard;' : ''}
      vec3 Ng=normalize(vNormal); ${cut ? 'Ng*=gl_FrontFacing?1.:-1.;' : ''} float up=dot(Ng,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)); vec2 wu=orn?vec2(vW.x*.8+vW.z*.6,vW.y):vT; float n1=vn(vec2(vW.x+vW.z,vW.y)*.55+sd), n2=vn(wu*vec2(9.,3.)+sd*3.);
      if(orn){ float a=mix(1.,texture2D(uOA,vT).r,.92); vec2 n=texture2D(uON,vT).xy*2.-1.; gN=vec3(n*mix(1.05,.75,1.-fine),0.); gN.z=sqrt(max(.04,1.-dot(gN.xy,gN.xy))); gAO*=a; }
      if(mt==12){ float k=vT.x-(vM.z<128.?.5:0.), i=floor(k), j=min(fract(k),1.-fract(k)), a=max(fwidth(vT.x),.004), jo=1.-smoothstep(.010,.014+a,j); gN.x+=(fract(k)<.5?-1.:1.)*(1.-smoothstep(.034,.036+a,j))*.75*fine; gAO*=1.-.75*jo*smoothstep(.12,.03,px); c*=.88+.24*h2(vec2(i,floor(vW.y*2.1)+vM.z)); }
      if(mt==0||mt==7||mt==9||mt==5||mt==12){ // plaster, stone, roof sheet
        float ly=vM.y, sc=SC[int(ly)]; vec2 q=wu*sc; vec3 t=texture(uTex,vec3(q,ly)).rgb*2.5; c*=mix(vec3(1.),t,orn?.45:.75); if(fine>0.){ vec4 m=texture(uNor,vec3(q,ly)); gN.xy+=(m.xy*2.-1.)*(orn?.5:.95)*fine; gAO*=mix(1.,m.z,.6*fine); }
        c*=.86+.20*n1+.10*n2; float dirt=1.-gAO; c*=mix(vec3(1.),vec3(.50,.45,.38),clamp(dirt*dirt*1.5+dirt*.25,0.,.85)*(.65+.5*n1)); // soot stays where rain does not reach
        if(mt!=5){ c=mix(c,c*vec3(.50,.49,.46),smoothstep(.35,.95,up)*(.55+.45*n2)); c*=1.-.20*smoothstep(.55,.9,vn(vec2(wu.x*6.+sd,vW.y*.35)))*(1.-abs(up)); } else { float ru=smoothstep(.55,.8,n1*.7+n2*.3); c=mix(c,vec3(.20,.085,.045),ru*.45); gRo=mix(.45,.85,ru); gMet=.3*(1.-ru); }
      }
      else if(mt==1||mt==10){ float ru=smoothstep(.62,.85,n1*.55+n2*.45); c=mix(c,vec3(.16,.06,.03),ru*.7); gRo=mix(.42,.9,ru); gMet=.2; }
      else if(mt==2||mt==8){ vec3 t=texture(uTex,vec3(vec2(vW.y,vW.x+vW.z)*.6,13.)).rgb*2.5; c*=mix(vec3(1.),t,.55)*(.85+.25*n1); c*=mix(.45,1.,gAO); gRo=.55; }
      else if(mt==3){ c=vec3(.02,.026,.03); gRo=.06; float r=h2(floor(vec2(vW.x+vW.z,vW.y)*.4)+sd); gE=vec3(1.,.64,.32)*uNight*step(r,.5)*.8; gAO=1.; }
      else if(mt==4){ gRo=.32; gMet=.85; }
      else if(mt==6){ c=vec3(.75,.70,.58); gE=vec3(1.,.72,.40)*(uNight*5.+.05); gRo=.4; }
      else { gRo=.85; }
      diffuseColor.rgb=clamp(c,0.,.92);`).replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMet;')
      .replace('#include <normal_fragment_maps>', '{ vec3 U=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; vec3 Tt=cross(U,normal); float tl=length(Tt); Tt=tl>.05?Tt/tl:normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz); normal=normalize(Tt*gN.x+cross(normal,Tt)*gN.y+normal*gN.z); }')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;')
      .replace('#include <aomap_fragment>', 'gAO=.2+.8*gAO; reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gAO; reflectedLight.directDiffuse*=mix(.55,1.,min(1.,gAO*1.5));');
  };
  m.customProgramCacheKey = () => 'grand' + cut;
  return m;
}
function depth(oa) { const m = new T.MeshDepthMaterial({ depthPacking: T.BasicDepthPacking, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uOA = { value: oa }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT; varying vec2 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vT; uniform sampler2D uOA;').replace('void main() {', 'void main() { if(texture2D(uOA,vT).g<.3) discard;'); }; m.customProgramCacheKey = () => 'grandD'; return m; }

export function init(tex) {
  if (mats) return ready; const L = new T.TextureLoader(), on = L.load('tex/grand-n.webp'), oa = L.load('tex/grand-a.webp'); for (const t of [on, oa]) { t.wrapS = T.RepeatWrapping; t.anisotropy = 8; }
  mats = { solid: material(tex, on, oa, false), cut: material(tex, on, oa, true), dep: depth(oa), ready: Promise.all([on, oa].map(t => new Promise(r => { const f = () => t.image ? r() : setTimeout(f, 30); f(); }))) };
  ready = glb('models/grand-kit.bin').then(g => { adopt(g.scene); for (const w of waiting.splice(0)) if (w[1].parent) tile(...w); }).catch(e => console.error('grand kit', e)); return ready;
}
let ready = null, stat = null;
export const watch = f => { stat = f; };
export function adopt(scene) { const K = {}; scene.traverse(o => { if (o.isMesh) K[o.name] = split(o.geometry); }); kit = K; }
// A part as two lists of numbers, solid and cut out: x y z, nx ny nz, u v, shade, material, tint, which way its picture runs
function split(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array, a = g.attributes._part.array, I = g.index.array, out = [];
  for (const cut of [0, 1]) {
    const map = new Map(), V = [], X = []; for (let i = 0; i < I.length; i += 3) { const m = a[I[i] * 4 + 1]; if ((m === CUT || m === ICUT ? 1 : 0) !== cut) continue; for (let j = 0; j < 3; j++) { const k = I[i + j]; if (!map.has(k)) { map.set(k, map.size); V.push(p[k * 3], p[k * 3 + 1], p[k * 3 + 2], n[k * 3], n[k * 3 + 1], n[k * 3 + 2], u[k * 2], u[k * 2 + 1], a[k * 4], a[k * 4 + 1], a[k * 4 + 3], a[k * 4 + 2]); } X.push(map.get(k)); } }
    out.push(X.length ? { V: new Float32Array(V), n: V.length / 12, I: new Uint16Array(X) } : null);
  } return out;
}

// ---------- writing geometry --------------------------------------------------------------------------------
class Buf { constructor(n) { this.P = new Float32Array(n * 3); this.N = new Int8Array(n * 4); this.T = new Float32Array(n * 2); this.C = new Uint8Array(n * 4); this.M = new Uint8Array(n * 4); this.I = new Uint32Array(n * 3); this.max = n; this.v = this.i = 0; } }
let S = null, Q = null;                                          // shared scratch for the solid and the cut-out mesh
let ox = 0, oy = 0, oz = 0, tx = 1, tz = 0, nx = 0, nz = 1;       // the wall being worked on: origin, right, out
const COL = new Uint8Array(16 * 3), LAYER = new Uint8Array(16); let seed8 = 0;
const byte = v => Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 255)));      // colours travel as square roots, so dark ones keep their steps
const paint = (m, r, g, b, l = 0) => { COL[m * 3] = byte(r); COL[m * 3 + 1] = byte(g); COL[m * 3 + 2] = byte(b); LAYER[m] = l; };
const frame = (x, y, z, rx, rz) => { ox = x; oy = y; oz = z; tx = rx; tz = rz; nx = -rz; nz = rx; };
const room = (B, v, i) => B.v + v < B.max && B.i + i < B.I.length;
const tris = () => (S.i + Q.i) / 3;
// Puts a part at (x, y, z) of the wall, scaled; dx, dy pull its halves apart so that mouldings keep their width
function put(nm, x, y, z = 0, sx = 1, sy = 1, sz = 1, dx = 0, dy = 0, as = -1) {
  const K = kit[nm]; for (let c = 0; c < 2; c++) {
    const k = K[c]; if (!k) continue; const B = c ? Q : S; if (!room(B, k.n, k.I.length)) return; const { V, n, I } = k, { P, N, T: U, C, M } = B, b = B.v, ix = 100 / sx, iy = 100 / sy, iz = 100 / sz;
    for (let i = 0, o = 0, v = b; i < n; i++, o += 12, v++) {
      const px = V[o], py = V[o + 1], lx = x + px * sx + (px > 1e-4 ? dx : px < -1e-4 ? -dx : 0), ly = y + py * sy + (py > 0 ? dy : -dy), lz = z + V[o + 2] * sz, a = v * 3, d = v * 4, e = v * 2, m0 = V[o + 9], m = m0 === 0 && as >= 0 ? as : m0, ax = V[o + 11];
      P[a] = ox + tx * lx + nx * lz; P[a + 1] = oy + ly; P[a + 2] = oz + tz * lx + nz * lz; let qx = V[o + 3] * ix, qy = V[o + 4] * iy, qz = V[o + 5] * iz; const l = 126 / Math.hypot(qx, qy, qz); qx *= l; qz *= l; N[d] = tx * qx + nx * qz; N[d + 1] = qy * l; N[d + 2] = tz * qx + nz * qz;
      if (ax > 2.5) { U[e] = V[o + 6]; U[e + 1] = V[o + 7]; } else { U[e] = ax > .5 && ax < 1.5 ? lz : lx; U[e + 1] = ax > 1.5 ? lz : ly; }
      C[d] = COL[m * 3]; C[d + 1] = COL[m * 3 + 1]; C[d + 2] = COL[m * 3 + 2]; C[d + 3] = V[o + 8]; M[d] = m === 14 ? 12 : m > 11 ? 0 : m; M[d + 1] = LAYER[m]; M[d + 2] = V[o + 10]; M[d + 3] = seed8;
    }
    const J = B.I; let j = B.i; for (let i = 0; i < I.length; i++) J[j++] = I[i] + b; B.i = j; B.v += n;
  }
}
function vert(B, x, y, z, mx, my, mz, u, w, m, ao, tint = 128) { const v = B.v++, a = v * 3, d = v * 4; B.P[a] = ox + tx * x + nx * z; B.P[a + 1] = oy + y; B.P[a + 2] = oz + tz * x + nz * z; B.N[d] = 126 * (tx * mx + nx * mz); B.N[d + 1] = 126 * my; B.N[d + 2] = 126 * (tz * mx + nz * mz); B.T[v * 2] = u; B.T[v * 2 + 1] = w; B.C[d] = COL[m * 3]; B.C[d + 1] = COL[m * 3 + 1]; B.C[d + 2] = COL[m * 3 + 2]; B.C[d + 3] = ao * 255; B.M[d] = m === 14 ? 12 : m > 11 ? 0 : m; B.M[d + 1] = LAYER[m]; B.M[d + 2] = tint; B.M[d + 3] = seed8; }
function close(B) { const b = B.v - 4, I = B.I; let i = B.i; I[i++] = b; I[i++] = b + 1; I[i++] = b + 2; I[i++] = b; I[i++] = b + 2; I[i++] = b + 3; B.i = i; }
// flat piece with four corners, seen counter-clockwise; normal worked out here
function face(a, b, c, d, m = WALL, ao = 1, tint = 128) {
  if (!room(S, 4, 6)) return; let x1 = c[0] - a[0], y1 = c[1] - a[1], z1 = c[2] - a[2], x2 = d[0] - b[0], y2 = d[1] - b[1], z2 = d[2] - b[2], mx = y1 * z2 - z1 * y2, my = z1 * x2 - x1 * z2, mz = x1 * y2 - y1 * x2; const l = Math.hypot(mx, my, mz) || 1; mx /= l; my /= l; mz /= l;
  const ax = Math.abs(mx), ay = Math.abs(my), az = Math.abs(mz); for (const p of [a, b, c, d]) vert(S, p[0], p[1], p[2], mx, my, mz, ax > az && ax > ay ? p[2] : p[0], ay > ax && ay > az ? p[2] : p[1], m, p[3] ?? ao, tint); close(S);
}
// block standing on the wall, without back
function box(x0, x1, y0, y1, z0, z1, m = WALL, a0 = .8, bev = 0, tb = 3) {
  if (!room(S, 36, 54)) return; const b = bev, X0 = x0 + b, X1 = x1 - b, Y0 = y0 + b, Y1 = y1 - b, z = z1 - b;
  const f = (p, q, r, s, mx, my, mz, uz, ao0, ao1) => { for (const [v, a] of [[p, ao0], [q, ao0], [r, ao1], [s, ao1]]) vert(S, v[0], v[1], v[2], mx, my, mz, uz === 1 ? v[2] : v[0], uz === 2 ? v[2] : v[1], m, a); close(S); };
  f([X0, Y0, z1], [X1, Y0, z1], [X1, Y1, z1], [X0, Y1, z1], 0, 0, 1, 0, 1, 1);
  if (b) { const k = .707; f([x0, y0, z], [x1, y0, z], [X1, Y0, z1], [X0, Y0, z1], 0, -k, k, 0, .8, 1); f([X0, Y1, z1], [X1, Y1, z1], [x1, y1, z], [x0, y1, z], 0, k, k, 0, 1, .9); f([x0, y1, z], [x0, y0, z], [X0, Y0, z1], [X0, Y1, z1], -k, 0, k, 0, .8, 1); f([x1, y0, z], [x1, y1, z], [X1, Y1, z1], [X1, Y0, z1], k, 0, k, 0, .8, 1); }
  if (z - z0 > .01) { if (!(tb & 4)) f([x0, y1, z0], [x0, y0, z0], [x0, y0, z], [x0, y1, z], -1, 0, 0, 1, a0 * .5, a0); if (!(tb & 8)) f([x1, y0, z0], [x1, y1, z0], [x1, y1, z], [x1, y0, z], 1, 0, 0, 1, a0 * .5, a0); if (tb & 1) f([x0, y1, z], [x1, y1, z], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, 2, 1, .6); if (tb & 2) f([x0, y0, z0], [x1, y0, z0], [x1, y0, z], [x0, y0, z], 0, -1, 0, 2, a0 * .35, a0 * .6); }
}
// Long moulding. prof: (y, z) from bottom to top; k0, k1: how far its ends lean outwards per metre of depth (mitre at corners); cap: closed end
function profile(p) {
  const n = p.length, A = [], seg = p.slice(1).map((q, i) => [p[i][0], p[i][1], q[0], q[1]]); seg.push([p[0][0] - 2, 0, p[n - 1][0] + 2, 0]);
  for (let i = 0; i < n - 1; i++) { const [y0, z0, y1, z1] = seg[i], l = Math.hypot(y1 - y0, z1 - z0) || 1, ny = -(z1 - z0) / l, nz2 = (y1 - y0) / l, ao = [];
    for (const t of [.04, .96]) { const y = y0 + (y1 - y0) * t + ny * 1e-3, z = z0 + (z1 - z0) * t + nz2 * 1e-3; let s = 0, w = 0; for (let k = 0; k < 24; k++) { const a = (k + .5) / 24 * Math.PI - Math.PI / 2, dy = ny * Math.cos(a) - nz2 * Math.sin(a), dz = nz2 * Math.cos(a) + ny * Math.sin(a), c = Math.cos(a); let h = .7; seg.forEach((q, j) => { if (j === i) return; const ey = q[2] - q[0], ez = q[3] - q[1], D = dy * ez - dz * ey; if (Math.abs(D) < 1e-9) return; const u = ((q[0] - y) * ez - (q[1] - z) * ey) / D, v = ((q[0] - y) * dz - (q[1] - z) * dy) / D; if (u > 1e-4 && u < h && v >= 0 && v <= 1) h = u; }); w += c; s += c * h / .7; } ao.push(.25 + .75 * s / w); }
    A.push({ y0, z0, y1, z1, ny, nz: nz2, a0: ao[0], a1: ao[1], u: i ? A[i - 1].u + A[i - 1].l : 0, l }); }
  return Object.assign(A, { pts: p });
}
function run(pr, x0, x1, y, k0 = 0, k1 = 0, c0 = 0, c1 = 0, zz = 0, m = WALL, ky = 1, kz = 1) {
  if (!room(S, pr.length * 4 + 40, pr.length * 6 + 60)) return;
  for (const s of pr) { const ya = y + s.y0 * ky, yb = y + s.y1 * ky, za = s.z0 * kz + zz, zb = s.z1 * kz + zz; vert(S, x0 + za * k0, ya, za, 0, s.ny, s.nz, x0, s.u, m, s.a0); vert(S, x1 + za * k1, ya, za, 0, s.ny, s.nz, x1, s.u, m, s.a0); vert(S, x1 + zb * k1, yb, zb, 0, s.ny, s.nz, x1, s.u + s.l, m, s.a1); vert(S, x0 + zb * k0, yb, zb, 0, s.ny, s.nz, x0, s.u + s.l, m, s.a1); close(S); }
  for (const [on, x, d] of [[c0, x0, -1], [c1, x1, 1]]) if (on) for (const s of pr) { const a = [x, y + s.y0 * ky, s.z0 * kz + zz, .8], b = [x, y + s.y1 * ky, s.z1 * kz + zz, .8], p = [x, y + s.y0 * ky, 0, .5], q = [x, y + s.y1 * ky, 0, .5]; if (Math.abs(s.y1 - s.y0) > .004) d > 0 ? face(a, p, q, b, m) : face(p, a, b, q, m); }
}
// A length of one of the endless carved bands
function strip(c, x0, x1, y0, y1, z, k0 = 0, k1 = 0, cut = 0, u0 = 0, m = cut ? CUT : ORN) { const B = cut ? Q : S; if (!room(B, 4, 6)) return; const [py, ph] = STRIP[c], w = SHEET / ph * (y1 - y0), a = x0 + z * k0, b = x1 + z * k1, v0 = 1 - (py + ph) / SHEET, v1 = 1 - py / SHEET; vert(B, a, y0, z, 0, 0, 1, u0 + a / w, v0, m, .95); vert(B, b, y0, z, 0, 0, 1, u0 + b / w, v0, m, .95); vert(B, b, y1, z, 0, 0, 1, u0 + b / w, v1, m, .8); vert(B, a, y1, z, 0, 0, 1, u0 + a / w, v1, m, .8); close(B); }

const P = {   // mouldings
  crown: profile([[0, 0], [0, .06], [.05, .09], [.09, .10], [.10, .16], [.13, .17], [.13, .56], [.15, .60], [.30, .60], [.32, .63], [.36, .64], [.42, .70], [.45, .76], [.48, .76], [.50, 0]]),
  crownS: profile([[0, 0], [0, .05], [.05, .08], [.09, .16], [.10, .32], [.22, .32], [.24, .36], [.30, .42], [.33, .42], [.35, 0]]),
  band: profile([[0, 0], [0, .06], [.03, .10], [.12, .10], [.14, .14], [.20, .18], [.23, .18], [.25, 0]]), thin: profile([[0, 0], [0, .05], [.02, .08], [.09, .08], [.12, .11], [.14, .11], [.15, 0]]),
  arch: profile([[0, 0], [0, .06], [.12, .06], [.13, .09], [.26, .09], [.28, .12], [.32, .12], [.33, 0]]), coping: profile([[0, 0], [0, .07], [.03, .10], [.10, .10], [.12, .06], [.13, -.30]]), foot: profile([[0, .12], [.50, .12], [.56, .07], [.57, 0]]),
  step: profile([[0, .75], [.16, .75], [.16, .50], [.32, .50], [.32, .27], [.48, .27], [.50, .20], [.62, .10], [.66, 0]]), church: profile([[0, 0], [0, .06], [.06, .10], [.08, .16], [.34, .20], [.36, .26], [.46, .38], [.50, .40], [.56, .40], [.58, 0]]),
};

// ---------- what a tile looks like from the street ------------------------------------------------------------
function survey(id, out) {
  const roads = []; if (W.tileEdges && id >= 0) for (const t of [id, id - 1, id + 1, id - W.TX, id + W.TX]) for (const e of W.tileEdges[t] || []) if (!e.tu && !e.br && e.c > 0 && e.c < 10) for (let j = 1; j < e.k; j++) roads.push(e.P[2 * j - 2], e.P[2 * j - 1], e.P[2 * j], e.P[2 * j + 1], e.c);
  const box = out.houses.map(h => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of h.O) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); } return [a, b, c, d]; });
  const inside = (O, x, z) => { let r = false; for (let i = 0, j = O.length - 1; i < O.length; j = i++) if (O[i][1] > z !== O[j][1] > z && x < (O[j][0] - O[i][0]) * (z - O[i][1]) / (O[j][1] - O[i][1]) + O[i][0]) r = !r; return r; };
  const walls = []; let bays = 0;
  out.houses.forEach((h, hi) => {
    if (h.k !== 2 && h.k !== 6 && h.k !== 7 || h.mh > 1 || h.H < 3) return; const n = h.E.length; h.gr = [];
    h.E.forEach((e, j) => {
      const w = { h, e, j, lo: -99, st: 1e3, lvl: 0 }; h.gr.push(w); if (e.l < .5) return; let hid = 0, low = 1e9;
      for (const t of [.15, .5, .85]) { const x = e.a[0] + (e.b[0] - e.a[0]) * t + e.nx * .7, z = e.a[1] + (e.b[1] - e.a[1]) * t + e.nz * .7; for (let q = 0; q < box.length; q++) { const b = box[q]; if (q === hi || x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue; const o = out.houses[q]; if (o.mh < .5 && inside(o.O, x, z)) { hid++; low = Math.min(low, o.y + o.H + o.par - h.y); break; } } }
      if (hid > 1) { if (low > h.H - 2.5) return; w.lo = low; }
      const x = (e.a[0] + e.b[0]) / 2, z = (e.a[1] + e.b[1]) / 2; if (h.lab) w.st = h.lab(e); else for (let r = 0; r < roads.length; r += 5) { const ax = roads[r], az = roads[r + 1], dx = roads[r + 2] - ax, dz = roads[r + 3] - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), qx = ax + dx * t - x, qz = az + dz * t - z, d = Math.hypot(qx, qz); if (d < w.st && qx * e.nx + qz * e.nz > .35 * d) w.st = d - (roads[r + 4] < 5 ? 6 : 0); }
      w.lvl = w.st < 34 ? 2 : 1; if (e.l < 1.9) w.lvl = Math.min(w.lvl, 1); walls.push(w); if (w.lvl > 1) bays += e.l / 3 * h.H / 4;
    });
    h.gr.forEach((w, j) => { // mitres: how the corner at each end leans
      const p = h.gr[(j + n - 1) % n], q = h.gr[(j + 1) % n], f = (a, b) => { const d = 1 + a.nx * b.nx + a.nz * b.nz; if (d < .15) return null; const mx = (a.nx + b.nx) / d, mz = (a.nz + b.nz) / d; return [mx, mz]; }, e = w.e, ml = f(p.e, e), mr = f(e, q.e), dot = m => m ? Math.max(-3, Math.min(3, m[0] * e.nz - m[1] * e.nx)) : 0;
      w.k0 = p.lvl ? dot(ml) : 0; w.k1 = q.lvl ? dot(mr) : 0; w.c0 = p.lvl && ml ? 0 : 1; w.c1 = q.lvl && mr ? 0 : 1; w.next = q;
    });
  });
  return { walls: walls.sort((a, b) => a.st - b.st || b.e.l - a.e.l), per: 60000 / Math.max(bays, 1) };
}

// ---------- a house, chosen from its seed ----------------------------------------------------------------------
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const DOORS = [[.17, .075, .035], [.10, .045, .025], [.055, .10, .075], [.20, .10, .05], [.13, .028, .022], [.07, .085, .11]], pick = (R, a) => a[Math.floor(R() * a.length)];
function design(h) {
  if (h.gd) return h.gd; const R = rand(h.seed * 7 + 13), st = h.st % 4, g = grid(h, h.E[0]), fl = g.floors, D = { fh: g.fh, fl, st, arch: g.arch }, own = OWN[g.layer], wc = [h.wc.r, h.wc.g, h.wc.b], s2 = [.55, .7, .8, .02][st];
  /* columns and gables on public houses only in the old city; the districts of the 1970s built theirs plain */ const civic = h.k === 7, old = !h.E[0].a || Math.hypot(h.E[0].a[0], h.E[0].a[1]) < 4300, t = D.t = civic && !old ? 'plain' : civic ? (h.H > 6 && st < 1 || h.H > 6 && st === 3 ? 'school' : 'plain') : st === 0 ? fl >= 5 ? 'stalin' : pick(R, ['belle', 'neo', 'nouveau', 'belle']) : st === 1 ? 'stalin' : st === 2 ? 'georgian' : 'brick';
  const body = mix3(wc, own, g.layer ? s2 : 0), pale = [.60, .55, .46], stone = t === 'stalin' || t === 'georgian';
  D.trim = stone ? mix3(body, pale, .22 + .2 * R()) : civic ? mix3(body, [.62, .60, .56], .5) : R() < .7 ? mix3(body, [.70, .67, .60], .62) : mix3(body, pale, .3); D.trimL = stone ? 2 : 0;
  D.dark = stone && R() < .38; D.rock = D.dark ? mix3([.25, .235, .215], body, .25) : mix3(body, pale, .12); D.rockL = stone ? 11 : 0;
  D.door = pick(R, DOORS); D.roof = [h.rc.r, h.rc.g, h.rc.b]; D.iron = pick(R, [[.02, .022, .024], [.02, .022, .024], [.03, .055, .042], [.05, .035, .028]]);
  D.rust = civic ? 0 : h.H < 6.5 ? 0 : fl >= 5 && stone ? 2 : 1; D.blocks = stone; D.rh = D.fh / Math.round(D.fh / .56);
  D.head = { belle: pick(R, [['headT', 'headS'], ['headS', 'headG'], ['headF', 'headT'], ['headG', 'headG']]), neo: pick(R, [['headT', 'headF'], ['headF', 'headF'], ['headT', 'headT']]), nouveau: ['keyM', 'keyL'], stalin: pick(R, [['headF', 'headF'], ['headT', 'headF'], ['headS', 'headF']]), georgian: ['headF', 'headF'], brick: pick(R, [['key', 'key'], ['keyL', 'key'], ['headS', 'key']]), school: ['headF', ''], plain: ['', ''] }[t];
  D.up = { belle: pick(R, ['headG', 'key', 'keyM', 'headF']), neo: pick(R, ['headF', 'key']), nouveau: 'headG', stalin: pick(R, ['key', 'headF', '']), georgian: 'key', brick: 'key', school: '', plain: '' }[t];
  D.frame = D.arch > .4 ? 'frame5' : D.arch > .1 ? 'frame2' : R() < .35 && !stone ? 'frameE' : 'frame0'; D.apron = { belle: pick(R, ['apron', 'apronB', 'apron']), neo: pick(R, ['', 'apronB']), nouveau: 'apron', stalin: pick(R, ['', 'apronG']), georgian: 'apronG', brick: '', school: '', plain: '' }[t];
  D.cap = t === 'georgian' ? 'capGeo' : t === 'school' || t === 'stalin' && R() < .5 ? 'capTus' : 'capCor'; D.order = { belle: R() < .7 ? 'ends' : 'all', neo: 'all', nouveau: 'ends', stalin: R() < .5 ? 'mid' : '', georgian: R() < .5 ? 'ends' : 'mid', brick: 'quoin', school: R() < .7 ? 'all' : 'quoin', plain: '' }[t]; D.shaft = t === 'neo' || t === 'belle' && R() < .5 ? 'pilShaft' : 'pilPlain';
  D.frieze = { belle: pick(R, ['swag', 'rinceau']), neo: pick(R, ['key', 'rinceau']), nouveau: 'swag', stalin: pick(R, ['chain', 'rinceau', 'key']), georgian: pick(R, ['chain', 'vine']), brick: 'eggs', school: '', plain: '' }[t]; D.under = { belle: 'modil', neo: 'dentil', nouveau: 'console', stalin: pick(R, ['modil', 'arcature', 'modil']), georgian: 'arcature', brick: pick(R, ['arcature', 'dentil']), school: 'dentil', plain: '' }[t];
  D.balc = { belle: pick(R, ['balI1', 'balI2']), neo: pick(R, ['balS', 'balI3']), nouveau: 'balI2', stalin: pick(R, ['balI1', 'balS', 'balI1']), georgian: pick(R, ['balI1', 'balS']), brick: pick(R, ['balI3', 'balI2']), school: '', plain: '' }[t]; D.bp = Math.floor(R() * 4); D.log = (t === 'stalin' || t === 'georgian') && fl >= 4 && R() < .75;
  D.top = { belle: pick(R, ['balus', 'urn', 'balus']), neo: pick(R, ['balus', 'gable', '']), nouveau: 'shield', stalin: pick(R, ['obelisk', 'balus', 'balus']), georgian: pick(R, ['obelisk', '']), brick: pick(R, ['', 'urn']), school: 'gable', plain: '' }[t]; D.tower = !civic && fl >= 3 && R() < .7 ? (stone ? 'spire' : 'domeR') : ''; D.portal = { belle: pick(R, ['portalA', 'portalC']), neo: 'portalB', nouveau: 'portalA', stalin: pick(R, ['portalB', 'portalC', 'portalB']), georgian: 'portalG', brick: 'portalA', school: 'portalB', plain: '' }[t]; D.r = R(); D.flag = civic ? R() < .6 : stone && R() < .15; D.towers = 0; return h.gd = D;
}
// Plain houses and low public ones have no portal from the kit; shops.js gives them a painted door
export const bareDoor = h => !design(h).portal || h.k === 7 && h.H < 6.5;
function palette(h, D) { seed8 = h.seed & 255; paint(WALL, ...D.trim, D.trimL); paint(ORN, ...D.trim, D.trimL); paint(CUT, ...D.trim, D.trimL); paint(STONE, ...D.rock, D.rockL); paint(BLOCK, ...D.rock, D.rockL); paint(FOOT, .20, .19, .175, 2); paint(IRON, ...D.iron); paint(ICUT, ...D.iron); paint(WOOD, ...D.door.map(v => v * 1.3)); paint(DOOR, ...D.door.map(v => v * 2.6)); paint(GLASS, .02, .02, .02); paint(GILT, .55, .36, .10); paint(ROOF, ...D.roof, 5); paint(GLOW, 1, .9, .7); paint(RED, .30, .008, .015); }

function repeat(nm, x0, x1, y, step, z = 0, sx = 1, sy = 1, sz = 1) { const n = Math.max(1, Math.round((x1 - x0) / step)), s = (x1 - x0) / n; for (let i = 0; i < n; i++) put(nm, x0 + (i + .5) * s, y, z, sx, sy, sz); }
// Stone courses of the ground floor, cut round every opening; the upright joints are drawn by the material
function courses(D, w, g, L, y0, y1, holes) {
  const { rh } = D, d = D.blocks ? .10 : .07, c = .03, k = .707, m = D.blocks ? BLOCK : STONE;
  for (let r = Math.floor(y0 / rh); r * rh < y1 - .1; r++) {
    const a = Math.max(r * rh + .008, y0), b = Math.min((r + 1) * rh - .008, y1), t = r & 1 ? 127 : 128; if (b - a < .1) continue; const cut = []; for (const o of holes) if (b > o[2] + .03 && a < o[3] - .02) cut.push(o); cut.sort((p, q) => p[0] - q[0]);
    let x = 0; const span = (s, e) => { if (e - s < .10 || !room(S, 24, 36)) return; const l = s < .01, q = e > L - .01, s0 = s + (l ? w.k0 * d : 0), e0 = e + (q ? w.k1 * d : 0), i = l ? 0 : c, j = q ? 0 : c, X0 = s0 + i, X1 = e0 - j;
      const f = (p, u, v, n, ny, nn, a0, a1) => { vert(S, p[0], p[1], p[2], 0, ny, nn, p[0], p[1], m, a0, t); vert(S, u[0], u[1], u[2], 0, ny, nn, u[0], u[1], m, a0, t); vert(S, v[0], v[1], v[2], 0, ny, nn, v[0], v[1], m, a1, t); vert(S, n[0], n[1], n[2], 0, ny, nn, n[0], n[1], m, a1, t); close(S); };
      f([X0, a + c, d], [X1, a + c, d], [X1, b - c, d], [X0, b - c, d], 0, 1, 1, 1); f([s0, a, d - .05], [e0, a, d - .05], [X1, a + c, d], [X0, a + c, d], -k, k, .5, .95); f([X0, b - c, d], [X1, b - c, d], [e0, b, d - .05], [s0, b, d - .05], k, k, 1, .7);
      if (!l) face([s0, a, 0, .5], [X0, a + c, d, .9], [X0, b - c, d, .9], [s0, b, 0, .5], STONE); if (!q) face([X1, a + c, d, .9], [e0, a, 0, .5], [e0, b, 0, .5], [X1, b - c, d, .9], STONE); };
    for (const o of cut) { span(x, o[0]); x = Math.max(x, o[1]); } span(x, L);
  }
}
function crown(w, eco) { // cornice and top: goes all the way round
  const { h, e, k0, k1, c0, c1 } = w, D = design(h), L = e.l, big = D.t !== 'plain' && h.H > 7; palette(h, D); frame(e.a[0], h.y, e.a[1], e.nz, -e.nx); run(big ? P.crown : P.crownS, 0, L, h.H - (big ? .42 : .25), k0, k1, c0, c1); run(P.coping, 0, L, h.par + h.H, k0, k1, c0, c1, .02);
  if (D.rust && w.lo < D.fh * D.rust) run(P.band, 0, L, D.fh * D.rust - .20, k0, k1, c0, c1, 0, WALL, 1.25, 1.35);
}
// eco: 0 everything, 1 plainer upper floors, 2 windows with frames, 3 windows with sill and lintel only
function wall(w, eco, per) {
  const { h, e } = w, D = design(h), g = grid(h, e), { fh, fl } = D, { n, b } = g, L = e.l, H = h.H, full = w.lvl > 1 && eco < 2, civic = h.k === 7; palette(h, D); frame(e.a[0], h.y, e.a[1], e.nz, -e.nx);
  const lo = Math.max(w.lo, -9), gl = Math.min(e.g0, e.g1), { k0, k1, c0, c1 } = w, plain = D.t === 'plain', big = !plain && H > 7;
  const cy = H - (big ? .42 : .25);
  if (L < 1.2) return; const rust = D.rust, ry = rust * fh;
  if (full && big && !plain) {
    run(P.arch, 0, L, cy - .78, k0, k1, c0, c1); if (D.frieze) strip(D.frieze, 0, L, cy - .44, cy - .02, .03, k0, k1, D.frieze === 'swag' ? 1 : 0, D.r);
    if (D.under === 'dentil') repeat('dentil', .1, L - .1, cy + .13, .30, .16, 1.2, 1.05, 1.6); else if (D.under === 'modil') repeat('modil', .05, L - .05, cy + .10, .74, .16); else if (D.under === 'console') repeat('console', 0, L, cy + .08, b / 2, .02, .8, 1.05, .82); else if (D.under === 'arcature') repeat('arcature', 0, L, cy + .13, .52, .10, 1, 1, 1.5);
  }
  if (rust && lo < ry && full && D.frieze && fh > 3.7) { strip(D.t === 'georgian' ? 'chain' : 'key', 0, L, ry - .50, ry - .22, .025, k0, k1); }
  // ---- openings
  const holes = [], win = [], doors = []; if (e.shop) for (let j = 0, m = Math.max(1, Math.floor(L / 6.5)), hw = L / m / 2; j < m; j++) holes.push([(j + .5) * L / m - hw, (j + .5) * L / m + hw, -99, 3.55]); // shopfronts as shops.js lays them out
  for (let i = 0; i < n; i++) { const d = g.door(i); if (d) { doors.push(d); holes.push([d.u - d.w / 2 - .19, d.u + d.w / 2 + .19, -99, d.y + d.h / 2 + .2]); } for (let f = g.f0; f < g.floors; f++) { const o = g.win(i, f); if (o.blank || o.y < lo) continue; win.push(o); if (f < rust) holes.push([o.u - o.w / 2 - .03, o.u + o.w / 2 + .03, o.y - o.h / 2 - .02, o.y + o.h / 2 + .02]); } }
  const cellar = []; if (full && !e.shop && !e.gab) for (let i = 0; i < n; i++) { // a tall blank foot on a slope gets the windows of a half-cellar
    if (g.door(i)) continue; let s = 99; const q = g.ground(i), u = (i + .5) * b; for (const o of win) if (o.i === i) s = Math.min(s, o.y - o.h / 2 - q); if (s < 1.9 || s > 90) continue; const y0 = q + (s > 3 ? .9 : .35), y1 = Math.min(q + s - .6, y0 + (s > 3 ? 1.7 : .8)); if (y1 - y0 > .45) { cellar.push([u, y0, y1]); holes.push([u - .66, u + .66, y0 - .12, y1 + .16]); } }
  const spare = fh - g.sill - g.wh, mid = (n - 1) / 2, doorI = doors.length ? doors[0].i : -9, pilH = H - .42 - .80; let bal = 0;
  if (rust && full && lo < 0) courses(D, w, g, L, gl - .35, ry - (fh > 3.7 && D.frieze ? .52 : .20), holes);
  else if (!rust && eco < 3 && !e.shop) { let x = 0; for (const o of [...doors.map(d => [d.u - d.w / 2 - .2, d.u + d.w / 2 + .2]), [L, L]]) { if (o[0] - x > .1) run(P.foot, x, o[0], Math.max(gl, -1.5), x ? 0 : k0, o[0] === L ? k1 : 0, 1, 1, 0, FOOT); x = o[1]; } }
  // ---- loggias, one above the other
  const logs = new Set(); if (full && D.log && n >= 5 && !eco && b > 2.4 && b < 3.9 && fh > 3.5) { const c = n % 2 && n < 9 ? [mid] : n >= 9 ? [2, n - 3] : [1, n - 2], top = Math.max(rust + 1, fl - 1); for (const i of c) { if (i === doorI && rust < 2 || e.gab) continue; const u = (i + .5) * b, sy = fh / 3.62, sx = b / 3.0 * .96; for (let f = rust; f < top; f++) { if (tris() > MAX * .72) break; logs.add(i + f * 64); const y = f * fh + .22; put('logBay', u, y, 0, sx, sy); put('logCol', u - 1.5 * sx, y, 0, 1, sy); put('logCol', u + 1.5 * sx, y, 0, 1, sy); put('logSide', u - 1.5 * sx, y, 0, 1, sy); put('logSide', u + 1.5 * sx, y, 0, 1, sy); } } }
  for (const [u, y0, y1] of cellar) { const x0 = u - .52, x1 = u + .52; face([x0, y0, .02], [x1, y0, .02], [x1, y1, .02], [x0, y1, .02], GLASS); for (const x of [x0, u - .035, x1 - .07]) box(x, x + .07, y0, y1, .02, .06, WOOD, .9, 0, 0); if (y1 - y0 > 1) box(x0, x1, y0 + (y1 - y0) * .68, y0 + (y1 - y0) * .68 + .06, .02, .06, WOOD, .9); box(x0 - .14, x0, y0, y1 + .16, 0, .14, WALL, .8, .02); box(x1, x1 + .14, y0, y1 + .16, 0, .14, WALL, .8, .02); box(x0, x1, y1, y1 + .16, 0, .14, WALL, .8, .02); box(x0 - .18, x1 + .18, y0 - .12, y0, 0, .2, WALL, .8, .02); for (let k = 1; k < 6; k++) box(x0 + k * .173 - .009, x0 + k * .173 + .009, y0, y1, .085, .1, IRON, 1, 0, 0); }
  // ---- windows
  const rows = eco ? 1 : per < 60 ? 1 : per < 150 ? 2 : 9;
  for (const o of win) {
    if (tris() > MAX - 600) return; const { i, f } = o, dx = o.w / 2 - .6, dy = o.h / 2 - 1.18, log = logs.has(i + f * 64); if (o.kind !== 'window') continue;
    if (eco > 2) { const a = o.u - o.w / 2 - .14, c = o.u + o.w / 2 + .14, t = o.y + o.h / 2, d = o.y - o.h / 2; box(a, c, d - .09, d, 0, .16, WALL, .7, 0, 15); if (!plain) box(a, c, t + .16, t + .30, 0, .15, WALL, .7, 0, 15); continue; }
    if (!full) { if (!plain) { put(D.arch > .1 ? D.frame : 'frameL', o.u, o.y, 0, 1, 1, 1, dx, dy); put('sillL', o.u, o.y, 0, 1, 1, 1, dx, dy); } continue; }
    if (log) { put('frameL', o.u, o.y, 0, 1, 1, 1, dx, dy); continue; }
    if (f < rust) { if (o.y - o.h / 2 > gl + .4) { put('sillL', o.u, o.y, 0, 1, 1, 1, dx - .1, dy); if (f === 0 || !eco) put(D.arch > .1 ? D.frame : 'key', o.u, o.y, D.arch > .1 ? 0 : .02, 1, 1, 1, dx, dy); } continue; }
    if (plain) { put('sillL', o.u, o.y, 0, 1, 1, 1, dx, dy); continue; }
    const low = f - rust, last = f === fl - 1, rich = low < rows; put(rich ? D.frame : D.arch > .1 ? D.frame : 'frameL', o.u, o.y, 0, 1, 1, 1, dx, dy); put(rich ? 'sill' : 'sillL', o.u, o.y, 0, 1, 1, 1, dx, dy);
    let hd = low === 0 && !last ? D.head[Math.abs(i - Math.floor(mid)) & 1 ? 1 : 0] : D.up; if (last && spare < 1.2 && (hd[0] === 'h')) hd = D.t === 'belle' || D.t === 'nouveau' ? 'keyM' : 'key'; if (spare < .62 && hd[0] === 'h' || !rich && hd !== 'key') hd = hd && spare > .4 ? 'key' : ''; if (hd && spare > .4) put(hd, o.u, o.y, 0, 1, 1, 1, hd[0] === 'k' ? 0 : dx, dy);
    if (rich && D.apron && low !== 1 && g.sill > .78 && fh > 3.6 && !(low === 0 && rust === 0)) put(D.apron, o.u, o.y, 0, 1, 1, 1, dx, dy);
    // balconies
    const c = Math.abs(i - mid), on = D.balc && b > 2.3 && f >= Math.max(1, rust) && !last && (D.bp === 0 ? c < 1 || i === 1 || i === n - 2 : D.bp === 1 ? (i & 1) === (f & 1) : D.bp === 2 ? c < 1.2 && low === 0 || (i % 3 === 1) : i % 4 === 1 || i % 4 === 2 && low === 0) && !(i === doorI && f <= 1);
    if (on && tris() < MAX * .8) { const a = D.balc === 'balS' && bal++ > 3 ? 'balI1' : D.balc; put(a, o.u, f * fh + .10, .02, Math.min(1, (b - .62) / 2.42)); } else if (rich && D.balc && D.bp > 1 && low < 2 && c < n) put('french', o.u, o.y, .03, 1, 1, 1, dx, dy);
  }
  if (!full) return;
  // ---- pilasters or corner stones
  const y0 = Math.max(ry + .12, gl + .5), ph = pilH - y0; if (D.order === 'quoin') { let r = 0; for (let y = Math.max(ry + .12, gl + .6); y < H - 1.3; y += .46, r++) { const a = r & 1 ? .34 : .56; box(k0 * .06, a, y + .012, y + .448, 0, .06, WALL, .8, .02, 0); box(L - a, L + k1 * .06, y + .012, y + .448, 0, .06, WALL, .8, .02, 0); } }
  else if (D.order && ph > 2.5) for (let i = 0; i <= n; i++) {
    const c = Math.abs(i - n / 2); if (!(D.order === 'all' || i === 0 || i === n || D.order === 'mid' && n > 5 && c > .6 && c < 1.8)) continue; const u = i === 0 ? .30 : i === n ? L - .30 : i * b, ch = D.cap === 'capTus' ? .36 : D.cap === 'capGeo' ? .72 : .80; if (logs.size && [...logs].some(q => q % 64 === i || q % 64 === i - 1)) continue;
    put('pilBase', u, y0, 0); put(eco ? 'pilPlain' : D.shaft, u, y0 + .30, 0, 1, ph - .30 - ch); put(D.cap, u, y0 + ph - ch, 0); if (D.t === 'georgian' && !eco) put('boss', u, y0 + ph * .72, .09, .62, .62);
  }
  // ---- way in
  for (const d of doors) { if (!D.portal || civic && H < 6.5) continue; const y = d.y - d.h / 2, k = Math.min(1, (Math.max(fh, 3.4) + .75) / 5), p = D.portal === 'portalB' && !civic && rust === 1 && fh < 4 ? 'portalA' : D.portal; put(p, d.u, y, rust ? .07 : .02, d.w / 1.7, d.h / 2.9); if (y > gl + .12 || civic) put('steps', d.u, y, 0, d.w / 1.7); for (const s of [-1, 1]) put('lamp', d.u + s * (d.w * .5 + 1.45), y + 2.35, rust ? .09 : .02, 1.25, 1.25, 1.25); if (D.flag) for (const s of civic ? [-1, 1] : [1]) put('flag', d.u + s * b * .5 - .3, Math.min(fh + .6, H - 3), .05); }
  if (e.shop && D.flag && n > 3) put('flag', L / 2 - b / 2, fh + 1, .1);
  // ---- rain pipes
  if (L > 6 && !D.order) for (const x of [.22, L - .22]) { put('pipe', x, gl + .25, .08, 1.1, H - gl - 1.55); put('hopper', x, H - 1.32, .08); }
  // ---- skyline
  const ty = H + h.par + .13; if (big && w.st < 40 && !eco) {
    if (D.top === 'balus') { const m = Math.max(1, Math.round(L / 3)), s = L / m; for (let i = 0; i <= m; i++) box(Math.max(0, i * s - .19), Math.min(L, i * s + .19), ty, ty + .78, -.30, .04, WALL, 1); for (let i = 0; i < m; i++) put('balus', (i + .5) * s, ty + .06, -.13, (s - .38) / 2); box(0, L, ty + .64, ty + .75, -.27, .01, WALL, .9); if (D.r < .5) for (let i = 0; i <= m; i += Math.max(1, Math.round(m / 3))) put('urn', Math.min(L - .2, Math.max(.2, i * s)), ty + .78, -.13, .9, .9, .9); }
    if (D.top === 'urn' || D.top === 'obelisk') { const m = Math.max(2, Math.round(L / (b * 2))); for (let i = 0; i <= m; i++) put(D.top, Math.min(L - .3, Math.max(.3, i * L / m)), ty, -.12, 1.1, 1.1, 1.1); }
    if (D.top === 'gable' && L > 11 && n > 2) { const k = Math.min(1.7, (n % 2 ? 3 : 4) * b / 6.6); put('gable', L / 2, ty + .02, 0, k, k * .92); if (civic && D.flag) put('urn', L / 2, ty + 1.62 * k, -.1); }
    if (D.top === 'shield' && L > 8) { box(L / 2 - 2.0, L / 2 + 2.0, ty, ty + .95, -.32, .05, WALL, .9, .02); put('shield', L / 2, ty + .62, .05, 1.35, 1.35); run(P.thin, L / 2 - 2.0, L / 2 - .7, ty + .95, 0, 0, 1, 1, .02); run(P.thin, L / 2 + .7, L / 2 + 2.0, ty + .95, 0, 0, 1, 1, .02); for (const s of [-1, 1]) put('urn', L / 2 + s * 1.8, ty + 1.08, -.13); }
    const q = w.next; if (D.tower && !D.towers && q && q.lvl > 1 && q.st < 40 && w.k1 > .55 && w.k1 < 1.7 && L > 8 && q.e.l > 8) { D.towers = 1; const r = Math.min(2.5, 1.35 + fl * .2); put(D.tower, L - r * w.k1 * .98, H + h.par - (D.tower === 'spire' ? .1 : 0), -r * .98, r, r * .95, r); }
  }
}

// ---------- churches: a stone cross with a drum -------------------------------------------------------------------
function church(h, eco) {
  const R = rand(h.seed * 3 + 5), own = OWN[[8, 3, 9, 7][h.st % 4]], body = mix3([h.wc.r, h.wc.g, h.wc.b], own, .7), H = h.H, D = h.gd ||= { trim: mix3(body, [.62, .55, .42], .25), trimL: 9, rock: body, rockL: [8, 3, 9, 7][h.st % 4], door: DOORS[1], roof: pick(R, [[.10, .13, .12], [.17, .11, .085], [.20, .19, .17], [.13, .075, .05]]), iron: [.02, .02, .02], portal: 0 }; palette(h, D);
  const small = H < 5.2; let main = null; for (const w of h.gr) if (w.lvl && (!main || w.st - w.e.l * .3 < main.st - main.e.l * .3)) main = w;
  for (const w of h.gr) {
    const { e, k0, k1, c0, c1 } = w, L = e.l; if (!w.lvl || tris() > MAX - 8000) continue; const g = grid(h, e), gl = Math.min(e.g0, e.g1); frame(e.a[0], h.y, e.a[1], e.nz, -e.nx); run(P.church, 0, L, H - .40, k0, k1, c0, c1); if (L > 1) strip('chain', 0, L, H - .74, H - .42, .03, k0, k1); if (L < .8) continue;
    const cut = []; for (let i = 0; i < g.n; i++) { const d = g.door(i); if (d) cut.push(d); } let x = 0; for (const d of [...cut, null]) { const q = d ? d.u - 1.25 : L; if (q - x > .1) run(P.step, x, q, gl - .10, x ? 0 : k0, d ? 0 : k1, x ? 1 : c0, d ? 1 : c1, 0, STONE); x = d ? d.u + 1.25 : L; }
    for (const d of cut) { put('chPortal', d.u, d.y - d.h / 2, .02, d.w / 1.4, d.h / 2.6); if (d.y - d.h / 2 > gl + .1) put('steps', d.u, d.y - d.h / 2, 0, .9); }
    const base = gl + .56, top = H - .85; if (L < 1.9 || top - base < 2) { continue; }
    // blind arches: a wide one round every window, a narrow one at each side
    const b = g.b, wide = Math.min(2.1, b * .54), side = (b - wide) / 2, col = [], arc = []; for (let i = 0; i < g.n; i++) { const u = i * b; if (side > .45) { arc.push([u + side / 2, side / 2]); col.push(u + side, u + side + wide); arc.push([u + b - side / 2, side / 2]); if (i) col.push(u); } else if (i) col.push(u); arc.push([u + b / 2, side > .45 ? wide / 2 : b / 2]); } col.push(.14, L - .14);
    const yw = top - wide / 2 - .1; for (const [u, r0] of arc) { const r = r0 - .02, ys = r0 > side * .5 + .01 ? yw : yw - .0; put('chArch', u, ys, .01, r, r, 1.15); }
    for (const u of col) { if (cut.some(d => Math.abs(d.u - u) < 1.55)) { put('chCap', u, yw - .30, 0); put('chCol', u, Math.min(yw - 1, cut[0].y + 3), 0, 1, yw - .3 - Math.min(yw - 1, cut[0].y + 3)); continue; } put('chBase', u, base, 0); put('chCol', u, base + .2, 0, 1, yw - .5 - base); put('chCap', u, yw - .30, 0); }
    for (let i = 0; i < g.n; i++) { const o = g.win(i, 0); if (o.blank || cut.some(d => Math.abs(d.u - o.u) < 1.6)) { if (!cut.length && !o.blank) put('chCross', o.u, (base + yw) / 2, .01, .8, .8); continue; } put('chWin', o.u, o.y, .01, o.w / .48, o.h / 3); }
  }
  // roof: arms of the cross with gables, lean-tos in the corners, drum
  const bx = h.box || { x: W.b.x[h.i], z: W.b.z[h.i], w: W.b.w[h.i], d: W.b.d[h.i], a: W.b.a[h.i], fill: W.b.fill[h.i] }; let { w, d, a } = bx; if (d > w) { [w, d] = [d, w]; a += Math.PI / 2; } if (w < 4 || d < 3) return; const ca = Math.cos(a), sa = Math.sin(a), f = Math.min(1, (bx.fill ?? 1) + .12), aw = small ? d * .96 : Math.max(2.6, Math.min(d * .5, 9)), hA = small ? .1 : Math.min(2.6, H * .22), rise = aw * .42, y0 = H - .02, y1 = H + hA, W2 = w / 2 * (f > .85 ? 1 : f), D2 = d / 2 * (f > .85 ? 1 : f), hw = aw / 2;
  for (const [turn, len, cross] of [[0, W2, D2], [1, D2, W2]]) {
    if (small && turn) break; const r = turn ? [-sa, ca] : [ca, sa]; frame(bx.x, h.y, bx.z, r[0], r[1]);     // x along the arm, z to its side
    for (const s of [1, -1]) { const F = (p, q, u, v, m, ao) => s > 0 ? face(p, q, u, v, m, ao) : face(q, p, v, u, m, ao); // both slopes, side walls
      const lx = len + .30, ez = hw + .30, ey = y1 - .30 * rise / hw; F([-lx, ey, s * ez], [lx, ey, s * ez], [lx, y1 + rise, 0], [-lx, y1 + rise, 0], ROOF, 1); F([-len, y0, s * hw], [len, y0, s * hw], [len, y1, s * hw], [-len, y1, s * hw], STONE, .9); F([-lx, ey - .16, s * ez], [lx, ey - .16, s * ez], [lx, ey, s * ez], [-lx, ey, s * ez], WALL, .8);
      if (!small && !turn) for (const q of [1, -1]) { const x0 = q * hw, x1 = q * len, y2 = y1 - .15, p = [Math.min(x0, x1), Math.max(x0, x1)]; if (D2 - hw > .5) { F([p[0], y0 + .1, s * (D2 + .2)], [p[1], y0 + .1, s * (D2 + .2)], [p[1], y2, s * hw], [p[0], y2, s * hw], ROOF, .9); const A = [x1, y0, s * D2], B = [x1, y0, s * hw], C2 = [x1, y2, s * hw]; q * s > 0 ? face(A, B, C2, C2, STONE, .8) : face(B, A, C2, C2, STONE, .8); } } }
    for (const s of [1, -1]) { const q = [r[0] * s, r[1] * s]; frame(bx.x + q[0] * len, h.y, bx.z + q[1] * len, q[1], -q[0]); // gable end: x to its right, z out
      face([-hw, y0, .01], [hw, y0, .01], [hw, y1, .01], [-hw, y1, .01], STONE, .9); face([-hw, y1, .01], [hw, y1, .01], [0, y1 + rise, .01], [0, y1 + rise, .01], STONE, 1);
      const sl = Math.hypot(hw, rise), ry2 = rise / hw, ex = hw + .3; for (const t of [1, -1]) { const p = (x, y, z) => [t * x, y, z], F = (A, B, C3, E) => t > 0 ? face(A, B, C3, E, WALL, .85) : face(B, A, E, C3, WALL, .85); const e0 = y1 - .3 * ry2, tp = y1 + rise; F(p(ex, e0 - .30, .34), p(ex, e0 + .04, .34), p(0, tp + .04, .34), p(0, tp - .34, .34)); F(p(ex, e0 - .30, 0), p(ex, e0 - .30, .34), p(0, tp - .34, .34), p(0, tp - .34, 0)); F(p(ex, e0 + .04, .34), p(ex, e0 + .04, -.3), p(0, tp + .04, -.3), p(0, tp + .04, .34)); face([-ex * t, e0 - .3, t > 0 ? 0 : .34], [-ex * t, e0 - .3, t > 0 ? .34 : 0], [-ex * t, e0 + .04, t > 0 ? .34 : 0], [-ex * t, e0 + .04, t > 0 ? 0 : .34], WALL, .8); }
      if (!small && hw > 1.6) { put('chCross', 0, y1 + rise * .18, .02, Math.min(1, hw / 3), Math.min(1, hw / 3)); put('boss', 0, y1 + rise * .62, .02, .6, .6); } }
  }
  if (small) { frame(bx.x, h.y, bx.z, ca, sa); put('chBell', -W2 + 1.1, y1 + rise - .35, 0, .8, .8, .8); return; }
  frame(bx.x, h.y, bx.z, ca, sa); const r = hw * .86, yb = y1 + rise * .35; put('chDome', 0, yb, 0, r, Math.max(r * .92, 1.9), r);
}

function emit(group) {
  for (const [B, m] of [[S, mats?.solid], [Q, mats?.cut]]) {
    if (!B.i) continue; const g = new T.BufferGeometry(), v = B.v, at = (n, a, k, nrm) => g.setAttribute(n, new T.BufferAttribute(a.slice(0, v * k), k, nrm)); at('position', B.P, 3); at('normal', B.N, 4, true); at('aT', B.T, 2); at('aC', B.C, 4, true); at('aM', B.M, 4, true); g.setIndex(new T.BufferAttribute(v < 65536 ? new Uint16Array(B.I.subarray(0, B.i)) : B.I.slice(0, B.i), 1));
    const o = new T.Mesh(g, m); o.name = 'grand'; o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; if (B === Q) o.customDepthMaterial = mats?.dep; group.add(o);
  }
}

// ---------- the tile ----------------------------------------------------------------------------------------------
function* build(id, group, out) {
  S.v = S.i = Q.v = Q.i = 0; const sv = out.grand ||= survey(id, out), done = new Set(); for (const h of out.houses) if (h.gd) h.gd.towers = 0; yield;
  let c = 0; for (const w of sv.walls) if (w.h.k !== 6) { crown(w); if (!(++c % 12)) yield; } yield;
  for (const w of sv.walls) {
    if (tris() > MAX - 1500) break; if (w.h.k === 6) { if (!done.has(w.h)) { done.add(w.h); church(w.h); yield; } continue; }
    const t = tris(), f = t / MAX, eco = sv.per > 130 ? f > .9 ? 3 : f > .7 ? 1 : 0 : f > .80 ? 3 : f > .52 ? 2 : f > .38 || w.st > 18 ? 1 : 0; wall(w, eco, sv.per); if (stat) stat(w, eco, tris() - t); yield;
  }
  emit(group);
}
// While riding, a tile is worked on for a few milliseconds at a time between pictures; still pictures and the lab get it at once.
const jobs = []; let job = null, ticking = false; const sync = /[?&](still|m=)/.test(globalThis.location?.search ?? '?still');
function tick() {
  const t = performance.now(); while (performance.now() - t < 2.5) { if (!job) { const j = jobs.shift(); if (!j) { ticking = false; return; } if (!j[1].parent) continue; job = [build(...j), j[1]]; } if (!job[1].parent || job[0].next().done) job = null; }
  setTimeout(tick, 5);
}
export function tile(id, group, out, now = sync) {
  if (!out.houses.some(h => h.k === 2 || h.k === 6 || h.k === 7)) return; if (!kit) { waiting.push([id, group, out]); return; }
  S ||= new Buf(200000); Q ||= new Buf(60000); if (now) { for (const _ of build(id, group, out)); return; }
  jobs.push([id, group, out]); if (!ticking) { ticking = true; setTimeout(tick, 0); }
}

/* Three avenue houses (or p.set = [[kind, seed, width, height, depth, shop], …]) with the game's own walls. p.part: one part of the kit by itself on a slab. */
export async function lab({ scene, tex, p }) {
  if (p.kit) { // the kit on a plain wall; wrong-way faces show pink
    await init(tex); await mats.ready; const G = new T.Group(), h = { seed: 4, rc: new T.Color(0x7d5a4c) }, D = { trim: [.55, .5, .42], trimL: 0, rock: [.2, .19, .18], rockL: 11, door: DOORS[0], roof: [.2, .1, .07], iron: [.02, .022, .024] }; S = new Buf(200000); Q = new Buf(60000); palette(h, D); frame(0, 0, 0, 1, 0); for (const [nm, x, y, z] of p.kit) put(nm, x, y, z || 0);
    emit(G); scene.add(G); if (p.back) for (const o of [...G.children]) if (o.material === mats.solid) scene.add(new T.Mesh(o.geometry, new T.MeshBasicMaterial({ color: 0xff00ff, side: T.BackSide }))); if (!p.nowall) { const w = new T.Mesh(new T.PlaneGeometry(60, 12).translate(0, 5, 0), new T.MeshStandardMaterial({ color: 0xb8ad98 })); w.receiveShadow = true; scene.add(w); } return; }
  await init(tex); await mats.ready; const { facade } = await import('../buildings.js'), { dress } = await import('../grid.js');
  const set = p.set || [[2, 4, 24, 17.2, 14], [2, 9, 27, 21, 15], [2, 21, 21, 16.4, 13]], PC = [0xd9c7a3, 0xcdb891, 0xe2d5b8, 0xc9ad87, 0xd6bfa0, 0xc0aa8a], houses = [], A = { P: [], N: [], F: [], I: [], G: [], C: [], X: [] }; let x = -set.reduce((s, q) => s + q[2] + (p.gap || 0), 0) / 2;
  for (const [k, seed, w, H, d, shop] of set) {
    const O = [[x, 0], [x + w, 0], [x + w, -d], [x, -d]], par = k === 6 ? 0 : .7, E = O.map((a, j) => { const b = O[(j + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return { a, b, l, nx: -dz / l, nz: dx / l, g0: 0, g1: 0 }; }); if (shop) E[0].shop = 1;
    const wc = new T.Color(p.wc ?? PC[seed % 6]), h = { i: 0, k, y: 0, H, par, top: H + par, bot: -1, E, O, sd: seed / 65536, seed, wc, rk: 20, rc: new T.Color(k === 6 ? 0x6b7671 : 0x7d5a4c), lo: 0, mh: 0, box: { x: x + w / 2, z: -d / 2, w, d, a: 0, fill: 1 }, lab: e => e.nz > .5 ? 10 : Math.abs(e.nx) > .5 && !p.tight ? 12 : 99 }; dress(h, [0, 1]); houses.push(h);
    const q = (pts, n, info, g, c) => { const v = A.P.length / 3; for (const r of pts) { A.P.push(r[0], r[1], r[2]); A.N.push(...n); A.F.push(r[3], r[4]); A.I.push(...info); A.G.push(...g); A.C.push(c.r, c.g, c.b); } A.X.push(v, v + 1, v + 2, v, v + 2, v + 3); };
    for (const e of E) q([[e.a[0], -1, e.a[1], 0, -1], [e.b[0], -1, e.b[1], e.l, -1], [e.b[0], H + par, e.b[1], e.l, H + par], [e.a[0], H + par, e.a[1], 0, H + par]], [e.nx, 0, e.nz], [k, seed / 65536, e.l, H], [0, 0, e.j + 16 * ((e.shop ? 1 : 0) + (e.gab ? 2 : 0)), Math.min(e.door, 62) + 1 + (e.per < 64 ? 64 * e.per : 0)], wc);
    q([[x, H, 0, 0, 0], [x + w, H, 0, w, 0], [x + w, H, -d, w, d], [x, H, -d, 0, d]], [0, 1, 0], [20, seed / 65536, 10, H], [0, 0, 0, 0], h.rc); x += w + (p.gap || 0);
  }
  const g = new T.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k)); at('position', A.P, 3); at('normal', A.N, 3); at('aF', A.F, 2); at('aI', A.I, 4); at('aG', A.G, 4); at('color', A.C, 3); g.setIndex(A.X); const m = new T.Mesh(g, facade(tex, false)); m.castShadow = m.receiveShadow = true; scene.add(m);
  const G = new T.Group(); scene.add(G); const out = { houses }; const t = performance.now(); tile(-1, G, out); const t2 = performance.now(); tile(-1, new T.Group(), out); console.warn('tile ms', (t2 - t).toFixed(1), 'again', (performance.now() - t2).toFixed(1), houses.map(h => h.gd?.t + ' ' + h.gd?.top + ' ' + h.gd?.balc + ' ' + h.gd?.order).join(' | '), 'tris', G.children.map(o => o.geometry.index.count / 3).join('+'));
}
