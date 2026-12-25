// The Parliament of Georgia and, across 9 April street, the Palace of Youth; and the poets Ilia and Akaki before the First Gymnasium (w9rust.js). Built by tools/lm_parl_build.mjs into models/lm-parl*.bin; notes/lm_parliament.md.
import { raw as fetchRaw } from '../unpack.js';
import * as T from '../../lib/three.module.js';
import { shared } from '../sky.js';
import { SCALE } from '../textures.js';
import { wall as stopWall } from '../solids.js';
export const ids = ['parliament'];
export const clear = [[44.79794, 41.69667, 6], [44.79913, 41.69611, 4], [44.79923, 41.69615, 4]];
const O = [-237.15, -393.9], TH = 2.04832, Y0 = 446, C = Math.cos(TH), S = Math.sin(TH);
const wx = (x, z) => O[0] + C * x + S * z, wz = (x, z) => O[1] - S * x + C * z;

async function mesh(url) {
  const raw = await fetchRaw(url), l = new DataView(raw).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, l)));
  const b = new Uint8Array(await new Response(new Blob([new Uint8Array(raw, 4 + l)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), n = h.n, P = new Float32Array(n * 3), N = new Int8Array(n * 4), K = new Uint8Array(n * 4), M = new Uint8Array(n * 4); let o = 0;
  for (let k = 0; k < 3; k++) { let v = 0; for (let i = 0; i < n; i++) { const q = b[o + i] | b[o + n + i] << 8; v = v + (q >> 1 ^ -(q & 1)) & 65535; P[3 * i + k] = v * h.sc + h.lo[k]; } o += 2 * n; }
  const run = (A, k) => { let v = 0; for (let i = 0; i < n; i++) A[4 * i + k] = v = v + b[o + i] & 255; o += n; };
  for (let k = 0; k < 3; k++) run(N, k); for (let k = 0; k < 4; k++) run(K, k); run(M, 0); run(M, 1);
  const I = new Uint32Array(h.i); let hi = 0; for (let i = 0; i < h.i; i++) { const v = hi - (b[o + i] | b[o + h.i + i] << 8 | b[o + 2 * h.i + i] << 16); I[i] = v; if (v === hi) hi++; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('aC', new T.BufferAttribute(K, 4, true)); g.setAttribute('aM', new T.BufferAttribute(M, 4)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}

// One material for everything. aC: colour and baked corner shade; aM: what it is made of (list M in lm_parl_kit.mjs), share of floodlight.
function stone(tex) {
  const m = new T.MeshStandardMaterial({ roughness: .85 }), u = { uTex: { value: tex.wall }, uNor: { value: tex.wallN } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC,aM; varying vec3 vP,vO; varying vec4 vC; flat varying vec4 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vO=normal; vC=aC; vM=aM;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uTex,uNor; uniform float uNight,uTime; varying vec3 vP,vO; varying vec4 vC; flat varying vec4 vM; vec3 gN,gE; float gRo,gMe,gAO;
      const float SC[16]=float[16](${SCALE.map(v => v.toFixed(3)).join(',')});
      float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float vn(vec2 p){ vec2 i=floor(p),f=p-i; f*=f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }
      vec2 gx,gy; vec3 tx(float l,vec2 q,float s){ return textureGrad(uTex,vec3(q*s,l),gx*s,gy*s).rgb*2.5; } vec4 tn(float l,vec2 q,float s){ vec4 n=textureGrad(uNor,vec3(q*s,l),gx*s,gy*s); return vec4(n.xy*2.-1.,n.z,n.w); }
      // courses of cut stone: x,y slope at the edges, z joint, w number of the block
      vec4 blocks(vec2 p,vec2 b,float px,float jw){ float r=floor(p.y/b.y), x=p.x/b.x+h2(vec2(r,7.))*3.; x+=.16*sin(x*2.3+r*4.7); float i=floor(x); vec2 f=vec2(fract(x)*b.x,p.y-r*b.y), e=min(f,b-f); float a=max(px,.001), j=max(smoothstep(jw+a,jw-a*.5,e.x),smoothstep(jw+a,jw-a*.5,e.y))*min(1.,jw*2.6/a); vec2 g=(smoothstep(.035,.0,b-f)-smoothstep(.035,.0,f))*step(px,.03); return vec4(g,j,h2(vec2(i,r)+.5)); }`)
      .replace('#include <map_fragment>', `
      int k=int(vM.x+.5); vec3 n0=normalize(vO), tl=abs(n0.y)>.72?vec3(1.,0.,0.):abs(n0.x)>abs(n0.z)?vec3(0.,0.,-sign(n0.x)):vec3(sign(n0.z),0.,0.), bl=abs(n0.y)>.72?vec3(0.,0.,-sign(n0.y)):vec3(0.,1.,0.);
      vec3 dx=dFdx(vP), dy=dFdy(vP); vec2 p=vec2(dot(vP,tl),dot(vP,bl)); gx=vec2(dot(dx,tl),dot(dx,bl)); gy=vec2(dot(dy,tl),dot(dy,bl)); if(abs(n0.y)<.72) p+=vec2(dot(vP.xz,abs(n0.zx)*0.),0.);
      float px=max(length(gx),length(gy)), near=smoothstep(.12,.02,px), mid=smoothstep(.9,.15,px), ao=vC.a; vec3 c=pow(vC.rgb,vec3(2.2)), V=normalize(vViewPosition); gN=vec3(0.); gE=vec3(0.); gRo=.85; gMe=0.; gAO=ao; float n1=vn(p*.17+7.), n2=vn(p*vec2(1.1,.8)), str=vn(vec2(p.x*2.3,p.y*.13)), str2=vn(vec2(p.x*7.,p.y*.22+3.));
      if(k==0||k==1){ bool rg=k==1; vec4 b=blocks(p,rg?vec2(.72,.335):vec2(.98,.5),px,rg?.007:.0045); vec3 t=tx(11.,p,.5), t2=tx(rg?8.:15.,p,rg?.36:.3); float r=b.w, r2=fract(r*13.7);
        c*=mix(1.,(.80+.40*r),mid*(rg?1.:.62)); c=mix(c,c*vec3(.84,.92,1.08),step(.80,r2)*mid*.8); c=mix(c,c*vec3(1.13,.94,.72),step(r2,.16)*mid*.8); c*=mix(vec3(1.),t,.75*mid); c*=mix(vec3(1.),vec3(dot(t2,vec3(.333))),(rg?.35:.16)*mid);
        vec4 q=tn(11.,p,.5); gN.xy=(q.xy*1.2+b.xy*(rg?.35:.22))*near; if(rg) gN.xy+=tn(8.,p,.36).xy*.35*near; c*=1.-(rg?.55:.42)*b.z*mid; gRo=mix(.9,q.w,.6*near);
        c*=.87+.26*n1; c*=1.-.34*smoothstep(.52,.86,str*.65+str2*.35)*smoothstep(-2.,22.,vP.y); c=mix(c,c*vec3(.72,.72,.70),smoothstep(.62,.30,ao)*.55); }
      else if(k==2){ vec4 b=blocks(p,vec2(1.55,.72),px,.005); vec3 t=tx(15.,p,1.6), t2=tx(2.,p,.3); c*=mix(1.,.78+.42*b.w,mid*.7)*mix(vec3(1.),t,.4*mid)*mix(vec3(1.),vec3(dot(t2,vec3(.333))),.5*mid); c*=1.-.5*b.z*mid; gN.xy=(b.xy*.25+tn(11.,p,.7).xy*.5)*near; gRo=mix(.55,.8,n2); c*=.85+.3*n1; c=mix(c,vec3(.42,.42,.38),.35*smoothstep(.62,.9,str*.5+str2*.5)); }
      else if(k==3){ vec3 t=tx(11.,p,.6); c*=mix(vec3(1.),t,.8*mid)*(.86+.28*n2); gN.xy=tn(11.,p,.6).xy*near; c=mix(c,c*vec3(.55,.55,.56),smoothstep(.75,.35,ao)*.7+.25*smoothstep(.5,.9,str)); gRo=.9; }
      else if(k==4){ vec3 t=tx(15.,p,2.2); bool st=vP.y<-2.7&&abs(vP.x)<9.35&&vP.z>0.&&vP.z<12., fl=abs(n0.y)>.7; vec2 q=p+(fl?vec2(0.,2.):vec2(0.,2.8)), sz=st?vec2(1.6,fl?.335:.16):vec2(1.8,.9); vec4 b=blocks(q,sz,px,.004); if(st){ float y=fract(q.y/sz.y); c*=fl?mix(1.,.72+.28*smoothstep(1.,.55,y)+.10*smoothstep(.12,.02,y),mid):mix(1.,.62+.25*y,mid); } c*=mix(vec3(1.),t,.7*mid)*(.8+.35*n2)*(1.-.5*b.z*mid)*(.88+.24*b.w); gN.xy=tn(11.,p,1.).xy*.4*near; gRo=.72; }
      else if(k==5){ vec4 b=blocks(p,vec2(1.2,.6),px,.005); vec3 t=tx(11.,p,.5); float w=vn(p*vec2(.7,6.)); c*=mix(1.,.80+.36*b.w,mid)*mix(vec3(1.),t,.7*mid)*(.86+.22*w*mid+.1*n1); c*=1.-.5*b.z*mid; c=mix(c,c*vec3(.55,.52,.48),.55*smoothstep(.62,.80,vn(p*.7)*.5+vn(p*3.1)*.5)*mid); gN.xy=(tn(11.,p,.5).xy*.6)*near; gRo=.7; }
      else if(k==6){ // glass: dark room, pale curtains at the sides, lamps at night
        float id=vC.r, s=vC.g, t=vC.b; bool far=vC.g==vC.b; float cur=far?.3:step(.35,fract(id*7.3))*smoothstep(.02,-.02,min(s,1.-s)-.10-.16*fract(id*3.1)-.03*t); float fold=.75+.25*sin(s*95.); vec3 room=mix(vec3(.018,.02,.022),vec3(.05,.045,.038),fract(id*5.7))*(.6+.7*t); c=mix(room,vec3(.42,.39,.33)*fold,cur*.75); if(!far&&fract(id*11.3)>.72) c=mix(c,vec3(.36,.34,.29)*(.9+.1*sin(t*140.)),step(.45+.4*fract(id*17.),t));
        float lit=step(fract(id*23.7),.42*uNight); vec3 lamp=fract(id*41.)>.8?vec3(.75,.85,1.):vec3(1.,.66,.34); gE=lamp*lit*(.35+.65*t)*mix(1.,.6*fold+.25,cur)*(.35+.6*fract(id*31.)); gRo=.07; gMe=0.; gAO=1.; }
      else if(k==7){ c*=.9+.2*n2; gRo=.45; gMe=.15; }
      else if(k==8){ float w=.6, x=p.x; if(abs(n0.z)<abs(n0.x)) x=vP.z; float f=fract(x/w), e=min(f,1.-f)*w; float id=h2(vec2(floor(x/w),floor(p.y/2.4))); float rb=smoothstep(.03+px,.0,e)*smoothstep(.3,.06,px); float ru=smoothstep(.40,.85,vn(p*vec2(.31,.12))*.6+vn(p*vec2(1.7,.5))*.4); c*=(.8+.3*id*mid)*(1.-.45*rb); c=mix(c,vec3(.20,.085,.045)*(.7+.6*n2),ru*.45); gRo=.72+.15*ru; gMe=0.; }
      else if(k==9){ float tt=uTime; float a=vn(p*vec2(3.,1.2)+vec2(0.,tt*3.)), d=vn(p*vec2(9.,2.)+vec2(0.,tt*5.)); if(abs(n0.y)>.95){ gN.xy=vec2(vn(p*4.+tt*1.3)-.5,vn(p*4.-tt*1.1+9.)-.5)*.5*near; gRo=.06; c*=.35; } else { c=mix(c*.55,vec3(.62,.70,.74),.15+.7*smoothstep(.40,.72,a*.55+d*.45)); gN.xy=vec2(a-.5,d-.5)*.9*near; gRo=.42; } }
      else if(k==10||k==11){ vec3 t=tx(0.,p,.45); c*=mix(vec3(1.),t,.45*mid)*(.90+.18*n1); gN.xy=tn(0.,p,.45).xy*.6*near; c*=1.-.14*smoothstep(.55,.95,str*.5+str2*.5)*mid; c=mix(c,c*vec3(.66,.64,.60),smoothstep(.6,.3,ao)*.5);
        if(k==11){ float h=.46, y=fract(p.y/h)*h, e=min(y,h-y), r=floor(p.y/h), x=fract(p.x/1.05+.5*mod(r,2.))*1.05, ex=min(x,1.05-x); if(abs(n0.y)<.5){ float j=max(smoothstep(.035+px,.02,e),smoothstep(.035+px,.02,ex))*min(1.,.05/px); c*=1.-.5*j; gN.y+=(smoothstep(.07,.03,h-y)-smoothstep(.07,.03,y))*.8*near; gN.x+=(smoothstep(.07,.03,1.05-x)-smoothstep(.07,.03,x))*.8*near; vec4 q=tn(8.,p,.36); gN.xy+=q.xy*.5*near; c*=mix(1.,.85+.3*q.z,near*.5); } } gRo=.88; }
      else if(k==12){ float q=vn(p*14.)*.6+vn(p*31.)*.4; c*=.5+q; gN.xy=vec2(vn(p*22.)-.5,vn(p*22.+5.)-.5)*1.4*near; gRo=1.; }
      else if(k==14){ float q=vn(p*vec2(9.,2.))*.6+vn(p*21.)*.4, pa=smoothstep(.45,.8,vn(p*2.3)*.5+n0.y*.25+q*.35); c=mix(c*(.7+.5*q),vec3(.12,.20,.16),pa*.6); gN.xy=vec2(q-.5,vn(p*16.+4.)-.5)*.22*near; gRo=mix(.52,.78,pa); gMe=.3*(1.-pa); }
      // floodlights stand on the plinth and shine up the piers
      gE+=c*vM.y*(1./255.)*uNight*vec3(1.,.66,.30)*(.85+1.3*exp(-max(vP.y,0.)*.12))*(k==6?0.:1.)*ao;
      diffuseColor.rgb=c*mix(1.,ao,.45);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMe;')
      .replace('#include <normal_fragment_maps>', 'vec3 wT=normalize((viewMatrix*modelMatrix3*vec4(tl,0.)).xyz), wB=normalize((viewMatrix*modelMatrix3*vec4(bl,0.)).xyz); normal=normalize(normal+wT*gN.x+wB*gN.y);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gAO*gAO;');
    s.fragmentShader = s.fragmentShader.replace('uniform sampler2DArray uTex', 'uniform mat4 modelMatrix3; uniform sampler2DArray uTex'); s.uniforms.modelMatrix3 = { value: new T.Matrix4().makeRotationY(TH) };
  };
  return m;
}

// Flags and lettering share one picture
function sheet() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, 512, 340); g.fillStyle = '#d5121d'; g.fillRect(256 - 34, 0, 68, 340); g.fillRect(0, 170 - 34, 512, 68); for (const x of [111, 401]) for (const y of [68, 272]) { g.save(); g.translate(x, y); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-7, -18, -17, -38); g.quadraticCurveTo(0, -31, 17, -38); g.quadraticCurveTo(7, -18, 0, 0); g.fill(); } g.fillRect(-8, -8, 16, 16); g.restore(); }
  g.fillStyle = '#16328c'; g.fillRect(512, 0, 512, 340); g.fillStyle = '#f5c800'; for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI, x = 768 + Math.cos(a) * 113, y = 170 + Math.sin(a) * 113; g.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 8 : 20, b = j / 5 * Math.PI - Math.PI / 2; g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } g.fill(); }
  const words = () => { g.fillStyle = '#2b2a29'; g.fillRect(0, 344, 1024, 168); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d8bf86'; g.font = '600 40px LmSerif,"Noto Sans Georgian",serif'; g.fillText('საქართველოს', 256, 396); g.fillText('პარლამენტი', 256, 452); g.fillStyle = '#e2ddd0'; g.font = '600 66px LmSerif,"Noto Sans Georgian",serif'; g.fillText('9 აპრილი', 768, 404); g.fillText('1989', 768, 472); }; words();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; new FontFace('LmSerif', 'url(fonts/serif-ka.woff2)').load().then(f => { document.fonts.add(f); words(); t.needsUpdate = true; }).catch(() => { }); return t;
}
function cloth(H) { // [x,y,z of the staff's top, width, height, picture 0|1]; and still plates: [x,y,z,w,h,picture 2|3,turn]
  const P = [], U = [], A = [], I = [], nx = 12, ny = 5; const box = [[0, 0, .5, .664], [.5, 0, 1, .664], [0, .68, .5, 1], [.5, .68, 1, 1]];
  for (const [x, y, z, w, h, k, turn = 0, back = 0] of H) { const b = P.length / 3, still = k > 1, [u0, v0, u1, v1] = box[k]; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const s = i / nx, t = j / ny, a = still ? (s - .5) * w : 0, q = still ? (t - .5) * h : 0; P.push(x + Math.cos(turn) * a + Math.sin(turn) * q * Math.sin(back), still ? y - q * Math.cos(back) : y, z - Math.sin(turn) * a + Math.cos(turn) * q * Math.sin(back)); U.push(u0 + (u1 - u0) * s, 1 - (v0 + (v1 - v0) * t)); A.push(still ? 0 : s * w, still ? 0 : t * h, x * 1.7 + 2); if (i < nx && j < ny) { const o = b + j * (nx + 1) + i; I.push(o, o + nx + 1, o + nx + 2, o, o + nx + 2, o + 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('aF', new T.Float32BufferAttribute(A, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ map: sheet(), roughness: .8, side: T.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aF; uniform float uTime; vec3 wave(vec3 a){ float s=a.x,t=a.y,q=uTime*3.1+a.z, e=s*.42; float lift=.55+.18*sin(uTime*.7+a.z); return vec3(s*lift+.05*sin(s*3.-q),-t-s*(.62-.35*lift)-.05*s*sin(s*2.1-q),e*.5*sin(s*2.6-q+t*.8)+.05*s); }').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal; if(aF.x+aF.y>0.){ vec3 w0=wave(aF); objectNormal=normalize(cross(wave(aF+vec3(.05,0.,0.))-w0,w0-wave(aF+vec3(0.,.05,0.)))); }').replace('#include <begin_vertex>', 'vec3 transformed=position; if(aF.x+aF.y>0.) transformed+=wave(aF);'); };
  g.computeBoundingSphere(); g.boundingSphere.radius += 3; const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
// The fountains: rows of thin jets and tall plumes, drawn as crossed sheets of torn foam
function spray() {
  const P = [], U = [], A = [], I = []; const jet = (x, y, z, w, h, n, k) => { for (let j = 0; j < n; j++) { const a = j * Math.PI / n, c = Math.cos(a) * w, s = Math.sin(a) * w, b = P.length / 3; P.push(x - c, y, z - s, x + c, y, z + s, x + c, y + h, z + s, x - c, y + h, z - s); U.push(0, 0, 1, 0, 1, 1, 0, 1); for (let i = 0; i < 4; i++) A.push(k, x * 3.7); I.push(b, b + 1, b + 2, b, b + 2, b + 3); } };
  for (const e of [-1, 1]) { for (let x = 13.1; x < 39.8; x += .42) jet(e * x, -2.4, 1.2, .3, 1.15 + .14 * Math.sin(x * 9), 1, 0); for (let i = 0; i < 5; i++) jet(e * (15.6 + i * 5.3), -2.7, 1.8, 1.25, 3.3, 3, 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('aJ', new T.Float32BufferAttribute(A, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ color: 0xf2f7fa, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: .6 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aJ; varying vec2 vJ,vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvJ=aJ; vQ=uv;').replace('#include <uv_vertex>', 'vQ=uv;').replace('attribute vec2 aJ;', 'attribute vec2 aJ;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vJ,vQ; uniform float uTime,uNight; float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float vv(vec2 p){ vec2 i=floor(p),f=p-i; f*=f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y); }`)
      .replace('#include <map_fragment>', `float x=vQ.x-.5, y=vQ.y, t=uTime; float a; if(vJ.x<.5){ float b=.25*y*(2.-y); float up=smoothstep(.09,.02,abs(x+.28-.56*y*y*.5)-.03*y); a=up*smoothstep(1.,.75,y)*(.5+.5*vv(vec2(x*20.+vJ.y,y*9.-t*7.))); a=max(a,.35*smoothstep(.10,.0,abs(x-.1-.2*(1.-y)))*smoothstep(1.,.8,y)*vv(vec2(vJ.y,y*12.+t*6.))); }
        else { float w=.10+.42*y*(1.-.5*y); float n=vv(vec2(x*9.+vJ.y,y*7.-t*4.))*.6+vv(vec2(x*23.+vJ.y,y*17.-t*7.))*.4; float body=smoothstep(w,w*.25,abs(x)); a=body*smoothstep(.98,.55,y+.25*(n-.5))*smoothstep(.12,.60,n+.5*(1.-y))*.85; } if(a<.01) discard; diffuseColor=vec4(diffuse,a);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.75,.85,1.)*uNight*.35;'); };
  const o = new T.Mesh(g, m); o.renderOrder = 3; return o;
}

const LV = -11.43; // ground at the memorial stone, on the forecourt as it lies since wave 9 (G(17, 14) of the build script)
const parts = []; let planted = false, scene = null, land = null;
function assemble(tex) {
  const g = new T.Group(), mat = stone(tex); g.position.set(O[0], Y0, O[1]); g.rotation.y = TH;
  for (const [name, x, z, r] of [['lm-parl', 0, -60, 330], ['lm-parl-gym', -100, 0, 260], ['lm-parl-poets', 97.1, 6.2, 150]]) { const q = { name, x: wx(x, z), z: wz(x, z), r, far: null, near: null, asked: false }; parts.push(q); q.ready = mesh(`models/${name}-far.bin`).then(geo => { q.far = new T.Mesh(geo, mat); q.far.castShadow = q.far.receiveShadow = true; q.far.visible = !q.near; g.add(q.far); }); }
  const ex = new T.Group(); ex.add(cloth([[-11.13, 3.1, 9.5, 2.5, 1.65, 0], [11.27, 3.1, 9.5, 2.5, 1.65, 1], [.05, 37.3, -3.35, 3, 2, 0], [16.93, LV + .95, 14.03, 1.5, .5, 3, 0, .23], [-2.65, -1.0, .04, 1.1, .36, 2], [2.65, -1.0, .04, 1.1, .36, 2]]), spray()); g.add(ex); parts[0].extra = ex;
  parts.near = q => { q.asked = true; return mesh(`models/${q.name}.bin`).then(geo => { q.near = new T.Mesh(geo, mat); q.near.castShadow = q.near.receiveShadow = true; q.near.visible = false; g.add(q.near); }).catch(e => { console.error(e); setTimeout(() => q.asked = false, 8000); }); };
  parts[0].group = g; return g;
}
const PLANT = [...Array(16)].map((_, i) => { const a = 11.5 + (i & 7) * 3.65; return i < 8 ? [a, a + 3] : [-a - 3, -a]; });
// Hedges and clipped bushes in the steel boxes, cones on the terrace of the Gymnasium, flowers at the stone
function plant(green, G, H) {
  const q = new T.Group(); G.add(q); const L = { hedge: [], bush: [], boxball: [], mumpot: [] }; for (const [a, b] of PLANT) { const y = Math.max(H(a, 24), H(b, 24)) + .42; for (let x = a + .5; x < b; x += 1) L.hedge.push([x, y, 25.75, 0, .95]); for (let i = 0; i < 2; i++) L[i ? 'bush' : 'boxball'].push([a + .8 + i * 1.4, y, 24.65, i * 2 + a, i ? 1.05 : .8]); }
  for (let x = -137; x < -63; x += 3.7) if (x < -106 || x > -95) L.boxball.push([x, H(x, 19.4) + .05, 19.4, x, .8, 0, 0, 1.9]); for (const [x, z] of [[15.3, 15.2], [16.1, 15.4], [17.9, 15.35], [18.7, 15.1], [15, 13.6], [19, 13.4]]) L.mumpot.push([x, H(x, z) + .28, z, x * 7, .8]); for (const k in L) green.put(q, k, L[k].map(([x, y, z, r, ...a]) => [wx(x, z), y + Y0, wz(x, z), r + TH, ...a])); q.updateMatrixWorld(true); return q; // in world places: the leaves' shader measures distances there
}
function choose(p) {
  if (!planted && scene?.userData.green) { planted = true; const g = scene.userData.green; Promise.resolve(g.ready).then(() => { parts[0].green = plant(g, scene, (x, z) => land(wx(x, z), wz(x, z)) - Y0); }); }
  if (parts[0].green) parts[0].green.visible = !!parts[0].near?.visible;
  for (const q of parts) { const d = Math.max(0, Math.hypot(p.x - q.x, p.z - q.z) - 75), D = Math.hypot(d, Math.max(0, p.y - Y0 - 30)); if (D < 1150 && !q.asked) parts.near(q); const on = !!q.near && D < q.r * (q.near.visible ? 1.06 : 1); if (q.near) q.near.visible = on; if (q.far) q.far.visible = !on; if (q.extra) q.extra.visible = D < 900; }
}
export function build(ctx) {
  scene = ctx.group.parent; land = ctx.W.h; const g = assemble(ctx.tex); ctx.group.add(g); g.updateMatrixWorld(true); const old = scene.onBeforeRender; scene.onBeforeRender = function (r, s, cam, ...a) { old?.call(this, r, s, cam, ...a); if (cam.isPerspectiveCamera) choose(cam.getWorldPosition(eye)); };
  ctx.place('parliament', wx(0, 14), wz(0, 14), ctx.W.h(wx(0, 14), wz(0, 14)));
  // solid outline: straight walls just inside the real ones
  const post = (x, z, r) => ctx.solids.push([wx(x, z), wz(x, z), r]), line = (x0, z0, x1, z1, r = 1.3) => stopWall(ctx.solids, [wx(x0, z0), wz(x0, z0)], [wx(x1, z1), wz(x1, z1)], r);
  line(40.8, 0, 40.8, -49.5); line(39.7, -49.5, 39.7, -114); line(41.9, -116, 41.9, -131); line(-40.8, 0, -40.8, -49.5); line(-39.4, -49.5, -39.4, -114); line(-41.9, -116, -41.9, -131); line(-41, -131.2, 41, -131.2); line(-39, 4.1, -13.5, 4.1); line(13.5, 4.1, 39, 4.1); line(-10.8, 17.6, 10.8, 17.6, 1.2); for (const e of [-1, 1]) line(e * 11.6, 5, e * 11.6, 13.4, 1.2); post(-40.8, 1, 1.4); post(40.8, 1, 1.4);
  line(-137.8, 12.8, -129.7, 12.8); line(-128.4, 9.1, -72.4, 9.1); line(-72, 12.9, -63.5, 12.9); line(-63.5, 12, -63.5, -27.4); line(-63.5, -27.4, -137.8, -26.4); line(-137.8, 12, -137.8, -26); post(97.1, 6.2, 2.9); post(17, 14, 1.9); for (const x of [-11.2, 11.2]) post(x, 9.5, .3); for (const [a, b] of PLANT) line(a + 1, 25.2, b - 1, 25.2, 1.1);
}
const eye = new T.Vector3();
export function update(t) { }
export async function lab({ scene: sc, tex, p, ground }) {
  ground.visible = false; const g = assemble(tex); sc.add(g); g.position.set(0, 0, 0); g.rotation.y = 0; await Promise.all(parts.map(q => q.ready)); if (!p.far) { await Promise.all(parts.map(q => parts.near(q))); for (const q of parts) { q.near.visible = true; q.far.visible = false; } } g.rotation.y = TH; g.updateMatrixWorld(true);
  const World = await import('../world.js'); await World.load(() => { }); const n = 150, G = new T.PlaneGeometry(300, 240, n, 120).rotateX(-Math.PI / 2), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) - 45, z = P.getZ(i) - 55; P.setXYZ(i, x, World.W.h(wx(x, z), wz(x, z)) - Y0, z); } G.computeVertexNormals(); const m = new T.Mesh(G, new T.MeshStandardMaterial({ color: 0x6d6a66, roughness: .95 })); m.rotation.y = TH; m.receiveShadow = true; sc.add(m);
}
