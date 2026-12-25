// Passers-by. Bodies from tools/people_*.py (models/people.bin + pictures), movement from moves.js, everything drawn as instances with the skeleton read from a texture.
import * as T from '../lib/three.module.js';
import { W, TS, along, edgeY, rand, taken, tileOf } from './world.js';
import { cover, PATIENT } from './textures.js';
import { packed as unpacked } from './unpack.js';
import { loadMoves, makeBody, sample, boneMatrices, M as MV } from './moves.js';
const o4 = [0, 0, 0, 0], NJ = 22, TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const LOD = { low: { n: 90, cap: [8, 26, 90], d: [8, 26] }, mid: { n: 190, cap: [14, 44, 190], d: [11, 34] }, high: { n: 250, cap: [22, 70, 250], d: [15, 46] }, max: { n: 280, cap: [32, 100, 280], d: [20, 62] } };
// Which movements are needed, and how many of the recorded frames to skip (slow ones need fewer)
const STILL = { idle_shift: 2, idle_look: 3, idle_hips: 3, idle_arms: 3, idle_phone: 3, idle_listen: 3, talk_a: 2, talk_b: 2, talk_c: 2, sit_bench: 3, sit_phone: 3, wave: 1, startle: 1 };

const SLOPE = .19, SLIM = .022;
const VERT = lod => `
attribute float aR; attribute float aO; attribute vec4 skinIndex; attribute vec4 skinWeight; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC;
uniform highp sampler2D uAnim; uniform vec3 uLo; uniform float uS; uniform vec3 uNeck; varying vec3 vTint; varying vec4 vH; varying float vAO; varying float vR;
vec3 unp(float f){ vec3 c=vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.; return c*c*2.5; }
mat3x4 bone(int j,float a,float b,float f){ mat3x4 m; for(int k=0;k<3;k++){ ivec2 c=ivec2(j*3+k,int(a)); vec4 p=texelFetch(uAnim,c,0); m[k]=${lod < 2 ? 'mix(p,texelFetch(uAnim,ivec2(c.x,int(b)),0),f)' : 'p'}; } return m; }
mat3x4 pose(int j){ mat3x4 m=bone(j,iA.x,iA.y,mod(iA.z,2.)); ${lod < 2 ? 'if(iB.w>.004){ mat3x4 q=bone(j,iB.x,iB.y,iB.z); m=m*(1.-iB.w)+q*iB.w; }' : ''} return m; }
mat3x4 skel; vec3 head(vec3 p,float o){ float w=0.; for(int k=0;k<4;k++){ int j=int(skinIndex[k]+.5); w+=skinWeight[k]*(j==5?1.:j==4?.45:0.); } if(w<.01) return p; float a=(iA.w>5.?iA.w-10.:iA.w)*w,c=cos(a),s=sin(a); p-=uNeck*o; p=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x); return p+uNeck*o; }
void rig(){ skel=pose(int(skinIndex.x+.5))*${lod > 1 ? '1.' : lod ? '(skinWeight.x/(skinWeight.x+skinWeight.y+.0001))' : 'skinWeight.x'}; ${lod > 1 ? '' : lod ? 'float w2=skinWeight.y/(skinWeight.x+skinWeight.y+.0001); if(w2>.01) skel+=pose(int(skinIndex.y+.5))*w2;' : 'for(int k=1;k<4;k++) if(skinWeight[k]>.004) skel+=pose(int(skinIndex[k]+.5))*skinWeight[k];'} }
`;
const PLACE = `vec3 transformed=vec4(head(position*uS+uLo,1.),1.)*skel;`;

// Hair runs from the crown in strands: light and dark by angle, thin at its edges. Eyes close from above: vH.w = how far.
const FRAG = `varying vec3 vTint; varying float vAO; varying float vR; varying vec4 vH; uniform vec4 uEye; uniform float uNk; bool lid=false;
float h1(float x){ return fract(sin(x)*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); float k=i.x+i.y*57.31; return mix(mix(h1(k),h1(k+1.),f.x),mix(h1(k+57.31),h1(k+58.31),f.x),f.y); }`;
const HAIR = `if(abs(vR-1.)<.5){ vec3 q=vH.xyz-vec3(0.,.17,-.02); float an=atan(q.x,q.z),l=length(q),wd=fwidth(q.x)+fwidth(q.y)+fwidth(q.z); hs=mix(.5,n2(vec2(an*17.,l*8.))*.5+n2(vec2(an*47.,l*11.+9.))*.5,clamp(1.5-wd*110.,0.,1.)); diffuseColor.rgb*=.42+1.05*hs; if(diffuseColor.a<.96) diffuseColor.a*=.62+.8*hs; }
else if(vR>6.5&&vR<7.5){ float e=vH.y+uNk-uEye.x,t=.0062-vH.w*.0135; lid=e>t; diffuseColor.rgb=lid?uEye.yzw*vTint*(.8+20.*clamp(e-t,0.,.01)):diffuseColor.rgb/max(vTint,vec3(.1))*(.45+.55*smoothstep(0.,.004,t-e)); if(abs(e-t)<.0009) diffuseColor.rgb*=.25; }`;
function material(u, lod, maps) {
  const m = new T.MeshStandardMaterial({ map: maps.a, normalMap: maps.n, roughness: 1, alphaTest: .42, side: T.DoubleSide, envMapIntensity: 1 }); m.normalScale.set(1, 1);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT(lod)).replace('#include <beginnormal_vertex>', 'rig(); vec3 objectNormal=vec4(head(normal,0.),0.)*skel;')
      .replace('#include <begin_vertex>', PLACE + ' vAO=aO; int R=int(aR*65535.+.5); vR=float(R); vTint=R==1?unp(iC.x):R==2?unp(iC.y):R==3?unp(iC.z):R==4?unp(iC.w):vec3(1.); if(R==0||R==7){ float q=fract(instanceMatrix[1][1]*977.3); vTint=mix(vec3(1.02,1.,.98),vec3(.84,.75,.68),q*q); } vH=vec4(position*uS+uLo-uNeck,floor(iA.z*.5)/7.); if(R==6&&iA.w<5.) transformed=vec3(0.,-9.,0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=vTint; float hs=.5; ' + (lod ? 'if(abs(vR-1.)<.5) diffuseColor.rgb*=.86;' : HAIR))
      .replace('#include <roughnessmap_fragment>', 'vec4 nT=texture2D(normalMap,vNormalMapUv); float roughnessFactor=nT.b; if(abs(vR-1.)<.5) roughnessFactor=mix(.72,.42,hs); if(abs(vR-7.)<.5&&lid) roughnessFactor=.55;')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN=vec3(nT.xy*2.-1.,0.); mapN.xy*=normalScale; mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy))); normal=normalize(tbn*mapN);')
      .replace('#include <aomap_fragment>', 'float ao=vAO*vAO*.5+vAO*.5; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*ao; reflectedLight.directDiffuse*=mix(1.,vAO,.35); if(vR<.5||vR>6.5) reflectedLight.indirectDiffuse*=vec3(1.08,.98,.94);');
  };
  m.customProgramCacheKey = () => 'people' + lod; return m;
}
function shadow(u, lod, maps) {
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: maps.a, alphaTest: .5, side: T.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT(lod)).replace('#include <begin_vertex>', 'rig(); ' + PLACE + ' if(aR*65535.>5.5&&aR*65535.<6.5&&iA.w<5.) transformed=vec3(0.,-9.,0.);'); };
  m.customProgramCacheKey = () => 'peopleD' + lod; return m;
}
// colour -> one number: three eighths-of-a-byte roots, .4 = the cloth picture's own middle grey, so a tint c gives exactly the colour c
const col = new T.Color(), packed = h => { if (h == null) return packed.keep; col.set(h); return Math.round(Math.sqrt(Math.min(1, col.r)) * 255) * 65536 + Math.round(Math.sqrt(Math.min(1, col.g)) * 255) * 256 + Math.round(Math.sqrt(Math.min(1, col.b)) * 255); };
packed.keep = Math.round(Math.sqrt(.4) * 255) * 65793;

export class People {
  constructor(scene) {
    this.list = []; this.sets = []; this.density = 1; this.group = new T.Group(); this.group.userData.rings = 3; scene.add(this.group); this.R = rand(9); this.kinds = []; this.level = LOD.high; this.clock = 0; const all = cover.then(() => this.load()).catch(e => console.error('people', e)); this.ready = PATIENT ? all : Promise.resolve();
  }
  quality(l) { this.level = LOD[l] || LOD.high; }
  get cap() { return this.level.n; }
  async load() {
    const base = new URL(globalThis.PEOPLE_BASE || '../models/', import.meta.url).href, [buf] = await Promise.all([unpacked(base + 'people.bin'), loadMoves()]), hl = new Uint32Array(buf, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), at0 = 4 + hl, L = new T.TextureLoader();
    await Promise.all(H.map(async (h, i) => {
      const [a, n] = await Promise.all(['a', 'n'].map(k => L.loadAsync(`${base}people_${h.id}_${k}.webp`))); a.colorSpace = T.SRGBColorSpace; for (const t of [a, n]) { t.flipY = false; t.anisotropy = 4; }
      let o = at0 + h.at; const take = (C, n) => { const r = new C(buf, o, n); o += Math.ceil(r.byteLength / 4) * 4; return r; }, P = new T.InterleavedBuffer(take(Uint16Array, h.n * 4), 4), N = new T.InterleavedBuffer(take(Int8Array, h.n * 4), 4), uv = new T.BufferAttribute(take(Uint16Array, h.n * 2), 2, true), J = new T.BufferAttribute(take(Uint8Array, h.n * 4), 4), Wt = new T.BufferAttribute(take(Uint8Array, h.n * 4), 4, true), idx = h.idx.map(c => new T.BufferAttribute(take(Uint16Array, c), 1));
      const K = { ...h, body: makeBody(h.rest), sets: [] }; this.bake(K); const u = { uAnim: { value: K.tex }, uLo: { value: new T.Vector3(...h.lo) }, uS: { value: h.s }, uNeck: { value: new T.Vector3(...h.rest[4]) }, uNk: { value: h.rest[4][1] }, uEye: { value: new T.Vector4(...(h.eye || [0, .3, .2, .15])) } };
      K.geo = [0, 1, 2].map(l => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.InterleavedBufferAttribute(P, 3, 0, true)); g.setAttribute('aR', new T.InterleavedBufferAttribute(P, 1, 3, true)); g.setAttribute('normal', new T.InterleavedBufferAttribute(N, 3, 0, true)); g.setAttribute('aO', new T.InterleavedBufferAttribute(N, 1, 3, true)); g.setAttribute('uv', uv); g.setAttribute('skinIndex', J); g.setAttribute('skinWeight', Wt); g.setIndex(idx[l]); return g; });
      K.geo.forEach((g, l) => { const cap = [12, 24, 60][l], m = new T.InstancedMesh(g, material(u, l, { a, n }), cap); m.customDepthMaterial = shadow(u, l, { a, n }); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.instanceMatrix.setUsage(T.DynamicDrawUsage); for (const k of ['iA', 'iB', 'iC']) { const b = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); } m.onBeforeRender = (r, s, cam) => { this.cam = cam; }; m.userData.cap = cap; m.userData.rings = l < 2 ? 3 : 2; K.sets[l] = m; this.group.add(m); this.sets.push(m); });
      if (PATIENT) this.kinds[i] = K; else this.kinds.push(K);
    }));
  }
  /** all needed movements of one body as rows of 22×3 texels */
  bake(K) {
    const want = { [K.walk || 'walk_relaxed']: 1, [K.walkPhone || 'walk_phone']: 1, ...STILL, ...(K.work ? { [K.work]: 1 } : {}) }; let h = 0; K.rows = {};
    for (const k in want) { const c = MV.clips[k]; if (!c) continue; const st = want[k], n = Math.max(2, Math.floor(c.n / st)); K.rows[k] = { y: h, n, dur: c.dur, loop: c.loop, speed: (c.speed || 0) * K.body.scale }; h += n; }
    const D = new Uint16Array(66 * 4 * h), Q = new Float32Array(88), P = new Float32Array(3), m = new Float32Array(352), f = T.DataUtils.toHalfFloat; let o = 0;
    // recorded heads hang forward by different amounts: bring the mean pitch of each movement to a natural one, shared by neck and head
    const nod = (q, a) => { const s = Math.sin(a / 2), c = Math.cos(a / 2), x = Q[q], y = Q[q + 1], z = Q[q + 2], w = Q[q + 3]; Q[q] = x * c + w * s; Q[q + 1] = y * c + z * s; Q[q + 2] = z * c - y * s; Q[q + 3] = w * c - x * s; };
    // collar bones sink a little while the arms keep their direction: jackets on square shoulders look like armour
    const rz = Math.sin(SLOPE / 2), rw = Math.cos(SLOPE / 2), slope = (c, s) => { const zc = -s * rz, x = Q[c], y = Q[c + 1], z = Q[c + 2], w = Q[c + 3], u = c + 4, X = x * rw - y * zc, Y = y * rw + x * zc, Z = z * rw + w * zc, V = w * rw - z * zc; mul(x, y, z, w, Q[u], Q[u + 1], Q[u + 2], Q[u + 3]); mul(-X, -Y, -Z, V, q4[0], q4[1], q4[2], q4[3]); Q.set(q4, u); Q[c] = X; Q[c + 1] = Y; Q[c + 2] = Z; Q[c + 3] = V; };
    const q4 = [0, 0, 0, 1], mul = (a, b, c, d, x, y, z, w) => { q4[0] = d * x + a * w + b * z - c * y; q4[1] = d * y - a * z + b * w + c * x; q4[2] = d * z + a * y - b * x + c * w; q4[3] = d * w - a * x - b * y - c * z; };
    const slim = s => { const o = 48, e = s * SLIM * K.body.scale; for (let j = s > 0 ? 7 : 11, n = j + 3; j < n; j++) for (let a = 0; a < 3; a++) m[j * 16 + 12 + a] -= m[o + a] * e; };
    for (const k in K.rows) { const r = K.rows[k]; let pit = 0; for (let i = 0; i < 24; i++) { sample(k, i / 24 * r.dur, Q, P); boneMatrices(Q, P, m, K.body); pit += Math.asin(clamp(-m[5 * 16 + 9], -1, 1)) / 24; } const fix = (/phone/.test(k) ? .42 : k === 'sweep' ? .3 : K.stoop || .03) - pit;
      for (let i = 0; i < r.n; i++) { sample(k, r.loop ? i / r.n * r.dur : i / (r.n - 1) * r.dur, Q, P); nod(16, fix * .45); nod(20, fix * .55); if (k !== 'sweep') { slope(24, 1); slope(40, -1); } boneMatrices(Q, P, m, K.body); slim(1); slim(-1); for (let j = 0; j < NJ; j++) for (let a = 0; a < 3; a++) for (let c = 0; c < 4; c++) D[o++] = f(m[j * 16 + c * 4 + a]); } }
    K.tex = new T.DataTexture(D, 66, h, T.RGBAFormat, T.HalfFloatType); K.tex.needsUpdate = true;
  }
  // ---- who and where
  person(o) {
    // nobody walks beside a double: kinds seen lately or standing near are passed over, and hair, coat and trousers are drawn separately
    const R = this.R, last = this.last ||= []; let k = o.kind; if (k == null) { const wt = this.kinds.map((K, i) => { if (!K.small !== !o.small) return 0; let n = 0; for (const j of last) if (j === i) n++; for (const c of this.list) if (c.k === i && Math.abs(c.x - (o.x ?? 1e9)) < 22 && Math.abs(c.z - (o.z ?? 1e9)) < 22) n++; return (K.rare ?? 1) / (1 + 9 * n * n); }); let s = 0; for (const w of wt) s += w; let r = R() * s; k = wt.findIndex(w => (r -= w) < 0); if (k < 0) k = 0; } last.push(k); if (last.length > 7) last.shift();
    const K = this.kinds[k], n = K.looks?.length, row = () => n ? K.looks[R() * n | 0] : []; let top = row(); for (let t = 0; t < 5 && this.list.some(c => c.k === k && c.top === top && Math.hypot(c.x - o.x, c.z - o.z) < 60); t++) top = row();
    const shade = (h, a) => { if (h == null) return packed(h); const f = 1 + (R() - .5) * a; col.set(h); const g = v => Math.round(Math.sqrt(clamp(v * f * (1 + (R() - .5) * a * .1), 0, 1)) * 255); return g(col.r) * 65536 + g(col.g) * 256 + g(col.b); }, tall = R() + R() - 1;
    const c = { k, K, top, h: K.fix || 1 + tall * (K.small ? .09 : .055), w: 1 + (R() + R() - 1) * .075, lid: .1 + R() * R() * .22, nb: R() * 5, C: [shade(row()[0], .5), shade(top[1], .35), shade(row()[2], .3), shade(row()[3], .35)], x: 0, y: 0, z: 0, a: R() * TAU, wave: 0, yaw: 0, t: R() * 20, clip: '', bl: 0, v: 0, sp: 0, ...o }; c.kind = k; this.play(c, c.want || 'idle_shift'); c.bl = 0; return c;
  }
  play(c, n) { if (c.clip === n || !c.K.rows[n]) return; c.old = c.clip; c.ot = c.t; c.clip = n; if (!c.K.rows[n].loop) c.t = 0; else if (!c.K.rows[c.old]?.speed) c.t = this.R() * c.K.rows[n].dur; c.bl = c.old ? 1 : 0; }
  /** a place on the pavement near p: edge, position along it, side */
  place(p, near, far, ok) {
    for (let t = 0; t < 14; t++) { const a = this.R() * TAU, d = near + (far - near) * Math.sqrt(this.R()), L = W.tileEdges[tileOf(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d)]; if (!L?.length) continue; const e = L[this.R() * L.length | 0]; if (e.tu || e.un || e.c < 1 || e.c > 11 || e.c === 8 || e.L < 6 || (ok && !ok(e)) || e.c > 8 && this.thru(e)) continue; if ((e.c === 5 || e.c === 6) && this.R() < .5) continue; const s = this.R() * e.L; along(e, s, o4); const q = Math.hypot(o4[0] - p.x, o4[1] - p.z); if (q > far + 25 || q < near) continue; return { e, s, side: this.R() < .5 ? 1 : -1, x: o4[0], z: o4[1], dx: o4[2], dz: o4[3] }; } return null;
  }
  beside(e, off) { return e.c >= 9 ? (off - 1.2) * Math.min(1, e.w / 3) : e.br ? e.c < 6 ? e.w / 2 + Math.min(1.75, .4 + off * .7) : e.w / 2 - .4 : e.w / 2 + .5 + off * (e.c < 5 ? 1.2 : .7); }
  // Everybody within reach of a wheel, as rounds
  near2(x, z) { const o = this.close ||= []; o.length = 0; for (const c of this.list) if (Math.abs(c.x - x) < 2 && Math.abs(c.z - z) < 2) { const r = c.rd ||= [0, 0, .2]; r[0] = c.x; r[1] = c.z; o.push(r); } return o; }
  // ---- where feet may go: how much pavement there is beside the kerb of edge e, every 4 m, up to 4 m (walls, landmarks, other carriageways end it)
  strip(e, side) {
    const M = e.fw ||= [null, null], k = side > 0 ? 0 : 1; if (M[k]) return M[k]; const n = Math.max(1, Math.ceil(e.L / 4)), F = M[k] = new Float32Array(n + 1).fill(-9); return F;
  }
  width(e, side, F, i) {
    if (F[i] > -9) return F[i]; { const s0 = o4[0], s1 = o4[1], s2 = o4[2], s3 = o4[3]; along(e, e.L * i / (F.length - 1), o4); const nx = -o4[3] * side, nz = o4[2] * side, x0 = o4[0], z0 = o4[1], h = e.w / 2; let u = 0; while (u < 4 && !this.blocked(x0 + nx * (h + u + .3), z0 + nz * (h + u + .3), e) && !this.bent(e, x0 + nx * (h + u + .3), z0 + nz * (h + u + .3))) u += .4; if (!u && e.c > 5 && !e.br) while (u > .4 - h && this.house(x0 + nx * (h + u + .3), z0 + nz * (h + u + .3))) u -= .4; /* below nothing: a wall stands in the lane itself */ o4[0] = s0; o4[1] = s1; o4[2] = s2; o4[3] = s3; return F[i] = u; }
  }
  // hard: somebody will stand on this very spot
  blocked(x, z, own, hard) {
    const t = tileOf(x, z); if (W.solid && !W.solid.free(x, z, .25) || !own?.br && taken(x, z, .1, true)) return true;
    for (const e of W.tileEdges[t] || []) { if (e === own && !hard || e.tu || e.c > 8 || !e.br !== !own?.br) continue; const m = e.w / 2 - .1; if (own && !hard) { const n = e.a === own.a || e.b === own.a ? 0 : e.a === own.b || e.b === own.b ? 1 : -1; if (n >= 0) { const j = n ? own.k * 2 - 2 : 0; if (Math.hypot(x - own.P[j], z - own.P[j + 1]) < Math.min((e.w + own.w) / 2 + 3, own.L * .35)) continue; } } // at the corner itself streets do meet
      for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, q = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = x - ax - dx * q, pz = z - az - dz * q; if (px * px + pz * pz < m * m) return true; } }
    return !own?.br && this.house(x, z, t);
  }
  house(x, z, t = tileOf(x, z)) {
    const B = W.b; for (let g = 0; g < 5; g++) { const q = g ? tileOf(x + (g < 3 ? g * 60 - 90 : 0), z + (g > 2 ? g * 60 - 210 : 0)) : t; if (g && q === t) continue; for (let i = W.bFirst[q]; i < W.bFirst[q + 1]; i++) { if (B.kind[i] === 8 || B.mh[i] > 2.4) continue; const ux = x - B.x[i], uz = z - B.z[i], R = (B.w[i] + B.d[i]) / 2 + 1; if (ux * ux + uz * uz > R * R) continue; const m = B.nv[i], v = W.bv, o = B.vo[i]; let c = false; for (let a = 0, b = m - 1; a < m; b = a++) { const x1 = v[o + 2 * a] / 20, z1 = v[o + 2 * a + 1] / 20, x2 = v[o + 2 * b] / 20, z2 = v[o + 2 * b + 1] / 20; if (z1 > uz !== z2 > uz && ux < (x2 - x1) * (uz - z1) / (z2 - z1) + x1) c = !c; } if (c) return true; } } return false;
  }
  // Footways the map leads through a house (or a landmark's wall): nobody takes them
  thru(e) { if (e.th === undefined) { e.th = false; if (!e.br) for (let s = 1; s < e.L && !e.th; s += 2.5) { along(e, s, o4); const m = Math.min(.7, e.w / 2 - .4); e.th = this.house(o4[0], o4[1]) || e.c > 8 && (this.house(o4[0] - o4[3] * m, o4[1] + o4[2] * m) || this.house(o4[0] + o4[3] * m, o4[1] - o4[2] * m)) || !!W.solid && !W.solid.free(o4[0], o4[1], .2); } } return e.th; }
  room(e, s, side) { const F = this.strip(e, side), q = clamp(s / (e.L || 1), 0, 1) * (F.length - 1), i = q | 0; return Math.min(this.width(e, side, F, i), this.width(e, side, F, Math.min(F.length - 1, i + 1))); }
  // Inside of a tight bend the place beside the kerb lies in the carriageway of the same street
  bent(e, x, z) { const m = e.w / 2 + .1; if (e.k > 2) for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, q = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = x - ax - dx * q, pz = z - az - dz * q; if (px * px + pz * pz < m * m) return true; } return false; }
  // Distance from the middle of the street for somebody who would like to be `off` beyond the kerb; NaN: there is no place on this side
  lineAt(e, s, side, off) { if (e.c >= 9 || e.br) return this.beside(e, off); const f = this.room(e, s, side), u = (e.vg && f > 3.1 ? 2.55 /* behind the planted strip */ : .35) + off * (e.vg ? .7 : e.c < 5 ? .95 : .6); return f > .7 ? e.w / 2 + Math.min(u, f - .15) : e.c < 6 || e.w > 6.5 || this.thru(e) ? NaN : e.w / 2 - .55 + (f < 0 ? f : f * .6); }
  /* The corner a walker comes to: the next street on his own side of the junction, so that he goes round the block without stepping on a carriageway.
     Returns that street, the way along it, its side and the places on both where the two pavements meet; null: turn back. */
  corner(c) {
    const e = c.e, end = c.dir > 0, n = end ? e.b : e.a, side = c.side; along(e, end ? e.L : 0, o4); const k = end ? -1 : 1, ax = o4[2] * k, az = o4[3] * k, nx = -o4[3] * side, nz = o4[2] * side; let best = null, ba = 9, bx = 0, bz = 0;
    for (const q of W.nodeEdges[n]) { if (q === e || q.tu || q.un || q.c > 12 && q.c !== 14 || q.c > 8 && this.thru(q)) continue; const out = q.a === n; along(q, out ? 0 : q.L, o4); const m = out ? 1 : -1, x = o4[2] * m, z = o4[3] * m; let a = Math.atan2(x * nx + z * nz, x * ax + z * az); if (a < 0) a += TAU; if (a < ba) { ba = a; best = q; bx = x; bz = z; } }
    if (!best || best.c < 1 || best.c > 11 || best.L < 1) return null; const q = best, out = q.a === n, r = ax * nz - az * nx > 0 ? -1 : 1, mx = -bz * r, mz = bx * r, dq = out ? 1 : -1, s2 = (-bz * dq * mx + bx * dq * mz) > 0 ? 1 : -1, u1 = this.lineAt(e, end ? e.L : 0, side, c.off), u2 = this.lineAt(q, out ? 0 : q.L, s2, c.off); if (!(u2 > 0)) return null;
    const D = ax * bz - az * bx, vx = mx * u2 - nx * (u1 || e.w / 2), vz = mz * u2 - nz * (u1 || e.w / 2); let a = 0, b = 0; if (Math.abs(D) > .25) { a = (vx * bz - vz * bx) / D; b = (vx * az - vz * ax) / D; } return { n, side, q, dir: dq, s2, a: clamp(a, 0, e.L * .8), b: clamp(b, 0, q.L * .8) };
  }
  // May he step off the kerb now? With lights: when the traffic on this street has red. Without: when nothing comes, or after a long wait, for drivers stop.
  clearRoad(c) {
    along(c.e, clamp(c.s, 0, c.e.L), o4); const x = o4[0], z = o4[1], dx = o4[2], dz = o4[3], now = this.street?.now, sg = W.sig?.get(tileOf(x, z)); if (now && sg?.some(p => Math.hypot(p[0] - x, p[1] - z) < 24)) return (Math.abs(dx) > Math.abs(dz) ? now.ew : now.ns) === 0 && (now.at ??= this.clock, this.clock - now.at < 3.5);
    if (c.wait < -9) return true; for (const q of this.traffic || []) { const qx = x - q.x, qz = z - q.z, d = Math.hypot(qx, qz); if (d < 32 && q.v > 1 && (Math.sin(q.a) * qx + Math.cos(q.a) * qz) > -3 && Math.abs(Math.sin(q.a) * qz - Math.cos(q.a) * qx) < 5) return false; } return true;
  }
  carAhead(c) { const x = c.x + Math.sin(c.a) * .7, z = c.z + Math.cos(c.a) * .7; for (const q of this.traffic || []) { const dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > 60) continue; const s = Math.sin(q.a), k = Math.cos(q.a), L = q.k > 12 ? 6 : 2.7; if (Math.abs(dx * s + dz * k) < L + .3 && Math.abs(dx * k - dz * s) < 1.5) return true; } return false; }
  child(k) { return this.kinds[k]?.small; }
  spots(key, src) { // map points by tile: benches, crossings
    const M = new Map(); for (const p of src) { const t = tileOf(p[0], p[1]); M.has(t) || M.set(t, []); M.get(t).push({ x: p[0], z: p[1], y: p[2], a: p[3], n: 0 }); } return this[key] = M;
  }
  near(M, p, near, far) { const L = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of M.get(tileOf(p.x + i * TS, p.z + j * TS)) || []) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (!s.n && d > near && d < far) L.push(s); } return L.length ? L[this.R() * L.length | 0] : null; }
  /** one or several people who belong together */
  spawn(p, first) {
    const R = this.R, near = first ? 7 : 62, far = first ? 100 : 105, r = R(), out = [], sc = 1;
    if (r > .74 && W.cafe) { // round a café table: shops.js lists those it has set out
      const s = this.near(W.cafe, p, near, first ? 70 : far); if (s) { const m = s.c.length, n = m > 2 ? 2 + (R() * (m - 1) | 0) : m, k0 = R() * m | 0; s.n = n; if (s.c.some(q => this.house(q[0], q[1]))) return out; /* set out inside a wall: stays taken */ for (let i = 0; i < n; i++) { const [x, z, a, own, y] = s.c[(k0 + i) % m]; /* a place may say what is done there and how high it lies */ out.push(this.person({ mode: 'sit', spot: s, x, z, y: y ?? W.h(x, z), a, want: own || (R() < .15 ? 'sit_phone' : 'sit_bench') })); } return out; }
    }
    if (r < .12 && W.seats) { // on a bench: street.js lists those it has really put up, tile by tile
      const s = this.near(W.seats, p, near, far);
      if (s) { const n = R() < .45 ? 2 : 1; s.n = n; for (let i = 0; i < n; i++) { const u = n > 1 ? i - .5 : (R() - .5) * .9; out.push(this.person({ mode: 'sit', spot: s, x: s.x + Math.cos(s.a) * u * .95, z: s.z - Math.sin(s.a) * u * .95, y: s.y, a: s.a, want: R() < .35 ? 'sit_phone' : 'sit_bench' })); } return out; }
    }
    if (r < .22) { // waiting to cross
      const M = this.cross || this.spots('cross', [...(W.city?.points?.crossing || []), ...(W.city?.points?.traffic_signals || [])]), s = this.near(M, p, near, far), e = s && this.edgeAt(s.x, s.z, 9, q => q.c > 0 && q.c < 8 && !q.br);
      if (e) { for (const nd of [e.e.a, e.e.b]) { const sd = nd === e.e.a ? e.s : e.e.L - e.s; let w = 0; for (const q of W.nodeEdges[nd]) if (q !== e.e && q.c < 9) w = Math.max(w, q.w); if (w && W.nodeEdges[nd].length > 2 && sd < w / 2 + 3) e.s = clamp(nd === e.e.a ? w / 2 + 3 : e.e.L - w / 2 - 3, 0, e.e.L); } }
      if (e && this.room(e.e, e.s, 1) > .8 && this.room(e.e, e.s, -1) > .8) { s.n = 1; const n = 1 + (R() * 3.4 | 0), sd = R() < .5 ? 1 : -1; along(e.e, e.s, o4); for (let i = 0; i < n; i++) { const u = e.e.w / 2 + .55 + (i > 2 ? .9 : 0) + R() * .25, q = (i % 3 - 1) * .85 + (R() - .5) * .3, x = o4[0] - o4[3] * u * sd + o4[2] * q, z = o4[1] + o4[2] * u * sd + o4[3] * q; out.push(this.person({ mode: 'cross', spot: s, e: e.e, s: e.s + q, side: sd, off: 0, dir: 1, x, z, y: W.h(x, z), a: Math.atan2(o4[3] * sd, -o4[2] * sd) + (R() - .5) * .5, wait: 4 + R() * 22, v0: 1.1 + R() * .35, want: R() < .3 ? 'idle_phone' : R() < .5 ? 'idle_shift' : 'idle_look' })); } return out; }
    }
    const q = this.place(p, near, far, r < .4 ? e => e.c > 2 : null); if (!q || r >= .52 && [-11, 11].some(d => !(this.lineAt(q.e, clamp(q.s + d, 0, q.e.L), q.side, 1) > 0))) return out; const u = this.lineAt(q.e, q.s, q.side, .5 + R() * 1.4); if (!(u > 0)) return out;
    if (r < .4) { // a chat
      const n = R() < .6 ? 2 : 3, ro = .42 + n * .09, w = this.beside(q.e, 1.3), a9 = q.e.c < 9 && !q.e.br && this.room(q.e, q.s, q.side) < 2.3 ? out.none = 1 : 0, cx = q.x - q.dz * w * q.side, cz = q.z + q.dx * w * q.side, a0 = R() * TAU; if (a9) return out; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; const x = cx + Math.sin(a) * ro, z = cz + Math.cos(a) * ro; out.push(this.person({ mode: 'talk', e: q.e, s: q.s, x, z, y: this.ground(q.e, q.s, x, z), a: a + Math.PI, turn: i, n, tt: 0, want: i ? 'idle_listen' : 'talk_a' })); } const g = { t: 0, m: out }; for (const c of out) c.g = g; return out;
    }
    if (r < .52) { const c = this.person({ mode: 'stand', e: q.e, s: q.s, x: q.x - q.dz * u * q.side, z: q.z + q.dx * u * q.side, want: R() < .5 ? 'idle_phone' : ['idle_shift', 'idle_look', 'idle_arms', 'idle_hips'][R() * 4 | 0] }); c.y = this.ground(q.e, q.s, c.x, c.z); c.a = Math.atan2(q.dz * q.side, -q.dx * q.side) + (R() - .5) * 1.6; return [c]; }
    // walkers, nearly half of them in company: pairs side by side, threes with one a step behind, parents with children
    const g = R(), fam = g < .1 && this.kinds.some(K => K.small), n = fam ? R() < .6 ? 2 : 3 : g < .36 ? 2 : g < .44 ? 3 : 1, dir = R() < .5 ? 1 : -1, off = .5 + R() * 1.1; let lead = null, vmin = 9; for (let i = 0; i < n; i++) { const c = this.person({ mode: 'walk', small: fam && i === 1, e: q.e, s: q.s, dir, side: q.side, off, lead, lat: i === 2 ? fam ? .98 : .3 + R() * .15 : i * (fam ? .5 : .66), lag: i === 2 && !fam ? .85 + R() * .3 : R() * .22, x: q.x, z: q.z, fresh: 1 }); if (c.K.work && n > 1) { c.K = this.kinds[c.k = c.kind = this.kinds.findIndex(K => !K.work && !K.small)]; c.clip = ''; } if (lead) { c.mate = lead; if (i === 1) lead.mate = c; } if (c.K.work) { c.mode = 'work'; c.want = c.K.work; this.play(c, c.want); c.bl = 0; c.x = q.x - q.dz * (q.e.w / 2 + .3) * q.side; c.z = q.z + q.dx * (q.e.w / 2 + .3) * q.side; c.y = this.ground(q.e, q.s, c.x, c.z); c.a = Math.atan2(q.dx, q.dz); return [c]; } c.gait = !lead && n === 1 && !c.K.small && R() < .13 ? c.K.walkPhone || 'walk_phone' : c.K.walk || 'walk_relaxed'; c.v0 = (c.K.rows[c.gait]?.speed || 1.2) * c.h * (.93 + R() * .16); vmin = Math.min(vmin, c.v0); lead ||= c; this.play(c, c.gait); c.bl = 0; out.push(c); } for (const c of out) c.v0 = vmin; return out;
  }
  edgeAt(x, z, far = 9, ok) { let b = null, bd = far; for (const e of W.tileEdges[tileOf(x, z)] || []) { if (e.tu || e.un || e.c > 12 || ok && !ok(e)) continue; for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, l = Math.hypot(dx, dz) || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / l / l, 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; b = { e, s: e.S[j - 1] + t * l, x: px, z: pz, dx: dx / l, dz: dz / l, d, side: Math.sign((z - pz) * dx - (x - px) * dz) || 1 }; } } } return b; }
  ground(e, s, x, z) { return edgeY(e, s, x, z) + (e.br && e.c < 6 ? .15 : 0); }

  update(dt, p, me) {
    if (!this.sets.length || !W.tileEdges) return; const L = this.list, R = this.R; this.clock += dt;
    const want = Math.round(this.level.n * this.density); for (let i = L.length - 1; i >= 0; i--) { const c = L[i], x = c.x - p.x, z = c.z - p.z, d = Math.hypot(x, z); if (d > 135 || (c.gone || c.lead?.gone) && (d > 45 || d > 6 && x * Math.sin(me.a) + z * Math.cos(me.a) < 0)) this.drop(i); }
    if (L.length < 8) this.fill = 60; const out = q => q.length && (q[0].mode === 'stand' || q[0].mode === 'talk' || q[0].mode === 'work' || q[0].mode === 'cross') && q.some(c => this.blocked(c.x, c.z, c.e, true)), first = this.fill-- > 0, t0 = performance.now(); /* the streets fill over some frames, not in one */ for (let i = 0; i < (first ? 60 : 3) && L.length < want && (i < 2 || performance.now() - t0 < 2.5); i++) { const N = this.spawn(p, first); if (out(N)) { if (N[0].spot) N[0].spot.n = 0; continue; } for (const q of N) L.push(q); } while (L.length > want && !L.at(-1).keep) this.drop(L.length - 1);
    dt = Math.min(dt, .1); for (const c of L) this.live(c, dt, me); this.draw(p);
  }
  drop(i) { const c = this.list[i]; if (c.spot) c.spot.n = 0; for (const q of this.list) { if (q.lead === c) { q.lead = null; q.lat = 0; } if (q.mate === c) q.mate = null; } this.list.splice(i, 1); }
  // Turns round. Somebody who has to do it again and again is shut in on a scrap of pavement: he goes as soon as nobody looks
  back(c) { c.dir = -c.dir; c.turn = undefined; c.shut = this.clock - (c.bt ?? -99) < 9 ? (c.shut || 0) + 1 : 0; c.bt = this.clock; if (c.shut > 1) c.gone = 1; }
  step(c, dt) {
    const l = c.lead; if (l) { c.e = l.e; c.s = l.s - (c.lag || 0) * l.dir; c.dir = l.dir; c.side = l.side; c.off = l.off; return; }
    c.s += c.v * dt * c.dir; const rest = c.dir > 0 ? c.e.L - c.s : c.s; if (rest > 16) { c.turn = undefined; return; }
    if (c.turn === undefined) c.turn = this.corner(c); const t = c.turn; if (rest > (t ? t.a : .3) && rest > 0) { /* no way on round this corner: he turns at the kerb, not out on the crossing street */ if (!t && c.e.c < 9 && !c.e.br && rest < 14 && this.clock - (c.bt ?? -9) > 3) { along(c.e, c.s, o4); if (this.blocked(c.x + o4[2] * c.dir * .6, c.z + o4[3] * c.dir * .6, c.e, true)) this.back(c); } return; } c.turn = undefined;
    if (!t) { this.back(c); c.s = clamp(c.s, 0, c.e.L); return; }
    c.e = t.q; c.dir = t.dir; c.side = t.s2; c.s = t.dir > 0 ? t.b : t.q.L - t.b;
    // some cross the street they have come to instead of turning into it
    if (c.solo && t.q.c > 1 && t.q.c < 7 && !t.q.br && t.q.L > 14 && this.R() < .35 && this.room(t.q, c.s, -c.side) > .8) { c.s = clamp(c.s, 1.5, t.q.L - 1.5); c.mode = 'cross'; c.want = 'idle_look'; c.wait = .6 + this.R() * 2; }
  }
  live(c, dt, me) {
    const dx = me.x - c.x, dz = me.z - c.z, d = Math.hypot(dx, dz) || 1, waving = c.wave > 0; c.wave = Math.max(0, c.wave - dt); let to = c.want || 'idle_shift', tx = c.x, tz = c.z, ta = c.a, sp = 0;
    if (waving && c.clip !== 'wave' && c.mode !== 'sit' && !c.greet) c.greet = c.K.rows.wave ? c.K.rows.wave.dur : 0; if (c.greet > 0) { c.greet -= dt; if (c.greet <= 0) c.greet = 0; }
    if (c.fear > 0) c.fear -= dt; else if (me.on && d < 1.7 && Math.abs(me.v) > 3.5 && c.mode !== 'sit' && c.K.rows.startle) c.fear = c.K.rows.startle.dur;
    if (c.mode === 'walk' || c.mode === 'over') {
      const car = c.mode === 'over' && this.carAhead(c); c.held = car ? (c.held || 0) + dt : c.held > 3 && c.mode === 'over' ? c.held : 0; /* both wait for the other: after three seconds he goes on past it */ const halt = c.greet > 0 || c.speak > 0 || c.fear > 0 || c.lead?.greet > 0 || car && c.held < 3; c.v += ((halt ? 0 : c.v0) - c.v) * Math.min(1, dt * 4); const X = c.x, Z = c.z;
      if (c.mode === 'walk') { this.step(c, dt); along(c.e, clamp(c.s, 0, c.e.L), o4); let u = this.lineAt(c.e, c.s, c.side, c.off + (c.e.c >= 9 ? 0 : c.lat || 0)) + (c.e.c >= 9 ? (c.lat || 0) * c.side : 0); if (c.e.c < 9 ? !(u > 0) : u !== u) { u = c.lw === c.e && c.lu || c.e.w / 2 + .3; if (!c.lead && !((c.back || 0) > this.clock)) { this.back(c); c.back = this.clock + 4; } } else { c.lu = u; c.lw = c.e; } tx = o4[0] - o4[3] * u * c.side; tz = o4[1] + o4[2] * u * c.side; ta = Math.atan2(o4[2] * c.dir, o4[3] * c.dir); }
      else { const g = Math.hypot(c.gx - c.x, c.gz - c.z); ta = Math.atan2(c.gx - c.x, c.gz - c.z); if (g < .4) { c.mode = 'walk'; c.side = -c.side; c.off = .5 + this.R() * 1.2; c.dir = this.R() < .5 ? 1 : -1; if (c.spot) { c.spot.n = 0; c.spot = null; } } tx = c.x + (c.gx - c.x) / Math.max(g, .01) * 1; tz = c.z + (c.gz - c.z) / Math.max(g, .01) * 1; }
      if (me.on && d < 2.6 && Math.abs(me.v) > 1) { tx -= dx / d * 1.4; tz -= dz / d * 1.4; } if (c.fresh) { c.x = tx; c.z = tz; c.fresh = 0; c.a = ta; }
      else { const gx = tx - c.x, gz = tz - c.z, g = Math.hypot(gx, gz); if (g > 25) { c.x = tx; c.z = tz; } else if (g > .001) { const m = Math.min(g, (c.v * (c.mode === 'walk' ? 1 + Math.min(.35, g * .5) : 1) + (d < 2.6 ? 1.2 : 0)) * dt); c.x += gx / g * m; c.z += gz / g * m; if (g > .5) ta = Math.atan2(gx, gz); } }
      sp = Math.hypot(c.x - X, c.z - Z) / Math.max(dt, .001); c.sp += (sp - c.sp) * Math.min(1, dt * 6); to = c.sp < .25 ? 'idle_shift' : c.gait || c.K.walk || 'walk_relaxed'; c.y = this.ground(c.e, clamp(c.s, 0, c.e.L), c.x, c.z);
    } else if (c.mode === 'cross') { c.wait -= dt; along(c.e, clamp(c.s, 0, c.e.L), o4); ta = Math.atan2(o4[3] * c.side, -o4[2] * c.side); if (c.wait < 0 && d > 5 && this.clearRoad(c)) { c.mode = 'over'; along(c.e, clamp(c.s, 0, c.e.L), o4); const u = c.e.w / 2 + 1; c.gx = o4[0] + o4[3] * u * c.side; c.gz = o4[1] - o4[2] * u * c.side; c.gait = c.K.walk || 'walk_relaxed'; } }
    else if (c.mode === 'talk') { const g = c.g; if (g.m[0] === c && (g.t -= dt) < 0) { g.t = 4 + this.R() * 7; const who = this.R() * g.m.length | 0; g.m.forEach((q, i) => q.want = i === who ? ['talk_a', 'talk_b', 'talk_c'][this.R() * 3 | 0] : this.R() < .7 ? 'idle_listen' : 'idle_shift'); } to = c.want; }
    if (c.speak > 0) c.speak -= dt; /* voices.js: he has something to say to the rider */ if (c.fear > 0) to = 'startle'; else if (c.speak > 0 && c.mode !== 'sit' && c.K.rows[c.says]) { to = c.says; ta = Math.atan2(dx, dz); } else if (c.greet > 0) { to = 'wave'; ta = Math.atan2(dx, dz); }
    const da = wrap(ta - c.a); c.a += da * Math.min(1, dt * 5); this.play(c, to);
    if ((c.nb -= dt) < 0) c.nb = this.R() < .15 ? .3 : 1.8 + this.R() * 4.5; c.blink = c.nb < .17 ? Math.min(1, (.17 - Math.abs(c.nb - .085) * 2) / .06) : 0;
    // eyes on the rider: heads turn when the bike comes near
    let yaw = 0; if (c.mate && c.mode === 'walk') { if ((c.gl = (c.gl ?? this.R() * 6) - dt) < 0) c.gl = 3 + this.R() * 6; if (c.gl < 2.2) yaw = clamp(wrap(Math.atan2(c.mate.x - c.x, c.mate.z - c.z) - c.a), -.95, .95); } if (d < 9 && c.mode !== 'work' && !/phone/.test(c.clip) && (c.seed ??= this.R()) < .75) { yaw = wrap(Math.atan2(dx, dz) - c.a); yaw = Math.abs(yaw) > 1.9 ? 0 : clamp(yaw, -1.05, 1.05) * Math.min(1, (9 - d) / 3); } c.yaw += (yaw - c.yaw) * Math.min(1, dt * 3.5);
    const r = c.K.rows[c.clip]; c.t += dt * (r.speed ? clamp(c.sp / (r.speed * c.h), .6, 1.4) : 1); if (c.bl > 0) c.bl = Math.max(0, c.bl - dt * 3.6);
  }
  row(K, n, t, out) { const r = K.rows[n], f = r.loop ? ((t / r.dur) % 1 + 1) % 1 * r.n : clamp(t / r.dur, 0, 1) * (r.n - 1), i = Math.min(r.n - 1, f | 0); out[0] = r.y + i; out[1] = r.y + (i + 1 < r.n ? i + 1 : r.loop ? 0 : i); out[2] = f - i; return out; }
  put(c, l) {
    const K = c.K, m = K.sets[l], i = m.count; if (i >= m.userData.cap) return l < 2 ? this.put(c, l + 1) : false; m.count++; const A = m.geometry.attributes, M = m.instanceMatrix.array, o = i * 16, s = Math.sin(c.a) * c.h, q = Math.cos(c.a) * c.h, h = c.h;
    const g = c.w || 1; M[o] = q * g; M[o + 1] = 0; M[o + 2] = -s * g; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = h; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = s * g; M[o + 9] = 0; M[o + 10] = q * g; M[o + 11] = 0; M[o + 12] = c.x; M[o + 13] = c.y; M[o + 14] = c.z; M[o + 15] = 1;
    const a = A.iA.array, b = A.iB.array, k = A.iC.array, v = i * 4, r = this.tmp ||= [0, 0, 0]; this.row(K, c.clip, c.t, r); a[v] = r[0]; a[v + 1] = r[1]; a[v + 2] = r[2] + 2 * Math.round(7 * Math.max(c.lid ?? .1, c.blink || 0)); a[v + 3] = c.yaw + (/phone|call/.test(c.clip) ? 10 : 0); if (c.bl > 0 && c.old) { this.row(K, c.old, c.ot, r); b[v] = r[0]; b[v + 1] = r[1]; b[v + 2] = r[2]; b[v + 3] = c.bl * c.bl * (3 - 2 * c.bl); } else b[v + 3] = 0; k[v] = c.C[0]; k[v + 1] = c.C[1]; k[v + 2] = c.C[2]; k[v + 3] = c.C[3]; return true;
  }
  draw(p) {
    for (const m of this.sets) m.count = 0; const Q = this.level, n = [0, 0, 0], cam = this.cam; let fx = 0, fz = 0, cx = p.x, cz = p.z, z = 1, tn = 9; const S = this.seen ||= [], one = this.level !== LOD.high; S.length = 0; for (const K of this.kinds) if (K) K.n1 = 0; if (cam?.isPerspectiveCamera) { const e = cam.matrixWorld.elements; fx = -e[8]; fz = -e[10]; cx = e[12]; cz = e[14]; const l = Math.hypot(fx, fz); if (l > .5) { fx /= l; fz /= l; } else fx = fz = 0; z = Math.tan(cam.fov * .00873) / .7; tn = Math.tan(cam.fov * .00873) * cam.aspect; }
    for (const c of this.list) { const dx = c.x - cx, dz = c.z - cz, d = Math.hypot(dx, dz) * z; const f = dx * fx + dz * fz; if (d > 8 && (fx || fz) && (f < -6 || Math.abs(dx * fz - dz * fx) > Math.max(0, f) * tn + 7)) continue; /* out of the picture, and his shadow too */ let l = d < Q.d[0] ? 0 : d < Q.d[1] ? 1 : 2; while (l < 2 && n[l] >= Q.cap[l]) l++; n[l]++; c.lo = l; if (l === 1) c.K.n1++; S.push(c); } for (const c of S) this.put(c, one && c.lo === 2 && c.K.n1 ? 1 : c.lo); /* one draw for a kind instead of two */ this.flush();
  }
  flush() { for (const m of this.sets) { m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.needsUpdate = true; const A = m.geometry.attributes; A.iA.needsUpdate = A.iB.needsUpdate = A.iC.needsUpdate = true; } }
}

/** p: { line:1 } everybody side by side · { who:[…], clip, lod, look } chosen ones · { crowd:n } a square full of people */
export async function lab({ scene, p }) {
  if (p.base) globalThis.PEOPLE_BASE = p.base;
  const P = new People(scene); await P.ready; const K = P.kinds, L = []; const ids = p.who || K.map(k => k.id), n = ids.length;
  if (p.crowd) for (let i = 0; i < p.crowd; i++) { const c = P.person({ x: (P.R() - .5) * (p.w || 26), z: -P.R() * (p.w || 26) }); c.w0 = P.R() < .6; c.clip = ''; P.play(c, c.K.work || (c.w0 ? c.K.walk || 'walk_relaxed' : Object.keys(STILL)[P.R() * 9 | 0])); c.bl = 0; L.push(c); }
  else ids.forEach((id, i) => { const k = K.findIndex(q => q.id === id); if (k < 0) return; const c = P.person({ kind: k, h: K[k].fix || 1, w: 1, x: (i % (p.row || 99) - (Math.min(n, p.row || 99) - 1) / 2) * (p.gap || .8), z: -Math.floor(i / (p.row || 99)) * 1.4, a: p.a || 0 }); const q = p.look !== undefined && p.look !== null && K[k].looks?.[p.look % K[k].looks.length]; if (q) c.C = [0, 1, 2, 3].map(j => packed(q[j])); c.clip = ''; P.play(c, p.clip || K[k].work || 'idle_shift'); c.bl = 0; c.t0 = p.t ?? i * 1.3; L.push(c); });
  return (t, s) => { for (const m of P.sets) m.count = 0; L.forEach((c, i) => { c.t = (c.t0 ?? i * .7) + t; if (s.yaw != null) c.yaw = s.yaw; c.blink = s.blink || 0; if (s.turn != null) c.a = s.turn; if (s.clip) { c.clip = ''; P.play(c, c.K.rows[s.clip] ? s.clip : c.K.walk); c.bl = 0; c.t = (c.t0 || 0) + t; } const d = Math.hypot(c.x - s.cam[0], c.z - s.cam[2]); P.put(c, s.lod ?? p.lod ?? (d < 14 ? 0 : d < 40 ? 1 : 2)); }); P.flush(); };
}
