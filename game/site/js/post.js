import * as T from '../lib/three.module.js';
import { W } from './world.js';
import { shared, air, csm, CURVE } from './sky.js';
/* Final picture. render(scene, cam, over, info): over() draws the handlebars, info = { high, hour, v, dt }.
   City -> HDR picture (MSAA) with the share of direct light in alpha -> hiding of ambient light (corners, street canyons) and small contact shadows at half size
   -> steady picture over time -> glow, eye adaptation, motion blur, handlebars on top, tone curve. Handlebars have their own HDR layer, so the city never darkens or smears them. */
// Measured on a processor only (no graphics card at hand), whole frame at 720x404 on Rustaveli: low 1.7 s, mid 2.4 s, high 2.6 s, max 2.7 s, of which these passes are 0.3, 0.2 and 0.4 s; the city itself is the rest.
// Pictures kept, without the shadow map, at 720x404: 18, 33, 36, 36 MB (grows with the number of pixels); shadow map (2 x cast) squared x 5 bytes: 21, 47, 84, 189 MB.
export const LEVELS = {
  low: { aa: 0, taa: 0, ao: 0, bloom: 4, blur: 0, cast: 1024 },
  mid: { aa: 4, taa: 0, ao: 2, bloom: 5, blur: 0, cast: 1536 },
  high: { aa: 4, taa: 1, ao: 2, bloom: 6, blur: 8, cast: 2048 },
  max: { aa: 4, taa: 1, ao: 4, bloom: 6, blur: 12, cast: 3072 },
};
const V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const VIEW = `uniform mat4 uInv,uView; uniform vec4 uLens; // near*far, far, far-near, metres on the picture plane per half height
  float metres(float z){ return uLens.x/(uLens.y-z*uLens.z); } uniform vec2 uTan; vec3 eyeAt(vec2 uv,float d){ return vec3((uv*2.-1.)*uTan*d,-d); }`;
// How much sky a point between houses still sees, from a small map of roof heights round the rider
const CANYON = `uniform sampler2D uRoof; uniform vec4 uRoofBox; uniform float uCan;
  float canyon(vec3 p,int n){ if(uCan<=0.) return 1.; vec2 c=(p.xz-uRoofBox.xy)/uRoofBox.z; float e=max(abs(c.x-.5),abs(c.y-.5)); if(e>.5) return 1.; float s=0.;
    for(int i=0;i<n;i++){ float a=6.2832*(float(i)+.5)/float(n); vec2 d=vec2(cos(a),sin(a)); float t=0.;
      t=max(t,(texture2D(uRoof,c+d*5./uRoofBox.z).r-p.y)/5.); t=max(t,(texture2D(uRoof,c+d*11./uRoofBox.z).r-p.y)/11.); t=max(t,(texture2D(uRoof,c+d*24./uRoofBox.z).r-p.y)/24.); s+=1./(1.+t*t); }
    return mix(1.,mix(.08,1.,s/float(n)),uCan*(1.-smoothstep(.4,.5,e))); }`;
const TAP = `uniform sampler2D uAO,uDep,uHalf; uniform vec2 uHpx; uniform float uAoOn;
  // Half-size shading brought up to full size: of the four nearest, trust those at the same distance
  vec3 shade(vec2 uv,float d){ if(uAoOn<.5) return vec3(1.,0.,1.); vec2 g=uv/uHpx-.5,f=fract(g); vec2 b=(floor(g)+.5)*uHpx; vec3 s=vec3(0.); float w=1e-5, near=9.;
    for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1),float(i>>1)), q=b+o*uHpx; float k=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)+.02, e=abs(textureLod(uHalf,q,0.).r-d)/d; near=min(near,e); k/=1e-3+e; s+=textureLod(uAO,q,0.).rgb*k; w+=k; }
    s/=w; float no=smoothstep(.03,.12,near); return vec3(mix(s.x,max(s.x,.72),no),s.y*(1.-no),s.z); }     // wall seen between twigs: none of the four knows it, so only a guess, or it would sparkle beside shaded neighbours
  // a = share of direct light. Ambient loses what corners hide, direct light what a small thing nearby blocks (not where a is 1: lamps, sky, and leaves, whose alpha is their outline); light bounced inside a corner keeps some of its colour
  // One broken number (NaN) would spread through every later pass: such a point counts as missing
  bool good(vec4 c){ return c.r+c.g+c.b+c.a<1e5&&min(c.r,min(c.g,c.b))>=0.; }
  vec3 lit(vec4 c,vec3 s){ if(!good(c)) return vec3(.02); float a=min(c.a,1.); vec3 al=clamp(c.rgb/(max(c.r,max(c.g,c.b))+1e-4),0.,1.)*.45; float o=s.x*s.z; vec3 m=o/(1.-al*(1.-o)); return c.rgb*(m*(1.-a)+(1.-s.y*(1.-smoothstep(.93,.99,a)))*a); }`;

class Pass {
  constructor(fragmentShader, uniforms, defines = {}) { this.u = uniforms; this.m = new T.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 vUv;\n' + fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false }); this.s = new T.Scene(); this.s.matrixWorldAutoUpdate = false; const q = new T.Mesh(geo, this.m); q.frustumCulled = false; this.s.add(q); this.s.updateMatrixWorld(); }
  to(R, t) { R.setRenderTarget(t); R.render(this.s, Pass.cam); }
}
Pass.cam = new T.Camera(); const U = v => ({ value: v });

export class Post {
  constructor(R) {
    this.R = R; const gl = R.getContext(), q = new URLSearchParams(location.search).get('q'); let ok = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    this.f32 = !!gl.getExtension('EXT_color_buffer_float'); if (ok) { const t = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }), was = R.getRenderTarget(); R.setRenderTarget(t); ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; R.setRenderTarget(was); t.dispose(); }
    this.ok = ok && !/[?&]plain/.test(location.search); this._q = LEVELS[q] ? q : 'high'; this.n = 0; this.w = this.h = 0; this.prev = new T.Matrix4(); this.pp = new T.Vector3(); this.cut = true; this.M = new T.Matrix4(); this.N = new T.Matrix4(); this.v = new T.Vector3(); this.sz = new T.Vector2(); this.cc = new T.Color(); this.roof = { x: 1e9, z: 0, s: 0, job: null };
    // Materials are built for the HDR picture, not for the screen, so getting them ready must happen with that picture bound
    if (this.ok) { const c = this.raw = R.compile.bind(R), ca = R.compileAsync.bind(R), wrap = f => (...a) => { const was = R.getRenderTarget(); this.size(); R.setRenderTarget(this.A); const r = f(...a); R.setRenderTarget(was); return r; }; R.compile = wrap(c); R.compileAsync = wrap(ca); this.build(); }
  }
  get quality() { return this._q; }
  // Before the first picture at once; later the new passes are compiled beside the old ones and take over when they can draw
  set quality(q) {
    if (!LEVELS[q] || q === (this.want || this._q)) return; if (!this.ok || !this.n || !this.R.extensions.has('KHR_parallel_shader_compile') || /[?&]still/.test(location.search)) { this._q = q; this.w = 0; this.cast = 0; if (this.ok) { this.build(); this.size(); } return; }
    this.want = q; const R = this.R, was = { P: this.P, S: this.S, _q: this._q }; if (q === was._q) return void (this.want = null); this.P = null; this._q = q; this.build(); const next = { P: this.P, S: this.S, _q: q }; Object.assign(this, was); const L = Object.entries(next.P), progs = this.passes(L, q).map(f => f()), t0 = performance.now();
    const look = () => { if (this.want !== q) { for (const [, p] of L) p.m.dispose(); return; } if (progs.some(p => p && !p.isReady()) && performance.now() - t0 < 20000) return void setTimeout(look, 40); this.want = null; for (const p of Object.values(this.P)) p.m.dispose(); Object.assign(this, next); this.w = 0; this.cast = 0; this.size(); }; look();
  }
  // One function for each pass that starts its program and hands it back
  passes(L = Object.entries(this.P || {}), q = this._q) { const R = this.R; return this.ok ? L.map(([k, p]) => () => { const rt = R.getRenderTarget(); this.size(); R.setRenderTarget(k === 'fxaa' || k === 'last' && LEVELS[q].taa ? null : this.A); this.raw(p.s, Pass.cam); R.setRenderTarget(rt); return R.properties.get(p.m).currentProgram; }) : []; }
  get soft() { return !!LEVELS[this.want || this._q].aa; }
  build() {
    const L = LEVELS[this._q], S = this.S = { uInv: U(new T.Matrix4()), uView: U(new T.Matrix4()), uLens: U(new T.Vector4()), uTan: U(new T.Vector2()), uDep: U(null), uHalf: U(null), uHpx: U(new T.Vector2()), uAO: U(null), uAoOn: U(L.ao ? 1 : 0), uRoof: U(null), uRoofBox: U(new T.Vector4(0, 0, 1, 0)), uCan: U(0), uPx: U(new T.Vector2()), uFrame: U(0), uSun: U(new T.Vector3()), uSize: U(1.6), uCol: U(null), uBack: U(new T.Matrix4()), uJit: U(new T.Vector2()) };
    for (const p of Object.values(this.P || {})) p.m.dispose(); this.P = {
      half: new Pass(`${VIEW} uniform sampler2D uDep; uniform vec2 uPx; void main(){ vec4 z=vec4(textureLod(uDep,vUv+uPx*vec2(-.5,-.5),0.).r,textureLod(uDep,vUv+uPx*vec2(.5,-.5),0.).r,textureLod(uDep,vUv+uPx*vec2(-.5,.5),0.).r,textureLod(uDep,vUv+uPx*.5,0.).r);
        // Depth runs evenly across a flat surface: there the middle of the four is the truth, and no pattern gets into the shading of a street seen at a flat angle
        float lo=min(min(z.x,z.y),min(z.z,z.w)), hi=max(max(z.x,z.y),max(z.z,z.w)), b=1.-lo; if(hi-lo<.12*b&&abs(z.x+z.w-z.y-z.z)<.004*b+3e-7){ gl_FragColor=vec4(metres(dot(z,vec4(.25)))); return; }
        // elsewhere nearest and farthest by turns, like a chessboard: both a railing and the wall behind it survive
        gl_FragColor=vec4(metres(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5?min(min(z.x,z.y),min(z.z,z.w)):max(max(z.x,z.y),max(z.z,z.w)))); }`, S),
      // Ground-truth ambient occlusion (Jimenez 2016): the arc of sky left open in a few slices through the point
      ao: new Pass(`${VIEW} ${CANYON} uniform sampler2D uHalf; uniform vec2 uHpx; uniform float uFrame,uSize; uniform vec3 uSun; 
        float D(vec2 u){ return textureLod(uHalf,u,0.).r; }
        void main(){ float d=D(vUv); if(d>uLens.y*.9){ gl_FragColor=vec4(1.,0.,1.,1.); return; } vec3 p=eyeAt(vUv,d); vec2 h=uHpx;
          float dl=D(vUv-vec2(h.x,0.)),dr=D(vUv+vec2(h.x,0.)),db=D(vUv-vec2(0.,h.y)),dt=D(vUv+vec2(0.,h.y));
          float l2=D(vUv-vec2(2.*h.x,0.)),r2=D(vUv+vec2(2.*h.x,0.)),b2=D(vUv-vec2(0.,2.*h.y)),t2=D(vUv+vec2(0.,2.*h.y)); // the side whose slope carries on is the same surface
          float far=d*1.02+.25; if(min(l2,r2)>far||min(b2,t2)>far){ gl_FragColor=vec4(1.,0.,canyon((uInv*vec4(p,1.)).xyz,8),1.); return; } // a twig or a wire: nothing to hide its light, and no normal to go by
          vec3 px=abs(2.*dl-l2-d)<abs(2.*dr-r2-d)?p-eyeAt(vUv-vec2(h.x,0.),dl):eyeAt(vUv+vec2(h.x,0.),dr)-p, py=abs(2.*db-b2-d)<abs(2.*dt-t2-d)?p-eyeAt(vUv-vec2(0.,h.y),db):eyeAt(vUv+vec2(0.,h.y),dt)-p;
          vec3 n=normalize(cross(px,py)), v=normalize(-p); vec2 c=floor(gl_FragCoord.xy); float no=mod(c.x+c.y*2.+uFrame*3.,4.)/4., no2=mod(c.x*3.+c.y+uFrame,4.)/4.+.125; if(dot(n,v)<0.) n=-n;
          float R=uSize+d*.012, px1=R/(d*uTan.y*2.)/h.y; px1=min(px1,90.); float ao=0.;
          if(px1>1.5){ for(int s=0;s<SL;s++){ float f=3.14159*(float(s)+no)/float(SL); vec2 o=vec2(cos(f),sin(f)); vec3 dv=vec3(o,0.), od=dv-dot(dv,v)*v, ax=normalize(cross(dv,v)), pn=n-ax*dot(n,ax); float ln=length(pn)+1e-4, cn=clamp(dot(pn,v)/ln,0.,1.), nn=sign(dot(od,pn))*acos(cn); vec2 hz=vec2(cos(nn-1.5708),cos(nn+1.5708));
              for(int k=0;k<2;k++){ float sg=k==0?-1.:1., lo=k==0?hz.x:hz.y, hc=lo; for(int j=0;j<ST;j++){ float t=(float(j)+no2)/float(ST); t=t*t*px1+1.; vec2 u=(floor((vUv+sg*o*t*h)/h)+.5)*h; if(any(greaterThan(abs(u-.5),vec2(.5)))) break; vec3 q=eyeAt(u,D(u))-p; float l=length(q); hc=max(hc,mix(lo,dot(q/l,v),clamp(1.35-l*l/(R*R)*1.35,0.,1.)*clamp(1.6-q.z*2.9/R,0.,1.))); } if(k==0) hz.x=hc; else hz.y=hc; }
              float a=nn+max(-acos(hz.x)-nn,-1.5708), b=nn+min(acos(hz.y)-nn,1.5708); ao+=ln*.25*((cn+2.*a*sin(nn)-cos(2.*a-nn))+(cn+2.*b*sin(nn)-cos(2.*b-nn))); }
            ao=clamp(ao/float(SL),0.,1.); ao*=sqrt(ao); ao=mix(1.,ao,smoothstep(1.5,4.,px1)); } else ao=1.;
          // (a rail or a leg a metre in front hides nothing: see the last clamp above)
          // A short walk towards the sun finds tyres, kerbs and feet that the shadow rings are too coarse for
          float cs=0.; float nl=dot(n,uSun); if(nl>.02&&d<160.){ float len=.22+.014*d; vec3 st=uSun*len/float(CS); vec3 q=p+n*(.012+d*.0022)+st*no2; for(int j=0;j<CS;j++){ q+=st; vec2 u=q.xy/(-q.z*uTan)*.5+.5; if(any(greaterThan(abs(u-.5),vec2(.5)))) break; float g=-q.z-D(u); if(g>.008+d*.0015&&g<.12+.02*d){ cs=1.-.5*float(j)/float(CS); break; } } cs*=smoothstep(160.,90.,d); }
          vec3 w=(uInv*vec4(p,1.)).xyz, wn=mat3(uInv)*n; float ca=canyon(w+wn*1.2,8);
          gl_FragColor=vec4(ao,cs,ca,1.); }`, S, { SL: L.ao || 1, ST: L.ao > 2 ? 5 : 4, CS: L.ao > 2 ? 14 : 9 }),
      blur: new Pass(`uniform sampler2D uAO,uHalf; uniform vec2 uHpx; void main(){ float d=textureLod(uHalf,vUv,0.).r,w=0.; vec3 s=vec3(0.); for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 q=vUv+(vec2(x,y)+.0)*uHpx; float k=1./(1.+60.*abs(textureLod(uHalf,q,0.).r-d)/d); k*=k; s+=textureLod(uAO,q,0.).rgb*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`, { ...S, uAO: U(null) }),
      // Temporal anti-aliasing: last picture moved along with the camera, held inside the colours now seen round the point
      taa: new Pass(`${VIEW} ${TAP} uniform sampler2D uCol,uOld; uniform mat4 uBack; uniform vec2 uPx,uJit; uniform float uFresh,uRate;
        vec3 sq(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 un(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),1e-3); }
        vec3 yc(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); } vec3 rg(vec3 c){ return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z); }
        vec3 old(vec2 uv){ vec2 s=1./uPx,p=uv*s,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2; vec2 a=(c-1.)*uPx,b=(c+2.)*uPx,m=(c+w2/w)*uPx;
          vec4 r=vec4(textureLod(uOld,vec2(m.x,a.y),0.).rgb,1.)*w.x*w0.y+vec4(textureLod(uOld,vec2(a.x,m.y),0.).rgb,1.)*w0.x*w.y+vec4(textureLod(uOld,m,0.).rgb,1.)*w.x*w.y+vec4(textureLod(uOld,vec2(b.x,m.y),0.).rgb,1.)*w3.x*w.y+vec4(textureLod(uOld,vec2(m.x,b.y),0.).rgb,1.)*w.x*w3.y; return max(r.rgb/r.a,0.); }
        void main(){ float z=textureLod(uDep,vUv,0.).r; vec3 sh=shade(vUv,metres(z)); vec3 c=vec3(0.),m1=vec3(0.),m2=vec3(0.); float best=z; vec2 bo=vec2(0.); float ws=0.;
          for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); vec4 t=textureLod(uCol,vUv+o*uPx,0.); if(!good(t)) t=textureLod(uCol,vUv-o.yx*uPx,0.); vec3 s=yc(sq(lit(t,sh))); m1+=s; m2+=s*s; vec2 e=o-uJit; float w=exp(-1.6*dot(e,e)); c+=s*w; ws+=w; if(x!=0&&y!=0){ float k=textureLod(uDep,vUv+o*uPx*1.,0.).r; if(k<best){ best=k; bo=o; } } }
          c/=ws; m1/=9.; m2=sqrt(max(m2/9.-m1*m1,0.)); vec2 q=vUv+bo*uPx; vec4 h=uBack*vec4(q*2.-1.,best*2.-1.,1.); vec2 u=h.xy/h.w*.5+.5-bo*uPx; 
          if(uFresh>.5||any(greaterThan(abs(u-.5),vec2(.5)))){ gl_FragColor=vec4(un(rg(c)),1.); return; }
          vec3 ol=old(u); if(!(ol.r+ol.g+ol.b<1e5)){ gl_FragColor=vec4(un(rg(c)),1.); return; } vec3 p=yc(sq(ol)),d=p-m1,e=m2*1.25+1e-4; vec3 r=abs(d/e); float k=max(r.x,max(r.y,r.z)); if(k>1.) p=m1+d/k; float mv=length((u-vUv)/uPx);
          float fly=0.; if(best<1.&&min(min(textureLod(uDep,vUv+vec2(44.,0.)*uPx,0.).r,textureLod(uDep,vUv-vec2(44.,0.)*uPx,0.).r),min(textureLod(uDep,vUv+vec2(0.,44.)*uPx,0.).r,textureLod(uDep,vUv-vec2(0.,44.)*uPx,0.).r))>=1.){ fly=1.; for(int i=0;i<40&&fly>0.;i++){ float a=float(i)*.15708; if(textureLod(uDep,vUv+vec2(cos(a),sin(a))*44.*uPx,0.).r<1.) fly=0.; } } // a bird: nothing but sky round it; the last picture knows nothing of its movement
          gl_FragColor=vec4(un(clamp(rg(mix(p,c,max(max(mix(.07,.16,min(mv/12.,1.)),uRate),fly*.75))),0.,.998)),1.); }`, { ...S, uOld: U(null), uFresh: U(1), uRate: U(1) }),
      down: new Pass(`uniform sampler2D uTex; uniform vec2 uT; uniform float uFirst; uniform sampler2D uTop; uniform float uOver; vec3 g(vec2 o){ vec3 c=min(textureLod(uTex,vUv+o*uT,0.).rgb,vec3(60.)); if(!(c.r+c.g+c.b<1e5)) c=vec3(0.); return uFirst>.5?c/(1.+.25*max(c.r,max(c.g,c.b))):c; }
        void main(){ vec3 c=(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.125+(g(vec2(-2.,-2.))+g(vec2(2.,-2.))+g(vec2(-2.,2.))+g(vec2(2.,2.)))*.03125+(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,-2.))+g(vec2(0.,2.)))*.0625+g(vec2(0.))*.125;
          if(uFirst>.5){ c/=max(1.-.25*max(c.r,max(c.g,c.b)),.02); if(uOver>.5) c*=1.-textureLod(uTop,vUv,0.).a; } gl_FragColor=vec4(c,1.); }`, { uTex: U(null), uT: U(new T.Vector2()), uFirst: U(0), uTop: U(null), uOver: U(0) }),
      up: new Pass(`uniform sampler2D uTex,uLow; uniform vec2 uT; uniform float uMix; vec3 g(vec2 o){ return textureLod(uLow,vUv+o*uT,0.).rgb; } void main(){ vec3 c=g(vec2(0.))*.25+(g(vec2(1.,0.))+g(vec2(-1.,0.))+g(vec2(0.,1.))+g(vec2(0.,-1.)))*.125+(g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))*.0625; gl_FragColor=vec4(mix(textureLod(uTex,vUv,0.).rgb,c,uMix),1.); }`, { uTex: U(null), uLow: U(null), uT: U(new T.Vector2()), uMix: U(.6) }),
      // The eye: average brightness (in logarithms, the middle and lower part of the view count most), followed slowly
      eye: new Pass(`uniform sampler2D uTex,uOld; uniform float uK,uKey; void main(){ float s=0.,w=0.; for(int y=0;y<6;y++) for(int x=0;x<8;x++){ vec2 u=(vec2(x,y)+.5)/vec2(8.,6.); float k=1.-.6*length(u-vec2(.5,.42)), l=dot(textureLod(uTex,u,0.).rgb,vec3(.2126,.7152,.0722)); s+=k*log(clamp(l,1e-4,1.2)); w+=k; } float e=clamp(pow(uKey/exp(s/w),.35),.8,1.3); gl_FragColor=vec4(mix(textureLod(uOld,vec2(.5),0.).r,e,uK)); }`, { uTex: U(null), uOld: U(null), uK: U(1), uKey: U(.17) }),
      last: new Pass(`${VIEW} ${TAP} ${CANYON} ${CURVE} uniform sampler2D uCol,uTop,uGlow,uEye; uniform mat4 uBack; uniform vec2 uPx; uniform vec4 uMix; uniform vec4 uTone; uniform float uSat,uExp,uOver,uFrame,uLim;
        vec4 at(vec2 u){
          #ifdef TAA
            return vec4(textureLod(uCol,u,0.).rgb,1.);
          #else
            vec4 c=textureLod(uCol,u,0.); if(!good(c)) c=textureLod(uCol,u+uPx,0.); float z=textureLod(uDep,u,0.).r,d=metres(z); vec3 s=shade(u,d);
            #ifdef LOW
              if(c.a<.99&&d<900.) s.z=canyon((uInv*vec4(eyeAt(u,d),1.)).xyz+vec3(0.,.6,0.),6);
            #endif
            return vec4(lit(c,s),1.);
          #endif
        }
        void main(){ vec3 c=at(vUv).rgb; float cv=0.; vec4 top=vec4(0.); if(uOver>.5) top=textureLod(uTop,vUv,0.);
          #ifdef TAA // a little of the sharpness that averaging took
            vec3 b=(at(vUv+vec2(uPx.x,0.)).rgb+at(vUv-vec2(uPx.x,0.)).rgb+at(vUv+vec2(0.,uPx.y)).rgb+at(vUv-vec2(0.,uPx.y)).rgb)*.25; c=max(c+clamp((c-b)*.45,-.18*c,.18*c),0.);
          #endif
          #if BLUR>0
            if(uMix.y>0.&&top.a<.99){ float z=textureLod(uDep,vUv,0.).r; vec4 h=uBack*vec4(vUv*2.-1.,z*2.-1.,1.); vec2 v=(vUv-(h.xy/h.w*.5+.5))*uMix.y; float l=length(v*vec2(uPx.y/uPx.x,1.)); v*=min(1.,uLim/max(l,1e-5)); if(length(v/uPx)>1.5){ float no=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFrame*5.6,vec2(.06711056,.00583715))))-.5; vec3 s=c; for(int i=0;i<BLUR;i++) s+=at(vUv+v*((float(i)+.5+no)/float(BLUR)-.5)).rgb; c=s/float(BLUR+1); } }
          #endif
          c*=uTone.rgb; { float y=dot(c,vec3(.2126,.7152,.0722)); c*=pow(max(y,1e-4)/.14,uTone.w); c=max(mix(vec3(y*pow(max(y,1e-4)/.14,uTone.w)),c,uSat),0.); } c=c*(1.-top.a)+top.rgb; c=mix(c,textureLod(uGlow,vUv,0.).rgb,uMix.x);
          vec2 q=vUv-.5; float r=dot(q,q); c*=1.-uMix.z*smoothstep(.12,.55,r); c=max(c-uMix.w*(1.-smoothstep(0.,.25,max(c.r,max(c.g,c.b)))),0.); c=filmic(c*uExp*textureLod(uEye,vec2(.5),0.).r);
          c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; 
          #ifdef TAA
            gl_FragColor=vec4(c,1.);
          #else
            gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));
          #endif
        }`,
        { ...S, uCol: U(null), uTop: U(null), uGlow: U(null), uEye: U(null), uMix: U(new T.Vector4(.045, 0, .22, 0)), uExp: U(1), uOver: U(0), uTone: U(new T.Vector4(1, 1, 1, 0)), uSat: U(1), uLim: U(.03) }, { BLUR: L.blur, ...(L.taa ? { TAA: 1 } : {}), ...(L.ao ? {} : { LOW: 1 }) }),
      // FXAA (after Timothy Lottes) where there is no steady picture over time
      fxaa: new Pass(`uniform sampler2D uTex; uniform vec2 uPx; void main(){ vec4 m=textureLod(uTex,vUv,0.); float nw=textureLod(uTex,vUv+vec2(-1.,-1.)*uPx,0.).a,ne=textureLod(uTex,vUv+vec2(1.,-1.)*uPx,0.).a,sw=textureLod(uTex,vUv+vec2(-1.,1.)*uPx,0.).a,se=textureLod(uTex,vUv+uPx,0.).a, lo=min(m.a,min(min(nw,ne),min(sw,se))),hi=max(m.a,max(max(nw,ne),max(sw,se)));
        if(hi-lo<max(.035,hi*.11)){ gl_FragColor=vec4(m.rgb,1.); return; } vec2 d=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se)); float r=max((nw+ne+sw+se)*.03125,.0078); d=clamp(d/(min(abs(d.x),abs(d.y))+r),-8.,8.)*uPx;
        vec3 a=.5*(textureLod(uTex,vUv+d*(1./3.-.5),0.).rgb+textureLod(uTex,vUv+d*(2./3.-.5),0.).rgb); vec4 b4=textureLod(uTex,vUv-d*.5,0.),c4=textureLod(uTex,vUv+d*.5,0.); vec3 b=a*.5+.25*(b4.rgb+c4.rgb); float l=dot(b,vec3(.299,.587,.114)); gl_FragColor=vec4(l<lo||l>hi?a:b,1.); }`, { uTex: U(null), uPx: S.uPx }),
    };
  }
  free() { for (const t of this.all || []) { t.depthTexture?.dispose(); t.dispose(); } this.all = []; }
  size() {
    if (!this.ok) return; const s = this.R.getDrawingBufferSize(this.sz), w = Math.max(2, s.x), h = Math.max(2, s.y); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.free(); this.cut = true; const L = LEVELS[this._q], H = T.HalfFloatType;
    const mk = (w, h, o = {}) => { const t = new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: H, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o }); this.all.push(t); return t; };
    const A = this.A = mk(w, h, { depthBuffer: true, samples: L.aa }); A.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); this.K = null; this.mk = mk;
    if (L.ao) { const o = { minFilter: T.NearestFilter, magFilter: T.NearestFilter }; this.D = mk((w + 1) / 2, (h + 1) / 2, { ...o, format: T.RedFormat, type: this.f32 ? T.FloatType : H }); this.O = [0, 1].map(() => mk((w + 1) / 2, (h + 1) / 2, { ...o, type: T.UnsignedByteType })); }
    if (L.taa) this.T = [0, 1].map(() => mk(w, h)); this.B = []; let a = w / 2, b = h / 2; for (let i = 0; i < L.bloom && Math.min(a, b) >= 2; i++) { this.B.push(mk(a, b)); a /= 2; b /= 2; } this.G = this.B.slice(0, -1).map(t => mk(t.width, t.height)); 
    this.E = [0, 1].map(() => mk(1, 1, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, format: T.RedFormat })); if (!L.taa) this.F = mk(w, h, { type: T.UnsignedByteType });
  }
  // Roof heights round the rider, drawn a few houses at a time into a small picture. Empty in the lab.
  roofs(p, high) {
    const B = W.b, r = this.roof, S = this.S; if (!B || !W.bFirst || high > 1500) return void (S.uCan.value = 0); const N = 256, s = high < 40 ? 1.6 : Math.min(9, 2.4 + high / 220), box = N * s; r.buf ||= [0, 1].map(() => { const d = new Uint16Array(N * N), t = new T.DataTexture(d, N, N, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; return t; });
    if (!r.job && (Math.hypot(p.x - r.x, p.z - r.z) > box * .16 || Math.abs(s / (r.s || 1e-3) - 1) > .25)) { const x0 = p.x - box / 2, z0 = p.z - box / 2, L = []; for (let j = Math.max(0, Math.floor((z0 - W.Z0) / 200)); j <= Math.min(W.TZ - 1, Math.floor((z0 + box - W.Z0) / 200)); j++) for (let i = Math.max(0, Math.floor((x0 - W.X0) / 200)); i <= Math.min(W.TX - 1, Math.floor((x0 + box - W.X0) / 200)); i++) L.push(j * W.TX + i); r.job = { x0, z0, s, L, i: 0, x: p.x, z: p.z, far: Math.hypot(p.x - r.x, p.z - r.z) > box * .4 }; r.buf[1].image.data.fill(0); }
    const J = r.job; if (J) { const d = r.buf[1].image.data, t0 = performance.now(); while (J.i < J.L.length && (J.far || performance.now() - t0 < .7)) { const t = J.L[J.i++]; for (let b = W.bFirst[t]; b < W.bFirst[t + 1]; b++) { if (B.kind[b] === 8) continue; const f = Math.sqrt(Math.max(.3, B.fill[b])), w = B.w[b] * f / 2 + s * .3, q = B.d[b] * f / 2 + s * .3, c = Math.cos(B.a[b]), n = Math.sin(B.a[b]), cx = (B.x[b] - J.x0) / J.s, cz = (B.z[b] - J.z0) / J.s, e = Math.hypot(w, q) / J.s, top = T.DataUtils.toHalfFloat(B.y[b] + B.h[b]);
      for (let y = Math.max(1, Math.floor(cz - e)); y <= Math.min(N - 2, cz + e); y++) for (let x = Math.max(1, Math.floor(cx - e)); x <= Math.min(N - 2, cx + e); x++) { const ux = (x + .5 - cx) * J.s, uz = (y + .5 - cz) * J.s; if (Math.abs(ux * c + uz * n) < w && Math.abs(-ux * n + uz * c) < q && d[y * N + x] < top) d[y * N + x] = top; } } }
      if (J.i >= J.L.length) { r.buf.reverse(); r.buf[0].needsUpdate = true; S.uRoof.value = r.buf[0]; S.uRoofBox.value.set(J.x0, J.z0, J.s * N, 0); r.x = J.x; r.z = J.z; r.s = J.s; r.job = null; } }
    S.uCan.value = S.uRoof.value ? this.can * Math.min(1, Math.max(0, (1500 - high) / 500)) : 0;
  }
  plain(scene, cam, over) { const R = this.R; air[4].x = 0; csm[4].y = 0; R.setRenderTarget(null); R.clear(); R.render(scene, cam); over?.(); }
  render(scene, cam, over, info = {}) {
    const R = this.R, sky = scene.userData.sky, L = LEVELS[this._q]; if (sky) { if (this.cast !== L.cast) { this.cast = L.cast; sky.shadowSize = Math.min(L.cast, R.capabilities.maxTextureSize / 2); } cam.updateMatrixWorld(); sky.fit(cam); }
    if (!this.ok) return this.plain(scene, cam, over);
    this.size(); const S = this.S, P = this.P, dt = info.dt || 0, high = info.high || 0, H = sky?.hour || {}, n = ++this.n; this.can = H.can ?? 0; const q = v => v;
    // A jump of the camera means a new picture: forget the old one
    const p = cam.position, far = p.distanceTo(this.pp) > Math.max(6, high * .35) || this.fov && Math.abs(this.fov - cam.fov) > 8; this.pp.copy(p); this.fov = cam.fov; if (far) this.cut = true;
    const J = S.uJit.value.set(0, 0); if (L.taa) { const h = (i, b) => { let f = 1, r = 0; for (; i; i = i / b | 0) { f /= b; r += f * (i % b); } return r - .5; }; J.set(h(n % 8 + 1, 2), h(n % 8 + 1, 3)); }
    const pe = cam.projectionMatrix.elements, V = cam.matrixWorldInverse; const clean = this.M.multiplyMatrices(cam.projectionMatrix, V); this.N.copy(clean).invert(); S.uBack.value.multiplyMatrices(this.cut ? clean : this.prev, this.N); const keep = [pe[8], pe[9]];
    S.uTan.value.set(1 / pe[0], 1 / pe[5]); S.uLens.value.set(cam.near * cam.far, cam.far, cam.far - cam.near, 0); S.uInv.value.copy(cam.matrixWorld); S.uView.value.copy(V); S.uPx.value.set(1 / this.w, 1 / this.h); S.uFrame.value = L.taa ? n % 8 : 0; S.uSize.value = 2.2 + Math.min(24, high * .035); if (sky) S.uSun.value.copy(sky.dir).transformDirection(V);
    csm[4].y = L.taa ? 1 : 0; csm[4].z = L.taa ? .2 : .11; csm[5].w = L.taa ? n % 8 * 5.588 : 0; shared.uDither.value = csm[5].w; this.roofs(sky?.p || p, high);
    if (L.taa) { pe[8] += J.x * 2 / this.w; pe[9] += J.y * 2 / this.h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
    // Leaves and railings cut out of pictures get soft edges from the same four samples
    if (L.aa && n % 40 === 1) scene.traverse(m => { const a = m.material; if (a && !Array.isArray(a) && a.alphaTest > 0 && !a.transparent && !a.alphaToCoverage) { a.alphaToCoverage = true; a.needsUpdate = true; } });
    R.getClearColor(this.cc); const ca = R.getClearAlpha(); air[4].x = 1; R.setRenderTarget(this.A); R.setClearColor(0, 1); R.clear(); R.render(scene, cam); air[4].x = 0;
    if (L.taa) { pe[8] = keep[0]; pe[9] = keep[1]; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
    if (over) { this.K ||= this.mk(this.w, this.h, { depthBuffer: true, samples: 4 }); R.setRenderTarget(this.K); R.setClearColor(0, 0); R.clear(); over(); } R.setClearColor(this.cc, ca);
    const auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; S.uDep.value = this.A.depthTexture; S.uCol.value = this.A.texture;
    if (L.ao) { S.uHpx.value.set(1 / this.D.width, 1 / this.D.height); P.half.to(R, this.D); S.uHalf.value = this.D.texture; P.ao.to(R, this.O[0]); P.blur.u.uAO.value = this.O[0].texture; P.blur.to(R, this.O[1]); S.uAO.value = this.O[1].texture; }
    let src = this.A; if (L.taa) { this.T.reverse(); P.taa.u.uOld.value = this.T[1].texture; P.taa.u.uFresh.value = this.cut ? 1 : 0; this.age = this.cut ? 1 : this.age + 1; P.taa.u.uRate.value = 1 / this.age; P.taa.to(R, this.T[0]); src = this.T[0]; }
    const d = P.down.u; d.uOver.value = over ? 1 : 0; d.uTop.value = this.K?.texture || null; this.B.forEach((b, i) => { const s = i ? this.B[i - 1] : src; d.uTex.value = s.texture; d.uT.value.set(1 / s.width, 1 / s.height); d.uFirst.value = i ? 0 : 1; P.down.to(R, b); });
    let low = this.B.at(-1); for (let i = this.G.length - 1; i >= 0; i--) { const u = P.up.u; u.uTex.value = this.B[i].texture; u.uLow.value = low.texture; u.uT.value.set(1 / low.width, 1 / low.height); P.up.to(R, this.G[i]); low = this.G[i]; }
    this.E.reverse(); const e = P.eye.u; e.uTex.value = this.B[Math.min(3, this.B.length - 1)].texture; e.uOld.value = this.E[1].texture; e.uK.value = this.cut ? 1 : 1 - Math.exp(-dt * 1.1); e.uKey.value = H.key || .17; P.eye.to(R, this.E[0]);
    const f = P.last.u; f.uCol.value = src.texture; f.uTop.value = d.uTop.value; f.uOver.value = d.uOver.value; f.uGlow.value = low.texture; f.uEye.value = this.E[0].texture; f.uExp.value = R.toneMappingExposure; f.uMix.value.set(.05 + .05 * (H.night || 0), L.blur && !this.cut && dt > .002 && info.v > 2 ? Math.min(1.2, (info.swoop ? .024 : .015) / dt) : 0, high > 60 ? .06 : .1, high > 60 ? .016 * (1 - (H.night || 0)) : 0);     // from high up the haze lifts the darkest parts: take a trace of it back
    { const k = (1 - (H.night || 0)) * Math.min(1, Math.max(0, (high - 40) / 180)) * (H.night > .5 ? 1 : .4 + .6 * Math.min(1, Math.max(0, (H.el - 14) / 8))); const far = k * Math.min(1, Math.max(0, (high - 500) / 1500)), g = 1 + .5 * k - .42 * far + (H.night > .5 ? 0 : .75 * Math.min(1, Math.max(0, (22 - H.el) / 8))) * Math.min(1, Math.max(0, (high - 300) / 1200)); f.uTone.value.set(g * (1 + .03 * k), g, g * (1 - .01 * k), .07 * Math.max(0, 1 - 4 * (H.night || 0)) + .24 * k + .26 * far); f.uSat.value = 1 + .34 * k + .3 * far; if (H.tint) { f.uTone.value.x *= H.tint[0]; f.uTone.value.z *= H.tint[2]; } f.uLim.value = info.swoop ? .055 : .032; }     // the higher the eye, the clearer: brighter, a little more contrast and colour, as a pilot sees it
    if (this.show && L.ao) { f.uGlow.value = this.O[1].texture; f.uMix.value.set(1, 0, 0, 0); f.uExp.value = 1; f.uOver.value = 0; }     // to look at the shading alone
    if (L.taa) P.last.to(R, null); else { P.last.to(R, this.F); P.fxaa.u.uTex.value = this.F.texture; P.fxaa.to(R, null); }
    R.setRenderTarget(null); R.shadowMap.autoUpdate = auto; this.prev.copy(clean); this.cut = false;
  }
}
// A street of plain boxes to judge the light by: node tools/look.mjs /tmp/light js/post.js spec.json
export async function lab({ scene, tex, T }) {
  const std = (m, o = {}) => { const t = m.clone(); t.repeat.set(3, 3); t.needsUpdate = true; return new T.MeshStandardMaterial({ map: t, roughness: .9, ...o }); }, add = (g, m, x, y, z, ry = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const M = [std(tex.concrete, { color: 0xd8c8a8 }), std(tex.concrete, { color: 0xb06a50 }), std(tex.concrete, { color: 0xe6e2d8 }), std(tex.paving)], dark = new T.MeshStandardMaterial({ color: 0x1b2024, roughness: .12 }), car = new T.MeshPhysicalMaterial({ color: 0x39424a, roughness: .35, metalness: .6, clearcoat: 1, clearcoatRoughness: .05 }), iron = new T.MeshStandardMaterial({ color: 0x20262a, roughness: .5, metalness: .4 }), glow = new T.MeshBasicMaterial({ color: new T.Color(6, 4, 2) });
  for (const s of [-1, 1]) { add(new T.BoxGeometry(3, .15, 120), M[3], s * 6, .075, 0); for (let i = 0; i < 9; i++) { const h = 10 + (i * 7 + (s > 0 ? 3 : 0)) % 9, z = 48 - i * 12; add(new T.BoxGeometry(12, h, 11.8), M[(i + (s > 0 ? 1 : 0)) % 3], s * 13.5, h / 2, z); add(new T.BoxGeometry(.5, .35, 11.8), M[2], s * 7.4, h - .3, z); for (let f = 0; f < 3; f++) for (let k = -1; k < 2; k++) { add(new T.BoxGeometry(.06, 1.7, 1.1), dark, s * 7.5, 2 + f * 3.1, z + k * 3.4); add(new T.BoxGeometry(.3, .12, 1.4), M[2], s * 7.45, 1.05 + f * 3.1, z + k * 3.4); } } }
  for (const [x, z] of [[3, 8], [3, -2], [-3, -14]]) { add(new T.BoxGeometry(1.8, .6, 4.3), car, x, .62, z); add(new T.CapsuleGeometry(.62, 1.5, 6, 20).rotateX(Math.PI / 2), car, x, 1, z); for (const a of [-.8, .8]) for (const b of [-1.4, 1.4]) add(new T.CylinderGeometry(.33, .33, .22, 20).rotateZ(Math.PI / 2), iron, x + a, .33, z + b); }
  for (let i = 0; i < 4; i++) { add(new T.CylinderGeometry(.05, .08, 6, 10), iron, -4.9, 3, 12 - i * 14); add(new T.SphereGeometry(.16, 14, 10), glow, -4.9, 6.1, 12 - i * 14); add(new T.CylinderGeometry(.012, .012, 15, 5).rotateZ(Math.PI / 2), iron, 0, 7 + i * .3, 6 - i * 9); }
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#6f8f35'; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(8 + i * 37 % 112, 8 + i * 53 % 112, 9, 4, i, 0, 7); g.fill(); } const lt = new T.CanvasTexture(c); lt.colorSpace = T.SRGBColorSpace; const lm = new T.MeshStandardMaterial({ map: lt, alphaTest: .5, side: T.DoubleSide }); for (let i = 0; i < 90; i++) { const a = i * 2.4, r = 1.7 * Math.sqrt(i / 90); const o = add(new T.PlaneGeometry(1.1, 1.1), lm, 5.4 + Math.cos(a) * r, 4.5 + Math.sin(i * 1.7) * 1.3, 15 + Math.sin(a) * r, i); o.rotation.x = i; } add(new T.CylinderGeometry(.09, .14, 4, 10), std(tex.bark), 5.4, 2, 15);
}
