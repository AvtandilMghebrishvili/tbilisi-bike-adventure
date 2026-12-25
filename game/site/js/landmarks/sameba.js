// The Holy Trinity Cathedral on Elia hill with its terrace, stairs, avenue, gate and bell tower.
// The stones are made by tools/lm_sameba.mjs; here: one material for everything, the swap near/far, wheels and walls.
import { turn, whole } from '../turn.js';
import { inflated } from '../unpack.js';
import * as T from '../../lib/three.module.js';
import { shared } from '../sky.js';
import { SCALE, cover } from '../textures.js';
import { tileOf, TS, rand, W as CITY } from '../world.js';
import { wall as stopWall } from '../solids.js';
const LL = (lon, lat) => [(lon - 44.8015) * 111320 * Math.cos(41.6934 * Math.PI / 180), (41.6934 - lat) * 111060], [CX, CZ] = LL(44.81654, 41.69755), RISE = 6.9, SHOW = 390;
export const ids = ['sameba'];
// Outline of the terrace (same as in the tool, stairs let in on the west), metres from the middle
const TERR = [[-83, -14.8], [-83, -26], [-64, -26], [-63, -35], [-46, -35], [-46, -39], [-37, -39], [-37, -34], [-28, -34], [-28, -43], [-19, -43], [-19, -53], [-4, -53], [-4, -72], [2, -79], [15, -79], [21, -70], [21, -54], [34, -53], [34, -44], [43, -44], [43, -34], [51, -34], [57, -20], [58, 19], [52, 23], [52, 35], [44, 35], [43, 53], [40, 54], [32, 52], [12, 52], [-21, 52], [-21, 42], [-29, 42], [-29, 33], [-38, 33], [-38, 37], [-47, 37], [-47, 32], [-65, 32], [-64, 24], [-82, 23], [-83, 11.8], [-78, 11.8], [-78, -14.8]];
const inside = (x, z, P = TERR) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const AX = -2;
const LINE = [[-105.5, -6.93], [-108, -6.8], [-123, -6.74], [-133, -6.9], [-143, -7.26], [-178.5, -8.65], [-181, -9.25], [-201, -10.44]], avY = x => { x = Math.min(-105.5, Math.max(-201, x)); let i = 1; while (LINE[i][0] > x) i++; const [a, p] = LINE[i - 1], [b, q] = LINE[i]; return p + (q - p) * (x - a) / (b - a); };
// Houses this place replaces (middles of the generated ones): church, pavilions, chapel, gate house, bell tower
const GONE = [[-.8, 2.5], [-20.4, -29.3], [-12.2, 30.4], [-3.4, 48.6], [22, 49.1], [49.1, 14.1], [49.3, -26.9], [33.4, -20.6], [31.4, 31.6], [30.9, 49.4], [48.8, 23.1], [48.6, 32.1], [7.7, -67.2], [-17.7, -60.9], [-75.8, 28.6], [-58.1, 37.7], [-206.4, -.3], [-206.2, -3.5], [-213, -3.5], [-206.3, -3.4], [-175.8, -52], [-175.5, -44.3], [-175.5, -36.9]];
let W, TOP = 0, ready = false;
// Read once by landmarks.prepare(), after the city's data and before anything is built from it: the right moment to lift paths onto the terrace and to move trees
export const clear = { *[Symbol.iterator]() { if (CITY.t && CITY.tileEdges) early(CITY); yield* GONE.map(([x, z]) => [44.8015 + (x + CX) / (111320 * Math.cos(41.6934 * Math.PI / 180)), 41.6934 - (z + CZ) / 111060, 1.2]); } };
function floorPlan() { // paths and floors as decks, so wheels and feet find them
  if (ready) return; ready = true; let b = -1e9; for (let z = -14; z <= 11; z += 2.5) for (let x = -106; x <= -99; x += 1.5) b = Math.max(b, W.h(CX + x, CZ + z)); TOP = b + .04 + RISE;
  const near = new Set(); for (let j = -1; j < 2; j++) for (let i = -2; i < 2; i++) for (const e of W.tileEdges[tileOf(CX + i * 150, CZ + j * 100)] || []) near.add(e);
  const own = (e, h0, h1) => { e.br = 1; e.own = true; e.h0 = h0 - .27; e.h1 = h1 - .27; e.Y = new Float32Array([e.h0, e.h1]); e.open = new Uint8Array(2); }; // walkers stand .27 above h
  for (const e of near) { if (e.tu) continue; const P = []; for (let j = 0; j < e.k; j++) P.push([e.P[2 * j] - CX, e.P[2 * j + 1] - CZ]); const n = P.filter(p => inside(...p)).length, a = P[0], z = P[e.k - 1];
    if (P.every(p => Math.abs(p[1] - AX) < 4 && p[0] < -104 && p[0] > -203 || Math.abs(p[1] - AX) < 4 && p[0] < -102)) { own(e, TOP + avY(a[0]), TOP + avY(z[0])); continue; }
    if (P.every(p => Math.abs(p[0] + 103) < 3 && p[1] > -24 && p[1] < 20)) { own(e, TOP - 6.9 - (Math.abs(a[1] + 1.5) > 18 ? .85 : 0), TOP - 6.9 - (Math.abs(z[1] + 1.5) > 18 ? .85 : 0)); continue; }
    if (P.some(p => p[0] > -226 && p[0] < -190 && Math.abs(p[1] - AX) < 5)) e.bare = 1; // no lamp posts in the gate passage
    if (!n && !(e.c > 13)) for (const [i, j] of [[0, 1], [e.k - 1, e.k - 2]]) { // paths that meet the avenue end at its edge: no lamp or bin of theirs may stand on it
      const p = P[i], q = P[j]; if (p[0] < -201 || p[0] > -105 || Math.abs(p[1] - AX) > 8.2 || Math.abs(q[1] - AX) <= 8.4) continue; const t = (AX + Math.sign(q[1] - AX) * 8.2 - p[1]) / (q[1] - p[1]); e.P[2 * i] += (q[0] - p[0]) * t; e.P[2 * i + 1] += (q[1] - p[1]) * t; for (let m = 1; m < e.k; m++) e.S[m] = e.S[m - 1] + Math.hypot(e.P[2 * m] - e.P[2 * m - 2], e.P[2 * m + 1] - e.P[2 * m - 1]); e.L = e.S[e.k - 1]; }
    if (n === e.k) own(e, TOP, TOP); else if (n) { if (Math.abs(a[1]) < 4 && a[0] > 50 && e.c === 8) own(e, W.h(e.P[0], e.P[1]), TOP); else e.tu = 2; } else if (P.every(p => p[0] < -77 && p[0] > -104 && Math.abs(p[1] - AX) < 2)) e.tu = 2; }
  const deck = (x0, z0, x1, z1, w, y0, y1) => { const P = new Float32Array([CX + x0, CZ + z0, CX + x1, CZ + z1]), L = Math.hypot(x1 - x0, z1 - z0), e = { i: 0, a: -1, b: -1, n: 0, c: 13, w: w - .6, br: 1, tu: 0, ow: 0, own: true, P, S: new Float32Array([0, L]), k: 2, L, h0: TOP + y0 - .12, h1: TOP + y1 - .12, Y: new Float32Array([TOP + y0 - .12, TOP + y1 - .12]), open: new Uint8Array(2) }, m = w / 2 + 1; for (let j = Math.floor((Math.min(P[1], P[3]) - m - W.Z0) / TS); j <= Math.floor((Math.max(P[1], P[3]) + m - W.Z0) / TS); j++) for (let i = Math.floor((Math.min(P[0], P[2]) - m - W.X0) / TS); i <= Math.floor((Math.max(P[0], P[2]) + m - W.X0) / TS); i++) W.tileEdges[j * W.TX + i]?.push(e); };
  const zs = [...new Set(TERR.map(p => p[1]))].sort((a, b) => a - b); for (let i = 1; i < zs.length; i++) { const z0 = zs[i - 1], z1 = zs[i], zm = (z0 + z1) / 2; let s = null; for (let x = -84; x <= 59; x += .5) { const q = inside(x, zm); if (q && s === null) s = x; if (!q && s !== null) { deck(s + .2, zm, x - .7, zm, z1 - z0, 0, 0); s = null; } } }
  deck(-100.4, -1.5, -77.5, -1.5, 26.6, -RISE, 0); for (let i = 1; i < LINE.length; i++) deck(LINE[i - 1][0], AX, LINE[i][0], AX, 14, LINE[i - 1][1], LINE[i][1]); deck(-102.7, -16.4, -102.7, 13.4, 5.6, -6.9, -6.9); deck(-102.7, -16.4, -102.7, -22.5, 5.6, -6.9, -7.75); deck(-102.7, 13.4, -102.7, 19.5, 5.6, -6.9, -7.75);
}
function planting() { // conifers for the gardens; none under the terrace or on the avenue
  const t = W.t, L = [], r = rand(77); for (let i = 0; i < t.n; i++) { const x = t.x[i] - CX, z = t.z[i] - CZ; if (x > -216 && x < 60 && Math.abs(z) < 82 && (inside(x, z) || inside(x + 3, z) || inside(x - 3, z) || inside(x, z + 3) || inside(x, z - 3) || x < -76 && Math.abs(z - AX) < 11.5 || Math.abs(x + 175.5) < 8 && Math.abs(z + 44) < 15 || Math.abs(x + 206) < 10 && Math.abs(z - AX) < 31)) continue; L.push([t.x[i], t.z[i], t.k[i]]); }
  const add = (x, z) => L.push([CX + x, CZ + z, 2]); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { add(-110 - i * 7.6 + r() * 1.5, AX + s * (15 + r() * 1.6)); if (i % 2) add(-108 - i * 7.6, AX + s * (24 + r() * 9)); } for (const [x, z] of [[-88, -31], [-92, -36], [-70, -41], [-86, 30], [-93, 34], [-72, 40], [-55, 47], [-54, -45], [-40, 48], [-33, 49], [-34, -52], [-26, -62], [-12, -70], [-12, -80], [28, -66], [30, -74], [45, 62], [30, 62], [-10, 60]]) add(x, z);
  const nt = W.TX * W.TZ, n = L.length, F = new Uint32Array(nt + 1), id = L.map(p => tileOf(p[0], p[1])); for (const q of id) F[q + 1]++; for (let i = 0; i < nt; i++) F[i + 1] += F[i]; const at = F.slice(), X = new Float32Array(n), Z = new Float32Array(n), K = new Uint8Array(n); L.forEach((p, i) => { const q = at[id[i]]++; X[q] = p[0]; Z[q] = p[1]; K[q] = p[2]; }); W.tFirst = F; W.t = { n, x: X, z: Z, k: K };
}
function early(w) { W = w; if (ready) return; try { planting(); } catch (e) { console.warn('sameba trees', e.message); } floorPlan(); }

// ---------------------------------------------------------------- one material: the surface is a number on every corner
let MAT = null;
function material(tex) {
  if (MAT) return MAT; const orn = { value: null }; cover.then(() => new T.TextureLoader().load('tex/lm-sameba-n.webp', t => { t.wrapS = T.RepeatWrapping; t.anisotropy = 8; t.flipY = false; t.needsUpdate = true; orn.value = t; })); const blank = new T.DataTexture(new Uint8Array([128, 128, 160, 255]), 1, 1); blank.needsUpdate = true; orn.value = blank;
  const m = MAT = new T.MeshStandardMaterial({ roughness: .85, metalness: 1 }); m.defines = { ...m.defines, USE_SAMEBA: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uWallT: { value: tex.wall }, uWallN: { value: tex.wallN }, uOrn: orn, uNight: shared.uNight, uTime: shared.uTime });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC; attribute vec2 aK; attribute vec2 aU; varying vec4 vC; varying vec2 vUvM; varying vec3 vL; flat varying vec2 vK; uniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vC=aC; vK=vec2(aK.x,aK.y/255.); vUvM=aU/(aK.x>23.5&&aK.x<24.5||aK.x>25.5&&aK.x<26.5?1024.:128.); vL=position;
      if(aK.x>25.5&&aK.x<26.5){ float q=vUvM.x; transformed.z+=(sin(q*6.5-uTime*4.6+position.z)*.34+sin(q*13.-uTime*7.3)*.09)*q; transformed.y-=q*q*(.55+.12*sin(uTime*1.3+position.z)); transformed.x-=q*q*.35; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform mediump sampler2DArray uWallT,uWallN; uniform sampler2D uOrn; uniform float uNight; varying vec4 vC; varying vec2 vUvM; varying vec3 vL; flat varying vec2 vK;
      float gR,gM; vec2 gS; vec3 gE;
      float sh1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float sh2(vec2 p){ vec2 i=floor(p),f=p-i; f*=f*(3.-2.*f); return mix(mix(sh1(i),sh1(i+vec2(1,0)),f.x),mix(sh1(i+vec2(0,1)),sh1(i+1.),f.x),f.y); }
      float line(float x,float w,float p){ return 1.-smoothstep(w,w+max(p,.0015),abs(x)); }
      const float SC[16]=float[16](${SCALE.map(v => v.toFixed(3)).join()});`)
      .replace('#include <color_fragment>', `{ int k=int(vK.x+.5); vec3 w=pow(vC.rgb,vec3(2.2)); vec2 p=vUvM, fw=fwidth(p); float px=max(fw.x,fw.y), near=smoothstep(.12,.02,px), ao=vC.a, big=sh2(p*.23)*.6+sh2(p*.71+7.)*.4; vec3 c=w; gR=.85; gM=0.; gS=vec2(0.); gE=vec3(0.);
        if(k<16){ vec2 q=p*SC[k]; vec4 t=texture(uWallT,vec3(q,float(k))), n=texture(uWallN,vec3(q,float(k))); vec3 far=texture(uWallT,vec3(q*.13+.3,float(k))).rgb*2.5; c=w*mix(vec3(1.),t.rgb*2.5,.85)*mix(vec3(1.),far,.35); gS=(n.rg-.5)*1.5; c*=mix(1.,n.b,.55*near); gR=mix(.7,.97,n.a);
          c*=.90+.20*big; float run=sh2(vec2(p.x*2.7,p.y*.12)); c*=mix(1.,.80+.2*smoothstep(.2,.6,run),smoothstep(.95,.45,ao)); }
        else if(k==33||k==34){ vec4 t=texture(uWallT,vec3(p*.8,0.)), n=texture(uWallN,vec3(p*.9,2.)); c=w*mix(vec3(1.),t.rgb*2.5,.55); gS=(n.rg-.5)*.55*near; gR=.86+.1*(n.a-.5); if(k==33){ float row=floor(p.y/.48), hx=.78+.3*sh1(vec2(row,3.)); vec2 b=vec2(p.x/hx+sh1(vec2(row,9.)),p.y/.48), f=.5-abs(fract(b)-.5); float id=sh1(floor(b)), fd=smoothstep(.20,.03,px); vec2 e=f*vec2(hx,.48); float j=1.-smoothstep(.003,.009+px*.6,min(e.x,e.y)); c*=1.+(.26*id-.13)*mix(.45,1.,fd); c=mix(c,c*vec3(1.05,.93,.78),step(.80,fract(id*7.3))*.7*fd); c=mix(c,c*vec3(.93,.95,1.0),step(.86,fract(id*13.7))*.8*fd); c*=1.-.40*j*fd; }
          c*=.90+.20*big; float run=sh2(vec2(p.x*2.7,p.y*.12)); c*=mix(1.,.78+.22*smoothstep(.2,.6,run),smoothstep(.95,.45,ao)); }
        else if(k==20){ float s=abs(fract(p.x/.55)-.5)*.55, e=.275-s; c=w*(.86+.24*sh1(vec2(floor(p.x/.55),floor(p.y/2.4))))*(.9+.2*big); float f=smoothstep(.05,.012,px); gS.x=(fract(p.x/.55)>.5?-1.:1.)*(1.-smoothstep(.012,.03,e))*f*1.1; c*=1.-.35*smoothstep(.05,.03,e)*smoothstep(.015,.03,e)*f; gM=.12; gR=.55+.2*big; }
        else if(k==21){ vec2 q=vec2(atan(vL.x-6.5,vL.z+.3)*9.,vL.y); float j=line(abs(fract(vL.y/1.25)-.5)-.5,.006,px*.5)*smoothstep(.2,.03,px); c=w*(.86+.2*sh2(vL.xz*2.+vL.y))*(1.-.35*j); gS=(vec2(sh2(vL.xy*1.7+vL.z),sh2(vL.zy*1.7+vL.x+9.))-.5)*.16; gM=.92; gR=.27+.12*big; }
        else if(k==22){ vec2 g=vec2(p.x/.34,p.y/.52), f=abs(fract(g)-.5); vec2 e=(.5-f)*vec2(.34,.52); float bar=1.-smoothstep(.012,.02+px,min(e.x,e.y)); bar*=smoothstep(.3,.08,px); float id=sh1(floor(g)); c=mix(w*(.5+.9*id),vec3(.035,.035,.034),bar); gR=mix(.12+.15*id,.6,bar); gS=(vec2(id,fract(id*17.))-.5)*.10*(1.-bar); gE=vec3(1.,.60,.24)*(1.-bar)*(.45+.55*id)*1.15; }
        else if(k==31){ vec2 e=vec2(abs(fract(p.x/1.35+.5)-.5)*1.35,abs(fract(p.y/2.1+.35)-.5)*2.1); float bar=1.-smoothstep(.035,.05+px,min(e.x,e.y)); c=mix(w*(.4+.35*big),vec3(.03),bar); gR=mix(.07,.5,bar); gE=vec3(1.,.62,.30)*(1.-bar)*.05; }
        else if(k==23){ vec2 b=vec2(p.x/.44+.5*mod(floor(p.y/.22),2.),p.y/.22), f=.5-abs(fract(b)-.5); float id=sh1(floor(b)), j=(1.-smoothstep(.004,.010+px,min(f.x*.44,f.y*.22)))*smoothstep(.12,.02,px); c=w*(.86+.24*id)*(.86+.28*big);
          vec2 g=vec2(p.x/3.4,p.y/2.7+.5+.5*mod(floor(p.x/3.4),2.)), h=abs(fract(g)-.5)*vec2(3.4,2.7); float gr=(1.-smoothstep(.29,.30+px,h.x))*(1.-smoothstep(.46,.47+px,h.y)); c=mix(c,vec3(.075,.105,.092)*(.8+.4*id),gr*step(abs(p.y),3.95)); j*=1.-gr; c*=1.-.32*j; gR=.62-.2*gr+.2*j-.12*big; gS=vec2(sh2(p*9.)-.5,sh2(p*9.+4.)-.5)*.10*near; }
        else if(k==29){ vec2 b=vec2(p.x/1.2+.5*mod(floor(p.y/.6),2.),p.y/.6), f=.5-abs(fract(b)-.5); float id=sh1(floor(b)), j=(1.-smoothstep(.004,.010+px,min(f.x*1.2,f.y*.6)))*smoothstep(.16,.03,px); c=w*(.84+.22*id)*(.84+.32*big)*(.94+.12*sh2(p*6.)); c*=1.-.45*j; gR=.72-.15*id; }
        else if(k==30){ vec2 f=.5-abs(fract(p/vec2(1.1,1.4))-.5); float id=sh1(floor(p/vec2(1.1,1.4))), j=(1.-smoothstep(.003,.008+px,min(f.x*1.1,f.y*1.4)))*near; c=w*(.86+.28*id)*(.85+.3*sh2(p*14.))*(1.-.4*j); gR=.24+.25*big; }
        else if(k==24){ vec4 o=texture2D(uOrn,p); gS=-(o.rg-.5)*2.6; c=w*mix(.50,1.12,smoothstep(.0,.6,o.b))*(.9+.2*big); gR=.88; }
        else if(k==25){ c=w; gR=.25; gE=vec3(1.,.86,.62)*4.2; }
        else if(k==26){ vec2 q=(p-.5)*vec2(1.5,1.); vec2 a=abs(q); float r=1.-smoothstep(.095,.10,min(a.x,a.y)); vec2 h=abs(a-vec2(.425,.30)); float cr=max((1.-step(.030,h.x))*(1.-step(.11,h.y)),(1.-step(.11,h.x))*(1.-step(.030,h.y))); c=mix(w,vec3(.62,.012,.02),max(r,cr)); gR=.8; c*=.82+.18*sin(p.x*13.); }
        else if(k==27){ vec2 q=vec2(abs(p.x),fract(p.y*1.05)); float pl=smoothstep(.12,.15,q.x-.02)*step(.1,q.y)*step(q.y,.9); c=w*(.55+.6*sh2(vec2(p.x*26.,p.y*1.5)))*mix(.6,1.,pl)*(1.-.8*line(p.x,.008,px)); gR=.55; float st=length(vec2(fract(p.x*4.)-.5,fract(p.y*4.)-.5)); c=mix(c,vec3(.22,.13,.05),(1.-smoothstep(.10,.13,st))*near); }
        else if(k==32){ float l=abs(fract(p.y/.42)-.5); c=w*(.7+1.1*smoothstep(.30,.36,l)); gR=.22; gM=.2; gS.y=(l-.25)*.5; gE=vec3(1.,.62,.25)*.30; }
        else { c=w*(.90+.2*sh2(p*3.1)); gR=.66; }
        c*=mix(.32,1.,smoothstep(0.,.95,ao)); gE*=uNight*smoothstep(.0,.5,uNight);
        // floodlights stand at the foot of every tier and shine upwards: warm, uneven, strongest under cornices and on the drum
        if(vK.y>.02){ vec3 wn=inverseTransformDirection(normalize(vNormal),viewMatrix); float spot=.80+.20*cos(dot(vL.xz,vec2(1.))*.55), lift=mix(.95,1.45,smoothstep(28.,62.,vL.y)), up=mix(1.15,.16,smoothstep(-.35,.95,wn.y)); vec3 lamp=mix(vec3(1.,.56,.17),vec3(1.,.64,.24),smoothstep(40.,70.,vL.y)); gE+=(k==21?vec3(1.,.44,.07)*(.30+.22*up):c*lamp*2.3*up)*lift*spot*vK.y*uNight*mix(.35,1.,ao); }
        diffuseColor.rgb=c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;')
      .replace('#include <normal_fragment_maps>', `{ vec3 a=dFdx(-vViewPosition), b=dFdy(-vViewPosition); vec2 e=dFdx(vUvM), f=dFdy(vUvM); vec3 q1=cross(normal,a), q2=cross(b,normal), t=q2*e.x+q1*f.x, u=q2*e.y+q1*f.y; float l=max(dot(t,t),dot(u,u)); if(l>0.) normal=normalize(normal+(t*gS.x+u*gS.y)*inversesqrt(l)*faceDirection); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE;');
  };
  m.customProgramCacheKey = () => 'sameba'; return m;
}
// ---------------------------------------------------------------- the packed stones
async function unpack(url) {
  const b = new Uint8Array(await inflated(url)), h = new DataView(b.buffer), n = h.getInt32(0, true), out = []; let o = 4 + n * 4; for (let i = 0; i < n; i++) { const l = h.getInt32(4 + i * 4, true); out.push(b.subarray(o, o + l)); o += l; } return out;
}
function geometry(b) {
  const h = new DataView(b.buffer, b.byteOffset), n = h.getInt32(0, true), m = h.getInt32(4, true); let o = 8, p = 0; const w = 5 * n, W5 = new Int16Array(w); for (let i = 0; i < w; i++) { const z = b[o + i] | b[o + w + i] << 8; p = p + (z >> 1 ^ -(z & 1)) << 16 >> 16; W5[i] = p; } o += 2 * w;
  const un = (l) => { const a = new Uint8Array(l); let p = 0; for (let i = 0; i < l; i++) a[i] = p = p + b[o + i] & 255; o += l; return a; }, A = new Int8Array(un(3 * n).buffer), C = un(6 * n), P = new Float32Array(3 * n), N = new Int8Array(4 * n), U = new Int16Array(2 * n), Q = new Uint8Array(4 * n), K = new Uint8Array(4 * n), I = new Uint32Array(m);
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { P[3 * i + c] = W5[c * n + i] / 128; N[4 * i + c] = A[c * n + i]; } U[2 * i] = W5[3 * n + i]; U[2 * i + 1] = W5[4 * n + i]; for (let c = 0; c < 4; c++) Q[4 * i + c] = C[c * n + i]; K[4 * i] = C[4 * n + i]; K[4 * i + 1] = C[5 * n + i]; }
  let hi = 0; for (let i = 0; i < m; i++) { const e = b[o + i] | b[o + m + i] << 8 | b[o + 2 * m + i] << 16; I[i] = hi - e; if (!e) hi++; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('aU', new T.BufferAttribute(U, 2)); g.setAttribute('aC', new T.BufferAttribute(Q, 4, true)); g.setAttribute('aK', new T.BufferAttribute(K, 4)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
const eye = new T.Vector3(1e6, 0, 0), S = { far: null, near: null, parts: null, state: 0, G: null };
function mesh(g, tex) { const m = new T.Mesh(g, material(tex)); m.castShadow = m.receiveShadow = true; m.onBeforeRender = (r, s, c) => { if (c.isPerspectiveCamera) eye.setFromMatrixPosition(c.matrixWorld); }; return m; }
const PLANT = []; { // clipped thujas and boxwood in the tubs and beds
  const t = (x, y, z, s, k = 'bush', v = 1) => PLANT.push([k, x, y, z, s, v]);
  for (const x of [-111, -122.5, -134.5, -147, -162, -170]) for (const s of [-1, 1]) { t(x - 1.6, avY(x) + .6, AX + s * 6.5, .62, 'boxball'); t(x + 3.4, avY(x) + .6, AX + s * 6.5, .62, 'boxball'); for (const [d, o, h] of [[-4, 9.6, 1.2], [.6, 10.2, 1.45], [4.6, 9.4, 1.15]]) t(x + d, NaN, AX + s * o, h, 'bush', 1.55); }
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) t(-46 - i * 9, .66, -1.5 + s * 17, .75, 'boxball'); for (const x of [-72, -58]) t(x, .72, -1.5 + s * 14.4, .85, 'boxball'); for (let i = 0; i < 7; i++) t(-89 + (i % 2) * 2.2, NaN, -1.5 + s * (19 + i * 1.9), 1.05, 'bush', 1.4); }
  for (let x = -198; x < -182; x += 1.1) for (const s of [-1, 1]) t(x, NaN, AX + s * 8.4, 1, 'hedge');
}
export function build(ctx) {
  W = ctx.W; early(W); const { group, solids, tex, place } = ctx, G = S.G = new T.Group(); G.position.set(CX, TOP, CZ); group.add(G); G.updateMatrixWorld(); place('sameba', CX - 45, CZ - 1.5, TOP);
  S.near = []; S.far = []; S.tex = tex; S.green = group.parent?.userData.green || ctx.scene?.userData.green;
  unpack('models/lm-sameba-far.bin').then(p => p.forEach((b, i) => { const m = S.far[i] = mesh(geometry(b), tex); m.visible = !S.near[i]?.visible; G.add(m); })).catch(e => console.warn('sameba', e.message));
  // walls for wheels: circles along every line that stops a bike
  const line = (a, b, r = .55) => { stopWall(solids, [CX + a[0], CZ + a[1]], [CX + b[0], CZ + b[1]], r); }, ring = P => P.forEach((p, i) => line(p, P[(i + 1) % P.length], .7));
  TERR.forEach((p, i) => { const q = TERR[(i + 1) % TERR.length]; if (p[0] === -78 && q[0] === -78) return; if (p[0] > 55 && q[0] > 55) { line(p, [57.4, -2.4]); line([57.6, 4.6], q); } else line(p, q); });
  for (const s of [-1, 1]) { line([-78, -1.5 + s * 14.2], [-94, -1.5 + s * 14.2], .8); line([-86, -1.5 + s * 15.4], [-95, -1.5 + s * 15.4], 1); line([-206 - 8, AX + s * 3.4], [-206 + 8, AX + s * 3.4]); line([-198.5, AX + s * 3.4], [-198.5, AX + s * 26], .8); line([-214.5, AX + s * 3.4], [-214.5, AX + s * 10], .8); line([-210.8, AX + s * 10], [-210.8, AX + s * 26], .8); for (const x of [-105.8, -116.8, -128.6, -140.8, -153.4]) solids.push([CX + x, CZ + AX + s * 5.75, .95]); for (const x of [-111, -122.5, -134.5, -147, -162, -170]) line([x - 1.6, AX + s * 6.5], [x + 3.4, AX + s * 6.5], .5); }
  const CH = [[-36.2, -7.4], [-35, -12.4], [-27.2, -17.5], [-24.2, -22.9], [-6, -26.5], [0, -30.6], [2.8, -32.6], [10.3, -32.6], [13.3, -30.6], [19, -26.5], [26.4, -23.6], [29.6, -17.2], [29.6, -8], [33, -4.2], [33, 3.8], [29.6, 7.6], [29.6, 16.9], [26.4, 23.1], [19, 26.2], [13.3, 30.2], [10.3, 32.2], [2.8, 32.2], [0, 30.2], [-6, 26.2], [-24.2, 22.3], [-27.2, 16.9], [-35, 11.6], [-36.2, 6.5]]; ring(CH);
  for (const [x, z] of [[-20.4, -29.3], [-12.2, 30.4], [-3.4, 47.3], [22, 47.4], [49, 14], [48, -26.5], [31.4, 32], [31, 47.2]]) solids.push([CX + x, CZ + z, 4.6]); solids.push([CX + 7.7, CZ - 67.2, 3.4], [CX - 175.5, CZ - 44.3, 5.2], [CX - 175.5, CZ - 51.8, 3.6], [CX - 175.5, CZ - 36.8, 3.6]);
}
let busy = 0; const MID = [[0, 0, 40], [-20, 0, 60], [-160, -10, 60]], REACH = [390, 270, 250]; // middle and half width of church, terrace, avenue with gate
export function update() {
  if (!S.G) return; const x = eye.x - CX, z = eye.z - CZ, y = Math.max(0, eye.y - TOP - 40), away = i => Math.hypot(Math.max(0, Math.abs(x - MID[i][0]) - MID[i][2]), z - MID[i][1], y);
  if (!S.state && away(0) < 2000) { S.state = 1; unpack('models/lm-sameba.bin').then(p => { S.parts = p; S.state = 2; }).catch(e => { console.warn('sameba', e.message); S.state = 9; }); }
  if (S.state === 2 && (busy++ % 3 === 0 || S.parts.some((b, i) => b && away(i) < REACH[i])) && turn('sameba')) { // one part at a time, the one beside the rider first; a few pictures apart while all are far
    const i = [0, 1, 2].filter(i => S.parts[i]).sort((a, b) => away(a) - away(b))[0], b = S.parts[i]; if (b) { S.parts[i] = null; const m = mesh(geometry(b), S.tex), g = new T.Group(); g.add(m); g.visible = false; S.G.add(g); S.near[i] = g; if (i) plants(g, i); g.updateMatrixWorld(true); } else S.state = 3; }
  S.near.forEach((g, i) => { const on = away(i) < REACH[i] + (g.visible ? 35 : 0); if (on !== g.visible) { g.visible = on; if (g.userData.green) g.userData.green.visible = on; if (S.far[i]) S.far[i].visible = !on; } });
}
function plants(g, part) { if (S.green) try { const L = {}; for (const [k, x, y, z, s, v] of PLANT) if (x < -104 === (part === 2)) (L[k] ||= []).push([CX + x, isNaN(y) ? W.h(CX + x, CZ + z) - .05 : TOP + y, CZ + z, x * 7.3 + z, s, 0, 0, v]); const G = g.userData.green = new T.Group(); G.visible = false; S.G.parent.add(G); for (const k in L) S.green.put(G, k, L[k]); /* world places: the leaves measure their distance from them */ G.updateMatrixWorld(true); } catch (e) { console.warn('sameba plants', e.message); } }
// by itself: node tools/look.mjs /tmp/sameba js/landmarks/sameba.js spec.json
export async function lab({ scene, tex, p, ground }) {
  ground.visible = false; W = { h: (x, z) => p.h || 0 }; TOP = RISE; ready = true; const G = S.G = new T.Group(); G.position.set(0, RISE, 0); scene.add(G); const gt = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x59603f, roughness: 1 })); gt.position.set(-60, -.03, 0); gt.receiveShadow = true; scene.add(gt);
  const near = (await unpack('models/lm-sameba.bin')).map(b => mesh(geometry(b), tex)), far = (await unpack('models/lm-sameba-far.bin')).map(b => mesh(geometry(b), tex)); near.forEach(m => G.add(m)); far.forEach(m => G.add(m)); material(tex); await new Promise(r => setTimeout(r, 900));
  return (t, s) => { near.forEach(m => { m.visible = !s.far; }); far.forEach(m => { m.visible = !!s.far; }); gt.position.y = s.gy ?? -.03; };
}
