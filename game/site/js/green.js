import * as T from '../lib/three.module.js';
import { glb } from './unpack.js';
import { W, TS, lowDecks, rand, taken } from './world.js';
import { shared } from './sky.js';
import { cover, rest, PATIENT } from './textures.js';
import { medians } from './ground.js';
import { flock } from './cull.js';
// Trees and plants. Every tree of the town is one row of numbers (place, size, turn, tint, species); three versions of a species share it:
// near  < 45 m   grown wood and ~2500 twig cards    (tools/green_trees.py)
// mid   < 150 m  a few limbs and ~300 branch cards
// far            two triangles showing the near tree baked from 25 directions (tools/green_bake.mjs)
// Each hands over to the next pixel by pixel across a band of distance, so nothing pops.
export const SPECIES = ['plane', 'plane2', 'lime', 'mulberry', 'robinia', 'oak', 'oak2', 'fruit', 'olive', 'bare', 'sapling', 'pine', 'pine2', 'cypress'];
export const TALL = [15, 13.5, 12, 7.2, 13, 10.5, 12, 4.6, 5.8, 12.5, 4.6, 12, 9.5, 12], WIDE = [6.2, 6.4, 4.6, 4.6, 5, 5, 4.2, 2.9, 3.6, 5, 1.6, 4, 4.2, 1.7], GRID = 5, NS = SPECIES.length;
export const FRAME = SPECIES.map((_, i) => Math.hypot(TALL[i] * .53, WIDE[i] * .8)); // half the side of a baked picture, metres
const N0 = 38, N1 = 46, M0 = 128, M1 = 152, D0 = 70, D1 = 78, CELLS = Object.fromEntries('plane planeG lime mulberry robinia oak fruit olive cypress pine box vine ivy grass reed bare mum fallen bush geran'.split(' ').map((n, i) => [n, i]));
const pic = async (u, o) => { const t = await new T.TextureLoader().loadAsync('tex/' + u); Object.assign(t, { anisotropy: 4 }, o); t.needsUpdate = true; return t; };
const stack = async (u, s, n, srgb) => { const im = await createImageBitmap(await (await fetch('tex/' + u)).blob()), c = document.createElement('canvas'); c.width = s; c.height = s * n; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const t = new T.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, s, s * n).data.buffer), s, s, n); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
export const uni = { uLC: { value: null }, uLA: { value: null }, uLN: { value: null }, uBark: { value: null }, uBarkN: { value: null }, uFC: { value: null }, uFA: { value: null }, uFN: { value: null }, uEye: { value: new T.Vector3() }, uSun: { value: new T.Vector3(0, 1, 0) }, uKeep: { value: 1 }, uTime: shared.uTime, uSize: { value: SPECIES.map((_, i) => new T.Vector4(FRAME[i], TALL[i] * .5, WIDE[i], TALL[i])) } };
export const geos = {};
// The far trees come with the city; grown ones and their leaves after the cover, before anybody can stand among them
const farIn = (async () => {
  const red = { format: T.RedFormat }, srgb = { colorSpace: T.SRGBColorSpace }, far = n => pic(n, n.includes('-fa') ? red : n.includes('-fc') ? srgb : {}).catch(() => null);
  const [fc, fa, fn] = await Promise.all([far('leaf-fc.webp'), far('leaf-fa.webp'), far('leaf-fn.webp')]); Object.assign(uni.uFC, { value: fc }); uni.uFA.value = fa; uni.uFN.value = fn; for (const k in PLANTS) geos[k] = PLANTS[k]();
})();
export const loaded = farIn.then(() => cover).then(async () => {
  const red = { format: T.RedFormat }, srgb = { colorSpace: T.SRGBColorSpace }, [c, a, n, b, bn, gl] = await Promise.all([pic('leaf-c.webp', srgb), pic('leaf-a.webp', red), pic('leaf-n.webp'), stack('leaf-bark.webp', 512, 6, true), stack('leaf-barkn.webp', 256, 6), glb('models/tree-all.bin')]);
  Object.entries({ uLC: c, uLA: a, uLN: n, uBark: b, uBarkN: bn }).forEach(([k, v]) => uni[k].value = v);
  const M = {}; gl.scene.traverse(o => { if (o.geometry) M[o.name] = o; });
  for (const s of SPECIES) for (const l of ['near', 'mid', 'dark']) { geos[s + l] = expand(M[`${s}_${l}_w`], M[`${s}_${l}_l`]); if (l === 'near') await rest(); }
});
// ---- cards to triangles. aX = how far it bends in the wind, bark layer (255 leaf, 240+ plain colours), shade inside the crown, chance
class Mesh4 {
  constructor() { this.P = []; this.N = []; this.U = []; this.X = []; this.I = []; }
  card(p, w, u, n, s, cell, ao, rnd, f0 = .5, f1 = 1, ar = 1) {
    const { P, N, U, X, I } = this, b = P.length / 3, big = cell > 31, cw = big ? .125 : .25, ch = big ? 1 / 12 : 1 / 6, k = big ? cell - 32 : cell, cx = big ? k % 8 * .125 : k % 4 * .25, cy = big ? 5 / 6 + (k >> 3) / 12 : (k >> 2) / 6, fl = rnd & 1 ? -1 : 1;
    for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { for (let a = 0; a < 3; a++) { P.push(p[a] + w[a] * i * s * .5 * ar + u[a] * j * s); N.push(n[a]); } U.push(cx + cw * (.5 + .492 * i * fl), 1 - cy - ch * (.996 - .992 * j)); X.push(255 * (j ? f1 : f0), 255, ao, rnd); }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3); return this;
  }
  add(g, layer, m = new T.Matrix4(), ao = 255) { const b = this.P.length / 3, p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); this.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z); this.U.push(t.getX(i), t.getY(i)); this.X.push(0, layer, ao, 128); } for (const i of g.index.array) this.I.push(i + b); return this; }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.U), 2)); g.setAttribute('aX', new T.BufferAttribute(new Uint8Array(this.X.map(v => Math.max(0, Math.min(255, v)))), 4)); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
}
function expand(wo, le) {
  const k = new Mesh4(), e = wo.userData, g = wo.geometry.attributes, l = le.geometry.attributes, M = e.m, c = e.c, q = new T.Quaternion(), w = new T.Vector3(), u = new T.Vector3(), n = new T.Vector3(), o = new T.Vector3(), con = e.H > 0 && l._s.getY(0) === 8 || l._s.getY(0) === 40;
  for (let i = 0; i < g.position.count; i++) { k.P.push(g.position.getX(i) * M, g.position.getY(i) * M, g.position.getZ(i) * M); k.N.push(g.normal.getX(i), g.normal.getY(i), g.normal.getZ(i)); k.U.push(g.uv.getX(i) * 64, g.uv.getY(i) * 64); k.X.push(g._x.getX(i), g._x.getY(i), 255, 128); } k.I = Array.from(wo.geometry.index.array);
  for (let i = 0; i < l.position.count; i++) {
    q.set(l._q.getX(i), l._q.getY(i), l._q.getZ(i), l._q.getW(i)).normalize(); w.set(1, 0, 0).applyQuaternion(q); u.set(0, 1, 0).applyQuaternion(q); n.set(0, 0, 1).applyQuaternion(q); const p = [l.position.getX(i) * M, l.position.getY(i) * M, l.position.getZ(i) * M];
    // leaves are lit like the crown they belong to, with some of their own tilt
    o.set(p[0] - (con ? 0 : c[0]), con ? .3 : (p[1] - c[1]) * .9, p[2] - (con ? 0 : c[2])).normalize(); n.multiplyScalar(.55).add(o).normalize(); const f = .3 + .5 * Math.min(1, p[1] / e.H); k.card(p, w.toArray(), u.toArray(), n.toArray(), l._s.getX(i) / 255 * e.s, l._s.getY(i), l._s.getZ(i), l._s.getW(i), f, Math.min(1, f + .3));
  }
  return k.geo();
}
// ---- shaders
const VERT = `attribute vec4 aX; varying vec4 vX; varying vec2 vL; varying vec3 vShow; varying vec3 vTint; uniform vec3 uEye; uniform float uTime; uniform vec4 uBand;
#ifdef TREE
attribute vec4 iT; attribute vec4 iU;
#endif
vec3 treeTint(float sp,float t,float r){ vec3 a=mix(mix(vec3(.58,.90,.68),vec3(.74,.94,.72),smoothstep(0.,.7,t)),vec3(1.16,.98,.55),smoothstep(.74,1.,t)); return (sp>10.5?mix(vec3(.88,.96,.92),vec3(1.12,1.06,.86),t):a)*(.84+.32*r); }
vec3 turn(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x); }`;
const BEND = `
vX=aX; vL=uv; vec3 pb;
#ifdef TREE
 float yaw=iU.x*6.2832, tnt=iU.y, sp=floor(iU.w*255.+.5); pb=iT.xyz; transformed=turn(position*iT.w,yaw)+pb;
 float gone=smoothstep(.7,1.,tnt)*.55*step(sp,9.5);
 #ifdef DEPTH_ONLY
 gone=max(gone,.3); // light finds its way through a crown
 #endif
 if(aX.y>254.5 && aX.w<gone*255.) transformed=pb; vTint=treeTint(sp,tnt,fract(aX.w*.0573+tnt*3.)); if(aX.y<254.5) vTint=vec3(.86+.28*fract(tnt*7.));
#else
 #ifdef USE_INSTANCING
 pb=instanceMatrix[3].xyz;
 #else
 pb=modelMatrix[3].xyz;
 #endif
 float tnt=fract(pb.x*.731+pb.z*.377); vTint=vec3(.86+.28*fract(aX.w*.0573+tnt*3.))*(aX.y>254.5?mix(vec3(.92,1.02,.9),vec3(1.12,1.,.82),tnt):vec3(1.));
#endif
{ float f=aX.x/255., gust=.6+.4*sin(uTime*.35+pb.x*.02+pb.z*.013); f*=f; float lean=(sin(uTime*1.15+pb.x*.13+pb.z*.09)*.5+.5)*gust; vec3 off=vec3(.8,0.,.45)*lean*f*SWAY; if(aX.y>254.5) off+=vec3(sin(uTime*3.1+aX.w*.31+pb.x),sin(uTime*2.3+aX.w*.53)*.7,cos(uTime*2.7+aX.w*.17+pb.z))*.028*f*gust; transformed+=off; }
{ float d=distance(pb,uEye); vShow=vec3(1.-smoothstep(uBand.x,uBand.y,d),1.-smoothstep(uBand.z,uBand.w,d),d); if(vShow.y<=0.) transformed=vec3(0.,-1e5,0.); }`;
const FRAG = `varying vec4 vX; varying vec2 vL; varying vec3 vShow; varying vec3 vTint; uniform sampler2D uLC,uLA,uLN; uniform mediump sampler2DArray uBark,uBarkN;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float leafA(){ vec2 q=vL*vec2(2048.,3072.); vec2 a=dFdx(q),b=dFdy(q); float l=max(0.,.5*log2(max(dot(a,a),dot(b,b)))-.7); vec2 c=floor(vec2(vL.x*4.,(1.-vL.y)*6.)); bool pin=c==vec2(1.,2.)||c==vec2(0.,5.)&&vL.x>.125&&vL.y<.0834; bool fine=c.y==3.&&c.x>.5||c==vec2(1.,5.)&&vL.x<.375&&vL.y<.0834;
#ifdef DEPTH_ONLY
 return texture2D(uLA,vL).r*(fine||pin?1.+.4*l:1.);
#else
 return textureGrad(uLA,vL,dFdx(vL)*.62,dFdy(vL)*.62).r*(1.+(fine?.5:pin?.2:.11)*l);
#endif
}
void show(){ float h=ign(gl_FragCoord.xy); if(h<vShow.x||h>=vShow.y) discard; }`;
const COLOR = `bool leaf=vX.y>254.5; { vec2 gx=dFdx(vL),gy=dFdy(vL); vec3 c=vec3(1.);
 if(leaf){ diffuseColor.a=leafA(); c=textureGrad(uLC,vL,gx*.62,gy*.62).rgb*mix(.3,1.08,vX.z/255.); }
 else if(vX.y<100.){ c=textureGrad(uBark,vec3(vL,floor(vX.y+.5)),gx,gy).rgb; }
 else { float k=vX.y-240.; c=k<.5?vec3(.42,.17,.09):k<1.5?vec3(.055,.085,.07):k<2.5?vec3(.42,.40,.36):k<3.5?vec3(.05,.036,.025):k<4.5?vec3(.02,.03,.012):vec3(.23,.15,.09); c*=.72+.5*textureGrad(uBark,vec3(vL*.7,4.),gx,gy).g*2.; c*=mix(.5,1.,vX.z/255.); }
 diffuseColor.rgb*=c*vTint; }`;
const NORM = `vec3 normal=normalize(vNormal);
#ifdef NEAR
{ vec3 dp1=dFdx(vViewPosition),dp2=dFdy(vViewPosition); vec2 d1=dFdx(vL),d2=dFdy(vL); vec3 nn=cross(dp1,dp2); vec3 a=cross(dp2,nn),b=cross(nn,dp1); vec3 t=a*d1.x+b*d2.x,bt=a*d1.y+b*d2.y; float im=inversesqrt(max(dot(t,t),dot(bt,bt))+1e-20);
 vec2 m=leaf?(texture2D(uLN,vL).xy*2.-1.)*1.15:vX.y<100.?(textureGrad(uBarkN,vec3(vL,floor(vX.y+.5)),d1,d2).xy*2.-1.)*1.5:vec2(0.); normal=normalize(normal-(t*m.x+bt*m.y)*im*sign(dot(nn,nn))*-1.*smoothstep(50.,20.,vShow.z)); }
#endif
vec3 nonPerturbedNormal=normal;`;
// sunlight coming through the leaves: stronger when looking towards the sun
const GLOW = (leaf, k = 1, deep = '1.') => `#include <lights_fragment_end>
if(${leaf}){ reflectedLight.indirectSpecular*=.3; reflectedLight.indirectDiffuse*=1.3*${deep}; reflectedLight.directDiffuse*=mix(.62,1.,${deep}); }     // little of the sky reaches the inside of a crown
#if NUM_DIR_LIGHTS>0
if(${leaf}){ float bk=(max(-dot(normal,directLight.direction),0.)*.40+.06)*${deep}, eye=pow(max(dot(-geometryViewDir,directLight.direction),0.),4.); reflectedLight.directDiffuse+=directLight.color*pow(diffuseColor.rgb,vec3(.86,.84,1.05))*vec3(.88,1.06,.58)*(bk+eye*.5*${deep})*RECIPROCAL_PI*${(1.5 * k).toFixed(2)}; }
#endif`;
export function leafy(band, { tree = false, near = false, sway = .22, dep = false } = {}) {
  const m = dep ? new T.MeshDepthMaterial({ side: T.DoubleSide, alphaTest: .5 }) : new T.MeshStandardMaterial({ side: T.DoubleSide, alphaTest: .5, alphaToCoverage: true, roughness: .72, envMapIntensity: .75 }); m.defines = { ...m.defines, SWAY: sway.toFixed(3) }; if (tree) m.defines.TREE = 1; if (near) m.defines.NEAR = 1; if (dep) m.defines.DEPTH_ONLY = 1; const uBand = { value: new T.Vector4(...band) };
  m.customProgramCacheKey = () => `leafy${tree}${near}${sway}${dep}`;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, uni, { uBand }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', 'vec3 transformed=position;' + BEND).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n#ifdef TREE\nobjectNormal=turn(objectNormal,iU.x*6.2832);\n#endif').replace('#include <defaultnormal_vertex>', dep ? '' : '#include <defaultnormal_vertex>');
    if (!dep) s.vertexShader = s.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>').replace(/#ifdef DOUBLE_SIDED|#ifdef FLIP_SIDED/g, '#if 0');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <map_fragment>', dep ? 'show(); if(vX.y>254.5) diffuseColor.a=leafA();' : 'show();\n' + COLOR); if (!dep) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', NORM).replace('#include <lights_fragment_end>', GLOW('leaf', 1, 'smoothstep(-.25,.95,vX.z/255.)')).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=leaf?.62:.93;'); };
  return m;
}
// ---- the far tree
export const viewGLSL = `vec3 gridDir(vec2 g){ vec2 e=g/${(GRID - 1).toFixed(1)}*2.-1.; vec3 d=vec3((e.x+e.y)*.5,0.,(e.x-e.y)*.5); d.y=1.-abs(d.x)-abs(d.z); return normalize(d); }
void axes(vec3 d,out vec3 r,out vec3 u){ r=abs(d.y)>.99?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),d)); u=cross(d,r); }`;
const COLS = 5, ROWS = Math.ceil(NS / COLS); export const LAYOUT = { COLS, ROWS };
const FARV = `attribute vec4 iT; attribute vec4 iU; uniform vec3 uEye,uSun; uniform float uKeep; uniform vec4 uSize[${NS}]; varying vec4 vF; varying vec2 vMix; varying vec3 vShow; varying vec3 vTint; varying vec2 vTurn; ${viewGLSL}
vec3 treeTint(float sp,float t){ vec3 a=mix(mix(vec3(.58,.90,.68),vec3(.74,.94,.72),smoothstep(0.,.7,t)),vec3(1.16,.98,.55),smoothstep(.74,1.,t)); return sp>10.5?mix(vec3(.88,.96,.92),vec3(1.12,1.06,.86),t):a; }
vec3 turn(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x); }
vec2 frameUv(vec2 g,float sp,vec3 p,float R){ vec3 r,u; axes(gridDir(g),r,u); vec2 q=clamp(vec2(dot(p,r),dot(p,u))/R,-1.,1.)*.495+.5; vec2 c=vec2(mod(sp,${COLS}.),floor(sp/${COLS}.)); vec2 a=(c+(g+vec2(q.x,1.-q.y))/${GRID}.)/vec2(${COLS}.,${ROWS}.); return vec2(a.x,1.-a.y); }`;
const FARB = `float sp=floor(iU.w*255.+.5), yaw=iU.x*6.2832; vec4 sz=uSize[int(sp)]; vec3 pb=iT.xyz; float d0=distance(pb,uEye);
float keep=min(1.,pow(620./max(d0,1.),1.15))*uKeep; keep=max(keep,.06); float s=iT.w*smoothstep(keep,keep*.82,iU.z)*min(1.9,pow(keep,-.38));

#ifdef DEPTH_ONLY
vShow=vec3(1.-smoothstep(${D0}.,${D1}.,d0),1.,d0);
#else
vShow=vec3(1.-smoothstep(${M0}.,${M1}.,d0),1.,d0);
#endif
 if(vShow.x>=1.||iU.z>keep) s=0.;
vec3 ce=pb+vec3(0.,sz.y*s,0.);
#ifdef DEPTH_ONLY
 vec3 dir=uSun;
#else
 vec3 dir=normalize(uEye-ce);
#endif
vec3 r0,u0; axes(normalize(dir),r0,u0); vec3 off=(r0*position.x+u0*position.y)*sz.x; vec3 dl=turn(dir,-yaw); dl.y=max(dl.y,.02); dl/=abs(dl.x)+dl.y+abs(dl.z); vec2 f=(vec2(dl.x+dl.z,dl.x-dl.z)*.5+.5)*${(GRID - 1).toFixed(1)}; vec2 g=min(floor(f),${GRID - 2}.); f-=g;
vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y); vec2 g1=g,g2=g; float w1=-1.,w2=-1.;
for(int i=0;i<4;i++){ vec2 gi=g+vec2(float(i&1),float(i>>1)); float wi=w[i]; if(wi>w1){ w2=w1; g2=g1; w1=wi; g1=gi; } else if(wi>w2){ w2=wi; g2=gi; } }
vec3 lo=turn(off,-yaw); vF=vec4(frameUv(g1,sp,lo,sz.x),frameUv(g2,sp,lo,sz.x)); vMix=vec2(w2/max(w1+w2,1e-4),s); vTint=treeTint(sp,iU.y)*(.88+.24*fract(iU.y*17.)); vTint=mix(vTint,vec3(.86,.98,.62)*(.9+.2*fract(iU.y*17.)),smoothstep(250.,1500.,d0)*.7);     // far off, crowns melt into the woods painted on the land
 vTurn=vec2(cos(yaw),sin(yaw));
vec3 transformed=s>0.?ce+off*s+dir*sz.z*.35*s:vec3(0.,-1e5,0.);`;
const FARF = `uniform sampler2D uFC,uFA,uFN; varying vec4 vF; varying vec2 vMix; varying vec3 vShow; varying vec3 vTint; varying vec2 vTurn; float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float farA(){ vec2 q=vF.xy*vec2(${COLS * GRID * 128}.,${ROWS * GRID * 128}.); vec2 a=dFdx(q),b=dFdy(q); float l=clamp(.5*log2(max(dot(a,a),dot(b,b))),0.,5.); return mix(texture2D(uFA,vF.xy).r,texture2D(uFA,vF.zw).r,vMix.x)*(1.+.07*l); }`;
function farMat(dep) {
  const m = dep ? new T.MeshDepthMaterial({ side: T.DoubleSide, alphaTest: .46 }) : new T.MeshStandardMaterial({ alphaTest: .46, alphaToCoverage: true, roughness: .85, envMapIntensity: .75 }); if (dep) m.defines = { ...m.defines, DEPTH_ONLY: 1 };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FARV).replace('#include <begin_vertex>', FARB).replace('#include <shadowmap_vertex>', '#if NUM_DIR_LIGHT_SHADOWS>0\nvDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(pb+vec3(0.,sz.w*s*.6,0.)+off*s*.5+uSun*sz.x*1.6*s,1.);\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FARF).replace('#include <map_fragment>', `if(ign(gl_FragCoord.xy)<vShow.x) discard; diffuseColor.a=farA();${dep ? '' : 'diffuseColor.rgb=mix(texture2D(uFC,vF.xy).rgb,texture2D(uFC,vF.zw).rgb,vMix.x)*vTint; float lu=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(vec3(lu),diffuseColor.rgb,.82)*vec3(.56,.60,.54);'}`);
    if (!dep) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', `vec3 nl=normalize(mix(texture2D(uFN,vF.xy).xyz,texture2D(uFN,vF.zw).xyz,vMix.x)*2.-1.); nl=vec3(vTurn.x*nl.x+vTurn.y*nl.z,nl.y,vTurn.x*nl.z-vTurn.y*nl.x); vec3 normal=normalize((viewMatrix*vec4(nl,0.)).xyz); diffuseColor.rgb*=mix(.34,1.08,nl.y*.5+.5); vec3 nonPerturbedNormal=normal;`).replace('#include <lights_fragment_end>', GLOW('true', .3)); };
  return m;
}
const V3 = (x, y, z) => [x, y, z], nrm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// a card whose foot is at p, growing along u, facing n
const stick = (k, p, u, n, s, cell, ao, r, f0, f1, ar) => { u = nrm(u); const w = nrm(cross(u, n)); k.card(p, w, u, nrm(n), s, CELLS[cell], ao, r() * 256 | 0, f0, f1, ar); };
const lathe = (k, pts, layer, seg = 14, y = 0) => k.add(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg), layer, new T.Matrix4().makeTranslation(0, y, 0));
const box = (k, w, h, d, x, y, z, layer, ao) => k.add(new T.BoxGeometry(w, h, d), layer, new T.Matrix4().makeTranslation(x, y, z), ao);
const pot = (k, h = .34, r = .2) => { lathe(k, [[.001, 0], [r * .7, 0], [r * .95, h * .82], [r * 1.12, h * .82], [r * 1.12, h], [r * .98, h], [r * .92, h * .86]], 240, 16); lathe(k, [[r * .95, h * .88], [.001, h * .9]], 243, 12); };
const tub = (k, w = .46, h = .42) => { box(k, w, h, w, 0, h / 2, 0, 241); box(k, w + .04, .04, w + .04, 0, h - .02, 0, 241); box(k, w - .05, .01, w - .05, 0, h + .003, 0, 243); };
const ball = (k, cy, R, n, s, cell, seed, sq = 1, low = -.5) => { const r = rand(seed); for (let i = 0; i < n; i++) { const y = 1 - (1 - low) * (i + .5) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = [Math.cos(a) * q, y * sq, Math.sin(a) * q], j = nrm([d[0] + (r() - .5) * .5, d[1] + (r() - .5) * .5 + .25, d[2] + (r() - .5) * .5]), t = nrm(cross(j, [r() - .5, r() - .5, r() - .5])), rr = R * (.86 + r() * .14); stick(k, [d[0] * rr - j[0] * s * .25 - t[0] * s * .4, cy + d[1] * rr - t[1] * s * .4 - j[1] * s * .25, d[2] * rr - j[2] * s * .25 - t[2] * s * .4], [t[0] + j[0] * .35, t[1] + j[1] * .35, t[2] + j[2] * .35], [d[0], d[1] + .2, d[2]], s * (.8 + r() * .4), cell, 130 + 125 * Math.max(0, Math.min(1, y * .6 + .55)), r, .2, .35); } };
const PLANTS = {
  bush() { const k = new Mesh4(), r = rand(5); for (let i = 0; i < 90; i++) { const a = i * 2.4, t = Math.sqrt(r()), e = .25 + r() * 1.1, d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], p = [d[0] * t * .62, .02 + d[1] * t * .75, d[2] * t * .62]; stick(k, p, [d[0] + (r() - .5) * .6, d[1] + .45, d[2] + (r() - .5) * .6], [d[0] + (r() - .5), .7, d[2] + (r() - .5)], .5 + r() * .22, 'bush', 90 + 165 * t, r, .3, .7); } return k.geo(); },
  // one metre of clipped hedge along x
  hedge() { const k = new Mesh4(), r = rand(9); box(k, 1, .86, .48, 0, .43, 0, 244); for (let i = 0; i < 140; i++) { const f = r(), x = (i / 140 - .5) + (r() - .5) * .1, s = .27 + r() * .06; if (f < .3) stick(k, [x, .84, (r() - .5) * .46], [r() - .5, .35, r() - .5], [(r() - .5) * .5, 1, (r() - .5) * .5], s, 'box', 255, r, .1, .2); else { const z = f < .65 ? 1 : -1, y = r() * .8; stick(k, [x, y, z * .262], [(r() - .5) * 1.2, .8, z * .3], [(r() - .5) * .6, .3, z], s, 'box', 120 + 135 * y, r, .1, .2); } } return k.geo(); },
  boxball() { const k = new Mesh4(); tub(k); k.add(new T.IcosahedronGeometry(.27, 2).toNonIndexed && new T.SphereGeometry(.27, 12, 8), 244, new T.Matrix4().makeTranslation(0, .72, 0)); ball(k, .72, .31, 130, .2, 'box', 3, 1, -.9); return k.geo(); },
  // a clipped shrub in the ground, a metre across
  shrub() { const k = new Mesh4(); k.add(new T.SphereGeometry(.46, 10, 7), 244, new T.Matrix4().makeTranslation(0, .42, 0)); ball(k, .42, .52, 150, .3, 'box', 5, .9, -.8); return k.geo(); },
  mumpot() { const k = new Mesh4(); pot(k, .3, .19); ball(k, .42, .24, 46, .3, 'mum', 7, .85, -.25); return k.geo(); },
  geranium() { const k = new Mesh4(); pot(k, .26, .15); ball(k, .38, .19, 34, .26, 'geran', 8, .85, -.2); return k.geo(); },
  grasspot() { const k = new Mesh4(), r = rand(4); pot(k, .42, .24); for (let i = 0; i < 16; i++) { const a = i * 2.4; stick(k, [Math.cos(a) * .05, .36, Math.sin(a) * .05], [Math.cos(a) * .55, 1, Math.sin(a) * .55], [Math.cos(a), .6, Math.sin(a)], .72, 'grass', 235, r, .1, .9, .8); } return k.geo(); },
  tuft() { const k = new Mesh4(), r = rand(6); for (let i = 0; i < 5; i++) { const a = i * 1.257; stick(k, [Math.cos(a) * .08, -.02, Math.sin(a) * .08], [Math.cos(a) * .35, 1, Math.sin(a) * .35], [Math.cos(a) * .5, 1, Math.sin(a) * .5], .42 + r() * .16, 'grass', 235, r, .1, .9, 1.1); } return k.geo(); },
  reeds() { const k = new Mesh4(), r = rand(8); for (let i = 0; i < 7; i++) { const a = i * 2.4, d = .5 * Math.sqrt(r()); stick(k, [Math.cos(a) * d, -.15, Math.sin(a) * d], [(r() - .5) * .16, 1, (r() - .5) * .16], [Math.cos(a), .4, Math.sin(a)], 1.9 + r() * .7, 'reed', 240, r, .1, 1, .62); } return k.geo(); },
  // ivy over a wall: 1 m wide, 1 m high, the wall is at z=0 and faces +z
  ivy() { const k = new Mesh4(), r = rand(12); for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * .33 + (r() - .5) * .2, y = (i / 3 | 0) * .3 - .06; stick(k, [x, y, .03 + r() * .05], [(r() - .5) * .5, 1, .06], [(r() - .5) * .5, .35, 1], .52 + r() * .12, 'ivy', 210 + r() * 45, r, .1, .25); } return k.geo(); },
  // a Tbilisi yard arbour, 3 by 3 metres, grape vine over iron pipes
  arbour() { const k = new Mesh4(), r = rand(21); for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) box(k, .05, 2.4, .05, x, 1.2, z, 241); for (let i = -2; i <= 2; i++) { box(k, 3.1, .035, .035, 0, 2.4, i * .75, 241); box(k, .035, .035, 3.1, i * .75, 2.38, 0, 241); } for (const s of [-1, 1]) k.add(new T.CylinderGeometry(.03, .055, 2.5, 6), 5, new T.Matrix4().makeRotationZ(.05 * s).setPosition(s * 1.38, 1.2, s * 1.42)); for (let i = 0; i < 90; i++) { const x = (r() - .5) * 3.3, z = (r() - .5) * 3.3, hang = r() < .25; stick(k, [x, 2.42 + r() * .12, z], [r() - .5, hang ? -.9 : .15, r() - .5], [(r() - .5) * .6, 1, (r() - .5) * .6], .55 + r() * .25, 'vine', 170 + r() * 85, r, .1, .4); } return k.geo(); },
  // one fallen leaf, a little folded; the shader picks which of sixteen
  leaf() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, .1, -.5, 0, .02, -.5, .5, .13, -.5, -.5, .16, .5, 0, .03, .5, .5, .07, .5], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([-.3, .95, 0, 0, 1, 0, .3, .95, 0, -.3, .95, 0, 0, 1, 0, .3, .95, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, .5, 0, 1, 0, 0, 1, .5, 1, 1, 1], 2)); g.setAttribute('aX', new T.BufferAttribute(new Uint8Array(24).map((_, i) => [0, 255, 255, 128][i % 4]), 4)); g.setIndex([0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5]); return g; }
};
const REACH = { leaf: 55, tuft: 75, default: 125 };
const h1 = i => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); }, cell2 = (x, z, k) => h1(Math.floor(x / k) * 157.31 + Math.floor(z / k) * 311.7 + k);
// Which tree stands there: streets are planted in rows of one kind, with the odd replacement
function species(k, x, z, i) {
  if (k > 31) return k % 32 % 14; // a landmark names the species itself (32 + number, 64 + number: a big one)
  const h = h1(i + .5), row = h < .16 ? h1(i * 3.1) : cell2(x + 40 * Math.sin(z * .01), z, 130);
  if (k === 0) return h > .95 ? 10 : row < .3 ? 0 : row < .44 ? 1 : row < .6 ? 2 : row < .7 ? 3 : row < .8 ? 4 : row < .87 ? 6 : row < .91 ? 7 : row < .95 ? 9 : 13;
  if (k === 3) return h > .88 ? 1 : 0; // the avenue: planes only
  if (k === 4) return h < .5 ? 7 : h < .72 ? 3 : h < .82 ? 8 : h < .9 ? 13 : 2; // gardens
  if (k === 1) return h < .4 ? 5 : h < .72 ? 6 : h < .79 ? 4 : h < .85 ? 8 : h < .91 ? 7 : h < .96 ? 9 : 3;
  const g = cell2(x, z, 75); return g < .3 ? (h < .8 ? 13 : 11) : h < .5 ? 11 : h < .9 ? 12 : 13;
}
export class Green {
  constructor(scene, tex) {
    this.scene = scene; scene.userData.green = this; this.held = new Map(); this.eye = new T.Vector3(1e9, 0, 0); this.dir = new T.Vector3(); this.q = 1; this.fr = new T.Frustum(); this.sph = new T.Sphere(); this.pm = new T.Matrix4();
    /* heights of the coarse land; tile() sets each tree on the finished ground once its tile is laid, asking for all at once laid the street beds of the whole city */ const t = W.t, n = t.n, A = this.A = new Float32Array(n * 4), U = this.U = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { const x = t.x[i], z = t.z[i], s = species(t.k[i], x, z, i), a = h1(i), b = h1(i + .37); A[4 * i] = x; A[4 * i + 1] = (W.hg || W.h)(x, z) + (W.bank ? W.bank(x, z) : 0); A[4 * i + 2] = z; A[4 * i + 3] = t.s?.[i] || (t.k[i] > 63 ? .98 : t.k[i] === 0 ? .7 : .74) + (s === 10 ? .25 : .42) * a; U[4 * i] = b * 256; U[4 * i + 1] = Math.min(255, (h1(i + .71) * .6 + cell2(x, z, 90) * .4) ** 1.3 * 256); U[4 * i + 3] = s; }
    this.root = new T.Group(); this.far = new T.Group(); this.root.matrixAutoUpdate = this.far.matrixAutoUpdate = false; scene.add(this.root, this.far);
    const old = scene.onBeforeRender; scene.onBeforeRender = (R, s, cam, rt) => { old.call(scene, R, s, cam, rt); this.look(cam); };
    const near = loaded.then(() => this.grown()); this.ready = farIn.then(() => { this.build(); if (PATIENT) return near; near.catch(e => console.error('green', e)); });
  }
  grown() {
    const mat = { near: leafy([-2, -1, N0, N1], { tree: true, near: true }), mid: leafy([N0, N1, M0, M1], { tree: true }), dep: leafy([-2, -1, D0, D1], { tree: true, dep: true }) };
    const set = (g, cap) => { const q = new T.InstancedBufferGeometry(); q.index = g.index; for (const a in g.attributes) q.attributes[a] = g.attributes[a]; const t = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4), u = new T.InstancedBufferAttribute(new Uint8Array(cap * 4), 4, true); t.setUsage(T.DynamicDrawUsage); u.setUsage(T.DynamicDrawUsage); q.setAttribute('iT', t); q.setAttribute('iU', u); q.instanceCount = 0; return { t, u, g: q, cap, n: 0, list: new Int32Array(cap) }; };
    this.near = SPECIES.map(s => set(geos[s + 'near'], 120)); this.mid = SPECIES.map(s => set(geos[s + 'mid'], 900)); this.dark = SPECIES.map(s => set(geos[s + 'dark'], 400));
    const mesh = (L, m) => { const o = new T.Mesh(L.g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.receiveShadow = true; o.name = 'tree'; o.userData.rings = 7; this.root.add(o); return o; };
    this.near.forEach(L => L.m = mesh(L, mat.near));
    this.mid.forEach(L => L.m = mesh(L, mat.mid));
    // a lighter tree that only the sun sees throws the shadows, all round the eye; beyond 75 m the far quads do it
    this.dark.forEach(L => { const o = L.m = mesh(L, mat.mid); o.castShadow = true; o.customDepthMaterial = mat.dep; o.onBeforeRender = () => { L.g.instanceCount = 0; }; o.onBeforeShadow = () => { L.g.instanceCount = L.n; }; });
    this.mat = mat; this.eye.x = 1e9;
  }
  build() {
    const { A, U } = this, B = this.blk = [], I = this.idx = new Int32Array(W.t.n); this.banks(); if (!uni.uFC.value) return;
    const quad = new T.PlaneGeometry(2, 2), mat = farMat(), dep = farMat(true), K = 6, F = W.tFirst;
    for (let bz = 0; bz < W.TZ; bz += K) for (let bx = 0; bx < W.TX; bx += K) {
      const L = []; let y0 = 1e9, y1 = -1e9; for (let j = bz; j < Math.min(W.TZ, bz + K); j++) for (let i = bx; i < Math.min(W.TX, bx + K); i++) { const q = j * W.TX + i; for (let b = F[q]; b < F[q + 1]; b++) { L.push(b); y0 = Math.min(y0, A[4 * b + 1]); y1 = Math.max(y1, A[4 * b + 1]); } } const n = L.length; if (!n) continue;
      const r = rand(bz * 977 + bx + 1); for (let i = n - 1; i > 0; i--) { const j = r() * (i + 1) | 0, q = L[i]; L[i] = L[j]; L[j] = q; }
      const a = new Float32Array(n * 4), u = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const b = 4 * L[i]; I[L[i]] = i; for (let c = 0; c < 4; c++) { a[4 * i + c] = A[b + c]; u[4 * i + c] = U[b + c]; } u[4 * i + 2] = 255 * i / n; }
      const g = new T.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.normal = quad.attributes.normal; g.attributes.uv = quad.attributes.uv; g.setAttribute('iT', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('iU', new T.InstancedBufferAttribute(u, 4, true)); g.instanceCount = n;
      const h = K * TS / 2, x = W.X0 + bx * TS + h, z = W.Z0 + bz * TS + h; g.boundingSphere = new T.Sphere(new T.Vector3(x, (y0 + y1) / 2, z), Math.hypot(h, h, (y1 - y0) / 2 + 12)); const m = new T.Mesh(g, mat); m.receiveShadow = m.castShadow = true; m.customDepthMaterial = dep; m.matrixAutoUpdate = false; B[bz / K * 1000 + bx / K] = g; m.userData = { n, x, z, h, y0, y1, c: n };
      // each ring of the sun's picture takes only the blocks it can hold
      m.onBeforeShadow = (_, o, c, sc) => { const w = (sc.right - sc.left) * .75 + 60; g.instanceCount = w > D0 && Math.hypot(Math.max(0, Math.abs(this.eye.x - x) - h), Math.max(0, Math.abs(this.eye.z - z) - h)) < w ? m.userData.c : 0; }; m.onAfterShadow = () => { g.instanceCount = m.userData.c; }; this.far.add(m);
    }
    this.eye.x = 1e9; this.thin();
  }
  // Called before every picture: hand out the near and middle places again once the eye has moved or turned
  look(cam) {
    if (!cam.isPerspectiveCamera) return; const p = _p.setFromMatrixPosition(cam.matrixWorld), d = cam.getWorldDirection(_d), jump = p.distanceTo(this.eye); uni.uEye.value.copy(p);
    if (!this.sun) this.sun = this.scene.children.find(o => o.isDirectionalLight); if (this.sun) uni.uSun.value.copy(this.sun.position).sub(this.sun.target.position).normalize();
    if (jump > 1.2 || d.dot(this.dir) < .9986 || this.fov !== cam.fov || this.aspect !== cam.aspect) { this.fov = cam.fov; this.aspect = cam.aspect; if (jump > 150) this.thin(p); this.eye.copy(p); this.dir.copy(d); if (this.mat) this.fill(cam); }
    if (this.mat) this.plants(p, jump > 60);
  }
  fill(cam) {
    const { A, U, near, mid, dark, eye: p, sph } = this, F = W.tFirst, R = M1 + 4; for (const L of near) L.n = 0; for (const L of mid) L.n = 0; for (const L of dark) L.n = 0;
    this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const i0 = Math.max(0, Math.floor((p.x - R - W.X0) / TS)), i1 = Math.min(W.TX - 1, Math.floor((p.x + R - W.X0) / TS)), j0 = Math.max(0, Math.floor((p.z - R - W.Z0) / TS)), j1 = Math.min(W.TZ - 1, Math.floor((p.z + R - W.Z0) / TS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let q = j * W.TX + i, b = F[q]; b < F[q + 1]; b++) {
      const o = 4 * b, dx = A[o] - p.x, dy = A[o + 1] - p.y, dz = A[o + 2] - p.z, dd = dx * dx + dy * dy + dz * dz; if (dd > R * R) continue;
      const s = U[o + 3], z = A[o + 3], dist = Math.sqrt(dd); sph.center.set(A[o], A[o + 1] + TALL[s] * z * .5, A[o + 2]); sph.radius = FRAME[s] * z + 1.5 + dist * .06; const seen = this.fr.intersectsSphere(sph), N = near[s], M = mid[s], D = dark[s];
      if (dist < N1 + 2 && seen && N.n < N.cap) N.list[N.n++] = b; if (seen && dist > N0 - 2) if (M.n < M.cap) M.list[M.n++] = b; if (dist < D1 + 2 && D.n < D.cap) D.list[D.n++] = b;
    }
    const put = (L, b, k) => { const t = L.t.array, u = L.u.array, o = 4 * b; for (let c = 0; c < 4; c++) { t[4 * k + c] = A[o + c]; u[4 * k + c] = U[o + c]; } }, send = (L, n) => { for (const a of [L.t, L.u]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = n > 0; } };
    for (const S of [near, mid, dark]) for (const L of S) { for (let i = 0; i < L.n; i++) put(L, L.list[i], i); send(L, L.n); L.g.instanceCount = L.n; L.m.visible = L.n > 0; }
  }
  banks() { this.shore = new Map(); const q = rand(4); for (const w of W.water || []) if (!w.r) for (const p of w.p) for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let s = 0; s < l; s += 1.1) { const x = a[0] + (c[0] - a[0]) * s / l, z = a[1] + (c[1] - a[1]) * s / l; if (cell2(x, z, 23) < .5) continue; const k = Math.floor((z - W.Z0) / TS) * W.TX + Math.floor((x - W.X0) / TS); if (!this.shore.has(k)) this.shore.set(k, []); this.shore.get(k).push([x + (q() - .5) * 1.6, a[2] - .1, z + (q() - .5) * 1.6, q() * 6.28, .8 + q() * .5]); } } }
  thin(p = this.lp) { if (!p) return; uni.uKeep.value = this.q; for (const m of this.far.children) { const u = m.userData, d = Math.hypot(Math.max(0, Math.abs(p.x - u.x) - u.h), Math.max(0, p.y - u.y1), Math.max(0, Math.abs(p.z - u.z) - u.h)); u.c = Math.min(u.n, Math.ceil(u.n * Math.max(.06, Math.min(1, (620 / Math.max(d, 1)) ** 1.15) * this.q)) + 1); m.geometry.instanceCount = u.c; } }
  lod(p, q = 1) { (this.lp ||= new T.Vector3()).copy(p); this.q = .55 + .45 * q; this.thin(p); for (const h of this.held.values()) if (h.done) for (const m of h.g.children) m.visible = Math.hypot(Math.max(0, Math.abs(p.x - h.x) - 100), p.y - h.y, Math.max(0, Math.abs(p.z - h.z) - 100)) < m.userData.reach; }
  // Trees need no tiles; a tile only keeps a place for its small plants, which grow when somebody comes near.
  settle(id) {
    if ((this.set ||= new Set()).has(id)) return; this.set.add(id); const { A } = this, F = W.tFirst, t = W.t, g = this.blk?.[Math.floor((id / W.TX | 0) / 6) * 1000 + Math.floor(id % W.TX / 6)], a = g?.attributes.iT; let lo = 1e9, hi = -1;
    for (let b = F[id]; b < F[id + 1]; b++) { const y = W.h(t.x[b], t.z[b]) + (W.bank ? W.bank(t.x[b], t.z[b]) : 0); if (Math.abs(y - A[4 * b + 1]) < .004) continue; A[4 * b + 1] = y; if (a) { const i = this.idx[b]; a.array[4 * i + 1] = y; lo = Math.min(lo, i); hi = Math.max(hi, i); } }
    if (hi >= 0) { a.needsUpdate = true; this.eye.x = 1e9; }
  }
  tile(id, group) { this.settle(id); const g = new T.Group(); g.matrixAutoUpdate = false; group.add(g); const x = W.X0 + (id % W.TX + .5) * TS, z = W.Z0 + (Math.floor(id / W.TX) + .5) * TS; this.held.set(id, { id, g, x, z, y: W.h(x, z), group }); }
  plants(p, now) {
    if (!geos.leaf) return; let best = null, bd = 130; for (const [id, h] of this.held) { if (!h.group.parent && h.seen) { this.held.delete(id); continue; } if (h.group.parent) h.seen = 1; if (h.done) continue; const d = Math.hypot(Math.max(0, Math.abs(p.x - h.x) - 100), Math.max(0, Math.abs(p.z - h.z) - 100), Math.max(0, p.y - h.y - 30)); if (now ? d < 60 : d < bd) { if (now) { this.grow(h, true); } else { bd = d; best = h; } } } if (best) this.grow(best);
  }
  // Instances of one plant: list of [x, y, z, yaw, size, (tilt x, tilt z, stretch y)]. Others may use it for pots, ivy, arbours: green.put(group, 'mumpot', list)
  put(group, kind, L) {
    if (!L.length) return null; this.pmat ||= {}; const small = kind === 'leaf', reach = REACH[kind] || REACH.default, mt = this.pmat[kind] ||= { m: small ? fallenMat(reach) : leafy([-2, -1, reach * .75, reach * .95], { near: !['tuft', 'reeds'].includes(kind), sway: { tuft: .07, reeds: .3, grasspot: .06 }[kind] || .015 }), d: small ? null : leafy([-2, -1, 90, 110], { dep: true, sway: { reeds: .3 }[kind] || .015 }) };
    if (kind === 'tuft' || kind === 'reeds') mt.m.color.setRGB(.62, .72, .5);
    const m = new T.InstancedMesh(geos[kind], mt.m, L.length); L.forEach((a, i) => { _q.setFromEuler(_e.set(a[5] || 0, a[3], a[6] || 0, 'YXZ')); _s.set(a[8] ?? a[4], a[4] * (a[7] || 1), a[4]); m.setMatrixAt(i, _m.compose(_v.set(a[0], a[1], a[2]), _q, _s)); }); m.computeBoundingSphere(); m.receiveShadow = true; if (mt.d && kind !== 'tuft' && kind !== 'shrub') { m.castShadow = true; m.customDepthMaterial = mt.d; } m.matrixAutoUpdate = false; m.name = kind; m.userData.reach = reach; m.userData.rings = 3; group.add(m); return flock(m);
  }
  // Sowing a tile is cut into steps, about 2.5 ms of them per picture
  grow(h, all) { h.job ||= this.sow(h); const t0 = performance.now(); let q; do q = h.job.next(); while (!q.done && (all || performance.now() - t0 < 2.5)); if (q.done) { h.done = 1; h.job = null; } if (!all) this.ms = Math.max(this.ms || 0, performance.now() - t0); }
  *sow(h) {
    const { id } = h, x0 = h.x - 100, z0 = h.z - 100, r = rand(id * 7 + 3), F = W.tFirst, { A, U } = this, L = { leaf: [], tuft: [], bush: [], shrub: [], hedge: [], reeds: [], ivy: [], arbour: [], mumpot: [], boxball: [], geranium: [], grasspot: [] };
    // rough 2 m map of what is taken: 1 road, 2 house
    const G = new Uint8Array(1e4), mark = (x, z, v) => { const i = (x - x0) / 2 | 0, j = (z - z0) / 2 | 0; if (x >= x0 && z >= z0 && i < 100 && j < 100) G[j * 100 + i] |= v; }, at = (x, z) => { const i = (x - x0) / 2 | 0, j = (z - z0) / 2 | 0; return x < x0 || z < z0 || i > 99 || j > 99 ? 3 : G[j * 100 + i]; };
    for (const q of lowDecks(id)) { const dx = q[2] - q[0], dz = q[3] - q[1], l = Math.hypot(dx, dz) || 1, w = q[4] + .4; for (let s = 0; s < l + 1.5; s += 1.5) for (let o = -w; o < w + 1.5; o += 1.5) { const t = Math.min(l, s), u = Math.min(w, o); mark(q[0] + (dx * t - dz * u) / l, q[1] + (dz * t + dx * u) / l, 1); } }
    const kerb = []; for (const e of W.tileEdges[id]) { if (e.tu || e.br) continue; const hw = e.w / 2, pave = W.ave?.has(e) ? 3.3 : e.c === 8 ? 3.6 : .5; for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; for (let s = 0; s < l; s += 1.6) { const px = ax + dx * s / l, pz = az + dz * s / l; if (px < x0 - 9 || pz < z0 - 9 || px > x0 + 209 || pz > z0 + 209) continue; for (let o = -hw - pave; o <= hw + pave; o += 1.6) mark(px + nx * o, pz + nz * o, 1); if (e.c < 9 && e.c > 0) for (const sd of [-1, 1]) if (r() < .8) kerb.push([px + nx * sd * (hw - .12 - r() * .35), pz + nz * sd * (hw - .12 - r() * .35)]); } } }
    for (let b = W.bFirst[id]; b < W.bFirst[id + 1]; b++) { const B = W.b, c = Math.cos(B.a[b]), s = Math.sin(B.a[b]), w = B.w[b] / 2 + .6, d = B.d[b] / 2 + .6; for (let u = -w; u <= w; u += 1.7) for (let v = -d; v <= d; v += 1.7) mark(B.x[b] + c * u - s * v, B.z[b] + s * u + c * v, 2); }
    for (const [cx, cz, R, f] of W.bald || []) if (Math.abs(cx - x0 - 100) < R + 100 && Math.abs(cz - z0 - 100) < R + 100) for (let j = 0; j < 100; j++) for (let i = 0; i < 100; i++) if (f(x0 + i * 2 + 1, z0 + j * 2 + 1)) G[j * 100 + i] = 3; // sports fields of the hand-made stadiums
    yield;
    // fallen leaves: a scatter under every crown, drifts along the kerb beside trees
    const near = new Uint8Array(400), leaf = (x, z, y = 0) => { if (L.leaf.length < 2600 && !(at(x, z) && taken(x, z)) && x > x0 && z > z0 && x < x0 + 200 && z < z0 + 200) L.leaf.push([x, W.h(x, z) + .012 + y, z, r() * 6.28, .1 + r() * .09, (r() - .5) * .3, (r() - .5) * .3]); };
    for (let b = F[id]; b < F[id + 1]; b++) { const s = U[4 * b + 3]; if (s > 10) continue; const x = A[4 * b], z = A[4 * b + 2], R = WIDE[s] * A[4 * b + 3] * 1.15, n = W.t.k[b] % 3 ? 8 : 46; near[Math.min(19, (z - z0) / 10 | 0) * 20 + Math.min(19, (x - x0) / 10 | 0)] = 1; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R; leaf(x + Math.cos(a) * d, z + Math.sin(a) * d); } }
    for (const [x, z] of kerb) { const i = (x - x0) / 10 | 0, j = (z - z0) / 10 | 0; if (i < 0 || j < 0 || i > 19 || j > 19) continue; const k = near[j * 20 + i] ? 4 : r() < .3 ? 1 : 0; for (let q = 0; q < k; q++) if (r() < .7) leaf(x + (r() - .5) * .5, z + (r() - .5) * .5, r() * .02); }
    yield;
    // grass, bushes and clipped hedges in the parks
    for (const g of W.tileGround[id]) {
      yield;
      if (g.k !== 1 && g.k !== 7 && g.k !== 2) continue; const lines = g.k === 2 ? 10 : 34, bz0 = Math.max(z0, g.box[1]), bz1 = Math.min(z0 + 200, g.box[3]); if (bz1 <= bz0) continue;
      for (let q = 0; q < lines * (bz1 - bz0) / 200 + 1; q++) { const z = bz0 + r() * (bz1 - bz0), X = []; for (const p of g.r) for (let j = 0, m = p.length, k = m - 2; j < m; k = j, j += 2) { const za = p[k + 1], zb = p[j + 1]; if (za > z !== zb > z) X.push(p[k] + (z - za) / (zb - za) * (p[j] - p[k])); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) { const a = Math.max(X[i], x0), b = Math.min(X[i + 1], x0 + 200); for (let x = a + r() * 3; x < b; x += 1 + r() * 7) { const zz = z + (r() - .5) * 3; if (at(x, zz)) continue; const n = r() < .5 ? 3 : 1; if (L.tuft.length < 700) for (let c = 0; c < n; c++) { const tx = x + (r() - .5) * 1.2, tz = zz + (r() - .5) * 1.2; if (!at(tx, tz)) L.tuft.push([tx, W.h(tx, tz), tz, r() * 6.28, .5 + r() * .75]); } if (r() < (g.k === 2 ? .12 : .045) && L.bush.length < 90) L.bush.push([x, W.h(x, zz) - .05, zz, r() * 6.28, .8 + r() * 1.1]); } } }
      if (g.k === 1 && cell2(g.box[0], g.box[1], 3) < .4 && (g.box[2] - g.box[0]) * (g.box[3] - g.box[1]) < 6e4) for (const p of g.r) for (let j = 0, m = p.length, k = m - 2; j < m; k = j, j += 2) { const dx = p[j] - p[k], dz = p[j + 1] - p[k + 1], l = Math.hypot(dx, dz), n = Math.floor(l); if (n < 4) continue; const a = Math.atan2(-dz, dx); for (let i = 2; i < n - 1 && L.hedge.length < 140; i++) { const x = p[k] + dx * (i + .5) / n, z = p[k + 1] + dz * (i + .5) / n; if (x < x0 || z < z0 || x > x0 + 200 || z > z0 + 200 || at(x, z)) continue; L.hedge.push([x, W.h(x, z) - .06, z, a, 1, 0, 0, .92 + .1 * r()]); } }
    }
    yield;
    // the strip between two carriageways: clipped shrubs in a row, grass under them. Seen from the saddle, so no bush stands near a junction
    for (const [x, z, h, dx, dz, s] of medians(id)) { if (s < 10 || x < x0 || z < z0 || x > x0 + 200 || z > z0 + 200) continue; const w = Math.max(.35, h - .75), v = Math.floor((x * dx + z * dz) / 4); if (v % 3 === 0 && L.shrub.length < 90) L.shrub.push([x, W.h(x, z) - .04, z, r() * 6.28, .95 + r() * .5]); if (L.tuft.length < 900) for (let i = 0; i < 4; i++) { const u = (r() - .5) * 4, o = (r() - .5) * 2 * w, tx = x + dx * u - dz * o, tz = z + dz * u + dx * o; L.tuft.push([tx, W.h(tx, tz) - .03, tz, r() * 6.28, .3 + r() * .3]); } }
    yield;
    // round the blocks: grass and shrubs under the windows, rough lawn further out, nothing on the drive
    { const q = []; for (let b = W.bFirst[id]; b < W.bFirst[id + 1]; b++) if (W.b.kind[b] === 3 && W.b.h[b] > 9 && W.b.mh[b] < 3) q.push(W.outline(b)); const n = q.length ? Math.min(4200, q.length * 700) : 0, cap = Math.min(1800, L.tuft.length + 1700), bc = L.bush.length + 60;
      for (let i = 0; i < n; i++) { if (i % 90 === 89) yield; const O = q[i % q.length], j = r() * O.length | 0, a = O[j], c = O[(j + 1) % O.length], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz); if (l < 6 || r() * 40 > l) continue; const t = r(), d = i % 3 ? 9.5 + r() * 9 : 1.7 + r() * 1.9, sd = r() < .5 ? 1 : -1, x = a[0] + dx * t - dz / l * d * sd, z = a[1] + dz * t + dx / l * d * sd; if (x < x0 || z < z0 || x > x0 + 200 || z > z0 + 200 || at(x, z)) continue;
        if (d < 4 && r() < .3 && L.bush.length < bc) L.bush.push([x, W.h(x, z) - .05, z, r() * 6.28, .7 + r() * .9]); else if (L.tuft.length < cap) for (let k = 0; k < 3; k++) { const tx = x + (r() - .5) * 1.6, tz = z + (r() - .5) * 1.6; if (!at(tx, tz)) L.tuft.push([tx, W.h(tx, tz) - .02, tz, r() * 6.28, .32 + r() * .5]); } } }
    yield;
    // open country: dry grass in clumps and low scrub wherever there is neither park, street, house, square nor water
    { let free = 0; for (let i = 0; i < 1e4; i++) if (!G[i]) free++; let own = 0; for (let b = W.bFirst[id]; b < W.bFirst[id + 1]; b++) if (W.b.kind[b] === 0) own++; const low = own > 25 ? 2500 : 5500 /* the gardens of private houses are full of it too */, N = free < low ? 0 : (free - low) / (1e4 - low) * 230, no = N ? W.tileGround[id].filter(g => g.k > 2 && g.k !== 7 && g.k !== 11) : [], inIt = (x, z) => no.some(g => { let c = false; for (const p of g.r) for (let j = 0, m = p.length, k = m - 2; j < m; k = j, j += 2) if (p[k + 1] > z !== p[j + 1] > z && x < p[k] + (z - p[k + 1]) / (p[j + 1] - p[k + 1]) * (p[j] - p[k])) c = !c; return c; });
      for (let i = 0; i < N; i++) { if (i % 60 === 59) yield; const x = x0 + r() * 200, z = z0 + r() * 200; if (at(x, z) || inIt(x, z) || W.riverSD?.(x, z) < 4) continue; const n = 3 + r() * 5 | 0, R = .5 + r() * 1.6; for (let c = 0; c < n && L.tuft.length < 1300; c++) { const t = r() * 6.28, q = Math.sqrt(r()) * R, tx = x + Math.cos(t) * q, tz = z + Math.sin(t) * q; if (!at(tx, tz)) L.tuft.push([tx, W.h(tx, tz) - .02, tz, r() * 6.28, .45 + r() * .8]); } if (r() < .10 && L.bush.length < 90) L.bush.push([x, W.h(x, z) - .05, z, r() * 6.28, .5 + r() * .9]); } }
    yield;
    // reeds stand along still water, not under the river walls
    L.reeds = (this.shore.get(id) || []).filter(q => !W.noReeds?.(q[0], q[2])).slice(0, 400);
    yield;
    // ivy on old low houses, pots beside their fronts, arbours in the yards
    for (let b = W.bFirst[id]; b < W.bFirst[id + 1]; b++) {
      const B = W.b, hh = B.h[b], sd = h1(B.seed[b] + b); if (B.kind[b] > 1 || hh > 15 || sd > .3) continue; const O = W.outline(b), m = O.length, j = B.seed[b] % m, a = O[j], c = O[(j + 1) % m]; let dx = c[0] - a[0], dz = c[1] - a[1]; const l = Math.hypot(dx, dz); if (l < 3) continue; dx /= l; dz /= l; let nx = dz, nz = -dx; if ((a[0] + c[0]) / 2 + nx - B.x[b] === 0 || ((a[0] + c[0]) / 2 - B.x[b]) * nx + ((a[1] + c[1]) / 2 - B.z[b]) * nz < 0) { nx = -nx; nz = -nz; } const yaw = Math.atan2(nx, nz);
      if (sd < .09 && L.ivy.length < 160) { const w = Math.min(l - .4, 2 + r() * 4), top = Math.min(hh - .4, 2.5 + r() * 5), s0 = r() * (l - w) + .3; for (let u = 0; u < w; u += .8) { const t = top * (.45 + .55 * Math.sin((u + .6) / (w + 1.2) * 3.14)) * (.75 + .4 * r()); for (let y = 0; y < t; y += .85) { const x = a[0] + dx * (s0 + u) + nx * .02, z = a[1] + dz * (s0 + u) + nz * .02; L.ivy.push([x, W.h(a[0] + dx * s0, a[1] + dz * s0) + y, z, yaw, 1.02 + r() * .15]); } } }
      else if (sd < .2) { const k = ['mumpot', 'boxball', 'geranium', 'grasspot'][B.seed[b] % 4], s0 = l * (.2 + r() * .6); for (const o of [0, .62, 1.25]) { if (o && r() < .4) continue; const x = a[0] + dx * (s0 + o) + nx * .36, z = a[1] + dz * (s0 + o) + nz * .36; if (at(x + nx * 1.4, z + nz * 1.4) & 1 || s0 + o > l - .4) continue; L[o ? 'geranium' : k].push([x, W.h(x, z), z, yaw + r() * .3, .85 + r() * .35]); } }
      else if (hh < 9 && L.arbour.length < 5) { const x = (a[0] + c[0]) / 2 + nx * 2.4, z = (a[1] + c[1]) / 2 + nz * 2.4; if (![[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6], [0, 0]].some(([u, v]) => at(x + u, z + v))) L.arbour.push([x, W.h(x, z), z, yaw, 1]); }
    }
    for (const k in L) for (let i = 0, n = k === 'tuft' ? 1800 : 700; i < L[k].length; i += n) { yield; this.put(h.g, k, L[k].slice(i, i + n)); }
  }
}
const _p = new T.Vector3(), _d = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _v = new T.Vector3(), _m = new T.Matrix4();
function fallenMat(reach) {
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, alphaTest: .5, alphaToCoverage: true, roughness: .8, envMapIntensity: .7 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL; varying float vV; uniform vec3 uEye;').replace('#include <begin_vertex>', `vec3 pb=instanceMatrix[3].xyz; float hh=fract(pb.x*7.13+pb.z*3.71); float k=floor(hh*16.); vL=vec2(.25+(mod(k,4.)+.03+uv.x*.94)/16., 1.-(4.+(floor(k/4.)+.97-uv.y*.94)/4.)/6.); vV=.62+.5*fract(hh*91.); vec3 transformed=position*(1.-smoothstep(${reach * .6}.,${reach}.,distance(pb,uEye)));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vL; varying float vV; uniform sampler2D uLC,uLA;').replace('#include <map_fragment>', 'diffuseColor=vec4(texture2D(uLC,vL).rgb*vV*vec3(.85,.78,.72),texture2D(uLA,vL).r*1.35);').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); if(dot(normal,normalize(vViewPosition))<0.) normal=-normal; vec3 nonPerturbedNormal=normal;'); };
  return m;
}
// ---- by itself: node tools/look.mjs /tmp/green js/green.js spec.json   p.show = row | street | plants | wood | far
export async function lab({ scene, tex, p }) {
  await loaded; const X = [], show = p.show || 'row', add = (x, z, k, f = {}) => X.push({ x, z, k, ...f });
  if (show === 'row') SPECIES.forEach((_, i) => add((i - 6.5) * 9, 0, 0, { s: i, z1: 1 })); if (show === 'one') add(0, 0, 0, { s: p.s || 0, z1: 1 });
  if (show === 'street') for (let i = 0; i < 24; i++) for (const s of [-6, 6]) add(s, -i * 9 + 12, 0, { s: p.s });
  if (show === 'wood' || show === 'far') { const r = rand(3); for (let i = 0; i < (p.n || 5000); i++) add((r() - .5) * 900, (r() - .5) * 900 - 150, r() < .6 ? 1 : r() < .7 ? 2 : 0); }
  Object.assign(W, { X0: -1000, Z0: -1000, TX: 10, TZ: 10, h: () => 0, tileEdges: Array.from({ length: 100 }, () => []), tileGround: Array.from({ length: 100 }, () => []), bFirst: new Uint32Array(101), water: [] }); const B = Array.from({ length: 100 }, () => []); X.forEach(t => B[Math.floor((t.z + 1000) / TS) * 10 + Math.floor((t.x + 1000) / TS)].push(t)); const F = W.tFirst = new Uint32Array(101); B.forEach((b, i) => F[i + 1] = F[i] + b.length); const O = B.flat();
  W.t = { n: O.length, x: Float32Array.from(O, t => t.x), z: Float32Array.from(O, t => t.z), k: Uint8Array.from(O, t => t.k) };
  const g = new Green(scene, tex); O.forEach((t, i) => { if (t.s !== undefined) g.U[4 * i + 3] = t.s; if (t.z1) { g.A[4 * i + 3] = 1; if (p.tint !== undefined) g.U[4 * i + 1] = p.tint * 255; } }); await g.ready;
  if (show === 'plants') { const G = new T.Group(); scene.add(G);['bush', 'boxball', 'mumpot', 'geranium', 'grasspot', 'tuft', 'reeds'].forEach((k, i) => g.put(G, k, [[(i - 3) * 1.4, 0, 0, i, 1]])); g.put(G, 'hedge', [0, 1, 2, 3].map(i => [i - 6, 0, -3, 0, 1])); g.put(G, 'arbour', [[3, 0, -4, .2, 1]]); const iv = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3 - i % 2; j++) iv.push([-1.5 + i * .8, j * .85, -4.4, 0, 1.1]); g.put(G, 'ivy', iv); const w = new T.Mesh(new T.BoxGeometry(4, 3, .2), new T.MeshStandardMaterial({ color: 0xb8a890 })); w.position.set(-.3, 1.5, -4.52); scene.add(w); }
  if (show === 'street' || show === 'row' || show === 'one') { const G = new T.Group(); scene.add(G); g.tile(44, G); g.tile(45, G); g.tile(54, G); g.tile(55, G); }
  return () => g.lod({ x: 0, y: 2, z: 0 }, 1);
}
