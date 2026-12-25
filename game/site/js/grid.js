import { W } from './world.js';
/* Where every window and door of a house sits. The walls' shader (buildings.js) and the modules that add real frames,
   sills and balconies both take it from here: STYLES is the only table, and gridGLSL below is the same rules word for word.
   Metres. u runs along the wall from e.a to e.b, which is left to right for somebody standing outside; y counts from house.y. */

// Material layers of the wall texture array (textures.js); the first six keep their old numbers
export const LAY = { plaster: 0, brick: 1, concrete: 2, ashlar: 3, tiles: 4, tin: 5, peeling: 6, thinbrick: 7, tuff: 8, eclar: 9, ceramic: 10, rough: 11, whitebrick: 12, wood: 13, bitumen: 14, gravel: 15 };
const L = LAY, WH = [.86, .86, .84], CR = [.74, .69, .58], BR = [.30, .17, .10], DK = [.13, .135, .14], GN = [.23, .30, .25];
// [bay, storey, half width, half height, sill, arch rise, depth, blank share | layer, own colour share, trim, cornice | frame rgb, bars | gallery, loggia share, door half w, half h]
// trim: 0 none, 1 thin plaster band, 2 heavy stone surround. cornice: 0 none, 1 plain, 2 heavy with string courses, 3 with pilasters and rusticated foot.
// bars: 0 single pane, 1 middle post, 2 post + top light, 3 small panes, 4 curtain wall
const s = (bw, fh, ww, wh, sill, arch, rec, bl, lay, own, trim, cor, fr, bars, gal, log, dw, dh) => [bw, fh, ww, wh, sill, arch, rec, bl, lay, own, trim, cor, ...fr, bars, gal, log, dw, dh];
export const STYLES = [
  /* 0 private house */ s(3.3, 3, .58, .7, .9, 0, .14, .14, L.plaster, 0, 1, 0, WH, 1, 0, 0, .5, 1.08), s(3.1, 3, .55, .72, .9, .1, .16, .14, L.brick, .8, 0, 0, BR, 2, 0, 0, .5, 1.08), s(3.5, 3, .6, .68, .9, 0, .14, .22, L.peeling, .1, 0, 0, CR, 2, 0, 0, .5, 1.05), s(3.4, 3, .8, .72, .85, 0, .16, .12, L.rough, 0, 1, 0, DK, 1, 0, 0, .55, 1.1),
  /* 1 old town      */ s(2.5, 3.5, .5, 1, .8, 0, .26, .03, L.peeling, .1, 1, 1, BR, 2, 0, 0, .62, 1.25), s(2.6, 3.5, .5, 1, .8, .16, .28, .04, L.thinbrick, .85, 0, 2, BR, 2, 0, 0, .62, 1.25), s(2.5, 3.5, .5, 1.02, .78, 0, .24, .02, L.plaster, 0, 2, 2, CR, 2, 0, 0, .62, 1.25), s(2.3, 3.4, .48, .95, .85, 0, .24, .03, L.plaster, .05, 1, 1, GN, 2, 1, 0, .6, 1.2),
  /* 2 grand avenue  */ s(3, 4.1, .6, 1.18, .85, 0, .32, 0, L.plaster, 0, 2, 3, BR, 2, 0, 0, .85, 1.45), s(3.1, 4.1, .6, 1.2, .85, .5, .34, 0, L.ashlar, .55, 2, 3, BR, 2, 0, 0, .85, 1.45), s(3.2, 4, .66, 1.1, .85, 0, .32, 0, L.eclar, .7, 2, 3, CR, 2, 0, 0, .85, 1.45), s(2.9, 4.1, .58, 1.2, .8, .25, .32, 0, L.thinbrick, .8, 2, 3, WH, 2, 0, 0, .85, 1.45),
  /* 3 soviet block  */ s(3.2, 3, .72, .7, .88, 0, .15, .02, L.concrete, .15, 0, 0, WH, 1, 0, .5, .7, 1.08), s(3.1, 3, .7, .7, .88, 0, .15, .02, L.whitebrick, .6, 0, 0, WH, 1, 0, .48, .7, 1.08), s(3.3, 3, .74, .7, .88, 0, .16, .02, L.ceramic, .35, 0, 0, CR, 1, 0, .5, .7, 1.08), s(3.2, 3, .72, .72, .86, 0, .18, .02, L.eclar, .7, 0, 1, CR, 1, 0, .42, .7, 1.08),
  /* 4 modern        */ s(1.5, 3.6, .7, 1.66, .1, 0, .05, 0, L.concrete, 0, 0, 0, DK, 4, 0, 0, .9, 1.2), s(3.3, 3.2, .95, 1.1, .3, 0, .18, .02, L.plaster, 0, 0, 0, DK, 1, 0, .45, .9, 1.15), s(3.6, 3.3, 1.2, .85, .75, 0, .16, .02, L.ceramic, .2, 0, 0, DK, 1, 0, .3, .9, 1.15), s(3.4, 3.2, .85, 1.1, .3, 0, .18, .02, L.rough, 0, 0, 0, DK, 1, 0, .5, .9, 1.15),
  /* 5 shed, garage  */ s(4.4, 3, .5, .32, 1.75, 0, .1, .6, L.concrete, .4, 0, 0, DK, 1, 0, 0, 1.25, 1.1), s(4.2, 3, .5, .32, 1.75, 0, .12, .55, L.brick, .8, 0, 0, BR, 1, 0, 0, 1.25, 1.1), s(4.6, 3, .5, .3, 1.8, 0, .06, .85, L.tin, .3, 0, 0, DK, 0, 0, 0, 1.25, 1.1), s(4.2, 3, .5, .32, 1.75, 0, .1, .6, L.whitebrick, .6, 0, 0, CR, 1, 0, 0, 1.25, 1.1),
  /* 6 church        */ s(4, 9, .24, 1.5, 3, .22, .36, 0, L.tuff, .7, 2, 1, BR, 3, 0, 0, .7, 1.3), s(4, 9, .24, 1.5, 3, .22, .36, 0, L.ashlar, .7, 2, 1, BR, 3, 0, 0, .7, 1.3), s(4, 9, .24, 1.5, 3, .22, .36, 0, L.eclar, .7, 2, 1, BR, 3, 0, 0, .7, 1.3), s(4, 9, .24, 1.5, 3, .22, .36, 0, L.thinbrick, .9, 0, 1, BR, 3, 0, 0, .7, 1.3),
  /* 7 civic, shops  */ s(3, 3.7, 1.05, .95, .85, 0, .2, .02, L.plaster, 0, 0, 1, WH, 2, 0, 0, .9, 1.25), s(3.1, 3.7, 1, .95, .85, 0, .22, .02, L.eclar, .7, 0, 1, DK, 1, 0, 0, .9, 1.25), s(3, 3.7, 1.08, .95, .85, 0, .18, .02, L.ceramic, .3, 0, 0, DK, 1, 0, 0, .9, 1.25), s(3, 3.7, .9, 1, .85, 0, .2, .02, L.rough, 0, 1, 1, WH, 2, 0, 0, .9, 1.25),
];
const GAB = [.25, .3, 0, .65, .15, .5, 0, .04];   // share of short walls that stay blind
const fl = Math.floor, mn = Math.min, mx = Math.max;
// The same 32-bit scrambling runs on the graphics card, so both sides always agree
export const hash = (a, b, c) => { let x = Math.imul(a, 0x9E3779B1) ^ Math.imul(b, 0x85EBCA77) ^ Math.imul(c, 0xC2B2AE3D); x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D); x ^= x >>> 12; x = Math.imul(x, 0x297A2D39); x ^= x >>> 15; return (x >>> 8) / 16777216; };
export const styleOf = (kind, seed) => mn(kind, 7) * 4 + fl(hash(seed, 7, 91) * 4);

// Adds to each edge: j number, gab blind short wall, g0/g1 ground height at both ends (from house.y), door bay (-1: none), per entrances repeat.
export function dress(h, face) {
  const E = h.E, S = STYLES[h.st = styleOf(h.k, h.seed)], air = (h.mh || 0) > .5; let top = 0, blind = 0; for (const e of E) top = mx(top, e.l);
  for (let j = 0; j < E.length; j++) {
    const e = E[j]; e.j = j & 15; e.gab = !e.shop && !e.open && e.l < 15 && e.l < top * .62 && hash(h.seed, e.j, 77) < GAB[mn(h.k, 7)] ? 1 : 0; e.door = -1; e.per = 1000;
    if (e.gab) { const p = E[(j + E.length - 1) % E.length], q = E[(j + 1) % E.length], flat = o => o.nx * e.nx + o.nz * e.nz > .75; if (flat(p) || flat(q) || h.k === 3 && ++blind > 2) e.gab = 0; } // a facet of a bent front is no blind end wall, and a block has two ends
    if (air) e.g0 = e.g1 = h.mh; else if (e.g0 === undefined) { e.g0 = W.h ? W.h(e.a[0], e.a[1]) - h.y : 0; e.g1 = W.h ? W.h(e.b[0], e.b[1]) - h.y : 0; }
  }
  if (air) return h;
  // the front door is in the longest wall that looks at the street
  let best = null, bs = -1; for (const e of E) { if (e.l < 2.4 || e.gab) continue; const q = (face ? mx(0, e.nx * face[0] + e.nz * face[1]) : 1) * mn(e.l, 24); if (q > bs) { bs = q; best = e; } }
  for (const e of E) if (e.shop || e === best) { const n = mx(1, fl(e.l / S[0] + .25)); if (h.k === 3 && n > 7) { e.per = 6; e.door = 2 + fl(hash(h.seed, e.j, 55) * 3); } else e.door = fl(hash(h.seed, e.j, 55) * n); }
  return h;
}
export const TYPE = ['blank', 'window', 'loggia', 'glazed', 'gallery', 'curtain', 'shop', 'door', 'gate'];
// grid(house, edge): house and edge as Buildings.tile() hands them out
export function grid(h, e) {
  if (e.j === undefined) dress(h);
  const S = STYLES[h.st], k = mn(h.k, 7), H = h.H, L = e.l, es = h.seed * 16 + e.j, n = mx(1, fl(L / S[0] + .25)), b = L / n, church = k === 6, floors = church ? 1 : mx(1, fl(H / S[1] + .35)), fh = H / floors;
  const sill = church ? H * .4 : mn(S[4], fh * .32), wh = church ? mn(S[3], H * .2) : mn(S[3], (fh - sill - .3) * .5), ww = mn(S[2], S[15] > 3.5 ? b * .47 : b * .42), arch = mn(S[5], ww);
  const g = i => e.g0 + (e.g1 - e.g0) * (i + .5) / n, narrow = L < 1.9, isDoor = i => e.door >= 0 && (e.shop ? i === e.door : i % e.per === e.door), dw = mn(S[18], b * .45), dh = mn(S[19], (H - .5) * .5), stop = mn(2.85, fh - .2);
  const gallery = S[16] > .5 && !e.gab && L > 4 && hash(es, 3, 17) < .6;
  const doorAt = i => !isDoor(i) || e.shop || g(i) + 2 * dh + .2 > H ? null : { i, u: (i + .5) * b, y: g(i) + dh, w: 2 * dw, h: 2 * dh, kind: k === 5 ? 'gate' : 'door', arch: 0, blank: false };
  const shopAt = i => { const y0 = g(i) + .25; return !e.shop || narrow || stop - y0 < 1 ? null : { i, u: (i + .5) * b, y: (y0 + stop) / 2, w: b * .88, h: stop - y0, kind: 'shop', door: isDoor(i), arch: 0, blank: false }; };
  const win = (i, f) => {
    const r = hash(i, f, es), r2 = hash(i + 4096, f, es), o = { i, f, u: (i + .5) * b, y: f * fh + sill + wh, w: 2 * ww, h: 2 * wh, arch, kind: 'window', blank: true, r, r2 };
    if (f >= 1 && !narrow && !e.gab && S[17] > 0 && L > 7 && hash(i, 999, es) < S[17]) { const y0 = S[15] > .5 && k === 4 ? .12 : 1.02; o.kind = r > .42 ? 'glazed' : 'loggia'; o.arch = 0; o.w = b * .9; o.h = fh - .28 - y0; o.y = f * fh + y0 + o.h / 2; }
    else if (gallery && f >= 1) { o.kind = 'gallery'; o.arch = 0; o.w = b - .14; o.h = fh - 1.2; o.y = f * fh + .95 + o.h / 2; }
    else if (S[15] > 3.5) o.kind = 'curtain';
    const d = doorAt(i), gi = g(i), up = o.y + o.h / 2 - gi - .32;
    if (o.kind === 'window' && wh >= .22 && o.h > up && up > .95) { o.y += (o.h - up) / 2; o.h = up; } // the street climbs past the sill: a lower window with its foot above the pavement, not a blank wall
    const lo = o.y - o.h / 2;
    o.blank = f >= floors || narrow || wh < .22 || lo < gi + (o.kind === 'curtain' ? .02 : .3) || r2 < S[7] && o.kind === 'window' || !!e.gab && r2 < .85 || e.shop && lo < stop + .3 || !!d && lo < gi + 2 * dh + .25;
    if (o.blank) o.kind = 'blank'; return o;
  };
  const f0 = fl(mn(e.g0, e.g1) / fh);
  return { style: h.st, layer: S[8], trim: S[10], cornice: S[11], frame: S.slice(12, 15), bars: S[15], n, b, fh, floors, f0, ww: 2 * ww, wh: 2 * wh, sill, arch, rec: S[6], ground: g, shopTop: stop, win, door: doorAt, shop: shopAt,
    // every opening that is really there
    all(out = []) { for (let i = 0; i < n; i++) { const a = doorAt(i), c = shopAt(i); if (a) out.push(a); if (c) out.push(c); for (let f = f0; f < floors; f++) { const w = win(i, f); if (!w.blank) out.push(w); } } return out; } };
}
// World point of (u, y) on a wall, d metres in front of it
export const place = (h, e, u, y, d = 0, o = [0, 0, 0]) => { const t = u / e.l; o[0] = e.a[0] + (e.b[0] - e.a[0]) * t + e.nx * d; o[1] = h.y + y; o[2] = e.a[1] + (e.b[1] - e.a[1]) * t + e.nz * d; return o; };

// uS: STYLES as a 5×32 float picture. vertex: house → flat numbers of the wall; fragment: point → opening.
export const styleData = () => { const d = new Float32Array(32 * 20); STYLES.forEach((r, i) => d.set(r, i * 20)); return d; };
export const gridGLSL = `
uint hx(uint a,uint b,uint c){ uint x=(a*0x9E3779B1u)^(b*0x85EBCA77u)^(c*0xC2B2AE3Du); x^=x>>15; x*=0x2C1B3C6Du; x^=x>>12; x*=0x297A2D39u; x^=x>>15; return x>>8; }
float hs(int a,int b,int c){ return float(hx(uint(a),uint(b),uint(c)))/16777216.; }
uniform highp sampler2D uS; vec4 sty(int s,int r){ return texelFetch(uS,ivec2(r,s),0); }`;
// Needs: kind k, seed, edge number j, wall length L, height H, bits (1 shop, 2 blind). Fills gA=(n,b,fh,floors) gB=(ww,wh,sill,arch) gC=(style,edge seed,bits,rec)
export const gridVert = `${gridGLSL}
void gridWall(int k,int seed,int j,float L,float H,int bits,out vec4 gA,out vec4 gB,out vec4 gC){
  k=min(k,7); int st=k*4+int(floor(hs(seed,7,91)*4.)); vec4 a=sty(st,0),c=sty(st,1),d=sty(st,3),e=sty(st,4); float n=max(1.,floor(L/a.x+.25)), b=L/n, nf=k==6?1.:max(1.,floor(H/a.y+.35)), fh=H/nf;
  float sill=k==6?H*.4:min(c.x,fh*.32), wh=k==6?min(a.w,H*.2):min(a.w,(fh-sill-.3)*.5), ww=min(a.z,b*(d.w>3.5?.47:.42)); int es=seed*16+j;
  if(e.x>.5&&(bits&2)==0&&L>4.&&hs(es,3,17)<.6) bits|=4;
  gA=vec4(n,b,fh,nf); gB=vec4(ww,wh,sill,min(c.y,ww)); gC=vec4(float(st),float(es),float(bits),c.z); }
const float GAB[8]=float[8](${GAB.map(v => v.toFixed(3)).join(',')});`;
export const gridFrag = `${gridGLSL}
// Opening at point p of a wall: centre, half size, arch, type (index in TYPE). gG=(ground left, ground right, door bay, repeat)
struct Open{ vec2 c,h; float arch; int t; float r,r2; bool door; };
Open opening(vec2 p,float L,float H,vec4 gA,vec4 gB,vec4 gC,vec4 gG,vec4 s1,vec4 s3,vec4 s4){
  int k=int(gC.x)/4, es=int(gC.y+.5), bits=int(gC.z+.5), i=int(clamp(floor(p.x/gA.y),0.,gA.x-1.)), f=int(floor(p.y/gA.z)); bool shop=(bits&1)!=0, gab=(bits&2)!=0, narrow=L<1.9;
  float b=gA.y, fh=gA.z, u=(float(i)+.5)*b, g=mix(gG.x,gG.y,(float(i)+.5)/gA.x), stop=min(2.85,fh-.2), dh=min(s4.w,(H-.5)*.5); bool isd=gG.z>=0.&&(shop?i==int(gG.z+.5):i%int(gG.w+.5)==int(gG.z+.5));
  Open o; o.r=hs(i,f,es); o.r2=hs(i+4096,f,es); o.door=isd; o.arch=0.; o.t=0; o.c=vec2(u,-99.); o.h=vec2(.1);
  if(shop&&p.y<stop+.14){ float y0=g+.25; o.c=vec2(u,(y0+stop)*.5); o.h=vec2(b*.44,(stop-y0)*.5); o.t=(narrow||stop-y0<1.)?0:6; o.r=hs(i,0,es); o.r2=hs(i+4096,0,es); return o; }
  bool dr=isd&&!shop&&g+2.*dh+.2<=H; if(dr&&p.y<g+2.*dh+.12){ o.c=vec2(u,g+dh); o.h=vec2(min(s4.z,b*.45),dh); o.t=k==5?8:7; o.r=hs(i,777,es); return o; }
  o.t=1; o.c=vec2(u,float(f)*fh+gB.z+gB.y); o.h=gB.xy; o.arch=gB.w;
  if(f>=1&&!narrow&&!gab&&s4.y>0.&&L>7.&&hs(i,999,es)<s4.y){ float y0=k==4?.12:1.02, hh=fh-.28-y0; o.t=o.r>.42?3:2; o.arch=0.; o.h=vec2(b*.45,hh*.5); o.c.y=float(f)*fh+y0+hh*.5; }
  else if((bits&4)!=0&&f>=1){ o.t=4; o.arch=0.; o.h=vec2(b*.5-.07,(fh-1.2)*.5); o.c.y=float(f)*fh+.95+o.h.y; }
  else if(s3.w>3.5) o.t=5;
  float up=o.c.y+o.h.y-g-.32; if(o.t==1&&gB.y>=.22&&o.h.y*2.>up&&up>.95){ o.c.y+=o.h.y-up*.5; o.h.y=up*.5; }
  float lo=o.c.y-o.h.y; if(f>=int(gA.w+.5)||narrow||gB.y<.22||lo<g+(o.t==5?.02:.3)||(o.r2<s1.w&&o.t==1)||(gab&&o.r2<.85)||(shop&&lo<stop+.3)||(dr&&lo<g+2.*dh+.25)) o.t=0;
  return o; }`;
