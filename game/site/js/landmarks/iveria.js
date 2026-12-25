// Rose Revolution Square: the Iveria tower on its podium, the old IMELI building with the glass blade behind it, and two groups of towers of the skyline.
// Also exports the small workshop (Shape, materials, Place) that mushrooms.js uses.
import { turn, whole } from '../turn.js';
import * as T from '../../lib/three.module.js';
import { W } from '../world.js';
import { shared } from '../sky.js';
import { SCALE } from '../textures.js';
import { wall as stopWall } from '../solids.js';

/* ---------- workshop: quads with colour, material and metres on the surface ---------- */
export const S = (c, layer = -1, rough = .7, metal = 0, glow = 0) => { const k = new T.Color(c); return [k.r, k.g, k.b, layer, rough, metal, glow]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
export class Shape {
  constructor(glass) { this.glass = glass; this.P = []; this.N = []; this.C = []; this.M = []; this.U = []; this.Q = []; this.I = []; this.n = 0; this.f = [0, 0, 0, 1, 0]; this.m = S(0xffffff); this.ao = 1; }
  // Local frame: origin and turn about y
  in(x = 0, y = 0, z = 0, ry = 0) { this.f = [x, y, z, Math.cos(ry), Math.sin(ry)]; return this; }
  mat(m, ao = 1) { this.m = m; this.ao = ao; return this; }
  v(p, n, u, v, ao = 1) { const [x, y, z, c, s] = this.f, m = this.m, k = this.ao * ao; this.P.push(x + p[0] * c + p[2] * s, y + p[1], z - p[0] * s + p[2] * c); this.N.push((n[0] * c + n[2] * s) * 127, n[1] * 127, (-n[0] * s + n[2] * c) * 127); this.C.push(Math.sqrt(m[0] * k) * 255, Math.sqrt(m[1] * k) * 255, Math.sqrt(m[2] * k) * 255); if (this.glass) { this.M.push(m[3] * 25, m[4] * 25, m[5] * 50, m[6]); this.Q.push(m[7] * 255, m[8] * 255, m[9] * 255, m[10] * 255); } else this.M.push(m[3] + 16, m[4] * 100, m[5] * 100, m[6] * 25); this.U.push(u, v); return this.n++; }
  idx(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
  // a b c d against the clock seen from outside; ao: shade at each corner
  quad(a, b, c, d, uv, ao = [1, 1, 1, 1]) {
    const n = unit(cross(sub(b, a), sub(d, a))); if (!uv) { if (Math.abs(n[1]) > .7) uv = [a, b, c, d].map(p => [p[0], p[2]]); else { const l = Math.hypot(n[0], n[2]), tx = n[2] / l, tz = -n[0] / l; uv = [a, b, c, d].map(p => [p[0] * tx + p[2] * tz, p[1]]); } }
    const q = [a, b, c, d].map((p, i) => this.v(p, n, uv[i][0], uv[i][1], ao[i])); this.idx(...q); return this; }
  box(x0, y0, z0, x1, y1, z1, skip = '') {
    const a = [x0, y0, z1], b = [x1, y0, z1], c = [x1, y1, z1], d = [x0, y1, z1], e = [x0, y0, z0], f = [x1, y0, z0], g = [x1, y1, z0], h = [x0, y1, z0];
    if (!skip.includes('f')) this.quad(a, b, c, d); if (!skip.includes('b')) this.quad(f, e, h, g); if (!skip.includes('r')) this.quad(b, f, g, c); if (!skip.includes('l')) this.quad(e, a, d, h); if (!skip.includes('t')) this.quad(d, c, g, h); if (!skip.includes('d')) this.quad(e, f, b, a); return this; }
  // A curved sheet from a function of two numbers 0..1, with smooth normals
  sheet(fn, nu, nv, su = 1, sv = 1, ao) {
    const b = this.n, e = .002; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = fn(u, v), n = unit(cross(sub(fn(u + e, v), fn(u - e, v)), sub(fn(u, v + e), fn(u, v - e)))); this.v(p, n, u * su, v * sv, ao ? ao(u, v) : 1); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b + j * (nu + 1) + i; this.idx(q, q + 1, q + nu + 2, q + nu + 1); } return this; }
  // Turned on a lathe: [[radius, height]…]
  turn(x, z, pts, n = 16) { const L = pts.length - 1; for (let k = 0; k < L; k++) { const [r0, y0] = pts[k], [r1, y1] = pts[k + 1], nr = y1 - y0, ny = r0 - r1, l = Math.hypot(nr, ny) || 1, b = this.n; for (let i = 0; i <= n; i++) { const a = -i / n * 6.28319, c = Math.cos(a), s = Math.sin(a), N = [c * nr / l, ny / l, s * nr / l], u = -a * Math.max(r0, r1); this.v([x + c * r0, y0, z + s * r0], N, u, y0); this.v([x + c * r1, y1, z + s * r1], N, u, y1); } for (let i = 0; i < n; i++) { const q = b + i * 2; this.I.push(q, q + 2, q + 3, q, q + 3, q + 1); } } return this; }
  rod(a, b, r0, r1 = r0, n = 8) { const d = unit(sub(b, a)), s = unit(cross(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), t = cross(d, s), L = Math.hypot(...sub(b, a)), k = this.n; for (let i = 0; i <= n; i++) { const q = i / n * 6.28319, c = Math.cos(q), e = Math.sin(q), N = [s[0] * c + t[0] * e, s[1] * c + t[1] * e, s[2] * c + t[2] * e]; this.v([a[0] + N[0] * r0, a[1] + N[1] * r0, a[2] + N[2] * r0], N, q * r0, 0); this.v([b[0] + N[0] * r1, b[1] + N[1] * r1, b[2] + N[2] * r1], N, q * r0, L); } for (let i = 0; i < n; i++) { const q = k + i * 2; this.I.push(q, q + 2, q + 3, q, q + 3, q + 1); } return this; }
  ball(x, y, z, a, b, c, n = 8) { return this.sheet((u, v) => { const p = u * 6.28319, q = (v - .5) * 3.1406; return [x - a * Math.cos(p) * Math.cos(q), y + b * Math.sin(q), z + c * Math.sin(p) * Math.cos(q)]; }, n, n / 2 | 0); }
  // Upright walls round an outline [[x,z]…]; returns nothing. u runs on round the corners.
  ring(O, y0, y1, cap) { let u = 0; O = ccw(O); for (let i = 0; i < O.length; i++) { const a = O[i], b = O[(i + 1) % O.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [[u, y0], [u + l, y0], [u + l, y1], [u, y1]]); u += l; } if (cap) this.lid(O, y1); return this; }
  lid(O, y) { O = ccw(O); const t = T.ShapeUtils.triangulateShape(O.map(p => new T.Vector2(p[0], -p[1])), []), b = this.n; for (const p of O) this.v([p[0], y, p[1]], [0, 1, 0], p[0], p[1]); for (const [i, j, k] of t) this.I.push(b + i, b + j, b + k); return this; }
  geo() {
    const g = new T.BufferGeometry(), A = (k, a, s, C, nm) => g.setAttribute(k, new T.BufferAttribute(C.from(a), s, nm)); A('position', this.P, 3, Float32Array); A('normal', this.N, 3, Int8Array, true); A('aC', this.C, 3, Uint8Array, true); A('aM', this.M, 4, Uint8Array); A('aT', this.U, 2, Float32Array); if (this.glass) A('aQ', this.Q, 4, Uint8Array, true); g.setIndex(this.n > 65535 ? new T.BufferAttribute(Uint32Array.from(this.I), 1) : new T.BufferAttribute(Uint16Array.from(this.I), 1)); g.computeBoundingSphere(); return g; }
}
export const ccw = O => { let a = 0; for (let i = 0; i < O.length; i++) { const p = O[i], q = O[(i + 1) % O.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? O : [...O].reverse(); };
// Glass: frame colour, pane width, storey height, spandrel height, kind (0 bands, 1 flush, 2 fritted, 3 one window), tint, seed
export const GL = (frame, pw, fh, sp, kind, tint, seed = .3) => { const a = new T.Color(frame), b = new T.Color(tint); return [a.r, a.g, a.b, pw, fh, sp, kind, b.r, b.g, b.b, seed]; };

/* ---------- the two materials ---------- */
const NOISE = `float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float vn(vec2 p){ vec2 i=floor(p),f=p-i; f*=f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }
  float cov(float x,float c,float h,float w){ return clamp((min(c+h,x+.5*w)-max(c-h,x-.5*w))/w,0.,1.); }
  float lines(float x,float h,float w){ float d=abs(fract(x+.5)-.5); return max(cov(d,0.,h,w),0.)*(1.-smoothstep(.3,1.,w))+smoothstep(.3,1.,w)*h*2.; }`;
const TURN = '{ vec3 U=(viewMatrix*vec4(0.,1.,0.,0.)).xyz, Tt=cross(U,normal); float tl=length(Tt); Tt=tl>.08?Tt/tl:normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz); normal=normalize(Tt*gN.x+cross(normal,Tt)*gN.y+normal*gN.z); }';
let M = null;
export function mats(tex) {
  if (M) return M; const solid = new T.MeshStandardMaterial(), glass = new T.MeshStandardMaterial();
  solid.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTex: { value: tex.wall }, uNor: { value: tex.wallN }, uNight: shared.uNight });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aT; varying vec3 vC,vW; varying vec2 vT; flat varying vec4 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC*aC; vM=vec4(aM.x-16.,aM.yz*.01,aM.w*.04); vT=aT; vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; varying vec3 vC,vW; varying vec2 vT; flat varying vec4 vM; uniform sampler2DArray uTex,uNor; uniform float uNight; vec3 gN; float gRo,gAO; ${NOISE} const float SC[16]=float[16](${SCALE.map(v => v.toFixed(3)).join(',')});`)
      .replace('#include <map_fragment>', `
      vec3 c=vC; gN=vec3(0.,0.,1.); gRo=vM.y; gAO=1.; int ly=int(floor(vM.x+.5)); vec2 w=fwidth(vT)+1e-4; float px=max(w.x,w.y), fine=smoothstep(.06,.008,px), up=dot(normalize(vNormal),(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
      float n1=vn(vec2(vW.x+vW.z*.7,vW.y+vW.z*.4)*.35), n2=vn(vec2(vW.x+vW.z,vW.y*.3)*2.3);
      if(ly>=0){ vec2 q=vT*SC[ly]; vec4 m=texture(uNor,vec3(q,float(ly))); vec3 t=texture(uTex,vec3(q,float(ly))).rgb*2.5; c*=mix(vec3(1.),t,.85)*(.84+.22*n1+.12*n2); gN.xy+=(m.xy*2.-1.)*fine; gAO*=mix(1.,m.z,.6*fine); gRo=mix(gRo,m.w,.5*fine); if(vM.y>.5) c=mix(c,c*vec3(.62,.60,.56),smoothstep(.35,.95,up)*.45*(.4+n2)); }
      else if(ly<=-2&&ly>=-5){ // sheets laid side by side: 2 white shell panels, 3 dark cladding, 4 paving slabs, 5 standing seams
        vec2 z=ly==-2?vec2(2.4,1.8):ly==-3?vec2(1.5,.55):ly==-4?vec2(1.2,.6):vec2(.6,40.); vec2 q=vT/z; if(ly>=-4&&ly<=-3) q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q); float r=h2(id+3.), h=ly==-4?.008:ly==-5?.02:.012, j=max(lines(q.x,h/z.x,w.x/z.x),lines(q.y,h/z.y,w.y/z.y));
        float vis=smoothstep(.5,.03,px); c*=mix(1.,.93+.14*r,ly==-2?.35*vis:vis); c*=1.-j*(ly==-2?.22:.6); gN.xy+=(vec2(r,h2(id+9.))-.5)*(ly==-4?.012:.02)*vis; gRo=clamp(gRo+(r-.5)*.12,.05,1.);
        if(ly==-4){ c*=.80+.25*n1+.15*vn(vT*9.); gRo-=.1*n2; } else if(ly==-2){ c*=.93+.09*n1; float st=vn(vec2(vT.x*1.7,vT.y*.12)); c*=1.-.14*smoothstep(.55,.95,st)*(1.-abs(up)*.5); } }
      else c*=.94+.08*n1+.04*n2;
      diffuseColor.rgb=clamp(c,0.,.92);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.z;').replace('#include <normal_fragment_maps>', TURN)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vC*vM.w*uNight*vec3(1.,.86,.66);').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gAO;');
  }; solid.customProgramCacheKey = () => 'towerS';
  glass.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uNight: shared.uNight });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM,aQ; attribute vec2 aT; varying vec3 vC,vW; varying vec2 vT; flat varying vec4 vM,vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC*aC; vM=aM*vec4(.04,.04,.02,1.); vQ=aQ; vT=aT; vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vC,vW; varying vec2 vT; flat varying vec4 vM,vQ; uniform float uNight; vec3 gN,gE; float gRo,gMe,gGl; ${NOISE}
      // What stands behind the pane: floor, ceiling with lamps, walls, a curtain
      vec3 room(vec2 q,vec2 Z,vec3 d,float r,float r2,vec3 lamp,float day,float px){ d.xy+=step(abs(d.xy),vec2(1e-4))*1e-4; vec2 t2=(step(0.,d.xy)*Z-q)/d.xy; float D=4.5,t=min(min(t2.x,t2.y),D); vec3 h=vec3(q+d.xy*t,t), a=mix(vec3(.62,.58,.52),vec3(.50,.52,.52),r); float sh=1.;
        if(t<D&&t2.x<t2.y) a*=.85; else if(t<D&&d.y>0.){ a=vec3(.78); vec2 c=abs(fract(h.xz*vec2(.4,.5))-.5); sh=1.+5.*step(max(c.x,c.y),.09)*step(.01,lamp.r); } else if(t<D) a=mix(vec3(.20,.13,.09),vec3(.3,.29,.28),r2);
        else { float f=step(h.y,.75+.5*step(.5,h2(vec2(floor(h.x*1.1),r*40.)))); a=mix(a,vec3(.16,.13,.11),f*.8); a=mix(a,vec3(.33,.27,.2)*(.5+r2),step(abs(h.x-Z.x*.5),.6)*step(1.3,h.y)*step(h.y,2.1)); }
        float o=min(min(h.x,Z.x-h.x),min(h.y,Z.y-h.y)); a*=.7+.3*smoothstep(0.,.5,o); return a*(day*(.10+.9*exp(-h.z*.6))+lamp*sh/(1.+h.z*.12)); }`)
      .replace('#include <map_fragment>', `
      vec2 S=max(vM.xy,vec2(.2)), p=vT, w=fwidth(p)+1e-4; float sp=vM.z; int kd=int(vM.w+.5); if(kd==3){ S=vM.xy; } vec2 g=floor(p/S), q=p-g*S; float sd=vQ.w*91., px=max(w.x,w.y), r=h2(g+sd), r2=h2(g*1.7+sd+11.), r3=h2(g*2.3+sd+29.), tiny=smoothstep(.22,.8,max(w.x/S.x,w.y/S.y)), see=smoothstep(.35,.06,px);
      vec3 V=normalize(vViewPosition), N=normalize(vNormal), U=(viewMatrix*vec4(0.,1.,0.,0.)).xyz, Tt=normalize(cross(U,N)+vec3(1e-5)), Bt=cross(N,Tt); vec3 d=vec3(-dot(V,Tt),-dot(V,Bt),0.); d.z=sqrt(max(.02,1.-dot(d.xy,d.xy))); d/=d.z; float cs=max(dot(V,N),0.);
      float day=(1.-uNight)*.75+.01; vec3 tint=vQ.rgb*vQ.rgb; float mw=kd==1?.018:kd==2?.03:kd==3?.06:.028, ex=min(q.x,S.x-q.x), ey=min(q.y,S.y-q.y);
      float mu=lines(p.x/S.x,mw/S.x,w.x/S.x), ho=lines(p.y/S.y,mw/S.y,w.y/S.y), sl=sp>0.?mix(cov(q.y,sp*.5,sp*.5,w.y),sp/S.y,smoothstep(.4,1.,w.y/S.y)):0.; if(sp>0.&&kd!=1) ho=max(ho,cov(q.y,sp,mw,w.y));
      if(kd==3){ mu=max(cov(p.x,0.,.07,w.x),cov(p.x,S.x,.07,w.x)); ho=max(max(cov(p.y,0.,.07,w.y),cov(p.y,S.y,.07,w.y)),cov(p.y,S.y*.72,.035,w.y)); }
      // panes never hang quite flat, and each bends a little: broken-up reflections
      vec2 bend=(q/S-.5); gN=vec3((vec2(r,r2)-.5)*(kd==1?.030:.022)*(1.-tiny)+bend*(vec2(r2,r3)-.4)*.022*(1.-tiny),1.); gRo=.045; gMe=1.; gGl=1.;
      // rooms take several panes
      float nr=max(1.,floor(3.0/S.x+.5)); vec2 rg=vec2(floor(g.x/nr),g.y); float rr=h2(rg+sd+5.), rq=h2(rg*3.1+sd), lt=smoothstep(.15,.7,uNight); float share=kd==1?.24:kd==2?.72:kd==3?.28:.30; float on=step(rr,share)*lt; if(kd<2) on*=mix(step(.3,h2(g*1.31+sd+47.))*(.55+.6*r3),.7,tiny); vec3 lamp=mix(vec3(1.,.54,.22),vec3(1.,.74,.48),step(.6,rq))*(.5+.8*rq); if(kd==2) lamp=vec3(1.,.80,.54)*(.65+.35*rq);
      vec3 inn=vec3(.05)*day; float cu=0.; vec2 rp=vec2(q.x+(g.x-rg.x*nr)*S.x,q.y-sp); if(see>0.){ inn=room(rp,vec2(S.x*nr,S.y-sp),d,rr,rq,lamp*on*.75,day*.42,px); }
      float want=kd==0?.72:kd==1?.30:kd==3?.45:.12; cu=step(r,want)*step(.25*r3,fract(q.x/S.x+r2)); vec3 cl=mix(vec3(.72,.73,.70),vec3(.55,.52,.45),r2)*(.88+.09*sin(p.x*37.+r*9.+sin(p.x*9.+r2*20.)*1.6)*see); vec3 cc=cl*(day*.52+lamp*on*.34); inn=mix(inn,cc,cu*mix(.6,1.,see));
      vec3 avg=mix(vec3(.05)*day,vec3(.62)*day*.5,want*.75)+lamp*on*.40; inn=mix(avg,inn,see);
      // from afar: a few lit storeys and rooms stay single lights instead of noise
      if(tiny>0.){ float lv=exp2(ceil(log2(max(max(w.x/(S.x*nr),w.y/S.y)*1.6,1.)))); vec2 id=floor(vec2(p.x/(S.x*nr),p.y/S.y)/lv); float e=h2(id+sd); vec3 far=mix(vec3(.05)*day,vec3(.62)*day*.5,want*.75)+vec3(1.,.70,.40)*lt*smoothstep(1.-share*.9,1.,e)*.8/sqrt(lv); inn=mix(inn,far,tiny); }
      vec3 fr=vC, c=tint; float F=max(max(tint.r,tint.g),tint.b), fz=F+(1.-F)*pow(1.-cs,5.); gE=inn*(1.-fz)*mix(vec3(1.),tint/F,.55);
      if(kd==1){ gE=mix(gE,tint*.10*day,sl); c=mix(c,c*.93,sl); }
      else if(kd==2){ // printed panels, each with one dark slit somewhere, between clear ones
        float pr=step(r,.72), sx=.16+.68*r3*(1.-.32), slit=cov(q.x,S.x*sx+.06,.07,w.x)*cov(q.y,S.y*(.35+.4*r2),S.y*.24,w.y)*smoothstep(.16,.05,px); vec3 pc=vec3(.32,.47,.40)*(.72+.45*r2); float pa=pr*(1.-slit)*.72; float pm=mix(pa,.48,tiny); gE=mix(gE,pc*(day*.62+lt*.16),pm); c=mix(c,c*.7,pm); gRo=mix(gRo,.16,pm);
        gE*=1.-.75*slit*pr*(1.-lt)*(1.-tiny); }
      if(sl>0.&&kd==0){ float j=max(lines(p.x/(S.x*2.),.008/S.x,w.x/(S.x*2.)),cov(q.y,sp*.5,.007,w.y)); float pr=h2(vec2(floor(p.x/(S.x*2.)),g.y*2.+step(sp*.5,q.y))+sd); vec3 bc=fr*(.86+.28*pr*(1.-tiny))*(1.-.6*j); c=mix(c,bc,sl); gRo=mix(gRo,.42,sl); gMe=mix(gMe,.35,sl); gE*=1.-sl; gGl=1.-sl; gN=mix(gN,vec3((vec2(pr,r)-.5)*.02,1.),sl); gE*=1.-.55*(1.-sl)*smoothstep(.32,.0,S.y-q.y)*(1.-tiny); }
      float mm=max(mu*(1.-sl*float(kd==0)),ho); if(kd==1) mm*=.75; vec3 mc=kd==1?fr:kd==2?fr:fr*1.1; c=mix(c,mc,mm); gRo=mix(gRo,.4,mm); gMe=mix(gMe,.5,mm); gE*=1.-mm; gGl*=1.-mm; gN.x+=(q.x<S.x*.5?1.:-1.)*cov(ex,mw,mw*.35,w.x)*.5*see; gN.y+=(q.y<S.y*.5?1.:-1.)*cov(ey,mw,mw*.35,w.y)*.5*see;
      gE+=c*vec3(1.,.66,.36)*uNight*.10*exp(-max(p.y,0.)*.16); diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMe;').replace('#include <normal_fragment_maps>', TURN)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;')
      // The sky picture knows no city: put a row of houses, trees and ground into what the panes mirror
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined(RE_IndirectSpecular)
      { vec3 rv=reflect(-geometryViewDir,normal); vec3 L=vec3(dot(rv,Tt),dot(rv,Bt),dot(rv,N)); L.z=max(L.z,.05); vec2 h=p+L.xy/L.z*46.; float id=floor(h.x/14.+sd), top=9.+13.*h2(vec2(id,3.)), hx=fract(h.x/14.+sd); vec2 k=vec2(h.x/3.1,h.y/3.4), f=fract(k); float ww=(46./L.z)*length(fwidth(gN.xy))+px*3.;
        float wi=smoothstep(.22,.30,f.x)*smoothstep(.78,.70,f.x)*smoothstep(.2,.28,f.y)*smoothstep(.85,.75,f.y); vec3 b=mix(vec3(.40,.33,.25),vec3(.30,.22,.18),h2(vec2(id,9.))); b=mix(b,vec3(.10,.14,.07),step(.72,h2(vec2(id,21.)))); float sun=mix(.55,1.,h2(vec2(id,5.)));
        vec3 cy=b*day*sun; cy=mix(cy,vec3(.05)*day+vec3(1.,.62,.32)*uNight*.5*step(.6,h2(floor(k)+id)),wi*step(h2(vec2(id,21.)),.72)); if(h.y<0.) cy=vec3(.13,.125,.115)*day+vec3(.03,.02,.012)*uNight; cy+=vec3(.05,.03,.015)*uNight;
        float soft=.8+tiny*3.+px*25.; radiance*=mix(1.,.38,uNight*gGl); radiance=mix(radiance,cy,smoothstep(top+soft,top-soft,h.y)*gGl); }
      #endif`);
  }; glass.customProgramCacheKey = () => 'towerG'; solid.shadowSide = glass.shadowSide = T.FrontSide;
  return M = { solid, glass };
}

/* ---------- a place: far shape always, near shape made in slices when the eye comes close ---------- */
const STILL = /[?&](still|m=)/.test(location.search), eye = new T.Vector3();
export class Place extends T.Object3D {
  // far, near: functions* (solid, glass) that fill two Shapes; r: reach of the building, show: distance to its edge at which the near shape appears
  constructor(tex, far, near, r, show = 330) { super(); this.isLOD = true; this.autoUpdate = true; this.r = r; this.show = show; this.near = near; this.tex = tex; this.far = this.make(far); this.add(this.far); this.job = null; this.close = null; }
  *work(fn, out) { const s = new Shape(false), g = new Shape(true); yield* fn(s, g); yield; out.s = s.n ? s.geo() : null; yield; out.g = g.n ? g.geo() : null; }
  mesh(o) { const G = new T.Group(), m = mats(this.tex); for (const [q, k] of [[o.s, m.solid], [o.g, m.glass]]) if (q) { const e = new T.Mesh(q, k); e.castShadow = e.receiveShadow = true; G.add(e); } return G; }
  make(fn) { const o = {}; for (const _ of this.work(fn, o)); return this.mesh(o); }
  update(cam) {
    if (!this.near) return; const d = this.getWorldPosition(eye).distanceTo(cam.position.isVector3 ? eye2.setFromMatrixPosition(cam.matrixWorld) : eye) - this.r;
    if (!this.close && d < this.show + 250 && turn(this)) { if (!this.job) { this.o = {}; this.job = this.work(this.near, this.o); } const t = performance.now(); let r; do r = this.job.next(); while (!r.done && (STILL || performance.now() - t < 3)); if (r.done) { this.close = this.mesh(this.o); this.extra?.(this.close); this.add(this.close); this.job = this.o = null; } }
    if (this.close) { const n = d < this.show; this.close.visible = n; this.far.visible = !n; } }
}
const eye2 = new T.Vector3();
// A wall in the plane z=0 of the present frame's own (ox,oz,dir) with real openings: ops = [x, y, w, h]; op(x,y,w,h) puts the filling
export function wall(s, o, dx, dz, L, y0, y1, ops, depth, stone, fill, reveal) {
  const P = (u, y, k = 0) => [o[0] + dx * u + dz * -k * -1 * -1, y, o[1] + dz * u + dx * k * -1], uni = a => [...new Set(a.map(v => +v.toFixed(3)))].sort((a, b) => a - b), X = uni([0, L, ...ops.flatMap(q => [q[0], q[0] + q[2]])]), Y = uni([y0, y1, ...ops.flatMap(q => [q[1], q[1] + q[3]])]);
  s.mat(stone); for (let j = 0; j < Y.length - 1; j++) { let from = X[0]; const cut = i => ops.some(q => X[i] >= q[0] - .002 && X[i + 1] <= q[0] + q[2] + .002 && Y[j] >= q[1] - .002 && Y[j + 1] <= q[1] + q[3] + .002); for (let i = 0; i < X.length - 1; i++) { const c = cut(i); if (c) { if (X[i] > from) s.quad(P(from, Y[j]), P(X[i], Y[j]), P(X[i], Y[j + 1]), P(from, Y[j + 1])); from = X[i + 1]; } } if (from < L) s.quad(P(from, Y[j]), P(L, Y[j]), P(L, Y[j + 1]), P(from, Y[j + 1])); }
  for (const [x, y, w, h] of ops) { const a = x, b = x + w, t = y + h, r = [1, .55, .55, 1]; s.mat(reveal || stone); s.quad(P(a, y), P(a, y, depth), P(a, t, depth), P(a, t), 0, r); s.quad(P(b, y, depth), P(b, y), P(b, t), P(b, t, depth), 0, [.55, 1, 1, .55]); s.quad(P(a, t, depth), P(b, t, depth), P(b, t), P(a, t), 0, [.4, .4, .8, .8]); s.quad(P(a, y), P(b, y), P(b, y, depth), P(a, y, depth)); fill(P, x, y, w, h, depth); }
}
/* ---------- signs, drawn with the browser's own letters ---------- */
const signs = [];
export function sign(text, w, h, o = {}) {
  const c = document.createElement('canvas'), H = o.px || 96; c.height = H; c.width = Math.round(H * w / h); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = `${o.font || '600'} ${H * .74}px "Noto Sans Georgian","DejaVu Sans",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, H * .53, c.width * .97);
  const t = new T.CanvasTexture(c); t.anisotropy = 4; const m = new T.MeshStandardMaterial({ color: o.color ?? 0xf2f2f0, alphaMap: t, alphaTest: .45, roughness: .5, emissive: o.color ?? 0xffffff, emissiveIntensity: 0 }); signs.push(m); const e = new T.Mesh(new T.PlaneGeometry(w, h), m); e.castShadow = false; return e;
}
// Straight walls keep the bike out: inward side is to the right of a -> b, r is half the thickness
export function fence(solids, F, pts, r = 2) { r = Math.min(r, .8); const to = (x, z) => [F.x + x * F.c + z * F.s, F.z - x * F.s + z * F.c]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, e = Math.min(r, l / 2), nx = -uz * r, nz = ux * r; stopWall(solids, to(a[0] + ux * e + nx, a[1] + uz * e + nz), to(b[0] - ux * e + nx, b[1] - uz * e + nz), r); } }
export const frame = (x, y, z, ry) => ({ x, y, z, ry, c: Math.cos(ry), s: Math.sin(ry), h(lx, lz) { return W.h(this.x + lx * this.c + lz * this.s, this.z - lx * this.s + lz * this.c) - this.y; } });

/* ========== Iveria ========== */
const BRONZE = S(0x4a4442, -3, .45, .35), BRONZE2 = S(0x37322f, -3, .5, .3), DARK = S(0x1b1b1c, -1, .6, .2), CONC = S(0xa39d92, 2, .9), PAVE = S(0x8d8a84, -4, .8), CORTEN = S(0x4b2c20, 5, .85), STEEL = S(0xb9bcbd, -1, .35, .7), FELT = S(0x77736d, 14, .95), WHITE = S(0xe4e4e0, -1, .5), GRANITE = S(0x6d6862, 10, .7);
const band = (seed, sp = 1.05) => GL(0x4b4543, 1.35, 3.45, sp, 0, 0x7f949c, seed);
const FV = frame(-643.6, 441, -1153.6, -.7872);     // x: along the lobby to the south-east, z: towards the square
const SLABS = [[-52.2, -44.6], [-42.4, -34.8]], TZ = [-28, 28.6], T0 = 7.2, FL = 21, FH = 3.45, TOP = T0 + FL * FH;
function* iveria(s, g, fine) {
  s.in(); g.in(); // two thin slabs with a dark slot between them
  for (const [i, [a, b]] of SLABS.entries()) {
    const z0 = TZ[0] + (i ? 1.4 : 0), z1 = TZ[1] - (i ? 0 : .6); g.mat(band(.2 + i * .3)); const w = (p, q, u0) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); g.quad([p[0], T0, p[1]], [q[0], T0, q[1]], [q[0], TOP, q[1]], [p[0], TOP, p[1]], [[u0, 0], [u0 + l, 0], [u0 + l, FL * FH], [u0, FL * FH]]); };
    w([a, z1], [b, z1], 0); w([b, z0], [a, z0], 0); if (i) w([b, z1], [b, z0], 0); else w([a, z0], [a, z1], 0);
    s.mat(BRONZE2, .7); { const x = i ? a : b, z = i ? [z1, z0] : [z0, z1]; const q = [[x, T0, z[1]], [x, T0, z[0]], [x, TOP, z[0]], [x, TOP, z[1]]]; s.quad(...(i ? [q[1], q[0], q[3], q[2]].map((_, k) => [[x, T0, z0], [x, T0, z1], [x, TOP, z1], [x, TOP, z0]][k]) : [[x, T0, z1], [x, T0, z0], [x, TOP, z0], [x, TOP, z1]])); }
    // the crown: a dark belt, one more storey of glass, and a roof edge that sinks towards the river
    const yr = TOP + 3.9, yp = TOP + 6.6, A = a - .12, B = b + .12, Z0 = z0 - .12, Z1 = z1 + .12, K = z0 + 22, zk = [[Z0, yr], [K, yp], [Z1, yp]]; s.mat(BRONZE).box(A, TOP, Z0, B, TOP + 1.3, Z1, 'd'); g.mat(band(.7 + i * .1, 0)); g.quad([A, TOP + 1.3, Z0], [A, TOP + 1.3, Z1], [A, yp - 1.2, Z1], [A, yr - 1.2, Z0], [[0, 0], [z1 - z0, 0], [z1 - z0, 4.1], [0, 1.4]]).quad([B, TOP + 1.3, Z1], [B, TOP + 1.3, Z0], [B, yr - 1.2, Z0], [B, yp - 1.2, Z1], [[0, 0], [z1 - z0, 0], [z1 - z0, 1.4], [0, 4.1]]).quad([A, TOP + 1.3, Z1], [B, TOP + 1.3, Z1], [B, yp - 1.2, Z1], [A, yp - 1.2, Z1]);
    s.mat(BRONZE).quad([A, yp - 1.25, Z1 + .02], [B, yp - 1.25, Z1 + .02], [B, yp, Z1 + .02], [A, yp, Z1 + .02]).quad([B, TOP + 1.3, Z0], [A, TOP + 1.3, Z0], [A, yr, Z0], [B, yr, Z0]); for (let q = 1; q < 3; q++) { const [p, y] = zk[q - 1], [r, w] = zk[q]; s.quad([A - .03, q === 1 ? TOP + 1.3 : yp - 2.6, p], [A - .03, q === 1 ? yp - 2.6 : yp - 1.2, r], [A - .03, w, r], [A - .03, y, p]).quad([B + .03, q === 1 ? yp - 2.6 : yp - 1.2, r], [B + .03, q === 1 ? TOP + 1.3 : yp - 2.6, p], [B + .03, y, p], [B + .03, w, r]); s.mat(FELT).quad([A, w, r], [B, w, r], [B, y, p], [A, y, p]).mat(BRONZE); }
    if (fine) { for (let f = 0; f <= FL; f++) { const y = T0 + f * FH; s.mat(BRONZE); s.box(a - .1, y + .02, z1, b + .1, y + 1.0, z1 + .1, 'b'); s.box(a - .1, y + .02, z0 - .1, b + .1, y + 1.0, z0, 'f'); if (i) s.box(b, y + .02, z0, b + .1, y + 1.0, z1, 'l'); else s.box(a - .1, y + .02, z0, a, y + 1.0, z1, 'r'); if (f % 7 === 3) yield; }
      // slim aluminium fins between the panes
      s.mat(STEEL, .5); for (const [x, n] of [[i ? b : a, 1]]) for (let z = z0 + 2.7; z < z1 - 1; z += 2.7) s.box(i ? x : x - .16, T0 + 1, z - .025, i ? x + .16 : x, TOP, z + .025, i ? 'ltd' : 'rtd'); yield; }
  }
  s.mat(BRONZE2, .75).box(SLABS[0][1] - .1, T0, TZ[0] + 2.2, SLABS[1][0] + .1, TOP + 7.4, TZ[1] - 2.8, 'd'); if (fine) { s.mat(DARK, .8); for (let y = T0 + 2; y < TOP; y += FH) s.box(-44.3, y, TZ[1] - 2.82, -42.7, y + 1.6, TZ[1] - 2.76, 'b'); s.mat(STEEL); for (const z of [-20, -6, 9]) { s.box(-46, TOP + 5.6, z, -41, TOP + 8, z + 5, 'd'); s.rod([-39, TOP + 5.6, z + 7], [-39, TOP + 13, z + 7], .06, .03, 6); } }
  // base of the tower: restaurant floor in glass under a clad storey
  const gy = -15; s.mat(CONC).box(-53, gy, -28.9, -34.2, .05, 29.8, 'd'); g.mat(GL(0x35302e, 1.35, 3.6, .25, 0, 0x5f7a72, .7)); g.ring([[-52.8, 29.6], [-34.4, 29.6], [-34.4, -28.7], [-52.8, -28.7]], 0, 3.7); s.mat(BRONZE).box(-53, 3.7, -28.9, -34.2, T0 + .15, 29.8, ''); s.mat(DARK).box(-53.2, 3.55, -29.1, -34, 3.72, 30, '');
  if (fine) { s.mat(S(0x47281e, 5, .8)).box(-46.2, 0, 29.6, -43.4, 3.4, 30.7, 'b'); s.mat(DARK).box(-45.6, 0, 30.68, -44, 2.6, 30.72, 'b'); for (let z = -26; z < 29; z += 5.4) { s.mat(BRONZE2).box(-53.05, 0, z, -52.7, 3.7, z + .35, 'r'); } yield; }
  // lobby and hall: glass front under a clad roof edge that slopes down to the tower
  const X0 = -34.2, X1 = 18.2; s.mat(CONC).box(X0, gy, -26.9, X1, 0, 18.2, 'd').box(X1, gy, -26.9, 29.6, 0, 4.5, 'dl'); g.mat(GL(0x3a3533, 1.6, 4.1, 0, 0, 0x54666a, .15));
  g.quad([X0, 0, 18], [X1, 0, 18], [X1, 6.8, 18], [X0, 6.8, 18]); g.quad([X1, 0, 18], [X1, 0, 4.4], [X1, 6.8, 4.4], [X1, 6.8, 18]); g.quad([X1, 0, 4.4], [29.4, 0, 4.4], [29.4, 6.8, 4.4], [X1, 6.8, 4.4]); g.quad([29.4, 0, 4.4], [29.4, 0, -26.7], [29.4, 6.8, -26.7], [29.4, 6.8, 4.4]); g.quad([29.4, -8, -26.7], [-16.4, -8, -26.7], [-16.4, 6.8, -26.7], [29.4, 6.8, -26.7]); g.quad([-16.4, -4, -26.7], [-16.4, -4, -19.6], [-16.4, 6.8, -19.6], [-16.4, 6.8, -26.7]);
  s.mat(BRONZE).box(X0, 6.8, -26.9, X1 + .4, 9.6, 18.9, '').box(X1 + .4, 6.8, -26.9, 29.9, 9.6, 5, 'l'); s.mat(FELT); s.quad([X0, 9.62, 18.6], [X1, 9.62, 18.6], [X1, 9.62, -26.6], [X0, 9.62, -26.6]);
  s.mat(BRONZE).box(-12, 9.6, -16, 14, 12.4, 10, 'd'); // folded skylights of the ballroom
  g.mat(GL(0x4c4a49, 1.3, 1.3, 0, 1, 0x6f8b93, .5)); for (let i = 0; i < 3; i++) { const x = 14.4 + i * 4.8, z0 = -22, z1 = 1.5; s.mat(BRONZE); s.quad([x, 9.6, z1], [x + 4.8, 9.6, z1], [x + 2.4, 12.3 - i * .5, z1], [x + 2.4, 12.3 - i * .5, z1]); g.quad([x + 2.4, 12.3 - i * .5, z1], [x + 4.8, 9.6, z1], [x + 4.8, 9.6, z0], [x + 2.4, 12.3 - i * .5, z0]); g.quad([x, 9.6, z1], [x + 2.4, 12.3 - i * .5, z1], [x + 2.4, 12.3 - i * .5, z0], [x, 9.6, z0]); }
  // roof edge folding down to the ground beside the tower
  s.mat(BRONZE); s.quad([X0 + .2, 0, 18.7], [X0 + 1.6, 0, 18.7], [X0 + 8, 6.85, 18.7], [X0 + .2, 6.85, 18.7]); s.quad([X0 + 1.6, 0, 18.7], [X0 + 1.6, 0, 18.05], [X0 + 8, 6.85, 18.05], [X0 + 8, 6.85, 18.7]);
  // entrance roof and the stair up its side
  s.mat(BRONZE).box(-15, 4.1, 18, -1, 4.9, 25, ''); if (fine) {
    s.mat(STEEL); for (const x of [-14.2, -1.8]) s.rod([x, 0, 24.3], [x, 4.1, 24.3], .11, .11, 10); s.mat(S(0xfff0d0, -1, .5, 0, 5)); for (let x = -13.5; x < -2; x += 2.4) for (const z of [20, 23]) s.box(x, 4.07, z, x + .22, 4.1, z + .22, 't');
    s.mat(BRONZE2); for (let x = X0 + 9; x < X1; x += 3.2) s.box(x - .06, 0, 18, x + .06, 6.8, 18.28, 'btd'); s.mat(DARK); for (const x of [-10.4, -8, -5.6]) { s.box(x - .05, 0, 18.02, x + .05, 3, 18.16, 'b'); } s.box(-10.4, 2.95, 18.02, -5.6, 3.1, 18.2, 'b'); s.mat(STEEL); for (const x of [-9.4, -7, -8.9, -6.5]) s.rod([x, .9, 18.22], [x, 1.7, 18.22], .02, .02, 6);
    s.mat(BRONZE); s.quad([4, 1.2, 20.6], [16, 7.4, 20.6], [16, 8.4, 20.6], [4, 2.2, 20.6]); s.quad([16, 7.4, 20.45], [4, 1.2, 20.45], [4, 2.2, 20.45], [16, 8.4, 20.45]); s.quad([4, 2.2, 20.6], [16, 8.4, 20.6], [16, 8.4, 20.45], [4, 2.2, 20.45]); s.mat(CONC); for (let i = 0; i < 38; i++) s.box(4 + i * .316, 1.1 + i * .163, 18.9, 4.34 + i * .316, 1.28 + i * .163, 20.45, 'b'); s.box(2.6, 0, 18.9, 4.1, 1.24, 20.6, 'b'); for (let i = 0; i < 7; i++) s.box(1.1 + i * .3, 0, 18.9, 1.44 + i * .3, .17 * (i + 1), 20.6, 'b'); yield; }
  // terrace in front with steps down to the falling ground
  s.mat(PAVE); s.box(-34.2, -3, 18.2, 13.6, .02, 31, 'db');
  // its corner is cut off along the street that comes up beside the hotel
  s.quad([13.6, .02, 27.6], [13.61, .02, 27.6], [21.8, .02, 18.2], [13.6, .02, 18.2]).quad([13.6, -3, 27.6], [21.8, -3, 18.2], [21.8, .02, 18.2], [13.6, .02, 27.6]); s.mat(STEEL); { const E = [[13.45, 30.9], [13.45, 27.5], [21.4, 18.4]]; for (let i = 1; i < 3; i++) { const [a, b] = [E[i - 1], E[i]]; for (const y of [.5, 1]) s.rod([a[0], y, a[1]], [b[0], y, b[1]], .03, .03, 5); for (let j = 0, n = i * 4 - 2; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, z = a[1] + (b[1] - a[1]) * j / n; s.rod([x, 0, z], [x, 1, z], .03, .03, 5); } } } s.mat(PAVE);
  s.box(-54.6, -3.4, 29.8, -34.2, .02, 31, 'db'); s.box(-54.6, -12, -30.4, -53, .02, 29.8, 'd');
  const st = fine ? 12 : 3, h = 3 / st; s.mat(GRANITE); for (let i = 0; i < st; i++) s.box(-24, -3, 31 + i * 3.8 / st, 10, .02 - (i + 1) * h, 31 + (i + 1) * 3.8 / st, 'db');
  if (fine) { yield* street(s, FV); }
}
// Planters, lamp masts, bollards, benches and the two fountains
function* street(s, F) {
  s.mat(CORTEN); const pl = (x0, z0, x1, z1, h = .62) => { const y = Math.min(F.h(x0, z0), F.h(x1, z1), F.h(x0, z1), F.h(x1, z0)) - .2, t = Math.max(F.h(x0, z0), F.h(x1, z1), F.h((x0 + x1) / 2, (z0 + z1) / 2)) + h; s.mat(CORTEN); s.box(x0, y, z0, x1, t, z0 + .06).box(x0, y, z1 - .06, x1, t, z1).box(x0, y, z0, x0 + .06, t, z1).box(x1 - .06, y, z0, x1, t, z1); s.mat(S(0x2c2119, 15, 1)); s.quad([x0, t - .1, z1], [x1, t - .1, z1], [x1, t - .1, z0], [x0, t - .1, z0]); }; for (const p of PLANT) pl(...p);
  for (const [x, z] of MASTS) { const y = F.h(x, z); s.mat(STEEL); s.turn(x, z, [[.22, y - .3], [.22, y + .1], [.12, y + .14], [.075, y + 9]], 10); s.box(x - .7, y + 8.95, z - .04, x + .7, y + 9.03, z + .04); s.mat(DARK); for (const q of [-1, 1]) { s.box(x + q * .62 - .3, y + 9.02, z - .22, x + q * .62 + .3, y + 9.18, z + .22); } s.mat(S(0xfff2dc, -1, .4, 0, 9)); for (const q of [-1, 1]) s.box(x + q * .62 - .25, y + 9, z - .18, x + q * .62 + .25, y + 9.02, z + .18, 't'); }
  for (let i = 0; i < 9; i++) { const x = -22 + i * 3.8, z = 37, y = F.h(x, z); s.mat(DARK); s.turn(x, z, [[.11, y - .1], [.11, y + .06], [.055, y + .1], [.055, y + .82], [.075, y + .85], [.07, y + .93], [0, y + .97]], 10); }
  for (const [x, z] of [[-30, 24], [-22, 24], [6, 26]]) { s.mat(S(0x5b3d26, 13, .7)); for (let i = 0; i < 4; i++) s.box(x - .95, .42, z + i * .12, x + .95, .47, z + .09 + i * .12); s.mat(DARK); for (const q of [-.7, .7]) s.box(x + q - .04, .02, z, x + q + .04, .42, z + .45); } yield;
  for (const [x, z, a, b] of POOLS) { const y = F.h(x, z), t = Math.max(...[[a, b], [-a, b], [a, -b], [-a, -b]].map(p => F.h(x + p[0], z + p[1]))) + .45; s.mat(GRANITE); for (const [p, q, u, v] of [[-a, -b, a, -b + .4], [-a, b - .4, a, b], [-a, -b + .4, -a + .4, b - .4], [a - .4, -b + .4, a, b - .4]]) s.box(x + p, y - 2.5, z + q, x + u, t, z + v); s.mat(S(0x24383c, -1, .04, .1)); s.quad([x - a, t - .14, z + b], [x + a, t - .14, z + b], [x + a, t - .14, z - b], [x - a, t - .14, z - b]); s.mat(S(0xdfeaf0, -1, .25, 0, 1.2)); for (let i = -2; i <= 2; i++) { const X = x + i * a * .36, H = 1.7 - Math.abs(i) * .3; s.turn(X, z, [[.16, t - .13], [.05, t + .1], [.035, t + H * .8], [.07, t + H], [.02, t + H + .12]], 8); for (let k = 0; k < 7; k++) { const c = k * .898, r = .3 + .1 * (k % 3); s.rod([X, t + H, z], [X + Math.cos(c) * r, t + H * .62, z + Math.sin(c) * r], .022, .014, 4); s.rod([X + Math.cos(c) * r, t + H * .62, z + Math.sin(c) * r], [X + Math.cos(c) * r * 1.35, t - .12, z + Math.sin(c) * r * 1.35], .014, .02, 4); } } }
}
const PLANT = [[-52, 33.5, -40, 35], [-33, 33.5, -26, 35]], MASTS = [[-37, 36.5], [-6, 36.5], [24.2, 33]], POOLS = [[-117.1, 74.4, 7.5, 3.2], [-129.8, 92.9, 5.5, 2.2]];

/* ========== The old IMELI building and the glass blade ========== */
const FB = frame(-598.5, 439.6, -971.8, -.8334);     // x: along Rustaveli to the south-east, z: towards the avenue
const GOLD = S(0xbd9f73, 9, .9, 0, .1), GOLD2 = S(0xb09067, 3, .9), TRIM = S(0xc6aa80, 9, .85, 0, .16), BLACK = S(0x3a4143, -1, .26, 0), PANE = GL(0x2a2522, 1, 2, 0, 3, 0x55606a, .4);
const ROWS = [[.9, 2.6], [5.1, 2.9], [10.5, 2.1], [14.6, 2.2], [18.5, 2.2]], HB = 23;
function* imeli(s, g, fine) {
  s.in(); g.in(); const win = (o, dx, dz) => (P, x, y, w, h, d) => { const q = P(x, y, d), r = P(x + w, y, d), u = P(x + w, y + h, d), v = P(x, y + h, d); g.mat(GL(0x2a2522, w, h, 0, 3, 0x505a62, (x * 7.31 + y * 3.7 + o[0] * .13) % 1 * .99)); g.quad(q, r, u, v, [[0, 0], [w, 0], [w, h], [0, h]]); };
  const side = (ax, az, bx, bz, y0, rows, step, off, o = {}) => { const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, ops = []; const n = Math.floor((L - off * 2) / step); const x0 = (L - n * step) / 2; for (let i = 0; i <= n; i++) for (const r of rows) { const [y, h] = ROWS[r], x = x0 + i * step; if (o.skip?.(x, r)) continue; if (o.one) ops.push([x - .85, y, 1.7, h]); else ops.push([x - 1.12, y, .98, h], [x + .14, y, .98, h]); }
    if (fine) { wall(s, [ax, az], dx, dz, L, y0, HB, ops, .38, GOLD, win([ax, az], dx, dz), TRIM); s.mat(TRIM); const P = (u, k) => [ax + dx * u + dz * -k * -1, az + dz * u - dx * k * 1], bar = (u0, u1, y, h, k) => { const p = P(u0, 0), q = P(u1, 0), a = P(u0, -k), b = P(u1, -k), O = [[a[0], a[1]], [b[0], b[1]], [q[0], q[1]], [p[0], p[1]]]; s.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]]); s.quad([a[0], y + h, a[1]], [b[0], y + h, b[1]], [q[0], y + h, q[1]], [p[0], y + h, p[1]]); s.quad([p[0], y, p[1]], [q[0], y, q[1]], [b[0], y, b[1]], [a[0], y, a[1]], 0, [.5, .5, .5, .5]); s.quad([p[0], y, p[1]], [a[0], y, a[1]], [a[0], y + h, a[1]], [p[0], y + h, p[1]]); s.quad([b[0], y, b[1]], [q[0], y, q[1]], [q[0], y + h, q[1]], [b[0], y + h, b[1]]); };
      const seen = new Set(); for (const [x, y, w] of ops) { const m = Math.round((x - x0 + 1.2) / step - .2) + ',' + y; if (o.one) { bar(x - .12, x + w + .12, y - .2, .2, .16); continue; } if (seen.has(m)) continue; seen.add(m); bar(x - .14, x + 2.38, y - .2, .2, .17); }
      bar(0, L, 9.15, .28, .12); bar(0, L, 9.43, .3, .28); bar(0, L, 9.73, .18, .4); if (!o.plain) { bar(0, L, 21.3, .35, .14); for (let u = .3; u < L - .3; u += .78) bar(u, u + .36, 21.65, .34, .52); bar(0, L, 21.99, .32, .72); bar(0, L, 22.31, .2, .86); bar(0, L, y0, .7 - y0, .14); } }
    else { s.mat(GOLD); s.quad([ax, y0, az], [bx, y0, bz], [bx, HB, bz], [ax, HB, az]); for (const [x, y, w, h] of ops) { const a = [ax + dx * x + dz * -.05 * -1 * -1, az + dz * x - dx * -.05 * -1 * -1 * -1]; const nx = -dz, nz = dx; const p = u => [ax + dx * u - nx * .06, 0, az + dz * u - nz * .06]; const A = p(x), B = p(x + w); g.mat(GL(0x2a2522, w, h, 0, 3, 0x505a62, .3)); g.quad([A[0], y, A[2]], [B[0], y, B[2]], [B[0], y + h, B[2]], [A[0], y + h, A[2]], [[0, 0], [w, 0], [w, h], [0, h]]); } } };
  const y0 = -5; // the two wings, blind towards the avenue, windows along the sides
  for (const q of [-1, 1]) { const a = 29.4 * q, b = 42 * q;
    if (q < 0) { side(-42, -38.3, -42, .4, y0, [0, 1, 2, 3, 4], 4.15, 3.6, { skip: (x, r) => x > 33 }); side(-29.4, -15.2, -29.4, -38.3, y0, [], 9, 9, { plain: 1 }); side(-29.4, .4, -29.4, -3.4, y0, [], 9, 9, {}); side(-29.4, -38.3, -42, -38.3, y0, [0, 1, 2, 3, 4], 4.15, 2.4); }
    else { side(42, .4, 42, -38.3, y0, [0, 1, 2, 3, 4], 4.15, 3.6, { skip: (x, r) => x < 5 }); side(29.4, -38.3, 29.4, -15.2, y0, [], 9, 9, { plain: 1 }); side(29.4, -3.4, 29.4, .4, y0, [], 9, 9, {}); side(42, -38.3, 29.4, -38.3, y0, [0, 1, 2, 3, 4], 4.15, 2.4); }
    if (q < 0) side(-42, .4, -29.4, .4, y0, [], 9, 9, {}); else side(29.4, .4, 42, .4, y0, [], 9, 9, {}); yield; }
  side(-29.4, -3.4, 29.4, -3.4, y0, [0, 1, 2, 3, 4], 3.66, 2.2, { one: 1 }); yield; side(29.4, -15.2, -29.4, -15.2, y0, [2, 3, 4], 4.15, 2, { plain: 1 });
  s.mat(FELT); for (const [a, b, c, d] of [[-42.2, -29.4, -38.4, .5], [29.4, 42.2, -38.4, .5], [-29.4, 29.4, -15.2, 0]]) s.quad([a, HB - .5, d], [b, HB - .5, d], [b, HB - .5, c], [a, HB - .5, c]);
  if (fine) { s.mat(TRIM); for (const [a, b, c, d] of [[-42.2, -29.4, -38.4, .5], [29.4, 42.2, -38.4, .5]]) { s.box(a, HB - .5, d - .3, b, HB + .05, d, 'd').box(a, HB - .5, c, b, HB + .05, c + .3, 'd').box(a, HB - .5, c, a + .3, HB + .05, d, 'd').box(b - .3, HB - .5, c, b, HB + .05, d, 'd'); } }
  // round hall behind
  const n = fine ? 28 : 10, H = 19.8; s.mat(GOLD); s.sheet((u, v) => { const a = u * Math.PI; return [16.5 * Math.cos(a) * 1.0, y0 + (H - y0) * v, -15.2 - 21 * Math.sin(a)]; }, n, 1, 58, H - y0); s.lid(Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI; return [16.5 * Math.cos(a), -15.2 - 21 * Math.sin(a)]; }), H);
  if (fine) for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI, cx = 16.5 * Math.cos(a), cz = -15.2 - 21 * Math.sin(a), nx = Math.cos(a) / 16.5, nz = -Math.sin(a) / 21, l = Math.hypot(nx, nz), ry = Math.atan2(nx / l, nz / l), P = (x, k) => [cx + Math.cos(ry) * x + Math.sin(ry) * k, cz - Math.sin(ry) * x + Math.cos(ry) * k], A = P(-.7, .06), B = P(.7, .06); for (const y of [2, 7.5, 13]) { g.mat(GL(0x2a2522, 1.4, 3.4, 0, 3, 0x505a62, i / 13)); g.quad([A[0], y, A[1]], [B[0], y, B[1]], [B[0], y + 3.4, B[1]], [A[0], y + 3.4, A[1]], [[0, 0], [1.4, 0], [1.4, 3.4], [0, 3.4]]); } }
  s.mat(GOLD).box(26, y0, -54, 41, 13.2, -38.3, 'd'); yield;
  // colonnade: polished black pairs before the recessed front, carrying the roof edge
  s.mat(TRIM).box(-29.4, y0, -3.4, 29.4, .12, .4, 'd'); s.mat(TRIM).box(-29.4, 18.9, -1.9, 29.4, 21.35, .15, ''); s.box(-29.4, 21.35, -3.4, 29.4, HB - .4, .3, '');
  const cols = [-27.4, -17.4, -14.9, -6.2, -3.7, 3.7, 6.2, 14.9, 17.4, 27.4], NS = fine ? 28 : 8; for (const x of cols) { s.mat(S(0x4a4640, 2, .7)).box(x - 1.05, .1, -1.95, x + 1.05, .5, .15, 'd'); s.mat(BLACK); s.turn(x, -.9, [[1, .5], [1, .62], [.9, .72], [.9, 6.2]], NS); s.turn(x, -.9, [[.9, 6.21], [.88, 12]], NS); s.turn(x, -.9, [[.88, 12.01], [.86, 17.7]], NS); s.mat(S(0x33363a, -1, .3)); if (fine) { s.turn(x, -.9, [[.86, 17.7], [.98, 17.78], [.98, 17.95], [.86, 18.02], [.86, 18.2], [1.08, 18.5], [1.08, 18.62]], NS); s.mat(S(0x6b6f73, -1, .3)); for (const y of [6.2, 12]) s.turn(x, -.9, [[.905, y - .012], [.905, y + .012]], NS); s.mat(TRIM).box(x - 1.12, 18.6, -2, x + 1.12, 18.9, .2, ''); } else s.box(x - 1.05, 17.8, -1.95, x + 1.05, 18.9, .15); }
  yield; if (!fine) return;
  // blind pavilion fronts: a sunken panel above and below the belt, workers and harvesters in low relief
  for (const q of [-1, 1]) { const c = 35.7 * q; s.mat(TRIM); for (const [x0, x1, y1, y2] of [[c - 5.2, c + 5.2, 1.3, 8.5], [c - 5.2, c + 5.2, 11.2, 20.2]]) { s.box(x0 - .28, y1 - .28, .4, x1 + .28, y1, .56, 'b').box(x0 - .28, y2, .4, x1 + .28, y2 + .28, .56, 'b').box(x0 - .28, y1, .4, x0, y2, .56, 'b').box(x1, y1, .4, x1 + .28, y2, .56, 'b'); } s.mat(GOLD2).box(c - 4.8, 12.4, .4, c + 4.8, 12.9, .75, 'b'); const R = rnd(q < 0 ? 77 : 1313); for (let i = 0; i < 9; i++) figure(s, c - 4.1 + i * 1.02, 12.9, .5, R, i); yield; }
  s.mat(TRIM); for (let u = -29; u < 29; u += .9) s.box(u, 20.75, .15, u + .42, 21.2, .42, 'b'); s.box(-29.4, 19.4, .15, 29.4, 19.55, .27, 'b'); // dentils over the columns
  // side porch of square piers towards the lane
  s.mat(TRIM).box(-46.6, 7.5, -19.5, -42, 9.15, -.6, 'r').box(-46.9, 9.15, -19.8, -42, 9.6, -.3, 'r'); s.mat(GOLD).box(-46.9, y0, -19.8, -42, .15, -.3, 'rd'); for (const z of [-18.7, -14.4, -10.1, -5.8, -1.4]) { s.mat(GOLD).box(-46.5, .15, z - .55, -45.4, 7, z + .55, 'td'); s.mat(TRIM).box(-46.62, 7, z - .68, -45.28, 7.5, z + .68, '').box(-46.62, .15, z - .66, -45.3, .5, z + .66, 'd'); }
  s.mat(DARK).box(-42.1, .15, -9.2, -41.9, 3.4, -7, 'r');
  // front steps, doors, lamp bowls between the columns, flag poles
  for (let i = 0; i < 6; i++) { const y = .1 - i * .16; s.mat(GRANITE).box(-9, y - .6, .4 + i * .34, 9, y, .74 + i * .34, 'bd'); } s.mat(S(0x1d1512, 13, .5)); for (const x of [-1.83, 1.83]) { s.box(x - .85, .12, -3.5, x + .85, 3.3, -3.36, 'b'); s.mat(S(0xb58a3c, -1, .3, .9)); for (const k of [-.12, .12]) s.rod([x + k, 1, -3.3], [x + k, 1.8, -3.3], .025, .025, 6); s.mat(S(0x1d1512, 13, .5)); }
  for (const x of [-22.4, -10.5, 10.5, 22.4]) { s.mat(S(0xc08a3a, -1, .35, .7, 2.2)); s.turn(x, -2.7, [[.06, 9.9], [.5, 10.5], [.56, 10.55]], 14); s.mat(DARK).box(x - .05, 9.8, -3.4, x + .05, 9.95, -2.7); }
  for (const x of [-12, -10.5, 10.5, 12]) { s.mat(STEEL); s.rod([x, -1, 3], [x, 8.5, 3], .06, .035, 8); s.ball(x, 8.55, 3, .08, .08, .08, 6); }
}
function figure(s, x, y, z, R, i, k = 1) { // about 5.6 m tall giants in relief (k scales them)
  const h = (5.1 + R() * .7) * k, a = (R() - .5) * .2, D = .2 * k, st = .13 + R() * .12, L = (p, q, r0, r1) => { const n = 6; s.rod([x + p[0] * h, y + p[1] * h, z], [x + q[0] * h, y + q[1] * h, z + D * .3], r0 * h, r1 * h, n); };
  L([-st * .55, 0], [-.03 + a * .1, .47],  .05, .085); L([st * .55, 0], [.03 + a * .1, .47], .05, .085); s.ball(x + a * .1 * h, y + h * .63, z, .135 * h, .21 * h, D * 1.5, 8); s.ball(x + a * .25 * h, y + h * .9, z + D * .5, .06 * h, .08 * h, D * 1.3, 8);
  const up = i % 3; if (up === 0) { L([.08, .76], [.2, .92], .05, .04); L([.2, .92], [.16, 1.1], .04, .034); L([.02, 1.12], [.3, 1.08], .022, .03); } else L([.08, .76], [.17, .56], .05, .042); if (up === 1) { L([-.08, .76], [-.2, .62], .05, .04); L([-.24, .3], [-.19, 1.06], .014, .014); s.ball(x - .19 * h, y + 1.02 * h, z, .06 * h, .03 * h, D, 6); } else L([-.08, .76], [-.14, .5], .05, .042); if (up === 2) s.ball(x + .15 * h, y + .5 * h, z + D * .3, .09 * h, .08 * h, D, 8);
}
// The blade: straight on the avenue side, leaning outwards in three folds towards the river
const X0 = -22.6, X1 = .5, ZA = -60.4, FOLD = [[35.4, 0], [35.4, 26], [28.1, 50], [28.1, 62], [21.3, 88], [21.3, 101], [11.3, 126], [11.3, 137]];
function* blade(s, g, fine) {
  s.in(); g.in(); const b = -7, bl = (sd, sp = .75) => GL(0x1c3540, 1.45, 3.6, sp, 1, 0x9ac6d8, sd), z = w => ZA - w; g.mat(bl(.61)); g.quad([X0, b, ZA], [X1, b, ZA], [X1, 131, ZA], [X0, 131, ZA], [[0, b], [23.1, b], [23.1, 131], [0, 131]]);
  const topY = w => 131 + (w / 11.3) * 6; for (let i = 0; i < FOLD.length - 1; i++) { const [w0, y0] = FOLD[i], [w1, y1] = FOLD[i + 1], a = i ? y0 : b, L = Math.hypot(w1 - w0, y1 - a), t0 = y0, t1 = i === FOLD.length - 2 ? 131 : y1;
    g.mat(bl(.61)); g.quad([X1, a, ZA], [X1, a, z(w0)], [X1, i === FOLD.length - 2 ? 137 : y1, z(w1)], [X1, t1, ZA], [[0, a], [w0, a], [w1, i === FOLD.length - 2 ? 137 : y1], [0, t1]]); g.quad([X0, a, z(w0)], [X0, a, ZA], [X0, t1, ZA], [X0, i === FOLD.length - 2 ? 137 : y1, z(w1)], [[-w0, a], [0, a], [0, t1], [-w1, i === FOLD.length - 2 ? 137 : y1]]);
    g.mat(bl(.23)); g.quad([X1, a, z(w0)], [X0, a, z(w0)], [X0, y1, z(w1)], [X1, y1, z(w1)], [[0, a], [23.1, a], [23.1, a + L], [0, a + L]]);
    if (i) { s.mat(S(0x14282f, -1, .4, .4)); const y = y0, w = w0 + .12, h = fine ? .22 : .3; s.box(X0 - .12, y - h, z(w), X1 + .12, y + h, ZA + .12, 'td'); } }
  s.mat(FELT); s.quad([X0, 131, ZA], [X1, 131, ZA], [X1, 137, z(11.3)], [X0, 137, z(11.3)]); if (!fine) { s.mat(STEEL).box(-15, 130, -70, -7, 139, -64, 'd'); return; }
  s.mat(STEEL).box(-15, 130, -70, -7, 139, -64, 'd'); for (const x of [-19, -3]) { s.rod([x, 131, -66], [x, 144, -66], .09, .03, 6); } s.mat(S(0xd22, -1, .5, 0, 9)).box(-3.1, 144, -66.1, -2.9, 144.25, -65.9);
  // entrance hall at the foot towards the old building
  s.mat(BRONZE2).box(-19, 3.9, ZA, -3, 4.5, ZA + 5.5, 'b'); s.mat(STEEL); for (const x of [-18, -4]) s.rod([x, -5, ZA + 5], [x, 3.9, ZA + 5], .12, .12, 10); s.mat(PAVE).box(X0 - 3, -9, ZA, X1 + 3, -3.6, ZA + 9, 'db'); yield;
}

/* ========== Skyline: Axis Towers and King David ========== */
const at = (x, z, r = 1.5) => [44.8015 + x / (111320 * Math.cos(41.6934 * Math.PI / 180)), 41.6934 - z / 111060, r];
const AX = [[[-20.6, -34.9], [-27, -8.5], [-.2, -2.1], [6.2, -28.5]], [[1.2, 2], [-7.4, 28.1], [18.4, 36.7], [27.1, 10.6]]], AC = [[-10.4, -18.6], [10, 19.4]];
// Two towers of 37 storeys, every storey turned and moved a little against the one below, so that the outline winds: the southern one of white stone bands, the northern one of black glass. Photographs of 2017 and 2018, words of the makers.
function* axis(s, g, fine) {
  s.in(); g.in(); const N = 37, FH = 3.55, BASE = 4; for (const [i, O0] of AX.entries()) {
    const O = ccw(O0), [cx, cz] = AC[i], sg = i ? 1 : -1, pole = f => { const t = Math.max(0, f - BASE) / (N - BASE), a = sg * (.30 * t - .05 * Math.sin(t * 6.283)), z = 1 - .12 * Math.sin(Math.min(1, t * 1.25) * Math.PI) + .02 * t, dx = 1.6 * Math.sin(t * 5.2) * sg, dz = 1.2 * Math.sin(t * 4.1), c = Math.cos(a) * z, n = Math.sin(a) * z; return O.map(p => [cx + dx + (p[0] - cx) * c - (p[1] - cz) * n, cz + dz + (p[0] - cx) * n + (p[1] - cz) * c]); };
    const wall = (q, A, B, y0, y1, seam) => { for (let e = 0; e < 4; e++) { const a = A[e], b = A[(e + 1) % 4], c = B[(e + 1) % 4], d = B[e], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, m = Math.hypot(c[0] - d[0], c[1] - d[1]) / 2, u = 60 + e * 60; q.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], [[u - l, y0], [u + l, y0], [u + m, y1], [u - m, y1]]); } };
    const out = (P, k) => { const mx = P.reduce((q, p) => q + p[0] / 4, 0), mz = P.reduce((q, p) => q + p[1] / 4, 0); return P.map(p => [p[0] + (p[0] - mx) * k, p[1] + (p[1] - mz) * k]); };
    const step = fine ? 1 : 3, H = N * FH, stone = S(i ? 0xe3e2dd : 0x24282b, i ? -2 : -1, i ? .6 : .25, i ? 0 : .5), glass = i ? GL(0xe3e2dd, 1.45, FH, 1.35, 0, 0x5f7682, .7) : GL(0x1d2124, 1.45, FH, .8, 0, 0x5b7280, .3);
    g.mat(GL(0x2b2f31, 1.45, FH, .3, 1, 0x7f97a2, .55)); wall(g, pole(0), pole(0), 0, BASE * FH); for (let f = BASE; f < N; f += step) { const A = pole(f), B = pole(Math.min(N, f + step)); g.mat(glass); wall(g, A, fine ? A : B, f * FH, Math.min(N, f + step) * FH);
      if (fine) { const w = out(A, i ? .055 : .03), y0 = f * FH - .15, y1 = f * FH + (i ? 1.3 : .7); s.mat(stone); wall(s, w, w, y0, y1); for (let e = 0; e < 4; e++) { const a = w[e], b = w[(e + 1) % 4], c = A[(e + 1) % 4], d = A[e]; s.quad([a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]]); s.quad([d[0], y0, d[1]], [c[0], y0, c[1]], [b[0], y0, b[1]], [a[0], y0, a[1]], 0, [.45, .45, .8, .8]); } if (f % 9 === 0) yield; } }
    // round drum on the roof inside a sloping parapet, a mast
    const T_ = pole(N), n = fine ? 24 : 12, C = Array.from({ length: n }, (_, k) => [cx + 9 * Math.cos(k / n * 6.28319), cz + 9 * Math.sin(k / n * 6.28319)]); s.mat(stone); const w = out(T_, i ? .055 : .03); for (let e = 0; e < 4; e++) { const a = w[e], b = w[(e + 1) % 4], h = q => H + 2.2 + (q === 1 || q === 2 ? 3.4 : 0); s.quad([a[0], H - .15, a[1]], [b[0], H - .15, b[1]], [b[0], h((e + 1) % 4), b[1]], [a[0], h(e), a[1]]); s.quad([b[0], H - .15, b[1]], [a[0], H - .15, a[1]], [a[0], h(e), a[1]], [b[0], h((e + 1) % 4), b[1]]); }
    s.mat(FELT); s.lid(T_, H + .2); g.mat(GL(0x5a6266, 1.4, 3.6, .4, 1, 0x6b8ea0, .8)); g.ring(C, H, H + 6.4); s.mat(stone); s.ring(C.map(p => [cx + (p[0] - cx) * 1.04, cz + (p[1] - cz) * 1.04]), H + 6.4, H + 7.2, true); s.mat(STEEL).rod([cx, H + 7, cz], [cx, H + 16, cz], .12, .04, 6); yield; }
}
// King David: w9king.js
export const parts = { iveria, imeli, blade, axis };
export const ids = ['iveria', 'biltmore', 'axis'];
export const clear = [
  ...[[-618.7, -1011.5], [-608, -1010.3], [-601, -1000.3], [-575.7, -993.3], [-578.4, -990.7], [-592, -978.3], [-597.6, -973], [-541.7, -977.9], [-570.7, -967.5], [-561.5, -959.6]].map(p => at(...p)),
  ...[[-537.8, -1042], [-543, -1037.2], [-548.1, -1032.6], [-549.2, -1031.6], [-557, -1024.4]].map(p => at(...p, .8)),
  ...[[-3757, -2069.4], [-3737.1, -2030.7]].map(p => at(...p, 2)), at(-1333, -2580, 2.5), at(-1351, -2638, 2.5)];
const cloth = [];
export function build({ tex, group, solids, place }) {
  const put = (F, far, near, r, id) => { const p = new Place(tex, far, near, r); p.position.set(F.x, F.y, F.z); p.rotation.y = F.ry; group.add(p); if (id) place(id, F.x, F.z, F.y); return p; };
  const two = f => [(s, g) => f(s, g, false), (s, g) => f(s, g, true)];
  const V = put(FV, ...two(iveria), 60, 'iveria'); { const a = sign('RADISSON', 15, 2.6), b = a.clone(); a.position.set(-52.42, TOP + 2.2, -14); a.rotation.y = -Math.PI / 2; b.position.set(-34.6, TOP + 2.2, 13); b.rotation.y = Math.PI / 2; const c = sign('რადისონ ბლუ ივერია', 9, 1.1); c.position.set(11, 8.3, 18.96); const d = sign('RADISSON', 5, .9); d.position.set(-7.5, 8.3, 18.96); V.add(d); V.add(a, b, c); }
  V.extra = g => { const green = group.parent?.userData.green || tex.green, L = []; if (!green?.put) return; for (const [x0, z0, x1, z1] of PLANT) for (let x = x0 + .7; x < x1 - .4; x += 1.05) L.push([x, FV.h((x0 + x1) / 2, (z0 + z1) / 2) + .5, (z0 + z1) / 2, x * 3, .9 + .2 * Math.sin(x * 9)]); try { green.put(g, 'boxball', L); } catch (e) { console.warn('plants', e.message); } };
  const B = put(FB, function* (s, g) { yield* imeli(s, g, false); yield* blade(s, g, false); }, function* (s, g) { yield* imeli(s, g, true); yield* blade(s, g, true); }, 75, 'biltmore');
  B.extra = g => { for (const x of [-12, -10.5, 10.5, 12]) { const f = flag(); f.position.set(x, 7.3, 3); g.add(f); } };
  put(frame(-3747, 478.4, -2050, 0), ...two(axis), 40, 'axis');
  fence(solids, FV, [[-53, -28.9], [-34.2, -28.9], [-34.2, -26.9], [29.6, -26.9], [29.6, 4.5], [18.2, 4.5], [18.2, 18.2], [-34.2, 18.2], [-34.2, 29.8], [-53, 29.8], [-53, -28.9]]); const spot = (x, z, r) => solids.push([FV.x + x * FV.c + z * FV.s, FV.z - x * FV.s + z * FV.c, r]); for (const [x, z] of MASTS) spot(x, z, .25); for (const [x, z, a, b] of POOLS) for (let u = b - a; u <= a - b + .01; u += (a - b) / 2) spot(x + u, z, b); for (const [x0, z0, x1, z1] of PLANT) for (let x = x0 + .75; x < x1; x += 1.4) spot(x, (z0 + z1) / 2, .75);
  fence(solids, FB, [[-42, -38.3], [42, -38.3], [42, .4], [-42, .4], [-42, -38.3]]); fence(solids, FB, [[X0, ZA - 35.4], [X1, ZA - 35.4], [X1, ZA], [X0, ZA], [X0, ZA - 35.4]]); fence(solids, FB, [[-46.9, -19.8], [-42, -19.8]]); fence(solids, FB, [[-46.9, -.4], [-46.9, -19.8]], .8, 2);
}
// The five-cross flag, drawn here
let flagMat = null; function flag() { if (!flagMat) { const c = document.createElement('canvas'); c.width = 192; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f4f3ef'; g.fillRect(0, 0, 192, 128); g.fillStyle = '#c41e25'; g.fillRect(83, 0, 26, 128); g.fillRect(0, 51, 192, 26); for (const x of [42, 150]) for (const y of [26, 102]) { g.fillRect(x - 4, y - 14, 8, 28); g.fillRect(x - 14, y - 4, 28, 8); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; flagMat = new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .85 }); flagMat.onBeforeCompile = s => { s.uniforms.uTime = shared.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat a=position.x; vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; transformed.z+=sin(a*4.2-uTime*4.+o.x*3.)*.14*a; transformed.y-=a*a*.10;'); }; } const g = new T.PlaneGeometry(1.7, 1.13, 14, 4); g.translate(.88, .5, 0); const m = new T.Mesh(g, flagMat); m.castShadow = true; return m; }
export { flag };
export function update() { const n = shared.uNight.value; for (const m of signs) m.emissiveIntensity = n * 2.2; }

// To look at one thing alone: node tools/look.mjs out js/landmarks/iveria.js spec.json, each shot with "what": iveria | biltmore | axis | hall | bridge, "far": true for the far shape
export async function lab({ scene, tex }) {
  if (!W.h) W.h = () => 0; const F0 = FV.y, F1 = FB.y; FV.y = FB.y = .1; const { shows } = await import('./mushrooms.js'), F = { iveria: [iveria, 60], biltmore: [function* (s, g, f) { yield* imeli(s, g, f); yield* blade(s, g, f); }, 75], axis: [axis, 40], ...shows }, made = {};
  return (t, o) => { const k = (o.what || "iveria") + (o.far ? 1 : 0); if (!made[k]) { const [f, r] = F[o.what || "iveria"]; scene.add(made[k] = new Place(tex, (s, g) => f(s, g, false), (s, g) => f(s, g, true), r, o.far ? -1e5 : 330)); } for (const q in made) made[q].visible = q === k; update(); }; }
