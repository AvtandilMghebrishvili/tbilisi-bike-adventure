// Traffic and parked cars. Bodies from tools/cars_build.py (models/car-*.glb): each has four parts, near + glass, mid and far, all drawn as instances with one shader.
import * as T from '../lib/three.module.js';
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';
import { W, TS, along, deckY, edgeY, rand, tileOf } from './world.js';
import { shared } from './sky.js';
import { cover, PATIENT } from './textures.js';
import { packed } from './unpack.js';
import { seen } from './cull.js';
const o4 = [0, 0, 0, 0], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// L, w: length and half width without mirrors. go, st: how often it drives and stands at the kerb. Half of Tbilisi's cars are hybrids, crossovers and old German saloons.
const MODELS = [
  { n: 'leaf', L: 4.46, w: .89, go: 20, st: 15 }, { n: 'saab', L: 4.8, w: .9, go: 8, st: 9 }, { n: 'w212', L: 4.87, w: .94, go: 13, st: 11 }, { n: 'w124', L: 4.74, w: .87, go: 9, st: 11 }, { n: 'sedan', L: 4.62, w: .87, go: 12, st: 10 },
  { n: 'hatch', L: 4.06, w: .86, go: 10, st: 12 }, { n: 'logan', L: 4.25, w: .85, go: 6, st: 8 }, { n: 'tucson', L: 4.48, w: .93, go: 13, st: 12 }, { n: 'duster', L: 4.32, w: .91, go: 6, st: 6 }, { n: 'vaz', L: 4.12, w: .8, go: 3, st: 6 },
  { n: 'van', L: 5.41, w: 1.04, go: 4, st: 3 }, { n: 'mini', L: 5.41, w: 1.04, go: 6, st: 1 }, { n: 'truck', L: 6.1, w: 1.17, go: 2, st: 1 }, { n: 'bus', L: 12, w: 1.27, go: 5, st: 0 },
], [VAN, MINI, TRUCK, BUS] = [10, 11, 12, 13];
const pick = (r, f, has) => { let s = 0; const on = i => !has || has[i]; MODELS.forEach((m, i) => { if (on(i)) s += m[f]; }); r *= s; for (let i = 0; i < MODELS.length; i++) if (on(i) && (r -= MODELS[i][f]) < 0) return i; return 0; };
const PAINT = [0xf1f1ef, 0xf1f1ef, 0xe9e9e6, 0xe6e4de, 0x0f1012, 0x131417, 0x1c1e21, 0x9da1a4, 0xb4b7b9, 0xa9acad, 0x6a6e72, 0x54585c, 0x5d1518, 0x8c1c1a, 0x18305a, 0x27466f, 0x1c3a30, 0x8b8069, 0x3d2c26, 0x6b7f8c].map(h => new T.Color(h)), WHITE = PAINT[0];
const YELLOW = new T.Color(0xe8ae14), GREEN = new T.Color(0x2e8a3e), BLUE = new T.Color(0x1f6fb4);
const paintOf = (k, r, r2) => k === BUS ? (r < .6 ? GREEN : BLUE) : k === MINI ? (r < .55 ? YELLOW : WHITE) : k === VAN || k === TRUCK ? (r < .75 ? WHITE : PAINT[r2 * PAINT.length | 0]) : PAINT[r * PAINT.length | 0];
const isTaxi = (k, r, r2) => (k === 0 || k === 4 || k === 6) && r2 < .3;
// Streets where people park, and how far from the middle the parked row stands (half on the pavement where it is narrow)
const kerbs = e => !!e.park || !(e.vg || e.br || e.tu || e.c < 3 || e.c > 5 || e.L < 24 || e.w < (e.ow ? 4.4 : 6)), kerbAt = e => e.w / 2 - 1.02 + clamp((8.8 - e.w) * .7, 0, 1);
// How far out a bike may ride without scraping along the parked row
export const besideParked = e => kerbs(e) ? kerbAt(e) - 1.65 : 9;
// Distance from the middle of the street: as many lanes as fit, each car keeps to its own
const lane = (c, half, room) => { const w = c.e.w; if (c.e.mid) { /* Chavchavadze: buses keep to the lane beyond the middle, cars between it and the cycle lane */ if (c.k === BUS) return -c.e.cf; const lo = -w / 2 + 3.5, hi = w / 2 - (c.e.bk ? 1.9 : .25), n = Math.max(1, Math.round((hi - lo) / 3.3)); return lo + (Math.floor(c.seed * n) + .5) * (hi - lo) / n; } if (c.e.park) { const r = w - 2.2; return c.e.ow ? (c.seed < .5 ? .25 : .75) * r - w / 2 : 2.9; } if (c.e.ow) { const n = Math.max(1, Math.min(4, Math.floor(w / 3.1))), l = w / n; return n < 2 ? clamp(w * .22, Math.min(0, half + .15 - w / 2), room) : clamp((Math.floor(c.seed * n) + .5) * l - w / 2, -w / 2 + half + .3, Math.max(0, room)); }
  const n = Math.max(1, Math.min(3, Math.floor((w / 2 - .2) / 3))); return n < 2 ? Math.min(w / 4 + .2, 3, Math.max(half + .1, room)) : Math.min(w / 2 / n * (Math.floor(c.seed * n) + .5), Math.max(half + .1, room)); };
const touch = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, s = Math.sin(a.a), k = Math.cos(a.a), A = MODELS[a.k], B = MODELS[b.k], t = Math.abs(Math.cos(a.a - b.a)), l = B.L / 2 * t + B.w * (1 - t), w = B.w * t + B.L / 2 * (1 - t); return Math.abs(dx * s + dz * k) < A.L / 2 + l + .15 && Math.abs(dx * k - dz * s) < A.w + w + .1; };
export const LOD = { low: { near: 3, d: [13, 45], cars: 50, parked: 80, cast: 40 }, mid: { near: 6, d: [18, 55], cars: 105, parked: 130, cast: 55 }, high: { near: 10, d: [25, 75], cars: 120, parked: 150, cast: 80 }, max: { near: 16, d: [36, 110], cars: 140, parked: 180, cast: 110 } };

/* ---------- pictures drawn here: plates, route boards, taxi sign, soft shadow ---------- */
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const plates = () => canvas(1024, 1024, g => { const r = rand(77), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', l = () => A[r() * 26 | 0]; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 64; i++) { const x = i % 4 * 256, y = (i >> 2) * 64; g.fillStyle = '#f2f2ee'; g.fillRect(x, y, 256, 64); g.fillStyle = '#23418f'; g.fillRect(x, y, 26, 64); g.fillStyle = '#fff'; g.font = '700 15px Arial, sans-serif'; g.fillText('GE', x + 13, y + 50); g.fillRect(x + 5, y + 10, 16, 13); g.fillStyle = '#c33'; g.fillRect(x + 12, y + 10, 2.5, 13); g.fillRect(x + 5, y + 15, 16, 2.5);
    g.fillStyle = '#15161a'; g.font = '700 47px "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif'; g.save(); g.translate(x + 141, y + 35); g.scale(.84, 1); g.fillText(`${l()}${l()}-${100 + r() * 899 | 0}-${l()}${l()}`, 0, 0, 262); g.restore(); g.strokeStyle = '#333'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, 252, 60); } });
const ROUTES = ['301 გლდანი', '303 დიდუბე', '306 ვაკე', '312 ვარკეთილი', '326 სანზონა', '333 ავლაბარი', '349 საბურთალო', '351 ისანი'];
const boards = () => canvas(512, 512, g => { g.fillStyle = '#060504'; g.fillRect(0, 0, 512, 512); g.textBaseline = 'middle'; g.textAlign = 'center'; ROUTES.forEach((s, i) => { g.fillStyle = '#ffab2e'; g.font = '700 44px "Noto Sans Georgian", "DejaVu Sans", Sylfaen, sans-serif'; g.fillText(s, 256, i * 64 + 33, 490); }); g.fillStyle = 'rgba(6,5,4,.55)'; for (let i = 0; i < 512; i += 4) { g.fillRect(0, i, 512, 1); g.fillRect(i, 0, 1, 512); } });

/* ---------- one shader for everything on wheels ---------- */
// aI: wheel turn, steering, lights (bits: 1 lit, 2 brake, 4 left, 8 right, 16 somebody at the wheel), number that makes this car this car; aP: paint
const VERT = `attribute vec4 _c,_k,aI; attribute vec4 aP; uniform vec4 uW[4]; varying vec4 vC; varying vec3 vK,vP,vO; varying vec4 vI;
  vec3 turnX(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); } vec3 turnY(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x); }
  vec3 wheel(vec3 p,float o){ int w=int(_k.y+.5); if(w<1){ vec3 b=vec3(0.,.4,0.)*o; return turnX(p-b,aP.w)+b; } vec3 c=uW[w-1].xyz*o; p=turnX(p-c,aI.x); if(w<3) p=turnY(p,aI.y); return p+c; }`;
const BEGIN = `vec3 transformed=wheel(position,1.); vO=position; vC=vec4(pow(_c.rgb,vec3(2.2)),_c.a); vK=vec3(_k.x,_k.z/255.,_k.w/255.); vP=aP.rgb; vI=aI; if(_k.x>2.5&&_k.x<3.5&&mod(floor(aI.z/16.+.01),2.)<.5) transformed=vec3(0.,.6,0.);`;
const FRAG = `varying vec4 vC,vI; varying vec3 vK,vP,vO; uniform sampler2D uPlates,uBoards; uniform float uNight,uBand,uCabin; float cPaint,cGloss; vec3 cGlow;
  float cHash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float cNoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(cHash(i),cHash(i+vec2(1,0)),f.x),mix(cHash(i+vec2(0,1)),cHash(i+1.),f.x),f.y); }
  bool bit(float b){ return mod(floor(floor(vI.z+.5)/b),2.)>.5; }`;
const COLOR = `{ vec4 t=texture2D(map,vMapUv); int k=int(vK.x+.5); cPaint=clamp((1.-t.a)*1.645,0.,1.); float no=floor(vI.w+.5); cGlow=vec3(0.); cGloss=0.;
  vec3 tint=uBand>0.&&vP.b>.6&&vO.y<uBand?vec3(.02,.11,.38):vP; vec3 c=t.rgb*vC.rgb; if(uBand>0.&&k==1&&vP.b>.6&&abs(vO.y-uBand)<.018) tint=vec3(.75);
  c*=mix(vec3(1.),tint,cPaint); float grey=dot(c,vec3(.333));
  if(k==2&&cPaint<.5){ cGloss=1.; bool front=vO.z>0.; vec3 e=c/max(max(c.r,max(c.g,c.b)),.02); float lum=smoothstep(.04,.5,max(c.r,max(c.g,c.b)));
    if(e.g>.62){ if(front){ c*=.72+.28*sin(vO.x*190.)*sin(vO.y*70.); if(bit(1.)) cGlow=vec3(1.,.9,.74)*9.*lum*lum; } }
    else if(e.g>.27){ if(front&&bit(1.)) cGlow=vec3(1.,.42,.05)*.25; if(bit(vO.x>0.?4.:8.)) cGlow=vec3(1.,.36,.02)*6.*lum; }
    else { c*=.75+.25*sin(vO.y*260.)*sin(vO.x*200.); if(bit(1.)) cGlow=vec3(1.,.035,.015)*1.1*lum; if(bit(2.)) cGlow=vec3(1.,.04,.02)*6.*lum; } }
  if(k==4){ float n=mod(no,64.); c=texture2D(uPlates,(vec2(mod(n,4.),15.-floor(n/4.))+vMapUv)/vec2(4.,16.)).rgb*.82; cGlow=c*uNight*.12; }
  if(k==5){ c=texture2D(uBoards,vec2(vMapUv.x,(7.-mod(no,8.)+vMapUv.y)/8.)).rgb; cGlow=c*mix(.7,1.6,uNight); }
  if(k==7) cGlow=c*uCabin*uNight*float(bit(16.))*vec3(1.,.93,.8)*3.;
  if(k==8){ float s=smoothstep(.35,.0,vO.y-1.2)*step(.35,fract(vO.z/.82)); cGlow=vec3(.85,.72,.5)*uCabin*uNight*float(bit(16.))*(.5-.38*s)*(vO.z>3.7?.3:1.); }
  // Road dust: thick along the sills and behind the wheels, a film on everything flat; some cars were washed yesterday
  float grime=.15+.85*cHash(vec2(no,3.1)), h=vO.y+.22*(cNoise(vO.zy*vec2(2.3,5.)+no)-.5)+.06*cNoise(vO.zy*23.), d=0.; if(vK.y<2.&&k!=2&&k!=5&&k!=7&&k!=3){ d=smoothstep(.78,.22,h)*grime*.62+.05*grime; d+=.1*grime*cNoise(vO.zx*7.+no); if(vO.y>1.35) d*=.4; if(k==4) d*=.4; }
  c=mix(c,vec3(.17,.145,.115),clamp(d,0.,.8)); cGloss=max(cGloss,cPaint)*(1.-clamp(d*1.5,0.,.85)); diffuseColor.rgb=c; }`;
function material(u, glass) {
  const m = new T.MeshPhysicalMaterial({ map: u.map, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .045, side: T.DoubleSide, envMapIntensity: 1.15, ...(glass ? { transparent: true, depthWrite: false, forceSinglePass: true } : {}) });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u.own);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=wheel(normal,0.);').replace('#include <begin_vertex>', BEGIN);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <map_fragment>', COLOR + (glass ? ' diffuseColor.a=vC.a;' : ''))
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=${glass ? '.04' : 'mix(vC.a,.85,clamp(.9-cGloss,0.,1.)*cPaint*.6)'};`).replace('#include <metalnessmap_fragment>', `float metalnessFactor=${glass ? '0.' : 'cPaint>.5?.22*step(dot(vP,vec3(.333)),.72):vK.y'};`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=cGlow;').replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n material.clearcoat=${glass ? '0.' : 'cGloss'};`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vK.z; reflectedLight.indirectSpecular*=vK.z*vK.z; clearcoatSpecularIndirect*=mix(.35,1.,vK.z);');
    // Glass keeps its reflections at full strength however clear it is
    if (glass) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ vec3 sp=totalSpecular; if(!gl_FrontFacing) sp*=.3; float a=diffuseColor.a, r=clamp(max(sp.r,max(sp.g,sp.b))*.8,0.,1.), b=1.-(1.-a)*(1.-r); outgoingLight=(totalDiffuse*a+sp)/max(b,.02); diffuseColor.a=b; }\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'car' + (glass ? 'G' : ''); return m;
}

/* ---------- models: loaded once, shared ---------- */
let bodies = null;
// got(i, body) is called as each arrives: the ones seen most often first, two at a time
const load = got => bodies ||= (async () => {
  await cover; const out = [], row = MODELS.map((m, i) => i).sort((a, b) => MODELS[b].go + MODELS[b].st - MODELS[a].go - MODELS[a].st), one = async () => { for (let i; (i = row.shift()) !== undefined;) try { got(i, out[i] = await body(MODELS[i], i)); } catch (e) { console.error('car', MODELS[i].n, e); } };
  await Promise.all(Array.from({ length: PATIENT ? 6 : 2 }, one)); return out;
})();
let pics = null;
async function body(m, i) {
  const L = new GLTFLoader(), base = new URL('../models/', import.meta.url).href, { pl, bo } = pics ||= { pl: { value: plates() }, bo: { value: boards() } };
    const g = await L.parseAsync(await packed(`${base}car-${m.n}.bin`), base), x = g.scene.userData, B = { x, geo: {} }; let map = null;
    for (const o of g.scene.children) { map ||= o.material.map; const a = o.geometry, p = a.attributes.position, f = new Float32Array(p.count * 3), k = o.scale.x; for (let j = 0; j < p.count; j++) { f[j * 3] = p.getX(j) * k; f[j * 3 + 1] = p.getY(j) * k; f[j * 3 + 2] = p.getZ(j) * k; } a.setAttribute('position', new T.BufferAttribute(f, 3)); B.geo[o.name] = a; }
    map.anisotropy = 8; const own = { uW: { value: x.wheels.map(w => new T.Vector4(...w, 0)) }, uPlates: pl, uBoards: bo, uNight: shared.uNight, uBand: { value: i === MINI ? 1.02 : 0 }, uCabin: { value: i === BUS ? 1 : 0 } };
    B.mat = material({ map, own }, false); B.glass = material({ map, own }, true); return B;
}
const NCAP = 16, MCAP = 90, FCAP = 180, V3 = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), Q = new T.Quaternion(), EU = new T.Euler(0, 0, 0, 'YXZ'), MX = new T.Matrix4(), MY = new T.Matrix4(), near = (a, b) => a.d - b.d;

// How fast one drives round a bend: by the sharpest turning over some 10 m of the street
const bend = e => { if (e.vb === undefined) { let m = 0; for (let j = 1; j < e.k - 1; j++) { let a = 0, l = 0; for (let i = j; i < e.k - 1 && l < 10; i++) { a += wrap(Math.atan2(e.P[2 * i + 2] - e.P[2 * i], e.P[2 * i + 3] - e.P[2 * i + 1]) - Math.atan2(e.P[2 * i] - e.P[2 * i - 2], e.P[2 * i + 1] - e.P[2 * i - 1])); l += e.S[i + 1] - e.S[i]; } m = Math.max(m, Math.abs(a) / Math.max(10, l)); } e.vb = Math.max(4, Math.sqrt(2.8 / Math.max(m, .004))); } return e.vb; };
const SHORT = 14; // streets shorter than this belong to the junction
export class Cars {
  constructor(scene, street) {
    this.street = street; this.list = []; this.parked = []; this.all = []; this.R = rand(4); this.density = 1; this.level = LOD.high; this.group = new T.Group(); this.group.userData.rings = 7; scene.add(this.group); this.honked = null;
    this.extras(); this.sets = []; const all = load((i, B) => this.dress(i, B)); this.ready = PATIENT ? all : Promise.resolve();
  }
  quality(l) { this.level = LOD[l] || LOD.high; }
  dress(k, B) {
    const mesh = (g, m, n, share) => { const i = new T.InstancedMesh(g, m, n); i.frustumCulled = false; i.count = 0; i.receiveShadow = true; if (share) { i.instanceMatrix = share.instanceMatrix; g.setAttribute('aI', share.geometry.attributes.aI); g.setAttribute('aP', share.geometry.attributes.aP); } else { i.instanceMatrix.setUsage(T.DynamicDrawUsage); for (const [k, s] of [['aI', 4], ['aP', 4]]) { const a = new T.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } } this.group.add(i); return i; };
    { const G = B.geo, n = mesh(G.near, B.mat, NCAP), m = mesh(G.mid, B.mat, MCAP), f = mesh(G.far, B.mat, FCAP); n.castShadow = m.castShadow = true; const gl = G.glass ? mesh(G.glass, B.glass, NCAP, n) : null; if (gl) gl.renderOrder = 2; this.sets[k] = { x: B.x, lod: [n, m, f], gl, n: [0, 0, 0] }; }
  }
  // Soft shadow under the sills, taxi signs, light on the road, glow round the lamps
  extras() {
    const flat = (map, o, n) => { const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, ...o }), n); m.frustumCulled = false; m.count = 0; this.group.add(m); return m; };
    const under = canvas(64, 128, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = (v, e) => { const t = clamp((1 - Math.abs(v * 2 - 1)) / e, 0, 1); return t * t * (3 - 2 * t); }; d.data[(y * w + x) * 4 + 3] = 255 * f((x + .5) / w, .42) * f((y + .5) / h, .2); } g.putImageData(d, 0, 0); });
    this.under = flat(under, { color: 0x000000, opacity: .72, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }, FCAP); this.under.renderOrder = 1;
    const beam = canvas(64, 128, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const z = 1 - (y + .5) / h, u = ((x + .5) / w * 2 - 1) / (.32 + .68 * z), l = Math.exp(-((Math.abs(u) - .32) ** 2) * 9) * Math.max(0, 1 - z) ** 1.6 * clamp(z * 9, 0, 1) * clamp((1 - Math.abs(u)) * 3, 0, 1), i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255 * l; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }); beam.colorSpace = T.NoColorSpace;
    this.beam = flat(beam, { blending: T.AdditiveBlending, color: new T.Color(.13, .10, .062), polygonOffsetFactor: -6, polygonOffsetUnits: -12, fog: false }, 60); this.beam.renderOrder = 3;
    const sg = new T.BoxGeometry(.52, .13, .16), sm = new T.MeshStandardMaterial({ roughness: .4, emissive: 0xffffff, emissiveIntensity: .15, map: canvas(128, 32, (g, w, h) => { g.fillStyle = '#f5b400'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let i = 0; i < 32; i++) g.fillRect(i * 8 - (i & 1 ? 0 : 0), i % 2 ? 0 : 26, 4, 5); g.font = '700 22px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', w / 2, h / 2 + 1); }) }); sm.emissiveMap = sm.map; this.sign = new T.InstancedMesh(sg, sm, 40); this.sign.frustumCulled = false; this.sign.count = 0; this.sign.castShadow = true; this.group.add(this.sign);
    const N = 400, g = this.glow = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aC', new T.BufferAttribute(new Float32Array(N * 4), 4)); this.glows = 0; this.gN = N;
    const pts = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uH: { value: 600 } }, vertexShader: 'attribute vec4 aC; varying vec3 vC; uniform float uH; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); float d=-m.z; vC=aC.rgb*exp(-d*.004); m.z+=.25; gl_Position=projectionMatrix*m; gl_PointSize=clamp(aC.w*projectionMatrix[1][1]*uH*.5/max(d,1.),2.5,uH*.4); }',
      fragmentShader: `varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float a=(1.-r)*(1.-r); gl_FragColor=vec4(vC*(a*a*.7+a*.12),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` })); pts.frustumCulled = false; pts.renderOrder = 4; const sz = new T.Vector2(); pts.onBeforeRender = (r, s, c, _, m) => { const t = r.getRenderTarget(); m.uniforms.uH.value = t ? t.height : r.getDrawingBufferSize(sz).y; }; this.group.add(pts);
  }
  car(k, o) { const r = this.R(), r2 = this.R(), c = { k, col: paintOf(k, r, r2), seed: this.R(), no: this.R() * 1024 | 0, taxi: isTaxi(k, r, r2), spin: 0, st: 0, pt: 0, acc: 0, br: false, bl: 0, near: null, d: 0, tilt: 0, ...o }; if (c.taxi) c.col = WHITE; return c; }
  // Streets within two tiles, long wide ones counting most: they carry the traffic. Made anew when the rider enters another tile.
  streets(p) {
    const ti = Math.floor((p.x - W.X0) / TS), tj = Math.floor((p.z - W.Z0) / TS), key = tj * W.TX + ti, S = this.near ||= { key: -1, e: [], w: [], sum: 0 }; if (S.key === key) return S; S.key = key; S.e.length = S.w.length = 0; S.sum = 0; const seen = new Set();
    for (let j = tj - 2; j <= tj + 2; j++) for (let i = ti - 2; i <= ti + 2; i++) if (i >= 0 && i < W.TX) for (const e of W.tileEdges[j * W.TX + i] || []) { if (seen.has(e) || e.tu || e.c < 1 || e.c > 6 || e.L < SHORT + 4 || e.c > 4 && W.thru?.(e)) continue; seen.add(e); S.e.push(e); S.w.push(S.sum += e.L * e.w * [0, .8, 1.2, 1, .45, .1, .06][e.c]); } return S;
  }
  spawn(p, far) {
    const S = this.streets(p); if (!S.e.length) return null;
    for (let t = 0; t < 30; t++) {
      const r = this.R() * S.sum; let a = 0, b = S.e.length - 1; while (a < b) { const m = a + b >> 1; if (S.w[m] < r) a = m + 1; else b = m; } const e = S.e[a]; if (e.ow && this.blind(e, 1)) continue; const s = this.R() * e.L; along(e, s, o4); const d = Math.hypot(o4[0] - p.x, o4[1] - p.z); if (d > 290 || d < (far ? 170 : 24) || !far && this.R() > 120 / d || this.list.some(c => c.e === e && Math.abs(c.s - s) < (e.w > 11 ? 8 : 14)) || this.list.some(c => c.e !== e && Math.hypot(c.x - o4[0], c.z - o4[1]) < 11)) continue;
      let k = pick(this.R(), 'go', this.sets); if (k === BUS && e.c > 4) k = MINI; return this.car(k, { e, s, dir: e.ow ? 1 : this.R() < .5 ? 1 : -1, v: 6, x: o4[0], z: o4[1], y: 0, a: null, honk: 0, nx: null });
    } return null;
  }
  // Does this street lead nowhere for cars?
  blind(e, d) { const k = d > 0 ? 'bf' : 'bb'; if (e[k] === undefined) e[k] = e.L < 60 && !W.nodeEdges[d > 0 ? e.b : e.a].some(q => q !== e && q.c > 0 && q.c < 7 && !(q.ow && q.a !== (d > 0 ? e.b : e.a)) && !(q.c > 4 && W.thru?.(q))); return e[k]; }
  // Where to go at the end of this street: mostly straight on, sometimes round the corner
  next(c) { const n = c.dir > 0 ? c.e.b : c.e.a; along(c.e, c.dir > 0 ? c.e.L : 0, o4); const hx = o4[2] * c.dir, hz = o4[3] * c.dir; let best = null, bs = -9; for (const q of W.nodeEdges[n]) { if (q === c.e || q.c > 6 || q.c < 1 || c.k === BUS && q.c > 4 || q.c > 4 && W.thru?.(q)) continue; const d = q.a === n ? 1 : -1; if (q.ow && d < 0 || this.blind(q, d)) continue; along(q, d > 0 ? 0 : q.L, o4); const f = (o4[2] * hx + o4[3] * hz) * d; if (f < -.6) continue; const s = f * 1.3 - q.c * .1 + this.R() * 1.1; if (s > bs) { bs = s; best = [q, d, f < .82 ? Math.sign((hz * o4[2] - hx * o4[3]) * d) : 0]; } } return best; }
  update(dt, t, p, me) {
    const want = Math.round(this.level.cars * this.density), L = this.list, was = this.was ||= { x: p.x, z: p.z }; if (Math.hypot(p.x - was.x, p.z - was.z) > 70) L.length = 0; was.x = p.x; was.z = p.z; /* landed somewhere else: fill the streets there at once */ for (let i = L.length - 1; i >= 0; i--) { const c = L[i], d = Math.hypot(c.x - p.x, c.z - p.z); if (d > 310 || (c.dead || c.idle > 14) && (d > (c.dead ? 60 : 110) || d > 12 && (c.x - p.x) * this.fx + (c.z - p.z) * this.fz < 0)) L.splice(i, 1); } if (L.length < 5) this.fill = 60; const first = this.fill-- > 0, t0 = performance.now(); for (let i = 0; i < (first ? 60 : 2) && L.length < want && (i < 2 || performance.now() - t0 < 2.5); i++) { const c = this.spawn(p, !first); if (c) L.push(c); } if (L.length > want) L.length = want;
    const ph = this.street?.now || { ew: 2, ns: 0 }; this.honked = null; this.t = t; this.fx = Math.sin(me.a || 0); this.fz = Math.cos(me.a || 0);
    // Who is on the road on foot; who holds which junction
    const F = this.afoot ||= []; F.length = 0; if (this.folk) for (const q of this.folk) if (q.mode === 'over' || q.onroad) F.push(q);
    this.stamp = (this.stamp || 0) + 1; for (const c of L) { const H = c.has ||= []; for (let i = H.length - 1; i >= 0; i--) { const h = H[i]; h.t = c.v < .2 ? h.t + dt : 0; if (h.t > 20 || !this.keeps(c, h)) H.splice(i, 1); else { if (h.k.f !== this.stamp) { h.k.f = this.stamp; h.k.h.length = 0; } h.k.h.push(h); } } }
    for (const c of L) { const N = c.e && W.nodeEdges[c.dir > 0 ? c.e.b : c.e.a].k; if (N && N.f !== this.stamp) { N.f = this.stamp; N.h.length = 0; } }
    for (const c of L) {
      const top = [0, 15, 13, 12, 10, 7, 7][c.e.c] * (.8 + c.seed * .35) * (c.k === BUS ? .75 : c.k === TRUCK ? .85 : 1); let go = Math.min(top, bend(c.e)); const rest = c.dir > 0 ? c.e.L - c.s : c.s, hx = Math.sin(c.a || 0), hz = Math.cos(c.a || 0), len = MODELS[c.k].L;
      const wide = MODELS[c.k].w; let halt = 0; c.by = null;
      for (const q of L) { if (q === c) continue; const dx = q.x - c.x, dz = q.z - c.z; if (q.e === c.e && q.dir === c.dir && Math.abs((q.u || 0) - (c.u || 0)) < wide + MODELS[q.k].w) { const f = (q.s - c.s) * c.dir; /* round a bend he is not straight ahead */ if (f > 0 && f < 30) { const g = Math.max(0, (f - (len + MODELS[q.k].L) / 2 - 1.6) * .9); if (g < go) { go = g; if (g < .4) c.by = q; } } } if (dx > 26 || dx < -26 || dz > 26 || dz < -26) continue; const f = dx * hx + dz * hz; if (f <= 0 || f > 26) continue; const l = Math.abs(dx * hz - dz * hx), k = Math.sin(q.a) * hx + Math.cos(q.a) * hz, m = MODELS[q.k], s = Math.sqrt(Math.max(0, 1 - k * k)); if (k < -.3 || l > wide + m.w * Math.abs(k) + m.L / 2 * s + .1 || Math.abs((q.y || 0) - (c.y || 0)) > 3 || q.by === c && (q.wait || 0) > (k < .7 ? 1.5 : 3) && c.seed > q.seed) continue;
        const g = Math.max(0, (f - len / 2 - m.L / 2 * Math.abs(k) - m.w * s - 1.6) * .9); if (g < go) { go = g; if (g < .4) c.by = q; } }
      // Two streets into one: like a zip, behind whoever is nearer to the place where they join
      c.re = rest; if (c.nx && rest < 30) { const to = c.nx[0], n = to.ow ? Math.max(1, Math.min(4, Math.floor(to.w / 3.1))) : 1; for (const q of L) { if (q === c || q.e === c.e) continue; let gap; if (q.nx?.[0] === to && q.nx[1] === c.nx[1] && q.re < 18 && (q.re < rest || q.re === rest && q.seed < c.seed)) gap = rest - q.re; else if (q.e === to && q.dir === c.nx[1]) gap = rest + (q.dir > 0 ? q.s : to.L - q.s); else continue; if (gap > 20 || n > 1 && Math.floor(c.seed * n) !== Math.floor(q.seed * n)) continue; const g = Math.max(0, (gap - (len + MODELS[q.k].L) / 2 - 1.4) * .9); if (g < go && q.by !== c) { go = g; if (g < .4) c.by = q; } } }
      for (const q of F) { const dx = q.x - c.x, dz = q.z - c.z, f = dx * hx + dz * hz; if (f > len / 2 - .4 /* not who already passes at his side */ && f < 24 && Math.abs(dx * hz - dz * hx) < wide + 1.1 && Math.abs(q.y - c.y) < 3) { go = Math.min(go, Math.max(0, (f - len / 2 - 1.8) * .8)); halt = 1; } }
      { const dx = me.x - c.x, dz = me.z - c.z, f = dx * hx + dz * hz, l = Math.abs(dx * hz - dz * hx); if (me.on && f > 0 && f < 20 && l < wide + 1 && Math.abs(me.y - c.y) < 3) { halt = 1; go = Math.min(go, Math.max(0, (f - len / 2 - 2.2) * .8)); if (go < 1 && c.v < 2 && me.v < 1) { c.honk += dt; if (c.honk > 2.5) { c.honk = -6 - c.seed * 8; this.honked = c; } } } }
      if (rest < 30 && rest > len / 2 + 1.5 && !c.has.some(h => h.k.n.has(c.dir > 0 ? c.e.b : c.e.a))) { c.red = 0; const sg = W.sig.get(tileOf(c.x + hx * rest, c.z + hz * rest)); if (sg) { const ex = c.x + hx * rest, ez = c.z + hz * rest; if (sg.some(s => Math.hypot(s[0] - ex, s[1] - ez) < 13)) { const p = Math.abs(hx) > Math.abs(hz) ? ph.ew : ph.ns; if (p === 0 || p === 1 && rest > len / 2 + 5 + c.v * c.v / 12) { go = Math.min(go, Math.max(0, (rest - 5 - len / 2) * .7)); halt = 1; c.red = 1; } else c.red = 0; } } } else c.red = 0;
      if (rest < 32 && !c.nx) c.nx = this.next(c); if (c.nx?.[2] && rest < 14) go = Math.min(go, 5.5); if (!c.nx && rest < 20) { go = Math.min(go, Math.max(0, rest - len / 2 - 1)); if (c.v < .3) c.dead = 1; /* a dead end: he parks there and is gone once nobody looks */ }
      if (c.nx && !c.red && rest < 4 + len / 2 + c.v * c.v / 9) { if (!this.enter(c, hx, hz, rest, len)) go = Math.min(go, Math.max(0, (rest - len / 2 - 2.5) * .8)); }
           // slow down before a corner, tell the others in time
      if (c.nx) { c.bl = c.nx[2]; c.off = 1.3; } else if ((c.off -= dt) < 0) c.bl = 0;
      const v0 = c.v; c.v += Math.max(-9 * dt, Math.min(2.4 * dt, go - c.v)); if (dt > 0) c.acc += ((c.v - v0) / dt - c.acc) * Math.min(1, dt * 7); c.s += c.v * dt * c.dir;
      if (c.s < 0 || c.s > c.e.L) { const over = c.s < 0 ? -c.s : c.s - c.e.L, n = c.nx || this.next(c); if (!n) { c.dead = 1; continue; } c.nx = null; c.e = n[0]; c.dir = n[1]; c.s = c.dir > 0 ? Math.min(over, c.e.L) : Math.max(0, c.e.L - over); }
      along(c.e, c.s, o4); const half = MODELS[c.k].w, room = kerbs(c.e) ? kerbAt(c.e) - 1.45 - half : 9, off = c.u = lane(c, half, room), x = o4[0] - o4[3] * off * c.dir, z = o4[1] + o4[2] * off * c.dir, a = Math.atan2(o4[2] * c.dir, o4[3] * c.dir), y = edgeY(c.e, c.s, x, z);
      if (c.a === null) { c.a = a; c.x = x; c.z = z; c.y = y; } const k = Math.min(1, dt * Math.max(1.5, c.v * .55)); c.x += (x - c.x) * Math.min(1, k * 1.6); c.z += (z - c.z) * Math.min(1, k * 1.6); const da = wrap(a - c.a) * k; c.a += da; c.y += ((c.e.br ? y : W.h(c.x, c.z)) - c.y) * Math.min(1, dt * 12);
      // Front wheels follow the curve being driven, the nose dips under braking, brake lamps come on when slowing or waiting
      if (dt > 0) { const w = clamp(Math.atan(len * .58 * da / dt / Math.max(c.v, 1.5)), -.6, .6); c.st += (w - c.st) * Math.min(1, dt * 6); c.spin = (c.spin + c.v * dt / (this.sets[c.k]?.x.wheels[0][1] || .32)) % 6.2832; c.pt += (clamp(-c.acc * .0065, -.018, .034) - c.pt) * Math.min(1, dt * 5); }
      c.br = c.acc < -1 || c.v < .35 && go < .5; c.wait = c.v < .3 ? (c.wait || 0) + dt : 0; c.idle = c.v < .3 && !halt ? (c.idle || 0) + dt : c.v > 1 ? 0 : c.idle;
    }
    this.draw(p);
  }
  // Junctions of a few metres that hang together by short pieces of street count as one: { n: nodes, h: who holds it now }
  cross(n) {
    const N = W.nodeEdges[n]; if (N.k) return N.k; const k = { n: new Set([n]), h: [], f: 0, arms: 0 }, Q = [n]; for (let i = 0; i < Q.length && Q.length < 14; i++) for (const e of W.nodeEdges[Q[i]]) if (e.c > 0 && e.c < 7 && e.L < SHORT) for (const m of [e.a, e.b]) if (!k.n.has(m) && !W.nodeEdges[m].k) { k.n.add(m); Q.push(m); }
    for (const m of k.n) { W.nodeEdges[m].k = k; for (const e of W.nodeEdges[m]) if (e.c > 0 && e.c < 7 && !(k.n.has(e.a) && k.n.has(e.b))) k.arms++; } return k;
  }
  // Still needed? Until the tail is out of it
  keeps(c, h) { const e = c.e, k = h.k, a = c.dir > 0 ? e.a : e.b, b = c.dir > 0 ? e.b : e.a; if (e.L < SHORT && k.n.has(a) && k.n.has(b)) return true; if (e !== h.e && k.n.has(a)) return (c.dir > 0 ? c.s : e.L - c.s) < MODELS[c.k].L / 2 + 2.5; return e === h.e; }
  /* A junction is taken before it is entered: together with those ahead from the same street and those coming straight across from the other side, and only if there is room behind it. */
  enter(c, hx, hz, rest, len) {
    const k = this.cross(c.dir > 0 ? c.e.b : c.e.a); if (k.arms < 3 || c.has.some(h => h.k === k)) return true; const turn = c.nx[2], [q, d] = c.nx, late = rest < len / 2 + .5 && c.v > 3; if (!late && k.ask && k.ask !== c && k.ask.e !== c.e && this.stamp - k.askAt < 3) return false; // somebody from the side has stood there long: he is let in
    if (!late) for (const h of k.h) { if (h.c === c || (c.wait || 0) > 7 + c.seed * 5 && (h.c.v < .2 || Math.hypot(h.c.x - c.x, h.c.z - c.z) > 13) /* he has waited long enough and nobody is really coming */ || h.hx * hx + h.hz * hz < -.7 && !h.turn && !turn) continue; if (h.e === c.e || h.hx * hx + h.hz * hz > .9) { const f = (h.c.x - c.x) * hx + (h.c.z - c.z) * hz, side = Math.abs((h.c.x - c.x) * hz - (h.c.z - c.z) * hx); if (f > (len + MODELS[h.c.k].L) / 2 + 1 || !turn && !h.turn && side > 2.3 && q.w >= c.e.w - 1) continue; } if ((c.wait || 0) > 6 && c.e.c > 4 /* never into a ring or between main streets, that would lock them */ && (!k.ask || k.ask === c || this.stamp - k.askAt > 2)) { k.ask = c; k.askAt = this.stamp; } return false; }
    along(q, d > 0 ? 0 : q.L, o4); const ax = o4[2] * d, az = o4[3] * d, x = o4[0], z = o4[1]; if (!late && (c.wait || 0) < 12) for (const o of this.list) { if (o === c || o.v > 1.5) continue; const dx = o.x - x, dz = o.z - z, f = dx * ax + dz * az; if (f > -1 && f < len + MODELS[o.k].L / 2 + 2 && Math.abs(dx * az - dz * ax) < q.w / 2 + .5 && Math.sin(o.a) * ax + Math.cos(o.a) * az > .6 && (dz * ax - dx * az > 0 || q.ow)) return false; }
    const h = { c, k, e: c.e, hx, hz, turn, t: 0 }; c.has.push(h); k.h.push(h); return true;
  }
  // Cars at the kerb: the same ones every time you pass, in rows with gaps, fuller in some streets than in others
  park(p) {
    const out = [], seen = new Set(), ti = Math.floor((p.x - W.X0) / TS), tj = Math.floor((p.z - W.Z0) / TS), R = this.R;
    for (let j = tj - 1; j <= tj + 1; j++) for (let i = ti - 1; i <= ti + 1; i++) for (const e of W.tileEdges[j * W.TX + i] || []) {
      if (!kerbs(e) || seen.has(e)) continue; seen.add(e);
      for (const sd of e.ow || e.w < 8 ? [1] : [1, -1]) {
        const r = this.R = rand(e.i * 7 + sd), full = clamp((e.full || .25 + r() * .75) * this.density, 0, .92), u = kerbAt(e) * sd; let s = 10 + r() * 5, row = r() < full;
        while (s < e.L - 11) { const k = pick(r(), 'st'), m = MODELS[k]; row = r() < .8 ? row : r() < full; if (!row) { s += 5.2; continue; } s += m.L / 2; along(e, s, o4); const q = u + (r() - .5) * .22 - Math.max(0, m.w - .95) * sd, x = o4[0] - o4[3] * q, z = o4[1] + o4[2] * q, back = r() < .06 ? -1 : 1, c = this.car(k, { x, z, a: Math.atan2(o4[2] * sd * back, o4[3] * sd * back) + (r() - .5) * .07 }); c.d = Math.hypot(x - p.x, z - p.z); s += m.L / 2 + .55 + r() * r() * 2.2; if (c.d < 210 && s < e.L - 8 && !W.docks.some(d => d.e === e && Math.abs(d.s - s + m.L / 2) < 6.5 && Math.abs(d.x - x) + Math.abs(d.z - z) < 9) && !out.some(o => touch(o, c)) && !W.house?.(x + o4[3] * m.w * sd, z - o4[2] * m.w * sd) && !W.house?.(x, z) && !W.house?.(x - o4[3] * m.w * sd, z + o4[2] * m.w * sd)) { c.no = r() * 1024 | 0; c.spin = r() * 6; c.st = r() < .3 ? (r() - .5) * .9 : 0; c.hz = r() < .012; out.push(c); } }
      }
    }
    // marked car parks: W.lots = [{ x, z, a, s }], s a number of its own so that the same car always stands there
    for (const q of [...W.lots || [], ...W.bayCars?.(p) || []]) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 210) continue; const r = this.R = rand(q.s), k0 = pick(r(), 'st'), c = this.car(q.k ?? k0, { x: q.x, z: q.z, a: q.a }); c.d = d; if (MODELS[c.k].L > 5.4 && q.k === undefined) continue; c.no = r() * 1024 | 0; c.spin = r() * 6; c.st = r() < .3 ? (r() - .5) * .9 : 0; out.push(c); }
    this.R = R; out.sort(near); if (out.length > this.level.parked) out.length = this.level.parked; for (const c of out) { c.y = W.h(c.x, c.z); c.tilt = this.slope(c); } this.parked = out;
  }
  slope(c) { const h = MODELS[c.k].L * .3, e = c.e; if (e?.br) { const a = clamp(c.s - h, 0, e.L), b = clamp(c.s + h, 0, e.L), want = -Math.atan2(deckY(e, b) - deckY(e, a), b - a || 1) * c.dir; return c.tilt + (want - c.tilt) * .2; } const sx = Math.sin(c.a) * h, sz = Math.cos(c.a) * h; return -Math.atan2(W.h(c.x + sx, c.z + sz) - W.h(c.x - sx, c.z - sz), 2 * h); }
  begin() { for (const s of this.sets) if (s) s.n[0] = s.n[1] = s.n[2] = 0; this.under.count = this.beam.count = this.sign.count = this.glows = 0; }
  // One car into the lists: level 0 near, 1 mid, 2 far
  put(c, l, lights, p) {
    const s = this.sets[c.k]; if (!s) return; const m = s.lod[l], i = s.n[l]; if (i >= m.instanceMatrix.count) return; s.n[l]++; const g = m.geometry.attributes, x = s.x;
    Q.setFromEuler(EU.set(c.tilt, c.a, 0)); MX.compose(V3.set(c.x, c.y + .015, c.z), Q, ONE); m.setMatrixAt(i, MX); g.aI.setXYZW(i, c.spin, c.st, lights, c.no); g.aP.setXYZW(i, c.col.r, c.col.g, c.col.b, c.pt);
    if (c.d < 130 && this.under.count < FCAP) this.under.setMatrixAt(this.under.count++, MY.makeScale(MODELS[c.k].w * 2 + .5, 1, x.L + .45).setPosition(0, .012, 0).premultiply(MX));
    if (c.taxi && this.sign.count < 40 && l < 2) this.sign.setMatrixAt(this.sign.count++, MY.makeTranslation(0, x.H - (c.k ? .02 : .06), -.05).premultiply(MX));
    if (lights & 15) this.shine(c, s, lights, p);
  }
  shine(c, s, L, p) {
    const x = s.x, sn = Math.sin(c.a), cs = Math.cos(c.a), n = clamp(shared.uNight.value * 1.2, .06, 1), f = clamp(((p.x - c.x) * sn + (p.z - c.z) * cs) / Math.max(4, c.d) * 1.15, -1, 1), P = this.glow.attributes;
    if (L & 1 && this.beam.count < 60 && c.d < 140 && shared.uNight.value > .2) this.beam.setMatrixAt(this.beam.count++, MY.makeScale(6.5, 1, 17).setPosition(0, .05, x.L / 2 + 8.2).premultiply(MX));
    const dot = (q, sd, r, g, b, w) => { if (this.glows >= this.gN) return; V3.set(q[0] * sd, q[1], q[2]).applyMatrix4(MX); const i = this.glows++; P.position.setXYZ(i, V3.x, V3.y, V3.z); P.aC.setXYZW(i, r, g, b, w); };
    for (let sd = -1; sd < 2; sd += 2) {
      if (L & 1 && f > .05) dot(x.head, sd, 1.5 * f * f * n, 1.3 * f * f * n, f * f * n, .4 + .7 * f * n); if (L & 3 && f < -.05) { const k = -f * n * (L & 2 ? 1.1 : .4); dot(x.tail, sd, 2 * k, .09 * k, .04 * k, L & 2 ? .65 : .4); }
      if (L & (sd > 0 ? 4 : 8)) { const k = Math.abs(f) * n * 1.6; dot(f > 0 ? x.head : x.tail, sd * 1.04, 2 * k, .75 * k, .05 * k, .55); }
    }
  }
  end() {
    for (const s of this.sets) { if (!s) continue; for (let l = 0; l < 3; l++) { const m = s.lod[l], g = m.geometry.attributes; m.count = s.n[l]; m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.needsUpdate = g.aI.needsUpdate = g.aP.needsUpdate = true; } if (s.gl) { s.gl.count = s.n[0]; s.gl.visible = s.n[0] > 0; } }
    for (const m of [this.under, this.beam, this.sign]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } this.sign.material.emissiveIntensity = .1 + shared.uNight.value * 1.1; const g = this.glow; g.setDrawRange(0, this.glows); g.attributes.position.needsUpdate = g.attributes.aC.needsUpdate = true;
  }
  draw(p) {
    if (!this.sets.length) return; const A = this.all, Q = this.level, lit = shared.uNight.value > .1, t = this.t || 0; A.length = 0; for (const c of this.list) A.push(c); for (const c of this.parked) A.push(c); for (const c of A) c.d = Math.hypot(c.x - p.x, c.z - p.z, (c.y || 0) - (p.y || 0)); A.sort(near); this.begin(); let n = 0, mid = 0;
    for (const c of A) {
      if (c.d > 9 && !seen(c.x, (c.y || 0) + .8, c.z, MODELS[c.k].L / 2 + 1.5)) continue; // behind the rider or behind a house
      const l = c.d < Q.d[0] && n < Q.near ? (n++, 0) : c.d < Q.d[1] && mid < Q.near * 4 ? (mid++, 1) : 2; /* in a full car park not every one of them */ let L = 0; if (c.e) { c.tilt = this.slope(c); const on = (t * 1.45 + c.seed) % 1 < .55; L = 16 | (lit || c.k === BUS ? 1 : 0) | (c.br ? 2 : 0) | (on && c.bl ? c.bl > 0 ? 4 : 8 : 0); } else if (c.hz && (t * 1.45 + c.seed) % 1 < .55) L = 12;
      this.put(c, l, L, p);
    } this.end();
  }
  hit(x, z, r, y) { for (let i = 0, n = this.list.length; i < n + this.parked.length; i++) { const c = i < n ? this.list[i] : this.parked[i - n], dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > 49 || Math.abs(y - c.y) > 2) continue; const s = Math.sin(c.a), k = Math.cos(c.a), f = dx * s + dz * k, l = dx * k - dz * s, m = MODELS[c.k], a = m.L / 2 + r - Math.abs(f), b = m.w + r - Math.abs(l); if (a > 0 && b > 0) return a < b ? { x: s * Math.sign(f) * a, z: k * Math.sign(f) * a, c } : { x: k * Math.sign(l) * b, z: -s * Math.sign(l) * b, c }; } return null; }
}
/* lab: every vehicle near, behind them the mid and far levels. p: { only: 'saab', paint: 0xhex, rows: [0,1,2], gap, turn, lights } */
export async function lab({ scene, p }) {
  const C = new Cars(scene, null); await C.ready; const ks = MODELS.map((m, i) => i).filter(i => !p.only || p.only.split(',').includes(MODELS[i].n)), cars = [];
  (p.rows || [0, 1, 2]).forEach((l, row) => { let x = 0; for (const k of ks) { const w = MODELS[k].w; x += w; const c = C.car(k, { x, z: (p.rows ? 0 : -row * 13), y: 0, a: p.turn || 0, st: p.steer ?? .35 * (k % 3 - 1), no: k * 37 + 5, l }); if (p.paint) c.col = new T.Color(p.paint); cars.push(c); x += w + (p.gap || .9); } });
  return (t, s) => { C.begin(); const e = { x: s.cam[0], y: s.cam[1], z: s.cam[2] }; for (const c of cars) { c.d = Math.hypot(c.x - e.x, c.y - e.y, c.z - e.z); C.put(c, c.l, s.lights ?? (shared.uNight.value > .1 ? 17 : 16), e); } C.end(); };
}
