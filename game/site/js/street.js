// Street furniture, signals, wires, bridges, rails, light at night and pigeons.
// The objects are made by tools/street_build.py (models/street-kit.glb); every tile is baked into a few meshes:
// kit = painted parts on tiling layers, pic = pictures and scans on one atlas, glass, name plates, light, wires.
import * as T from '../lib/three.module.js';
import { W, TS, along, deckY, lowDecks, nearest, rand, taken, tileOf } from './world.js';
import { shared } from './sky.js';
import { sortAll } from './cull.js';
import { look } from './ground.js';
import { cover, PATIENT, SMALL } from './textures.js';
import { packed } from './unpack.js';
import { grid } from './grid.js';

// ---------- the pack
const PACK = {}, META = {}; let A = null, B = null, atlas = null, atlasN = null;
const SKINS = ['kit', 'pic', 'gl'];
function unpack(buf) {
  const v = new DataView(buf), jl = v.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), o = 28 + jl, w = { 5126: Float32Array, 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array }, n = { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1 };
  const get = i => { const a = j.accessors[i], b = j.bufferViews[a.bufferView]; return new w[a.componentType](buf, o + b.byteOffset, a.count * (b.byteStride || n[a.type])); };
  for (const m of j.meshes) { const p = m.primitives[0], a = p.attributes, [k, s] = m.name.split('.'); (PACK[k] ||= {})[s] = { n: j.accessors[a.POSITION].count, P: get(a.POSITION), N: get(a.NORMAL), U: get(a.TEXCOORD_0), C: get(a.COLOR_0), F: get(a._FX), I: get(p.indices) }; }
  Object.assign(META, j.extras.meta);
}
const pixels = async (u, w, h) => { const b = await createImageBitmap(await (await fetch(u)).blob(), { colorSpaceConversion: 'none' }), c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
async function layers() { // colour + how much paint applies; slopes + roughness + cut-out
  const S = SMALL ? 256 : 512, n = 16, [a, b, c] = await Promise.all(['a', 'b', 'c'].map(k => pixels(`tex/street-${k}.webp`, S, S * n))), a4 = new Uint8Array(a.length), b4 = new Uint8Array(a.length); for (let i = 0; i < a.length; i += 4) { a4[i] = a[i]; a4[i + 1] = a[i + 1]; a4[i + 2] = a[i + 2]; a4[i + 3] = c[i]; b4[i] = b[i]; b4[i + 1] = b[i + 1]; b4[i + 2] = b[i + 2]; b4[i + 3] = c[i + 1]; }
  const mk = (d, s) => { const t = new T.DataArrayTexture(d, S, S, n); t.format = T.RGBAFormat; if (s) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }; A = mk(a4, true); B = mk(b4, false);
}
const picture = async (u, s) => { const t = await new T.TextureLoader().loadAsync(u); t.flipY = false; if (s) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
let over = false; // loaded, or failed for good
const loading = cover.then(() => Promise.all([packed('models/street-kit.bin').then(unpack), layers(), picture('tex/street-atlas.webp', true).then(t => atlas = t), picture('tex/street-atlas-n.webp').then(t => atlasN = t)]));
loading.catch(() => { over = true; }); // reported by whoever awaits `ready`

// ---------- materials. fx = layer, glow at night, signal code, metalness; tint = paint, contact shadow
const uSig = { value: new Float32Array(16) }, uH = { value: 700 };
const put = (s, a, b) => { if (!s.includes(a)) console.warn('street shader: no ' + a); return s.replace(a, b); };
const VERT = s => put(put(s, '#include <common>', '#include <common>\nattribute vec4 fx,tint; varying vec4 vF,vC; varying vec2 vK;'), '#include <begin_vertex>', '#include <begin_vertex>\nvF=vec4(fx.x,fx.y/255.,fx.z,fx.w/255.); vC=tint; vK=uv;');
function skin(kind) {
  const kit = kind === 'kit', m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1, side: T.DoubleSide }); m.shadowSide = T.DoubleSide;
  const decl = `#include <common>\nvarying vec4 vF,vC; varying vec2 vK; uniform float uNight,uSig[16]; ${kit ? 'uniform mediump sampler2DArray uA,uB;' : 'uniform sampler2D uA,uB;'}
    vec3 kN(vec3 n,vec2 g){ vec3 p=-vViewPosition,q0=cross(dFdy(p),n),q1=cross(n,dFdx(p)); vec2 a=dFdx(vK),b=dFdy(vK); vec3 t=q0*a.x+q1*b.x,u=q0*a.y+q1*b.y; float d=max(dot(t,t),dot(u,u)); return d<1e-14?n:normalize(n+(t*g.x+u*g.y)*inversesqrt(d)); }`;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uNight: shared.uNight, uSig, uA: { value: kit ? A : atlas }, uB: { value: kit ? B : atlasN } }); s.vertexShader = VERT(s.vertexShader); let f = s.fragmentShader;
    f = put(f, '#include <common>', decl); f = put(f, '#include <map_fragment>', (kit ? `float ly=floor(vF.x+.5); vec4 ka=texture(uA,vec3(vK,ly)),kb=texture(uB,vec3(vK,ly)); if(kb.a<.42) discard; vec3 kc=ka.rgb*mix(vec3(1.),pow(vC.rgb,vec3(2.2)),ka.a); vec2 kg=(kb.xy-.5)*vec2(1.6,-1.6);`
      : `vec4 ka=texture2D(uA,vK),kb=texture2D(uB,vK); vec3 kc=ka.rgb*pow(vC.rgb,vec3(2.2)); vec2 kg=(kb.xy-.502)*vec2(1.7,1.7);`) + ` float ao=vC.a; diffuseColor.rgb=kc*(.55+.45*ao);`);
    f = put(f, '#include <roughnessmap_fragment>', `float roughnessFactor=clamp(kb.z${kit ? '' : '+.0'},.05,1.);`); f = put(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=vF.w;'); f = put(f, '#include <normal_fragment_maps>', 'normal=kN(normal,kg);');
    f = put(f, '#include <emissivemap_fragment>', `float nn=smoothstep(.05,.55,uNight); totalEmissiveRadiance+=kc*nn*(vF.y>.97?vec3(7.,5.6,4.):vec3(vF.y*1.15)); int sg=int(vF.z+.5); if(sg>0){ float on=uSig[sg]; totalEmissiveRadiance+=kc*on*mix(5.,3.2,uNight); diffuseColor.rgb*=.35; }`);
    f = put(f, '#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao;'); s.fragmentShader = f;
  }; m.customProgramCacheKey = () => 'street-' + kind; return m;
}
function cutShadow() { // leaves and netting throw their real shadow
  const m = new T.MeshDepthMaterial({ side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uB = { value: B }; s.vertexShader = VERT(s.vertexShader); s.fragmentShader = put(put(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec4 vF; varying vec2 vK; uniform mediump sampler2DArray uB;'), '#include <map_fragment>', 'if(texture(uB,vec3(vK,floor(vF.x+.5))).a<.42) discard;'); }; m.customProgramCacheKey = () => 'street-cut'; return m;
}
const spot = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128); for (let i = 0; i < 16384; i++) { const x = (i % 128 - 63.5) / 64, y = ((i >> 7) - 63.5) / 64, r = Math.min(1, Math.hypot(x, y)), v = (1 - r * r) ** 2 / (1 + 3 * r * r); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v * 255; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return new T.CanvasTexture(c); };
function lightMat() { // multiplies what is already drawn, so lit asphalt still looks like asphalt
  const m = new T.MeshBasicMaterial({ map: spot(), vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.DstColorFactor, blendDst: T.OneFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  m.onBeforeCompile = s => { s.uniforms.uNight = shared.uNight; s.fragmentShader = put(put(s.fragmentShader, '#include <common>', '#include <common>\nuniform float uNight;'), '#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb*4.7*smoothstep(.15,.9,uNight);'); }; return m;
}
function wireMat() { // ribbons turned to the eye, never thinner than a pixel but fainter instead
  const m = new T.MeshBasicMaterial({ color: 0x14161a, transparent: true, side: T.DoubleSide, depthWrite: false }); m.onBeforeCompile = s => { s.uniforms.uH = uH; s.vertexShader = put(put(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 way; uniform float uH; varying float vA;'), '#include <project_vertex>', 'vec4 mvPosition=modelViewMatrix*vec4(transformed,1.); vec3 wt=normalize(mat3(modelViewMatrix)*way.xyz),wn=normalize(cross(wt,mvPosition.xyz)); float px=-mvPosition.z/(projectionMatrix[1][1]*uH*.5),wr=abs(way.w),ww=max(wr,px*.55); vA=clamp(wr/ww*1.4,0.,1.); mvPosition.xyz+=wn*sign(way.w)*ww; gl_Position=projectionMatrix*mvPosition;'); s.fragmentShader = put(put(s.fragmentShader, '#include <common>', '#include <common>\nvarying float vA;'), '#include <color_fragment>', 'diffuseColor.a*=vA*.9;'); }; return m;
}

// ---------- baking: everything of a tile becomes one geometry a skin
const srgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
export class Bake {
  constructor(ox = 0, oz = 0) { this.ox = ox; this.oz = oz; this.L = { kit: [], pic: [], gl: [] }; this.tris = 0; this.rP = []; this.rN = []; this.rU = []; this.rC = []; this.rF = []; this.rI = []; }
  // place an object: a = turn, sx = stretch along its width, pitch = nose down, sig = added to signal codes
  add(name, x, y, z, a = 0, sx = 1, s = 1, pitch = 0, sig = 0) { const k = PACK[name]; if (!k) return this; const c = Math.cos(a), q = Math.sin(a), cp = Math.cos(pitch), sp = Math.sin(pitch), m = [c * sx * s, q * sp * s, q * cp * s, 0, cp * s, -sp * s, -q * sx * s, c * sp * s, c * cp * s, x - this.ox, y, z - this.oz, sig, s]; for (const g of SKINS) if (k[g]) { this.L[g].push(k[g], m); this.tris += k[g].I.length / 3; } return this; }
  vert(x, y, z, nx, ny, nz, u, v, c, l, m = 0) { this.rP.push(x - this.ox, y, z - this.oz); this.rN.push(nx * 127, ny * 127, nz * 127, 0); this.rU.push(u, v); this.rC.push(c[0], c[1], c[2], c[3] ?? 255); this.rF.push(l, 0, 0, m * 255); return this.rP.length / 3 - 1; }
  tri(a, b, c) { this.rI.push(a, b, c); this.tris++; }
  // an outline [across, up] drawn along stations { x, y, z, nx, nz (to the right), s, k (stretches heights below 0) }
  sweep(st, prof, layer, hex, sc = 1, metal = 0, ao = null) {
    const c = srgb(hex); let pl = 0; for (let j = 1; j < prof.length; j++) { const [u0, v0] = prof[j - 1], [u1, v1] = prof[j], l = Math.hypot(u1 - u0, v1 - v0) || 1, nu = (v0 - v1) / l, nv = (u1 - u0) / l; let p = null; for (const s of st) { const k = s.k ?? 1, a = this.vert(s.x + s.nx * u0, s.y + (v0 < 0 ? v0 * k : v0), s.z + s.nz * u0, s.nx * nu, nv, s.nz * nu, pl / sc, s.s / sc, [...c, ao ? ao[j - 1] : 255], layer, metal), b = this.vert(s.x + s.nx * u1, s.y + (v1 < 0 ? v1 * k : v1), s.z + s.nz * u1, s.nx * nu, nv, s.nz * nu, (pl + l) / sc, s.s / sc, [...c, ao ? ao[j] : 255], layer, metal); if (p) { this.tri(p[0], p[1], b); this.tri(p[0], b, a); } p = [a, b]; } pl += l; } return this;
  }
  box(x, y, z, a, w, h, d, layer, hex, sc = 1, metal = 0, bottom = true) { const c = Math.cos(a), s = Math.sin(a), col = srgb(hex), F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]]; if (bottom) F.push([0, -1, 0]); for (const [i, j, k] of F) { const t = i ? [0, 0, 1] : [1, 0, 0], b = j ? [0, 0, 1] : [0, 1, 0], q = []; for (const [p, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = (i + t[0] * p + b[0] * r) * w / 2, Y = (j + t[1] * p + b[1] * r) * h / 2, Z = (k + t[2] * p + b[2] * r) * d / 2; q.push(this.vert(x + X * c + Z * s, y + Y, z - X * s + Z * c, i * c + k * s, j, -i * s + k * c, (i ? Z : X) / sc + x * .37, (j ? Z : Y) / sc, col, layer, metal)); } this.tri(q[0], q[1], q[2]); this.tri(q[0], q[2], q[3]); } return this; }
  drum(x, y0, y1, z, r, n, layer, hex, sc = 1) { const c = srgb(hex); let p = null; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, s = Math.sin(a), q = Math.cos(a), u = i / n * Math.max(1, Math.round(6.28 * r / sc)), b = [this.vert(x + s * r, y0, z + q * r, s, 0, q, u, y0 / sc, c, layer), this.vert(x + s * r, y1, z + q * r, s, 0, q, u, y1 / sc, c, layer)]; if (p) { this.tri(p[0], b[0], b[1]); this.tri(p[0], b[1], p[1]); } p = b; } return this; }
  *meshes(group, S, due = () => false) {
    const raw = this.rP.length ? { n: this.rP.length / 3, P: this.rP, N: this.rN, U: this.rU, C: this.rC, F: this.rF, I: this.rI } : null;
    for (const g of SKINS) {
      const L = this.L[g]; if (g === 'kit' && raw) L.push(raw, null); if (!L.length) continue; let n = 0, t = 0; for (let i = 0; i < L.length; i += 2) { n += L[i].n; t += L[i].I.length; }
      const P = new Float32Array(n * 3), N = new Int8Array(n * 4), U = new Float32Array(n * 2), C = new Uint8Array(n * 4), F = new Uint8Array(n * 4), I = n > 65535 ? new Uint32Array(t) : new Uint16Array(t); let v = 0, o = 0;
      for (let q = 0; q < L.length; q += 2) {
        const k = L[q], m = L[q + 1], p = k.P, e = k.N, c = k.n; U.set(k.U, v * 2); C.set(k.C, v * 4); F.set(k.F, v * 4);
        if (!m) { P.set(p, v * 3); N.set(e, v * 4); }
        else {
          const [a, b, d, , f, h, i, j, l, x, y, z, sg, s] = m; for (let r = 0, w = v * 3, u = v * 4; r < c; r++, w += 3, u += 4) { const X = p[r * 3], Y = p[r * 3 + 1], Z = p[r * 3 + 2], nx = e[r * 4], ny = e[r * 4 + 1], nz = e[r * 4 + 2]; P[w] = X * a + Y * b + Z * d + x; P[w + 1] = Y * f + Z * h + y; P[w + 2] = X * i + Y * j + Z * l + z; N[u] = (nx * a + ny * b + nz * d) / s; N[u + 1] = (ny * f + nz * h) / s; N[u + 2] = (nx * i + ny * j + nz * l) / s; }
          if (sg) for (let r = v * 4 + 2, w = r + c * 4; r < w; r += 4) if (F[r] && F[r] < 8) F[r] += sg;
        }
        const x = k.I; for (let r = 0; r < x.length; r++) I[o + r] = x[r] + v; v += c; o += x.length; if (due()) yield;
      }
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 4, true)); G.setAttribute('uv', new T.BufferAttribute(U, 2)); if (g !== 'gl') { G.setAttribute('tint', new T.BufferAttribute(C, 4, true)); G.setAttribute('fx', new T.BufferAttribute(F, 4)); } G.setIndex(new T.BufferAttribute(I, 1)); G.computeBoundingSphere();
      const M = new T.Mesh(G, S.mat[g]); M.position.set(this.ox, 0, this.oz); M.castShadow = g !== 'gl'; M.receiveShadow = true; if (g === 'kit') M.customDepthMaterial = S.mat.cut; if (g === 'gl') M.renderOrder = 2; group.add(M); yield;
    }
  }
}
// ---------- wires: lists of [from, to, sag, radius]
function wires(L, ox, oz, S) {
  if (!L.length) return null; const n = 7, P = new Float32Array(L.length * n * 6), D = new Float32Array(L.length * n * 8), I = []; let v = 0;
  for (const [a, b, sag, r] of L) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = -4 * sag * t * (1 - t), ty = dy - 4 * sag * (1 - 2 * t); for (const s of [-1, 1]) { P.set([a[0] + dx * t - ox, a[1] + dy * t + y, a[2] + dz * t - oz], v * 3); D.set([dx, ty, dz, s * r], v * 4); v++; } if (i) I.push(v - 4, v - 3, v - 1, v - 4, v - 1, v - 2); } }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('way', new T.BufferAttribute(D, 4)); G.setIndex(I); G.computeBoundingSphere(); const m = new T.Mesh(G, S.mat.wire); m.position.set(ox, 0, oz); m.renderOrder = 1; m.onBeforeRender = R => { uH.value = R.getRenderTarget()?.height || R.domElement.height; }; return m;
}

const o4 = [0, 0, 0, 0], HEAVY = 59000, GRAND = /^(Shota Rustaveli Ave|Freedom Sq|David Aghmashenebeli Ave|Mikheil Javakhishvili|Alexander Pushkin|Marjanishvili)/;
const OLD = (x, z) => Math.hypot(x, z + 50) < 1200 || Math.hypot(x - 850, z - 600) < 700;
const pick = (r, L) => { let s = 0; for (const l of L) s += l[1]; r *= s; for (const l of L) if ((r -= l[1]) <= 0) return l[0]; return null; };
const MAIN = [[null, 30], ['benchT', 11], ['benchG', 4], ['binA', 14], ['binC', 5], ['plantF', 7], ['plantR', 10], ['boxU', 4], ['boxV', 5], ['meter', 9], ['scooter', 6], ['cycle', 5], ['column', 1.6], ['citylight', 6], ['kiosk', 1.6], ['bolI*', 9], ['rail2*', 6], ['sg_nopark', 5], ['sg_park', 5], ['hydrant', 1.5]];
const SIDE = [[null, 46], ['boxV', 4], ['boxU', 4], ['wheelie*', 5], ['dumpG', 5], ['dumpP', 3], ['cycle', 5], ['cycleB', 4], ['bolG*', 5], ['bolS*', 4], ['plantW', 5], ['plantR', 4], ['binC', 5], ['sg_nopark', 6], ['sg_oneway', 3], ['sg_children', 2], ['heap', 4], ['cone', 2], ['barrier', 1], ['scooter', 3], ['bins', 2]];
const OLDT = [[null, 40], ['bolI*', 14], ['bolG*', 8], ['plantR', 12], ['plantF', 6], ['plantW', 8], ['binC', 8], ['binA', 6], ['benchT', 6], ['cycle', 6], ['cycleB', 4], ['aboard', 0], ['meter', 3], ['heap', 2], ['sg_nopark', 4]];

export class Street {
  constructor(scene, tex) {
    this.scene = scene; this.tex = tex; this.heavy = HEAVY; this.now = { ew: 2, ns: 0 };
    const dressed = loading.then(() => { this.mat = { kit: skin('kit'), pic: skin('pic'), cut: cutShadow(), gl: new T.MeshStandardMaterial({ color: 0x9fb4b8, roughness: .06, metalness: .1, transparent: true, opacity: .24, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.4 }), light: lightMat(), wire: wireMat() }; });
    this.ready = PATIENT ? dressed : Promise.resolve(); dressed.catch(e => { if (!PATIENT) console.error('street', e); });
    this.pts = {}; for (const k in W.city?.points || {}) { const M = this.pts[k] = new Map(); for (const p of W.city.points[k]) { const t = tileOf(p[0], p[1]); (M.get(t) || M.set(t, []).get(t)).push(p); } }
    this.birds = new Birds(scene);
  }
  quality(l) { this.heavy = l === 'low' ? 30000 : l === 'mid' ? 50000 : HEAVY; }
  // Everything on one street tile, in slices; `fine` adds what is only seen from close by.
  *tile(id, group, b, fine) {
    while (!this.mat && !over) yield 'wait'; if (!this.mat) return; const seats = []; (W.seats ||= new Map()).set(id, seats);
    let t0 = performance.now(); const due = () => { const n = performance.now(); if (n - t0 < 2.5) return false; t0 = n; return true; };
    const x0 = W.X0 + id % W.TX * TS, z0 = W.Z0 + Math.floor(id / W.TX) * TS, inside = (x, z) => x >= x0 && x < x0 + TS && z >= z0 && z < z0 + TS, R = rand(id * 31 + 7), K = new Bake(x0 + TS / 2, z0 + TS / 2), wire = [], light = [], lo = fine ? '' : '_lo', H = (x, z) => W.h(x, z);
    const posts = fine ? [] : null, post = (x, z, r) => posts?.push([x, z, r]);
    // what stands in the way: carriageways, walls, trees and what has been set down already
    const G = 11, C = new Array(484), cell = (x, z) => Math.min(21, Math.max(0, (x - x0) / 10 + 1 | 0)) + 22 * Math.min(21, Math.max(0, (z - z0) / 10 + 1 | 0)), into = (o, ax, az, bx, bz, m) => { const i0 = Math.floor((Math.min(ax, bx) - m - x0) / 10) + 1, i1 = Math.floor((Math.max(ax, bx) + m - x0) / 10) + 1, j0 = Math.floor((Math.min(az, bz) - m - z0) / 10) + 1, j1 = Math.floor((Math.max(az, bz) + m - z0) / 10) + 1; for (let j = Math.max(0, j0); j <= Math.min(21, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(21, i1); i++) (C[j * 22 + i] ||= []).push(o); };
    for (const e of W.tileEdges[id]) if (!e.tu && !e.br && (e.c < 9 || e.c === 15)) for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az; into([0, ax, az, dx, dz, dx * dx + dz * dz || 1, e.w / 2, e], ax, az, ax + dx, az + dz, e.w / 2 + 3.5); }
    for (const q of lowDecks(id)) { const dx = q[2] - q[0], dz = q[3] - q[1]; into([0, q[0], q[1], dx, dz, dx * dx + dz * dz || 1, q[4]], q[0], q[1], q[2], q[3], q[4] + 3.5); } // open cuts and the feet of ramps
    const sg = b?.segs || []; for (let i = 0; i + 5 < sg.length; i += 6) { const dx = sg[i + 2] - sg[i], dz = sg[i + 3] - sg[i + 1]; into([1, sg[i], sg[i + 1], dx, dz, dx * dx + dz * dz || 1, sg[i + 4], sg[i + 5]], sg[i], sg[i + 1], sg[i + 2], sg[i + 3], 4); }
    if (W.t) for (let i = W.tFirst[id]; i < W.tFirst[id + 1]; i++) into([2, W.t.x[i], W.t.z[i], W.t.k[i] === 3 ? 1 : .45], W.t.x[i], W.t.z[i], W.t.x[i], W.t.z[i], 3); for (const d of W.docks || []) if (inside(d.x, d.z)) for (const k of [-1.7, 0, 1.7]) { const x = d.x + Math.sin(d.a) * k, z = d.z + Math.cos(d.a) * k; into([2, x, z, 1.15], x, z, x, z, 3); } if (due()) yield;
    const clear = (x, z, r, road = r) => { const L = C[cell(x, z)]; if (L) for (const o of L) { if (o[0] === 2) { if (Math.hypot(x - o[1], z - o[2]) < r + o[3]) return false; continue; } const t = Math.min(1, Math.max(0, ((x - o[1]) * o[3] + (z - o[2]) * o[4]) / o[5])), qx = x - o[1] - o[3] * t, qz = z - o[2] - o[4] * t, d = Math.hypot(qx, qz); if (o[0] === 0 ? d < o[6] + road : d < r + .08 || d < 4 && t > 0 && t < 1 && qx * o[6] + qz * o[7] < 0) return false; } return true; };
    const take = (x, z, r, road) => { if (!inside(x, z) || !clear(x, z, r, road)) return false; into([2, x, z, r], x, z, x, z, r + 1); return true; };
    // set an object down beside the street, looking at it
    // a strip between two carriageways is no place to sit or to sell from
    const onRoad = (x, z) => { const L = C[cell(x, z)]; if (L) for (const o of L) { if (o[0]) continue; const t = Math.min(1, Math.max(0, ((x - o[1]) * o[3] + (z - o[2]) * o[4]) / o[5])); if (Math.hypot(x - o[1] - o[3] * t, z - o[2] - o[4] * t) < o[6]) return true; } return false; }, median = (x, z) => { for (let i = 0; i < 4; i++) { const u = Math.cos(i * .785) * 1.7, v = Math.sin(i * .785) * 1.7; if (onRoad(x + u, z + v) && onRoad(x - u, z - v)) return true; } return false; };
    const stand = (n, x, z, a, r, road = Math.min(r, .3)) => { if (K.tris > this.heavy || /^(bench|kiosk|column|citylight)/.test(n) && median(x, z) || !take(x, z, r, road)) return false; K.add(n, x, H(x, z), z, a); if (n.startsWith('bench')) seats.push({ x, z, y: H(x, z), a, n: 0 }); if (r > .1) post(x, z, Math.min(r, 1.1)); return true; };
    const side = (e, s, u) => { along(e, s, o4); return [o4[0] - o4[3] * u, o4[1] + o4[2] * u, Math.atan2(o4[3] * Math.sign(u), -o4[2] * Math.sign(u)), o4[2], o4[3]]; };
    const cut = (n, self) => { let m = 0; const L = W.nodeEdges[n]; if (L.length > 2) for (const q of L) if (q !== self && q.c < 9) m = Math.max(m, q.w); return m ? m / 2 + 3.2 : 0; };
    const lamp = (n, x, y, z, a) => K.add(n + (fine && K.tris < this.heavy * .72 ? '' : '_lo'), x, y, z, a), lit = (x, z, r, c) => light.push([x, z, r, c]), WARM = [1, .6, .3], COOL = [1, .76, .5];

    // ---- lamps and the wires between them
    const E = W.tileEdges[id].filter(e => !e.tu), walk = [];
    for (const e of E) {
      if (e.c === 15 && !e.br) { this.track(e, K, wire, inside, fine); continue; } if (e.c === 14 && fine && !e.br) { this.steps(e, K, inside); continue; }
      if (e.br) { if (e.c < 14 && !e.own && inside(e.P[0], e.P[1])) this.bridge(e, K, group, wire, lit, clear, fine); continue; }
      if (due()) yield; const q = rand(e.i + 3), a0 = cut(e.a, e), z1 = e.L - cut(e.b, e); if (e.L < 7 || z1 - a0 < 4) continue; const m = (e.k >> 1) * 2, old = OLD(e.P[m], e.P[m + 1]), grand = GRAND.test(W.names?.[e.n - 1]?.[1] || '');
      if (e.c < 2 && fine) for (const sd of [1, -1]) for (let s = a0 + 2; s < z1 - 2 && K.tris < this.heavy * .7; s += 4) { const [x, z, a] = side(e, s, (e.w / 2 + 1.05) * sd); if (inside(x, z) && clear(x, z, .2, .7)) { K.add('guard4', x, H(x, z), z, a); if (s % 8 < 4) post(x, z, .25); } } // crash barriers on fast roads
      if (e.c > 0 && e.c < 9) {
        const main = e.c < 5, kerb = e.w / 2 + .62; walk.push([e, a0, z1, old, grand, q]);
        if (grand || main) { const st = grand ? 23 : 28, kind = grand ? 'lampR' : e.w > 12 && fine && K.tris < this.heavy * .72 ? 'lampD' : 'lampS'; let prev = null; const n = Math.max(1, Math.round((z1 - a0) / st)); for (const sd of e.w > 8 || grand ? [1, -1] : [1]) { prev = null; for (let k = 0; k < n; k++) { const s = a0 + (z1 - a0) * (k + (sd > 0 ? .3 : .7)) / n; let [x, z, a] = side(e, s, kerb * sd), ok = clear(x, z, .2, .3); for (const o of [1.3, -1.3, 2.5]) if (!ok) { [x, z, a] = side(e, Math.min(z1, Math.max(a0, s + o)), kerb * sd); ok = clear(x, z, .2, .3); } const y = H(x, z); if (ok && inside(x, z)) { lamp(kind, x, y, z, a); into([2, x, z, .5], x, z, x, z, 1); post(x, z, .2); grand ? lit(x, z, 8, WARM) : lit(x + Math.sin(a) * 1.9, z + Math.cos(a) * 1.9, 13, COOL); if (prev && fine && !grand) for (const h of [6.6, 6.85]) wire.push([[prev[0], prev[1] + h, prev[2]], [x, y + h, z], .35 + h % .3, .011]); } prev = ok ? [x, y, z] : null; } } }
        else if (old && e.c !== 8) { const n = Math.max(1, Math.round((z1 - a0) / 21)); for (let k = 0; k < n; k++) { const sd = (k + e.i) % 2 ? 1 : -1, s = a0 + (z1 - a0) * (k + .5) / n; let [x, z, a] = side(e, s, (e.w / 2 + .5) * sd); if (inside(x, z) && clear(x, z, .22, .25) && e.w > 4.5) { lamp('lampO', x, H(x, z), z, a); into([2, x, z, .4], x, z, x, z, 1); post(x, z, .2); lit(x, z, 7.5, WARM); } else { const w = this.wallAt(b, o4[0], o4[1], 9); if (w && inside(w[0], w[1])) { const y = H(w[0] + w[2] * .5, w[1] + w[3] * .5) + 3.15; lamp('lampW', w[0], y, w[1], Math.atan2(w[2], w[3])); lit(w[0] + w[2] * .7, w[1] + w[3] * .7, 7, WARM); } } } }
        else if (e.c < 8 && e.L > 14) { // concrete poles carry the light and everybody's cables
          const sd = e.i % 2 ? 1 : -1, n = Math.max(1, Math.round(e.L / 31)); let prev = null; for (let k = 0; k <= n; k++) { const s = Math.min(Math.max(e.L * k / n, a0 + .4), z1 - .4), [x, z, a] = side(e, s, (e.w / 2 + .5) * sd), y = H(x, z), ok = clear(x, z, .16, .2) || k > 0 && k < n && clear(x, z, .05, .1); if (ok && inside(x, z)) { lamp('pole', x, y, z, a); into([2, x, z, .4], x, z, x, z, 1); post(x, z, .2); lit(x + Math.sin(a) * 1.1, z + Math.cos(a) * 1.1, 11, WARM); if (fine) for (let j = 0; j < 2; j++) { const w = this.wallAt(b, x + (q() - .5) * 26, z + (q() - .5) * 26, 12); if (w) wire.push([[x, y + 8.1, z], [w[0], H(w[0], w[1]) + Math.min(w[4] - .4, 5.5 + q() * 2), w[1]], .5 + q() * .5, .008]); } }
            if (ok && prev && inside((x + prev[0]) / 2, (z + prev[2]) / 2)) { const c = Math.cos(a), g = Math.sin(a), pc = Math.cos(prev[3]), pg = Math.sin(prev[3]); for (const [o, h] of fine ? [[-.68, 8.38], [-.3, 8.38], [.3, 8.38], [.68, 8.38], [-.4, 7.76], [0, 7.2]] : [[-.68, 8.38], [.68, 8.38]]) wire.push([[prev[0] + pc * o + pg * .1, prev[1] + h, prev[2] - pg * o + pc * .1], [x + c * o + g * .1, y + h, z - g * o + c * .1], .45 + (o * 7 & 3) * .1 + (h < 7.5 ? .35 : 0), h < 7.5 ? .02 : .009]); } prev = ok ? [x, y, z, a] : null; } }
      } else if ((e.c === 9 || e.c === 11) && e.L > 12 && !e.bare) { // squares and park paths; bare: a landmark lights this one itself
        for (let s = 5 + q() * 8, k = 0; s < e.L - 3; s += 22, k++) { const sd = k % 2 ? 1 : -1, [x, z, a] = side(e, s, (e.w / 2 + .5) * sd); if (!inside(x, z) || !clear(x, z, .3, e.c === 9 ? 1 : 7) || b?.posts?.some(p => !p.st && Math.hypot(p[0] - x, p[1] - z) < p[2] + .15)) continue; lamp('lampO', x, H(x, z), z, a); into([2, x, z, .4], x, z, x, z, 1); post(x, z, .2); lit(x, z, 7.5, WARM); if (fine && k % 2 === 0) { if (due()) yield; const [x1, z1, a1] = side(e, Math.min(s + 4, e.L), (e.w / 2 + .75) * sd); if (stand('benchT', x1, z1, a1, 1)) { const [x2, z2, a2] = side(e, Math.min(s + 5.6, e.L), (e.w / 2 + .6) * sd); stand(k % 4 ? 'binA' : 'plantR', x2, z2, a2, .4); } } }
      }
    }
    yield;
    // ---- signals: on every arm of the junction, for those who drive towards it
    const done = new Set(); for (const [k, L] of [[id, this.pts.traffic_signals?.get(id) || []]]) for (const p of L) {
      const r = nearest(p[0], p[1], 16, e => !e.tu && !e.br && e.c > 0 && e.c < 8); if (!r) continue; const n = r.s < 16 && W.nodeEdges[r.e.a].length > 2 ? r.e.a : r.e.L - r.s < 16 && W.nodeEdges[r.e.b].length > 2 ? r.e.b : -1, ax = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? 8 : 0;
      const put = (e, s, dir) => { along(e, s, o4); const dx = o4[2] * dir, dz = o4[3] * dir, u = e.w / 2 + .55, x = o4[0] - dz * u, z = o4[1] + dx * u; if (!clear(x, z, .12, .1)) return; const y = H(x, z); K.add(fine ? e.w > 10.5 ? 'sigM' : 'sigP' : 'sigP_lo', x, y, z, Math.atan2(-dx, -dz), 1, 1, 0, ax(dx, dz)); into([2, x, z, .5], x, z, x, z, 1); post(x, z, .2); };
      if (n < 0) { put(r.e, Math.max(0, r.s - 2.4), 1); if (!r.e.ow) put(r.e, Math.min(r.e.L, r.s + 2.4), -1); continue; } if (done.has(n)) continue; done.add(n);
      for (const e of W.nodeEdges[n]) { if (e.tu || e.br || e.c < 1 || e.c > 7) continue; const c = cut(n, e) + .4, end = e.b === n; if (e.L < c + 3 || e.ow && !end) continue; put(e, end ? e.L - c : c, end ? 1 : -1); }
    }
    // ---- what the map knows
    const near = (p, max = 25) => nearest(p[0], p[1], max, e => !e.tu && !e.br && e.c < 9), curb = (p, off) => { const r = near(p); if (!r) return [p[0], p[1], R() * 6.28, null]; const u = Math.max(r.d, r.e.w / 2 + off); return r.d > 12 ? [p[0], p[1], Math.atan2(r.x - p[0], r.z - p[1]), r] : [r.x - r.dz * r.side * u, r.z + r.dx * r.side * u, Math.atan2(r.dz * r.side, -r.dx * r.side), r]; }, P = k => this.pts[k]?.get(id) || [];
    for (const p of P('bus_stop')) { let [x, z, a, r] = curb(p, 1.75); const full = r && r.e.c < 6 && clear(x, z, 1.1, .75) && clear(x + Math.cos(a) * 1.7, z - Math.sin(a) * 1.7, .7, .6) && clear(x - Math.cos(a) * 1.7, z + Math.sin(a) * 1.7, .7, .6); if (full && inside(x, z)) { K.add('stop' + lo, x, H(x, z), z, a); for (const u of [-1.7, 0, 1.7]) into([2, x + Math.cos(a) * u, z - Math.sin(a) * u, 1], x, z, x, z, 4); for (const u of [-1.75, 0, 1.75]) post(x + Math.cos(a) * u - Math.sin(a) * .5, z - Math.sin(a) * u - Math.cos(a) * .5, u > 1 ? .75 : .45); lit(x, z, 5, COOL); } else if (fine) { [x, z, a] = curb(p, .5); stand('stopflag', x, z, a + 1.57, .1); } }
    for (const p of P('subway_station')) { const r = nearest(p[0], p[1], 90, e => !e.tu && !e.br && e.c > 1 && e.c < 8); if (!r) continue; let ok = false; for (let k = 0; k < 24 && !ok; k++) { const s = Math.min(r.e.L, Math.max(0, r.s + (k >> 1) * (k & 1 ? 4 : -4))), [x, z, a] = side(r.e, s, (r.e.w / 2 + 1) * r.side); if (inside(x, z) && clear(x, z, .5, .4)) { ok = true; K.add('metroP', x, H(x, z), z, a + 1.57); post(x, z, .3); into([2, x, z, 1], x, z, x, z, 1); } } for (let k = 0; k < 40; k++) { const w = k * 2.4, q = 5 + k * .9, x = p[0] + Math.sin(w) * q, z = p[1] + Math.cos(w) * q; if (inside(x, z) && clear(x, z, 3.7, 1.5)) { const f = near([x, z], 60), a = f ? Math.atan2(f.x - x, f.z - z) : 0; K.add('metroV', x, H(x, z) - .02, z, a); lit(x + Math.sin(a) * 3, z + Math.cos(a) * 3, 6, COOL); for (const [u, v] of [[-2.2, -1.5], [2.2, -1.5], [-2.2, 0], [2.2, 0], [-2.2, 1.5], [2.2, 1.5], [0, -1.8], [-1, 1.7], [1, 1.7]]) post(x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v, .8); into([2, x, z, 3.6], x, z, x, z, 4); break; } } }
    if (fine) {
      yield; for (const p of P('waste_disposal')) { const [x, z, a] = curb(p, 1.05), kind = R() < .6 ? 'dumpG' : 'dumpP', c = Math.cos(a), g = Math.sin(a); if (stand(kind, x, z, a, .75, .55)) { if (R() < .7) stand(kind, x + c * 1.6, z - g * 1.6, a, .7, .5); this.heap(K, x - c * 1.25, z + g * 1.25, R, clear, H); } }
      for (const p of P('drinking_water')) { const [x, z, a] = curb(p, .8); stand('tap', x, z, a, .45); }
      if (due()) yield; for (const p of P('bench')) { const [x, z, a] = curb(p, .9); stand(R() < .8 ? 'benchT' : 'benchG', x, z, a, .6, .4); }
      for (const p of P('waste_basket')) { const [x, z, a] = curb(p, .6); stand(R() < .65 ? 'binA' : 'binC', x, z, a, .28); }
      for (const p of P('bollard')) { const [x, z] = p; if (inside(x, z) && !taken(x, z, .2)) { K.add('bolI', x, H(x, z), z); post(x, z, .12); } }
      const seen = []; for (const p of P('crossing')) { const r = nearest(p[0], p[1], 6, e => !e.tu && !e.br && e.c > 0 && e.c < 7); if (!r || seen.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 9) || (this.pts.traffic_signals?.get(id) || []).some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 28)) continue; seen.push(p); for (const d of [1, -1]) { if (r.e.ow && d < 0) continue; const s = Math.min(r.e.L, Math.max(0, r.s - 2.3 * d)); along(r.e, s, o4); const dx = o4[2] * d, dz = o4[3] * d, u = r.e.w / 2 + .5; stand('sg_crossing', o4[0] - dz * u, o4[1] + dx * u, Math.atan2(-dx, -dz), .1); } }
      if (due()) yield;
      // ---- give way, speed, advertising along the streets
      for (const [e, a0, z1, old, grand, q] of walk) {
        if (due()) yield; const main = e.c < 5, L = look(e), kerb = e.w / 2 + .55, wide = L.pw > 2.5;
        for (const [n, dir, s] of [[e.a, -1, a0], [e.b, 1, z1]]) { if (!s || s >= e.L || e.ow && dir < 0) continue; const big = W.nodeEdges[n].some(o => o !== e && o.c < e.c && o.c < 5 && o.c > 0); if (big && q() < .75 && !done.has(n)) { along(e, s, o4); const dx = o4[2] * dir, dz = o4[3] * dir; stand(q() < .3 ? 'sg_stop' : 'sg_yield', o4[0] - dz * kerb, o4[1] + dx * kerb, Math.atan2(-dx, -dz), .1); } else if (main && q() < .3 && z1 - a0 > 40) { along(e, e.L / 2 - dir * 12, o4); const dx = o4[2] * dir, dz = o4[3] * dir; stand(q() < .5 ? 'sg_speed' : 'sg_main', o4[0] - dz * kerb, o4[1] + dx * kerb, Math.atan2(-dx, -dz), .1); } }
        if (e.c < 4 && !old && z1 - a0 > 50 && q() < .3) { const sd = q() < .5 ? 1 : -1, [x, z, , dx, dz] = side(e, a0 + (z1 - a0) * (.3 + q() * .4), (e.w / 2 + 4.3) * sd); if (clear(x, z, 3.2, .6)) { const a = Math.atan2(-dx * sd, -dz * sd); if (stand(['billboard', 'billboardB', 'billboardC'][q() * 3 | 0], x, z, a, .7)) lit(x + Math.sin(a) * 3, z + Math.cos(a) * 3, 7, COOL); } }
        const T0 = old ? OLDT : main ? MAIN : SIDE; if (e.c === 8 && !old) continue;
        for (const sd of [1, -1]) for (let s = a0 + 2 + q() * 5; s < z1 - 1.5; s += 5 + q() * (main || old ? 7 : 12)) {
          let k = pick(q(), T0); if (!k) continue; if (due()) yield; const run = k.endsWith('*'); if (run) k = k.slice(0, -1); const r = { benchT: .55, benchG: .5, kiosk: 1.5, column: .85, citylight: .5, plantF: .5, plantW: .45, plantR: .5, dumpG: .72, dumpP: .72, barrier: .5, cycle: .4, cycleB: .4, scooter: .3, rail2: .12, sg_nopark: .08, sg_park: .08, sg_oneway: .08, sg_children: .08, meter: .2, bolS: .06, bolI: .1 }[k] || .35;
          if (!wide && r > .55 && !old && !k.startsWith('dump')) continue; const off = k === 'kiosk' ? 1.9 : k === 'column' ? 1.4 : k === 'dumpG' || k === 'dumpP' ? .8 : r < .13 ? .4 : r + .35, [x, z, a, dx, dz] = side(e, s, (e.w / 2 + off) * sd);
          if (k === 'heap') { this.heap(K, x, z, q, clear, H, inside); continue; }
          if (run) { const n = k === 'rail2' ? 3 + q() * 4 | 0 : k === 'wheelie' ? 2 : 4 + q() * 4 | 0, st = k === 'rail2' ? 2 : k === 'wheelie' ? .75 : 1.7; for (let i = 0; i < n && s + i * st < z1 - .5; i++) { const [X, Z, a1] = side(e, s + i * st, (e.w / 2 + off) * sd), y = H(X, Z); if (stand(k, X, Z, a1, r, .15) && k === 'rail2' && i === n - 1) { } } s += n * st; continue; }
          if (k === 'citylight') { stand(q() < .5 ? k : 'citylightB', x, z, a + 1.57, r) && lit(x, z, 3.5, COOL); continue; }
          if (k.startsWith('sg_')) { const f = Math.atan2(-dx * sd, -dz * sd); stand(k, x, z, f, r); continue; }
          if (k === 'cycle' || k === 'cycleB') { const n = 1 + q() * 3 | 0; for (let i = 0; i < n; i++) { const [X, Z, a1] = side(e, s + i * .7, (e.w / 2 + 1.15) * sd); stand(q() < .5 ? 'cycle' : 'cycleB', X, Z, a1 + .5 + q() * .15, .3, .55); } s += n * .7; continue; }
          if (k === 'scooter') { for (let i = 0; i < 3; i++) { const [X, Z, a1] = side(e, s + i * .55, (e.w / 2 + .9) * sd); stand(k, X, Z, a1 + .3 + q() * .1, .25, .4); } s += 2; continue; }
          stand(k, x, z, a, r, k === 'kiosk' ? 1.2 : .15);
        }
      }
      yield; this.onWalls(b, K, R, clear, H, inside); if (due()) yield; const pl = this.plates(id, b, K, inside, clear, H); if (pl) group.add(pl); yield;
    }
    const n0 = group.children.length; yield* K.meshes(group, this, due); for (const o of group.children.slice(n0)) o.userData.rings = 3; /* posts and benches throw no shadow worth drawing beyond 70 m */ yield* sortAll(group); const w = wires(wire, K.ox, K.oz, this); if (w) group.add(w); yield; (W.lamps ||= new Map()).set(id, light); W.lampN = (W.lampN || 0) + 1; /* glow.js turns them into light */
    if (b) b.posts = [...(b.posts || []).filter(p => !p.st), ...(posts || []).map(p => (p.st = 1, p))]; group.userData.tris = K.tris;
  }
  // Bags and boxes somebody left
  heap(K, x, z, R, clear, H, inside = () => true) { const n = 2 + R() * 4 | 0; for (let i = 0; i < n; i++) { const X = x + (R() - .5) * 1.1, Z = z + (R() - .5) * 1.1; if (inside(X, Z) && clear(X, Z, .25, .1)) K.add(R() < .62 ? 'bag' : R() < .7 ? 'carton' : 'carton', X, H(X, Z) - .01, Z, R() * 6.28, 1, .85 + R() * .35); } }
  // Nearest house wall within reach: x, z, normal, height of the house
  wallAt(b, x, z, max) { let r = null, bd = max; for (const h of b?.houses || []) for (const e of h.E) { if (e.l < 2) continue; const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], l = dx * dx + dz * dz, t = Math.min(.93, Math.max(.07, ((x - e.a[0]) * dx + (z - e.a[1]) * dz) / l)), X = e.a[0] + dx * t, Z = e.a[1] + dz * t, qx = x - X, qz = z - Z; if (Math.abs(qx) > bd || Math.abs(qz) > bd || qx * e.nx + qz * e.nz < .1) continue; const d = Math.hypot(qx, qz); if (d < bd) { bd = d; r = [X, Z, e.nx, e.nz, h.H || 6]; } } return r; }
  // Meter boxes, gas pipes, cameras and scaffolds, only where the ground floor has bare wall
  onWalls(b, K, R, clear, H, inside) {
    let n = 0, sc = 0; for (const h of b?.houses || []) for (const e of h.E) {
      if (n > 13 || K.tris > this.heavy) return; if (e.l < 4 || (h.mh || 0) > .5) continue; const p = R(); if (p > .34) continue; const mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2, r = nearest(mx + e.nx * 3, mz + e.nz * 3, 11, q => !q.tu && !q.br && q.c < 10); if (!r) continue; const a = Math.atan2(e.nx, e.nz), at = u => [e.a[0] + (e.b[0] - e.a[0]) * u / e.l, e.a[1] + (e.b[1] - e.a[1]) * u / e.l];
      if (p < .012 && !sc && e.l > 7 && e.l < 26 && h.H > 6 && h.H < 20) { sc = 1; const m = Math.round(e.l / 2.5), f = Math.ceil(h.H / 2); for (let i = 0; i < m; i++) { const [x, z] = at((i + .5) * e.l / m), X = x + e.nx * .75, Z = z + e.nz * .75; if (!clear(X, Z, .05, .2)) continue; const y = H(X, Z); for (let j = 0; j < f; j++) K.add('scaffold', X, y + j * 2, Z, a, e.l / m / 2.5); } n += 4; continue; }
      let g; try { g = grid(h, e); } catch { continue; } const O = []; for (let i = 0; i < g.n; i++) { const y0 = g.ground ? g.ground(i) - h.y : 0; for (let f = g.f0; f < Math.min(g.floors, g.f0 + 3); f++) { const w = g.win(i, f); if (!w.blank && w.y - w.h / 2 < y0 + 2.5) O.push([w.u - w.w / 2, w.u + w.w / 2]); } for (const w of [g.door(i), g.shop(i)]) if (w) O.push([w.u - w.w / 2, w.u + w.w / 2]); }
      const free = (u, w) => u - w > .2 && u + w < e.l - .2 && O.every(o => o[1] < u - w || o[0] > u + w), kinds = [['wallA', 1.27], ['wallB', 1.33], ['wallD', .86], ['cameraW', .1]]; if (h.k > 1) kinds.push(['gasbox', .3], ['gasbox', .3]);
      for (let k = 0; k < 5; k++) { const [m, w] = kinds[R() * kinds.length | 0], u = .4 + R() * (e.l - .8); if (!free(u, w + .06)) continue; const [x, z] = at(u); if (!inside(x, z)) break; const d = m.startsWith('wall') ? .5 : .15; if (!clear(x + e.nx * (d + .12), z + e.nz * (d + .12), .05, .1)) break; const y = H(x + e.nx * .4, z + e.nz * .4); K.add(m, x + e.nx * .012, m === 'cameraW' ? y + 3.4 : y, z + e.nz * .012, a); if (m === 'gasbox') K.add('gaspipe', mx + e.nx * .01, y, mz + e.nz * .01, a, e.l - .3); n++; break; }
    }
  }
  // Blue street-name plates at the corners: on the house, or on a post where there is none
  plates(id, b, K, inside, clear, H) {
    const L = [], done = new Set(); for (const e of W.tileEdges[id]) { if (e.tu || e.br || !e.n || e.c > 9 || e.c < 1) continue; for (const [n, end] of [[e.a, 0], [e.b, 1]]) { const key = n + ':' + e.n; if (done.has(key) || W.nodeEdges[n].length < 3 || !W.nodeEdges[n].some(q => q.n !== e.n && q.c < 9)) continue; const s = end ? Math.max(0, e.L - 14) : Math.min(e.L, 14); along(e, s, o4); if (!inside(o4[0], o4[1])) continue; done.add(key); const c = [o4[0], o4[1], o4[2], o4[3]]; let best = null, bd = 13;
        for (const h of b?.houses || []) for (const w of h.E) { if (w.l < 2.2 || Math.abs(w.nx * c[2] + w.nz * c[3]) > .5) continue; for (const [p, q] of [[w.a, w.b], [w.b, w.a]]) { const x = p[0] + (q[0] - p[0]) * .62 / w.l, z = p[1] + (q[1] - p[1]) * .62 / w.l, d = Math.hypot(x - c[0], z - c[1]); if (d < bd && (c[0] - x) * w.nx + (c[1] - z) * w.nz > 1) { bd = d; best = [x + w.nx * .035, z + w.nz * .035, w.nx, w.nz, 2.75]; } } }
        if (!best) { const u = e.w / 2 + .6, x = c[0] - c[3] * u, z = c[1] + c[2] * u; if (!clear(x, z, .1, .3)) continue; const y = H(x, z); K.box(x, y + 1.4, z, 0, .05, 2.8, .05, 2, 0xb0b4b4, 1, .7); best = [x + c[3] * .035, z - c[2] * .035, c[3], -c[2], 2.5, 1]; } L.push([...best.slice(0, 5), e.n, best[5]]); if (L.length > 27) break; } }
    if (!L.length) return null; const names = [...new Set(L.map(l => l[5]))], rows = Math.ceil(names.length / 2), cv = document.createElement('canvas'); cv.width = 1024; cv.height = T.MathUtils.ceilPowerOfTwo(rows * 128); const g = cv.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
    names.forEach((n, i) => { const x = i % 2 * 512, y = (i >> 1) * 128, w = (t, f, yy, wt) => { do g.font = `${wt} ${f--}px FiraGO, "Noto Sans Georgian", Sylfaen, "DejaVu Sans", sans-serif`; while (g.measureText(t).width > 464 && f > 14); g.fillText(t, x + 256, yy); }; g.fillStyle = '#123f86'; g.fillRect(x, y, 512, 128); g.strokeStyle = '#eef1f2'; g.lineWidth = 4; g.beginPath(); g.roundRect(x + 9, y + 9, 494, 110, 10); g.stroke(); g.fillStyle = '#f4f6f6'; const k = W.streetName(n, 'ka'), l = W.streetName(n, 'en'); if (k === l) w(k, 46, y + 65, 700); else { w(k, 44, y + 48, 700); w(l, 28, y + 91, 500); } g.fillStyle = 'rgba(60,40,20,.28)'; for (const [a, c] of [[22, 20], [490, 20], [22, 108], [490, 108]]) { g.beginPath(); g.arc(x + a, y + c, 4, 0, 7); g.fill(); } });
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const P = [], N = [], U = [], I = [], w = .39, hh = .0975;
    for (const [x, z, nx, nz, h, n, both] of L) { const i = names.indexOf(n), y = H(x + nx * .5, z + nz * .5) + h, u0 = i % 2 * .5, v1 = 1 - (i >> 1) * 128 / cv.height, v0 = v1 - 128 / cv.height; for (const [f, d] of both ? [[1, 0], [-1, .07]] : [[1, 0]]) { const o = P.length / 3, mx = nx * f, mz = nz * f, tx_ = mz, tz = -mx; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x - nx * d + tx_ * a * w - K.ox, y + c * hh, z - nz * d + tz * a * w - K.oz); N.push(mx, 0, mz); U.push(u0 + (a + 1) / 4, c > 0 ? v1 : v0); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } K.box(x - nx * (both ? .035 : .014), y, z - nz * (both ? .035 : .014), Math.atan2(nx, nz), .8, .21, both ? .062 : .02, 0, 0x123f86, 1, .2); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); const mat = new T.MeshStandardMaterial({ map: tx, roughness: .32, metalness: .1, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0 }), m = new T.Mesh(G, mat); m.position.set(K.ox, 0, K.oz); m.receiveShadow = true; m.onBeforeRender = () => { mat.emissiveIntensity = shared.uNight.value * .06; }; m.userData.free = () => { tx.dispose(); mat.dispose(); }; return m;
  }
  // Light on the ground and on the house walls beside every lamp
  lights(L, b, ox, oz, fine) {
    if (!L.length) return null; const P = [], U = [], C = [], I = [], n = fine ? 4 : 1;
    // pools multiply, so neighbours share the light instead of burning the junction white
    L = L.map(([x, z, r, c]) => { let k = 0; for (const q of L) k += Math.max(0, 1 - Math.hypot(x - q[0], z - q[1]) / (r + q[2])) ** 1.5; k = k ** -1.4; return [x, z, r, c.map(v => v * k)]; });
    for (const [x, z, r, c] of L) { const o = P.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n, X = x + (u - .5) * 2 * r, Z = z + (v - .5) * 2 * r; P.push(X - ox, W.h(X, Z) + (fine ? .05 : .25), Z - oz); U.push(u, v); C.push(...c); if (i < n && j < n) { const k = o + j * (n + 1) + i; I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } }
    if (fine) for (const [x, z, r, c] of L) for (const h of b?.houses || []) for (const e of h.E) { const d = (x - e.a[0]) * e.nx + (z - e.a[1]) * e.nz; if (d < .15 || d > r * .75) continue; const tx = (e.b[0] - e.a[0]) / e.l, tz = (e.b[1] - e.a[1]) / e.l, s = (x - e.a[0]) * tx + (z - e.a[1]) * tz, R = r * .85, s0 = Math.max(0, s - R), s1 = Math.min(e.l, s + R); if (s1 - s0 < .4) continue; const k = 1 - d / r, y0 = W.h(x, z), lh = 3.4, o = P.length / 3; for (const [S, v] of [[s0, 0], [s1, 0], [s1, 1], [s0, 1]]) { const y = v ? Math.min(y0 + lh + R, h.y + h.H) : y0 - .3; P.push(e.a[0] + tx * S + e.nx * .03 - ox, y, e.a[1] + tz * S + e.nz * .03 - oz); U.push((S - s) / R / 2 + .5, (y - y0 - lh) / R / 2 + .5); C.push(c[0] * k, c[1] * k, c[2] * k); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeBoundingSphere(); const m = new T.Mesh(G, this.mat.light); m.position.set(ox, 0, oz); m.userData.night = 1; m.visible = shared.uNight.value > .2; m.renderOrder = 1; return m;
  }
  stations(e, st, y) { const n = Math.max(1, Math.ceil(e.L / st)), L = []; for (let i = 0; i <= n; i++) { const s = e.L * i / n; along(e, s, o4); L.push({ x: o4[0], z: o4[1], y: y(s, o4[0], o4[1]), nx: -o4[3], nz: o4[2], s, k: 1 }); } return L; }
  // Railway: ballast, concrete sleepers, steel rails, masts with contact wire
  track(e, K, wire, inside, fine) {
    const L = this.stations(e, 6, (s, x, z) => W.h(x, z)).filter((q, i, a) => inside(q.x, q.z) || a[i - 1] && inside(a[i - 1].x, a[i - 1].z)); if (L.length < 2) return; K.sweep(L, [[-2.1, -.12], [-1.45, .3], [1.45, .3], [2.1, -.12]], 12, 0x8d8780, 1.3); if (!fine) return;
    const c = 0x8a7f74; for (const u of [-.76, .76]) K.sweep(L, [[u - .07, .32], [u - .03, .36], [u - .035, .47], [u + .035, .47], [u + .03, .36], [u + .07, .32]], 2, c, 1, .75, [120, 160, 255, 255, 160, 120]);
    for (let s = L[0].s; s < L.at(-1).s && K.tris < this.heavy; s += .62) { along(e, s, o4); K.box(o4[0], W.h(o4[0], o4[1]) + .27, o4[1], Math.atan2(o4[2], o4[3]), 2.5, .16, .24, 3, 0xa39c92, 1, 0, false); }
    let p = null; for (let s = 10 + e.i % 20; s < e.L; s += 45) { along(e, s, o4); const x = o4[0] - o4[3] * 3, z = o4[1] + o4[2] * 3, y = W.h(o4[0], o4[1]) + 6, q = [o4[0], y, o4[1]]; if (inside(x, z)) { K.add('mast', x, W.h(x, z), z, Math.atan2(o4[3], -o4[2])); if (p) { wire.push([p, q, .1, .012], [[p[0], p[1] + 1.1, p[2]], [q[0], q[1] + 1.1, q[2]], .8, .012]); } p = q; } else p = null; }
  }
  // Real steps with a handrail where the map has stairs
  steps(e, K, inside) {
    if (K.tris > this.heavy || e.L < 1.5) return; along(e, 0, o4); const h0 = W.h(o4[0], o4[1]); along(e, e.L, o4); const h1 = W.h(o4[0], o4[1]); if (Math.abs(h1 - h0) < .5) return; const n = Math.min(160, Math.ceil(e.L / .36)), d = e.L / n, w = Math.max(1.6, e.w);
    for (let i = 0; i < n; i++) { along(e, (i + .5) * d, o4); const [x, z, dx, dz] = o4; if (!inside(x, z)) continue; const y = Math.max(W.h(x - dx * d * .5, z - dz * d * .5), W.h(x + dx * d * .5, z + dz * d * .5)) + .015; K.box(x, y - .16, z, Math.atan2(dx, dz), w, .32, d + .02, i % 9 === 4 ? 3 : 4, 0xa9a096, 1.1, 0, false); }
    const m = Math.floor(e.L / 1); for (let i = 0; i < m; i++) { along(e, i + .5, o4); const [x, z, dx, dz] = o4, X = x - dz * (w / 2 - .08), Z = z + dx * (w / 2 - .08); if (!inside(X, Z)) continue; const g = (W.h(X + dx * .5, Z + dz * .5) - W.h(X - dx * .5, Z - dz * .5)); K.add('handrail', X, W.h(X, Z) + .03, Z, Math.atan2(dx, dz), 1, Math.hypot(1, g) > 1.6 ? 1.2 : 1, -Math.atan(g)); }
  }
  // Bridges without a module of their own: deck, kerbs, parapet, girders that deepen over the piers, lamps
  bridge(e, K, group, wire, lit, clear, fine) {
    const car = e.c < 9, sw = e.c < 6 ? 2.1 : car ? .5 : .15, hw = e.w / 2, W2 = hw + sw, st = this.stations(e, 4, s => deckY(e, s) + .02), low = Math.min(...st.map(q => q.y - W.h(q.x, q.z))), high = Math.max(...st.map(q => q.y - W.h(q.x, q.z))), span = e.L > 70 ? 28 : e.L > 34 ? e.L / 2 : e.L, np = Math.max(1, Math.round(e.L / span));
    // piers may not stand on a street below
    const piers = []; for (let i = 1; i < np; i++) { const s = e.L * i / np; along(e, s, o4); const g = W.h(o4[0], o4[1]), y = deckY(e, s); if (y - g > 3.2 && clear(o4[0], o4[1], .2, 1.4)) piers.push(s); } const sup = [0, ...piers, e.L]; for (const q of st) { let a = 0, b = e.L; for (const s of sup) { if (s <= q.s) a = Math.max(a, s); if (s >= q.s) b = Math.min(b, s); } const t = b > a ? (q.s - a) / (b - a) * 2 - 1 : 1; q.k = 1 + (car && high > 3 ? 1.1 : .3) * t * t; }
    const P = [], U = [], HW = [], N = [], I = []; for (const q of st) { for (const u of [-hw, hw]) { P.push(q.x + q.nx * u - K.ox, q.y, q.z + q.nz * u - K.oz); U.push(u, q.s); HW.push(hw); N.push(0, 1, 0); } const o = P.length / 3; if (o > 2) I.push(o - 4, o - 3, o - 2, o - 3, o - 1, o - 2); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setAttribute('hw', new T.Float32BufferAttribute(HW, 1)); G.setIndex(I); const m = new T.Mesh(G, W.deckMaterial?.() || (this.deck ||= new T.MeshStandardMaterial({ color: 0x55575a, roughness: .92, side: T.DoubleSide }))); m.position.set(K.ox, 0, K.oz); m.receiveShadow = true; group.add(m);
    const c = car ? 0xb4ab9e : 0x9ea19c, kh = e.c < 6 ? .16 : .1, dp = car ? .95 : .4; for (const s of [-1, 1]) { K.sweep(st, s > 0 ? [[hw, 0], [hw, kh], [W2 - .28, kh]] : [[-W2 + .28, kh], [-hw, kh], [-hw, 0]], 3, 0xb9b2a6, 1.2); K.sweep(st, s > 0 ? [[W2 - .28, kh], [W2 - .28, kh + .12], [W2 + .06, kh + .12], [W2 + .06, -.42], [W2 - .2, -.5]] : [[-W2 + .2, -.5], [-W2 - .06, -.42], [-W2 - .06, kh + .12], [-W2 + .28, kh + .12], [-W2 + .28, kh]], 3, c, 1.6); }
    K.sweep(st, [[W2 - .2, -.3], [-W2 + .2, -.3]], 3, 0x8e867a, 2, 0, [120, 120]); const ng = car ? Math.max(2, Math.round(W2 / 2)) : 1; for (let i = 0; i < ng; i++) { const u = ng > 1 ? (i / (ng - 1) * 2 - 1) * (W2 - .75) : 0, g = car ? .3 : hw * .7; K.sweep(st, [[u + g, -.3], [u + g * .8, -dp], [u - g * .8, -dp], [u - g, -.3]], 3, c, 1.6, 0, [130, 210, 210, 130]); }
    const n = Math.max(1, Math.round(e.L / 2)); for (let i = 0; i < n; i++) { const s = (i + .5) * e.L / n; along(e, s, o4); const p = Math.atan((e.h1 - e.h0) / (e.L || 1)), y = deckY(e, s) + .02 + kh + .12; for (const sd of [-1, 1]) { const x = o4[0] - o4[3] * (W2 - .11) * sd, z = o4[1] + o4[2] * (W2 - .11) * sd; if (fine) { const a = Math.atan2(o4[3], -o4[2]); K.add('rail2', x, y, z, a, e.L / n / 2, 1); } else if (i % 2 === 0) K.box(x, y + .5, z, Math.atan2(o4[2], o4[3]), .06, .9, Math.min(4, e.L) * .98, 0, 0x4a564f, 1, .2); } }
    for (const s of piers) { along(e, s, o4); const y = deckY(e, s) - dp * 2 + .1, g = W.h(o4[0], o4[1]) - 2, a = Math.atan2(o4[2], o4[3]); K.box(o4[0], y - .4, o4[1], a, W2 * 1.7, .9, 1.5, 3, c, 1.6); if (car) for (const u of W2 > 5 ? [-1, 0, 1] : [-1, 1]) K.drum(o4[0] - o4[3] * u * W2 * .6, g, y - .8, o4[1] + o4[2] * u * W2 * .6, .55, 14, 3, c, 1.6); else K.drum(o4[0], g, y - .8, o4[1], .35, 10, 3, c, 1.4); K.box(o4[0], W.h(o4[0], o4[1]) + .1, o4[1], a, W2 * 1.6, .8, 2.2, 9, 0xffffff, 2); }
    for (const s of [0, e.L]) { along(e, s, o4); const y = deckY(e, s), g = W.h(o4[0], o4[1]); if (y - g > .5) K.box(o4[0], (y - .4 + g - 1.5) / 2, o4[1], Math.atan2(o4[2], o4[3]), W2 * 2, y - .4 - g + 1.5, 1.2, 9, 0xffffff, 2.4); }
    if (e.c < 7 && e.c > 0 && e.L > 24) for (let s = 8, k = 0; s < e.L - 4; s += 25, k++) for (const sd of e.w > 9 ? [1, -1] : [k % 2 ? 1 : -1]) { along(e, s, o4); const x = o4[0] - o4[3] * (W2 - .5) * sd, z = o4[1] + o4[2] * (W2 - .5) * sd; K.add('lampS' + (fine ? '' : '_lo'), x, deckY(e, s) + kh, z, Math.atan2(o4[3] * sd, -o4[2] * sd)); }
  }
  // Two directions take turns, everywhere at once
  phase(t) { const c = t % 26; return { ew: c < 10 ? 2 : c < 13 ? 1 : 0, ns: c < 13 ? 0 : c < 23 ? 2 : 1 }; }
  update(t, eye) {
    const p = this.phase(t), c = t % 26, v = uSig.value; if (p.ew !== this.now.ew || p.ns !== this.now.ns) this.now = p;
    // codes: 1 red 2 amber 3 green 4 walkers stop 5 walkers go; +8 for east–west; 15 always lit. Walkers' green blinks before it ends.
    for (const [o, q, left] of [[0, p.ns, 13 - c], [8, p.ew, 26 - c]]) { v[o + 1] = q === 0; v[o + 2] = q === 1; v[o + 3] = q === 2; const go = q === 0 && left > 2.2; v[o + 5] = go && (left > 5 || t % 1 < .55) ? 1 : 0; v[o + 4] = go ? 0 : 1; } v[15] = 1; this.birds.update(t, eye);
  }
}

// ---------- pigeons: peck about on the squares, fly a round when somebody comes close
const FLIGHT = 11;
class Birds {
  constructor(scene) { this.scene = scene; this.n = 72; this.per = 24; this.slots = [null, null, null]; this.next = 0; }
  make() {
    const P = [], N = [], C = [], F = [], I = []; const add = (g, hex, wing = 0) => { const c = new T.Color(hex), o = P.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); const s = .8 + .2 * Math.sin(i * 7); C.push(c.r * s, c.g * s, c.b * s); F.push(wing); } if (g.index) for (const i of g.index.array) I.push(o + i); else for (let i = 0; i < p.count; i++) I.push(o + i); };
    add(new T.SphereGeometry(1, 9, 7).scale(.052, .05, .115).rotateX(-.28).translate(0, .125, 0), 0x7d838c); add(new T.SphereGeometry(1, 8, 6).scale(.036, .05, .042).rotateX(.5).translate(0, .175, .088), 0x3f5a52); add(new T.SphereGeometry(.026, 8, 6).translate(0, .222, .108), 0x4d5560); add(new T.ConeGeometry(.007, .024, 5).rotateX(1.75).translate(0, .218, .142), 0x3a3634); add(new T.BoxGeometry(.055, .008, .1).rotateX(.18).translate(0, .098, -.145), 0x3d424a);
    for (const s of [-1, 1]) { add(new T.CylinderGeometry(.0045, .0045, .08, 4).translate(s * .02, .04, .01), 0xb0524a); const w = new T.BufferGeometry(), V = [[.0, .06], [.0, -.07], [.13, .045], [.12, -.085], [.27, -.02], [.24, -.08]]; w.setAttribute('position', new T.Float32BufferAttribute(V.flatMap(([x, z]) => [s * (.035 + x), .155, z]), 3)); w.setAttribute('normal', new T.Float32BufferAttribute(V.flatMap(() => [0, 1, 0]), 3)); w.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]); add(w, 0xa4a9b0, s); }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('wing', new T.Float32BufferAttribute(F, 1)); g.setIndex(I); g.instanceCount = 0; this.home = new T.InstancedBufferAttribute(new Float32Array(this.n * 4), 4); this.fly = new T.InstancedBufferAttribute(new Float32Array(this.n * 4).fill(-99), 4); g.setAttribute('home', this.home); g.setAttribute('fly', this.fly); this.uT = { value: 0 };
    const code = `float ft=uT-fly.x,on=step(0.,ft)*step(ft,${FLIGHT}.),w=on*6.2832*smoothstep(0.,1.,ft/${FLIGHT}.),ph=home.w*6.2832; float up=.5-.5*cos(w); vec2 d=vec2(sin(fly.y),cos(fly.y)),e2=vec2(d.y,-d.x); vec2 off=fly.z*((1.-cos(w))*d+sin(w)*e2*.8); vec2 vel=fly.z*(sin(w)*d+cos(w)*e2*.8);
      float walk=(1.-on)*(floor(uT*.35+home.w*9.)),ya=on>.5?atan(vel.x,vel.y):home.w*40.+walk*1.9; float hop=(1.-on)*sin(uT*.5+ph)*.35; float peck=(1.-on)*max(0.,sin(uT*2.3+ph*3.))*step(.3,fract(uT*.13+home.w*3.))*.75;`;
    const patch = s => { s.uniforms.uT = this.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wing; attribute vec4 home,fly; uniform float uT; vec3 bN;').replace('void main() {', `void main() { ${code}`).replace('#include <begin_vertex>', `vec3 transformed=position; float fl=on>.5?sin(uT*26.+ph)*(.95-.45*smoothstep(.3,.6,up)):0.; if(abs(wing)>.5){ float x=abs(position.x)-.035; if(on>.5){ transformed.x=wing*(.035+x*cos(fl)); transformed.y+=x*sin(fl); } else { transformed=vec3(wing*(.045+x*.06),.15-x*.12,.03-x*.55+position.z*.5); } }
        { float c=cos(peck),s=sin(peck); vec3 q=transformed-vec3(0.,.09,0.); if(position.y>.05) transformed=vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c)+vec3(0.,.09,0.); } { float c=cos(ya),s=sin(ya); transformed.xz=vec2(transformed.x*c+transformed.z*s,-transformed.x*s+transformed.z*c); } transformed+=home.xyz+vec3(off.x+hop*sin(ya),up*fly.w,off.y+hop*cos(ya));`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ float c=cos(ya),s=sin(ya); objectNormal.xz=vec2(objectNormal.x*c+objectNormal.z*s,-objectNormal.x*s+objectNormal.z*c); }'); };
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide }); m.onBeforeCompile = patch; const dm = new T.MeshDepthMaterial({ side: T.DoubleSide }); dm.onBeforeCompile = patch; this.geo = g; this.mesh = new T.Mesh(g, m); this.mesh.customDepthMaterial = dm; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.scene.add(this.mesh);
  }
  places() { // middles of the squares, and the fountains
    const L = (W.city?.points?.fountain || []).map(p => [p[0] + 5, p[1] + 4]); for (const g of W.ground || []) { if (g.k !== 3 || !g.box) continue; const [a, b, c, d] = g.box; if ((c - a) * (d - b) < 500 || c - a > 260) continue; const x = (a + c) / 2, z = (b + d) / 2, r = g.r[0]; let q = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) q = !q; if (q) L.push([x, z]); } return L;
  }
  set(k, x, z) { const R = rand((x * 13 + z * 7 | 0) + 5), h = this.home, o = k * this.per; for (let i = 0; i < this.per; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 3.6, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; h.setXYZW(o + i, X, W.h(X, Z), Z, R()); this.fly.setXYZW(o + i, -99, 0, 0, 0); } h.needsUpdate = this.fly.needsUpdate = true; this.slots[k] = { x, z, up: -99 }; }
  update(t, eye) {
    if (!eye) return; if (!this.L) { this.L = this.places(); if (this.L.length) this.make(); } if (!this.L.length) return; this.uT.value = t;
    for (let k = 0; k < 3; k++) { const s = this.slots[k]; if (s && t < s.up) s.up = -99; if (s && t - s.up > FLIGHT + 2 && Math.hypot(s.x - eye.x, s.z - eye.z) < 8 && Math.abs(W.h(s.x, s.z) - eye.y) < 6) { s.up = t; const R = Math.random, a0 = Math.atan2(s.x - eye.x, s.z - eye.z); for (let i = k * this.per; i < (k + 1) * this.per; i++) this.fly.setXYZW(i, t + R() * .7, a0 + (R() - .5) * .9, 9 + R() * 5, 7 + R() * 5); this.fly.needsUpdate = true; } }
    if (t > this.next && t - this.next < 1e4 || t < this.next - 2) { this.next = t + 1; const N = this.L.map(p => [Math.hypot(p[0] - eye.x, p[1] - eye.z), p]).filter(q => q[0] < 160).sort((a, b) => a[0] - b[0]).slice(0, 3); for (const [, p] of N) if (!this.slots.some(s => s && s.x === p[0] && s.z === p[1])) { const k = this.slots.findIndex(s => !s || !N.some(q => q[1][0] === s.x && q[1][1] === s.z)); if (k >= 0) this.set(k, p[0], p[1]); } this.mesh.visible = N.length > 0; this.geo.instanceCount = this.n; for (let k = 0; k < 3; k++) if (!this.slots[k]) for (let i = 0; i < this.per; i++) this.home.setXYZW(k * this.per + i, 0, -500, 0, 0); this.home.needsUpdate = true; }
  }
}

// ---------- every object in rows: p.only = [names], p.row = how many side by side
export async function lab({ scene, tex, p }) {
  W.h ||= () => 0;   const S = new Street(scene, tex); await S.ready; const K = new Bake(), names = p.only || Object.keys(META).filter(n => p.lo ? n.endsWith('_lo') : !n.endsWith('_lo')), row = p.row || 12; let x = 0, z = 0, d = 0, i = 0; const at = {};
  for (const n of names) { const r = Math.max(.35, META[n]?.r || 1); if (i++ % row === 0) { z -= d + 1.2; x = 0; d = 0; } x += r; K.add(n, x, 0, z, p.turn || 0); at[n] = [x, z]; x += r + .35; d = Math.max(d, r * 1.3); }
  const g = new T.Group(); for (const _ of K.meshes(g, S)); const l = S.lights.call({ mat: S.mat }, p.light ? names.filter(n => /^lamp|^pole/.test(n)).map(n => [at[n][0], at[n][1] + 1.6, 9, [1, .75, .45]]) : [], null, 0, 0, false); g.position.x = -(p.cx || 0); scene.add(g); if (l) g.add(l); window.at = at; return t => { S.update(t); scene.traverse(m => { if (m.userData.night) m.visible = shared.uNight.value > .2; }); };
}
