// The Chronicle of Georgia above the Tbilisi Sea: sixteen bronze pillars on a stepped podium. Also the small tool set (Mk, skin, Site, spot) that modernicons.js builds with.
import * as T from '../../lib/three.module.js';
import { W, rand } from '../world.js';
import { deck, wall as stopWall, walls } from '../solids.js';
import { Kit } from '../kit.js';
import { shared } from '../sky.js';
import { SCALE } from '../textures.js';

export const LL = (lon, lat) => [(lon - 44.8015) * 111320 * Math.cos(41.6934 * Math.PI / 180), (41.6934 - lat) * 111060], unLL = (x, z) => [x / (111320 * Math.cos(41.6934 * Math.PI / 180)) + 44.8015, 41.6934 - z / 111060];
const STILL = new URLSearchParams(location.search).has('still') || /lab\.html/.test(location.pathname);
// Layers of tex.wall used here; 100 + seed is a window pane, 200 a lamp, 300 water
export const L = { plaster: 0, concrete: 2, ashlar: 3, tin: 5, tuff: 8, eclar: 9, ceramic: 10, rough: 11, bitumen: 14, gravel: 15, wood: 13, plain: 50, bronze: 52, glass: 100, lamp: 200, water: 300, foam: 301 };

// Kit with a surface for every part, and faces with their own corner shade
export class Mk extends Kit {
  constructor() { super(); this.L = []; this.l = 0; this.R = rand(11); this._a = new T.Vector3(); this._n = new T.Vector3(); }
  lay(n, c) { this.l = n; return c === undefined ? this : this.color(c); }
  add(g) { const n = this.n; super.add(g); for (let i = n; i < this.n; i++) this.L.push(this.l); this.m = this.stack.length ? this.stack.at(-1) : new T.Matrix4(); return this; } // a part is placed once: afterwards the pen is back at the frame
  // four corners, seen anticlockwise; s = light at each corner
  quad(a, b, c, d, s = 1) {
    const e = this.m.elements, o = this.n, P = this.P, q = [a, b, c, d]; for (const [x, y, z] of q) P.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    let i = o * 3, ax = P[i + 6] - P[i], ay = P[i + 7] - P[i + 1], az = P[i + 8] - P[i + 2], bx = P[i + 9] - P[i + 3], by = P[i + 10] - P[i + 4], bz = P[i + 11] - P[i + 5], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1;
    for (let j = 0; j < 4; j++) { const k = s.length ? s[j] : s; this.N.push(nx / l, ny / l, nz / l); this.C.push(this.c.r * k, this.c.g * k, this.c.b * k); this.L.push(this.l); } this.I.push(o, o + 1, o + 2, o, o + 2, o + 3); this.n += 4; return this;
  }
  rect(x0, y0, x1, y1, z = 0, s = 1) { return this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], s); }
  pane(x0, y0, x1, y1, z) { const l = this.l; this.l = L.glass + this.R() * .98; this.rect(x0, y0, x1, y1, z); this.l = l; return this; }
  // hole in a wall at z = 0: sides, glass set back, frame bars
  hole(x0, y0, x1, y1, d, o = {}) {
    const c = this.c, l = this.l; this.quad([x0, y0, 0], [x0, y0, -d], [x0, y1, -d], [x0, y1, 0], [.9, .5, .4, .7]).quad([x1, y0, -d], [x1, y0, 0], [x1, y1, 0], [x1, y1, -d], [.5, .9, .7, .4]).quad([x0, y0, 0], [x1, y0, 0], [x1, y0, -d], [x0, y0, -d], [1, 1, .7, .7]).quad([x0, y1, -d], [x1, y1, -d], [x1, y1, 0], [x0, y1, 0], [.35, .35, .6, .6]);
    if (o.open) return this; this.pane(x0, y0, x1, y1, -d); const f = o.f ?? .05, nx = o.nx ?? 2, z = -d + .04; this.lay(L.plain, o.frame ?? 0x3a3d3e);
    for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, a = Math.max(x0, x - f), b = Math.min(x1, x + f); this.rect(a, y0, b, y1, z); } for (const y of [y0 + f, y1 - f, ...(o.bar ? [y0 + (y1 - y0) * o.bar] : [])]) this.rect(x0, y - f, x1, y + f, z);
    this.c = c; this.l = l; return this;
  }
  // a wall w wide from y0 up with rows × cols openings; on(i, j) may answer null (blind), or its own options
  facade(w, y0, fh, rows, cols, o) {
    const b = w / cols, ww = o.w, wh = o.h, si = o.sill, d = o.d ?? .2, l = this.l, cc = this.c, base = () => { this.l = l; this.c = cc; }; for (let j = 0; j < rows; j++) {
      const y = y0 + j * fh; this.rect(-w / 2, y, w / 2, y + si, 0); this.rect(-w / 2, y + si + wh, w / 2, y + fh, 0, [.93, .93, 1, 1]); let x = -w / 2;
      for (let i = 0; i < cols; i++) { const c = -w / 2 + (i + .5) * b, q = o.on ? o.on(i, j) : {}; if (q === null) continue; this.rect(x, y + si, c - ww / 2, y + si + wh, 0); x = c + ww / 2; this.hole(c - ww / 2, y + si, c + ww / 2, y + si + wh, q.d ?? d, { ...o, ...q }); if (o.after) { o.after(this, c, y, i, j, q); base(); } } this.rect(x, y + si, w / 2, y + si + wh, 0);
    } return this;
  }
  // upright walls round a closed outline [[x,z]…] (any turn), and its lid
  prism(P, y0, y1, o = {}) {
    let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A > 0) P = [...P].reverse(); const lo = typeof y0 === 'function' ? y0 : () => y0, s = o.low ?? .75;
    P.forEach((p, i) => { const q = P[(i + 1) % P.length]; this.quad([p[0], lo(...p), p[1]], [q[0], lo(...q), q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [s, s, 1, 1]); }); if (o.lid !== false) this.lid(P, y1, o.up ?? 1); return this;
  }
  lid(P, y, up = 1, s = 1) { const c = this.c, tri = T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[0], p[1])), []), g = new T.BufferGeometry(), A = [], N = []; for (const t of tri) { const [a, b, d] = t.map(i => P[i]), cr = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); for (const q of cr * up > 0 ? [a, d, b] : [a, b, d]) { A.push(q[0], y, q[1]); N.push(0, up, 0); } } g.setAttribute('position', new T.Float32BufferAttribute(A, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); if (s !== 1) this.c = c.clone().multiplyScalar(s); this.add(g); this.c = c; return this; }
  // straight stairs down along +x from (0, 0), as wide as w; stop(x, z) = ground
  stairs(w, ground, o = {}) { const r = o.r ?? .15, t = o.t ?? .36; let n = 0; for (; n < (o.max ?? 90); n++) { const x = n * t, y = -n * r; if (y < Math.min(ground(x, -w / 2), ground(x, 0), ground(x, w / 2)) - .1) break; this.quad([x, y - r, w / 2], [x, y - r, -w / 2], [x, y, -w / 2], [x, y, w / 2], [.6, .6, .95, .95]).quad([x, y - r, w / 2], [x + t, y - r, w / 2], [x + t, y - r, -w / 2], [x, y - r, -w / 2], [.72, 1, 1, .72]); } return n * t; }
  geo() { const g = super.geo(); g.setAttribute('aL', new T.Float32BufferAttribute(this.L, 1)); return g; }
}

const NIGHT = `
 float fl=uFlood.w*uNight*exp(-max(vLp.y-uFy.x,0.)/uFy.y)*(.35+.65*smoothstep(-1.,.2,vLn.y+.3)*(1.-smoothstep(.6,1.,vLn.y)));`;
const mats = new Map();
// One material for everything built of stone, concrete, glass: picks its layer of tex.wall by part. flood = [colour, strength, foot, reach] for the night.
export function skin(tex, flood) {
  const key = JSON.stringify(flood || 0); if (mats.has(key)) return mats.get(key); const c = new T.Color(flood?.[0] ?? 0xffd9a0), m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.FrontSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTex: { value: tex.wall }, uNor: { value: tex.wallN }, uNight: shared.uNight, uTime: shared.uTime, uFlood: { value: new T.Vector4(c.r, c.g, c.b, flood?.[1] ?? 0) }, uFy: { value: new T.Vector2(flood?.[2] ?? 0, flood?.[3] ?? 10) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aL; varying float vL; varying vec3 vLp,vLn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aL; vLp=position; vLn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2DArray uTex,uNor; uniform float uNight,uTime; uniform vec4 uFlood; uniform vec2 uFy; uniform mat3 normalMatrix; varying float vL; varying vec3 vLp,vLn;
const float SC[16]=float[16](${SCALE.map(v => v.toFixed(3)).join(',')});
float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
vec4 gN; vec3 gU,gV,gE;`).replace('#include <color_fragment>', `#include <color_fragment>
 gE=vec3(0.); gN=vec4(.5,.5,1.,.8); vec3 an=abs(vLn); vec2 uv; if(an.y>.72){ uv=vLp.xz; gU=vec3(1,0,0); gV=vec3(0,0,1); } else if(an.x>an.z){ uv=vec2(-vLp.z*sign(vLn.x),vLp.y); gU=vec3(0,0,-sign(vLn.x)); gV=vec3(0,1,0); } else { uv=vec2(vLp.x*sign(vLn.z),vLp.y); gU=vec3(sign(vLn.z),0,0); gV=vec3(0,1,0); }
 if(vL<49.){ int l=int(vL+.5); vec3 q=vec3(uv*SC[l],float(l)); diffuseColor.rgb*=texture(uTex,q).rgb*2.5; gN=texture(uNor,q); diffuseColor.rgb*=.55+.45*gN.b;
  float b=vn(uv*.21)+.5*vn(uv*.9), run=an.y<.5?vn(vec2(uv.x*1.7,uv.y*.12))*vn(uv*vec2(.5,.06)+7.):0.; diffuseColor.rgb*=.86+.2*b-.42*run*run; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.98,.86),b*.4); }
 else if(vL>=299.){ bool fo=vL>300.5; float w1=vn(uv*vec2(3.,fo?.5:3.)+vec2(0,uTime*(fo?4.:.6))),w2=vn(uv*7.-uTime*.8); gN=vec4(vec2(w1,w2)*.12+.44,1.,fo?.35:.05); diffuseColor.rgb*=fo?.45+.75*w1*w1+.2*w2:1.; }
 else if(vL>=199.){ gE=diffuseColor.rgb*(.12+3.6*uNight); }
 else if(vL>=99.){ float s=fract(vL),e=fract(s*37.7); vec3 day=mix(vec3(.035,.042,.046),vec3(.20,.19,.165),step(.62,e)*(.4+.6*e)); diffuseColor.rgb=day; gN.a=.07; float lit=step(1.-.42*uNight,fract(s*91.3)); gE=mix(vec3(1.,.62,.28),vec3(.85,.92,1.),step(.86,fract(s*13.1)))*lit*uNight*(.35+.5*e); }
 else if(vL>51.){ float b=vn(uv*1.3),c=vn(vec2(uv.x*3.,uv.y*.35)); diffuseColor.rgb*=mix(vec3(.75),vec3(1.35,1.6,1.45),smoothstep(.45,.9,b*.5+c*.6)); gN=vec4(vec2(vn(uv*5.),vn(uv*5.+9.))*.16+.42,1.,.42+.2*c); }
 else gN.a=.45;${NIGHT}
 gE+=vL<99.?diffuseColor.rgb*uFlood.rgb*fl:vec3(0.);`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vL<49.?clamp(gN.a,.3,1.):gN.a;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 sl=(gN.rg-.5)*(vL<49.?1.7:vL>51.&&vL<53.||vL>299.?1.:0.); normal=normalize(normalMatrix*normalize(vLn+gU*sl.x+gV*sl.y)); }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=gE;');
  };
  mats.set(key, m); return m;
}

// A place with a light version that is always there and a rich one: built when the eye comes near, shown inside `reach`
export class Site extends T.LOD {
  constructor(far, near, reach = 350, load = 900) { super(); this.reach = reach; this.load = load; this.make = near; this.addLevel(far, 0); this._p = new T.Vector3(); }
  update(cam) {
    if (this.make) { this._p.setFromMatrixPosition(cam.matrixWorld); const d = this._p.distanceTo(this._q ||= new T.Vector3().setFromMatrixPosition(this.matrixWorld)); if (d < this.load || STILL && d < 3000) { const f = this.make; this.make = null; const put = g => { g.userData.sort = 1; const far = this.levels[0].object; this.levels.length = 0; this.addLevel(g, 0); this.addLevel(far, this.reach, .04); this.updateMatrixWorld(true); }, go = () => { const g = f(); g.then ? g.then(put, e => { console.warn('landmark stays simple', e); }) : put(g); }; STILL ? go() : (window.requestIdleCallback || setTimeout)(go, { timeout: 1500 }); } }
    super.update(cam);
  }
}
export const spot = (o) => { const g = new T.Group(); g.add(...[o].flat()); g.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); return g; };
// Takes generated houses away by number and moves trees out of the way. Runs when main asks for `clear` (the land is loaded, no tree is planted yet).
export const clearing = (list, trees) => ({ *[Symbol.iterator]() { if (!W.b) return; if (trees) { const t = W.t; for (let i = 0; i < t.n; i++) { const p = trees(t.x[i], t.z[i]); if (p) { t.x[i] = p[0]; t.z[i] = p[1]; } } } for (const i of list) { const [a, b] = unLL(W.b.x[i], W.b.z[i]); yield [a, b, .3]; } } });
export const away = (cx, cz, r, th = 0, rz = r) => (x, z) => { if (Math.abs(x - cx) > r * 1.5 + rz && Math.abs(z - cz) > r * 1.5 + rz) return null; const c = Math.cos(th), s = Math.sin(th), u = ((x - cx) * c - (z - cz) * s) / r, v = ((x - cx) * s + (z - cz) * c) / rz, m = Math.max(Math.abs(u), Math.abs(v)); if (m >= 1) return null; const k = (1.02 + .12 * m) / Math.max(m, .05), a = u * k * r, b = v * k * rz; return [cx + a * c + b * s, cz - a * s + b * c]; };
export const block = (solids, x, z, r) => solids.push([x, z, r]);

// ---------- the Chronicle ----------
const TH = .188, C0 = [739.8 + 7.04, -8573.8 + 1.25], SW = 5.2; let Y0 = 0; // the platform lies just above the top of the hill, whatever the land survey says
const topOf = (cx, cz, a, b) => { let y = -1e9; for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) y = Math.max(y, W.h(cx + i / 10 * a, cz + j / 10 * b)); return y; };
const ID = [42297, 42298, 42299, 42300, 42301, 42302, 42303, 42304, 42305, 43679, 43680, 43681, 43682, 43683, 43684, 43685, 43686, 43687, 43688, 43689, 43690, 43691, 43692, 43693, 43694, 43695, 43696, 43697, 43698, 43699, 43700, 43701, 43702, 43703, 43704, 43705, 43706, 43707, 43708, 43709, 43710, 43711, 43712, 43713, 43719, 43720, 43721];
export const ids = ['chronicle'];
export const clear = clearing(ID, away(C0[0], C0[1], 66, TH, 43));
const PIL = [[-1, -2], [0, -2], [1, -2], [1, -1], [2, -1], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2], [-1, 2], [-1, 1], [-2, 1], [-2, 0], [-2, -1], [-1, -1]], D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const TALL = ['king', 'nino', 'warrior', 'saint', 'queen'], SCENE = ['nativity', 'rider', 'supper', 'crucifixion', 'boat'];
let bronze;
function bronzeMat(maps) {
  bronze ||= new T.MeshStandardMaterial({ vertexColors: true, color: 0x2e2a24, roughness: .5, metalness: .35 }); if (maps) { [bronze.map, bronze.normalMap] = maps; bronze.color.set(0xe3cda8); bronze.normalScale.set(1.15, 1.15); bronze.needsUpdate = true; }
  bronze.onBeforeCompile = s => { Object.assign(s.uniforms, { uNight: shared.uNight }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp,vLn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp=position; vLn=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying vec3 vLp,vLn;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.4)*uNight*1.5*exp(-max(vLp.y,0.)/13.)*clamp(.55-.6*normal.y,.1,1.2);'); };
  return bronze;
}
const loadMaps = () => Promise.all([['a', 1], ['n', 0]].map(async ([k, c]) => { const t = await new T.TextureLoader().loadAsync(`tex/lm-chron-${k}.webp`); if (c) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }));
// pillars: rich (P = the sculpted panels) or as plain faces with the same pictures
function pillars(P, atlas) {
  const A = { p: [], n: [], u: [], c: [], i: [] }; let n = 0;
  const panel = (ox, oy, oz, dx, dz, w, h, name, flip, deep) => { // origin = lower left seen from outside, (dx,dz) to the right
    const q = P?.[name], [au, av, aw, ah] = atlas[name], nx = -dz, nz = dx, e = .0012, sh = y => .72 + .28 * Math.min(1, y / 9); const V = q ? q.p : [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], I = q ? q.i : [0, 1, 2, 0, 2, 3];
    for (let k = 0; k < V.length; k += 3) { const s = flip ? 1 - V[k] : V[k], d = V[k + 2] / 100 * deep, y = oy + V[k + 1] * h; A.p.push(ox + dx * s * w - nx * d, y, oz + dz * s * w - nz * d); A.n.push(-nx, 0, -nz); A.u.push(au + e + V[k] * (aw - 2 * e), 1 - (av + e + (1 - V[k + 1]) * (ah - 2 * e))); const c = sh(y); A.c.push(c, c, c); }
    for (let k = 0; k < I.length; k += 3) flip ? A.i.push(n + I[k], n + I[k + 2], n + I[k + 1]) : A.i.push(n + I[k], n + I[k + 1], n + I[k + 2]); n += V.length / 3;
  };
  const key = (a, b) => a + ',' + b, set = new Set(PIL.map(p => key(...p))), side = (cx, cz, k, hw, hd, y, h, name, flip, deep, from = -hw, to = hw) => { const [a, b] = D4[k]; panel(cx + a * hd + b * from, y, cz + b * hd - a * from, b, -a, to - from, h, name, flip, deep); };
  PIL.forEach(([a, b], i) => {
    const x = a * 10, z = b * 10; for (let k = 0; k < 4; k++) { const s = i * 7 + k * 3, h = SW / 2; side(x, z, k, h, h, 1.3, 5.2, SCENE[(i * 2 + k) % 5], s % 2, 1); side(x, z, k, h, h, 6.5, 10.35, TALL[(i + k * 2) % 5], (s >> 1) % 2, 1); side(x, z, k, h, h, 16.85, 10.35, TALL[(i * 2 + k + 1) % 5], (s >> 2) % 2, 1); }
    // head of the pillar: a block that reaches out to its two neighbours, a hand's width short of theirs
    const hh = 3.35, r = 4.86, top = 33.2 + ((i * 5) % 3) * .12, y = 27.2, on = D4.map(([p, q]) => set.has(key(a + p, b + q)));
    for (let k = 0; k < 4; k++) { let f = -hh, t = hh; const left = D4[k][1] ? (D4[k][1] > 0 ? on[2] : on[0]) : (D4[k][0] > 0 ? on[1] : on[3]), right = D4[k][1] ? (D4[k][1] > 0 ? on[0] : on[2]) : (D4[k][0] > 0 ? on[3] : on[1]); if (left) f = -r; if (right) t = r;
      if (on[k]) { side(x, z, k, hh, r, y, top - y, 'capital', 0, 0); for (const [m, g] of [[left, -1], [right, 1]]) if (!m) continue; else side(x, z, k, hh, hh, y, top - y, 'capital', 0, 0, g < 0 ? -r : hh, g < 0 ? -hh : r); }
      else { const mid = (f + t) / 2; side(x, z, k, hh, hh, y, top - y, 'capital', 0, 1, f, mid); side(x, z, k, hh, hh, y, top - y, 'capital', 1, 1, mid, t); } }
    // top and underside
    const [au, av, aw, ah] = atlas.capital, lid = (x0, z0, x1, z1, yy, up, c) => { const Q = up > 0 ? [[x0, z1], [x1, z1], [x1, z0], [x0, z0]] : [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; Q.forEach(([p, q], j) => { A.p.push(x + p, yy, z + q); A.n.push(0, up, 0); A.u.push(au + aw * (.12 + .76 * (j === 1 || j === 2)), 1 - av - ah * (.55 + .05 * (j > 1))); A.c.push(c, c, c); }); A.i.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
    for (const [yy, u, c] of [[top, 1, 1], [y, -1, .45]]) { lid(-hh, -hh, hh, hh, yy, u, c); D4.forEach(([p, q], k) => on[k] && (p ? lid(p > 0 ? hh : -r, -hh, p > 0 ? r : -hh, hh, yy, u, c) : lid(-hh, q > 0 ? hh : -r, hh, q > 0 ? r : -hh, yy, u, c))); }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(A.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(A.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(A.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(A.c, 3)); g.setIndex(A.i); return g;
}
const UV = {}; for (const [k, a, b, h] of [['king', 0, 0, 2], ['queen', 0, 1, 2], ['warrior', 1, 0, 2], ['saint', 1, 1, 2], ['nino', 2, 0, 2], ['nativity', 2, 2, 1], ['crucifixion', 2, 3, 1], ['supper', 3, 0, 1], ['rider', 3, 1, 1], ['boat', 3, 2, 1], ['capital', 3, 3, 1]]) UV[k] = [a / 4, b * h / 4, .25, h / 4];

const oct = (a, b, c, d, e = 8.5) => [[-a, -b], [a, -b], [c, -d], [c + 3, -e], [c + 3, e], [c, d], [a, b], [-a, b], [-c, d], [-c - 3, e], [-c - 3, -e], [-c, -d]];
function podium(k, H, rich) {
  const st = 0x9b9284, P1 = oct(22, 31.6, 35, 23), P2 = [[-24, -39], [24, -39], [38, -30], [52, -21], [52, 21], [38, 30], [24, 39], [-24, 39], [-38, 30], [-52, 21], [-52, -21], [-38, -30]], y2 = -2.6; k.at();
  k.lay(L.ashlar, 0xa79f92).lid(P1, 0); k.lay(L.ashlar, 0x918a7e).lid(P2, y2); k.lay(L.ashlar, st);
  if (rich) for (let i = 0; i < 5; i++) { const o = i * .42, Q = P1.map(([x, z]) => { const l = Math.hypot(x, z), f = 1 + o * 1.12 / l; return [x * f, z * f]; }); k.prism(Q, -(i + 1) * .52, -i * .52, { lid: i > 0, low: .55 }); } else k.prism(P1, y2, 0, { lid: false });
  // retaining walls: a battered foot, piers, blind arches, a coping and a parapet
  P2.forEach((p, i) => {
    const q = P2[(i + 1) % P2.length], gate = Math.abs(p[0]) > 50 && Math.abs(q[0]) > 50, dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), th = Math.atan2(-dz, dx) + Math.PI, lo = t => Math.min(H(p[0] + dx * t, p[1] + dz * t) - 1.2, y2 - .3), run = gate ? [[0, 12.4], [l - 12.4, l]] : [[0, l]];
    // seen from outside the wall runs from q to p
    k.push(p[0] + dx / 2, 0, p[1] + dz / 2, th); const X = s => l / 2 - s;
    for (const [s0, s1] of run) {
      const n = Math.max(1, Math.round((s1 - s0) / (rich ? 5.4 : 99))); for (let j = 0; j < n; j++) {
        const a = X(s0 + (s1 - s0) * (j + 1) / n), b = X(s0 + (s1 - s0) * j / n), ya = lo((s0 + (s1 - s0) * (j + 1) / n) / l), yb = lo((s0 + (s1 - s0) * j / n) / l), m = (a + b) / 2, tall = y2 - Math.max(ya, yb); k.at().lay(L.ashlar, st);
        if (!rich || tall < 4.6) { k.quad([a, ya, 0], [b, yb, 0], [b, y2, 0], [a, y2, 0], [.7, .7, 1, 1]); } else {
          const hw = 1.65, yf = Math.max(ya, yb) + 1.5, ys = Math.max(yf + 1, y2 - 3.2), N = 10, r = hw, arc = t => [m + Math.cos(t) * -r, ys + Math.sin(t) * r]; k.quad([a, ya, 0], [b, yb, 0], [b, yf, 0], [a, yf, 0], [.65, .65, .85, .85]).rect(a, yf, m - hw, ys, 0).rect(m + hw, yf, b, ys, 0); // arch: wall above it, soffit, recessed back
          for (let t = 0; t < N; t++) { const A = arc(t / N * Math.PI), B = arc((t + 1) / N * Math.PI), xa = a + (b - a) * t / N, xb = a + (b - a) * (t + 1) / N; k.quad([A[0], A[1], 0], [B[0], B[1], 0], [xb, y2, 0], [xa, y2, 0]).quad([A[0], A[1], -.9], [B[0], B[1], -.9], [B[0], B[1], 0], [A[0], A[1], 0], [.35, .35, .6, .6]); } k.quad([a, ys, 0], [m - hw, ys, 0], [m - hw, ys, 0], [a, y2, 0]).quad([m + hw, ys, 0], [b, ys, 0], [b, y2, 0], [m + hw, ys, 0]);
          k.quad([m - hw, yf, 0], [m - hw, yf, -.9], [m - hw, ys, -.9], [m - hw, ys, 0], [.8, .5, .4, .7]).quad([m + hw, yf, -.9], [m + hw, yf, 0], [m + hw, ys, 0], [m + hw, ys, -.9], [.5, .8, .7, .4]).quad([m - hw, yf, 0], [m + hw, yf, 0], [m + hw, yf, -.9], [m - hw, yf, -.9], [1, 1, .6, .6]); k.lay(L.rough, 0x857d70).rect(m - hw, yf, m + hw, ys, -.9, [.6, .6, .5, .5]); for (let t = 0; t < N; t++) { const A = arc(t / N * Math.PI), B = arc((t + 1) / N * Math.PI); k.quad([A[0], ys, -.9], [B[0], ys, -.9], [B[0], B[1], -.9], [A[0], A[1], -.9], .45); } }
        if (rich) k.lay(L.ashlar, 0xa49b8c).at(b, (y2 + yb) / 2, .16).box(.8, y2 - yb, .5);
      }
      if (rich) { const c = X((s0 + s1) / 2), w = s1 - s0; k.lay(L.ashlar, 0xaea595).at(c, y2 - .08, .12).box(w + .5, .34, .9).at(c, y2 + .5, -.1).box(w, .85, .34).at(c, y2 + 1, -.1).box(w + .1, .16, .52); }
    } k.pop();
  });
  // the two great stairs in the axis, west and east
  for (const s of [-1, 1]) { k.push(s * 52, y2, 0, s > 0 ? 0 : Math.PI).lay(L.ashlar, 0xaaa294); const g = (x, z) => H(s * (52 + x), s * z) - y2; let len = 0; if (rich) len = k.at().stairs(17, g); else { let x = 0; while (x < 40 && -x * .4167 > g(x, 0) - .1) x += 1; len = x; k.at().quad([0, 0, 8.5], [x, -x * .4167, 8.5], [x, -x * .4167, -8.5], [0, 0, -8.5]); }
    for (const q of [-1, 1]) { const y = -len * .4167; k.lay(L.ashlar, st); k.at().prism([[0, q * 8.5], [0, q * 9.6], [len + 1.4, q * 9.6], [len + 1.4, q * 8.5]], y - 2.4, y + 1.1); if (rich) for (let i = 0; i < 4; i++) k.at(len * (i + .5) / 4, (y + 1.1 - len * .4167 * (i + .5) / 4 + .9) / 2 + .0, q * 9.05).box(len / 4, Math.max(.2, -y - len * .4167 * (i + .5) / 4 - .2), 1.1); else k.at(len * .3, y / 2 + .3, q * 9.05).box(len * .55, -y * .8, 1.1); if (rich) k.lay(L.plain, 0x1d1c1a).at(len + .7, y + 2.6, q * 9.05).cyl(.09, .06, 3.2, 8).lay(L.lamp, 0xffd49a).at(len + .7, y + 4.35, q * 9.05).ball(.27, 10); }
    k.pop(); k.push(s * 38, 0, 0, s > 0 ? 0 : Math.PI).lay(L.ashlar, 0xaaa294).at(); if (rich) { for (let i = 0; i < 17; i++) k.at(1.1 + i * .34, -i * .153 - 1.4, 0).box(.36, 2.8, 17); } k.pop();
  }
  for (const [a, b] of PIL) { k.lay(L.ashlar, 0x6f6a62).at(a * 10, .32, b * 10).box(7.4, .64, 7.4); if (rich) k.lay(L.ashlar, 0x7a746a).at(a * 10, .97, b * 10).box(6.3, .7, 6.3); else k.at(a * 10, .9, b * 10).box(6.2, .8, 6.2); }
}
// The chapel of the Annunciation: one nave, a round east end, tuff blocks and a stone roof; beside it Saint Nino's cross of vine wood, in bronze
function chapel(k, rich) {
  const l = 11.4, w = 7, h = 5.2, g = 3; k.lay(L.tuff, 0xc4a988); const f = (x0, z0, x1, z1) => k.quad([x0, -3, z0], [x1, -3, z1], [x1, h, z1], [x0, h, z0], [.6, .6, 1, 1]); k.at(); f(-l / 2, w / 2, l / 2, w / 2); f(l / 2, -w / 2, -l / 2, -w / 2); f(-l / 2, -w / 2, -l / 2, w / 2); f(l / 2, w / 2, l / 2, -w / 2);
  for (const s of [-1, 1]) k.quad([s * l / 2, h, s * w / 2], [s * l / 2, h, -s * w / 2], [s * l / 2, h + g, 0], [s * l / 2, h + g, 0]); k.at(l / 2, 1, 0).cyl(2.4, 2.4, 8, 20); k.lay(L.rough, 0x8f8778).at(l / 2, 5.7, 0).cyl(2.65, .05, 1.5, 20);
  for (const s of [-1, 1]) k.at(0, h + g / 2 - .1, s * (w / 4 + .12), 0, s * Math.atan2(g, w / 2)).box(l + .7, .22, Math.hypot(w / 2, g) + .55); k.lay(L.tuff, 0xcdb596).at(-l * .22, h + g + 1, 0).box(1.9, 2.6, 1.9).lay(L.rough, 0x8f8778).at(-l * .22, h + g + 3, 0, Math.PI / 4).cyl(1.6, .02, 1.6, 4).lay(L.plain, 0x8b7340).at(-l * .22, h + g + 4.4, 0).box(.09, 1.4, .09).at(-l * .22, h + g + 4.6, 0).box(.09, .09, .7);
  if (!rich) return; k.lay(L.tuff, 0xd4bd9e); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { k.push((i - 1) * 3.4, 0, s * w / 2, s > 0 ? 0 : Math.PI); k.at(0, 0, 0); k.at(-1.2, 2.2, .06).box(.24, 4.4, .16).at(1.2, 2.2, .06).box(.24, 4.4, .16).at(0, 4.4, 0).torus(1.2, .12, Math.PI, 14, 6); k.lay(L.plain, 0x15140f).at(0, 3, .02).box(.42, 1.7, .06).lay(L.tuff, 0xd4bd9e).at(0, 4, .07).box(.9, .2, .16); k.pop(); }
  k.push(-l / 2, 0, 0, -Math.PI / 2); k.lay(L.tuff, 0xd4bd9e); for (const q of [-1, 1]) k.at(q * 1.05, 1.3, .15).box(.4, 2.8, .4); k.at(0, 2.7, .1).torus(1.05, .2, Math.PI, 16, 8); k.lay(L.plain, 0x3a2414).at(0, 1.2, .03).box(1.7, 2.8, .08); for (const q of [-.42, .42]) for (let i = 0; i < 4; i++) k.lay(L.plain, 0x50341f).at(q, .3 + i * .62, .08).box(.6, .46, .04); k.pop();
}
function vineCross(k, h = 9) { // two rough staves bound with hair
  k.lay(L.ashlar, 0x8d8678).at(0, -1, 0).box(4.2, 2.6, 4.2).at(0, .6, 0).box(3, .8, 3).at(0, 1.25, 0).box(2, .6, 2); k.lay(L.plain, 0x4a4034).at(0, 0, 0).tube([[0, 1.4, 0], [.09, h * .4, .03], [-.06, h * .75, -.03], [.05, h + 1.4, .02]], [.26, .22, .2, .15], 10, 20); for (const s of [-1, 1]) k.at(0, 0, 0).tube([[0, h * .74, 0], [s * 1.3, h * .73, .04], [s * 2.6, h * .62, .02]], [.2, .17, .11], 9, 14); for (let i = 0; i < 6; i++) k.at(0, h * .74 - .3 + i * .12, 0, i, .5 * (i % 2 ? 1 : -1)).torus(.28, .045, 6.2832, 14, 5);
}

// Both levels of the podium and its stairs carry the rider; parapets, the upper level's edge and the pillars stop him
function floors(solids, to, H) {
  const P2 = [[-24, -39], [24, -39], [38, -30], [52, -21], [52, 21], [38, 30], [24, 39], [-24, 39], [-38, 30], [-52, 21], [-52, -21], [-38, -30]], P1 = oct(22, 31.6, 35, 23), y2 = -2.6, half = (P, v) => { let m = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if ((a[1] - v) * (b[1] - v) <= 0 && a[1] !== b[1]) m = Math.max(m, Math.abs(a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]))); }); return m; };
  for (const [P, y, z] of [[P2, y2, 39], [P1, 0, 31.6]]) { const n = Math.ceil(z / 2), d = 2 * z / n; for (let i = 0; i < n; i++) { const v = -z + d * (i + .5), h = half(P, v); deck(W, to(-h, v), to(h, v), d + .2, Y0 + y, Y0 + y); } }
  for (const s of [-1, 1]) {
    deck(W, to(s * 38, 0), to(s * 43.6, 0), 17, Y0, Y0 + y2); let l = 0; while (l < 60 && y2 - l * .4167 > H(s * (52 + l), 0) - .1) l += .5; deck(W, to(s * 52, 0), to(s * (52 + l), 0), 17, Y0 + y2, Y0 + y2 - l * .4167);
    for (const q of [-9, 9]) { stopWall(solids, to(s * 52, q), to(s * (52 + l + 1.4), q), .5); stopWall(solids, to(s * 52, q), to(s * 52, q > 0 ? 21 : -21), .3); }
  }
  const row = (P, r, open) => P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (!open(a, b)) stopWall(solids, to(...a), to(...b), r); }); row(P2, .3, (a, b) => Math.abs(a[0]) > 50 && Math.abs(b[0]) > 50); row(P1, .4, (a, b) => Math.abs(a[0]) > 37.9 && Math.abs(b[0]) > 37.9);
  for (const [a, b] of PIL) walls(solids, to, a * 10 - 3.7, b * 10 - 3.7, a * 10 + 3.7, b * 10 + 3.7);
}
export function build(ctx) {
  Y0 = topOf(...C0, 35, 30) + .35;
  const { group, solids, place, tex } = ctx, c = Math.cos(TH), s = Math.sin(TH), H = (u, v) => W.h(C0[0] + u * c + v * s, C0[1] - u * s + v * c) - Y0, flood = [0xffc98a, .28, -8, 9], mat = skin(tex, flood);
  const other = (k, rich) => { const [bx, bz] = [W.b.x[W.at?.[43719] ?? 43719] - C0[0], W.b.z[W.at?.[43719] ?? 43719] - C0[1]], u = bx * c - bz * s, v = bx * s + bz * c, y = H(u, v); k.push(u, y + .6, v, W.b.a[43719] * -1 - TH); chapel(k, rich); k.pop(); k.push(u - 13, H(u - 13, v + 5), v + 5, .3); vineCross(k); k.pop(); };
  const kf = new Mk(); podium(kf, H, false); other(kf, false); const far = spot([new T.Mesh(kf.geo(), mat), new T.Mesh(pillars(null, UV), bronzeMat())]); let maps;
  const site = new Site(far, async () => {
    const [m, P] = await Promise.all([maps ||= loadMaps(), fetch('models/lm-chron.json').then(r => r.json())]); bronzeMat(m); const k = new Mk(); podium(k, H, true); other(k, true); const g = spot([new T.Mesh(k.geo(), mat), new T.Mesh(pillars(P, UV), bronzeMat())]);
    // benches and bowls of flowers along the terrace, thuja below the walls
    const green = ctx.scene?.userData.green || group.parent?.userData.green; if (green) { const R = rand(5), B = []; for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, u = Math.cos(a) * 60, v = Math.sin(a) * 45; if (Math.abs(v) < 13) continue; B.push([u + R() * 3, H(u, v) - .05, v + R() * 3, R() * 6, .9 + R() * .8]); } green.put(g, 'bush', B); }
    return g;
  }, 350, 1200);
  site.position.set(C0[0], Y0, C0[1]); site.rotation.y = TH; group.add(site); place('chronicle', C0[0], C0[1], Y0);
  floors(solids, (u, v) => [C0[0] + u * c + v * s, C0[1] - u * s + v * c], H); block(solids, W.b.x[W.at?.[43719] ?? 43719], W.b.z[W.at?.[43719] ?? 43719], 5.5);
}
export function update() { }
// node tools/look.mjs /tmp/icons js/landmarks/chronicle.js spec.json
export async function lab({ scene, tex, ground, p }) { ground.visible = false; const World = await import('../world.js'); if (!W.b) { await World.load(() => { }); World.index(); } const g = new T.Group(); scene.add(g); return labOf(scene, g, tex, p, [{ build }]); }
export async function labOf(scene, g, tex, p, mods) { // real ground around a point, shifted so that the lab's sun and shadow work near the origin
  const at = p.at, R = p.r || 260, n = 110, y0 = W.h(...at), G = new T.PlaneGeometry(R * 2, R * 2, n, n).rotateX(-Math.PI / 2), q = G.attributes.position; for (let i = 0; i < q.count; i++) { q.setXYZ(i, q.getX(i), W.h(at[0] + q.getX(i), at[1] + q.getZ(i)) - y0 - .02, q.getZ(i)); } G.computeVertexNormals(); const m = new T.Mesh(G, new T.MeshStandardMaterial({ color: 0x5d6240, roughness: 1 })); m.receiveShadow = true; scene.add(m);
  const solids = []; for (const M of mods) M.build({ group: g, solids, place() { }, tex, scene }); g.position.set(-at[0], -y0, -at[1]); g.updateMatrixWorld(true); const cam = new T.PerspectiveCamera(); cam.position.set(0, 40, 0); cam.updateMatrixWorld(); g.traverse(o => o.isLOD && o.update(cam)); await new Promise(r => setTimeout(r, p.wait || 2500)); return () => { };
}
