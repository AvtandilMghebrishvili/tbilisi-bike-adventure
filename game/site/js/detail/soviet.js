/* Real parts for blocks, towers, bigger private houses and sheds. This file holds the kit (how parts are drawn, which wall gets how many)
   and the Soviet blocks; modern.js adds towers, houses and garages to the same bags and then puts the tile together.
   Every part is an instance of one of seven shapes, so a tile costs at most seven draw calls and a few hundred kilobytes. */
import * as T from '../../lib/three.module.js';
import { W, nearest } from '../world.js';
import { shared } from '../sky.js';
import { SMALL } from '../textures.js';
import { grid, hash } from '../grid.js';
import { flock } from '../cull.js';
export const name = 'soviet';

// ---------- surfaces ----------
export const M = { pebble: 0, concrete: 1, plaster: 2, brick: 3, oldbrick: 4, block: 5, corr: 6, flaked: 7, siding: 8, planks: 9, clad: 10, rubble: 11, tiles: 12, granite: 13, rust: 14, whitebrick: 15, glaze: 16, ac: 17, louvre: 18, door: 19, lattice: 20, lamp: 21, plain: 22 };
export const hx = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, hxs = a => a.map(hx);
const S = SMALL ? 256 : 512, blank = () => { const t = new T.DataArrayTexture(new Uint8Array(S * S * 64).fill(128), S, S, 16); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
export let ready = Promise.resolve(); let MAT = null;
async function sheet(t, url) { // cut the 4×4 sheet into layers, one row at a time so the page never stalls
  const im = await createImageBitmap(await (await fetch(url)).blob()), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), d = t.image.data;
  for (let i = 0; i < 16; i++) { g.drawImage(im, i % 4 * 512, (i >> 2) * 512, 512, 512, 0, 0, S, S); d.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); if (i % 4 === 3) await new Promise(r => setTimeout(r)); } t.needsUpdate = true;
}
const HEAD = `attribute vec3 iP,iS; attribute vec4 iQ,iC,iM; uniform float uTime;
  vec3 turn(vec3 v){ float c=cos(iQ.w),s=sin(iQ.w); v=vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z); c=cos(iQ.z); s=sin(iQ.z); v=vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z); return vec3(iQ.x*v.x+iQ.y*v.z,v.y,-iQ.y*v.x+iQ.x*v.z); }
  vec3 swing(vec3 l){ float a=(.5-l.y); float w=sin(uTime*1.7+iP.x*1.3+iP.z+a*2.+l.x*2.)*.6+sin(uTime*3.1+iP.x*4.)*.25; l.z+=iM.w*a*(w*.5+.35*sin(l.x*9.+iC.w*20.)*.6); return l; }`;
const noise = `float h2(vec2 p){ uvec2 q=uvec2(ivec2(floor(p))+32768); uint x=(q.x*0x9E3779B1u)^(q.y*0x85EBCA77u); x^=x>>15; x*=0x2C1B3C6Du; x^=x>>12; return float(x>>8)/16777216.; }`;
function solid(u) {
  const m = new T.MeshStandardMaterial({ side: T.FrontSide }); m.shadowSide = T.DoubleSide;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD} varying vec4 vE; flat varying vec4 vC,vM; varying vec3 vT,vB; varying vec4 vZ;`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal=turn(normal); vec3 tl=abs(normal.y)>.9?vec3(1.,0.,0.):normalize(vec3(normal.z,0.,-normal.x)), bl=cross(normal,tl); vT=normalize(normalMatrix*turn(tl)); vB=normalize(normalMatrix*turn(bl));`)
      .replace('#include <begin_vertex>', `vec3 lp=position*iS; vec3 transformed=iP+turn(lp); vE=vec4(dot(lp,tl),dot(lp,bl),dot(iS*.5,abs(tl)),dot(iS*.5,abs(bl))); if(max(abs(normal.x),max(abs(normal.y),abs(normal.z)))<.999) vE.zw=vec2(99.); vC=iC; vM=iM; vZ=vec4(lp.z+iS.z*.5,normal.y,abs(normal.z),0.); vZ.w=turn(normal).y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uBD,uBN; uniform float uNight; varying vec4 vE; flat varying vec4 vC,vM; varying vec3 vT,vB; varying vec4 vZ; vec3 gN,gE; float gRo,gMe;
      const float SC[16]=float[16](1.1,.4,.5,.52,.74,.8,.7,.72,.83,.95,.83,.62,1.,.85,.8,1.3); ${noise}
      float bx(vec2 p,vec2 h,float a){ vec2 d=abs(p)-h; return smoothstep(a,-a,max(d.x,d.y)); }`)
      .replace('#include <map_fragment>', `
      vec2 p=vE.xy, he=vE.zw; float k=vM.x, sd=vC.w, dist=length(vViewPosition), aa=max(length(dFdx(p)),length(dFdy(p)))*.7+.0015, nr=smoothstep(90.,12.,dist); bool face=vZ.z>.5||abs(vZ.y)<.5; vec3 c=vC.rgb; gE=vec3(0.); gN=vec3(0.); gRo=.8; gMe=0.;
      vec3 V=normalize(vViewPosition); vec3 dv=vec3(dot(V,vT),dot(V,vB),max(abs(dot(V,normalize(cross(vT,vB)))),.15));
      if(k<15.5){ float sc=SC[int(k+.5)]*(vM.y>0.?vM.y:1.); vec2 q=p*sc+vec2(sd*7.3,sd*3.7)*(k>7.5&&k<12.5?0.:1.); vec4 t=texture(uBD,vec3(q,k)), n=texture(uBN,vec3(q,k)); vec3 r=t.rgb*t.rgb*4.; gN=vec3(n.xy*2.-1.,0.)*1.2; gRo=n.z;
        if(k>6.5&&k<7.5){ float ru=n.z*smoothstep(.25,.75,fract(sd*7.7)+(t.g-.4)*1.2); c=mix(c*mix(vec3(1.),vec3(dot(r,vec3(.33))),.6*(1.-n.z)),r*.26,ru); gRo=mix(.55,.95,ru); } else c*=mix(vec3(dot(r,vec3(.33))),r,k>8.5&&k<9.5?.35:.8);
        if(k>5.5&&k<6.5&&face){ float w=p.x*6.2832/.09, f=smoothstep(.03,.01,aa); gN.x+=cos(w)*.9*f; c*=1.-.28*f*(.5-.5*sin(w)); gRo=.5; gMe=.25; }
        if(k>9.5&&k<10.5||k>12.5&&k<13.5) gRo=.35+.4*n.z; if(k>11.5&&k<12.5) gRo=.25;
      } else if(k<16.5){ // panes: columns, rows, 0 home 1 mirror 2 shop
        if(abs(vZ.y)>.5){ gRo=.6; } else { float nx=vZ.z>.5?vM.y:max(1.,floor(he.x*2./.75+.5)); vec2 sz=2.*he/vec2(nx,vM.z), id=floor((p+he)/sz), q=(p+he)-(id+.5)*sz; float fw=vM.w>.5&&vM.w<1.5?.022:.03;
          vec2 o=min(he-abs(p),vec2(1.)); float g=bx(q,sz*.5-fw,aa)*smoothstep(.045,.06,min(o.x,o.y)); float r=h2(id+floor(sd*977.)), r2=h2(id*3.+floor(sd*577.)+9.); vec2 off=-dv.xy/dv.z*.22; vec2 iq=q+off; vec3 in_=vec3(.03,.034,.036)+.03*smoothstep(.3,-.5,iq.y/sz.y);
          float cu=0.; if(vM.w<.5){ float rc=h2(vec2(id.x,floor(sd*977.))); r=mix(r,rc,step(.25,r2));  float fold=.78+.22*sin(iq.x*38.+r*9.); if(r<.42){ cu=1.; in_=vec3(.42,.4,.35)*fold*mix(.6,1.,r2); } else if(r<.62){ cu=step(sz.x*(.08+.2*r2),abs(iq.x)); in_=mix(in_,mix(vec3(.4,.3,.2),vec3(.3,.34,.38),r2)*fold,cu); } if(r2>.72) in_=mix(in_,vec3(.16,.11,.07)*(1.+r),step(iq.y,-sz.y*.12)*step(abs(iq.x+.1),sz.x*.3)*(1.-cu)); }
          if(vM.w>1.5){ vec2 b=floor(iq*vec2(3.2,3.)); float sh=smoothstep(.0,.12,fract(iq.y*3.))*step(.3,h2(b))*step(iq.y,sz.y*.32); vec2 bb=floor(iq*vec2(11.,3.)); in_=vec3(.05,.045,.04)+sh*(.35+.65*h2(bb))*mix(vec3(.22,.2,.17),vec3(.12)+.2*vec3(h2(bb+3.),h2(bb+7.),h2(bb+11.)),.45); in_+=vec3(.10,.09,.07)*smoothstep(.1,.5,iq.y/sz.y); }
          float lit=step(vM.w>1.5?0.:.6,fract(r*5.7+r2)); vec3 warm=mix(vec3(1.,.66,.34),vec3(.85,.92,1.),step(.75,r2)); gE=g*lit*uNight*warm*(.35+1.1*in_)*(vM.w>.5&&vM.w<1.5?.35:1.); if(vM.w>.5&&vM.w<1.5) in_=vec3(.045,.06,.07);
          float ed=min(sz.x*.5-fw-abs(q.x),sz.y*.5-fw-abs(q.y)); c=mix(c,in_*(.55+.45*smoothstep(0.,.07,ed)),g); gRo=mix(.5,.05,g); gMe=g*.12; if(vM.w>.5&&vM.w<1.5){ c=mix(c,vec3(.27,.33,.36)*(.8+.35*r),g); gMe=.85*g; } gN.xy+=(vec2(r,r2)-.5)*(vM.w>.5&&vM.w<1.5?.07:.02)*g; } 
      } else if(k<17.5){ // air conditioner
        gRo=.45; if(vZ.z>.5){ vec2 q=p+vec2(he.x*.28,0.); float r=length(q), R=he.y*.82, in_=smoothstep(R+aa,R-aa,r); float ring=smoothstep(.35,.6,abs(fract(r/.022)-.5)*2.); float f=smoothstep(.02,.006,aa); float g=mix(.45,mix(.05,.75,ring),f); float an=atan(q.y,q.x); g=mix(g,.75,smoothstep(.93,.97,abs(cos(an*3.)))*f); g=mix(g,.8,smoothstep(.055,.045,r)); c*=mix(1.,g,in_); c*=1.-.5*smoothstep(.008+aa,.002,abs(r-R)); vec2 s=p-vec2(he.x*.68,0.); float sl=bx(s,vec2(he.x*.2,he.y*.6),aa); c*=1.-.45*sl*step(.5,fract(s.y/.03))*f; }
        else if(abs(vZ.y)<.5){ c*=1.-.5*bx(p,he*.75,aa)*step(.5,fract(p.y/.028))*smoothstep(.02,.006,aa); }
        vec4 t=texture(uBD,vec3(p*1.1+sd*9.,14.)); c*=.72+.5*t.g*t.g*4.*.5; c=mix(c,c*vec3(.75,.55,.38),smoothstep(-he.y*.4,-he.y,p.y)*.6*sd);
      } else if(k<18.5){ float w=fract(p.y/vM.y), f=smoothstep(vM.y*.5,vM.y*.12,aa); c*=mix(.55,mix(.12,1.,smoothstep(.12,.3,w)*smoothstep(1.,.9,w)),f); gN.y=(w-.6)*1.2*f; gRo=.5; gMe=.2; 
      } else if(k<19.5){ // doors: leaves, 0 house 1 garage
        vec4 t=texture(uBD,vec3(p*.72+sd*5.,7.)), n=texture(uBN,vec3(p*.72+sd*5.,7.)); float ru=n.z*smoothstep(.45,.85,fract(sd*5.3)*.8+(t.g-.4)*1.5+.35*smoothstep(-he.y*.3,-he.y,p.y)); vec3 r=t.rgb*t.rgb*4.; c=mix(c*mix(1.,mix(r.g,.85,n.z),.7),r*.28,ru); gRo=mix(.5,.95,ru); gN.xy=(n.xy*2.-1.)*.7;
        if(vZ.z>.5){ float lw=2.*he.x/vM.y; float id=floor((p.x+he.x)/lw); vec2 q=vec2(p.x+he.x-(id+.5)*lw,p.y); float gap=smoothstep(.012+aa,.004,lw*.5-abs(q.x)); vec2 ph=vec2(lw*.5-.13,he.y*.5-.13), pc=vec2(q.x,abs(q.y)-he.y*.5);
          if(vM.z>.5){ float cr=max(smoothstep(.035+aa,.03,abs(abs(q.x)-lw*.5+.04)),max(smoothstep(.035+aa,.03,abs(abs(q.y)-he.y+.05)),smoothstep(.03+aa,.025,abs(q.y+he.y*.1)))); c*=.8+.3*cr; vec2 bh=vec2((id<.5?1.:-1.)*(lw*.5-.12),-.02); c=mix(c,vec3(.08),bx(q-bh,vec2(.045,.06),aa)); }
          else { vec2 d=abs(pc)-ph; float e=max(d.x,d.y); float ri=smoothstep(.03,.0,abs(e))*nr; gN.xy+=-ri*sign(pc)*(d.x>d.y?vec2(1.,0.):vec2(0.,1.))*.9; c*=1.-.35*ri; vec2 bh=vec2((id<.5?1.:-1.)*(lw*.5-.09),-.05); c=mix(c,vec3(.5,.42,.25),bx(q-bh,vec2(.02,.08),aa)); }
          c*=1.-.85*gap; c*=mix(.55,1.,smoothstep(-he.y,-he.y+.35,p.y)); }
      } else if(k<20.5){ // pierced concrete screen, seen into its depth
        vec4 t=texture(uBD,vec3(p*.5,1.)); c*=t.rgb*t.rgb*4.; if(vZ.z>.5){ float a=vM.y; vec2 n=max(vec2(1.),floor(2.*he/a+.5)), sz=2.*he/n, id=floor((p+he)/sz), q=(p+he)-(id+.5)*sz; vec2 of=-dv.xy/dv.z*.1; int ty=int(vC.w*4.);
          float d0,d1; vec2 q1=q+of; float R=sz.x*.36; if(ty==0){ d0=max(abs(q.x),abs(q.y))-R; d1=max(abs(q1.x),abs(q1.y))-R; } else if(ty==1){ d0=abs(q.x)+abs(q.y)-R*1.25; d1=abs(q1.x)+abs(q1.y)-R*1.25; } else if(ty==2){ d0=length(q)-R; d1=length(q1)-R; } else { d0=max(max(abs(q.x),abs(q.y))-R*1.15,.022-min(abs(q.x),abs(q.y))); d1=max(max(abs(q1.x),abs(q1.y))-R*1.15,.022-min(abs(q1.x),abs(q1.y))); }
          float h0=smoothstep(aa,-aa,d0), h1=smoothstep(aa,-aa,d1), ed=smoothstep(.02,.0,abs(d0))*nr; c=mix(c,mix(c*.38,vec3(.022),h1),h0); c*=1.+.25*ed*(1.-h0); gE=vec3(1.,.72,.4)*h0*h1*uNight*.16*step(.35,h2(vec2(floor(sd*99.),floor(p.y/3.))))*(.5+.5*h2(id)); } gRo=.9;
      } else if(k<21.5){ gE=c*(.08+uNight*4.); gRo=.3; } else { gRo=vM.y; gMe=vM.z; }
      // blotches, run-off below the upper edge, worn and catching edges, shade in the corner to the wall
      if(k<15.5||k>19.5&&k<20.5){ float b=texture(uBD,vec3(p*.21+sd*11.,14.)).g; b=b*b*4.; c*=mix(1.,.55+.45*b,vM.z); if(face&&he.x<90.){ float st=texture(uBD,vec3(p.x*.9+sd*5.,p.y*.05,1.)).g; c*=1.-vM.z*.55*smoothstep(.1,-.5,(st-.5)*4.)*smoothstep(1.6,0.,he.y-p.y); } }
      if(he.x<90.){ float bw=min(.014,.3*min(he.x,he.y)); vec2 e=smoothstep(he-bw,he,abs(p)); gN.xy+=sign(p)*e*.75*nr; if(k<15.5) c*=1.+.22*max(e.x,e.y)*nr; }
      if(vZ.z<.5) c*=1.-.45*exp(-max(vZ.x,0.)/.14); if(vZ.w<-.5) c*=.62; diffuseColor.rgb=max(c,vec3(.004));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(k<15.5&&vM.w>0.?vM.w:gRo,.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=k<15.5&&vM.w<0.?-vM.w:gMe;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(normalize(vT)*gN.x+normalize(vB)*gN.y)*smoothstep(110.,15.,dist));').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;');
  };
  return m;
}
const CUT = `uniform sampler2D uCut; flat varying vec4 vC,vM; varying vec2 vU; vec4 cut(){ vec2 g=vU*vec2(max(vM.y,1.),max(vM.z,1.)), f=fract(g); vec2 o=vec2(mod(vM.x,4.),floor(vM.x/4.+.01)); vec2 u=(o+clamp(f,vec2(.004),vec2(.996)))*.25; u.y=(o.y+1.-clamp(f.y,.004,.996))*.25; vec2 dx=dFdx(g)*.25, dy=dFdy(g)*.25; float l=clamp(log2(max(length(dx),length(dy))*1024.),0.,8.); vec4 t=textureGrad(uCut,u,dx*vec2(1.,-1.),dy*vec2(1.,-1.)); t.a*=1.+l*.3; return t; }`;
function cards(u) { // rails, grilles, washing, leaves
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, alphaTest: .42, roughness: .75 }); m.shadowSide = T.DoubleSide;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD} flat varying vec4 vC,vM; varying vec2 vU;`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=turn(iM.x>10.5?normalize(vec3(position.x*1.4,.5+position.y,.8)):normalize(vec3(iM.w*cos(position.x*9.+iC.w*20.)*.9,0.,1.)));').replace('#include <begin_vertex>', 'vU=position.xy+.5; vC=iC; vM=iM; vec3 transformed=iP+turn(swing(position)*vec3(iS.xy,1.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CUT}`).replace('#include <map_fragment>', 'vec4 ct=cut(); diffuseColor.a=ct.a; diffuseColor.rgb=(vM.x>10.5?ct.rgb:vec3(dot(ct.rgb,vec3(.333))*1.7))*vC.rgb;').replace('#include <emissivemap_fragment>', 'if(vM.x>6.5) totalEmissiveRadiance+=diffuseColor.rgb*.06*(1.-diffuseColor.r);');
  };
  return m;
}
function film(u) { // stains on walls and clear glass
  const m = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .9, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD} flat varying vec4 vC,vM; varying vec2 vU;`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=turn(vec3(0.,0.,1.));').replace('#include <begin_vertex>', 'vU=position.xy+.5; vC=iC; vM=iM; vec3 transformed=iP+turn(position*vec3(iS.xy,1.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CUT}`).replace('#include <map_fragment>', `bool gl=vM.x>20.; if(gl){ float f=pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),4.); diffuseColor=vec4(vC.rgb,.2+.6*f); float e=min(min(vU.x,1.-vU.x)*vM.y,min(vU.y,1.-vU.y)*vM.z); diffuseColor=mix(diffuseColor,vec4(.35,.55,.5,.75),smoothstep(.02,.008,e)); } else { diffuseColor=vec4(vC.rgb,min(cut().a,1.)*vM.w); if(diffuseColor.a<.01) discard; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gl?.06:.95;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gl?.5:0.;');
  };
  return m;
}
const depth = (u, cutout) => { const d = new T.MeshDepthMaterial({ depthPacking: T.BasicDepthPacking, side: T.DoubleSide }); if (cutout) d.alphaTest = .42; d.onBeforeCompile = s => { Object.assign(s.uniforms, u, shared); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD} ${cutout ? 'flat varying vec4 vC,vM; varying vec2 vU;' : ''}`).replace('#include <begin_vertex>', cutout ? 'vU=position.xy+.5; vC=iC; vM=iM; vec3 transformed=iP+turn(swing(position)*vec3(iS.xy,1.));' : 'vec3 transformed=iP+turn(position*iS);'); if (cutout) s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CUT}`).replace('#include <map_fragment>', 'diffuseColor.a=cut().a;'); }; return d; };

// ---------- shapes: 0 box without its back, 1 whole box, 2 pipe, 3 dish, 4 flat card, 5 hanging card, 6 film ----------
const SHAPES = (() => {
  const pick = (g, keep) => { const x = g.index.array, n = g.attributes.normal.array, I = []; for (let i = 0; i < x.length; i += 3) if (keep(n, x[i] * 3)) I.push(x[i], x[i + 1], x[i + 2]); return [g.attributes.position.array, n, new Uint16Array(I)]; }, all = () => true;
  const box = new T.BoxGeometry(1, 1, 1), dish = new T.LatheGeometry([[0, 0], [.2, .02], [.38, .075], [.5, .14], [.5, .15], [.38, .09], [.0, .015]].map(p => new T.Vector2(...p)), 14).rotateX(Math.PI / 2);
  return [pick(box, (n, i) => n[i + 2] > -.5), pick(box, all), pick(new T.CylinderGeometry(.5, .5, 1, 7, 1, true), all), pick(dish, all), pick(new T.PlaneGeometry(1, 1), all), pick(new T.PlaneGeometry(1, 1, 5, 3), all), pick(new T.PlaneGeometry(1, 1), all)];
})(), TRI = SHAPES.map(s => s[2].length / 3), N = 18, MAXTRI = 88000, CAP = [8000, 2500, 2200, 260, 2600, 700, 2200], buf = CAP.map(c => new Float32Array(c * N));
export function init(tex) {
  if (MAT) return; const u = { uBD: { value: blank() }, uBN: { value: blank() }, uCut: { value: new T.Texture() } };
  ready = Promise.all([sheet(u.uBD.value, 'tex/blocks-d.webp'), sheet(u.uBN.value, 'tex/blocks-n.webp'), new T.TextureLoader().loadAsync('tex/blocks-cut.webp').then(t => { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; u.uCut.value = t; })]).then(() => { for (const k of ['uBD', 'uBN']) { const t = u[k].value; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; } }) /* 34 MB the card has by then */.catch(e => console.error('blocks textures', e));
  const a = solid(u), c = cards(u); MAT = { m: [a, a, a, a, c, c, film(u)], d: depth(u, false), e: depth(u, true) };
}

// ---------- kit: puts parts into bags, measured from the wall in hand ----------
// u right along the wall, y up from house.y, d out from the wall. mat = surface, then three numbers for it (see the shader).
export class Kit {
  constructor(ox, oz) { this.ox = ox; this.oz = oz; this.n = [0, 0, 0, 0, 0, 0, 0]; this.tri = 0; this.max = MAXTRI; this.s = 1; this.lo = 1e9; this.hi = -1e9; }
  wall(h, e) { this.h = h; this.e = e; this.tx = e.nz; this.tz = -e.nx; this.nx = e.nx; this.nz = e.nz; this.x0 = e.a[0] - this.ox; this.z0 = e.a[1] - this.oz; this.y0 = h.y; return this; }
  seed(a, b, c) { this.s = (hash(a, b, c) * 4294967296 | 0) || 1; return this; }
  r() { let x = this.s; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.s = x; return (x >>> 0) / 4294967296; }
  of(a) { return a[this.r() * a.length | 0]; }
  put(b, u, y, d, sx, sy, sz, c, mat, p = 0, q = 0, w = 0, rx = 0, ry = 0, rz = 0, sh = 1) {
    const i = this.n[b]; if (i >= CAP[b] || this.tri > this.max) return this; const a = buf[b]; let o = i * N; this.n[b] = i + 1; this.tri += TRI[b];
    const Y = this.y0 + y; if (Y < this.lo) this.lo = Y; if (Y > this.hi) this.hi = Y;
    a[o++] = this.x0 + this.tx * u + this.nx * d; a[o++] = Y; a[o++] = this.z0 + this.tz * u + this.nz * d; a[o++] = sx; a[o++] = sy; a[o++] = sz;
    if (ry) { const k = Math.cos(ry), l = Math.sin(ry); a[o++] = this.nz * k - this.nx * l; a[o++] = this.nx * k + this.nz * l; } else { a[o++] = this.nz; a[o++] = this.nx; }
    a[o++] = rx; a[o++] = rz; a[o++] = c[0] * sh; a[o++] = c[1] * sh; a[o++] = c[2] * sh; a[o++] = this.r(); a[o++] = mat; a[o++] = p; a[o++] = q; a[o] = w; return this;
  }
  // on(): box standing on the wall's face; box(): free in the air; both by their middle
  on(u, y, sx, sy, sz, c, mat, p, q, w) { return this.put(0, u, y, sz / 2, sx, sy, sz, c, mat, p, q, w); }
  half(u, y, d, sx, sy, sz, c, mat, p, q, w) { return this.put(0, u, y, d, sx, sy, sz, c, mat, p, q, w); }
  box(u, y, d, sx, sy, sz, c, mat, p, q, w, rx, ry, rz) { return this.put(1, u, y, d, sx, sy, sz, c, mat, p, q, w, rx, ry, rz); }
  // straight pipe (b=2) or bar (b=1) between two points
  beam(b, u0, y0, d0, u1, y1, d1, t, c, mat, p, q, w) { const a = u1 - u0, h = y1 - y0, z = d1 - d0, l = Math.hypot(a, h, z) || 1; return this.put(b, (u0 + u1) / 2, (y0 + y1) / 2, (d0 + d1) / 2, t, l, t, c, mat, p, q, w, Math.atan2(z, h), 0, Math.asin(Math.max(-1, Math.min(1, -a / l)))); }
  pipe(u0, y0, d0, u1, y1, d1, t, c) { return this.beam(2, u0, y0, d0, u1, y1, d1, t, c, M.plain, .5, .2); }
  card(cell, u, y, d, w, h, c, nx = 1, ny = 1, ry = 0, rx = 0) { return this.put(4, u, y, d, w, h, 1, c, cell, nx, ny, 0, rx, ry); }
  hang(cell, u, y, d, w, h, c, sway = .2, ry = 0, rx = 0, rz = 0) { return this.put(5, u, y, d, w, h, 1, c, cell, 1, 1, sway, rx, ry, rz); }
  stain(cell, u, y, w, h, c, a, d = .02) { return this.put(6, u, y, d, w, h, 1, c, cell, 1, 1, a); }
  glass(u, y, d, w, h, c, ry = 0) { return this.put(6, u, y, d, w, h, 1, c, 30, w, h, 0, 0, ry); }
  // what stands before a wall also stops the bike: a row of posts from (u0, d0) to (u1, d1), in metres along and out from the wall
  stop(u0, d0, u1, d1, r = .3) { const P = this.stops ||= [], e = this.e, n = Math.max(1, Math.ceil(Math.hypot(u1 - u0, d1 - d0) / .7)); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, d = d0 + (d1 - d0) * i / n; P.push([e.a[0] + this.tx * u + this.nx * d, e.a[1] + this.tz * u + this.nz * d, r]); } }
  ground(u, d) { if (!W.h) return this.e.g0 || 0; return W.h(this.e.a[0] + this.tx * u + this.nx * d, this.e.a[1] + this.tz * u + this.nz * d) - this.y0; }
  into(group) {
    for (let b = 0; b < 7; b++) { const n = this.n[b]; if (!n) continue; const s = SHAPES[b], g = new T.InstancedBufferGeometry(), ib = new T.InstancedInterleavedBuffer(buf[b].slice(0, n * N), N);
      g.setAttribute('position', new T.BufferAttribute(s[0], 3)); g.setAttribute('normal', new T.BufferAttribute(s[1], 3)); g.setIndex(new T.BufferAttribute(s[2], 1)); let o = 0; for (const [k, c] of [['iP', 3], ['iS', 3], ['iQ', 4], ['iC', 4], ['iM', 4]]) { g.setAttribute(k, new T.InterleavedBufferAttribute(ib, c, o)); o += c; }
      g.instanceCount = n; g.boundingSphere = new T.Sphere(new T.Vector3(0, (this.lo + this.hi) / 2, 0), 175 + (this.hi - this.lo) / 2);
      const m = new T.Mesh(g, MAT.m[b]); m.position.set(this.ox, 0, this.oz); m.castShadow = b < 6; m.receiveShadow = true; m.customDepthMaterial = b === 4 || b === 5 ? MAT.e : MAT.d; if (b === 6) m.renderOrder = 2; m.updateMatrix(); m.matrixAutoUpdate = false; m.name = 'blocks' + b; group.add(m); flock(m, 'blocks' + b); }
  }
}

// ---------- which walls, how close to a street, how much room in front, how much detail ----------
const inside = (E, x, z) => { let c = false; for (const e of E) { const a = e.a, b = e.b; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const FAR = [1.3, 2.7, 4.2, 6.5, 10];
// triangles a wall costs at three levels of detail
const cost = (w, l) => { const n = w.g.n, f = w.g.floors, k = w.h.k; if (w.e.gab && k !== 5) return k === 3 ? l ? 420 + f * 60 : 95 : k ? 95 : l ? 480 : 40; if (k === 3) return l === 0 ? 60 + n * f * 16 : l === 1 ? 340 + n * f * 36 : 800 + n * (Math.min(f, 5) * 100 + Math.max(0, f - 5) * 44); if (k === 4) return w.g.bars > 3.5 ? 40 + (n + f) * (l ? 26 : 12) : l === 0 ? 80 + n * f * 12 : l === 1 ? 200 + n * f * 30 : 400 + n * (Math.min(f, 6) * 52 + Math.max(0, f - 6) * 28); return k === 5 ? 150 + l * 100 : l ? 1500 + n * 220 : 60; };
export function plan(id, out) {
  const walls = [], H = out.houses, R = []; let cx = 0, cz = 0;
  for (const e of W.tileEdges?.[id] || []) { if (e.tu || e.br || e.c > 11) continue; for (let j = 1; j < e.k; j++) R.push(e.P[2 * j - 2], e.P[2 * j - 1], e.P[2 * j], e.P[2 * j + 1], e.w / 2); }
  for (const h of H) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const e of h.E) { a = Math.min(a, e.a[0]); c = Math.max(c, e.a[0]); b = Math.min(b, e.a[1]); d = Math.max(d, e.a[1]); } h.bb = [a, b, c, d]; cx += (a + c) / 2 / H.length; cz += (b + d) / 2 / H.length; }
  for (const h of H) {
    if (!(h.k === 3 || h.k === 4 || h.k === 5 || h.k === 0 && h.H > 6.2) || h.mh > .5 || h.H < 2.3) continue;
    // only streets and houses near this one
    const [x0, z0, x1, z1] = h.bb, near = H.filter(o => o.bb[0] < x1 + 10 && o.bb[2] > x0 - 10 && o.bb[1] < z1 + 10 && o.bb[3] > z0 - 10), Q = []; for (let i = 0; i < R.length; i += 5) if (Math.min(R[i], R[i + 2]) < x1 + 60 && Math.max(R[i], R[i + 2]) > x0 - 60 && Math.min(R[i + 1], R[i + 3]) < z1 + 60 && Math.max(R[i + 1], R[i + 3]) > z0 - 60) Q.push(i);
    for (const e of h.E) {
      if (e.l < 2.2) continue; const mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2; let clr = 60, any = 120;
      for (const i of Q) { const ax = R[i], az = R[i + 1], dx = R[i + 2] - ax, dz = R[i + 3] - az, l = dx * dx + dz * dz || 1; let t = ((mx - ax) * dx + (mz - az) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = ax + dx * t - mx, qz = az + dz * t - mz, d = Math.sqrt(qx * qx + qz * qz), f = qx * e.nx + qz * e.nz; if (f > 0 || d < R[i + 4]) { if (d < any) any = d; if (f > d * .3 && f - R[i + 4] < clr) clr = f - R[i + 4]; } }
      let free = 10; look: for (const d of FAR) for (const t of [.12, .5, .88]) { const x = e.a[0] + (e.b[0] - e.a[0]) * t + e.nx * d, z = e.a[1] + (e.b[1] - e.a[1]) * t + e.nz * d; for (const o of near) { const b = o.bb; if (x > b[0] && x < b[2] && z > b[1] && z < b[3] && (o !== h || d > 1.5) && inside(o.E, x, z)) { free = d === 1.3 ? 0 : FAR[FAR.indexOf(d) - 1]; break look; } } }
      if (free < 1) continue; walls.push({ h, e, clr, free, near: any - Math.min(e.l, 40) * .3, g: grid(h, e), lv: 0 });
    }
  }
  walls.sort((a, b) => a.near - b.near); let sum = 0; for (const w of walls) sum += w.c0 = cost(w, 0); while (sum > MAXTRI * .86 && walls.length) sum -= walls.pop().c0;
  // walls beside a street are finished first, then every other wall gets its middle level, then what is left is spent
  for (const w of walls) w.c = w.c0; const up = (w, l) => { if (l <= w.lv) return; const c = cost(w, l), d = c - w.c; if (sum + d < MAXTRI * .86) { sum += d; w.lv = l; w.c = c; } };
  for (const w of walls) if (w.near < 22 && sum < MAXTRI * .62) up(w, 2); for (const l of [1, 2]) for (const w of walls) up(w, l);
  const k = new Kit(Math.round(cx), Math.round(cz)); k.walls = walls; k.sum = sum; return k;
}

// ---------- colours ----------
const CON = hxs([0x9a958b, 0xa8a297, 0x8d8a83, 0xb0a897]), PAINT = hxs([0x687c76, 0x84959c, 0x5c6e7d, 0x85705a, 0xa09273, 0x73806a, 0x885a4e, 0xb3aa98, 0x5a5f63, 0xb09a6c, 0x9b978c, 0x8b8f8c]), SID = hxs([0xd9d6cc, 0xcfc6ae, 0xb7c0c0, 0xc9b592, 0xe0ddd6, 0x9fae9a]), IRON = hxs([0x2f3331, 0x3f5b4c, 0x5a4a3e, 0x6e7475, 0x2c4a63, 0x7a2f28]), WHITE = hx(0xe9e8e3), OLD = hx(0xc9c3b2), BROWN = hx(0x6a5140), CLOTH = hxs([0xf2f0ea, 0xe9e4da, 0x2f4f7a, 0xa8322f, 0xd8b44a, 0x6f8fae, 0x2b2c30, 0xc98aa0, 0x5f7f5a, 0xe6e6ea]), BR = hx(0x8c5f4c), BLK = hx(0x9b9a95), DARK = hx(0x2b2c2d), STEEL = hx(0x8f9496), SOOT = hx(0x2a241c), RUSTY = hx(0x5a2c14), GAS = hxs([0xb99a2f, 0x9a9b96, 0xc2ab4c]), ACW = hxs([0xe4e2da, 0xd9d5c8, 0xc9c6bd]), TIN = hxs([0x7f878a, 0x8a4434, 0x4f6f5f, 0x5d6b78]), LEAF = hx(0xe8f0d8);

// ---------- parts every family uses ----------
export const ac = (k, u, y, d = 0, lv = 2) => { k.half(u, y, d + .2, .82, .56, .3, k.of(ACW), M.ac); if (lv > 1) { k.half(u - .28, y - .32, d + .19, .04, .05, .4, STEEL, M.rust, 0, 0).half(u + .28, y - .32, d + .19, .04, .05, .4, STEEL, M.rust); k.pipe(u + .38, y + .1, d + .12, u + .55, y + .75, d + .03, .035, OLD); } if (d < .05) k.stain(13, u + .2, y - 1.35, .8, 2.1, SOOT, .55); };
export const dish = (k, u, y, d) => { const t = .7 + k.r() * .3; k.put(3, u, y, d + .42, t, t, t, k.of(ACW), M.plain, .55, .1, 0, -.55, k.r() * 1.2 - .6); k.pipe(u, y - .3, d, u, y - .05, d + .4, .04, STEEL); k.pipe(u, y - .3, d + .36, u + .02, y + .12, d + .85, .025, STEEL); };
export const grille = (k, u, y, w, h, c, bay = 0, d0 = 0) => { if (bay) { k.card(5, u, y, bay, w + .16, h + .16, c, Math.max(1, Math.round(w / 1)), 1).card(5, u - w / 2 - .08, y, bay / 2, bay, h + .16, c, 1, 1, Math.PI / 2).card(5, u + w / 2 + .08, y, bay / 2, bay, h + .16, c, 1, 1, Math.PI / 2); k.half(u, y - h / 2 - .08, bay / 2, w + .18, .025, bay, c, M.plain, .6, .2); } else k.card(k.r() < .5 ? 4 : 5, u, y, d0 + .05, w + .1, h + .1, c); };
export const awning = (k, u, y, w, d, c, mat = M.corr, o = 0) => { k.box(u, y, o + d / 2, w, .025, d, c, mat, 0, .5, 0, .28); k.beam(1, u - w / 2 + .05, y - .45, o + .02, u - w / 2 + .05, y - .1, o + d * .85, .03, c, M.plain, .6, .2).beam(1, u + w / 2 - .05, y - .45, o + .02, u + w / 2 - .05, y - .1, o + d * .85, .03, c, M.plain, .6, .2); };
export const washing = (k, u0, u1, y, d, n) => { const st = (u1 - u0) / n; for (let i = 0; i < n; i++) { if (k.r() < .15) continue; const c = k.r(), u = u0 + st * (i + .5), t = c < .4 ? 7 : c < .6 ? 8 : c < .85 ? 9 : 10, w = Math.min(st * .95, t === 9 ? .95 : .62), h = t === 8 ? .85 : t === 9 ? .8 + k.r() * .5 : t === 10 ? .35 : .68; k.hang(t, u, y - h / 2, d, w, h, k.of(CLOTH), .22); } };
export const stairs = (k, u, g, w, d, n, c, mat = M.concrete, rise = .15) => { for (let i = 0; i < n; i++) k.half(u, g + rise * (i + .5) - .15, (d + (n - 1 - i) * .3) / 2, w, rise + .3, d + (n - 1 - i) * .3, c, mat, 0, .7); };
export const plant = (k, u, y, d, s = .5) => { k.box(u, y + .1, d, s * .9, .2, .18, BR, M.plain, .9); k.hang(12, u, y + .32, d, s, s * .8, LEAF, .05); k.hang(12, u, y + .3, d, s * .8, s * .7, LEAF, .05, 1.5); };
export const vine = (k, u, y, d, w, h, n, sway = .06) => { for (let i = 0; i < n * 1.5; i++) { const s = .38 + k.r() * .42; k.hang(k.r() < .6 ? 11 : 12, u + (k.r() - .5) * w, y + (k.r() - .5) * h, d + k.r() * .22, s, s, LEAF, sway, (k.r() - .5) * 1.6, (k.r() - .5) * .9, k.r() * 6.28); } };

// a small window in a home-made wall
const pane = (k, u, y, d, w, h) => { const t = k.r(); k.half(u, y, d + .03, w, h, .07, t < .6 ? WHITE : t < .8 ? BROWN : OLD, M.glaze, Math.max(1, Math.round(w / .7)), 1, 0); k.half(u, y - h / 2 - .02, d + .07, w + .14, .035, .15, STEEL, M.plain, .5, .3); };
/* One balcony. Its state is what its owner made of it. D depth, w width, y floor level, fh storey. */
const FILL = ['solid', 'rail', 'glass', 'timber', 'brick', 'block', 'siding', 'tin', 'planks', 'bare'];
function balcony(k, u, y, w, D, fh, st, lv, base, top) {
  const con = k.of(CON), hi = fh - .16, mid = y + hi / 2; k.half(u, y - .07, D / 2 + .02, w + .06, .15, D + .06, con, M.concrete, 0, .8);
  if (lv > 1 && k.r() < .5) k.stain(13, u + (k.r() - .5) * w * .7, y - .75, .9, 1.3, k.r() < .5 ? SOOT : RUSTY, .5);
  if (st === 'solid' || st === 'rail' || st === 'bare') {
    const iron = k.of(IRON);
    if (st === 'solid') { const mt = k.r(), c = mt < .55 ? base : k.of(PAINT), m = mt < .55 ? M.pebble : mt < .68 ? M.flaked : mt < .8 ? M.corr : M.plaster; k.box(u, y + .52, D, w, .94, .06, c, m, 0, .6); k.box(u - w / 2 + .03, y + .52, D / 2, .05, .94, D, c, m, 0, .6).box(u + w / 2 - .03, y + .52, D / 2, .05, .94, D, c, m, 0, .6); if (lv) k.box(u, y + 1.02, D, w + .04, .05, .1, iron, M.flaked); }
    else if (st === 'rail') { const cell = k.r() * 4 | 0, n = Math.max(1, Math.round(w)); k.card(cell, u, y + .52, D - .01, w, 1, iron, n).card(cell, u - w / 2 + .02, y + .52, D / 2, D, 1, iron, 1, 1, Math.PI / 2).card(cell, u + w / 2 - .02, y + .52, D / 2, D, 1, iron, 1, 1, Math.PI / 2); k.box(u, y + 1.03, D, w + .04, .035, .055, iron, M.flaked); if (lv > 1) k.box(u - w / 2 + .02, y + 1.03, D / 2, .05, .035, D, iron, M.flaked).box(u + w / 2 - .02, y + 1.03, D / 2, .05, .035, D, iron, M.flaked); }
    if (lv > 1 && st !== 'bare') { const q = k.r(); if (q < .45) { const o = D + .5, a = y + 1.22; k.pipe(u - w / 2 + .06, y + .95, D, u - w / 2 + .06, a, o, .03, iron).pipe(u + w / 2 - .06, y + .95, D, u + w / 2 - .06, a, o, .03, iron); for (const t of [o - .02, o - .25]) k.pipe(u - w / 2, a - .02 - (o - t) * .5, t, u + w / 2, a - .02 - (o - t) * .5, t, .008, WHITE); washing(k, u - w / 2 + .1, u + w / 2 - .1, a - .02, o - .02, Math.max(3, w * 1.5 | 0)); if (q < .2) washing(k, u - w / 2 + .1, u + w / 2 - .1, a - .14, o - .25, 3); } else if (q < .6) { plant(k, u - w * .25, y + 1.03, D + .02); plant(k, u + w * .15, y + 1.03, D + .02, .6); } if (k.r() < .3) k.box(u + (k.r() - .5) * w * .5, y + .35, D * .4, .6, .7, .4, k.of(PAINT), M.planks); }
  } else if (st === 'glass' || st === 'timber') {
    const t = st === 'timber', ph = .98, c = t ? k.r() < .6 ? BROWN : OLD : k.r() < .75 ? WHITE : DARK, mt = k.r(), m = t ? M.planks : mt < .35 ? M.siding : mt < .6 ? M.corr : mt < .8 ? M.pebble : M.flaked; k.half(u, y + ph / 2, D / 2, w, ph, D, t ? c : m === M.pebble ? base : m === M.siding ? k.of(SID) : k.of(PAINT), m, 0, .5);
    k.half(u, y + ph + (hi - ph) / 2, D / 2 - .02, w - .03, hi - ph, D - .04, c, M.glaze, Math.max(2, Math.round(w / (t ? .55 : .8))), t ? 3 : k.r() < .5 ? 2 : 1, 0); if (lv) k.half(u, y + ph, D / 2 + .02, w + .03, .05, D + .05, c, M.plain, .6);
    if (lv > 1 && !t && k.r() < .2) k.card(5, u, y + ph + (hi - ph) / 2, D + .04, w, hi - ph, k.of(IRON), Math.round(w), 1);
  } else {
    const m = { brick: k.r() < .5 ? M.brick : M.oldbrick, block: M.block, siding: M.siding, tin: k.r() < .5 ? M.corr : M.flaked, planks: M.planks }[st], c = { brick: BR, block: BLK, siding: k.of(SID), tin: k.of(PAINT), planks: k.of([BROWN, OLD]) }[st]; k.half(u, mid, D / 2, w, hi, D, c, m, 0, .85);
    const ww = Math.min(w * .75, .8 + k.r() * 1.2), hh = 1 + k.r() * .4, wu = u + (k.r() - .5) * (w - ww) * .7; pane(k, wu, y + 1.6, D, ww, hh); if (lv && D > .8 && k.r() < .6) k.put(1, u - w / 2 - .02, y + 1.6, D / 2, .05, 1.05, D * .55, WHITE, M.glaze, 1, 1, 0);
    if (lv > 1 && k.r() < .35) grille(k, wu, y + 1.6, ww, hh, k.of(IRON), 0, D + .05);
  }
  if (lv > 1 && D > .5 && st !== 'bare') { const q = k.r(), o = D > .3 && !(st === 'rail' || st === 'solid') ? D + .02 : D + .03; if (q < .16) ac(k, u + (k.r() - .5) * (w - 1), y + .42, o); else if (q < .27) dish(k, u + (k.r() < .5 ? -1 : 1) * (w / 2 - .3), y + 1.15, o); }
  if (top) k.box(u, y + fh - .02 + (D > .6 ? .06 : 0), D / 2 + .1, w + .25, .03, D + .35, k.of(TIN), M.corr, 0, .6, 0, .12);
}
// Way into the stairs: canopy, iron door, stairs, lamp, bell plate, benches
function entrance(k, w, d, lv, over) {
  const u = d.u, g0 = d.y - d.h / 2, t = k.r(), c = k.of(CON), dw = d.w + .1, dh = d.h; k.on(u, d.y, dw, dh, .09, k.of(IRON), M.door, 2, 0, 0); k.on(u - dw / 2 - .1, d.y + .05, .2, dh + .1, .16, c, M.tiles, 0, .5).on(u + dw / 2 + .1, d.y + .05, .2, dh + .1, .16, c, M.tiles, 0, .5);
  const cy = g0 + dh + .3, cd = Math.min(1.7, w.clr - .3, w.free - .3); if (cd < .6) return; const cw = over ? 1.6 : 2.5 + k.r() * .8;
  if (over) ; else if (t < .45) { k.box(u, cy, cd / 2, cw, .16, cd, c, M.concrete, 0, .9); k.box(u - cw / 2 + .12, g0 + cy / 2 - g0 / 2, cd - .15, .16, cy - g0, .16, c, M.concrete, 0, .7).box(u + cw / 2 - .12, g0 + cy / 2 - g0 / 2, cd - .15, .16, cy - g0, .16, c, M.concrete, 0, .7); }
  else if (t < .75) { k.box(u, cy, cd / 2, cw, .14, cd, c, M.concrete, 0, .9); k.half(u - cw / 2 + .06, (g0 + cy) / 2, cd / 2, .12, cy - g0, cd, k.h.wcA, M.pebble, 0, .7); k.half(u + cw / 2 - .06, (g0 + cy) / 2, cd / 2, .12, cy - g0, cd, k.h.wcA, M.lattice, .3, .5); }
  else { awning(k, u, cy, cw, cd, k.of(TIN)); }
  stairs(k, u, g0 - .3, dw + .7, .9, 2, c); k.on(u, cy - .14, .22, .12, .14, hx(0xffd9a0), M.lamp); k.on(u + dw / 2 + .1, g0 + 1.4, .12, .2, .19, DARK, M.plain, .4, .5); k.on(u - dw / 2 - .75, g0 + 1.35, .7, .5, .12, k.of(PAINT), M.flaked);
  if (lv > 1 && w.clr > 3) for (const s of [-1, 1]) if (k.r() < .7) { const b = u + s * (cw / 2 + 1), y = k.ground(b, 1); k.box(b, y + .44, .62, 1.4, .05, .36, k.of(PAINT), M.planks).box(b - .5, y + .21, .62, .09, .42, .32, c, M.concrete).box(b + .5, y + .21, .62, .09, .42, .32, c, M.concrete); }
}
// Flat turned into a shop: a box in front of the ground floor with its own steps
function kiosk(k, w, u, wd) {
  const D = Math.min(2.2, w.clr - 1.4, w.free - .4); if (D < 1.1) return; k.stop(u - wd / 2 + .3, D - .3, u + wd / 2 - .3, D - .3); for (const s of [-1, 1]) k.stop(u + s * (wd / 2 - .3), .3, u + s * (wd / 2 - .3), D - .3); const g = k.ground(u, D), h = 2.7, c = k.of([...SID, ...PAINT]), m = k.of([M.siding, M.clad, M.plaster, M.corr]); k.half(u, g + h / 2, D / 2, wd, h, D, c, m, 0, .4); k.half(u + wd * .12, g + 1.4, D + .02, wd * .62, 1.75, .06, DARK, M.glaze, 3, 1, 2); k.half(u - wd * .34, g + 1.15, D + .03, .85, 2.1, .06, DARK, M.glaze, 1, 2, 2);
  k.box(u, g + h + .05, D / 2 + .15, wd + .3, .1, D + .4, k.of(TIN), M.corr, 0, .5); k.box(u, g + h - .32, D + .1, wd * .96, .42, .12, k.of(PAINT), M.plain, .5); stairs(k, u - wd * .34, g, 1.2, D + .5, 2, k.of(CON)); k.half(u - wd * .34, g + .02, D + .7, 1.3, .1, .5, k.of(CON), M.concrete, 0, .6);
  awning(k, u + wd * .12, g + 2.42, wd * .66, .75, k.of(PAINT), M.corr, D); ac(k, u + wd * .3, g + h + .42, .3, 1);
}
// Steel lift tower with a bridge to every landing, added to buildings that never had a lift
function lifttower(k, w, u) {
  const { g, h } = w, D = 1.9, d0 = 1.5, H = h.H + 1.6, gy = k.ground(u, d0 + D / 2), m = k.r(), c = k.of(PAINT); for (const s of [-1, 1]) for (const d of [d0, d0 + D]) k.box(u + s * .95, (gy + H) / 2, d, .13, H - gy, .13, c, M.flaked); k.stop(u - .7, d0 + .3, u - .7, d0 + D - .3); k.stop(u + .7, d0 + .3, u + .7, d0 + D - .3); k.stop(u, d0 + D - .3, u, d0 + D - .3);
  k.box(u, (gy + H) / 2, d0 + D / 2, 1.75, H - gy - .3, D - .14, m < .5 ? k.of(SID) : WHITE, m < .5 ? M.corr : M.glaze, m < .5 ? 0 : 2, m < .5 ? .6 : Math.round(H / 1.4), m < .5 ? 0 : 1); k.box(u, H + .05, d0 + D / 2, 2.3, .1, D + .4, k.of(TIN), M.corr);
  for (let f = 1; f < g.floors; f++) { const y = f * g.fh; k.box(u, y, d0 + D / 2, 2.02, .12, D + .14, c, M.flaked); k.half(u, y, d0 / 2, 1.3, .1, d0, STEEL, M.rust, 0, .5); k.card(0, u - .65, y + .55, d0 / 2, d0, 1, c, 2, 1, Math.PI / 2).card(0, u + .65, y + .55, d0 / 2, d0, 1, c, 2, 1, Math.PI / 2); k.box(u, y + 2.35, d0 / 2, 1.4, .03, d0, k.of(TIN), M.corr); }
}
// Italian yard: open galleries along every floor on posts, with doors, washing and stairs
function galleries(k, w, lv) {
  const { g, e, h } = w, D = 1.45, L = e.l - .3, n = Math.max(2, Math.round(L / 3.2)), iron = k.of(IRON), cell = k.r() * 3 | 0, gy = Math.min(e.g0, e.g1), top = g.floors * g.fh - .1, stone = k.r() < .5;
  for (let i = 0; i <= n; i++) k.box(.15 + L * i / n, (gy + top) / 2, D - .08, stone ? .24 : .12, top - gy, stone ? .24 : .12, stone ? k.of(CON) : iron, stone ? M.concrete : M.flaked, 0, .6);
  for (let f = 1; f < g.floors; f++) { const y = f * g.fh; k.half(e.l / 2, y - .08, D / 2, L + .2, .16, D, k.of(CON), M.concrete, 0, .9); k.card(cell, e.l / 2, y + .52, D - .05, L, 1, iron, Math.round(L)); k.box(e.l / 2, y + 1.04, D - .05, L, .05, .07, iron, M.planks);
    for (let i = 0; i < n; i++) { k.seed(h.seed, e.j * 64 + i, f + 300); const u = .15 + L * (i + .5) / n, q = k.r(), bw = L / n - .16; if (q < .28) { const t = k.r() < .5; k.half(u, y + .5, D / 2, bw, .98, D + .02, t ? BROWN : k.of(SID), t ? M.planks : M.siding, 0, .5); k.half(u, y + .98 + (g.fh - 1.14) / 2, D / 2, bw, g.fh - 1.14, D, t ? BROWN : WHITE, M.glaze, 4, t ? 3 : 2, 0); } else if (q < .6 && lv) { k.pipe(u - bw / 2, y + 2.15, D - .05, u + bw / 2, y + 2.15, D - .05, .008, WHITE); if (lv > 1) washing(k, u - bw / 2 + .1, u + bw / 2 - .1, y + 2.15, D - .05, 4); } else if (q < .75 && lv > 1) { plant(k, u, y + 1.06, D - .04); plant(k, u + .7, y + 1.06, D - .04); } } }
  k.box(e.l / 2, top + .05, D / 2 + .15, L + .5, .05, D + .5, k.of(TIN), M.corr, 0, .6, 0, .1); { const u = .6 + k.r() * L * .8; vine(k, u, gy + 1.5, D - .05, .7, 3, lv > 1 ? 14 : 4); vine(k, u, gy + 3.6, D, 2, 1.6, lv > 1 ? 24 : 6); vine(k, u + .8, gy + 5.2, D, 3, 1.2, lv > 1 ? 20 : 4); }
}
// Washing on a pulley line, from a window to a pole across the yard
function pulley(k, w, u, f) {
  const d = Math.min(w.free, w.clr) - 1, y = f * w.g.fh + 1; if (d < 5) return; const e = Math.min(d, 9), gy = k.ground(u, e), sag = .35, m = e / 2; k.pipe(u, gy, e, u, y + .5, e, .09, STEEL); k.box(u, y + .4, e, .9, .06, .06, STEEL, M.rust); k.pipe(u + .3, y, .05, u + .3, y - sag, m, .009, WHITE).pipe(u + .3, y - sag, m, u + .3, y + .3, e, .009, WHITE).pipe(u - .3, y + .12, .05, u - .3, y + .12, e, .009, WHITE);
  for (let i = 0; i < e * 1.3 - 1; i++) { const q = .7 + i / 1.3, t = q / m, yy = q < m ? y - sag * t : y - sag + (sag + .3) * (q - m) / m, a = k.r(), c = a < .45 ? 7 : a < .65 ? 8 : 9, hh = c === 8 ? .9 : .75; k.hang(c, u + .3, yy - hh / 2, q, .66, hh, k.of(CLOTH), .3, Math.PI / 2); }
}

/* A blind end wall. Some carry a mosaic from the seventies, some a strip of glass bricks up the stairs; on most the people behind it have
   put insulation on their own piece of wall, broken a window through, hung an air conditioner. */
const SMALTI = hxs([0xb8402c, 0xd39a2c, 0x2f6f8f, 0x3b8a78, 0xc6ba9c, 0x7a2f3a, 0x35506e]);
function mosaic(k, L, H, y0) {
  const W2 = Math.min(L * .84, 11), top = H - 1.6, h2 = Math.min(top - y0, W2 * 2.1), cu = L / 2, cy = top - h2 / 2, bg = SMALTI[k.r() < .5 ? 4 : k.r() < .5 ? 6 : 2], q = k.r(), R = W2 * .36, c1 = k.of(SMALTI), c2 = SMALTI[k.r() < .5 ? 1 : 0];
  const bit = (u, y, w, h, c, a = 0, d = .06) => k.put(0, u, y, d / 2, w, h, d, c, M.tiles, 0, .55, 0, 0, 0, a), blob = (u, y, r, c, d) => { for (let i = 0; i < 3; i++) bit(u, y, r * 1.72, r * 1.72 * .62, c, i * 1.047, d + i * .002); };
  bit(cu, cy, W2, h2, bg, 0, .04); for (const s of [-1, 1]) { bit(cu + s * (W2 / 2 - .12), cy, .24, h2, c2, 0, .07); bit(cu, cy + s * (h2 / 2 - .12), W2, .24, c2, 0, .07); }
  if (q < .38) { const y = cy + h2 * .17, n = 7, dir = k.r() < .5 ? 1 : -1; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = (i / n) * 6.283 + dir * j * .3, r = R * (.42 + j * .2); bit(cu + Math.cos(a) * r, y + Math.sin(a) * r, R * .3, R * (.2 - j * .025), i % 2 ? c2 : c1, a + dir * .55); } blob(cu, y, R * .3, c1, .08); blob(cu, y, R * .15, SMALTI[4], .1); } // the turning sun
  else if (q < .7) { const y = cy + h2 * .22; for (let i = 0; i < 14; i++) { const a = i * .4488, r = R * .92; bit(cu + Math.cos(a) * r, y + Math.sin(a) * r, R * (i % 2 ? .55 : .36), R * .1, i % 2 ? c2 : SMALTI[0], a); } blob(cu, y, R * .55, SMALTI[1], .08); } // the sun with rays
  else { const s = Math.min(W2 / 5, 1.9); for (let j = 0; j * s < h2 - s * 3; j++) for (let i = 0; i < 4; i++) { const u = cu + (i - 1.5) * s * 1.12, y = cy + h2 / 2 - s * (j + .9); bit(u, y, s * .68, s * .68, SMALTI[(i + j * 3) % 7], .785); bit(u, y, s * .32, s * .32, SMALTI[(i * 2 + j + 3) % 7], .785, .08); } }
  if (q < .7) for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const w = W2 * .94 / 6; bit(cu + (i - 2.5) * w, cy - h2 * (.24 + j * .065), w * .74, h2 * .035, j % 2 ? SMALTI[2] : SMALTI[3], i % 2 ? .42 : -.42); } // water, or hills, below
}
function gable(k, w, gt) {
  const { h, e, g, lv } = w, L = e.l, H = h.H, fh = g.fh; k.seed(h.seed, e.j, 44); const q = k.r(); if (L < 5 || H < 8 || w.free < 2) return;
  if (q < .1 && L > 8 && H > 13 && w.free > 6 && !W.noMosaic?.(h.i)) { mosaic(k, L, H, gt + 2.6); return; }
  if (q < .38 && H > 12) { const u = L / 2, m = k.r(); for (let f = 1; f < g.floors; f++) k.on(u, f * fh + .1, 1.7, fh - .5, .07, m < .5 ? CON[1] : WHITE, m < .5 ? M.lattice : M.glaze, m < .5 ? .28 : 6, m < .5 ? .5 : 7, 0); for (const s of [-1, 1]) k.on(u + s * 1, H / 2 + fh / 2, .26, H - fh, .16, k.of(CON), M.concrete, 0, .8); }
  const n = L > 9 ? 2 : 1, bw = L / n, mid = q < .38;
  for (let f = 0; f < g.floors; f++) for (let i = 0; i < n; i++) { k.seed(h.seed, e.j * 64 + i, f + 500); const a = k.r(), u = (i + .5) * bw, y = f * fh; if (a < .3 && f && !mid) { const m = k.r(); k.on(u, y + fh / 2, bw - .06, fh - .04, .09, m < .45 ? k.of(SID) : m < .7 ? k.of(PAINT) : WHITE, m < .3 ? M.siding : m < .4 ? M.corr : M.plaster, 0, .75); }
    const b = k.r(), wu = u + (mid ? (i ? 1 : -1) * bw * .12 : (k.r() - .5) * (bw - 2)), wy = y + 1.6; if (y + .6 < gt + (f ? 0 : 1)) continue; if (b < .4 && (n > 1 || !mid)) { k.on(wu, wy, 1.25, 1.35, .13, CON[0], M.plaster, 0, .8); pane(k, wu, wy, .1, 1.05, 1.15); if (b < .12) ac(k, wu + .2, wy - 1.15, .1, lv); else if (b < .18 && f) dish(k, wu + 1, wy, .1); else if (b < .26 && f) awning(k, wu, wy + .85, 1.5, .6, k.of(TIN), M.corr, .08); } }
}
function block(k, w) {
  const { h, e, g, lv } = w, L = e.l, H = h.H, gt = Math.max(e.g0, e.g1), gb = Math.min(e.g0, e.g1), base = h.wcA, long = L > 9 && !e.gab;
  k.wall(h, e).seed(h.seed, e.j, 5);
  // running the length of the wall
  k.on(L / 2, H + h.par, L + .16, .05, .4, k.of(TIN), M.flaked, 0, .5); if (gt - gb < 1.4 && !e.shop) k.on(L / 2, (gb + gt) / 2 + .1, L, gt - gb + .75, .06, k.of(CON), k.r() < .4 ? M.tiles : M.concrete, 0, 1);
  if (lv) { const p = .2 + k.r() * .2, c = k.of(TIN); k.pipe(p, gb + .2, .12, p, H, .12, .11, c).pipe(p, gb + .25, .12, p, gb + .02, .32, .11, c).box(p, H + .05, .14, .3, .26, .26, c, M.flaked); }
  if (e.gab) { if (lv) { gable(k, w, gt); k.stain(14, L * .4, H * .4, L * .8, H * .7, SOOT, .35); if (H > 12) k.stain(15, L * .6, H * .5, 4, 5, SOOT, .45); } return; }
  const pat = hash(h.seed, 1, 12), ital = long && H < 22 && w.free > 2 && w.clr > 1.9 && !e.shop && pat < .16 && g.floors > 1;
  const gasY = Math.min(gt + 2.72, g.fh - .3); if (!e.shop && lv && long && gasY > gt + 1.7) { const y = gasY, c = k.of(GAS); k.pipe(.1, y, .1, L - .1, y, .1, .055, c); for (let i = 1; i < g.n; i += 3) k.pipe(i * g.b, y, .1, i * g.b, H - 1.6, .1, .035, c); if (lv > 1) { k.on(g.b * 1.5 + .9, gt + 1.5, .5, .6, .24, c, M.flaked); for (let i = 0; i < g.n; i += 2) { const a = i * g.b, b = Math.min(L, a + 2 * g.b); k.pipe(a, y + .32, .06, (a + b) / 2, y + .2, .08, .03, DARK).pipe((a + b) / 2, y + .2, .08, b, y + .32, .06, .03, DARK); } } }
  if (lv && !e.shop) for (let u = 3; u < L; u += 6.5) if (k.r() < .7) k.stain(14, u, gb + .9, 7, 2.6, SOOT, .45);
  if (ital) galleries(k, w, lv);
  let lifted = false;
  for (let i = 0; i < g.n; i++) {
    const door = g.door(i), u = (i + .5) * g.b; k.seed(h.seed, e.j * 64 + i, 77); const hc = k.r(), hd = k.r(), he = k.r();
    const first = g.floors > 1 ? g.win(i, 1).kind : '', col = first === 'loggia' || first === 'glazed' || first === 'blank' && g.floors > 2 && /logg|glaz/.test(g.win(i, 2).kind);
    if (door) { entrance(k, w, door, lv, col && !ital); if (!ital) { if (H < 20 && g.floors > 3 && pat > .7 && !lifted && w.free > 4 && w.clr > 4.4) { lifted = true; lifttower(k, w, u + g.b); } else if (hd < .7 && !col) { const y0 = door.y + door.h / 2 + .7, y1 = H - .5; if (y1 - y0 > 2) k.on(u, (y0 + y1) / 2, g.ww + .3, y1 - y0, .12, base, M.lattice, .3, .8); } } }
    if (ital) continue;
    if (!door && !e.shop && w.clr < 14 && lv && hc < .11 && L > 12) { k.seed(h.seed, i, 3); kiosk(k, w, u, Math.min(g.b * .96, 3.1)); }
    if (col) {
      const wide = g.b * .94, ext = he < .2 && w.free > 2.6 && w.clr > 3.2 && g.floors > 2, D = ext ? 1.7 + hc * .8 : hd < .22 ? .3 : 1.0 + hc * .2, up = ext ? Math.max(2, Math.min(g.floors - 1, 2 + (hd * 5 | 0))) : g.floors - 1;
      if (ext) { const y1 = up * g.fh + g.fh - .1, c = k.of([RUSTY, DARK, STEEL]), gy = k.ground(u, D); for (const s of [-1, 1]) { k.box(u + s * (wide / 2 - .06), (gy + y1) / 2, D - .07, .16, y1 - gy, .16, c, M.rust, 0, .5); if (lv) k.beam(1, u + s * (wide / 2 - .06), .1, .1, u + s * (wide / 2 - .06), g.fh - .1, D - .1, .08, c, M.rust); } if (lv > 1) k.beam(1, u - wide / 2, gy + .1, D - .07, u + wide / 2, g.fh - .15, D - .07, .07, c, M.rust); }
      for (let f = 1; f < g.floors; f++) { const o = g.win(i, f); if (o.blank) continue; k.seed(h.seed, e.j * 64 + i, f); const q = k.r(), z = f > 5 && lv > 1 ? 1 : lv, open = o.kind === 'loggia', deep = f <= up ? D : D > .5 ? 1 : D; let st = open ? deep < .5 ? 'solid' : q < .5 ? 'solid' : q < .92 || !ext ? 'rail' : 'bare' : q < .42 ? 'glass' : q < .56 ? 'timber' : q < .66 ? 'brick' : q < .76 ? 'block' : q < .88 ? 'siding' : q < .95 ? 'tin' : 'planks'; balcony(k, u, f * g.fh, wide, deep, g.fh, st, z, base, f === g.floors - 1 || ext && f === up && up < g.floors - 1); if (ext && lv) { k.box(u, f * g.fh - .16, deep - .06, wide + .1, .14, .1, STEEL, M.rust, 0, .5); } }
      // ground-floor flats build outwards first
      const o = g.win(i, 0); if (!e.shop && !door && !o.blank && lv && hc > .7 && w.clr > 3) { k.seed(h.seed, e.j * 64 + i, 0); const gy = k.ground(u, 1), y = Math.max(.35, gt + .1); k.half(u, (gy - .3 + y) / 2, .6, wide, y - gy + .3, 1.2, BLK, M.block, 0, .9); balcony(k, u, y, wide, 1.15, g.fh - y + .1, k.of(['brick', 'block', 'siding', 'glass', 'timber']), lv, base, D < .5); } else if (!e.shop && !o.blank && lv) grille(k, o.u, o.y, o.w, o.h, k.of(IRON), k.r() < .4 ? .32 : 0);
      continue;
    }
    if (!lv) continue;
    for (let f = Math.max(0, g.f0); f < g.floors; f++) { const o = g.win(i, f); if (o.kind !== 'window') continue; k.seed(h.seed, e.j * 64 + i, f); const q = k.r(), hiw = f > 5; k.on(o.u, o.y - o.h / 2 - .03, o.w + .14, .035, .16, STEEL, M.plain, .5, .3); if (door && hd < .7) continue;
      if (lv > 1 && f < 4) { const c = k.r() < .75 ? WHITE : OLD, t = .06; k.on(o.u - o.w / 2, o.y, t, o.h, .035, c, M.plain, .5).on(o.u + o.w / 2, o.y, t, o.h, .035, c, M.plain, .5).on(o.u, o.y + o.h / 2, o.w + t, t, .035, c, M.plain, .5); }
      if (f === 0 && !e.shop && k.r() < .7) grille(k, o.u, o.y, o.w, o.h, k.of(IRON), k.r() < .3 ? .3 : 0);
      if (q < .24) { if (o.y - o.h / 2 - .8 > gt + .3) ac(k, o.u + (k.r() - .5) * .5, o.y - o.h / 2 - .48, 0, hiw ? 1 : lv); } else if (q < .3 && f) dish(k, o.u + o.w / 2 + .25, o.y - .1, .02); else if (q < .36 && lv > 1) awning(k, o.u, o.y + o.h / 2 + .22, o.w + .4, .6, k.of(TIN)); else if (q < .44 && lv > 1 && !hiw) { plant(k, o.u - .3, o.y - o.h / 2, .16); plant(k, o.u + .3, o.y - o.h / 2, .16, .42); } else if (q < .52 && lv > 1) k.stain(13, o.u - o.w / 2, o.y - o.h / 2 - .7, .7, 1.3, SOOT, .6); else if (q < .55 && f > 0) { const t = k.r() < .5; k.on(o.u, o.y, o.w + .06, o.h + .06, .05, t ? BLK : BR, t ? M.block : M.oldbrick, 0, .9); } }
  }
  if (lv > 1 && long && w.free > 6 && w.clr > 7) for (let i = 0; i < g.n && i < 40; i += 5) { const o = g.win(i, 1); if (o.kind === 'window' && !g.door(i)) { k.seed(h.seed, i, 41); pulley(k, w, o.u, 1 + (k.r() * 2 | 0)); } }
}
export function tile(id, group, out) {
  const k = out.blocks = plan(id, out); for (const w of k.walls) if (w.h.k !== 3) k.max -= w.c; for (const w of k.walls) { const h = w.h; if (!h.wcA) h.wcA = [h.wc.r, h.wc.g, h.wc.b]; if (h.k === 3) { const t = k.tri; block(k, w); w.t = k.tri - t; } }
  k.max = MAXTRI;
}
// ---------- between the blocks ----------
// What stands in the yards of the big districts: drying lines, carpet bars, tables for dominoes, swings, slides, climbing frames, benches, flower beds edged with kerbs.
const GAY = hxs([0xa8332a, 0x2f679a, 0xc99a2e, 0x3f7f49, 0xb5652a]);
const YARD = {
  lines(k, u, y, d, r) { const c = k.of([STEEL, ...IRON]), H = 2.15, L = 2.9; for (const s of [-1, 1]) { k.pipe(u + s * L, y - .3, d, u + s * L, y + H, d, .075, c).pipe(u + s * L, y + H - .04, d - .8, u + s * L, y + H - .04, d + .8, .05, c); r(u + s * L, d, .1); } for (const q of [-.7, 0, .7]) { k.pipe(u - L, y + H, d + q, u, y + H - .13, d + q, .009, WHITE).pipe(u, y + H - .13, d + q, u + L, y + H, d + q, .009, WHITE); if (k.r() < .7) washing(k, u - L + .3, u + L - .3, y + H - .09, d + q, 7); } },
  carpet(k, u, y, d, r) { const c = k.of(IRON); for (const s of [-1, 1]) { k.pipe(u + s * 1.4, y - .3, d, u + s * 1.4, y + 1.75, d, .08, c); r(u + s * 1.4, d, .1); } k.pipe(u - 1.4, y + 1.73, d, u + 1.4, y + 1.73, d, .06, c).pipe(u - 1.4, y + 1.1, d, u + 1.4, y + 1.1, d, .05, c); if (k.r() < .6) { const q = k.of(hxs([0x7a2622, 0x5c2a2a, 0x8a5a2e])); k.hang(9, u - .2, y + 1.05, d + .05, 1.5, 1.4, q, .05).hang(9, u - .2, y + 1.3, d - .05, 1.5, .9, q, .05); } },
  table(k, u, y, d, r) { const c = k.of(PAINT), n = k.of(CON); k.box(u, y + .74, d, 1.7, .06, .8, c, M.planks); for (const s of [-1, 1]) { k.box(u + s * .6, y + .35, d, .1, .75, .5, n, M.concrete); k.box(u, y + .44, d + s * .85, 1.7, .05, .32, c, M.planks); for (const t of [-1, 1]) k.box(u + t * .6, y + .2, d + s * .85, .09, .45, .28, n, M.concrete); } r(u, d, .9);
    if (k.r() < .45) { const t = k.of(TIN); for (const s of [-1, 1]) for (const v of [-1, 1]) { k.pipe(u + s * 1.35, y - .2, d + v * 1.3, u + s * 1.35, y + 2.3, d + v * 1.3, .06, c); r(u + s * 1.35, d + v * 1.3, .08); } k.box(u, y + 2.42, d + .75, 3.2, .03, 1.65, t, M.corr, 0, .6, 0, .22).box(u, y + 2.42, d - .75, 3.2, .03, 1.65, t, M.corr, 0, .6, 0, -.22); } },
  bench(k, u, y, d, r) { const c = k.of(PAINT); for (const s of [-1, 1]) k.box(u + s * .65, y + .2, d, .08, .46, .4, DARK, M.plain, .6, .4); for (const q of [-.13, 0, .13]) k.box(u, y + .45, d + q, 1.7, .035, .1, c, M.planks); for (const q of [.62, .78]) k.box(u, y + q, d - .22, 1.7, .1, .035, c, M.planks); k.pipe(u + 1.25, y - .05, d, u + 1.25, y + .6, d, .34, k.of(IRON)); r(u, d, .55); r(u + 1.25, d, .2); },
  swing(k, u, y, d, r) { const c = k.of(GAY), H = 2.3; for (const s of [-1, 1]) for (const t of [-1, 1]) { k.pipe(u + s * 1.75, y - .2, d + t * .95, u + s * 1.6, y + H, d, .07, c); r(u + s * 1.75, d + t * .95, .1); } k.pipe(u - 1.65, y + H, d, u + 1.65, y + H, d, .075, c); for (const q of [-.75, .75]) { const a = (k.r() - .5) * .25; for (const s of [-1, 1]) k.pipe(u + q + s * .22, y + H, d, u + q + s * .22, y + .5, d + a, .022, STEEL); k.box(u + q, y + .5, d + a, .5, .04, .24, k.of(GAY), M.planks); } k.box(u, y + .015, d, 3, .05, 2.2, hx(0x8a7a60), M.plain, .97); },
  slide(k, u, y, d, r) { const c = k.of(GAY), t = k.of(GAY), T1 = 1.55; for (const s of [-1, 1]) { k.pipe(u - 1.1, y - .1, d + s * .28, u - .55, y + T1 + .7, d + s * .28, .05, c); k.pipe(u + .1, y - .1, d + s * .28, u + .1, y + T1 + .7, d + s * .28, .05, c).pipe(u - .55, y + T1 + .7, d + s * .28, u + .1, y + T1 + .7, d + s * .28, .04, c); k.beam(1, u + .1, y + T1 + .1, d + s * .27, u + 2.3, y + .32, d + s * .27, .06, t, M.flaked); } for (let i = 1; i < 6; i++) k.pipe(u - 1.1 + i * .1, y + i * .27, d - .28, u - 1.1 + i * .1, y + i * .27, d + .28, .035, c); k.box(u - .22, y + T1, d, .7, .05, .56, c, M.planks); k.box(u + 1.2, y + (T1 + .32) / 2 - .02, d, Math.hypot(2.2, T1 - .3), .025, .5, STEEL, M.plain, .25, .7, 0, 0, 0, -Math.atan2(T1 - .3, 2.2)); r(u - .5, d, .5); r(u + 1.6, d, .4); },
  frame(k, u, y, d, r) { const c = k.of(GAY), n = 4, s = .75; for (let i = 0; i < n; i++) { const x = u + (i - 1.5) * s, h = i % 3 ? 2.2 : 1.6; for (const t of [-1, 1]) k.pipe(x, y - .2, d + t * .6, x, y + h, d + t * .6, .05, c); k.pipe(x, y + h, d - .6, x, y + h, d + .6, .045, k.of(GAY)); r(x, d, .55); } for (let j = 1; j < 4; j++) for (const t of [-1, 1]) k.pipe(u - 1.5 * s, y + j * .5, d + t * .6, u + 1.5 * s, y + j * .5, d + t * .6, .038, c); },
  bed(k, u, y, d, r) { const c = k.of([WHITE, ...CON]), w = 2 + k.r() * 1.4; for (const s of [-1, 1]) { k.box(u, y + .06, d + s * .8, w * 2, .24, .12, c, M.concrete, 0, .7).box(u + s * w, y + .06, d, .12, .24, 1.6, c, M.concrete, 0, .7); } k.box(u, y + .04, d, w * 2 - .1, .14, 1.5, hx(0x4a3a2a), M.plain, .97); for (let i = 0; i < w * 5; i++) { const s = .4 + k.r() * .4; k.hang(k.r() < .5 ? 11 : 12, u + (k.r() - .5) * w * 1.8, y + .1 + s * .4, d + (k.r() - .5) * 1.2, s, s, LEAF, .05, k.r() * 3); } r(u, d, .7); },
};
const PICK = ['lines', 'lines', 'carpet', 'table', 'table', 'bench', 'bench', 'swing', 'slide', 'frame', 'bed', 'bed'], ROOM = { lines: [3.1, 1], carpet: [1.6, .5], table: [1.6, 1.4], bench: [1.6, .5], swing: [2, 1.2], slide: [2.4, .6], frame: [1.5, .8], bed: [3.4, .9] };
export function yards(k, id, out) {
  if (!W.t || !W.tileEdges?.[id]?.length) return; const t0 = k.tri, x0 = W.X0 + id % W.TX * 200, z0 = W.Z0 + (id / W.TX | 0) * 200, posts = [], used = [];
  for (const w of k.walls) {
    const { h, e } = w, room = Math.min(w.free, w.clr); if (h.k !== 3 || e.gab || e.shop || e.l < 14 || room < 5.6 || !w.lv) continue; k.wall(h, e).seed(h.seed, e.j, 91);
    for (let u = 4 + k.r() * 4; u < e.l - 3; u += 7 + k.r() * 9) {
      const kind = PICK[k.r() * PICK.length | 0], [hw, hd] = ROOM[kind], d0 = 3.4 + hd, d1 = room - hd - .6; if (d1 < d0 || k.tri - t0 > 15000 || k.r() < .12) continue; const d = d0 + (d1 - d0) * k.r(), at = (a, b) => [e.a[0] + k.tx * a + k.nx * b, e.a[1] + k.tz * a + k.nz * b], [x, z] = at(u, d);
      // inside this tile, on level ground, off every street and path, not in a tree or on another thing
      if (x < x0 + 4 || z < z0 + 4 || x > x0 + 196 || z > z0 + 196 || used.some(q => Math.hypot(q[0] - x, q[1] - z) < 5.5)) continue; const ys = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => k.ground(u + a, d + b)), y = k.ground(u, d); if (Math.max(...ys) - Math.min(...ys) > .55) continue;
      const n = nearest(x, z, 12, q => !q.tu && q.c < 15); if (n && n.d < n.e.w / 2 + Math.max(hw, hd) + .5) continue; let tree = false; for (let i = W.tFirst[id]; i < W.tFirst[id + 1] && !tree; i++) tree = Math.hypot(W.t.x[i] - x, W.t.z[i] - z) < Math.hypot(hw, hd) + .5; if (tree) continue;
      used.push([x, z, k.nx, k.nz, kind]); YARD[kind](k, u, y, d, (a, b, r) => { const p = at(a, b); posts.push([p[0], p[1], r]); });
    }
  }
  if (!out.yardPosts) { out.yardPosts = 1; out.yard = used; (out.posts ||= []).push(...posts, ...(k.stops || [])); }
}

// ---------- a yard of made-up houses, for tools/look.mjs ----------
// p.houses: [x, z, width, depth, height, kind, seed, wall colour, turn]; p.road: one street as [x, z, x, z …]
export async function lab({ scene, tex, T: T3, p }) {
  const { Buildings, facade } = await import('../buildings.js'), mod = await import('./modern.js'), L = p.houses, n = L.length, f = i => Float32Array.from(L, h => h[i] || 0), B = W.b = { n, x: f(0), z: f(1), w: f(2), d: f(3), h: f(4), a: f(8), mh: new Float32Array(n), y: new Float32Array(n), kind: Uint8Array.from(L, h => h[5]), seed: Uint16Array.from(L, h => h[6]), fill: new Float32Array(n).fill(1), col: Int32Array.from(L, h => h[7] ? parseInt(h[7], 16) : -1), roof: new Int32Array(n).fill(-1), nv: new Uint8Array(n).fill(4) };
  Object.assign(W, { bFirst: [0, n], TX: 1, TZ: 1, X0: -100, Z0: -100, h: () => 0, tileEdges: [p.road ? [{ i: 0, k: p.road.length / 2, w: 8, c: 5, P: p.road, S: p.road.map((_, i) => i * 50), L: 100, n: 0 }] : []], city: { shops: p.shops || [] }, names: [] });
  W.outline = i => { const c = Math.cos(B.a[i]), s = Math.sin(B.a[i]); return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(q => [B.x[i] + c * q[0] * B.w[i] / 2 - s * q[1] * B.d[i] / 2, B.z[i] + s * q[0] * B.w[i] / 2 + c * q[1] * B.d[i] / 2]); };
  init(tex); await ready; const b = Object.create(Buildings.prototype); b.near = facade(tex, false); b.shops = new Map([[0, p.shops || []]]); const job = b.tile(0, null, false); let out = job; if (job.next) for (let q; !(q = job.next()).done || !(out = q.value);); if (out.mesh) scene.add(out.mesh);
  if (!p.bare) for (let i = 0, N = p.runs || 6; i < N; i++) { const t = performance.now(), g = new T3.Group(); tile(0, g, out); mod.tile(0, g, out); const ms = performance.now() - t, k = out.blocks; if (i === N - 1) { scene.add(g); console.warn('build ms', ms.toFixed(1), 'tris', k.tri, 'planned', k.sum | 0, 'parts', k.n.join(' '), 'walls', k.walls.map(w => w.h.k + '' + w.lv).join(' ')); if (p.cost) { const q = {}; for (const w of k.walls) { const c = q[w.h.k + '/' + w.lv + (w.e.gab ? 'g' : '')] ||= [0, 0]; c[0] += w.c; c[1] += w.t; } console.warn('planned, real', JSON.stringify(q)); } } }
}
