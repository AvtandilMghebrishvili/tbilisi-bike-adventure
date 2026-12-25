import { cover, PATIENT, lattice, latticeGLSL } from './textures.js';
import * as T from '../lib/three.module.js';
import { W, TS, nearest } from './world.js';
import { shared } from './sky.js';
import { DETAIL } from './detail/index.js';
import { gridVert, gridFrag, styleData, dress, grid, place, hash } from './grid.js';
import { OWN, SCALE } from './textures.js';
import * as cull from './cull.js';
import { form, farColor } from './detail/roofs.js';

const C = h => new T.Color(h), PAL = {
  0: [0xe0d4bc, 0xd2c2a2, 0xcdbd9f, 0xe6dcc8, 0xcf9f7e, 0xd9bc9c, 0xdccbb6, 0xd2cabb, 0xc6bca8], 1: [0xe6cb9c, 0xdfb48e, 0xeadcb8, 0xe2ddcc, 0xd9a88a, 0xe8d5b0, 0xcfd0b6, 0xc98a6c, 0xefe6d0, 0xd8bb8e, 0xdcd6c4],
  2: [0xe8dabb, 0xdfcca6, 0xeee4cb, 0xddc49c, 0xe8d3b4, 0xd8c4a2], 3: [0xb8b2a6, 0xaaa59b, 0xc2b8a4, 0xb3a792, 0xa8a49c, 0xc4bcae, 0xb99f86], 4: [0xcfc8bb, 0xb9bcbd, 0xd8cdb9, 0xb9b3a8, 0x9a9d9e, 0xc6b49c],
  5: [0x9a9488, 0x8a8178, 0xa39b8c, 0x7e7a74, 0x94765f], 6: [0xc9b48c, 0xbfa67d, 0xd2c19d, 0xb99d78], 7: [0xdcd2be, 0xcfc7b6, 0xe6dcc6, 0xc8c0b0, 0xdcc8ac], 8: [0xd0c4a8] };
for (const k in PAL) PAL[k] = PAL[k].map(C);
const ROOF = { tile: [0xa0604a, 0x94573f, 0xac7052].map(C), tin: [0x7d5a4c, 0x7a837e, 0x8d8b85, 0x8a4f40, 0x6b7671].map(C), flat: [0x7c7871, 0x6d6964, 0x8d877f, 0x625f5c, 0x99968f].map(C) };
const LOW = { 0: 1, 1: 1, 5: 1 };
// Map colours such as pure red or white are notes, not paint: pull them towards what weathered paint looks like
const tame = (h, s = .55) => { const c = C(h), o = c.getHSL({}); const cold = o.h > .33 && o.h < .85; return c.setHSL(o.h, Math.min(o.s * s * (cold ? .4 : .85), cold ? .14 : .38), Math.min(.82, Math.max(.42, o.l * .7 + .22))); };
const tameRoof = h => { const c = C(h), o = c.getHSL({}); return c.setHSL(o.h, Math.min(o.s * .6, .4), Math.min(.6, Math.max(.24, o.l * .6 + .12))); };
const SEEN = 1 << 24; // set by real() in world.js: this colour was read off a street photograph and is shown as it is
const wallOf = (k, seed, col) => { if (col & SEEN && col > 0) return C(col & 0xffffff).multiplyScalar(.9 + .1 * hash(seed, 1, 5)); const c = col >= 0 ? tame(col) : PAL[k][seed % PAL[k].length].clone(), l = .82 + .16 * hash(seed, 1, 5); return c.multiplyScalar(l); };   // weathered paint is darker than a paint chart
const roofOf = (rk, seed, col) => { if (col >= 0) return tameRoof(col); const p = rk === 21 ? ROOF.tile : rk === 22 ? ROOF.tin : ROOF.flat; return p[(seed >> 4) % p.length]; };
const roofK = (k, s) => k === 1 ? (s % 3 ? 21 : 22) : k === 0 ? (s % 5 < 2 ? 21 : 22) : k === 5 ? (s % 3 ? 22 : 20) : k === 2 ? (s % 2 ? 22 : 20) : k === 6 ? 22 : 20;
export const wallColor = i => wallOf(W.b.kind[i], W.b.seed[i], W.b.col[i]);
export const roofKind = i => roofK(W.b.kind[i], W.b.seed[i]);
const PAR = .7, flatTop = k => k !== 5 && k !== 6;

/* One material draws every wall, window and roof in the city.
   near: aF metres along and up the wall; aI kind (20+ roofs), seed, length, height; aG ground at both ends, edge number + 16×bits, door bay + 1 + 64×repeat.
   far: an instanced box per house, iA place and size, iB turn, top, bottom, ground, iC kind + 32×top form, seed, colour, roof kind, iD roof colour.
   Openings come from grid.js, the same rules the detail modules use. Wall space: x to the right, y up, z out. */

// h2 of the shader at whole numbers
const lat2 = (x, y) => { const f = v => v - Math.floor(v); let a = f(x * .1031), b = f(y * .1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return f((a + b) * c); };
const wallGLSL = `
precision highp sampler2DArray;
varying vec2 vF; varying vec3 vW; flat varying vec4 vI,vA,vB,vC,vG; flat varying vec3 vTint;
uniform sampler2DArray uTex,uNor; uniform sampler2D uRooms; uniform float uNight,uTime;
vec3 gE,gN,gT,gB,gV,gRefl; float gRo,gMet,gAO,gGl,gF0,gOcc;
${gridFrag}
const vec3 OWN[16]=vec3[16](${OWN.map(c => `vec3(${c.map(v => v.toFixed(3)).join(',')})`).join(',')});
const float SC[16]=float[16](${SCALE.map(v => v.toFixed(3)).join(',')});
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
${latticeGLSL('uNoise')}
// exact share of a pixel w wide that lies within h of c: edges stay calm at any distance
float cov(float x,float c,float h,float w){ return clamp((min(c+h,x+.5*w)-max(c-h,x-.5*w))/w,0.,1.); }
float bx(vec2 q,vec2 c,vec2 h,vec2 w){ return cov(q.x,c.x,h.x,w.x)*cov(q.y,c.y,h.y,w.y); }
vec2 gx,gy,pw;
vec3 tx(float l,vec2 q,float s){ return textureGrad(uTex,vec3(q*s,l),gx*s,gy*s).rgb*2.5; }
vec4 tn(float l,vec2 q,float s){ vec4 n=textureGrad(uNor,vec3(q*s,l),gx*s,gy*s); return vec4(n.xy*2.-1.,n.z,n.w); }
vec4 pic(vec2 cell,vec2 uv,float lod){ uv=clamp(uv,.012,.988); return textureLod(uRooms,vec2((cell.x+uv.x)*.25,1.-(cell.y+1.-uv.y)*.25),lod); }
vec3 dayLight(){
  #if NUM_HEMI_LIGHTS > 0
    return hemisphereLights[0].skyColor;
  #else
    return vec3(.3);
  #endif
}
vec3 sunDir(){
  #if NUM_DIR_LIGHTS > 0
    return directionalLights[0].direction;
  #else
    return vec3(0.,1.,0.);
  #endif
}
// Shelves in a shop: boards, and things of different width, height and colour on them
vec3 goods(vec2 h,float r,float px){ float row=floor(h.y/.42), y=fract(h.y/.42), sh=h2(vec2(row,floor(r*97.))), wd=mix(.06,.42,fract(sh*3.+r*7.)), i=floor(h.x/wd), n=h2(vec2(i,row+floor(r*53.))), n4=fract(n*17.3); float ty=fract(sh*7.); vec3 a=mix(mix(vec3(.46,.20,.10),vec3(.62,.55,.42),step(.4,n4)),mix(vec3(.10,.17,.20),vec3(.16,.22,.10),step(.5,ty)),step(.7,n4)); a=mix(a,vec3(.5,.47,.42),.55*step(.45,fract(r*5.3))); a*=.55+.6*n;
  float top=mix(.55,.82,ty)+.12*(n4-.5), x=abs(fract(h.x/wd)-.5), it=smoothstep(.47,.42,x)*step(y,top)*step(.07,y)*step(.08+.4*fract(r*7.7),fract(n*41.)); a*=.65+.5*smoothstep(.45,.0,x); vec3 back=vec3(.13,.095,.065)*(.5+.7*(1.-y)), bd=vec3(.34,.24,.15); vec3 c=mix(back,a,it); c=mix(c,bd,step(y,.07)); return mix(c,vec3(.22,.17,.12),smoothstep(.02,.09,px)); }
// A room behind the glass: q from its lower left corner, d the ray (d.z=1 goes one metre in)
vec3 room(vec2 q,vec2 S,float D,vec3 d,float r,float r2,int kind,vec3 lamp,vec3 day,float px){
  d.xy+=step(abs(d.xy),vec2(1e-4))*1e-4; vec2 t2=(step(0.,d.xy)*S-q)/d.xy; float t=min(min(t2.x,t2.y),D); vec3 h=vec3(q+d.xy*t,t), a; float hu=fract(r*17.3), sh=1.;
  vec3 paper=mix(mix(vec3(.62,.55,.44),vec3(.50,.55,.50),step(.4,hu)),mix(vec3(.66,.62,.56),vec3(.55,.40,.33),step(.85,hu)),step(.6,hu)); if(kind==5) paper=vec3(.62,.62,.6);
  vec3 g3=vec3(0.); if(t>=D){ a=paper; if(kind==6&&h.y<2.25) g3=vec3(h.xy,1.); }
  else if(t2.x<t2.y){ a=paper*.86; if(kind==6&&h.y<2.25&&h.z>.7) g3=vec3(h.zy,1.3); }
  else if(d.y>0.){ a=vec3(.8,.79,.76); if(kind>=5){ vec2 c=abs(fract(h.xz*vec2(.55,.42))-.5); sh=1.+3.*step(max(c.x,c.y*.5),.12)*step(.01,lamp.r); } }
  else a=mix(vec3(.30,.18,.10),vec3(.40,.27,.17),h2(vec2(floor(h.x*7.),floor(r*50.))))*(kind>=5?1.2:1.);
  if(g3.z>0.) a=goods(g3.xy,r+g3.z-1.,px); // one call: a compiler writes the function out at each
  float ld=clamp(log2(px*110.),0.,3.5);
  if(kind!=5){ float zf=D*(kind==6?.55:.86); vec2 P=q+d.xy*zf; float w=(P.x-S.x*.5)/2.8+.5; if(t>zf&&w>0.&&w<1.&&P.y<2.8&&P.y>0.){ float c=floor(fract(r2*29.7)*8.); vec4 f=pic(vec2(mod(c,4.),floor(c*.25)),vec2(w,P.y/2.8),ld); a=mix(a,f.rgb,f.a); if(f.a>.5) h=vec3(P,zf); } }
  else if(d.y<0.&&q.y+d.y*1.6<1.){ vec2 P=q+d.xy*2.2; float dk=step(P.y,.75+.35*step(.55,h2(vec2(floor(P.x*1.3),r*40.)))*step(abs(fract(P.x*1.3)-.5),.24)); if(t>2.2&&P.y>0.) a=mix(a,vec3(.16,.15,.145),dk); }
  float o=min(min(h.x,S.x-h.x),min(h.y,S.y-h.y)); a*=.72+.28*smoothstep(0.,.5,o);
  vec3 L=vec3(S.x*.5,S.y-.55,D*.45)-h; vec3 c=a*day*(.12+.9*exp(-h.z*.55))+a*lamp*sh*(kind>=5?1.15:1.5/(.55+dot(L,L)*.55));
  if(kind<5||kind==6){ float zl=D*.45; vec2 P=q+d.xy*zl-vec2(S.x*.5,S.y); if(t>zl&&abs(P.x)<.5&&P.y>-1.&&P.y<0.){ float g=step(.6,r2); vec4 f=pic(vec2(2.+g,2.),vec2(P.x+.5,P.y+1.),ld); vec3 e=f.rgb*(day*.4+lamp*.6)+lamp*(g>.5?1.6*step(P.y,-.72):3.*smoothstep(.55,.8,f.r)*smoothstep(.45,.7,f.b)); c=mix(c,e,f.a); } }
  return c; }
// What the glass mirrors at street level: the houses across the road, with their windows, not empty sky
float across(vec2 p,vec3 r,float far,vec3 day,vec3 sunc,out vec3 c){ if(r.z<.02){ c=day*.3; return .5; } vec2 h=p+r.xy/r.z*far; float hx=h.x/13.+floor(vC.y*.37), id=floor(hx), top=8.+11.*h2(vec2(id,3.)); vec2 g=vec2(h.x/2.7,h.y/3.2), f=fract(g); float win=smoothstep(.31,.19,abs(f.x-.5))*smoothstep(.37,.25,abs(f.y-.52))*.75;
  vec3 b=mix(vec3(.42,.36,.28),vec3(.34,.27,.22),h2(vec2(id,9.))); c=b*(day*.9+sunc*.10); c=mix(c,day*.12+vec3(1.,.66,.34)*uNight*.7*step(.62,h2(floor(g)+id)),win); if(h.y<0.) c=vec3(.16)*(day+sunc*.1); return smoothstep(top+.3,top-.3,h.y); }
void bevel(vec2 q,vec2 h,float w,float k){ vec2 e=abs(q)-h; if(e.x<=0.&&e.y<=0.){ if(-e.x<w) gN.x+=sign(q.x)*k; if(-e.y<w) gN.y+=sign(q.y)*k; } }
void roofs(inout vec3 c,float kd,float sd,float px){ vec2 p=vF; float n=vn(p*.23+sd*70.), n2=vn(p*1.3+sd*31.), fine=smoothstep(.45,.1,px); vec3 w=c; gN=vec3(0.,0.,1.); vec4 m=vec4(0.,0.,1.,.9);
  if(kd>22.5){ c=w*mix(vec3(1.),tx(0.,p,.5),.8)*(.86+.2*n2); gRo=.8; return; } // coping
  if(kd>21.5){ float s=.55, sx=fract(p.x/s)*s, rib=min(sx,s-sx); vec3 t=tx(5.,p,.37); c=w*mix(vec3(1.),t,.35)*(.86+.24*h2(vec2(floor(p.x/s),floor(p.y/2.1)+sd*9.))); float ru=smoothstep(.52,.80,n*.6+n2*.4+.12*sd); c=mix(c,vec3(.20,.085,.045)*(.6+.8*n2),ru*.8);
    float r=(1.-smoothstep(.018,.03+pw.x,rib))*fine; gN.x+=(sx<s*.5?1.:-1.)*r*.8; c*=1.-.35*(1.-smoothstep(.0,.05+pw.x,abs(rib-.04)))*fine; c*=1.-.3*(1.-smoothstep(.01,.03+pw.y,abs(fract(p.y/2.1+h2(vec2(floor(p.x/s),4.)))-.5)*2.1))*fine; gN.xy+=(n2-.5)*.10; gRo=mix(.42,.85,max(ru,.3)); gMet=.25*(1.-ru); return; }
  if(kd>20.5){ float s=SC[4]; vec3 t=tx(4.,p,s); if(px<.5) m=tn(4.,p,s); c=mix(w,OWN[4],.35)*t*(.66+.5*n); c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),.22); float mo=smoothstep(.62,.85,n*.5+n2*.5); c=mix(c,vec3(.12,.12,.07)*(.6+t.r*.5),mo*.55); gN.xy+=m.xy*1.5; gRo=.88; gAO*=mix(1.,m.z,.8); return; }
  // flat: felt strips, gravel or silver paint, old patches, puddle marks
  float v=fract(sd*7.7); bool gr=v>.72, si=v<.2; vec3 t=gr?tx(15.,p,.55):tx(14.,p,.1); if(px<.35){ m=gr?tn(15.,p,.55):tn(14.,p,.1); gN.xy+=m.xy*(gr?1.:.6); gAO*=mix(1.,m.z,.6); }
  c=w*mix(vec3(1.),t,gr?.75:.5)*(si?1.35:gr?1.05:.8); vec2 q=p*mat2(.96,.28,-.28,.96); if(!gr){ float s=abs(fract(q.x)-.5); float e=smoothstep(.485-pw.x,.495,s)*fine; c*=1.-.4*e; c*=.93+.13*h2(vec2(floor(q.x),floor(q.y/8.))); vec2 g=floor(q/3.7); if(h2(g+sd*50.)>.8){ vec2 f=abs(fract(q/3.7)-.5); float pa=step(f.x,.2+.2*h2(g))*step(f.y,.14+.2*h2(g+5.)); c=mix(c,c*(.6+.7*h2(g+9.)),pa); } }
  float pu=smoothstep(.60,.72,n*.75+n2*.25); c*=1.-.35*pu; c=mix(c,vec3(.23,.21,.17)*c/max(dot(c,vec3(.333)),.02)*dot(c,vec3(.333))*3.2,.25*smoothstep(.55,.4,n)); gRo=mix(.9,.55,pu*(gr?.3:1.)); }
void walls(inout vec3 col,float sd,float px){
  float L=max(vI.z,.3), H=vI.w; vec2 p=vF; int st=int(vC.x+.5), k=st/4, es=int(vC.y+.5), bits=int(vC.z+.5); vec4 s1=sty(st,1),s2=sty(st,2),s3=sty(st,3),s4=sty(st,4);
  float hg=p.y-mix(vG.x,vG.y,clamp(p.x/L,0.,1.)), b=vA.y, fh=vA.z, lay=s2.x, hv=h2(vec2(vC.y,3.7)); bool shop=(bits&1)!=0, gab=(bits&2)!=0;
  vec3 frame=pow(s3.rgb,vec3(2.2)), day=dayLight()*1.05, sunc=vec3(0.);
  #if NUM_DIR_LIGHTS > 0
    sunc=directionalLights[0].color;
  #endif
  // ---- the wall itself
  float own=s2.y, sc=SC[int(lay)]; if(gab&&(k==1||k==0)&&hv>.45){ lay=hv>.75?7.:1.; own=.85; sc=SC[int(lay)]; } // blind side walls were left as bare brick
  vec2 wp=p+vec2(hv*9.,hv*5.); vec3 ow=OWN[int(lay)]; if(lay==1.||lay==7.) ow=mix(ow,vec3(.40,.27,.18),.45)*1.12; else if(lay==9.||lay==3.) ow*=1.18; vec3 tint=mix(col,ow*(.88+.28*hv),own); vec4 m=vec4(0.,0.,1.,.9); float n1=vn(vec2(vW.x+vW.z,vW.y)*.16+hv*20.), n2=vn(p*vec2(.9,.7)+hv*37.), n3=.5, fine=smoothstep(.40,.08,px), mid=smoothstep(1.6,.5,px);
  vec3 w=tint; float light=k==4&&s3.w>3.5?.3:1.; if(px<1.8){ vec3 t=tx(lay,wp,sc); if(lay==6.) t=mix(vec3(1.),mix(vec3(dot(t,vec3(.333))),t,.5),hv>.6?.6:.22); if(lay==2.) t=mix(vec3(dot(t,vec3(.333))),t,.25)*1.15; w*=mix(vec3(1.),t,(lay<.5||lay>10.5&&lay<11.5?.8:1.)*mid*light); } if(px<.4){ m=tn(lay,wp,sc); m.xy*=fine; n3=vn(p*vec2(7.,5.)+hv*11.); }
  w*=.87+.26*n1; w*=1.+(n2-.5)*.16*mid; gN=vec3(m.xy*1.15,1.); gRo=mix(.92,m.w,fine*.8); gAO=mix(1.,m.z,fine*.8);
  bool plas=lay<.5||lay==6.||lay==11.; if(plas&&k!=4&&mid>0.){ // repairs in another plaster, and places where it fell off the bricks
    float a=vn(p*.42+hv*61.)*.72+vn(p*1.7+hv*23.)*.2+n3*.08; float pa=smoothstep(.70,.705+px*.3,a+.05*hv); w=mix(w,dot(w,vec3(.333))*vec3(1.07,1.01,.94)*1.1,pa*.7*mid);
    if(k<2&&hv>.74){ float f=vn(p*vec2(.5,.6)+hv*83.)*.62+vn(p*2.6+hv*7.)*.26+n3*.12+.16*smoothstep(1.6,.1,hg)-.05; float br=smoothstep(.70,.715+px*.2,f), ri=smoothstep(.64,.70,f)*(1.-br); if(br>0.){ vec3 bt=OWN[7]*tx(7.,wp,SC[7])*.9; if(px<.3){ vec4 bm=tn(7.,wp,SC[7]); gN=mix(gN,vec3(bm.xy*1.4,1.),br); gAO=mix(gAO,bm.z*.8,br); } w=mix(w,bt,br*mid); } w*=1.-.22*ri*fine; gN.y-=ri*.35*fine; } }
  Open o=opening(p,L,H,vA,vB,vC,vG,s1,s3,s4); vec2 q=p-o.c; int bi=int(clamp(floor(p.x/b),0.,vA.x-1.)), fi=int(floor(p.y/fh)); vec2 cq=vec2(p.x-(float(bi)+.5)*b,p.y-(float(fi)+.5)*fh);
  if(k==3&&lay==2.){ // concrete panels, each cast a little differently, black mastic in the joints
    w*=.90+.2*h2(vec2(float(bi),float(fi))+hv*9.); vec2 e=vec2(b,fh)*.5-abs(cq); vec2 jw=pw*1.8+.006; /* wider than a pixel, or a far joint breaks up into dashes */ float j=max(cov(e.x,0.,.02,jw.x),cov(e.y,0.,.02,jw.y)), hal=max(smoothstep(.10+pw.x,.02,e.x),smoothstep(.10+pw.y,.02,e.y)); w=mix(w*(1.-.14*hal*mid),vec3(.075,.07,.065),j*.8); gN.xy+=sign(cq)*step(e,vec2(.045))*.5*fine; }
  // ---- string courses, cornice, pilasters, foot
  float top=H, cor=s2.w, rel=0.;
  if(cor>.5&&!gab){ float c1=cov(p.y,top-.14,.14,pw.y), c2=cor>1.5?cov(p.y,top-.42,.10,pw.y):0.; rel=max(c1,c2); vec3 tr=mix(col,vec3(.62,.58,.5),.45)*(.9+.2*n2); w=mix(w,tr,rel*.85); gN.y+=(cov(p.y,top-.02,.03,pw.y)-cov(p.y,top-.27,.03,pw.y)+cov(p.y,top-.33,.03,pw.y)-cov(p.y,top-.51,.03,pw.y))*.7; w*=1.-.38*smoothstep(top-1.05,top-.52,p.y)*step(p.y,top-.5);
    if(cor>1.5&&fi>=1){ float y=p.y-float(fi)*fh; float s=cov(y,0.,.10,pw.y); w=mix(w,tr,s*.8); gN.y+=(cov(y,.08,.025,pw.y))*.7; w*=1.-.28*smoothstep(fh-.45,fh-.1,y)*step(y,fh-.1)*step(1.5,float(fi)+1.); }
    if(cor>2.5&&p.y>fh+.1&&p.y<top-.5){ float e=b*.5-abs(cq.x), pi=cov(e,0.,.2,pw.x); w=mix(w,tr,pi*.6); gN.x-=sign(cq.x)*cov(e,.2,.02,pw.x)*.8; w*=1.-.2*smoothstep(.34,.2,e)*(1.-pi); }
    if(cor>2.5&&p.y<fh-.1&&p.y>.6){ float r=.5*(abs(fract(p.y/.46)-.5))*.92, j=cov(r,0.,.02,pw.y); w*=1.-.45*j; gN.y+=sign(fract(p.y/.46)-.5)*cov(r,.03,.02,pw.y)*.7; } }
  float so=k==0||k==5?.35:k==2?.75:.55; if(k!=4&&k!=6&&!shop&&hg<so+.1){ float s=cov(hg,0.,so,pw.y); w=mix(w,mix(vec3(.30,.285,.26),w*.6,.35)*(.85+.3*n3),s*.85); gN=mix(gN,vec3(0.,0.,1.),s*.75); gN.y+=cov(hg,so,.02,pw.y)*.8; }
  // ---- weather: soot under the eaves, streaks below sills, damp and splashes at the foot, rust below brackets
  if(k!=4||s3.w<3.5){ float str=vn(vec2(p.x*5.+hv*50.,p.y*.18)), st2=vn(vec2(p.x*17.,p.y*.35+hv*9.)); w*=1.-.30*smoothstep(.35,.85,str)*smoothstep(H-3.2,H-.2,p.y)*(1.-rel); w*=1.-.16*smoothstep(.55,.95,str*.6+st2*.4)*mid;
    float da=smoothstep(1.15+.9*n2,.0,hg+.4*(n3-.5)); w*=1.-.40*da; w=mix(w,w*vec3(.92,1.,.84),da*.7); gAO*=.62+.38*smoothstep(-.02,.45,hg);
    if(o.t>0&&o.t<5){ float y=-q.y-o.h.y; if(y>0.&&y<1.9){ float e=smoothstep(o.h.x+.16,o.h.x-.12,abs(q.x)); w*=1.-.42*e*smoothstep(1.9,.05,y)*smoothstep(.25,.75,st2*.6+str*.4)*mid; if(o.r>.80&&k!=2&&k!=6){ float ru=smoothstep(.05,.01,abs(q.x-o.h.x*.55))+smoothstep(.05,.01,abs(q.x-o.h.x*.05)); w=mix(w,w*vec3(1.,.62,.38),ru*smoothstep(1.7,.1,y)*step(.08,y)*.75*fine); } } } }
  if(!shop&&k!=6&&k!=2&&hg>.3&&hg<2.2&&L>4.&&px<.12){ float gi=floor(p.x/3.6), gh=hs(int(gi),4242,es); if(gh<.14){ vec2 g=vec2(fract(p.x/3.6)*3.6-.6,hg-.45)/vec2(2.2,1.5); if(g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.){ float a=pic(vec2(floor(gh*28.),3.),g,clamp(log2(px*170.),0.,4.)).a; vec3 gc=gh<.05?vec3(.02,.02,.03):gh<.09?vec3(.05,.10,.35):vec3(.42,.05,.05); w=mix(w,gc,a*.82); } } }
  vec3 wall0=w; col=w; float foot=exp(-max(hg,0.)*.42); vec3 street=vec3(1.,.63,.30)*uNight*foot*(.55+.45*sin((vW.x+vW.z)*.21+vW.z*.07)); gE+=w*street*.08;     // the rest comes from glow.js
 
  if(p.y>H||o.t==0&&px<b*.4) return;
  // ---- openings
  float cw=o.h.x*2., ar=1., pt=px/max(min(b,fh),.5), avg=smoothstep(.45,1.15,pt), fw=smoothstep(.16,.045,px); // fw: full windows with rooms
  float litp=(o.t==6?.92:k==4&&s3.w>3.5?.40:k==5?.08:k==6?.25:.46)*smoothstep(.1,.7,uNight), lh=fract(o.r*7.13+o.r2*3.1); bool lit=lh<litp; vec3 lamp=(o.r2>.86?vec3(.62,.76,1.)*.8:o.r2>.6?vec3(1.,.72,.42):o.r2>.12?vec3(1.,.55,.22):vec3(1.,.38,.12)*.8)*(.55+.9*fract(o.r2*9.7))*(lit?1.:0.)*(.25+.75*uNight); if(o.t==6) lamp=mix(vec3(1.,.70,.40),vec3(1.,.90,.76),step(.5,o.r))*(.34+.62*uNight);
  vec3 dv=vec3(dot(gV,gT),dot(gV,gB),0.); dv.z=max(sqrt(max(0.,1.-dot(dv.xy,dv.xy))),.07);
  if(avg>0.){ // too far for single windows: their mean, and at night one bright point for each few of them
    float on=(p.y>vG.x+.4?1.:0.)*(gab?.15:1.)*(L<1.9?0.:1.), sh=min(4.*vB.x*vB.y/(b*fh),.85)*on; vec3 a=mix(w,mix(vec3(.04,.045,.05),frame,.2)+day*.03,sh); float lv=exp2(ceil(log2(max(pt*1.5,1.)))); vec2 id=floor(p/(vec2(b,fh)*lv)); vec2 f=fract(p/(vec2(b,fh)*lv))-.5; float z=h2(id+floor(vC.y*.13)+lv), dotp=smoothstep(.40,.12,length(f)); vec3 e=(fract(z*31.)>.85?vec3(.8,.85,1.):vec3(1.,.52,.20))*1.7*step(z,.36*smoothstep(.1,.7,uNight))*on*dotp*(.5+1.2*fract(z*77.))*uNight*1.2;
    col=mix(col,a,avg); gE+=e*avg; if(avg>=1.) { gRo=mix(gRo,.45,sh*.5); return; } }
  if(o.t==0) return;
  if(o.arch>.01){ float x=clamp(q.x/o.h.x,-1.,1.), yt=o.h.y-o.arch*(1.-sqrt(1.-x*x)); ar=clamp((yt-q.y)/pw.y+.5,0.,1.); }
  float hole=bx(q,vec2(0.),o.h,pw)*ar*(1.-avg), keep=1.-avg; vec3 V=dv;
  // trim and sill stand out from the wall
  if(s2.z>.5&&(o.t==1||o.t==7)&&hole<1.){ float tw=s2.z>1.5?.19:.10; vec2 hh=o.h+tw; float tm=bx(q,vec2(0.),hh,pw)*(1.-hole)*keep; vec3 tc=s2.z>1.5?mix(tint,vec3(.60,.55,.47),.55):min(tint*1.18+.05,vec3(.8)); tc*=.85+.25*n2; col=mix(col,tc,tm*.92); vec2 e=hh-abs(q); gN.xy+=sign(q)*(1.-smoothstep(vec2(.0),vec2(.03),e))*tm*.9*fine; float un=cov(q.y,-hh.y-.10,.10,pw.y)*cov(q.x,0.,hh.x,pw.x); col*=1.-.4*un*keep; float sd2=cov(q.x,0.,hh.x+.06,pw.x)*cov(q.y,0.,hh.y+.04,pw.y)*(1.-bx(q,vec2(0.),hh,pw)); col*=1.-.22*sd2*keep;
    if(s2.z>1.5&&o.t==1){ float hd=bx(q,vec2(0.,hh.y+.11),vec2(hh.x+.10,.08),pw); col=mix(col,tc*1.05,hd*keep); gN.y+=cov(q.y,hh.y+.17,.025,pw.y)*hd*.8; col*=1.-.45*bx(q,vec2(0.,hh.y+.0),vec2(hh.x+.08,.035),pw)*keep; } }
  if(o.t==1||o.t==4){ vec2 sq=q+vec2(0.,o.h.y+.035); float si=bx(sq,vec2(0.),vec2(o.h.x+.09,.035),pw)*keep; vec3 sic=k==3||k==0?vec3(.42,.42,.41):mix(tint,vec3(.6,.56,.5),.6); col=mix(col,sic*(.8+.3*n3),si); gN=mix(gN,vec3(0.,.75,.65),si*fine); col*=1.-.5*bx(sq,vec2(0.,-.10),vec2(o.h.x+.07,.065),pw)*keep; }
  if((bits&4)!=0&&fi>=1&&p.y<H-.1){ // glazed gallery: the whole storey is painted boards on posts
    vec3 wc=frame*(.75+.35*n2)*mix(vec3(1.),tx(13.,p.yx,.6),.6); float pl=cov(abs(fract(p.x*5.5)-.5),.5,.05,pw.x*5.5)*fine; wc*=1.-.5*pl; float y=p.y-float(fi)*fh; col=mix(col,wc,keep); wall0=wc; gN=vec3(0.,0.,1.); gN.y+=(cov(y,.90,.03,pw.y)-cov(y,.12,.03,pw.y))*.7*fine; col*=1.-.35*cov(y,.80,.05,pw.y)*keep; col*=1.-.35*smoothstep(.25,.0,y)*keep; }
  if(o.t==3){ // closed-in balcony: everybody clad the parapet with something else
    float y=p.y-float(fi)*fh, y0=o.c.y-o.h.y-float(fi)*fh; float pa=cov(y,y0*.5,y0*.5,pw.y)*cov(cq.x,0.,b*.47,pw.x)*keep; float c=fract(o.r*23.); vec3 pc=c<.25?vec3(.42,.44,.44):c<.45?vec3(.46,.36,.24):c<.6?vec3(.22,.30,.34):c<.75?vec3(.33,.20,.12):wall0*1.05; pc*=1.-.25*cov(fract(cq.x*5.)-.5,0.,.05,pw.x*5.)*fine; col=mix(col,pc*(.8+.3*n2),pa*(k==4?0.:1.)); gN.xy*=1.-pa*.7; }
  if(hole<=0.) return;
  // step into the reveal
  float rec=o.t==2?1.15:o.t==4?.05:o.t==6?.12:o.t==7?.2:o.t==8?.12:s1.z; if(o.t==3) rec=.06; vec2 off=-V.xy/V.z*rec, q2=q+off*smoothstep(.5,.2,px); float glz=bx(q2,vec2(0.),o.h,pw); if(o.arch>.01){ float x=clamp(q2.x/o.h.x,-1.,1.), yt=o.h.y-o.arch*(1.-sqrt(1.-x*x)); glz*=clamp((yt-q2.y)/pw.y+.5,0.,1.); }
  vec2 tj=(sign(off)*o.h-q)/(off+sign(off)*1e-5+1e-6); bool side=tj.x<tj.y; float dz=clamp(min(tj.x,tj.y),0.,1.); vec3 jc=mix(wall0,tint,.6)*(1.-.45*dz)*(side?.92:off.y<0.?1.05:.7), jn=side?vec3(-sign(off.x),0.,.25):vec3(0.,-sign(off.y),.25);
  // does the sun reach the glass?
  vec3 sd3=sunDir(); vec3 s=vec3(dot(sd3,gT),dot(sd3,gB),dot(sd3,normalize(cross(gT,gB)))); float sun=1.; if(s.z>.02){ vec2 z=q2+s.xy/s.z*rec; vec2 e=o.h-abs(z); sun=smoothstep(-.02,.03,min(e.x,e.y)); } float shade=mix(.42,1.,sun)*(.80+.2*smoothstep(0.,.25,min(o.h.x-abs(q2.x),o.h.y-q2.y)));
  vec3 inner=vec3(0.), em=vec3(0.); vec3 iN=vec3(0.,0.,1.); float gl=1., ro=.6;
  if(o.t==7||o.t==8){ // doors
    vec2 h=o.h; float c=o.r; vec3 dc=o.t==8?(c<.3?vec3(.10,.17,.14):c<.55?vec3(.13,.17,.24):c<.8?vec3(.22,.22,.21):vec3(.26,.10,.06)):k==3?(c<.6?vec3(.10,.105,.11):vec3(.20,.12,.08)):(c<.35?vec3(.115,.055,.03):c<.5?vec3(.05,.09,.07):c<.62?vec3(.20,.03,.025):c<.8?vec3(.16,.09,.045):vec3(.06,.075,.095));
    vec3 t=o.t==8?tx(5.,p,.6):tx(13.,p.yx,.6); inner=dc*mix(vec3(1.),t,.45); gl=0.; float two=h.x>.6?1.:0.; vec2 l=vec2(two>.5?abs(q2.x)-h.x*.5:q2.x,q2.y); float lw=two>.5?h.x*.5:h.x; float ed=min(lw-abs(l.x),h.y-abs(l.y)); inner*=1.-.6*cov(ed,0.,.012,px);
    if(o.t==7){ float tl=h.y-.42; if(q2.y>tl&&h.y>1.12){ gl=bx(q2,vec2(0.,h.y-.2),vec2(h.x-.07,.15),pw); } else { float yy=q2.y+h.y, ph=(2.*h.y-.5)/3.; vec2 c2=vec2(0.,(floor((yy-.12)/ph)+.5)*ph+.12); vec2 ph2=vec2(lw-.10,ph*.5-.07); vec2 e=ph2-abs(vec2(l.x,yy-c2.y)); float g=min(e.x,e.y); iN.xy+=(e.x<e.y?vec2(sign(l.x),0.):vec2(0.,sign(yy-c2.y)))*(smoothstep(.05,.03,g)*step(0.,g))*-.7*fine; inner*=1.-.35*cov(g,0.,.01,px); inner*=1.+.5*bx(vec2(abs(l.x)-lw+.07,q2.y+.05),vec2(0.),vec2(.012,.09),pw); } }
    inner*=shade; }
  else if(o.t==2){ // open balcony: back wall with a door and a window in it
    inner=wall0*.95*shade; float dr=bx(q2,vec2(-o.h.x*.45,-.25),vec2(.38,o.h.y),pw), wi=bx(q2,vec2(o.h.x*.35,.12),vec2(.5,o.h.y*.55),pw); gl=max(dr,wi); inner=mix(inner,frame*.8*shade,max(bx(q2,vec2(-o.h.x*.45,-.25),vec2(.45,o.h.y),pw),bx(q2,vec2(o.h.x*.35,.12),vec2(.57,o.h.y*.55+.07),pw))); gl*=.9; }
  else { // frame and bars
    float f0=o.t==6?.05:o.t==5?.03:o.t==3?.045:.06, fr=1.-bx(q2,vec2(0.),o.h-f0,pw), bar=0.; float bs=s3.w; vec2 pane=vec2(0.);
    if(o.t==3){ float n=floor(o.h.x*2./.62+.5), g=(q2.x/(2.*o.h.x)+.5)*n; bar=cov((fract(g+.5)-.5)*2.*o.h.x/n,0.,.025,pw.x); bar=max(bar,o.r2>.5?cov(q2.y,o.h.y*.35,.022,pw.y):0.); pane.x=floor(g); if(o.r2>.35) frame=o.r2>.7?vec3(.62):vec3(.30,.22,.15); }
    else if(o.t==4){ float n=max(2.,floor(o.h.x*2./.5+.5)), g=(q2.x/(2.*o.h.x)+.5)*n; bar=max(cov((fract(g+.5)-.5)*2.*o.h.x/n,0.,.025,pw.x),max(cov(q2.y,o.h.y*.45,.028,pw.y),cov(q2.y,-o.h.y*.25,.015,pw.y))); pane=vec2(floor(g),step(o.h.y*.45,q2.y)); }
    else if(o.t==6){ if(o.door) bar=max(cov(abs(q2.x-o.h.x*.3),.5,.04,pw.x),(1.-step(.5,abs(q2.x-o.h.x*.3)))*cov(q2.y,o.h.y-.45,.035,pw.y)); else bar=cov(abs(q2.x),o.h.x*.34,.022,pw.x); bar=max(bar,cov(q2.y,-o.h.y+.16,.14,pw.y)); pane.x=floor(q2.x); }
    else if(o.t==5){ bar=cov(q2.y,-o.h.y+.75,.03,pw.y); if(q2.y<-o.h.y+.75) pane.y=5.; }
    else if(bs>2.5){ vec2 g=abs(fract(q2/vec2(.24,.32)+vec2(.5,.0))-.5)*vec2(.24,.32); bar=max(cov(.12-g.x,0.,.012,pw.x),cov(.16-g.y,0.,.012,pw.y)); }
    else if(bs>.5){ bool w3=o.h.x>.86; bar=w3?cov(abs(q2.x),o.h.x*.36,.035,pw.x):cov(q2.x,0.,.045,pw.x); pane.x=w3?floor(q2.x/(o.h.x*.72)+.5):step(0.,q2.x); if(bs>1.5){ float ty=o.h.y*.42; bar=max(bar,cov(q2.y,ty,.04,pw.y)); pane.y=step(ty,q2.y); } }
    float solid=max(fr,bar); if(solid>0.&&px<.05){ vec2 e=o.h-abs(q2); iN.xy-=sign(q2)*step(e,vec2(f0))*step(vec2(f0-.02),e)*.7; }
    gl=1.-solid; inner=frame*shade*(.85+.25*n3); ro=.5;
    // rooms, curtains, plants
    vec3 cr=vec3(.035,.04,.045)*day*3.+lamp*.30; if(o.t==5) cr=mix(cr,vec3(.03,.045,.055)*day*2.,.5);
    float ph=hs(bi*7+int(pane.x)+16,fi*3+int(pane.y),es); bool open_=o.t==1&&o.r2>.86&&pane.x<.5&&pane.y<.5&&px<.08&&uNight<.95;
    #ifndef FARWALLS // only seen from more than two tiles away: nobody looks into those rooms, and Direct3D compiles a third less
    if(fw>0.){ vec3 d=vec3(-V.xy/V.z,1.); int kd=o.t==5?5:o.t==6?6:1; float bot=o.t==6?-o.h.y-.2:float(fi)*fh-o.c.y; vec2 S=vec2(b,o.t==6?max(o.h.y*2.+.5,2.7):fh-.15); vec2 rq=vec2(q2.x+S.x*.5,q2.y-bot); float D=kd==6?4.5:kd==5?6.:3.2+1.5*o.r; rq=clamp(rq,vec2(.01),S-.01);
      vec3 rc=room(rq,S,D,d,o.r,o.r2,kd,lamp,day*(kd==6?1.1:.75),px);
      if(kd==1){ vec2 cp=q2+d.xy*.10; float ct=fract(o.r*41.7+.13), a=0., x=abs(cp.x)/o.h.x; vec3 cc=mix(vec3(.62,.58,.50),mix(vec3(.40,.16,.12),mix(vec3(.24,.32,.30),vec3(.56,.44,.26),step(.5,fract(ct*31.))),step(.3,fract(ct*17.))),step(.55,fract(ct*53.))); float fo=mix(.55,.5+.5*sin(cp.x*(26.+20.*o.r2)+3.*sin(cp.x*9.+o.r*9.)+1.7*sin(cp.x*23.+o.r*40.)),smoothstep(.09,.02,px)*.8), tr=.35;
        if(ct<.26) a=smoothstep(.02,-.02,.58+.08*sin(cp.y*2.)-x); else if(ct<.52){ a=.62+.25*fo; cc=vec3(.74,.73,.69); tr=.8; } else if(ct<.62){ a=smoothstep(-.01,.01,cp.y-o.h.y*(.7-1.2*fract(ct*91.))); cc=vec3(.60,.57,.48); fo=.6; tr=.55; } else if(ct<.72) a=1.; else if(ct<.80) { a=.8+.2*fo; cc=vec3(.72,.70,.64); a*=step(cp.y,o.h.y*.25)*1.; tr=.8; }
        vec3 cl=cc*(.45+.65*fo)*(day*.62*(.55+.45*sun)+sunc*.05*sun*step(.02,s.z)+lamp*tr*.75); rc=mix(rc,cl,clamp(a,0.,1.));
        if(ct>.86&&o.t==1){ vec2 P=vec2((cp.x-(o.r2-.5)*o.h.x)/.62+.5,(cp.y+o.h.y-.03)/.62); if(P.x>0.&&P.x<1.&&P.y>0.&&P.y<1.){ vec4 f=pic(vec2(step(.93,ct),2.),P,clamp(log2(px*420.),0.,4.)); rc=mix(rc,f.rgb*(day*.8+sunc*.10*sun+lamp*.35),f.a); } } }
      if(kd==5&&pane.y>4.) rc=vec3(.05,.065,.075)*day*2.;
      cr=mix(cr,rc,fw); }
    #endif
    // mirror picture: every pane leans a little differently
    vec3 gn=normalize(vec3((ph-.5)*.035+(vn(q2*1.6+ph*9.)-.5)*(k==4?.005:.012),(fract(ph*13.)-.5)*.03+(vn(q2*1.5+ph*5.)-.5)*(k==4?.005:.012),1.)); vec3 r=reflect(-V,gn), rc2; float hi=across(p,r,k==4?26.:13.,day*2.2,sunc,rc2); float f0g=o.t==5?.20:.085, F=f0g+(1.-f0g)*pow(1.-clamp(dot(V,gn),0.,1.),5.); if(open_){ gl*=1.; F*=.05; cr*=1.25; }
    F=min(F,.92); em=cr*(1.-F)*(o.t==5?vec3(.55,.68,.70):vec3(.93,.96,.95))+rc2*hi*F; gOcc=1.-hi*.97; if(open_) gOcc=.05; gF0=f0g; iN=mix(iN,gn,gl); }
  if(o.t==2||o.t==7){ em=vec3(.03,.035,.04)*day*2.+lamp*(o.t==2?.35:.2); gF0=.08; gOcc=.35; }
  float g=gl*glz*hole; vec3 ic=mix(jc,inner,glz); col=mix(col,ic,hole)*(1.-g); gE=mix(gE,em,g); vec3 nn=mix(jn,iN,glz); gN=normalize(mix(gN,nn,hole*mix(1.,.0,smoothstep(.1,.35,px)))); gRo=mix(gRo,mix(.9,mix(ro,.045,gl),glz),hole); gAO=mix(gAO,mix(1.-.35*dz,.92,glz),hole); gGl=g; if(g<.001) gOcc=1.; else gOcc=mix(1.,gOcc,g); }`;

// Far houses: the box's top is a hipped roof (flat for flat houses). Roof corners have normal.y = 2 and position.y 1 (eaves) or 2 (ridge).
const farGLSL = `float cs,sn; vec3 fN; vec2 fF; bool fR;
vec3 farHouse(vec3 q,vec3 n){ cs=cos(iB.x); sn=sin(iB.x); fR=n.y>1.5; float tf=floor(iC.x/32.); vec3 l;
  if(!fR){ float lo=iB.z-(iB.z<.5?5.:0.); l=vec3(q.x*iA.z,mix(lo,iB.y,q.y),q.z*iA.w); fN=n; fF=vec2(0.,l.y); }
  else { bool pit=tf>.5&&tf<1.5; bool turn=iA.w>iA.z; float e=pit?.9:0., w=(turn?iA.w:iA.z)+e, d=(turn?iA.z:iA.w)+e, rise=pit?iD.w:0., hip=min(w*.5-.05,d*.5); bool rg=q.y>1.5; l=vec3(rg?sign(q.x)*(w*.5-hip):q.x*w,iB.y-(pit?.1:0.)+(rg?rise:0.),rg?0.:q.z*d);
    bool end=abs(n.x)>.5; float run=end?hip:d*.5, sl=length(vec2(run,rise)); fN=end?vec3(n.x*rise/sl,run/sl,0.):vec3(0.,run/sl,n.z*rise/sl); fF=end?vec2(-n.x*l.z+d*.5,rg?sl:0.):vec2(n.z*l.x+w*.5,rg?sl:0.);
    if(turn){ l=vec3(-l.z,l.y,l.x); fN=vec3(-fN.z,fN.y,fN.x); } }
  fN=vec3(cs*fN.x-sn*fN.z,fN.y,sn*fN.x+cs*fN.z); vec3 t=vec3(iA.x+cs*l.x-sn*l.z,iB.w+l.y,iA.y+sn*l.x+cs*l.z); if(fR&&!(tf>.5&&tf<1.5)) fF=t.xz; if(!fR) fF.x=dot(l.xz,vec2(n.z,-n.x))+.5*(abs(n.x)>.5?iA.w:iA.z); return t; }`;
export function facade(tex, far) {
  const m = new T.MeshStandardMaterial({ vertexColors: !far, roughness: .9 }); m.shadowSide = T.FrontSide;
  const st = facade.st ||= Object.assign(new T.DataTexture(styleData(), 5, 32, T.RGBAFormat, T.FloatType), { needsUpdate: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, { uTex: { value: tex.wall }, uNor: { value: tex.wallN }, uRooms: { value: tex.rooms }, uNoise: facade.noise ||= { value: lattice(lat2) }, uS: { value: st } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${far ? `attribute vec4 iA,iB,iC,iD; vec3 lin(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); } vec3 unpackC(float f){ return vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.; } ${farGLSL}` : 'attribute vec2 aF; attribute vec4 aI,aG;'}
      varying vec2 vF; varying vec3 vW; flat varying vec4 vI,vA,vB,vC,vG; flat varying vec3 vTint; ${gridVert}`)
      .replace('#include <beginnormal_vertex>', far ? 'vec3 transformed=farHouse(position,normal); vec3 objectNormal=fN;' : '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', far ? `
        float tf=floor(iC.x/32.), kd=iC.x-32.*tf, H=iB.y-(tf<.5?${PAR}:0.); bool sx=abs(normal.x)>.5; float len=sx?iA.w:iA.z; vF=fF;
        int j=sx?(normal.x>0.?1:3):(normal.z>0.?0:2), seed=int(iC.y*65536.+.5), k=min(int(kd+.5),7); bool gab=len<15.&&len<.62*max(iA.z,iA.w)&&hs(seed,j,77)<GAB[k];
        vTint=fR?iD.rgb:lin(unpackC(iC.z)); vI=vec4(fR?iC.w:kd,iC.y,len,H); gridWall(k,seed,j,len,H,gab?2:0,vA,vB,vC); float g=iB.z>.5?iB.z:0.; vG=vec4(g,g,-1.,1000.); vW=transformed;` : `#include <begin_vertex>
        vF=aF; vW=position; vTint=vec3(1.); vI=aI; vA=vB=vC=vG=vec4(0.); if(aI.x<19.5){ int e=int(aG.z+.5), rp=int(aG.w+.5)/64; gridWall(int(aI.x+.5),int(aI.y*65536.+.5),e%16,aI.z,aI.w,e/16,vA,vB,vC); vG=vec4(aG.xy,float(int(aG.w+.5)%64)-1.,rp==0?1000.:float(rp)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${far ? '#define FARWALLS\n' : ''}${wallGLSL}`)
      .replace('#include <map_fragment>', `
      ${far ? 'diffuseColor.rgb=vTint;' : ''} gE=vec3(0.); gRefl=vec3(0.); gRo=.9; gMet=0.; gAO=1.; gGl=0.; gF0=.04; gOcc=1.; gN=vec3(0.,0.,1.);
      gx=dFdx(vF); gy=dFdy(vF); pw=max(vec2(length(vec2(gx.x,gy.x)),length(vec2(gx.y,gy.y))),1e-4);
      { vec3 N0=normalize(vNormal), U0=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); gV=normalize(vViewPosition); float ud=dot(U0,N0); if(vI.x>19.5&&abs(ud)>.995){ gT=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz); gB=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz); } else { gB=normalize(U0-N0*ud); gT=cross(gB,N0); } }
      #ifdef USE_COLOR
        diffuseColor.rgb*=vColor.rgb;
      #endif
      vec3 wcol=diffuseColor.rgb; float ppx=max(pw.x,pw.y); if(vI.x>19.5) roofs(wcol,vI.x,vI.y,ppx); else walls(wcol,vI.y,ppx); diffuseColor.rgb=clamp(wcol,0.,.92);`)
      .replace('#include <color_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMet;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(gT*gN.x+gB*gN.y+normal*max(gN.z,.05));')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColorBlended=mix(material.specularColorBlended,vec3(gF0),gGl);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gOcc*mix(gAO,1.,gGl);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;');
  };
  return m;
}

const pack = c => { const s = c.clone().convertLinearToSRGB(); return Math.round(s.r * 255) * 65536 + Math.round(s.g * 255) * 256 + Math.round(s.b * 255); };

// Streets where shop follows shop
const BUSY = new Map(), busy = n => { if (!n) return false; let v = BUSY.get(n); if (v === undefined) BUSY.set(n, v = /Aghmashenebeli Avenue|Marjanishvili (Street|Square)|Dedoflis Avenue|Akaki Tsereteli Avenue|Station Square|Ivane Javakhishvili Street|Pekini|Chavchavadze Avenue|Leselidze|Abkhazi Street/.test(W.names[n - 1][1])); return v; };
// Geometry of some houses. rec: { i, k, y, H, mh, seed, O outline, x, z, w, d, a, wc, rk, rc, pitched, lo, shops:[…] }
function* shell(list, mat, street) {
  const P = [], N = [], F = [], I4 = [], G4 = [], K = [], I = [], segs = [], signs = [], walls = [], houses = []; let v = 0; const ZG = [0, 0, 0, 0];
  const vert = (x, y, z, nx, ny, nz, u, w, info, g, c) => { P.push(x, y, z); N.push(nx, ny, nz); F.push(u, w); I4.push(info[0], info[1], info[2], info[3]); G4.push(g[0], g[1], g[2], g[3]); K.push(c.r, c.g, c.b); return v++; };
  const quad = () => { const b = v - 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (const h of list) {
    const { k, y, H, mh, seed, wc, rk, rc, pitched, lo } = h; let O = h.O; const m = O.length, sd = seed / 65536, par = !pitched && flatTop(k) ? PAR : 0, top = y + H + par, bot = mh > .5 ? y + mh : lo - 1.2;
    // same turn for every outline: u runs left to right for somebody outside
    let ar = 0; for (let j = 0; j < m; j++) { const a = O[j], b = O[(j + 1) % m]; ar += a[0] * b[1] - b[0] * a[1]; } if (ar > 0) O = O.slice().reverse();
    const E = O.map((a, j) => { const b = O[(j + 1) % m], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return { a, b, l, nx: -dz / l, nz: dx / l }; });
    const known = street && !h.flat ? W.real?.get(h.i) : null, told = known && (known.shop !== undefined || known.fronts), mine = told ? [] : h.shops || [], seen = !W.let || W.let.has(h.i) || mine.length; // no shopfront is invented where no map knows a shop
    if (told) { let on = []; if (known.fronts) on = known.fronts.map(([x, z]) => E.reduce((b, e) => { const t = Math.max(0, Math.min(1, ((x - e.a[0]) * (e.b[0] - e.a[0]) + (z - e.a[1]) * (e.b[1] - e.a[1])) / (e.l * e.l))), d = Math.hypot(e.a[0] + (e.b[0] - e.a[0]) * t - x, e.a[1] + (e.b[1] - e.a[1]) * t - z); return e.l > 3.6 && d < b.d ? { e, d } : b; }, { d: 40 }).e).filter(Boolean); else if (known.shop) on = E.filter(e => { if (e.l < 4) return false; const x = (e.a[0] + e.b[0]) / 2, z = (e.a[1] + e.b[1]) / 2, r = street(x + e.nx * 3, z + e.nz * 3, 27); return r && (r.d < 20 || r.d - r.e.w / 2 < 16) && r.e.c < 8 && (r.dx * e.nz - r.dz * e.nx) ** 2 > .6 && (r.x - x) * e.nx + (r.z - z) * e.nz > 0; }); for (const e of on) e.shop = 1; const S = h.shops || []; let q = 0; for (const e of on) { const n = Math.max(1, Math.floor(e.l / 6.5)); for (let j = 0; j < n && q < S.length; j++, q++) { const t = (j + .5) / n; signs.push({ x: e.a[0] + (e.b[0] - e.a[0]) * t, z: e.a[1] + (e.b[1] - e.a[1]) * t, y: y + 3.05, nx: e.nx, nz: e.nz, w: Math.min(e.l / n - .5, 6), t: S[q][2], s: seed + j * 7 + q }); } } }
    if (mine.length) { const cand = E.filter(e => e.l > 3.6).map(e => { const x = (e.a[0] + e.b[0]) / 2 + e.nx * 4, z = (e.a[1] + e.b[1]) / 2 + e.nz * 4, r = street(x, z); return { e, r, s: r ? r.d - Math.min(e.l, 20) * .25 : 99 }; }).filter(c => c.r && (c.r.dx * c.e.nz - c.r.dz * c.e.nx) ** 2 > .4).sort((a, b) => a.s - b.s); let q = 0; for (const c of cand) { if (q >= mine.length) break; c.e.shop = 1; const n = Math.max(1, Math.floor(c.e.l / 6.5)); for (let j = 0; j < n && q < mine.length; j++, q++) { const t = (j + .5) / n; signs.push({ x: c.e.a[0] + (c.e.b[0] - c.e.a[0]) * t, z: c.e.a[1] + (c.e.b[1] - c.e.a[1]) * t, y: y + 3.05, nx: c.e.nx, nz: c.e.nz, w: Math.min(c.e.l / n - .5, 6), t: mine[q][2], s: seed + j * 7 + q }); } } }
    // Ground floors at a street corner are let on both sides: the front goes round it, also where the map names no shop
    if (!told && street && !h.flat && seen && k < 3 && mh < .5 && H > 2.8 && W.b.w[h.i] < 60) for (let j = 0; j < m; j++) { let i = (j + 1) % m; if (E[i].l < 4) i = (i + 1) % m; /* over a cut corner */ const a = E[j], b = E[i]; if (a.l < 4 || b.l < 4 || a === b || a.shop && b.shop || Math.abs(a.nx * b.nx + a.nz * b.nz) > .55 || a.nx * b.nz - a.nz * b.nx > 0) continue; const r = street(a.b[0] + a.nx * 2 + b.nx * 2, a.b[1] + a.nz * 2 + b.nz * 2, 12); if (!r || !a.shop && !b.shop && (r.e.c > 6 || seed % 100 > 62)) continue; for (const e of [a, b]) { if (e.shop || e.l > 27) continue; const q = street((e.a[0] + e.b[0]) / 2 + e.nx * 3, (e.a[1] + e.b[1]) / 2 + e.nz * 3, 11); if (q && (q.dx * e.nz - q.dz * e.nx) ** 2 > .5 && q.d + 3 > q.e.w / 2 + .7) e.shop = 1; } }
    // On the shopping streets nearly every ground floor is let: no dead fronts between the shops the map happens to name
    if (!told && street && !h.flat && seen && k !== 4 && k !== 5 && k !== 6 && mh < .5 && H > 4 && W.b.w[h.i] < 90) for (const e of E) { if (e.shop || e.l < 5.5) continue; const x = (e.a[0] + e.b[0]) / 2, z = (e.a[1] + e.b[1]) / 2, r = street(x + e.nx * 3, z + e.nz * 3, 17); if (r && busy(r.e.n) && (r.dx * e.nz - r.dz * e.nx) ** 2 > .8 && (r.x - x) * e.nx + (r.z - z) * e.nz > 0 && hash(seed, 31, 8) < (k === 3 ? .6 : k === 7 ? .7 : .88)) e.shop = 1; }
    // A wall that looks straight at a street has windows, however short it is
    if (street && !h.flat && k < 3 && mh < .5) for (const e of E) { if (e.shop || e.l < 4 || e.l > 15) continue; const x = (e.a[0] + e.b[0]) / 2, z = (e.a[1] + e.b[1]) / 2, r = street(x + e.nx * 2, z + e.nz * 2, 13); if (r && r.e.c < 8 && (r.dx * e.nz - r.dz * e.nx) ** 2 > .8 && (r.x - x) * e.nx + (r.z - z) * e.nz > 0) e.open = 1; }
    const rec = { i: h.i, k, y, H, par, top, bot, E, O, sd, seed, wc, rk, rc, pitched, lo, mh };
    if (h.flat) for (const e of E) e.g0 = e.g1 = 0;
    let face = h.face || null; if (!face && k !== 5 && street) { const r = street(h.x, h.z, 40); if (r) { const d = Math.hypot(r.x - h.x, r.z - h.z) || 1; face = [(r.x - h.x) / d, (r.z - h.z) / d]; } }
    dress(rec, face); houses.push(rec); if (houses.length % 6 === 5) yield;
    for (const e of E) {
      const info = [k, sd, e.l, H], g = [e.g0, e.g1, e.j + 16 * ((e.shop ? 1 : 0) + (e.gab ? 2 : 0)), Math.min(e.door, 62) + 1 + (e.per < 64 ? 64 * e.per : 0)], b0 = bot - y, t0 = top - y;
      vert(e.a[0], bot, e.a[1], e.nx, 0, e.nz, 0, b0, info, g, wc); vert(e.b[0], bot, e.b[1], e.nx, 0, e.nz, e.l, b0, info, g, wc); vert(e.b[0], top, e.b[1], e.nx, 0, e.nz, e.l, t0, info, g, wc); vert(e.a[0], top, e.a[1], e.nx, 0, e.nz, 0, t0, info, g, wc); quad();
      if (mh < 2.5) segs.push(e.a[0], e.a[1], e.b[0], e.b[1], e.nx, e.nz); if (e.l > 3 && mh < .5) walls.push({ e, k, y, H, sd: seed, shop: e.shop });
    }
    const ri = [rk, sd, 10, H];
    if (pitched) {
      let { w, d, a } = h; if (d > w) { [w, d] = [d, w]; a += Math.PI / 2; } w += .9; d += .9; const c = Math.cos(a), s = Math.sin(a), rise = h.fm ? riseOf(h.fm, d - .9) * .93 : Math.min(d * .27, 3.4), hip = Math.min(w / 2 - .05, d * .5), y0 = y + H - .1, y1 = y0 + rise, X = (u, t) => [h.x + c * u - s * t, h.z + s * u + c * t];
      const Q = [X(-w / 2, -d / 2), X(w / 2, -d / 2), X(w / 2, d / 2), X(-w / 2, d / 2)], r0 = X(-w / 2 + hip, 0), r1 = X(w / 2 - hip, 0), sl = Math.hypot(d / 2, rise), ny = d / 2 / sl, nh = rise / sl, sh = Math.hypot(hip, rise), hy = hip / sh, hh = rise / sh;
      const f = (pts, nx, ny2, nz) => { const b = v; for (const p of pts) vert(p[0], p[2], p[1], nx, ny2, nz, p[3], p[4], ri, ZG, rc); for (let j = 1; j < pts.length - 1; j++) I.push(b, b + j + 1, b + j); };
      f([[...Q[0], y0, w, 0], [...Q[1], y0, 0, 0], [...r1, y1, hip, sl], [...r0, y1, w - hip, sl]], s * nh, ny, -c * nh); f([[...Q[2], y0, w, 0], [...Q[3], y0, 0, 0], [...r0, y1, hip, sl], [...r1, y1, w - hip, sl]], -s * nh, ny, c * nh); f([[...Q[1], y0, d, 0], [...Q[2], y0, 0, 0], [...r1, y1, d / 2, sh]], c * hh, hy, s * hh); f([[...Q[3], y0, d, 0], [...Q[0], y0, 0, 0], [...r0, y1, d / 2, sh]], -c * hh, hy, -s * hh);
      // eaves: a board and the dark underside
      const ei = [23, sd, 10, H], dk = rec.eave = rc.clone().multiplyScalar(.45), ye = y0 - .16; for (let j = 0; j < 4; j++) { const p = Q[j], q = Q[(j + 1) % 4], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); const nx = dz / l, nz = -dx / l; vert(q[0], ye, q[1], nx, 0, nz, 0, 0, ei, ZG, dk); vert(p[0], ye, p[1], nx, 0, nz, l, 0, ei, ZG, dk); vert(p[0], y0, p[1], nx, 0, nz, l, .16, ei, ZG, dk); vert(q[0], y0, q[1], nx, 0, nz, 0, .16, ei, ZG, dk); quad(); }
      for (const p of Q) vert(p[0], ye, p[1], 0, -1, 0, p[0], p[1], ei, ZG, dk); quad();
    } else {
      const tri = T.ShapeUtils.triangulateShape(O.map(p => new T.Vector2(p[0], p[1])), []), b = v, yy = top - par; for (const p of O) vert(p[0], yy, p[1], 0, 1, 0, p[0], p[1], ri, ZG, rc); for (const t of tri) { const [A, B, D] = t.map(q => O[q]), up = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); up > 0 ? I.push(b + t[0], b + t[2], b + t[1]) : I.push(b + t[0], b + t[1], b + t[2]); }
      if (par) { // parapet: coping on top, inner face behind
        const wi = .24, ci = [23, sd, 10, H], cc = rc.clone().lerp(wc, .5).multiplyScalar(.85), In = O.map((p, j) => { const e = E[(j + m - 1) % m], f = E[j], c = 1 + e.nx * f.nx + e.nz * f.nz, s = -wi / Math.max(c, .35); return [p[0] + (e.nx + f.nx) * s, p[1] + (e.nz + f.nz) * s]; });
        for (let j = 0; j < m; j++) { const e = E[j], p = In[j], q = In[(j + 1) % m]; if (e.l < .5) continue; vert(e.a[0], top, e.a[1], 0, 1, 0, 0, 0, ci, ZG, cc); vert(e.b[0], top, e.b[1], 0, 1, 0, e.l, 0, ci, ZG, cc); vert(q[0], top, q[1], 0, 1, 0, e.l, wi, ci, ZG, cc); vert(p[0], top, p[1], 0, 1, 0, 0, wi, ci, ZG, cc); quad(); vert(q[0], yy, q[1], -e.nx, 0, -e.nz, 0, 0, ci, ZG, cc); vert(p[0], yy, p[1], -e.nx, 0, -e.nz, e.l, 0, ci, ZG, cc); vert(p[0], top, p[1], -e.nx, 0, -e.nz, e.l, par, ci, ZG, cc); vert(q[0], top, q[1], -e.nx, 0, -e.nz, 0, par, ci, ZG, cc); quad(); }
      }
    }
  }
  yield; let mesh = null; if (v) { const g = new T.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); A('position', P, 3); A('normal', N, 3); A('aF', F, 2); A('aI', I4, 4); A('aG', G4, 4); A('color', K, 3); g.setIndex(I); mesh = new T.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; }
  return { mesh, segs: new Float32Array(segs), signs, walls, houses };
}
// The unit box of a far house, sides wound outwards
function farBox() {
  const P = [], N = [], I = [], h = .5, q = (a, b, c, d, n) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) N.push(...n); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  q([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h], [0, 0, 1]); q([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h], [0, 0, -1]); q([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h], [1, 0, 0]); q([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h], [-1, 0, 0]); q([-h, 1, h], [h, 1, h], [h, 2, 0], [-h, 2, 0], [0, 2, 1]); q([h, 1, -h], [-h, 1, -h], [-h, 2, 0], [h, 2, 0], [0, 2, -1]);
  for (const x of [h, -h]) { const o = P.length / 3; P.push(x, 1, x, x, 1, -x, x, 2, 0); for (let i = 0; i < 3; i++) N.push(x * 2, 2, 0); I.push(o, o + 1, o + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const riseOf = (fm, d) => (d / 2 + fm.ov) * Math.min(fm.slope, 9.2 / (d + 2 * fm.ov));
const pit = (k, fill, rk, mh, w) => LOW[k] && fill > .8 && rk > 20 && mh < 1 && w < 40;
// boxes for L: records like shell()'s, fill = share of the box the house covers
function boxes(L, box, mat) {
  const n = L.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), D4 = new Float32Array(n * 4), D = new Float32Array(n * 4);
  L.forEach((h, i) => { const f = Math.sqrt(Math.max(.3, h.fill ?? 1)), fm = h.fm, tf = fm?.pitched && pit(h.k, h.fill ?? 1, h.rk, h.mh, h.w) ? 1 : flatTop(h.k) ? 0 : 2, sd = Math.min(h.w, h.d) * f; A.set([h.x, h.z, h.w * f, h.d * f], i * 4); B.set([h.a, h.H + (tf ? 0 : PAR), h.mh, h.y], i * 4); D4.set([h.k + 32 * tf, h.seed / 65536, pack(h.wc), 23], i * 4); D.set([h.rc.r, h.rc.g, h.rc.b, tf === 1 ? riseOf(fm, sd) * .93 : 0], i * 4); });
  if (!mat) return { iA: [A, 4], iB: [B, 4], iC: [D4, 4], iD: [D, 4] };
  const g = new T.InstancedBufferGeometry(); g.index = box.index; g.attributes.position = box.attributes.position; g.attributes.normal = box.attributes.normal; g.instanceCount = n;
  g.setAttribute('iA', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new T.InstancedBufferAttribute(B, 4)); g.setAttribute('iC', new T.InstancedBufferAttribute(D4, 4)); g.setAttribute('iD', new T.InstancedBufferAttribute(D, 4)); return new T.Mesh(g, mat);
}
export class Buildings {
  constructor(scene, tex) {
    this.scene = scene; this.near = facade(tex, false); const init = () => { for (const d of DETAIL) d.init?.(tex); }; if (PATIENT) init(); else cover.then(init); // their pictures are only for near houses
    const B = W.b, box = farBox();
    const mat = facade(tex, true), dep = new T.MeshDepthMaterial({ depthPacking: T.BasicDepthPacking });
    dep.onBeforeCompile = s => { Object.assign(s.uniforms, shared); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 iA,iB,iC,iD; ${farGLSL}`).replace('#include <begin_vertex>', 'vec3 transformed=farHouse(position,normal);'); };
    // every house by tile, big before small; cull.js copies those in view into one mesh, and others for the sun
    const n = W.bFirst[W.TX * W.TZ], ord = new Uint32Array(n), first = new Uint32Array(W.TX * W.TZ + 1); let o = 0; for (let t = 0; t < W.TX * W.TZ; t++) { first[t] = o; const a = o; for (let b = W.bFirst[t]; b < W.bFirst[t + 1]; b++) if (B.kind[b] !== 8) ord[o++] = b; ord.subarray(a, o).sort((a, b) => B.w[b] * B.d[b] - B.w[a] * B.d[a]); } first[W.TX * W.TZ] = o;
    const L = Array.from(ord.subarray(0, o), b => { const r = this.rec(b); r.rc = farColor(b); return r; }), size = Float32Array.from(L, h => Math.max(Math.sqrt(h.w * h.d), h.H * .8)); for (let t = 0; t < W.TX * W.TZ; t++) for (let i = first[t + 1] - 2; i >= first[t]; i--) if (size[i] < size[i + 1]) size[i] = size[i + 1];
    this.pack = new cull.Pack(box, boxes(L, box, null), first, size, i => [L[i].y - 5, L[i].y + L[i].H + 5], mat, dep, { cast: true, skip: t => W.flags[t] > 0 }); L.length = 0; /* 85,000 records nobody asks for again */ this.far = this.pack.g; this.far.name = 'farwalls'; cull.start(scene);
    scene.add(this.far); this.shops = new Map(); for (const s of W.city.shops) { const t = Math.floor((s[1] - W.Z0) / TS) * W.TX + Math.floor((s[0] - W.X0) / TS); (this.shops.get(t) || this.shops.set(t, []).get(t)).push(s); }
  }
  rec(i) { const B = W.b, k = B.kind[i], seed = B.seed[i], rk = roofK(k, seed); return { i, k, seed, y: B.y[i], H: B.h[i], mh: B.mh[i], x: B.x[i], z: B.z[i], w: B.w[i], d: B.d[i], a: B.a[i], fill: B.fill[i], fm: form(k, seed, B.w[i], B.d[i], B.h[i], B.roof[i]), rk, wc: wallOf(k, seed, B.col[i]), rc: roofOf(rk, seed, B.roof[i]) }; }
  quality(l) { cull.quality(l); }
  lod() { } // cull.js decides
  *detail(id, group, out) { for (const d of DETAIL) try { if (d.slices) yield* d.slices(id, group, out); else d.tile(id, group, out); } catch (e) { console.error('detail', d.name, e); } }
  // Full walls, roofs and shopfronts of one tile. Returns the mesh, wall segments to bump into, and shopfront places.
  *tile(id, group, fine = true) {
    const B = W.b, L = [], shops = [...(this.shops.get(id) || [])];
    for (let i = W.bFirst[id]; i < W.bFirst[id + 1]; i++) {
      if (B.kind[i] === 8) continue; const h = this.rec(i), k = h.k; h.O = W.outline(i); h.lo = 1e9; for (const p of h.O) h.lo = Math.min(h.lo, W.h(p[0], p[1])); h.pitched = h.fm.pitched && pit(k, h.fill, h.rk, h.mh, h.w); L.push(h);
      if (k !== 6 && k !== 5 && h.H > 2.8) for (let s = shops.length - 1; s >= 0; s--) if (Math.abs(shops[s][0] - h.x) < h.w * .6 + 6 && Math.abs(shops[s][1] - h.z) < h.d * .6 + 6 && Math.hypot(shops[s][0] - h.x, shops[s][1] - h.z) < Math.max(h.w, h.d) * .62 + 4) (h.shops ||= []).push(shops.splice(s, 1)[0]);
    }
    yield; const out = yield* shell(L, this.near, (x, z, r = 22) => nearest(x, z, r, q => !q.tu && q.c > 1 && q.c < 10));
    if (group && fine) for (const _ of this.detail(id, group, out)); if (out.mesh) { yield; yield* cull.sorting(out.mesh, false); }
    return out;
  }
}

// Five kinds of houses side by side. p.marks: a dot on every opening grid.js names; p.far: the same houses as far boxes; p.set: [[kind, seed, width, height, depth, shop], …]
export async function lab({ scene, tex, p, ground }) {
  shared.uFlags.value ||= Object.assign(new T.DataTexture(new Uint8Array([0]), 1, 1, T.RedFormat), { needsUpdate: true }); shared.uFlagBox.value.set(-1e5, -1e5, 2e5, 2e5);
  const set = p.set || [[0, 5, 11, 6.4, 9], [1, 11, 15, 11.3, 12], [2, 2, 21, 17.2, 14, 1], [3, 9, 27, 24.4, 13], [4, 7, 18, 36, 16, 1]], L = []; let x = -set.reduce((s, q) => s + q[2], 0) / 2;
  for (const [k, seed, w, H, d, shop] of set) { const rk = roofK(k, seed), z = -d / 2 + (k === 3 ? 0 : 0); L.push({ i: 0, k, seed, y: 0, H, mh: 0, x: x + w / 2, z, w, d, a: 0, fill: 1, rk, wc: wallOf(k, seed, -1), rc: roofOf(rk, seed, -1), lo: 0, pitched: pit(k, 1, rk, 0, w), flat: 1, face: [0, 1], shops: shop ? [[0, 0, 1], [0, 0, 1]] : null, O: [[x, z - d / 2], [x + w, z - d / 2], [x + w, z + d / 2], [x, z + d / 2]] }); x += w + (p.gap ?? .02); }
  if (p.far) { const m = boxes(L, farBox(), facade(tex, true)); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; scene.add(m); return; }
  const t0 = performance.now(), out = (g => { let r; do r = g.next(); while (!r.done); return r.value; })(shell(L, facade(tex, false), (x, z) => z > 0 ? { d: z, dx: 1, dz: 0, x, z: 12 } : null)); scene.add(out.mesh); window.wallMs = performance.now() - t0;
  if (p.marks) { const col = { window: 0xff2020, door: 0x20ff20, shop: 0x20a0ff, loggia: 0xffe000, glazed: 0xff40ff, gallery: 0xff8000, curtain: 0x00ffe0, gate: 0xffffff }, P = [], K = []; for (const h of out.houses) for (const e of h.E) for (const w of grid(h, e).all()) { const c = C(col[w.kind]); for (const [a, b, c2, d] of [[-.5, -.5, .5, -.5], [.5, -.5, .5, .5], [.5, .5, -.5, .5], [-.5, .5, -.5, -.5], [-.1, 0, .1, 0], [0, -.1, 0, .1]]) { P.push(...place(h, e, w.u + a * w.w, w.y + b * w.h, .03), ...place(h, e, w.u + c2 * w.w, w.y + d * w.h, .03)); K.push(c.r, c.g, c.b, c.r, c.g, c.b); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); scene.add(new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, toneMapped: false }))); }
}
