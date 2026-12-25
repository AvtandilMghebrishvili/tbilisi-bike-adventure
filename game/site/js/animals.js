// Street dogs with their yellow ear tags, yard cats, pigeons, crows, magpies, gulls, swifts and a few leaves on the wind.
// Bodies, coats and movements come from tools/animals_*.py (models/animal-*). Dogs and cats are instances whose skeleton is read from a texture, birds beat two-jointed wings in the shader.
import { raw } from './unpack.js';
import * as T from '../lib/three.module.js';
import { W, TS, along, nearest, rand, tileOf } from './world.js';
import { shared } from './sky.js';
const PI = Math.PI, TAU = PI * 2, wrap = a => a - TAU * Math.round(a / TAU), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), o4 = [0, 0, 0, 0], NJ = 32;
export const LOD = { low: { dog: 8, cat: 5, cap: [2, 6, 10], d: [6, 22], pig: 14, sky: .5, bd: 14 }, mid: { dog: 11, cat: 7, cap: [3, 8, 14], d: [9, 30], pig: 20, sky: .8, bd: 22 }, high: { dog: 14, cat: 9, cap: [5, 12, 18], d: [13, 40], pig: 24, sky: 1, bd: 30 }, max: { dog: 18, cat: 12, cap: [8, 18, 24], d: [18, 55], pig: 24, sky: 1, bd: 42 } };

// ---------- shaders
const BEAST = lod => `
attribute float aK; attribute vec2 aQ; attribute vec4 aJ, aW, iA, iB, iC; uniform highp sampler2D uAnim; uniform vec3 uLo; uniform float uS; uniform vec3 uNeck; uniform float uCat;
varying vec3 vC; varying vec2 vQ; varying float vK, vAO;
mat3x4 bone(int j,float a,float b,float f){ mat3x4 m; for(int k=0;k<3;k++){ ivec2 c=ivec2(j*3+k,int(a)); vec4 p=texelFetch(uAnim,c,0); m[k]=${lod < 2 ? 'mix(p,texelFetch(uAnim,ivec2(c.x,int(b)),0),f)' : 'p'}; } return m; }
mat3x4 pose(int j){ mat3x4 m=bone(j,iA.x,iA.y,iA.z); if(iB.w>.004) m=m*(1.-iB.w)+bone(j,iB.x,iB.y,iB.z)*iB.w; return m; }
mat3x4 skel;
void rig(){ skel=pose(int(aJ.x+.5))*${lod > 1 ? '1.' : 'aW.x'}; ${lod > 1 ? '' : 'for(int k=1;k<4;k++) if(aW[k]>.004) skel+=pose(int(aJ[k]+.5))*aW[k];'} }
vec3 look(vec3 p,float o){ if(uCat<.5&&aJ.x>5.5&&aJ.x<9.5&&iC.z>.01){ float t=mod(aJ.x,2.)>.5?1.:.38,a=iC.z*t*(1.+.18*sign(p.x)*iC.w),c=cos(a),s=sin(a); vec2 h=vec2(.662,.368)*o,q=p.yz-h; p.yz=h+vec2(q.x*c-q.y*s,q.x*s+q.y*c); } float w=0.; for(int k=0;k<${lod > 1 ? 1 : 4};k++){ float j=aJ[k]; w+=${lod > 1 ? '' : 'aW[k]*'}(j>3.5&&j<9.5?1.:j>2.5&&j<3.5?.45:0.); } if(w<.01) return p; float a=iA.w*w,c=cos(a),s=sin(a); p-=uNeck*o; return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x)+uNeck*o; }
`;
const HERE = 'vec3 transformed=vec4(look(position*uS+uLo,1.),1.)*skel; if(aK>2.5&&iC.y<.5) transformed=vec3(0.,-9.,0.);';
function beast(u, lod) {
  const m = new T.MeshStandardMaterial({ roughness: .9, envMapIntensity: .9 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEAST(lod)).replace('#include <beginnormal_vertex>', 'rig(); vec3 objectNormal=vec4(look(normal,0.),0.)*skel;').replace('#include <begin_vertex>', HERE + ' vC=vec3(uv,iC.x); vQ=aQ; vK=aK; vAO=.42+.58*smoothstep(-.02,.30*uNeck.y/.55,transformed.y)*(.62+.38*objectNormal.y);').replace('#include <uv_vertex>', '');
    s.vertexShader = s.vertexShader.replace('attribute float aK;', 'attribute float aK; attribute vec2 aT;').replace('vC=vec3(uv,iC.x)', 'vC=vec3(aT,iC.x)');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uCoat; uniform sampler2D uHair; uniform float uCat; varying vec3 vC; varying vec2 vQ; varying float vK, vAO; float gloss;')
      .replace('#include <map_fragment>', `vec4 co=texture(uCoat,vC); vec3 cc=co.rgb; gloss=1.-smoothstep(.5,.95,co.a);
        if(vK>.5&&vK<1.5){ float h=texture2D(uHair,vQ).r; if(h<.30) discard; cc*=.80+.34*vQ.y; gloss=0.; }
        else if(vK>1.5&&vK<2.5){ vec2 e=vQ*2.-1.; float r=length(e); if(uCat>.5){ float sl=smoothstep(.13,.19,abs(e.x)+abs(e.y)*.10); cc=mix(vec3(.012),mix(vec3(.42,.46,.13),vec3(.24,.30,.10),r),sl)*smoothstep(.98,.80,r); } else cc=mix(vec3(.010),vec3(.085,.040,.018),smoothstep(.34,.46,r))*smoothstep(1.,.72,r); gloss=1.; }
        else if(vK>2.5){ cc=vec3(.92,.66,.02); vec2 e=abs(vQ-vec2(.5,.30)); if(e.x<.24&&e.y<.12&&fract(vQ.x*9.)<.55) cc*=.22; if(length(vQ-vec2(.5,.62))<.07) cc*=.3; gloss=.5; }
        diffuseColor.rgb*=cc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.92,.16,gloss);')
      .replace('#include <normal_fragment_maps>', lod < 2 ? 'if(vK<1.5){ float g=dot(cc,vec3(.5)); vec3 dp=dFdx(-vViewPosition),dq=dFdy(-vViewPosition); float gx=dFdx(g)/max(.12,g),gy=dFdy(g)/max(.12,g); vec3 R1=cross(dq,normal),R2=cross(normal,dp); float d=dot(dp,R1); normal=normalize(abs(d)*normal-sign(d)*.0016*clamp(vec2(gx,gy),-1.,1.).x*R1-sign(d)*.0016*clamp(gy,-1.,1.)*R2); }' : '')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=vAO; reflectedLight.indirectSpecular*=mix(vAO*vAO,1.,gloss*.7); reflectedLight.directDiffuse*=mix(1.,vAO,.25);
        if(gloss<.5){ float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.); reflectedLight.indirectDiffuse*=1.+rim*.7; reflectedLight.directDiffuse*=1.+rim*.45; }`);
  }; m.customProgramCacheKey = () => 'beast' + lod; return m;
}
function beastShade(u, lod) { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT;\n' + BEAST(lod)).replace('#include <begin_vertex>', 'rig(); ' + HERE + ' if(aK>.5&&aK<1.5) transformed=vec3(0.,-9.,0.);'); }; m.customProgramCacheKey = () => 'beastD' + lod; return m; }

// Birds. In the air iB = beat of the arm, beat of the hand, feet; on the ground iB = peck, head forward, step. iC = tint.
const BIRD = air => `
attribute float aK, aS; attribute vec2 aT; attribute vec4 iB; attribute vec3 iC; uniform vec3 uLo, uH; uniform float uS, uLay; varying vec3 vC, vTint; varying float vUp;
vec3 bp, bn; void bird(){ bp=position*uS+uLo; bn=normal; ${air ? `if(aK>.02){ float s=sign(bp.x),d=abs(bp.x)-uH.x,w=clamp(aK*1.4,0.,1.); if(d>0.){ float a=iB.x*w,b=a+iB.y*w,k=uH.y-uH.x,d1=min(d,k),d2=max(d-k,0.),e=d>k?b:a; float y=bp.y; bp.x=s*(uH.x+cos(a)*d1+cos(b)*d2); bp.y=y+sin(a)*d1+sin(b)*d2; bp.z-=d2*iB.z; float nx=bn.x*s; bn=vec3(s*(nx*cos(e)-bn.y*sin(e)),nx*sin(e)+bn.y*cos(e),bn.z); } }`
  : `if(abs(aS)>.5){ float a=iB.z*aS,h=clamp(1.-bp.y/uH.x,0.,1.); bp.z+=a*h*uH.x; bp.y+=max(0.,-cos(iB.w)*aS)*h*uH.x*.18*step(.01,abs(iB.z)); }
      else { bp.z+=iB.y*aK; float a=iB.x*(.62+.55*aK),c=cos(a),s=sin(a); vec2 q=bp.yz-uH.xy; bp.yz=uH.xy+vec2(q.x*c-q.y*s,q.x*s+q.y*c); bn.yz=vec2(bn.y*c-bn.z*s,bn.y*s+bn.z*c); }`} }
`;
function birdMat(u, air) {
  const m = new T.MeshStandardMaterial({ roughness: .72, envMapIntensity: .9 }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BIRD(air)).replace('#include <beginnormal_vertex>', 'bird(); vec3 objectNormal=bn;').replace('#include <begin_vertex>', 'vec3 transformed=bp; vC=vec3(aT,uLay); vTint=iC; vUp=.72+.28*bn.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uCoat; varying vec3 vC, vTint; varying float vUp;').replace('#include <map_fragment>', 'diffuseColor.rgb*=min(texture(uCoat,vC).rgb*vTint,vec3(.92));').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vUp;');
  }; m.customProgramCacheKey = () => 'bird' + air; return m;
}
function birdShade(u, air) { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BIRD(air)).replace('#include <begin_vertex>', 'bird(); vec3 transformed=bp;'); }; m.customProgramCacheKey = () => 'birdD' + air; return m; }

const inst = (g, mat, shade, cap, at) => { const m = new T.InstancedMesh(g, mat, cap); if (shade) m.customDepthMaterial = shade; m.castShadow = !!shade; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); for (const [k, n] of at) { const b = new T.InstancedBufferAttribute(new Float32Array(cap * n), n); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); } m.userData.cap = cap; return m; };
async function sheets(files, S, n) { // pictures → layers of one array texture; one tall picture may hold them all
  const c = document.createElement('canvas'); c.width = S; c.height = S * n; const x = c.getContext('2d', { willReadFrequently: true }), B = await Promise.all(files.map(async f => createImageBitmap(await (await fetch(f)).blob(), { colorSpaceConversion: 'none' }))); B.forEach((b, i) => { x.drawImage(b, 0, i * S, S, B.length > 1 ? S : S * n); b.close(); });
  const t = new T.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, S, S * n).data.buffer), S, S, n); t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// Swift: a sickle with a cigar in it, 22 triangles; never seen nearer than twenty metres
function swift() {
  const P = [[0, .006, .085], [0, .022, .03], [.02, 0, .03], [0, -.018, .03], [-.02, 0, .03], [0, .004, -.05], [.024, .003, -.095], [-.024, .003, -.095]], K = [0, 0, 0, 0, 0, 0, 0, 0], F = [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [1, 2, 5], [2, 3, 5], [3, 4, 5], [4, 1, 5], [5, 6, 7], [5, 7, 6]]; const add = (s, up) => { const o = P.length; for (const [x, a, b] of [[.012, .04, -.015], [.085, .042, .0], [.15, .008, -.022], [.205, -.052, -.058]]) { P.push([s * x, .012 + up * .001, a], [s * x, .012 + up * .001, b]); K.push(1, 1); } for (let i = 0; i < 3; i++) { const a = o + i * 2, f = [[a, a + 1, a + 3], [a, a + 3, a + 2]]; F.push(...(s * up > 0 ? f : f.map(q => [q[0], q[2], q[1]]))); } }; for (const s of [1, -1]) for (const u of [1, -1]) add(s, u);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3)); g.setIndex(F.flat()); g.computeVertexNormals(); g.setAttribute('aK', new T.Float32BufferAttribute(K, 1)); g.setAttribute('aS', new T.Float32BufferAttribute(K.map(() => 0), 1)); g.setAttribute('aT', new T.Float32BufferAttribute(K.flatMap(() => [.32, .55]), 2)); return g;
}
// Leaf of a plane tree, cut from a small drawing
function leafTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.translate(32, 60); x.fillStyle = '#fff'; x.beginPath(); const L = [[0, 0], [-7, -13], [-26, -12], [-20, -23], [-30, -38], [-14, -34], [-9, -42], [0, -58], [9, -42], [14, -34], [30, -38], [20, -23], [26, -12], [7, -13]]; L.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.fill(); x.strokeStyle = '#b9ae98'; x.lineWidth = 1.6; for (const [a, b] of [[0, -52], [-22, -34], [22, -34], [-19, -14], [19, -14]]) { x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -10); x.lineTo(a, b); x.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

const RESIDENTS = [['dog', 'dog', 44.7981, 41.6978, 1, 1, 'lie'], ['cat', 'cat', 44.80645, 41.6956, 2, 1, 'sit'], ['dog2', 'dog', 44.8113, 41.6878, 4, 3, 'nap'], ['cat2', 'cat', 44.8016, 41.7008, .4, 0, 'loaf']];
const REST = { dog: [['lie', 34], ['nap', 16], ['down', 18], ['sit', 12], ['sitpant', 8], ['stand', 8]], cat: [['sit', 34], ['loaf', 30], ['nap', 18], ['groom', 10], ['stand', 6]] }, LOW = { lie: 1, nap: 1, down: 1, loaf: 1 }, SAT = { sit: 1, sitpant: 1, scratch: 1, groom: 1 };
const FL = { pigeon: 11, crow: 16, magpie: 13 }, AIR = { pigeon: 'pigeonF', crow: 'crowF', magpie: 'magpieF', gull: 'gullF' }, GND = { pigeon: 'pigeonG', crow: 'crowG', magpie: 'magpieG' }, BEAT = { pigeon: 5.6, crow: 3.3, magpie: 6.5, gull: 2.5, swift: 8 };
const pick = (L, r) => { let s = 0; for (const l of L) s += l[1]; r *= s; for (const l of L) if ((r -= l[1]) < 0) return l[0]; return L[0][0]; };

export class Animals {
  /** @param o { sound } an object with one() and wings(), see sound.js */
  constructor(scene, o = {}) { this.o = o; this.list = []; this.flocks = []; this.sky = []; this.sets = {}; this.group = new T.Group(); this.group.name = 'animals'; scene.add(this.group); this.R = rand(77); this.level = LOD.high; this.t = 0; this.density = 1; this.tick = 0; this.ready = this.load(); }
  quality(l) { this.level = LOD[l] || LOD.high; for (const f of this.flocks) f.gone = f.kind === 'pigeon' && f.b.length !== this.level.pig; }
  async load() {
    const base = new URL('../models/animal-', import.meta.url).href, buf = await raw(base + 'kit.bin'), n = new Uint32Array(buf, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n, arr = (C, [o, k]) => new C(buf, at + o, k); this.H = H;
    const [dogs, cats, birds, hair] = await Promise.all([sheets([0, 1, 2, 3, 4, 5].map(i => base + `dog${i}.webp`), 768, 6), sheets([0, 1, 2, 3].map(i => base + `cat${i}.webp`), 768, 4), sheets([base + 'birds.webp'], 512, 7), new T.TextureLoader().loadAsync(base + 'hair.webp')]); hair.flipY = false; hair.anisotropy = 4;
    const geo = (h, beastly) => { const g = new T.BufferGeometry(), P = new T.InterleavedBuffer(arr(Uint16Array, h.P), 4), N = new T.InterleavedBuffer(arr(Int8Array, h.N), 4); g.setAttribute('position', new T.InterleavedBufferAttribute(P, 3, 0, true)); g.setAttribute('aK', new T.InterleavedBufferAttribute(P, 1, 3, !beastly)); g.setAttribute('normal', new T.InterleavedBufferAttribute(N, 3, 0, true)); g.setAttribute('aT', new T.BufferAttribute(arr(Uint16Array, h.U), 2, true)); if (beastly) { g.setAttribute('aQ', new T.BufferAttribute(arr(Uint8Array, h.Q), 2, true)); g.setAttribute('aJ', new T.BufferAttribute(arr(Uint8Array, h.J), 4)); g.setAttribute('aW', new T.BufferAttribute(arr(Uint8Array, h.W), 4, true)); } else g.setAttribute('aS', new T.InterleavedBufferAttribute(N, 1, 3, true)); g.setIndex(new T.BufferAttribute(arr(Uint16Array, h.F), 1)); return g; };
    this.kinds = {}; for (const k of ['dog', 'cat']) {
      const h = H[k], t = new T.DataTexture(arr(Uint16Array, h.m), NJ * 3, h.rows, T.RGBAFormat, T.HalfFloatType); t.needsUpdate = true; const K = this.kinds[k] = { clips: h.clips, coats: h.coats, sets: [] };
      h.lod.forEach((g, l) => { const u = { uAnim: { value: t }, uLo: { value: new T.Vector3(...g.lo) }, uS: { value: g.s }, uNeck: { value: new T.Vector3(...h.neck) }, uCoat: { value: k === 'dog' ? dogs : cats }, uHair: { value: hair }, uCat: { value: k === 'cat' ? 1 : 0 } }; const m = K.sets[l] = inst(geo(g, true), beast(u, l), beastShade(u, l), 24, [['iA', 4], ['iB', 4], ['iC', 4]]); m.onBeforeRender = (r, s, c) => { this.cam = c; }; this.group.add(m); });
    }
    const caps = { pigeonF: 72, pigeonFFar: 72, pigeonG: 72, pigeonGFar: 72 };
    for (const k in H.birds) { const h = H.birds[k], air = k.includes('F') && !k.includes('G'), u = { uLo: { value: new T.Vector3(...h.lo) }, uS: { value: h.s }, uH: { value: new T.Vector3(...h.h) }, uLay: { value: h.layer }, uCoat: { value: birds } }, m = this.sets[k] = inst(geo(h, false), birdMat(u, air), air && k.endsWith('Far') ? null : birdShade(u, air), caps[k] || 24, [['iB', 4], ['iC', 3]]); this.group.add(m); }
    { const u = { uLo: { value: new T.Vector3() }, uS: { value: 1 }, uH: { value: new T.Vector3(.012, .085, .2) }, uLay: { value: 2 }, uCoat: { value: birds } }; this.group.add(this.sets.swift = inst(swift(), birdMat(u, true), null, 40, [['iB', 4], ['iC', 3]])); }
    const lm = new T.MeshStandardMaterial({ map: leafTex(), alphaTest: .5, side: T.DoubleSide, roughness: .85 }), lg = new T.PlaneGeometry(.13, .13, 2, 1).rotateX(-PI / 2); { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.abs(p.getX(i)) * .35); lg.computeVertexNormals(); } this.leaf = new T.InstancedMesh(lg, lm, 34); this.leaf.frustumCulled = false; this.leaf.castShadow = this.leaf.receiveShadow = true; this.leaf.count = 0; this.leaf.visible = false; this.group.add(this.leaf); this.leaves = [];
  }

  // ---------- dogs and cats: who and where
  beast(kind, o) { const R = this.R, K = this.kinds[kind], s = kind === 'dog' ? .9 + R() * .28 : .84 + R() * .16, c = { kind, K, coat: o.coat ?? (R() * K.coats | 0), ear: kind === 'dog' ? [0, 0, .5, 1.3, 1.75, 2.05][R() * 6 | 0] : 0, eq: R() * 2 - 1, tag: kind === 'dog' && R() < .82 ? 1 : 0, h: s, w: s * (.94 + R() * .14), x: 0, y: 0, z: 0, a: R() * TAU, pitch: 0, yaw: 0, clip: '', t: R() * 9, ot: 0, old: '', bl: 0, v: 0, mode: 'rest', hold: 4 + R() * 26, brave: R(), cool: 0, ...o }; this.play(c, o.clip || pick(REST[kind], R())); c.bl = 0; return c; }
  play(c, n) { if (c.clip === n || !c.K.clips[n]) return; c.old = c.clip; c.ot = c.t; c.clip = n; if (!c.K.clips[n].speed || !c.K.clips[c.old]?.speed) c.t = this.R() * c.K.clips[n].dur; else c.t = c.t / c.K.clips[c.old].dur * c.K.clips[n].dur; c.bl = c.old ? 1 : 0; }
  /** the four who are always at home: main.js asks for their places */
  residents() {
    const at = {}; for (const [id, kind, lon, lat, a, coat, clip] of RESIDENTS) { let x = (lon - 44.80144) * 83100, z = (41.69339 - lat) * 111070; if (this.o.ll) [x, z] = this.o.ll(lon, lat); const n = nearest(x, z, 60, e => e.c > 0 && e.c < 10 && !e.tu && !e.br); if (n) { const u = n.e.w / 2 + 1.2; x = n.x - n.dz * n.side * u; z = n.z + n.dx * n.side * u; } const c = this.beast(kind, { id, coat, clip, x, z, a, tag: kind === 'dog' ? 1 : 0, y: W.h(x, z), hold: 1e9, home: 1, h: kind === 'dog' ? 1.05 : .95, w: kind === 'dog' ? 1.05 : .95 }); this.list.push(c); at[id] = [x, z]; } return at;
  }
  free(x, z) { const n = nearest(x, z, 14, e => !e.tu && e.c < 12); return !n || n.d > n.e.w / 2 + .35; }
  inside(x, z) { const t = tileOf(x, z), B = W.b; if (!B || !(t >= 0 && t < W.TX * W.TZ)) return false; for (let i = W.bFirst[t]; i < W.bFirst[t + 1]; i++) { if (B.kind[i] === 8) continue; const c = Math.cos(B.a[i]), s = Math.sin(B.a[i]), u = x - B.x[i], v = z - B.z[i]; if (Math.abs(u * c + v * s) < B.w[i] / 2 + .3 && Math.abs(v * c - u * s) < B.d[i] / 2 + .3) return true; } return false; }
  spawnDogs(p, near, far) {
    const R = this.R; for (let q = 0; q < 10; q++) {
      const a = R() * TAU, d = near + (far - near) * R(), L = W.tileEdges[tileOf(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d)]; if (!L?.length) continue; const e = L[R() * L.length | 0]; if (e.tu || e.br || e.c < 2 || e.c > 11 || e.L < 12) continue; const s = 3 + R() * (e.L - 6), side = R() < .5 ? 1 : -1; along(e, s, o4); const u = e.w / 2 + .9 + R() * 1.3, x = o4[0] - o4[3] * u * side, z = o4[1] + o4[2] * u * side, l = Math.hypot(x - p.x, z - p.z); if (l < near || l > far || this.inside(x, z) || !this.free(x, z)) continue;
      const n = R() < .55 ? 1 : R() < .7 ? 2 : 3, roam = R() < .34; for (let i = 0; i < n; i++) { const b = R() * TAU, rr = i ? 1.2 + R() * 1.4 : 0, X = x + Math.sin(b) * rr, Z = z + Math.cos(b) * rr; if (i && (this.inside(X, Z) || !this.free(X, Z))) continue; const c = this.beast('dog', roam ? { mode: 'roam', e, s: s + i * 1.6, side, dir: side, off: .8 + i * .5 + R() * .4, x: X, z: Z, a: Math.atan2(o4[2] * side, o4[3] * side), clip: 'trot', hold: 6 + R() * 20 } : { e, s, side, x: X, z: Z }); c.y = W.h(c.x, c.z); this.list.push(c); } return;
    }
  }
  spawnCat(p, near, far) { // against the foot of a house, looking out
    const R = this.R, B = W.b; for (let q = 0; q < 14; q++) {
      const a = R() * TAU, d = near + (far - near) * R(), t = tileOf(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d); if (!(t >= 0 && t < W.TX * W.TZ) || W.bFirst[t] === W.bFirst[t + 1]) continue; const i = W.bFirst[t] + (R() * (W.bFirst[t + 1] - W.bFirst[t]) | 0); if (B.kind[i] === 8 || B.mh[i] > 1 || B.nv[i] > 4 && R() < .5) continue;
      const c = Math.cos(B.a[i]), s = Math.sin(B.a[i]), f = R() * 4 | 0, sg = f & 1 ? 1 : -1, w = B.w[i] / 2, h = B.d[i] / 2, k = (R() - .5) * 1.5, u = f < 2 ? sg * (w + .5) : k * w, v = f < 2 ? k * h : sg * (h + .5), x = B.x[i] + u * c - v * s, z = B.z[i] + u * s + v * c, l = Math.hypot(x - p.x, z - p.z); if (l < near || l > far || this.inside(x, z) || !this.free(x, z)) continue; const nx = f < 2 ? sg * c : -sg * s, nz = f < 2 ? sg * s : sg * c, y = W.h(x, z); if (Math.abs(W.h(x + nx * .5, z + nz * .5) - y) > .15) continue;
      this.list.push(this.beast('cat', { x, z, y, nx, nz, a: Math.atan2(nx, nz) + (R() - .5) * 1.5 })); return;
    }
  }
  bark(c, n = 1) { const s = this.o.sound; if (!s?.one || this.t < (this.nextBark || 0)) return; this.nextBark = this.t + .9; try { s.one(['dog1', 'dog2', 'dog3'][(c.coat + n) % 3], .7, { x: c.x, y: .6, z: c.z, ref: 5, rate: 1.18 - (c.h - .9) * .9 }); } catch { /* a silent dog is still a dog */ } }
  /** on its feet: lying and sitting beasts get up in steps */
  up(c) { if (c.clip === 'lie') { if (c.bl <= 0) this.play(c, 'down'); return false; } if (LOW[c.clip] || SAT[c.clip]) { if (c.bl <= 0) this.play(c, 'stand'); return false; } return true; }
  go(c, tx, tz, v, dt) { // walk, trot or run towards a point
    const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz); if (d > .05) { const da = wrap(Math.atan2(dx, dz) - c.a); c.a += clamp(da, -dt * 4.2, dt * 4.2); } v *= clamp(d / 1.2, .15, 1); c.v += (v - c.v) * Math.min(1, dt * (v > c.v ? 2.6 : 5)); const m = c.v * dt, x = c.x + Math.sin(c.a) * m, z = c.z + Math.cos(c.a) * m; if ((c.probe = (c.probe || 0) + 1) % 4 || !this.inside(x + Math.sin(c.a) * .5, z + Math.cos(c.a) * .5)) { c.x = x; c.z = z; } else { c.v = 0; c.stuck = 1; } this.gait(c); return d;
  }
  gait(c) { const k = c.K.clips, v = c.v / c.h; let n; if (c.kind === 'dog') n = v < .25 ? 'stand' : v < 1.45 ? c.nose ? 'sniff' : 'walk' : v < 3.4 ? 'trot' : 'run'; else n = v < .15 ? 'stand' : v < 1.5 ? 'walk' : 'run'; if (n !== c.clip && c.bl <= .2) this.play(c, n); c.rate = k[c.clip].speed ? clamp(v / k[c.clip].speed, .55, 1.7) : 1; }
  live(c, dt, me) {
    const dx = me.x - c.x, dz = me.z - c.z, d = Math.hypot(dx, dz) || 1, fast = Math.abs(me.v), R = this.R; c.rate = 1; c.cool -= dt; c.hold -= dt; if (c.act > 0) c.act -= dt;
    if (c.kind === 'dog') {
      if (me.on && !c.home) {
        if (c.mode !== 'chase' && c.mode !== 'meet' && c.cool < 0 && d < 9 && fast > 2.2 && c.brave > .45) { c.mode = 'chase'; c.act = 5 + R() * 6; c.lane = (R() < .5 ? 1 : -1) * (1.3 + R() * .7); c.nose = 0; }
        else if (c.mode !== 'meet' && c.mode !== 'chase' && c.cool < 0 && d < 7 && fast < .8 && c.brave > .25) { c.mode = 'meet'; c.act = 9 + R() * 12; }
      } else if (me.on && c.home && d < 5 && c.clip !== 'wag' && fast < 1.5) { /* known dogs only lift the head */ }
      if (c.mode === 'chase') {
        if (this.up(c)) { if (c.act > 0 && me.on && d < 26 && !c.stuck) { const s = Math.sin(me.a ?? Math.atan2(dx, dz)), q = Math.cos(me.a ?? Math.atan2(dx, dz)), back = c.act > 2 ? 1.2 : 4; this.go(c, me.x - s * back + q * c.lane, me.z - q * back - s * c.lane, clamp(fast + (d - 2) * .6, 1.5, 6.4), dt); if ((c.woof = (c.woof ?? .3) - dt) < 0) { c.woof = 1 + R() * 1.6; this.bark(c, R() * 3 | 0); c.jaw = .4; } } else { c.stuck = 0; c.v *= Math.exp(-dt * 5); if (c.v < .3) { c.v = 0; if (c.clip !== 'bark') { this.play(c, 'bark'); c.act = 1.6; this.bark(c); c.mode = 'done'; } } else this.gait(c); } }
      } else if (c.mode === 'done') { c.v = 0; if (!(c.act > 0)) { this.play(c, 'wag'); c.mode = 'rest'; c.hold = 3 + R() * 3; c.cool = 25 + R() * 30; } }
      else if (c.mode === 'meet') { // comes up, wags, sits down in front of you
        if (this.up(c) || c.clip === 'sitpant') { if (c.act <= 0 || d > 12 || !me.on) { c.mode = 'rest'; c.hold = 2; c.cool = 20; c.v = 0; } else if (d > 1.9 && c.clip !== 'sitpant') this.go(c, me.x - dx / d * 1.5, me.z - dz / d * 1.5, 1.05, dt); else { c.v = 0; c.a += clamp(wrap(Math.atan2(dx, dz) - c.a), -dt * 2, dt * 2); if (c.clip !== 'wag' && c.clip !== 'sitpant') this.play(c, 'wag'); else if (c.act < 5 && c.clip === 'wag') this.play(c, 'sitpant'); } }
      } else if (c.mode === 'roam') {
        const e = c.e; c.s += c.v * dt * c.dir; if (c.s < 0 || c.s > e.L) { const nd = c.dir > 0 ? e.b : e.a, N = W.nodeEdges[nd].filter(q => q !== e && !q.tu && !q.br && q.c > 1 && q.c < 12), od = c.dir; if (N.length) { const q = N[R() * N.length | 0]; c.e = q; c.dir = q.a === nd ? 1 : -1; if (od !== c.dir) c.side = -c.side; c.s = c.dir > 0 ? 0 : q.L; } else { c.dir = -c.dir; c.s = clamp(c.s, 0, e.L); } }
        along(c.e, clamp(c.s + c.dir * 1.6, 0, c.e.L), o4); const u = c.e.w / 2 + c.off; this.go(c, o4[0] - o4[3] * u * c.side, o4[1] + o4[2] * u * c.side, (c.nose ? .55 : c.pace || 1.9) * c.h, dt); if (c.stuck) { c.stuck = 0; c.dir = -c.dir; c.side = -c.side; }
        if (c.hold < 0) { const r = R(); c.hold = 6 + R() * 16; c.nose = r < .3 ? 1 : 0; c.pace = r < .6 ? 1 : 2.2; if (r > .88) { c.mode = 'rest'; c.v = 0; this.play(c, 'stand'); c.hold = 2 + R() * 4; } }
      } else if (c.hold < 0) { c.hold = 8 + R() * 26; const r = R(); if (SAT[c.clip] && r < .35) { this.play(c, c.clip === 'scratch' ? 'sit' : 'scratch'); c.hold = c.clip === 'scratch' ? 3 : 10; } else if (c.clip === 'lie' || c.clip === 'nap') { if (r < .4) this.play(c, 'down'); } else if (c.clip === 'down') this.play(c, r < .45 ? 'lie' : r < .75 ? 'nap' : 'sit'); else if (SAT[c.clip]) this.play(c, r < .6 ? 'down' : 'stand'); else if (c.e && r < .5) { c.mode = 'roam'; c.dir ??= c.side; c.off ??= 1.1; c.pace = 1; } else this.play(c, r < .8 ? 'sit' : 'wag'); }
    } else { // cats keep their distance
      if (c.mode === 'flee') { if (this.up(c)) { this.go(c, c.gx, c.gz, 3.3, dt); if (Math.hypot(c.gx - c.x, c.gz - c.z) < .5 || c.stuck || c.act <= 0) { c.mode = 'rest'; c.stuck = 0; c.v = 0; this.play(c, 'sit'); c.hold = 10; c.cool = 6; } } }
      else if (me.on && !c.home && d < 3.2 && fast > 1 && c.cool < 0) { const s = Math.sign((c.nz ?? 1) * dx - (c.nx ?? 0) * dz) || 1; c.mode = 'flee'; c.act = 3; c.gx = c.x - (c.nz ?? 1) * s * 7; c.gz = c.z + (c.nx ?? 0) * s * 7; }
      else if (c.hold < 0) { c.hold = 8 + R() * 25; const n = pick(REST.cat, R()); if (SAT[n] || SAT[c.clip] || n === c.clip) this.play(c, SAT[c.clip] || SAT[n] ? n : 'sit'); }
    }
    if (c.v > .02 || c.y0 !== 1) { const s = Math.sin(c.a) * .3, q = Math.cos(c.a) * .3, f = W.h(c.x + s, c.z + q), b = W.h(c.x - s, c.z - q); c.y = (f + b) / 2 + .012; c.pitch = -Math.atan2(f - b, .6); if (c.clip === 'lie') { const s2 = Math.cos(c.a) * .3, q2 = -Math.sin(c.a) * .3; c.roll = Math.atan2(W.h(c.x + s2 * 2, c.z + q2 * 2) - W.h(c.x, c.z), .6); } else c.roll = 0; c.y0 = c.v > .02 ? 0 : 1; }
    let yaw = 0; if (d < 10 && !['lie', 'nap', 'groom', 'scratch', 'sniff', 'run'].includes(c.clip)) { yaw = wrap(Math.atan2(dx, dz) - c.a); yaw = Math.abs(yaw) > 2.1 ? 0 : clamp(yaw, -1.1, 1.1) * Math.min(1, (10 - d) / 3); } c.yaw += (yaw - c.yaw) * Math.min(1, dt * 3.2); c.t += dt * c.rate; if (c.bl > 0) c.bl = Math.max(0, c.bl - dt * (c.v > .5 ? 4.5 : 2.2));
  }
  row(K, n, t, A, v) { const r = K.clips[n], f = ((t / r.dur) % 1 + 1) % 1 * r.n, i = Math.min(r.n - 1, f | 0); A[v] = r.y + i; A[v + 1] = r.y + (i + 1) % r.n; A[v + 2] = f - i; }
  put(c, l) {
    const m = c.K.sets[l], i = m.count; if (i >= m.userData.cap) return; m.count++; const A = m.geometry.attributes, a = A.iA.array, b = A.iB.array, k = A.iC.array, v = i * 4; eu.set(c.pitch || 0, c.a, c.roll || 0, 'YXZ'); q0.setFromEuler(eu); mat.compose(p0.set(c.x, c.y, c.z), q0, s0.set(c.w, c.h, c.h)).toArray(m.instanceMatrix.array, i * 16);
    this.row(c.K, c.clip, c.t, a, v); a[v + 3] = c.yaw; if (c.bl > 0 && c.old) { this.row(c.K, c.old, c.ot, b, v); b[v + 3] = c.bl * c.bl * (3 - 2 * c.bl); } else b[v + 3] = 0; k[v] = c.coat; k[v + 1] = c.tag; k[v + 2] = c.ear; k[v + 3] = c.eq;
  }

  // ---------- birds
  bird(k, x, y, z, a, pitch, bank, s, b0, b1, b2, b3, C) { const m = this.sets[k], i = m.count; if (i >= m.userData.cap) return; m.count++; eu.set(pitch, a, bank, 'YXZ'); q0.setFromEuler(eu); mat.compose(p0.set(x, y, z), q0, s0.set(s, s, s)).toArray(m.instanceMatrix.array, i * 16); const A = m.geometry.attributes, v = i * 4, w = i * 3; A.iB.array[v] = b0; A.iB.array[v + 1] = b1; A.iB.array[v + 2] = b2; A.iB.array[v + 3] = b3; A.iC.array[w] = C[0]; A.iC.array[w + 1] = C[1]; A.iC.array[w + 2] = C[2]; }
  /** arm and hand of a beating wing: the hand lags and folds on the way up; g = 1 glide … 0 full beat */
  beat(kind, ph, g, out) { const A = kind === 'gull' ? .55 : kind === 'crow' ? .72 : 1, s = Math.sin(ph), l = Math.sin(ph - .9), set = kind === 'gull' ? [.17, -.26] : kind === 'swift' ? [-.04, -.10] : [.12, -.08]; out[0] = (s * A + .10) * (1 - g) + set[0] * g; out[1] = (l * A * .62 - .22) * (1 - g) + set[1] * g; out[2] = Math.max(0, Math.cos(ph)) * .5 * (1 - g) + (kind === 'gull' ? .18 : .06) * g; }
  tint(kind) { const r = this.R(), k = .82 + this.R() * .3; if (kind !== 'pigeon') return [k, k, k]; if (r < .52) return [.66 * k, .66 * k, .68 * k]; if (r < .74) return [.42 * k, .42 * k, .45 * k]; if (r < .87) return [.75 * k, .56 * k, .46 * k]; return [1.05, 1.03, 1]; }
  places() { const L = (W.city?.points?.fountain || []).map(p => [p[0] + 5, p[1] + 4]); for (const g of W.ground || []) { if (g.k !== 3 || !g.box) continue; const [a, b, c, d] = g.box; if ((c - a) * (d - b) < 500 || c - a > 260) continue; const x = (a + c) / 2, z = (b + d) / 2, r = g.r[0]; let q = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) q = !q; if (q) L.push([x, z]); } const off = (x, z) => this.free(x, z) && this.free(x + 3, z) && this.free(x - 3, z) && this.free(x, z + 3) && this.free(x, z - 3) && !this.inside(x, z), O = []; for (const [x, z] of L) for (let i = 0; i < 40; i++) { const a = i * 2.4, d = 4.2 * Math.sqrt(i), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (off(X, Z)) { O.push([X, Z]); break; } } return O; }
  flock(kind, x, z, n, rad = 3.6) { const R = this.R, f = { kind, x, z, up: -99, b: [], rad }; for (let i = 0; i < n; i++) { const a = R() * TAU, d = Math.sqrt(R()) * rad, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; f.b.push({ x: X, z: Z, y: W.h(X, Z), a: R() * TAU, ta: 0, m: 0, t: R() * 3, ph: R() * 9, ph0: R(), C: this.tint(kind), s: .92 + R() * .14, d: R() * .7, fa: 0, fr: 0, fh: 0, peck: 0, step: 0 }); } this.flocks.push(f); return f; }
  startle(f, from, t) { const R = this.R, a0 = Math.atan2(f.x - from.x, f.z - from.z), big = f.kind === 'pigeon' ? 1 : 1.5; f.up = t; for (const b of f.b) { b.d = R() * (f.kind === 'pigeon' ? .55 : 1.2); b.fa = a0 + (R() - .5) * .9; b.fr = (9 + R() * 5) * big; b.fh = (7 + R() * 5) * big; b.lx = undefined; } if (f.kind === 'pigeon') try { this.o.sound?.wings?.(f.x, f.z); } catch { /* quiet wings */ } }
  flockStep(f, dt, t, me, cx, cz, far2) {
    const L = FL[f.kind], ft0 = t - f.up, d = Math.hypot(f.x - me.x, f.z - me.z), scare = f.kind === 'pigeon' ? 4.2 + Math.min(4, Math.abs(me.v || 0) * .7) : 8 + Math.min(5, Math.abs(me.v || 0)); if (ft0 > L + 2 && me.on && d < scare && Math.abs((me.y ?? 0) - W.h(f.x, f.z)) < 6) this.startle(f, me, t);
    const R = this.R, w = this.w3 ||= [0, 0, 0], ks = 1 / BEAT[f.kind];
    for (const b of f.b) {
      const ft = t - f.up - b.d, dc = (b.x - cx) ** 2 + (b.z - cz) ** 2;
      if (ft > 0 && ft < L) { // one round and back to the same stone
        const u = ft / L, e = u * u * (3 - 2 * u) * TAU, c = Math.cos(e), s = Math.sin(e), de = 6 * u * (1 - u) * TAU / L, sa = Math.sin(b.fa), ca = Math.cos(b.fa), r = b.fr; const x = b.x + r * ((1 - c) * sa + s * ca * .8), z = b.z + r * ((1 - c) * ca - s * sa * .8), vx = r * (s * sa + c * ca * .8) * de, vz = r * (s * ca - c * sa * .8) * de, rise = Math.min(1, ft / 1.1), y = b.y + (.5 - .5 * c) * b.fh + rise * (1 - u) * 1.1 + .1, a = Math.atan2(vx, vz), v = Math.hypot(vx, vz), da = b.la === undefined || ft < .1 ? 0 : wrap(a - b.la) / Math.max(dt, .005); b.la = a; b.bank = (b.bank || 0) + (clamp(da * v * .12, -.9, .9) - (b.bank || 0)) * Math.min(1, dt * 5); const land = clamp((ft - L + 1.6) / 1.6, 0, 1), g = u > .32 && u < .85 ? clamp(Math.sin(ft * 1.7 + b.ph) * 1.6 - .5, 0, 1) : 0; b.f = (b.f || b.ph) + dt * TAU * BEAT[f.kind] * (1 + .35 * (1 - rise) + .3 * land); this.beat(f.kind, b.f, g, w); this.bird(AIR[f.kind] + (dc > far2 ? 'Far' : ''), x, y, z, a, -.55 * (1 - rise) - .7 * land * (1 - land * .3) - .1, -b.bank, b.s, w[0], w[1], w[2], 0, b.C); b.peck = 0; continue;
      }
      // on the ground: a few quick steps, look, peck
      if (dc < 2500) { b.t -= dt; if (b.t < 0) { const r = R(); if (r < .5) { b.m = 1; b.t = .5 + R() * 1.6; const home = Math.hypot(b.x - f.x, b.z - f.z) > f.rad * 1.15; b.ta = home ? Math.atan2(f.x - b.x, f.z - b.z) + (R() - .5) : b.a + (R() - .5) * 2.4; } else if (r < .86) { b.m = 2; b.t = .55 + R() * 1.4; } else { b.m = 0; b.t = .4 + R() * 1.6; } }
        let bob = 0, leg = 0, pk = 0; if (b.m === 1) { b.a += clamp(wrap(b.ta - b.a), -dt * 5, dt * 5); const v = f.kind === 'magpie' ? .8 : f.kind === 'crow' ? .42 : .30; b.x += Math.sin(b.a) * v * dt; b.z += Math.cos(b.a) * v * dt; b.y = W.h(b.x, b.z); b.step += dt * v * (f.kind === 'crow' ? 24 : 42); leg = Math.sin(b.step) * .42; const q = ((b.step / PI) % 1 + 1) % 1; bob = f.kind === 'pigeon' ? (q < .3 ? q / .3 : 1 - (q - .3) / .7) * .026 - .010 : 0; } else if (b.m === 2) pk = (f.kind === 'pigeon' ? .72 : .85) * Math.max(0, Math.sin(t * 7.5 + b.ph)) ** .7; b.peck += (pk - b.peck) * Math.min(1, dt * 16); const hop = f.kind === 'magpie' && b.m === 1 ? Math.abs(Math.sin(b.step * .4)) * .05 : 0; this.bird(GND[f.kind] + (dc > far2 * .35 ? 'Far' : ''), b.x, b.y + .006 + hop, b.z, b.a, 0, 0, b.s, b.peck, bob, leg, b.step, b.C); }
      else this.bird(GND[f.kind] + 'Far', b.x, b.y + .006, b.z, b.a, 0, 0, b.s, 0, 0, 0, 0, b.C);
    }
  }
  /** birds that stay up: gulls above the river, crows over the roofs, swifts screaming round the eaves */
  heaven(kind, n) { const R = this.R; for (let i = 0; i < n; i++) this.sky.push({ kind, i, a: R() * TAU, r: kind === 'gull' ? 14 + R() * 34 : kind === 'crow' ? 18 + R() * 46 : 0, w: (R() < .8 ? 1 : -1) * (.8 + R() * .4), h: R(), ph: R() * 60, f: R() * 6, C: this.tint(kind), s: .92 + R() * .16, x: 0, y: 0, z: 0, on: 0 }); }
  skyStep(dt, t, eye, day, far2, me = eye) {
    const w = this.w3 ||= [0, 0, 0], q = this.level.sky, A = this.anchor ||= { gull: null, crow: { x: 1e9, z: 0 }, swift: { x: 1e9, z: 0 } }; if ((this.nextRiver = (this.nextRiver || 0) - dt) < 0) { this.nextRiver = 1.5; let b = null, bd = 520; for (const p of W.city?.river || []) { const d = Math.hypot(p[0] - eye.x, p[1] - eye.z); if (d < bd) { bd = d; b = p; } } A.gull = b ? { x: b[0], z: b[1], y: b[2] } : null; }
    // ahead of the rider, where the sky is seen
    for (const k of ['crow', 'swift']) { const a = A[k]; if (Math.hypot(a.x - eye.x, a.z - eye.z) > (k === 'crow' ? 135 : 95)) { const m = (me.a ?? 0) + (this.R() - .5) * 1.5, r = k === 'crow' ? 80 : 62; a.x = eye.x + Math.sin(m) * r; a.z = eye.z + Math.cos(m) * r; } }
    for (const b of this.sky) {
      const k = b.kind; if (!day || b.i >= (k === 'gull' ? 9 : k === 'crow' ? 8 : 30) * q) continue; const c = A[k]; if (!c) { b.on = 0; continue; } let x, y, z;
      if (k === 'swift') { // a loose pack on a figure that never repeats
        const T1 = t * .44 + b.ph * .035, g = Math.floor(b.i / 10) * 2.1; x = c.x + 34 * Math.sin(T1 + g) + 13 * Math.sin(T1 * 2.3 + b.ph) ; z = c.z + 30 * Math.sin(T1 * .81 + 1.3 + g) + 13 * Math.cos(T1 * 1.9 + b.ph * 1.7); y = 25 + 9 * Math.sin(T1 * 1.3 + g) + 5 * Math.sin(T1 * 2.1 + b.ph);
      } else { b.a += dt * b.w * (k === 'gull' ? .24 : .16); const r = b.r * (1 + .25 * Math.sin(t * .13 + b.ph)); x = c.x + Math.cos(b.a) * r * 1.25 + 9 * Math.sin(t * .11 + b.ph); z = c.z + Math.sin(b.a) * r + 9 * Math.cos(t * .09 + b.ph); y = (k === 'gull' ? 7 + b.h * 20 : 17 + b.h * 24) + 2.5 * Math.sin(t * .23 + b.ph); }
      if (!b.on || (b.gy === undefined) || (b.i + this.tick) % 24 === 0) b.gy = k === 'gull' ? c.y ?? W.h(x, z) : W.h(k === 'swift' ? c.x : x, k === 'swift' ? c.z : z); b.y0 = b.on ? b.y0 + (b.gy - b.y0) * Math.min(1, dt * .8) : b.gy; y += b.y0;
      // big drifts of the anchor are swallowed by a chase instead of a jump
      if (b.on && Math.hypot(b.x - x, b.z - z) < 260) { const m = Math.min(1, dt * 1.1); if (Math.hypot(b.x - x, b.z - z) > 6) { x = b.x + (x - b.x) * m; z = b.z + (z - b.z) * m; y = b.y + (y - b.y) * m; } } else b.on = 0;
      const vx = b.on ? x - b.x : -Math.sin(b.a) * b.w, vz = b.on ? z - b.z : Math.cos(b.a) * b.w, vy = b.on ? y - b.y : 0, a = vx || vz ? Math.atan2(vx, vz) : b.h2 || 0, da = b.on && dt > .001 ? wrap(a - b.h2) / dt : 0, v = b.on && dt > .001 ? Math.hypot(vx, vz) / dt : 8; b.h2 = a; b.bank = (b.bank || 0) + (clamp(da * Math.min(v, 20) * .09, -1.05, 1.05) - (b.bank || 0)) * Math.min(1, dt * 4 + (b.on ? 0 : 1)); b.x = x; b.y = y; b.z = z; b.on = 1;
      const glide = k === 'gull' ? clamp(Math.sin(t * .37 + b.ph) * 3 + 1.4, 0, 1) : k === 'crow' ? clamp(Math.sin(t * .5 + b.ph) * 3 - 1.6, 0, 1) : clamp(Math.sin(t * 1.9 + b.ph) * 3 + .3, 0, 1); b.f += dt * TAU * BEAT[k]; this.beat(k, b.f, glide, w); const dc = (x - eye.x) ** 2 + (z - eye.z) ** 2 + (y - eye.y) ** 2; this.bird(k === 'swift' ? 'swift' : AIR[k] + (dc > far2 * 1.6 ? 'Far' : ''), x, y, z, a, -clamp(Math.atan2(vy, Math.hypot(vx, vz)), -.5, .5), -b.bank, b.s * clamp(Math.sqrt(dc) / 36, 1, 2.1), w[0], w[1], w[2], 0, k === 'swift' ? SW : b.C);
    }
  }
  leafStep(dt, t, eye) {
    const n = 34, L = this.leaves, gy = this.leaf; if (!L.length) for (let i = 0; i < n; i++) L.push({ x: 1e9, z: 0, y: 0, a: this.R() * TAU, k: .7 + this.R() * .6, ph: this.R() * 9, h: 0, v: 0, r: 0 }); const g = Math.max(0, Math.sin(t * .31) + .6 * Math.sin(t * .83 + 1) - .35), wx = Math.sin(t * .02 + .6), wz = Math.cos(t * .02 + .6);
    L.forEach((l, i) => {
      const dx = l.x - eye.x, dz = l.z - eye.z; if (dx * dx + dz * dz > 700) { const a = this.R() * TAU, d = 3 + this.R() * 20; l.x = eye.x + Math.cos(a) * d; l.z = eye.z + Math.sin(a) * d; l.y = W.h(l.x, l.z); l.h = 0; if (!gy.instanceColor || !l.c) { const q = this.R(); l.c = 1; gy.setColorAt(i, col.setHSL(.075 + q * .10, .5, .20 + q * .14)); gy.instanceColor.needsUpdate = true; } }
      const lift = g * (1 + .8 * Math.sin(t * 1.7 + l.ph)) - .35; l.v += ((lift > 0 ? lift * 1.6 : 0) - l.v) * Math.min(1, dt * 1.8); l.h = Math.max(0, l.h + ((lift > .55 ? .9 : -.6) + Math.sin(t * 5 + l.ph) * .4) * dt * (l.v > .15 ? 1 : 2)); if (l.v > .06) { l.x += (wx + .4 * Math.sin(t * 2.1 + l.ph)) * l.v * dt; l.z += (wz + .4 * Math.cos(t * 1.9 + l.ph)) * l.v * dt; if ((i + this.tick) % 3 === 0) l.y = W.h(l.x, l.z); l.r += dt * l.v * 5; } eu.set(Math.sin(l.r * 1.3) * Math.min(1, l.h * 4) * 1.4, l.a + l.r, Math.sin(l.r) * Math.min(1, l.h * 4), 'YXZ'); q0.setFromEuler(eu); mat.compose(p0.set(l.x, l.y + .02 + l.h, l.z), q0, s0.setScalar(l.k)).toArray(gy.instanceMatrix.array, i * 16);
    }); gy.count = n; gy.visible = true; gy.instanceMatrix.needsUpdate = true;
  }

  /** eye = where the picture is taken from (Vector3), me = { x, y, z, v, a, on } the rider */
  update(dt, t, eye, me) {
    if (!this.kinds?.cat || !this.leaf || !W.tileEdges || !W.b) return; dt = Math.min(dt, .1); this.t = t; this.tick++; const Q = this.level, L = this.list, R = this.R; if (t < (this.last ?? 0) - 1) for (const f of this.flocks) f.up = -99; this.last = t;
    // who is around
    if (Math.hypot(me.x - (this.lx ?? me.x), me.z - (this.lz ?? me.z)) > 60) this.began = 0; this.lx = me.x; this.lz = me.z; // landed somewhere else: fill the place at once
    if (this.tick % 5 === 1 || !this.began) { let nd = 0, nc = 0; for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (!c.home && Math.hypot(c.x - me.x, c.z - me.z) > 125) L.splice(i, 1); else if (!c.home) c.kind === 'dog' ? nd++ : nc++; } const first = !this.began; for (let k = 0; k < (first ? 24 : 1); k++) { if (nd < Q.dog) { const n = L.length; this.spawnDogs(me, first ? 6 : 55, first ? 85 : 100); nd += L.length - n; } if (nc < Q.cat) { const n = L.length; this.spawnCat(me, first ? 5 : 35, first ? 60 : 75); nc += L.length - n; } } this.began = 1; }
    if (t > (this.nextFlock ?? -1) || t < (this.nextFlock ?? 0) - 3) { // pigeons on the nearest squares, crows and magpies under trees
      this.nextFlock = t + 1; this.P ||= this.places(); const F = this.flocks, N = this.near3 = this.P.map(p => [Math.hypot(p[0] - me.x, p[1] - me.z), p]).filter(q => q[0] < 150).sort((a, b) => a[0] - b[0]).slice(0, 3); for (let i = F.length - 1; i >= 0; i--) { const f = F[i], d = Math.hypot(f.x - me.x, f.z - me.z); if (f.gone || d > (f.kind === 'pigeon' ? 160 : 90) || f.sq && !N.some(q => q[1] === f.sq) && t - f.up > 14) F.splice(i, 1); }
      for (const [, p] of N) if (!F.some(f => f.sq === p)) this.flock('pigeon', p[0], p[1], Q.pig).sq = p; if (!this.lab) { const c = { pigeon: 0, crow: 0, magpie: 0 }; for (const f of F) if (!f.sq) c[f.kind]++; for (const [k, m, n] of [['pigeon', N.length ? 0 : 1, 9], ['crow', 1, 3], ['magpie', 1, 2]]) if (c[k] < m) this.under(k, n, me); }
    }
    for (const k of ['dog', 'cat']) for (const m of this.kinds[k].sets) m.count = 0; for (const k in this.sets) this.sets[k].count = 0;
    let fx = 0, fz = 0, zoom = 1; const cam = this.cam; if (cam?.isPerspectiveCamera) { const e = cam.matrixWorld.elements; fx = -e[8]; fz = -e[10]; const l = Math.hypot(fx, fz); if (l > .5) { fx /= l; fz /= l; } else fx = fz = 0; zoom = Math.tan(cam.fov * .00873) / .7; } const n = { dog: [0, 0, 0], cat: [0, 0, 0] };
    for (const c of L) { const dx = c.x - eye.x, dz = c.z - eye.z, dd = dx * dx + dz * dz; if (dd > 22500) continue; this.live(c, dt, me); const d = Math.hypot(dx, dz, c.y - eye.y) * zoom; if (d > 6 && dx * fx + dz * fz < -3) continue; let l = d < Q.d[0] ? 0 : d < Q.d[1] ? 1 : 2; const m = n[c.kind]; while (l < 2 && m[l] >= Q.cap[l]) l++; m[l]++; this.put(c, l); }
    const night = shared.uNight?.value ?? 0, day = night < .5, far2 = Q.bd * Q.bd; if (day) for (const f of this.flocks) this.flockStep(f, dt, t, me, eye.x, eye.z, far2); if (!this.sky.length) { this.heaven('gull', 9); this.heaven('crow', 8); this.heaven('swift', 30); } if (!this.noSky) this.skyStep(dt, t, eye, day, far2, me); if (eye.y - (me.y ?? eye.y) < 60) this.leafStep(dt, t, eye); else this.leaf.visible = false; this.flush();
  }
  under(kind, n, me) { const t = tileOf(me.x + (this.R() - .5) * 110, me.z + (this.R() - .5) * 110), F = W.tFirst; if (!F || !(t >= 0 && t < W.TX * W.TZ) || F[t] === F[t + 1]) return; const i = F[t] + (this.R() * (F[t + 1] - F[t]) | 0), x = W.t.x[i] + 1.8, z = W.t.z[i] + .9, d = Math.hypot(x - me.x, z - me.z); if (d < 14 || d > 80 || this.inside(x, z) || !this.free(x, z)) return; this.flock(kind, x, z, n, kind === 'pigeon' ? 2.2 : 3); }
  flush() { const go = (m, K) => { m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = true; for (const k of K) m.geometry.attributes[k].needsUpdate = true; } }; for (const k of ['dog', 'cat']) for (const m of this.kinds[k].sets) go(m, KA); for (const k in this.sets) go(this.sets[k], KB); }
}
const KA = ['iA', 'iB', 'iC'], KB = ['iB', 'iC'], SW = [.62, .55, .5], eu = new T.Euler(), q0 = new T.Quaternion(), p0 = new T.Vector3(), s0 = new T.Vector3(), mat = new T.Matrix4(), col = new T.Color();

/** p: { dogs:[clips] | cats:[clips], coats, row, gap } one beast per clip · { birds:1 } every bird near and far, on the ground and in the air · { sky:1 } the flyers overhead */
export async function lab({ scene, p }) {
  const A = new Animals(scene); await A.ready; W.h ||= () => 0; A.lab = 1; const B = [];
  for (const kind of ['dog', 'cat']) (p[kind + 's'] || []).forEach((clip, i, L) => { const row = p.row || 6, c = A.beast(kind, { clip, coat: p.coat ?? i % A.kinds[kind].coats, x: (i % row - (Math.min(L.length, row) - 1) / 2) * (p.gap || 1.2), z: -Math.floor(i / row) * 1.6, a: p.a ?? .7, tag: 1, h: 1, w: 1 }); c.t0 = p.t0 ?? i * .37; B.push(c); });
  if (p.birds) ['pigeon', 'crow', 'magpie'].forEach((k, j) => { for (let i = 0; i < 4; i++) { const f = A.flock(k, (i - 1.5) * .55 + (j - 1) * 0, -j * .8, 1, 0), b = f.b[0]; b.a = p.a ?? 1 + i * 1.2; b.x = f.x; b.z = f.z; b.pose = i; if (p.plain) b.C = [.9, .9, .9]; } });
  return (t, s) => {
    for (const k of ['dog', 'cat']) for (const m of A.kinds[k].sets) m.count = 0; for (const k in A.sets) A.sets[k].count = 0; const w = [0, 0, 0];
    for (const c of B) { if (s.a != null) c.a = s.a; c.yaw = s.yaw || 0; if (s.ear != null) c.ear = s.ear; if (s.coat != null) c.coat = s.coat; if (s.dx != null) c.x = c.x0 + s.dx; c.t = c.t0 + t; if (s.clip) c.clip = s.clip; A.put(c, s.lod ?? p.lod ?? 0); }
    if (p.birds) { A.flocks.forEach((f, i) => { const b = f.b[0]; if (s.a != null) b.a = s.a; A.bird(GND[f.kind] + (s.far ? 'Far' : ''), b.x, 0, b.z, b.a, 0, 0, 1, b.pose === 1 ? (f.kind === 'pigeon' ? .72 : .85) : 0, b.pose === 2 ? .015 : 0, b.pose === 2 ? .4 : 0, 0, b.C); }); ['pigeon', 'crow', 'magpie', 'gull'].forEach((k, j) => { for (let i = 0; i < 5; i++) { A.beat(k, i / 4 * TAU * .8 + t, i === 4 ? 1 : 0, w); A.bird(AIR[k] + (s.far ? 'Far' : ''), (i - 2) * 1.25, 1.0 + j * .85, -2.5, s.a ?? .7, s.pitch || 0, 0, 1, w[0], w[1], w[2], 0, [.9, .9, .9]); } }); for (let i = 0; i < 4; i++) { A.beat('swift', i * 1.5 + t, i === 3 ? 1 : 0, w); A.bird('swift', (i - 2) * .5, 4.6, -2.5, s.a ?? .7, 0, 0, 1, w[0], w[1], w[2], 0, SW); } }
    A.flush();
  };
}

/** For main.js: clock, place of the rider and the four residents in one part with the usual update(t, eye, h). */
export function mount(scene, { sound, ll, me, street, critters }) {
  const a = new Animals(scene, { sound, ll }); let last = 0;
  if (street?.birds) street.birds.update = () => { }; // these flocks take the place of the ones in street.js
  return { a, quality: l => a.quality(l), ready: a.ready.then(() => { Object.assign(critters, a.residents()); }), update(t, eye, h) { const dt = Math.min(.1, Math.max(0, t - last)); last = t; if (a.group.visible = h < 260) a.update(dt, t, eye, me); } };
}
