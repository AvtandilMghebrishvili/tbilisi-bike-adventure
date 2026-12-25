import { inflated } from './unpack.js';
import * as T from '../lib/three.module.js';
import { W, TS, cutBoxes, nearest } from './world.js';
import { turn, whole } from './turn.js';
import { shared } from './sky.js';
import { texture } from './textures.js';
import { river, riverGLSL, initRiver } from './water.js';
import { flagGLSL } from './ground.js';
/* Far land coloured by the picture from above, the country beyond the map, and real rock on cliffs near the eye. */
const above = tex => ({ uAbove: { value: tex.above }, uAboveBox: { value: new T.Vector4(W.X0, W.Z0, W.X1 - W.X0, W.Z1 - W.Z0) } });
const N = (x, z, c, o) => { const a = W.h(x - c, z) - W.h(x + c, z), b = W.h(x, z - c) - W.h(x, z + c), l = Math.hypot(a, 2 * c, b); o[0] = a / l; o[1] = 2 * c / l; o[2] = b / l; return o; };

// Bedded sandstone, wrapped from three sides; ledges that face up carry dry grass in the hue of the land around
let rockM; export const rockMaterial = tex => rockM ||= (async () => {
  const [d, n, g] = await Promise.all([texture('tex/land-rock-d.jpg'), texture('tex/land-rock-n.jpg', false), texture('tex/land-dry-d.jpg')]), m = new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, above(tex), { uRock: { value: d }, uRockN: { value: n }, uDry: { value: g } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float w; varying float vW; varying vec3 vP,vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vN=normal; vW=w;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vW; varying vec3 vP,vN; uniform sampler2D uRock,uRockN,uDry,uAbove; uniform vec4 uAboveBox; vec3 rN;`)
      .replace('#include <map_fragment>', `vec3 gn=normalize(vN)*(gl_FrontFacing?1.:-1.); if(gn.y<0.) gn=-gn; vec3 bl=pow(abs(gn),vec3(4.)); bl.y*=.6; bl/=bl.x+bl.y+bl.z; vec3 q=vP/7.5; q.y=vP.y/6.;
        vec3 a=texture2D(uRock,q.zy).rgb*bl.x+texture2D(uRock,q.xy).rgb*bl.z+texture2D(uRock,q.xz).rgb*bl.y; vec3 b=texture2D(uRock,q.zy*.31+.4).rgb*(bl.x)+texture2D(uRock,q.xy*.31+.4).rgb*(bl.z)+texture2D(uRock,q.xz*.31).rgb*bl.y;
        float l=dot(a,vec3(.33)), l2=dot(b,vec3(.33)); vec3 mac=textureLod(uAbove,vec2((vP.x-uAboveBox.x)/uAboveBox.z,1.-(vP.z-uAboveBox.y)/uAboveBox.w),1.5).rgb;
        vec3 c=mix(vec3(l),a,.12)*vec3(1.08,1.,.86)*(.62+2.1*l2)*1.55; vec3 dry=texture2D(uDry,vP.xz/5.).rgb; dry=mix(mac,mac*dot(dry,vec3(.33))/.2,.6);
        float up=smoothstep(.62,.86,gn.y+(l-.16)*1.1); c=mix(c,dry,max(up*.9,1.-smoothstep(.05,.5,vW+(l-.15)*1.2))); diffuseColor.rgb=c;
        vec3 t=(texture2D(uRockN,q.zy).xyz-.5)*bl.x+(texture2D(uRockN,q.xy).xyz-.5)*bl.z+(texture2D(uRockN,q.xz).xyz-.5)*bl.y; vec3 tx=normalize(cross(vec3(0.,1.,0.),gn)+1e-4), ty=cross(gn,tx); rN=normalize(gn+(tx*t.x+ty*t.y)*1.7*(1.-up*.7)*smoothstep(500.,60.,length(vViewPosition)));`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(rN,0.)).xyz);'); };
  return m; })();

const h2 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 % 912931); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), m = (p, q, t) => p + (q - p) * t, l = (y0, z0) => m(h2(i, y0, z0), h2(i + 1, y0, z0), a); return m(m(l(j, k), l(j + 1, k), b), m(l(j, k + 1), l(j + 1, k + 1), b), c); };

export class Hills {
  constructor(scene, tex, ground) {
    initRiver(); this.scene = scene; this.tex = tex; if (ground) this.hole(ground); this.g = new T.Group(); scene.add(this.g); this.rocks = new Map(); this.todo = []; this.k = '';
    this.u = { ...above(tex), uDry: { value: tex.soil }, uRockT: { value: tex.soil } }; const M = this.mat = this.material(true); this.far(M); this.ready = Promise.all([this.beyond(), rockMaterial(tex).then(m => this.rockMat = m), texture('tex/land-dry-d.jpg').then(t => this.u.uDry.value = t), texture('tex/land-rock-d.jpg').then(t => this.u.uRockT.value = t)]); this.steep();
  }
  // Until ground.js leaves out the river, its far land and its water by itself, do it here
  hole(G) {
    for (const k of ['far', 'waterMesh', 'quay']) if (G[k]) { this.scene.remove(G[k]); G[k].traverse?.(m => m.geometry?.dispose()); }
    const f = G.material; if (!f || /riverSD/.test(f.toString())) return;
    G.material = function (...a) { const m = f.apply(this, a), b = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { b.call(m, s, r); Object.assign(s.uniforms, river); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + riverGLSL).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(riverSD(vP.xz)<-.25) discard;'); }; const key = m.customProgramCacheKey; m.customProgramCacheKey = () => 'river' + key.call(m); return m; };
  }
  material(inner, near) {
    const m = new T.MeshStandardMaterial({ roughness: .97, side: T.DoubleSide, shadowSide: T.FrontSide }); m.customProgramCacheKey = () => 'hills' + inner + near;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u, shared, river, this.o);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vG=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vG; uniform sampler2D uAbove,uDry,uRockT${inner ? '' : ',uOuter'}; uniform vec4 uAboveBox${inner ? '' : ',uOuterBox'}; ${flagGLSL} ${riverGLSL}`)
        .replace('#include <map_fragment>', `${inner ? `if(${near ? '' : 'tileLoaded(vW.xz)>.5||'}riverSD(vW.xz)<-.25) discard;` : ''} float dist=length(vViewPosition);
          vec2 q=(vW.xz-uAboveBox.xy)/uAboveBox.zw; vec3 c=texture2D(uAbove,vec2(q.x,1.-q.y)).rgb;
          ${inner ? 'float rim=min(min(q.x,1.-q.x)*uAboveBox.z,min(q.y,1.-q.y)*uAboveBox.w);' : `vec2 o=(vW.xz-uOuterBox.xy)/uOuterBox.zw; vec3 oc=texture2D(uOuter,vec2(o.x,1.-o.y)).rgb; vec2 e=max(abs(q-.5)-.5,0.)*uAboveBox.zw; // No smear past the rim: the sharp picture goes on mirrored for a while, then the coarse one takes over, with the grain of real fields and gullies lent from a piece of open country
            vec2 qe=max(abs(q-.5)-.5,0.); vec2 qs=q+sign(q-.5)*qe*.45+vec2(.7*qe.y,-.7*qe.x); /* sheared and stretched, so that no eye finds the mirror */ vec2 qm=1.-abs(1.-abs(qs)); c=texture2D(uAbove,vec2(qm.x,1.-qm.y)).rgb;
            vec2 t0=abs(fract(vW.xz/8300.)*2.-1.), t1=abs(fract(vec2(vW.x*.8+vW.z*.6,vW.z*.8-vW.x*.6)/13100.+.3)*2.-1.); vec2 a0=vec2(.80,.84)-t0*vec2(-.18,.20), a1=vec2(.80,.84)-t1*vec2(-.18,.20); vec3 l3=vec3(.33);
            float g0=dot(texture2D(uAbove,a0).rgb,l3)/(dot(textureLod(uAbove,a0,6.).rgb,l3)+.012), g1=dot(texture2D(uAbove,a1).rgb,l3)/(dot(textureLod(uAbove,a1,6.).rgb,l3)+.012); float ol=dot(oc,vec3(.3,.6,.1)); ol=ol/(1.+max(0.,ol-.10)*2.2); oc=mix(ol*vec3(1.06,1.,.70),oc,.42)*clamp(.45*g0+.55*g1,.5,1.28);
            c=mix(c,oc,smoothstep(0.,620.,length(e)*(.7+.35*clamp(g1,.3,1.8))));`}
          // Grain finer than the picture: grass and stones on the flat, strata on steep ground
          float st=smoothstep(.86,.70,normalize(vG).y), k=smoothstep(3500.,500.,dist);
          float g=dot(texture2D(uDry,vW.xz/11.).rgb,vec3(.33))/.17*.4+dot(texture2D(uDry,vW.xz/47.).rgb,vec3(.33))/.17*.35+dot(texture2D(uDry,vW.zx/3.1).rgb,vec3(.33))/.17*.25; c*=mix(1.,clamp(g*g,.4,1.8),k*.6*(1.-st));
          vec2 sv=vec2(vW.x+vW.z,vW.y*2.)/34.; float r=dot(texture2D(uRockT,sv).rgb,vec3(.33))/.16; c=mix(c,mix(c,vec3(.27,.225,.165),.5)*clamp(r,.45,1.7),st*(.35+.65*k)*.8);
          // Woods have no smooth slope: crowns catch light where the ground itself is turned away from the sun
          rough3=smoothstep(.005,.03,c.g-c.r)*.55+.12; diffuseColor.rgb=c;`).replace('#include <normal_fragment_maps>', 'normal=normalize(mix(normal,viewMatrix[1].xyz,rough3));').replace('void main() {', 'float rough3;\nvoid main() {'); };
    return m;
  }
  far(M) {
    const CH = 192, C = W.C, G = this.farG = new T.Group();
    for (let cz = 0; cz < W.NZ - 1; cz += CH) for (let cx = 0; cx < W.NX - 1; cx += CH) {
      const x1 = Math.min(W.NX - 1, cx + CH), z1 = Math.min(W.NZ - 1, cz + CH); let near = false; for (let j = cz; j <= z1 && !near; j += 2) for (let i = cx; i <= x1; i += 2) if (Math.abs(W.riverSD(W.X0 + i * C, W.Z0 + j * C)) < 31) { near = true; break; }
      const st = near ? 2 : 4, xs = [], zs = []; for (let i = cx; i < x1; i += st) xs.push(i); xs.push(x1); for (let j = cz; j < z1; j += st) zs.push(j); zs.push(z1);
      const nx = xs.length, nz = zs.length, P = [], Q = [], I = [], o = [0, 0, 0], put = (i, j, d) => { const x = W.X0 + i * C, z = W.Z0 + j * C; P.push(x, W.H[j * W.NX + i] - d, z); N(x, z, C * st * .5, o); Q.push(o[0], o[1], o[2]); };
      for (const j of zs) for (const i of xs) put(i, j, .4); for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; I.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
      // Aprons hide the cracks between coarse and fine neighbours and at the rim of the map
      const rim = (L, d) => { const b = P.length / 3; L.forEach(([i, j], k) => { put(i, j, .4); put(i, j, d); if (k) I.push(b + 2 * k - 2, b + 2 * k - 1, b + 2 * k, b + 2 * k, b + 2 * k - 1, b + 2 * k + 1); }); };
      rim(xs.map(i => [i, cz]), cz ? 9 : 90); rim(xs.map(i => [i, z1]), z1 < W.NZ - 1 ? 9 : 90); rim(zs.map(j => [cx, j]), cx ? 9 : 90); rim(zs.map(j => [x1, j]), x1 < W.NX - 1 ? 9 : 90);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); g.setIndex(I); const m = new T.Mesh(g, M); m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m);
      // seen from beyond 2.5 km every second line of the grid is enough
      const J = [], half = n => { const L = []; for (let i = 0; i < n - 1; i += 2) L.push(i); L.push(n - 1); return L; }, A = half(nx), B = half(nz); for (let b = 0; b + 1 < B.length; b++) for (let a = 0; a + 1 < A.length; a++) { const p = B[b] * nx + A[a], q = B[b] * nx + A[a + 1], r = B[b + 1] * nx + A[a], s = B[b + 1] * nx + A[a + 1]; J.push(p, r, q, q, r, s); } for (let i = (nx - 1) * (nz - 1) * 6; i < I.length; i++) J.push(I[i]);
      const g2 = new T.BufferGeometry(); g2.setAttribute('position', g.attributes.position); g2.setAttribute('normal', g.attributes.normal); g2.setIndex(J); const m2 = new T.Mesh(g2, M); m2.receiveShadow = true; m2.matrixAutoUpdate = m2.visible = false; G.add(m2);
      (this.lods ||= []).push({ m, m2, x0: W.X0 + cx * C, x1: W.X0 + x1 * C, z0: W.Z0 + cz * C, z1: W.Z0 + z1 * C });
    }
    this.g.add(G);
  }
  // 36 km of real country on every side, coarse, melting into haze
  async beyond() {
    const buf = await inflated('data/outer.bin'), [x0, z0, C, NX, NZ] = new Int32Array(buf, 0, 5), n = NX * NZ, d = new Uint8Array(buf, 20), H = new Float32Array(n), up = new Int32Array(NX);
    for (let z = 0, i = 0; z < NZ; z++) { let v = 0; for (let x = 0; x < NX; x++, i++) { const q = d[i] | d[i + n] << 8; v += q >> 1 ^ -(q & 1); up[x] += v; H[i] = up[x]; } }
    const h = (x, z) => { const u = Math.min(NX - 1.001, Math.max(0, (x - x0) / C)), v = Math.min(NZ - 1.001, Math.max(0, (z - z0) / C)), i = u | 0, j = v | 0, k = j * NX + i, a = u - i, b = v - j; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + NX] * (1 - a) + H[k + NX + 1] * a) * b; };
    // Grid lines: tight beside the map, wide far away; two of them lie exactly on the rim
    const lines = (a, b, lo, hi) => { const L = [a, b]; for (let p = a, s = 90; p > lo;) { p = Math.max(lo, p - s); L.push(p); s = Math.min(480, s * 1.16); } for (let p = b, s = 90; p < hi;) { p = Math.min(hi, p + s); L.push(p); s = Math.min(480, s * 1.16); } for (let p = a + 230; p < b - 100; p += 230) L.push(p); return L.sort((p, q) => p - q); };
    const X = lines(W.X0, W.X1, x0, x0 + (NX - 1) * C), Z = lines(W.Z0, W.Z1, z0, z0 + (NZ - 1) * C), at = (x, z) => { const cx = Math.min(W.X1, Math.max(W.X0, x)), cz = Math.min(W.Z1, Math.max(W.Z0, z)), e = Math.hypot(x - cx, z - cz), t = Math.min(1, e / 900), k = t * t * (3 - 2 * t); return (W.h(cx, cz) - .4) * (1 - k) + h(x, z) * k; };
    const P = [], Q = [], I = [], nx = X.length; Z.forEach((z, j) => X.forEach((x, i) => { P.push(x, at(x, z), z); const a = at(x - 90, z) - at(x + 90, z), b = at(x, z - 90) - at(x, z + 90), l = Math.hypot(a, 180, b); Q.push(a / l, 180 / l, b / l); if (i && j && !(X[i - 1] >= W.X0 && x <= W.X1 && Z[j - 1] >= W.Z0 && z <= W.Z1)) { const q = j * nx + i; I.push(q - nx - 1, q - 1, q - nx, q - nx, q - 1, q); } }));
    const t = await texture('data/outer.webp', true, false); this.o = { uOuter: { value: t }, uOuterBox: { value: new T.Vector4(x0, z0, (NX - 1) * C, (NZ - 1) * C) } };
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); g.setIndex(I); const m = new T.Mesh(g, this.material(false)); m.matrixAutoUpdate = false; m.frustumCulled = false; this.g.add(m); this.outer = m;
  }

  // ---------- rock ----------
  steep() {
    const { NX, NZ, H, C } = W, K = this.K = 40, L = this.cells = new Map();
    for (let j = 1; j < NZ - 2; j++) for (let i = 1, k = j * NX + 1; i < NX - 2; i++, k++) { const a = H[k], b = H[k + 1], c = H[k + NX], d = H[k + NX + 1], s = Math.max(Math.abs(a - b), Math.abs(c - d), Math.abs(a - c), Math.abs(b - d)); if (s > C * .78 && W.riverSD(W.X0 + i * C, W.Z0 + j * C) > 7) { const id = (j / K | 0) * 100 + (i / K | 0); let q = L.get(id); if (!q) L.set(id, q = new Set()); q.add(k); } }
  }
  *chunk(id) {
    const { NX, H, C, X0, Z0 } = W, core = this.cells.get(id), S = 5, all = new Set(), slope = new Map(), sl = k => { let v = slope.get(k); if (v === undefined) { v = Math.max(Math.abs(H[k] - H[k + 1]), Math.abs(H[k + NX] - H[k + NX + 1]), Math.abs(H[k] - H[k + NX]), Math.abs(H[k + 1] - H[k + NX + 1])) / C || 0; slope.set(k, v); } return v; };
    const cw = new Map(), corner = k => { let v = cw.get(k); if (v === undefined) { const x = X0 + k % NX * C, z = Z0 + (k / NX | 0) * C; v = Math.min(1, Math.max(0, (Math.max(sl(k), sl(k - 1), sl(k - NX), sl(k - NX - 1)) - .62) / .4)); if (v > 0) { const r = nearest(x, z, 16, e => !e.tu && !e.br && e.c !== 14); if (r) v *= Math.min(1, Math.max(0, (r.d - r.e.w / 2 - 3) / 6)); if (W.riverSD(x, z) < 3) v = 0; } cw.set(k, v); } return v; };
    // cells of this block and their neighbours; a neighbour that belongs to another block's own cell is drawn there
    let n = 0; for (const k of core) { if (++n % 24 === 0) yield; for (const d of [0, 1, -1, NX, -NX, NX + 1, NX - 1, 1 - NX, -1 - NX]) { const q = k + d; if (d && this.owner(q) !== id && this.owner(q) !== undefined) continue; if (corner(q) + corner(q + 1) + corner(q + NX) + corner(q + NX + 1) > 0) all.add(q); } }
    const P = [], A = [], I = [], V = new Map(), o = [0, 0, 0], vert = (gi, gj) => { const key = gj * NX * S + gi; let v = V.get(key); if (v !== undefined) return v; const x = X0 + gi / S * C, z = Z0 + gj / S * C, i = Math.floor(gi / S), j = Math.floor(gj / S), a = gi / S - i, b = gj / S - j, k = j * NX + i, w0 = (corner(k) * (1 - a) + corner(k + 1) * a) * (1 - b) + (corner(k + NX) * (1 - a) + corner(k + NX + 1) * a) * b, w = Math.min(1, w0 * 2.2), y = W.h(x, z); N(x, z, 5, o);
      const bed = y / 2.7 + noise(x / 19, 3, z / 19) * 2.2, f = bed - Math.floor(bed), led = Math.min(1, f * 3.2) * (1 - .75 * f), big = noise(x / 11, y / 14, z / 11), sm = noise(x / 3.7, y / 3.1, z / 3.7), l = Math.hypot(o[0], o[2]) || 1, out = w * (.25 + 1.5 * big + .9 * led + .7 * sm) * (this.wet(x, z) ? .25 : 1) - (1 - w) * .55; v = P.length / 3; V.set(key, v); P.push(x + (o[0] * .75 + o[0] / l * .25 * (1 - o[1])) * out, y + o[1] * out * .55 - (1 - w) * .35, z + (o[2] * .75 + o[2] / l * .25 * (1 - o[1])) * out); A.push(w); return v; };
    // no rock across the mouth of a tunnel or over an open cut: there the plain ground is drawn, which leaves the hole
    const cuts = this.cuts ||= cutBoxes(), open = (x, z) => cuts.some(q => { if (Math.abs(q[0] - x) > 150 || Math.abs(q[1] - z) > 150) return false; const dx = q[2] - q[0], dz = q[3] - q[1], l = Math.hypot(dx, dz) || 1, t = ((x - q[0]) * dx + (z - q[1]) * dz) / l; return t > -1.2 && t < l + 1.2 && Math.abs((x - q[0]) * dz - (z - q[1]) * dx) / l < q[4] + 1.2; });
    for (const k of all) { if (++n % 12 === 0) yield; const i = k % NX, j = k / NX | 0, by = open(X0 + (i + .5) * C, Z0 + (j + .5) * C) || [[0, 0], [1, 0], [0, 1], [1, 1], [.5, 0], [0, .5], [1, .5], [.5, 1]].some(([a, b]) => open(X0 + (i + a) * C, Z0 + (j + b) * C)); for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) { if (by && open(X0 + (i + (a + .5) / S) * C, Z0 + (j + (b + .5) / S) * C)) continue; const p = vert(i * S + a, j * S + b), q = vert(i * S + a + 1, j * S + b), r = vert(i * S + a, j * S + b + 1), s = vert(i * S + a + 1, j * S + b + 1); I.push(p, r, q, q, r, s); } }
    if (!I.length) return null; yield; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('w', new T.Float32BufferAttribute(A, 1)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, this.rockMat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
  wet(x, z) { if (x < 380 || x > 830 || z < 400 || z > 790) return false; for (const p of W.stream || []) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < 14) return true; return false; }
  owner(k) { const id = ((k / W.NX | 0) / this.K | 0) * 100 + (k % W.NX / this.K | 0); return this.cells.get(id)?.has(k) ? id : undefined; }
  // Rock is modelled within about 1.2 km of the eye, one block per call
  update(t, eye, all) {
    if (eye) for (const q of this.lods) q.m.visible = !(q.m2.visible = Math.hypot(Math.max(q.x0 - eye.x, 0, eye.x - q.x1), eye.y - 450, Math.max(q.z0 - eye.z, 0, eye.z - q.z1)) > 2500);
    if (!this.rockMat || !eye) return; const s = this.K * W.C, ci = Math.floor((eye.x - W.X0) / s), cj = Math.floor((eye.z - W.Z0) / s), low = eye.y - W.h(eye.x, eye.z) < 1100, key = ci + ',' + cj + low;
    if (key !== this.k) { this.k = key; this.job = null; const keep = new Set(); this.todo = []; if (low) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const id = (cj + j) * 100 + ci + i; if (i * i + j * j < 11 && ci + i >= 0 && this.cells.has(id)) { keep.add(id); if (!this.rocks.has(id)) this.todo.push([i * i + j * j, id]); } } this.todo.sort((a, b) => a[0] - b[0]); for (const [id, m] of this.rocks) if (!keep.has(id)) { if (m) { this.g.remove(m); m.geometry.dispose(); } this.rocks.delete(id); } }
    const w = all || whole(); if (!w && (!this.job && !this.todo.length || !turn(this))) return; const t0 = performance.now();
    do { if (!this.job) { const t = this.todo.shift(); if (!t) return; this.job = this.chunk(this.id = t[1]); } const r = this.job.next(); if (r.done) { const m = r.value; this.job = null; this.rocks.set(this.id, m); if (m) this.g.add(m); if (w && !all) return; } } while (w || performance.now() - t0 < 2);
  }
}

// For tools/look.mjs: the real relief round a place, without houses
export async function lab({ scene, tex, p, ground }) {
  ground.visible = false; const World = await import('./world.js'), { Water } = await import('./water.js'), { initFlags } = await import('./ground.js'); await World.load(() => { }); World.index(); initFlags();
  const t0 = performance.now(), water = new Water(scene, tex); await water.ready; const t1 = performance.now(), hills = new Hills(scene, tex); await hills.ready; const near = hills.material(true, true); for (const [x, z] of p.near || []) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const id = World.tileOf(x + i * TS, z + j * TS); if (W.flags[id]) continue; W.flag(id, true); const x0 = W.X0 + id % W.TX * TS, z0 = W.Z0 + (id / W.TX | 0) * TS, P = [], Q = [], I = [], o = [0, 0, 0]; for (let b = 0; b <= 20; b++) for (let a = 0; a <= 20; a++) { P.push(x0 + a * 10, W.h(x0 + a * 10, z0 + b * 10), z0 + b * 10); Q.push(...N(x0 + a * 10, z0 + b * 10, 10, o)); if (a < 20 && b < 20) { const q = b * 21 + a; I.push(q, q + 21, q + 1, q + 1, q + 21, q + 22); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); g.setIndex(I); const m = new T.Mesh(g, near); m.receiveShadow = m.castShadow = true; scene.add(m); }
  scene.fog.density = .00008; console.warn('water ms', t1 - t0 | 0, 'hills ms', performance.now() - t1 | 0, 'steep', [...hills.cells.values()].reduce((a, s) => a + s.size, 0));
  return (t, s) => { const eye = { x: s.cam[0], y: s.cam[1], z: s.cam[2] }; hills.k = ''; hills.update(t, eye, true); };
}
