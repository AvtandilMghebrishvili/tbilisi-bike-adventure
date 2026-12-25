import * as T from '../lib/three.module.js';
import { W, TS, cutBoxes } from './world.js';
import { shared } from './sky.js';
import { texture, rest } from './textures.js';
import { rockMaterial } from './hills.js';
/* The Mtkvari and the lakes: muddy running water, stone quays with parapets, earth banks out of town, foam at piers, the fall of Leghvtakhevi.
   Everything that draws land asks riverSD() where the river is and leaves a hole there. */
// Where a street goes down into an underpass the same function says "leave a hole": boxes [from, to, half width], the nearest ones to the eye.
const CUT = 64, cutL = Array.from({ length: CUT }, () => new T.Vector4()), cutH = new Float32Array(CUT), cutN = { value: 0 }, cutB = { value: new T.Vector4(1e9, 1e9, -1e9, -1e9) };
// a small picture over that rectangle says which four boxes can touch a point, so no pixel walks through all of them (Direct3D writes such walks out in full)
const CG = 128, cutD = new Uint8Array(CG * CG * 4), cutG = { value: new T.DataTexture(cutD, CG, CG) }; cutG.value.needsUpdate = true;
export const river = { uRiver: { value: null }, uRiverBox: { value: new T.Vector4(0, 0, 1, 1) }, uCutL: { value: cutL }, uCutH: { value: cutH }, uCutN: cutN, uCutB: cutB, uCutG: cutG };
export const riverGLSL = `uniform sampler2D uRiver; uniform vec4 uRiverBox,uCutB; uniform vec4 uCutL[${CUT}]; uniform float uCutH[${CUT}]; uniform int uCutN; uniform sampler2D uCutG; float bankSD(vec2 p){ return (textureLod(uRiver,(p-uRiverBox.xy)/uRiverBox.zw,0.).r*255.-128.)*.25; }
  float riverSD(vec2 p){ if(uCutN>0&&p.x>uCutB.x&&p.y>uCutB.y&&p.x<uCutB.z&&p.y<uCutB.w){ ivec4 k=ivec4(texelFetch(uCutG,ivec2((p-uCutB.xy)/(uCutB.zw-uCutB.xy)*${CG}.),0)*255.+.5); for(int j=0;j<4;j++){ int i=k.x-1; if(i<0) break; k=k.yzwx; vec4 c=uCutL[i]; vec2 d=c.zw-c.xy, q=p-c.xy; float l=length(d); d/=l; float a=dot(q,d); if(a>-.02&&a<l+.02&&abs(q.x*d.y-q.y*d.x)<uCutH[i]) return -30.; } } return bankSD(p); }`;
let boxes = null; const cutP = { x: 1e9, z: 1e9 };
export function cutAt(x, z) {
  if (Math.hypot(x - cutP.x, z - cutP.z) < 12) return; cutP.x = x; cutP.z = z; boxes ||= cutBoxes().map(b => ({ b, d: 0 })); for (const q of boxes) q.d = Math.min(Math.hypot((q.b[0] + q.b[2]) / 2 - x, (q.b[1] + q.b[3]) / 2 - z), Math.hypot(q.b[0] - x, q.b[1] - z), Math.hypot(q.b[2] - x, q.b[3] - z)); const L = boxes.filter(q => q.d < 700).sort((a, b) => a.d - b.d).slice(0, CUT), B = cutB.value.set(1e9, 1e9, -1e9, -1e9);
  L.forEach(({ b }, i) => { cutL[i].set(b[0], b[1], b[2], b[3]); cutH[i] = b[4]; B.x = Math.min(B.x, b[0] - b[4], b[2] - b[4]); B.y = Math.min(B.y, b[1] - b[4], b[3] - b[4]); B.z = Math.max(B.z, b[0] + b[4], b[2] + b[4]); B.w = Math.max(B.w, b[1] + b[4], b[3] + b[4]); }); cutN.value = L.length;
  cutD.fill(0); const kx = CG / (B.z - B.x), kz = CG / (B.w - B.y), r = .71 / Math.min(kx, kz) + .05; L.forEach(({ b }, n) => { const h = b[4] + r, dx = b[2] - b[0], dz = b[3] - b[1], l = Math.hypot(dx, dz) || 1, lim = (a, k, o) => Math.min(CG - 1, Math.max(0, (a - o) * k | 0)); // every cell a box can touch, nearest boxes first
    for (let j = lim(Math.min(b[1], b[3]) - h, kz, B.y); j <= lim(Math.max(b[1], b[3]) + h, kz, B.y); j++) for (let i = lim(Math.min(b[0], b[2]) - h, kx, B.x); i <= lim(Math.max(b[0], b[2]) + h, kx, B.x); i++) { const qx = B.x + (i + .5) / kx - b[0], qz = B.y + (j + .5) / kz - b[1], a = (qx * dx + qz * dz) / l; if (a < -r || a > l + r || Math.abs(qx * dz - qz * dx) / l > h) continue; for (let o = (j * CG + i) * 4, e = o + 4; o < e; o++) if (!cutD[o]) { cutD[o] = n + 1; break; } } });
  cutG.value.needsUpdate = true;
}

// Metres to the river bank on the 10 m grid (negative over water), in quarter metres round 128
export function initRiver() {
  if (river.uRiver.value) return; const { X0, Z0, C, NX, NZ } = W, D = new Float32Array(NX * NZ).fill(32), R = 32, cross = Array.from({ length: NZ }, () => []);
  for (const w of W.water) if (w.r) for (const r of w.p) for (let i = 0; i < r.length; i++) {
    const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, n = Math.max(1, Math.ceil(Math.sqrt(l) / 60));
    for (let q = 0; q < n; q++) { const x0 = ax + dx * q / n, x1 = ax + dx * (q + 1) / n, z0 = az + dz * q / n, z1 = az + dz * (q + 1) / n, i0 = Math.max(0, Math.ceil((Math.min(x0, x1) - R - X0) / C)), i1 = Math.min(NX - 1, Math.floor((Math.max(x0, x1) + R - X0) / C)), j0 = Math.max(0, Math.ceil((Math.min(z0, z1) - R - Z0) / C)), j1 = Math.min(NZ - 1, Math.floor((Math.max(z0, z1) + R - Z0) / C));
      for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = X0 + k * C - ax, z = Z0 + j * C - az, t = Math.min(1, Math.max(0, (x * dx + z * dz) / l)), d = Math.hypot(x - dx * t, z - dz * t), o = j * NX + k; if (d < D[o]) D[o] = d; } }
    for (let j = Math.max(0, Math.ceil((Math.min(az, bz) - Z0) / C)); j < NZ && Z0 + j * C < Math.max(az, bz); j++) cross[j].push((ax + dx * (Z0 + j * C - az) / dz - X0) / C);
  }
  cross.forEach((c, j) => { c.sort((a, b) => a - b); for (let i = 0; i + 1 < c.length; i += 2) for (let k = Math.max(0, Math.ceil(c[i])); k <= Math.min(NX - 1, c[i + 1]); k++) D[j * NX + k] *= -1; });
  const B = new Uint8Array(NX * NZ); for (let i = 0; i < B.length; i++) B[i] = Math.max(0, Math.min(255, Math.round(D[i] * 4 + 128)));
  const t = new T.DataTexture(B, NX, NZ, T.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; river.uRiver.value = t; river.uRiverBox.value.set(X0 - C / 2, Z0 - C / 2, NX * C, NZ * C);
  W.quayAt = (x, z) => W.riverSD(x, z) < .8;
  W.riverSD = (x, z) => { const u = Math.min(Math.max((x - X0) / C, 0), NX - 1.001), v = Math.min(Math.max((z - Z0) / C, 0), NZ - 1.001), i = u | 0, j = v | 0, o = j * NX + i, a = u - i, b = v - j; return ((B[o] * (1 - a) + B[o + 1] * a) * (1 - b) + (B[o + NX] * (1 - a) + B[o + NX + 1] * a) * b - 128) / 4; };
}

// Coarse map for the water: height of roofs and land, direction of the stream, height of the bare land
function around() {
  const S = 20, nx = Math.floor((W.X1 - W.X0) / S), nz = Math.floor((W.Z1 - W.Z0) / S), D = new Uint16Array(nx * nz * 4), top = new Float32Array(nx * nz), h = T.DataUtils.toHalfFloat, B = W.b, put = (x, z, y) => { const i = (x - W.X0) / S | 0, j = (z - W.Z0) / S | 0; if (i >= 0 && j >= 0 && i < nx && j < nz && y > top[j * nx + i]) top[j * nx + i] = y; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i, q = (j * 2 + 1) * W.NX + i * 2 + 1; top[o] = W.riverSD(W.X0 + (i * 2 + 1) * W.C, W.Z0 + (j * 2 + 1) * W.C) < -21 ? W.H[q] - 30 : W.H[q]; D[o * 4 + 3] = h(W.H[q]); D[o * 4 + 1] = h(.35); D[o * 4 + 2] = h(.2); }
  for (let i = 0; i < B.n; i++) { if (B.h[i] < 5 || W.riverSD(B.x[i], B.z[i]) > 31.5 && B.h[i] < 14) continue; const y = B.y[i] + B.h[i], c = Math.cos(B.a[i]), s = Math.sin(B.a[i]); for (const u of [-.35, 0, .35]) for (const v of [-.35, 0, .35]) put(B.x[i] + c * u * B.w[i] - s * v * B.d[i], B.z[i] + s * u * B.w[i] + c * v * B.d[i], y); }
  for (let i = 0; i < top.length; i++) D[i * 4] = h(top[i]);
  const P = W.city.river, best = new Float32Array(nx * nz).fill(1e9), r = 9; for (let k = 0; k < P.length; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ci = (P[k][0] - W.X0) / S | 0, cj = (P[k][1] - W.Z0) / S | 0; for (let j = Math.max(0, cj - r); j <= Math.min(nz - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(nx - 1, ci + r); i++) { const d = (i - ci) ** 2 + (j - cj) ** 2, o = j * nx + i; if (d < best[o]) { best[o] = d; D[o * 4 + 1] = h((b[0] - a[0]) / l * 1.5); D[o * 4 + 2] = h((b[1] - a[1]) / l * 1.5); } } }
  const t = new T.DataTexture(D, nx, nz, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return { t, box: new T.Vector4(W.X0, W.Z0, nx * S, nz * S) };
}

const add = (a, ...v) => { for (const q of v) a.push(q); };
class Sheet { constructor() { this.P = []; this.U = []; this.I = []; } get n() { return this.P.length / 3; }
  // Joins rows of points into a strip; each row is [[x,y,z,u,v], …]; hard = own corners for every band, so edges stay sharp
  band(A, B, hard) { const m = A.length; if (hard) { for (let i = 0; i + 1 < m; i++) { const b = this.n; for (const p of [A[i], A[i + 1], B[i], B[i + 1]]) { add(this.P, p[0], p[1], p[2]); add(this.U, p[3], p[4]); } add(this.I, b, b + 2, b + 1, b + 1, b + 2, b + 3); } } }
  row(A) { const b = this.n; for (const p of A) { add(this.P, p[0], p[1], p[2]); add(this.U, p[3], p[4]); } return b; }
  join(a, b, m) { for (let i = 0; i + 1 < m; i++) add(this.I, a + i, b + i, a + i + 1, a + i + 1, b + i, b + i + 1); }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); g.computeVertexNormals(); return g; } }

// One bank line in steps of about 6 m: place, landward normal, height of the wall's top, kind, under a bridge or not. landmarks/quays.js reads the same line
export function bankLine(r, island) {
  let ar = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; ar += a[0] * b[1] - b[0] * a[1]; } const flip = (ar > 0) !== island ? 1 : -1, Q = []; let s = 0;
  for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 6)); if (l < .3) continue; for (let j = 0; j < n; j++) { const t = j / n; Q.push({ x: a[0] + dx * t, z: a[1] + dz * t, y: a[2] + (b[2] - a[2]) * t, s: s + l * t }); } s += l; }
  const n = Q.length; if (n < 4) return null;
  for (let i = 0; i < n; i++) { const p = Q[i], a = Q[(i + n - 1) % n], b = Q[(i + 1) % n], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.nx = (b.z - a.z) / l * flip; p.nz = -(b.x - a.x) / l * flip; p.t = Math.max(p.y + .5, W.h(p.x + p.nx * .6, p.z + p.nz * .6)); const up = Math.max(p.t, W.h(p.x + p.nx * 9, p.z + p.nz * 9), W.h(p.x + p.nx * 18, p.z + p.nz * 18)) - p.y; p.k = p.z < -6100 || p.z > 2600 || island ? 'earth' : up > 13 ? 'rock' : 'stone'; p.gap = bridged(p.x, p.z); }
  { const m = Q.map((_, i) => { let a = 0, w = 0; for (let d = -5; d <= 5; d++) { const q = Q[(i + d + n) % n], g = 6 - Math.abs(d); a += q.t * g; w += g; } return a / w; }); Q.forEach((p, i) => { if (p.k !== 'earth') p.t = Math.max(p.t, m[i]); }); }
  for (let i = 0; i < n; i++) if (Q[i].k === 'rock' && Q[(i + 1) % n].k !== 'rock' && Q[(i + n - 1) % n].k !== 'rock') Q[i].k = 'stone';
  return { Q, n, s, flip };
}
const bridged = (x, z) => Water.prototype.bridged(x, z);
export class Water {
  constructor(scene, tex) {
    initRiver(); this.scene = scene; this.g = new T.Group(); this.g.name = 'water'; scene.add(this.g); const A = around(); this.tex = tex;
    this.u = { uTime: shared.uTime, uNight: shared.uNight, uWave: { value: null }, uAround: { value: A.t }, uAroundBox: { value: A.box }, uAbove: { value: tex.above }, uAboveBox: { value: new T.Vector4(W.X0, W.Z0, W.X1 - W.X0, W.Z1 - W.Z0) }, ...river };
    this.surface(); this.ready = this.dress();
  }
  surface() {
    const pos = [], idx = [], kind = [];
    for (const w of W.water) {
      const rings = w.p.map(r => r.map(p => new T.Vector2(p[0], p[1]))), f = T.ShapeUtils.triangulateShape(rings[0], rings.slice(1)), b = pos.length / 3; for (const p of w.p.flat()) { pos.push(p[0], p[2], p[1]); kind.push(w.r ? 1 : 0); }
      for (const [a, c, d] of f) { const X = i => pos[3 * (b + i)], Z = i => pos[3 * (b + i) + 2]; (X(c) - X(a)) * (Z(d) - Z(a)) - (Z(c) - Z(a)) * (X(d) - X(a)) > 0 ? idx.push(b + a, b + d, b + c) : idx.push(b + a, b + c, b + d); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('kind', new T.Float32BufferAttribute(kind, 1)); g.setIndex(idx);
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .1, metalness: 0 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind; varying float vK; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vK=kind;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP; varying float vK; uniform float uTime,uNight; uniform sampler2D uWave,uAround,uAbove; uniform vec4 uAroundBox,uAboveBox; ${riverGLSL}
        vec4 land(vec2 p){ return textureLod(uAround,(p-uAroundBox.xy)/uAroundBox.zw,0.); }
        float wh(vec2 p){ return texture2D(uWave,p).b; }
        float hN(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float wn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(hN(i),hN(i+vec2(1,0)),f.x),mix(hN(i+vec2(0,1)),hN(i+1.),f.x),f.y); }
        vec3 wN; float wFoam,wRough;
        // Two copies of the waves run with the stream and take turns, so the pattern never stretches
        vec2 slopes(vec2 p,vec2 fl){ float t=uTime*.22; vec2 s=vec2(0.); for(int i=0;i<2;i++){ float f=fract(t+float(i)*.5), w=1.-abs(f*2.-1.); vec2 q=p-fl*(f-.5)*4.5+float(i)*vec2(17.3,5.9);
          s+=w*((texture2D(uWave,q/23.).xy-.5)*.7+(texture2D(uWave,mat2(.8,.6,-.6,.8)*q/6.1).xy-.5)*.9+(texture2D(uWave,mat2(.6,-.8,.8,.6)*q/1.7).xy-.5)*.8); } return s; }`)
        .replace('#include <map_fragment>', `
          vec2 p=vP.xz; vec4 L=land(p); vec2 fl=L.gb; float dist=length(vViewPosition), riv=vK, sd=-bankSD(p), depth=vP.y-L.a, fs=length(fl)+1e-4; vec2 fd=fl/fs, sd2=vec2(-fd.y,fd.x);
          // Silt drawn out along the stream: long soft tongues, never a repeating picture. Seen from high up only the broadest are left
          vec2 q0=p-fl*uTime*.6; float hi=smoothstep(150.,900.,dist), top=smoothstep(900.,3500.,dist), band=0., fine=0., broad=wn(p/340.+7.);
          for(int i=0;i<7;i++){ float k=float(i)-3.; band+=wn((q0+fd*k*mix(4.,15.,riv))/12.)/7.; fine+=wn((q0+fd*k*3.4)/3.1+9.)/7.; } band=smoothstep(.30,.70,band); fine=smoothstep(.28,.72,fine);
          band=mix(smoothstep(.2,.8,band*.62+broad*.38),.35+.3*broad,max(top,.55*hi)); band=mix(broad,band,riv); float puff=mix(fine,.5,hi);
          vec3 silt=mix(vec3(.082,.083,.058),vec3(.128,.118,.080),band)*(.92+.16*puff), lake=mix(vec3(.012,.050,.056),vec3(.022,.072,.074),band);
          silt*=mix(vec3(1.),vec3(1.55,1.36,1.06),top); vec3 c=mix(lake,silt,vec3(riv)); c=mix(c,vec3(.15,.13,.085),(1.-riv)*smoothstep(1.6,.1,depth)*.8); c=mix(c,vec3(.105,.096,.064),riv*smoothstep(8.,.5,sd)*.55);
          // Rapids: here and there the bed rises and the stream breaks into white ridges across itself
          float shoal=riv*smoothstep(.70,.84,wn(p/83.+31.))*smoothstep(1.,7.,sd), rid=(wn((q0-sd2*2.2)/2.1)+wn(q0/2.1)+wn((q0+sd2*2.2)/2.1))/3., chop=wh((p-fl*uTime*1.1)/3.7+.5);
          float n1=wh((p-fl*uTime*.9)/3.1), n2=wh((p-fl*uTime*1.1)/.83+.5); wFoam=riv*smoothstep(1.1,.15,sd+(n1-.5)*1.6)*smoothstep(.46,.62,n2)*.7;
          wFoam+=shoal*smoothstep(.56,.80,rid*.55+chop*.55)*mix(smoothstep(.36,.6,n2),.45,smoothstep(40.,140.,dist))*(.15+.75*fine)*.75; wFoam*=mix(1.,.25,hi)*(1.-top); diffuseColor.rgb=mix(c,vec3(.62,.61,.55),clamp(wFoam,0.,.9));
          vec2 sl=slopes(p,mix(fl*.6,fl,riv))*mix(.17,.21,riv)*(.6+.7*puff+shoal*1.2)*mix(1.,.12,smoothstep(70.,600.,dist)); wN=normalize(vec3(-sl.x,1.,-sl.y)); wRough=mix(.055,.34,smoothstep(30.,1800.,dist));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(wRough,.8,wFoam);').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directSpecular*=mix(1.,.22,smoothstep(500.,2500.,dist));')
        .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(wN,0.)).xyz);')
        // Banks, houses and hills in the mirror: walk along the reflected ray over the map of heights
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          { vec3 V=normalize(cameraPosition-vP), fN=normalize(mix(vec3(0.,1.,0.),wN,.55)), r=reflect(-V,fN); r.y=max(r.y,.015); float t=2.5,hit=0.,ang=-1.; vec2 hp=vP.xz;
            float jit=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); t*=.93+.14*jit;
            // Over the river the map of the banks says how far one may safely step
            for(int i=0;i<18;i++){ vec3 q=vP+r*t; float g=riv>.5?-bankSD(q.xz):-1.; if(g>.4){ t+=max(1.,g*.97)/max(.2,length(r.xz)); continue; } float over=land(q.xz).r-q.y; float an=over/t; if(an>ang){ ang=an; hp=q.xz+r.xz*4.; } if(an>.03) break; t=t*1.25+2.; } hit=smoothstep(-.012,.03,ang);
            if(hit>0.){ vec3 a=textureLod(uAbove,vec2((hp.x-uAboveBox.x)/uAboveBox.z,1.-(hp.y-uAboveBox.y)/uAboveBox.w),1.5).rgb; a=mix(a,vec3(.26,.235,.19),.5)*.62; vec3 li=irradiance*.32;
              #if NUM_DIR_LIGHTS>0
                li+=directionalLights[0].color*max(0.,.3-.5*dot(normalize(r.xz),(vec4(directionalLights[0].direction,0.)*viewMatrix).xz))*.32;
              #endif
              li+=uNight*vec3(.09,.052,.02); radiance=mix(radiance,a*li,hit*.92*exp(-t/2600.)); }
            #ifdef FOG_EXP2
            // Lamps along the quays stand in the water as long broken streaks of gold
            if(uLamp[0].w>0.){ vec2 d=normalize(r.xz+1e-5); float el=r.y/max(length(r.xz),.05), sg=.16; vec3 q=vec3(0.); for(int i=0;i<7;i++){ float t=9.*exp2(float(i)*.72); vec3 a=lampAt(vP.xz+d*t).rgb; float z=(el-9./t)/sg; q+=a*smoothstep(.15,1.8,max(a.r,max(a.g,a.b)))*exp(-z*z)*(1.-.55*hit); } radiance+=q*uLamp[0].w*(.55+.9*uLamp[3].z); }
            #endif
            // From high up the silt wins over the blue of the sky
            radiance*=mix(vec3(1.),vec3(.42,.34,.24),riv*smoothstep(500.,2400.,dist)); }`);
    };
    this.mesh = new T.Mesh(g, m); this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false; this.mesh.name = 'water'; this.mat = m;
  }
  async dress() {
    const t = (n, c) => texture(`tex/land-${n}.jpg`, c); const [wave, qd, qn, bd, bn, rock] = await Promise.all([t('water', false), t('quay-d'), t('quay-n', false), t('bank-d'), t('bank-n', false), rockMaterial(this.tex)]);
    this.u.uWave.value = wave; this.g.add(this.mesh);
    // Quay stone darkens and greens towards the water line
    const stone = new T.MeshStandardMaterial({ map: qd, normalMap: qn, normalScale: new T.Vector2(1.3, 1.3), roughness: .93, side: T.DoubleSide }); stone.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform sampler2D uWave;').replace('#include <map_fragment>', `#include <map_fragment>\n float big=texture2D(uWave,vP.xz/61.+vP.y*.01).b, run=texture2D(uWave,vec2((vP.x+vP.z)/3.7,vP.y/41.)).b, up=vMapUv.y*3.; vec3 q=diffuseColor.rgb; q=mix(vec3(dot(q,vec3(.33))),q,.55)*vec3(1.04,1.,.93)*(.72+.5*big); q*=1.-.35*smoothstep(.55,.75,run); q=mix(q,q*vec3(.42,.46,.34),smoothstep(1.5,.2,up+(run-.5)*2.)); diffuseColor.rgb=q;`); };
    const cop = new T.MeshStandardMaterial({ map: this.tex.concrete, color: 0xb4bac2, roughness: .9, side: T.DoubleSide }); cop.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <map_fragment>', `float far=distance(vP,cameraPosition), fv=vMapUv.y-8.; if(fv>-.5){ if(far<150.) discard; }\n#include <map_fragment>\n if(fv>-.5){ float y=fv<.98?.72*(fv-.16)/.34:.72-1.22*(fv-1.)/.6, a=step(.14,y)*step(y,.63); diffuseColor.rgb*=1.-.45*a; }`); };
    const earth = new T.MeshStandardMaterial({ map: bd, normalMap: bn, roughness: .97, side: T.DoubleSide }); earth.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform sampler2D uWave,uAbove; uniform vec4 uAboveBox;').replace('#include <map_fragment>', `#include <map_fragment>\n vec3 mac=textureLod(uAbove,vec2((vP.x-uAboveBox.x)/uAboveBox.z,1.-(vP.z-uAboveBox.y)/uAboveBox.w),2.).rgb; float gr=smoothstep(.42,.6,texture2D(uWave,vP.xz/23.).b+vMapUv.y*.25-.12); vec3 q=diffuseColor.rgb*vec3(.8,.82,.8); q=mix(q,mac*(.65+.8*texture2D(uWave,vP.xz/2.1).b),gr*.85); q*=mix(.45,1.,smoothstep(.0,.35,vMapUv.y*2.5)); diffuseColor.rgb=q;`); };
    let t0 = performance.now(); const M = { stone, cop, earth, rock }, cells = new Map(), sheet = (k, x, z) => { const id = k + '|' + Math.floor(x / 900) + '|' + Math.floor(z / 900); let s = cells.get(id); if (!s) cells.set(id, s = new Sheet()); return s; };
    for (const w of W.water) { if (performance.now() - t0 > 60) { await rest(); t0 = performance.now(); } if (w.r) w.p.forEach((r, i) => this.bank(r, i > 0, sheet)); else w.p.forEach((r, i) => this.rim(r, i > 0, sheet)); }
    await rest();
    for (const [id, s] of cells) { if (!s.n) continue; const g = s.geo(), k = id.split('|')[0]; if (k === 'rock') g.setAttribute('w', new T.Float32BufferAttribute(new Float32Array(s.n).fill(1), 1)); const m = new T.Mesh(g, M[k]); m.receiveShadow = true; m.castShadow = k !== 'earth'; m.matrixAutoUpdate = false; if (k === 'cop') m.userData.near = 700; /* a parapet farther off is under a pixel */ this.g.add(m); }
    if (!W.piers) try { W.piers = (await import('./landmarks/bridges.js')).riverPiers(); } catch (e) { console.warn('piers', e); } this.piers(); this.falls();
  }
  // One bank line: walk it in steps of about 6 m and set wall, rock or earth slope under it
  // A lake has no quay: a strip of wet earth and trodden mud of uneven width between the water and the grass
  rim(r, island, sheet) {
    let ar = 0, L = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; ar += a[0] * b[1] - b[0] * a[1]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); } if (Math.abs(ar) < 7000) return; const flip = (ar > 0) !== island ? 1 : -1, st = Math.max(2.5, L / 2600), Q = []; let s = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / st)); if (l < .3) continue; for (let j = 0; j < n; j++) Q.push({ x: a[0] + dx * j / n, z: a[1] + dz * j / n, y: a[2], s: s + l * j / n }); s += l; }
    const n = Q.length; if (n < 8) return; let prev = null, sh = null, top = [];
    for (let i = 0; i <= n; i++) {
      const p = Q[i % n], a = Q[(i + n - 1) % n], b = Q[(i + 1) % n], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (b.z - a.z) / l * flip, nz = -(b.x - a.x) / l * flip, q = i % n, w = 1.5 + .8 * Math.sin(q * 6.2832 / n * Math.round(n / 9)) + .6 * Math.sin(p.x * .31 + p.z * .47), S = (i === n ? s : p.s) / 4;
      const at = (f, up, v) => { const x = p.x + nx * f, z = p.z + nz * f; return [x, f < 0 ? p.y + up : Math.max(p.y + .02, W.h(x, z)) + up, z, S, v]; }, row = [at(-1.5, -.35, 0), at(-.35, -.03, .3), at(.25, .05, .5), at(w * .6, .06, .8), at(w, .035, 1.05), at(w + .35, -.12, 1.2)];
      const g = sheet('earth', p.x, p.z), k = g.row(row); if (prev !== null && g === sh) g.join(prev, k, 6); else if (sh) { const o = g.row(top); g.join(o, k, 6); } prev = k; sh = g; top = row;
    }
  }
  bank(r, island, sheet) {
    const L = bankLine(r, island); if (!L) return; const { Q, n, s, flip } = L, edge = p => p.x < W.X0 + 30 || p.x > W.X1 - 30 || p.z < W.Z0 + 30 || p.z > W.Z1 - 30;
    let prev = null, first = null; const rows = p => {
      const o = {}, at = (f, y, u, v) => [p.x + p.nx * f, y, p.z + p.nz * f, u, v], h = p.t - p.y;
      { const b = p.y - 3, H = p.t - b, q = [0, .25, .5, .75, 1]; o.stone = q.map(f => at(-(1 - f) * H * .12, b + H * f, p.s / 3, (b + H * f - p.y) / 3)); }
      { const u = p.s / 2, y = p.t; o.cop = [at(-.1, y - .22, u, 0), at(-.1, y, u, .11), at(0, y, u, .16), at(0, y + .72, u, .5), at(-.06, y + .72, u, .53), at(-.06, y + .88, u, .6), at(.51, y + .88, u, .9), at(.51, y + .72, u, .97), at(.45, y + .72, u, 1), at(.45, y - .5, u, 1.6)]; }
      { const w = Math.min(7, 1.5 + h * 1.3), j = i => Math.sin(p.s * .31 + i * 2.1) * .4 + Math.sin(p.s * .083 + i) * .5; o.earth = [at(-w - 1.5, p.y - 1.2, p.s / 4, -.25), at(-w * .72 + j(1), p.y + h * .12, p.s / 4, .1), at(-w * .4 + j(2) * .8, p.y + h * .5, p.s / 4, .4 + .1), at(-w * .1, p.y + h * .9, p.s / 4, .85), at(.9, p.t - .02, p.s / 4, 1.05), at(1.6, p.t - .6, p.s / 4, 1.2)]; }
      { const b = p.y - 2, H = p.t - b; o.rock = Array.from({ length: 11 }, (_, i) => { const f = i / 10, y = b + H * f, j = Math.sin(p.x * .37 + y * .9) * Math.sin(p.z * .29 - y * .5) + .7 * Math.sin(y * 2.3 + Math.sin(p.s * .2) * 2) + .5 * Math.sin(p.s * .71 + y * 1.7); return at(i === 10 ? .8 : -1.4 - (1 - f) * H * .22 - j * .42, i === 10 ? p.t - .3 : y, p.s / 5, y / 5); }); }
      return o; };
    for (let i = 0; i <= n; i++) {
      const p = Q[i % n], o = i === n ? { ...first, end: 1 } : rows(p); if (i === n) { const c = rows({ ...p, s }); Object.assign(o, c); } if (!i) first = o; const q = Q[(i + n - 1) % n];
      if (prev && !edge(p) && !edge(q)) { const k = q.k; const S = sheet(k, q.x, q.z), F = (a, b) => flip > 0 ? [a, b] : [b, a];
        if (k === 'stone') { S.band(...F(prev.stone, o.stone), 1); if (!q.gap && !p.gap) { const own = W.quayOwn?.has(q.x.toFixed(1) + '|' + q.z.toFixed(1)) && W.quayOwn.has(p.x.toFixed(1) + '|' + p.z.toFixed(1)), up = a => own ? a.map(v => [v[0], v[1], v[2], v[3], v[4] + 8]) : a; sheet('cop', q.x, q.z).band(...F(up(prev.cop), up(o.cop)), 1); if (!own) this.post(sheet('cop', q.x, q.z), q); } } else { const [a, b] = F(prev[k], o[k]); S.join(S.row(a), S.row(b), a.length); } }
      prev = o;
    }
  }
  // A square post in the parapet
  post(S, p) { if ((p.s / 6 | 0) % 2) return; const f = (u, v, y) => [p.x + p.nx * (.225 + v) - p.nz * u, y, p.z + p.nz * (.225 + v) + p.nx * u], bx = (r, y0, y1) => { const c = [[-r, -r], [r, -r], [r, r], [-r, r], [-r, -r]], A = c.map(([u, v], i) => [...f(u, v, y0), i * r, 0]), B = c.map(([u, v], i) => [...f(u, v, y1), i * r, (y1 - y0) / 2]); S.band(B, A, 1); const b = S.n; for (let i = 0; i < 4; i++) { add(S.P, ...f(c[i][0], c[i][1], y1)); add(S.U, c[i][0] / 2, c[i][1] / 2); } add(S.I, b, b + 2, b + 1, b, b + 3, b + 2); }; bx(.31, p.t - .1, p.t + 1.02); bx(.37, p.t + 1.02, p.t + 1.14); }
  bridged(x, z) { const L = W.tileEdges[Math.floor((z - W.Z0) / TS) * W.TX + Math.floor((x - W.X0) / TS)]; if (L) for (const e of L) if (e.br && !e.un && e.c < 15 && Math.abs(e.h0 - W.h(x, z)) < 5) for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < e.w / 2 + 3.5) return true; } return false; }
  // White water behind every pier that stands in the river. W.piers = [[x, z, half width], …] if somebody set it before; else where street.js puts them
  piers() {
    const L = W.piers ? [...W.piers] : []; if (!W.piers) for (const e of W.edges) { if (!e.br || e.un || e.c >= 9 || e.L < 40) continue; const st = Math.max(2, Math.ceil(e.L / 5)); for (let i = 4; i < st; i += 4) { const s = e.L * i / st; let j = 1; while (j < e.k - 1 && e.S[j] < s) j++; const t = (s - e.S[j - 1]) / (e.S[j] - e.S[j - 1] || 1), x = e.P[2 * j - 2] + (e.P[2 * j] - e.P[2 * j - 2]) * t, z = e.P[2 * j - 1] + (e.P[2 * j + 1] - e.P[2 * j - 1]) * t; if (W.riverSD(x, z) < -4) L.push([x, z, 1.2]); } }
    if (!L.length) return; const R = W.city.river, g = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: 0xc9c6b6, roughness: .8, transparent: true, depthWrite: false }), L.length), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    L.forEach(([x, z, w], i) => { let b = 0, d = 1e18; for (let k = 1; k < R.length - 1; k++) { const l = (R[k][0] - x) ** 2 + (R[k][1] - z) ** 2; if (l < d) { d = l; b = k; } } const a = R[b - 1], c = R[b + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l, len = 24, wd = w * 2 + 7; q.setFromAxisAngle(up, Math.atan2(-dz, dx)); m.setMatrixAt(i, M.compose(new T.Vector3(x + dx * len * .38, R[b][2] + .06, z + dz * len * .38), q, new T.Vector3(len, 1, wd))); });
    m.material.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vU; varying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv; vS=instanceMatrix[3].xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU,vS; uniform float uTime; uniform sampler2D uWave;').replace('#include <map_fragment>', `float x=(vU.x-.12)*24., y=(vU.y-.5)*9.4; vec2 q=vec2(x-uTime*1.6,y)+vS; float n=texture2D(uWave,q/4.1).b*.6+texture2D(uWave,q/1.3).b*.4; float arm=abs(abs(y)-1.-max(x,0.)*.13); float a=smoothstep(.9+x*.03,.1,arm)*smoothstep(20.,1.,x)*smoothstep(-2.6,-1.2,x); a+=smoothstep(1.5,.3,abs(y))*smoothstep(7.,1.5,x)*step(0.,x)*.6; diffuseColor.a=clamp(a*smoothstep(.40,.62,n)*1.2,0.,.85);`); };
    m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 1; this.g.add(m);
  }
  // Leghvtakhevi: the stream through the canyon behind the baths and its fall
  falls() {
    const path = W.stream = [[425, 745], [518, 740], [593, 701], [615, 710], [624, 732], [633, 742], [667, 731], [711, 742], [743, 730], [787, 694], [784, 660], [775, 606]], P = []; let s = 0;
    for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 1.5); for (let j = 0; j < n; j++) { const x = ax + (bx - ax) * j / n, z = az + (bz - az) * j / n; P.push({ x, z, y: W.h(x, z), s: s + l * j / n, dx: (bx - ax) / l, dz: (bz - az) / l }); } s += l; }
    W.stream = P.map(p => [p.x, p.z]); let y = 1e9; const S = new Sheet(), F = []; let prev = -1; P.forEach((p, i) => { y = Math.min(y, p.y); const q = P[Math.min(P.length - 1, i + 3)], fall = Math.min(1, Math.max(0, (y - q.y) / 4.5 - .35)); const w = 1.1 + .35 * Math.sin(p.s * .21) + fall * .5, lift = .22 + fall * .7, f2 = fall * 1.3, b = S.row([-1, -.4, .4, 1].map(k => [p.x + p.dx * f2 - p.dz * w * k, y + lift - Math.abs(k) * .12, p.z + p.dz * f2 + p.dx * w * k, k * .5 + .5, p.s - y])); F.push(fall, fall, fall, fall); if (prev >= 0) S.join(prev, b, 4); prev = b; });
    const g = S.geo(); g.setAttribute('fall', new T.Float32BufferAttribute(F, 1)); if (g.attributes.normal.getY(0) < 0) { const I = S.I; for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); }
    const m = new T.MeshStandardMaterial({ roughness: .2, transparent: true, depthWrite: false, side: T.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fall; varying float vF; varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=fall; vU=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vF; varying vec2 vU; uniform float uTime; uniform sampler2D uWave;').replace('#include <map_fragment>', `float v=vU.y-uTime*mix(1.1,6.,vF); float a=texture2D(uWave,vec2(vU.x*.7,v/mix(5.,21.,vF))).b, b=texture2D(uWave,vec2(vU.x*1.9+.3,v/mix(1.7,6.,vF))).b, e=smoothstep(0.,.22,vU.x)*smoothstep(1.,.78,vU.x); float w=max(vF*.95,smoothstep(.55,.72,b)*.55); diffuseColor.rgb=mix(vec3(.06,.075,.05),vec3(.86,.9,.9)*(.7+.5*a),w); diffuseColor.a=e*mix(.72,smoothstep(.22,.55,a*.6+b*.4)*.95,vF);`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.12,.7,w);'); };
    this.fall = new T.Mesh(g, m); this.fall.receiveShadow = true; this.fall.renderOrder = 2; this.fall.matrixAutoUpdate = false; this.g.add(this.fall);
  }
  update() { }
}
