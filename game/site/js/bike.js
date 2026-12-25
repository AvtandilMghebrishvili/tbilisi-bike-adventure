import * as T from '../lib/three.module.js';
import { glb as model } from './unpack.js';
import { cover, PATIENT } from './textures.js';
import { W, floor, tileOf, TS, nearest } from './world.js';
import { shared } from './sky.js';

/* The bike. Models: tools/bike_build.py → models/bike.glb, tools/bike_hands.py → models/hands.glb, tools/bike_rider.py → models/bike_rider.glb.
   Bike space: z forward, y up, wheels on y = 0. Part names end in H (near) or L (light); F is one far mesh of the whole bike. */
const HB = [0, 1.09, .30], HD = new T.Vector3(0, .985, .338), AX = new T.Vector3(0, 1, -.36).normalize(), BB = [0, .30, -.03], WR = .335;
// What differs from bike to bike (js/garage.js); these are the numbers of the city bike
export const FIT = { wr: WR, zf: .62, zr: -.50, bb: BB, hip: [1.045, -.262], lean: 0, hb: HB, grip: [.2901, 1.1238, .2280], gout: [.8618, -.0407, -.5056], turn: 0, scr: [.012, .022, 1] };
export const GEAR = { k: 1, hill: 1, F: 1, push: 1, cap: 21, hop: 1, soft: 1, full: 16, motor: 0 };
const glb = u => model(new URL('../models/' + u.replace('.glb', '.bin'), import.meta.url).href);
// Small numbers from the file back to metres in the geometry, so that the shader can use them as places on the bike
const real = m => { m.updateMatrix(); const g = m.geometry, p = g.attributes.position, f = new Float32Array(p.count * 3), v = new T.Vector3(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrix).toArray(f, i * 3); g.setAttribute('position', new T.BufferAttribute(f, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
let P; const parts = () => P ||= glb('bike.glb').then(g => { const o = {}; g.scene.traverse(m => { if (m.isMesh) o[m.name] = real(m); }); return o; });
// Fine relief for all painted, moulded and brushed parts: grain slopes, streaks, smudges in one small picture
let DT; function detail() {
  if (DT) return DT; const n = 256, d = new Uint8Array(n * n * 4), r = new Float32Array(n * n), s = new Float32Array(n * n), q = new Float32Array(n * n); let k = 7; const R = () => (k = (k * 16807) % 2147483647) / 2147483647;
  const blur = (a, w, h) => { for (const [st, c] of [[1, w], [n, h]]) { if (!c) continue; const b = a.slice(); for (let i = 0; i < a.length; i++) { let t = 0; for (let j = -c; j <= c; j++) t += st === 1 ? b[(i - i % n) + ((i % n + j + n) % n)] : b[(i + j * n + a.length) % a.length]; a[i] = t / (2 * c + 1); } } };
  for (let i = 0; i < n * n; i++) { r[i] = R(); s[i] = R(); q[i] = R(); } blur(r, 1, 1); blur(r, 1, 1); blur(s, 24, 0); blur(q, 9, 9); blur(q, 7, 7); const nm = a => { let lo = 9, hi = -9; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) / (hi - lo); }; nm(r); nm(s); nm(q);
  for (let i = 0; i < n * n; i++) { const x = i % n, dx = r[i - x + (x + 1) % n] - r[i], dy = r[(i + n) % (n * n)] - r[i]; d.set([128 + dx * 300, 128 + dy * 300, s[i] * 255, q[i] * 255], i * 4); }
  DT = new T.DataTexture(d, n, n); DT.wrapS = DT.wrapT = T.RepeatWrapping; DT.minFilter = T.LinearMipmapLinearFilter; DT.magFilter = T.LinearFilter; DT.generateMipmaps = true; DT.anisotropy = 4; DT.needsUpdate = true; return DT;
}
const glow = { front: { value: 0 }, tail: { value: 0 } }; // lamps, shared by all bikes that are being ridden
export function bikeMat(own) { // one material for the whole bike: vertex alpha says what each part is made of
  const m = new T.MeshStandardMaterial({ vertexColors: true }), paint = m.userData.paint = { value: new T.Color(1, 1, 1) }; m.customProgramCacheKey = () => 'bike' + (own ? 1 : 0); m.onBeforeCompile = s => {
    s.uniforms.tD = { value: detail() }; s.uniforms.uP = paint; s.uniforms.uF = own ? glow.front : { value: 0 }; s.uniforms.uT = own ? glow.tail : { value: 0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vQ=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tD; uniform vec3 uP; uniform float uF,uT; varying vec3 vO,vQ; vec4 dA,dB; int mI;
      //                         silver steel plast rubb  brass glass lamp  tail  refl  sadl  dark  acc   cord  cloth skin
      const float mR[15]=float[](.40, .27, .56, .84, .24, .07, .12, .16, .22, .66, .40, .42, .80, .93, .60), mM[15]=float[](.62,1.,0.,0.,1.,0.,0.,0.,0.,0.,.75,0.,0.,0.,0.), mG[15]=float[](.05,.03,.42,.6,.02,0.,0.,0.,0.,.75,.10,.05,.5,.85,.07);`)
      .replace('#include <color_fragment>', `mI=int(vColor.a*15.+.5); vec3 aQ=abs(vQ); vec2 uv=aQ.x>aQ.y&&aQ.x>aQ.z?vO.zy:aQ.y>aQ.z?vO.xz:vO.xy; dA=texture2D(tD,uv*26.); dB=texture2D(tD,uv*2.3);
      diffuseColor.rgb=vColor.rgb*vColor.rgb; if(mI==0) diffuseColor.rgb*=uP; float gr=smoothstep(.5,.75,dB.a)*smoothstep(.3,.7,dA.a); float low=smoothstep(.62,.05,vO.y); if(mI==2||mI==3||mI==9||mI==10) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.075,.062),gr*.05+low*.16*dA.a); else if(mI==14) diffuseColor.rgb*=vec3(.96,.92,.90)+vec3(.05,.08,.09)*dB.a+(dA.a-.5)*.06; else if(mI==0) diffuseColor.rgb*=.92+.12*dB.a-.10*gr*low;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mR[mI]+(dB.a-.5)*(mI==5?.10:.22)+(mI==1?(dA.b-.5)*.18:0.),.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mM[mI];')
      .replace('#include <normal_fragment_maps>', `{ vec2 g=(dA.rg-.5)*mG[mI]; if(mI==1||mI==10) g+=vec2(0.,(dA.b-.5)*.10); vec3 oN=vQ; vec3 t=aQ.x>aQ.y&&aQ.x>aQ.z?vec3(0.,g.y,g.x):aQ.y>aQ.z?vec3(g.x,0.,g.y):vec3(g.x,g.y,0.); vec3 q0=dFdx(vO),q1=dFdy(vO),e0=dFdx(-vViewPosition),e1=dFdy(-vViewPosition); vec3 c0=cross(q1,oN),c1=cross(oN,q0); float dt=dot(q0,c0); if(abs(dt)>1e-14) normal=normalize(normal+(e0*dot(t,c0)+e1*dot(t,c1))/dt*1.); }`)
      .replace('#include <emissivemap_fragment>', `if(mI==6) totalEmissiveRadiance=vec3(1.,.93,.78)*uF; if(mI==7) totalEmissiveRadiance=vec3(1.,.03,.02)*uT; if(mI==8) totalEmissiveRadiance=diffuseColor.rgb*.12;`); }; return m;
}
// The round glass of the old-timer's speedometer: the middle of the display's picture
const disc = () => { const g = new T.CircleGeometry(.0965 * 122 / 384, 40), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .5 + (u.getX(i) - .5) * 244 / 384, .5 + (u.getY(i) - .5) * 244 / 272); return g; };
const mesh = (g, m, sh = true) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = sh; return o; };
let HG; const hands = () => HG ||= glb('hands.glb').then(g => { const o = {}; HG.m = null; g.scene.traverse(m => { if (m.isMesh) { o[m.name] = real(m); if (m.name === 'glove') { o.m = m.material; HG.m = o.m; o.m.roughness = .74; o.m.normalScale.set(1.25, 1.25); } } }); return o; });
const NJ = 22, PA = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20], v3 = (a, b, c) => new T.Vector3(a, b, c), ease = t => t * t * (3 - 2 * t), cl = (x, a, b) => x < a ? a : x > b ? b : x, noise = t => Math.sin(t * 1.7) * .5 + Math.sin(t * 2.93 + 1.3) * .3 + Math.sin(t * 5.1 + .4) * .2;

/* The rider: a person on the 22 joints of moves.js. Hands stay on the bars and feet on the pedals by two-bone reach; recorded clips are blended in for getting on and off. */
class Rider {
  constructor(g, moves) {
    const rest = g.scene.userData.rest, H = g.scene.userData.hand; this.moves = moves; this.rest = rest.map(p => v3(...p)); this.off = this.rest.map((p, i) => i ? p.clone().sub(this.rest[PA[i]]) : p.clone()); this.body = moves?.makeBody(rest); this.R = this.rest.map(() => new T.Quaternion()); this.p = this.rest.map(p => p.clone()); this.q = new Float32Array(88); this.pp = new Float32Array(3); this.cr = new Float32Array(88); this.cp = new Float32Array(66); this.group = new T.Group(); this.shift = v3(0, 0, 0);
    const bones = this.rest.map(() => new T.Bone()), sk = this.sk = new T.Skeleton(bones, bones.map(() => new T.Matrix4())); sk.update = () => { if (sk.boneTexture) sk.boneTexture.needsUpdate = true; };
    g.scene.updateMatrixWorld(true); const L = []; g.scene.traverse(m => m.isMesh && L.push(m)); for (const m of L) { real(m); const s = new T.SkinnedMesh(m.geometry, m.material); m.material.vertexColors = true; s.bindMode = 'detached'; s.bind(sk, new T.Matrix4()); s.frustumCulled = false; s.castShadow = s.receiveShadow = true; this.group.add(s); }
    // Frames of the limbs at rest: along the bone, and the hinge
    const fr = (d, h) => { const z = d.clone().normalize(), x = h.clone().addScaledVector(z, -h.dot(z)).normalize(), y = z.clone().cross(x); return new T.Matrix4().makeBasis(x, y, z); }; this.fr = fr; const inv = m => m.transpose(); this.limb = {};
    for (const [n, a, b, c, pole] of [['al', 7, 8, 9, v3(.25, -.3, -1)], ['ar', 11, 12, 13, v3(-.25, -.3, -1)], ['ll', 14, 15, 16, v3(0, 0, 1)], ['lr', 18, 19, 20, v3(0, 0, 1)]]) { const u = this.off[b], w = this.off[c], ax = u.clone().add(w).normalize(), h = ax.cross(pole).normalize(); this.limb[n] = { a, b, c, l1: u.length(), l2: w.length(), i1: inv(fr(u, h)), i2: inv(fr(w, h)) }; }
    const f = v3(...H.finger), e = v3(...H.little), k = v3(...H.back); this.hand = [1, -1].map(s => { const m = v => v3(v.x * s, v.y, v.z); return { i: inv(fr(m(f), m(e))), grip: m(f).multiplyScalar(.078).addScaledVector(m(k), -.030) }; }); this.at = { lf: v3(0, 0, 0), rf: v3(0, 0, 0), lh: v3(0, 0, 0), rh: v3(0, 0, 0) };
  }
  // End of the limb goes to t, the middle joint towards pole
  reach(n, t, pole) { const L = this.limb[n], a = this.p[L.a], u = _a.copy(t).sub(a), d = Math.min(u.length(), (L.l1 + L.l2) * .998); u.normalize(); const c = cl((L.l1 * L.l1 + d * d - L.l2 * L.l2) / (2 * L.l1 * d), -1, 1), s = Math.sqrt(1 - c * c), v = _b.copy(pole).addScaledVector(u, -pole.dot(u)).normalize(), h = _c.crossVectors(u, v), m = this.p[L.b].copy(a).addScaledVector(u, c * L.l1).addScaledVector(v, s * L.l1), e = this.p[L.c].copy(a).addScaledVector(u, d); this.R[L.a].setFromRotationMatrix(this.fr(_d.copy(m).sub(a), h).multiply(L.i1)); this.R[L.b].setFromRotationMatrix(this.fr(_d.copy(e).sub(m), h).multiply(L.i2)); }
  child(i) { this.p[i].copy(this.off[i]).applyQuaternion(this.R[PA[i]]).add(this.p[PA[i]]); }
  // Collar bone j is set: the hand goes to the grip g = {p, out, elbow}, the elbow follows
  arm(j, k, sg, g) { const hd = this.hand[k]; this.child(j + 1); _x.copy(g.elbow).sub(g.p).normalize().negate(); this.R[j + 3].setFromRotationMatrix(this.fr(_x.addScaledVector(g.out, -_x.dot(g.out)), g.out).multiply(hd.i)); _y.copy(hd.grip).applyQuaternion(this.R[j + 3]); _y.subVectors(g.p, _y); this.reach(k ? 'ar' : 'al', _y, g.pole ? _z.set(sg * .3, -.55, -1) : _z.set(sg * .75, -1, -.35)); }
  // s: {hip:[x,y,z], lean, roll, look:[yaw,pitch], grips:[l,r] each {p, out, elbow}, feet:[l,r] each {p, pitch}, knee}, w: how much of the clip at time t is seen
  pose(s, clip, t, w) {
    const R = this.R, p = this.p; p[0].set(...s.hip); R[0].setFromEuler(_e.set(s.lean * .55, s.yaw * .25, s.roll, 'YXZ'));
    const bend = [0, .72, .92, 1.12]; for (let i = 1; i < 4; i++) { this.child(i); R[i].setFromEuler(_e.set(s.lean * bend[i], s.yaw * (.25 + i * .12), s.roll * (1 - i * .3), 'YXZ')); } this.child(4); R[4].setFromEuler(_e.set(s.lean * .55 + s.look[1] * .4, s.look[0] * .5 + s.yaw * .5, 0, 'YXZ')); this.child(5); R[5].setFromEuler(_e.set(.06 + s.look[1], s.look[0], 0, 'YXZ'));
    for (const [j, k, sg] of ARMS) { this.child(j); R[j].copy(R[3]).multiply(_q.setFromEuler(_e.set(0, -.16 * sg, .05 * sg))); this.arm(j, k, sg, s.grips[k]); }
    for (const [j, k, sg] of [[14, 0, 1], [18, 1, -1]]) { this.child(j); const f = s.feet[k]; R[j + 2].setFromEuler(_e.set(f.pitch, sg * .04, 0, 'YXZ')); R[j + 3].copy(R[j + 2]); _y.copy(this.off[j + 3]).multiplyScalar(.86).applyQuaternion(R[j + 2]); _y.y -= .058; _y.subVectors(f.p, _y); _y.y += 0; this.reach(k ? 'lr' : 'll', _y, _z.set(sg * (.10 + (f.out || 0)), .15, 1)); this.child(j + 3); }
    if (clip && w > 0 && this.moves) { const M = this.moves; M.sample(clip, t, this.q, this.pp); M.solve(this.q, this.pp, this.cr, this.cp, this.body); const px = _x.set(this.cp[0], this.cp[1], this.cp[2]).add(this.shift); _x.z -= .21 * (1 - ease(cl(t / 2.2 / .34, 0, 1))); _x.x += .05 * (1 - ease(cl(t / 2.2 / .34, 0, 1))); /* he waits a step behind the bars, where his arms have room */ p[0].lerp(px, w); for (let i = 0; i < NJ; i++) { _q.fromArray(this.cr, i * 4); R[i].slerp(_q, w); if (i) this.child(i); }
      // The clip was worked out for another body: only its trunk and legs are kept, the hands hold what they are meant to. The right one starts on the saddle and crosses to its grip as the leg goes over.
      const far = ease(cl((t / 2.2 - .24) / .24, 0, 1)); for (const [j, k, sg] of ARMS) { const g = s.grips[k], h = _hg; h.p.copy(g.p); h.out.copy(g.out); if (k) { h.p.lerp(_x.set(-.01, 1.015, -.19), 1 - far); h.p.y += Math.sin(far * Math.PI) * .10; h.out.lerp(_x.set(-1, -.05, -.1), 1 - far).normalize(); } this.child(j + 1); h.elbow.copy(p[j + 1]).lerp(h.p, .5); h.elbow.x += sg * .06; h.elbow.y -= .10; h.elbow.z -= .12; h.elbow.lerp(g.elbow, (1 - w) * (k ? far : 1)); this.arm(j, k, sg, h); } }
    const B = this.sk.boneMatrices; for (let i = 0; i < NJ; i++) { _m.compose(p[i], R[i], ONE); const r = this.rest[i], e = _m.elements; for (let k = 0; k < 3; k++) e[12 + k] -= e[k] * r.x + e[4 + k] * r.y + e[8 + k] * r.z; _m.toArray(B, i * 16); }
  }
}
const ARMS = [[6, 0, 1], [10, 1, -1]], _hg = { p: v3(0, 0, 0), out: v3(0, 0, 0), elbow: v3(0, 0, 0), pole: true }, _a = v3(0, 0, 0), _b = _a.clone(), _c = _a.clone(), _d = _a.clone(), _x = _a.clone(), _y = _a.clone(), _z = _a.clone(), _e = new T.Euler(), _q = new T.Quaternion(), _m = new T.Matrix4(), ONE = v3(1, 1, 1);

const WHITE = new T.Color(1, 1, 1);
const HIT = { nx: 0, nz: 0, into: 0 }, PU = { x: 0, z: 0, nx: 0, nz: 0, hit: 0 }, WHO = { x: 0, z: 0, y: 0, a: 0, on: null };
export class Bike {
  constructor(renderer, tex) {
    Object.assign(this, { x: 0, z: 0, y: 0, a: 0, v: 0, steer: 0, lean: 0, vy: 0, air: false, wheelie: 0, pitch: 0, odo: 0, cad: 0, spin: 0, skid: 0, stand: 0, bump: 0, on: null, trip: 0, crash: 0, slope: 0, airT: 0, near: null, off: false,
      pw: 0, sv: 0, lv: 0, wv: 0, wt: 0, sus: 0, susV: 0, dive: 0, dv: 0, rough: 0, tick: 0, slip: 0, coast: false, lit: false, empty: undefined, mt: 1, side: 0, foot: 0, kick: 0, lag: 0, dr: 0, nose: 0, nv: 0, piv: 0, hopA: 0, touch: 0, flip: null });
    this.gear = GEAR; this.fit = FIT; this.tune = { ang: 55, sens: 1, top: 34 }; // from the settings: how far the bars turn (degrees), how quickly they answer, speed he reaches on the flat, seated (km/h)
    // ---- Seen from the saddle, drawn after the city with a depth and a sun of its own. main.js moves `bars`; everything else hangs inside it.
    this.cock = new T.Scene(); const g = this.bars = new T.Group(); this.cock.add(g); this.cl = new T.DirectionalLight(0xffffff, 3); this.ch = new T.HemisphereLight(0xffffff, 0x777066, .5); this.cock.add(this.cl, this.cl.target, this.ch);
    const sh = this.cl.shadow; this.cl.castShadow = true; sh.mapSize.set(1024, 1024); sh.camera.left = sh.camera.bottom = -.62; sh.camera.right = sh.camera.top = .62; sh.camera.near = .1; sh.camera.far = 4; sh.bias = -.0012; sh.normalBias = .0025; sh.radius = 2; this.cl.target.position.set(0, -.5, -.6);
    this.cock.onBeforeRender = () => { const L = this.cl; if (L.intensity !== this.lit0) { L.color.lerp(WHITE, .55); this.lit0 = L.intensity *= .72; } /* so near the eye a low warm sun would turn black plastic khaki */ this.cl.position.normalize().multiplyScalar(2).add(this.cl.target.position); renderer.shadowMap.needsUpdate = true; }; // main.js stops the shadows of the city here; these are for the bars alone
    const rig = this.rig = new T.Group(); rig.rotation.y = Math.PI; g.add(rig); this.rigF = new T.Group(); rig.add(this.rigF); this.disp = document.createElement('canvas'); this.disp.width = 384; this.disp.height = 272; this.dt = new T.CanvasTexture(this.disp); this.dt.colorSpace = T.SRGBColorSpace; this.dt.anisotropy = 8;
    // ---- Seen from outside: ground → lean → wheelie → parts
    const o = this.model = new T.Group(); this.in = new T.Group(); o.add(this.in); this.st = new T.Group(); this.st.position.copy(HD); this.stp = new T.Group(); this.stp.position.copy(HD).negate(); this.st.add(this.stp); this.in.add(this.st);
    this.s = { hip: [0, 0, 0], lean: 0, roll: 0, yaw: 0, look: [0, 0], grips: [0, 1].map(k => ({ p: v3(0, 0, 0), out: v3(0, 0, 0), elbow: v3(0, 0, 0) })), feet: [0, 1].map(() => ({ p: v3(0, 0, 0), pitch: 0, out: 0 })) };
    const all = cover.then(() => this.dress()); this.ready = PATIENT ? all : Promise.resolve(); all.catch(e => { if (!PATIENT) console.error('bike', e); }); this.display(0, 0, '', false);
  }
  async dress() {
    const mv = import('./moves.js').then(async m => { await m.loadMoves(); return m; }).catch(() => null), [Q, H, R, M] = await Promise.all([parts(), hands(), glb('bike_rider.glb'), mv]), m = this.mat = bikeMat(true), at = (g, p, x, y, z) => { const o = mesh(Q[g], m); o.position.set(x, y, z); (p || this.in).add(o); return o; };
    // cockpit
    const [x, y, z] = HB; const own = this.own = []; for (const n of ['barsH', 'frontH']) { const o = mesh(Q[n], m); own.push(o); this.rig.add(o); } this.rigW = mesh(Q.wheelFH, m); this.rigW.position.set(0, WR, .62); this.rig.add(this.rigW); const f = mesh(Q.frameH, m); own.push(f); this.rigF.add(f); f.castShadow = this.rigW.castShadow = false; for (const c of this.rig.children) if (c !== this.rigF) c.position.sub(_a.set(x, y, z)); f.position.set(-x, -y, -z); this.rigF.rotation.y = 0;
    // the sleeve goes on past the elbow: the same cloth turned round, from a rounded elbow to the shoulder
    const E = v3(-.486, 1.015, -.192), F = v3(-.291, 1.088, .053), Sh = v3(-.150, 1.24, -.36), l0 = F.distanceTo(E), l1 = Sh.distanceTo(E), d0 = F.clone().sub(E).normalize(), d1 = Sh.clone().sub(E).normalize(), Z = v3(0, 0, 1), upper = H.upper ||= H.sleeve.clone().applyMatrix4(new T.Matrix4().makeTranslation(-E.x, -E.y, -E.z)).applyQuaternion(new T.Quaternion().setFromUnitVectors(d0, Z)).scale(1.04, 1.04, l1 / l0).applyQuaternion(new T.Quaternion().setFromUnitVectors(Z, d1)).translate(E.x, E.y, E.z);
    this.arms = [1, -1].map(s => { const h = new T.Group(); h.scale.x = s; h.position.set(-x, -y, -z); h.add(mesh(H.glove, H.m), mesh(H.wrist, m), mesh(H.sleeve, m), mesh(upper, m)); const g = new T.Group(), P = v3(-.306, 1.126, .211); // hand turned on the grip so the forearm runs to the corner of the picture
      h.sl = h.children.slice(1); for (const o of h.children) o.position.sub(P); g.position.copy(P); g.rotation.y = .26; g.add(...h.children.slice()); h.add(g); g.sl = h.sl; this.rig.add(h); return g; });
    // the picture of the display lies in the frame of the housing
    const up = v3(0, .74, -.67).normalize(), rt = v3(-1, 0, 0), dm = this.screen = new T.Mesh(new T.PlaneGeometry(.0965, .0684), new T.MeshBasicMaterial({ map: this.dt, toneMapped: false })); _m.makeBasis(rt, up.clone().cross(rt), up); dm.quaternion.setFromRotationMatrix(_m); dm.position.set(0, .012, .022).addScaledVector(up, .017 - .0007); this.rig.add(dm); const d2 = dm.clone(); d2.position.add(_a.set(x, y, z)); this.stp.add(d2); this.screen2 = d2;
    // whole bike: light bars, full frame
    own.push(at('barsL', this.stp, 0, 0, 0), at('frontH', this.stp, 0, 0, 0)); this.wh = [at('wheelRH', null, 0, WR, -.50), at('wheelFH', this.stp, 0, WR, .62)]; own.push(at('frameH', null, 0, 0, 0)); this.Q = Q; this.cr = at('crankH', null, ...BB); this.pd = [1, -1].map(s => { const p = at('pedalH', null, 0, 0, 0); p.rotation.y = s < 0 ? Math.PI : 0; return p; }); this.standLeg = null;
    this.rider = new Rider(R, M); this.in.add(this.rider.group); if (this.wish) this.choose(...this.wish); this.pose(); return this;
  }
  // The parts of bike B of the garage, q: its geometries (none for the city bike, whose parts came with the game)
  kitOf(B, q) {
    const Q = this.Q; if (!Q) return null; const w = !q, S = new T.Color(0xb4b8bb); q ||= { bars: Q.barsH, low: Q.barsL, front: Q.frontH, frame: Q.frameH, wf: Q.wheelFH, wr: Q.wheelRH, crank: Q.crankH };
    return { ...q, low: q.low || q.bars, pedal: Q.pedalH, fit: { ...FIT, ...B.fit }, paint: i => { const c = new T.Color((B.paint[i] || B.paint[0]).hex); return w ? c.setRGB(c.r / S.r, c.g / S.g, c.b / S.b) : c; } };
  }
  // Get on another bike: only shapes and numbers change, the materials stay, so nothing is compiled
  choose(B, i, q) {
    this.wish = [B, i, q]; const g = this.gear = { ...GEAR, ...B.gear }; this.face = B.face; this.shown = ''; if (g.motor) this.cad = 0; if (!this.rider) return; const k = this.kitOf(B, q), f = this.fit = k.fit, [x, y, z] = f.hb, [cb, cf, cm, ob, of, om] = this.own; this.mat.userData.paint.value.copy(k.paint(i));
    cb.geometry = k.bars; cf.geometry = of.geometry = k.front; cm.geometry = om.geometry = k.frame; ob.geometry = k.low; this.rigW.geometry = this.wh[1].geometry = k.wf; this.wh[0].geometry = k.wr; this.cr.geometry = k.crank;
    cb.position.set(-x, -y, -z); cf.position.copy(cb.position); cm.position.copy(cb.position); this.rigW.position.set(-x, f.wr - y, f.zf - z); this.wh[0].position.set(0, f.wr, f.zr); this.wh[1].position.set(0, f.wr, f.zf); this.cr.position.set(...f.bb);
    // hands move with the grips and turn with them; the forearm gives back most of that turn at the wrist
    const D = _a.set(-(f.grip[0] - FIT.grip[0]), f.grip[1] - FIT.grip[1] - (y - HB[1]), f.grip[2] - FIT.grip[2] - (z - HB[2])), P = _b.set(-.306, 1.126, .211), F = _c.set(-.291, 1.088, .053); for (const g of this.arms) { g.position.copy(P).add(D); g.sl.forEach((o, i) => { const t = -f.turn * (i ? .9 : .45); o.rotation.y = t; o.position.copy(F).applyAxisAngle(_y.set(0, 1, 0), t).negate().add(F).sub(P); }); }
    for (const [s, o] of [[this.screen, 0], [this.screen2, 1]]) { s.visible = !!f.scr; if (!f.scr) continue; s.geometry = this.face === 'dial' ? this.round ||= disc() : this.plain ||= s.geometry; const [h, d, k] = f.scr, up = _d.set(0, .74, -.67).normalize(); s.position.set(0, h, d).addScaledVector(up, .017 - .0007); if (o) s.position.add(_x.set(x, y, z)); s.scale.setScalar(k); }
  }
  place(x, z, a, y = W.h(x, z) + 12) { this.x = x; this.z = z; this.a = a; Object.assign(this, { v: 0, vy: 0, lean: 0, steer: 0, wheelie: 0, wv: 0, lv: 0, sv: 0, pw: 0, sus: 0, susV: 0, bump: 0, dive: 0, dv: 0, slip: 0, wt: 0, air: false, lag: 0, dr: 0, nose: 0, nv: 0, piv: 0, hopA: 0, touch: 0, flip: null }); const fl = floor(x, z, y); this.y = fl.h; this.on = fl.on; }
  // k: {gas, brake, steer −1…1, wheelie, hop, stand, skid: back wheel locked for a sliding turn, flick: turn right round (once)}
  step(dt, k, env) {
    dt = Math.min(dt, .05); if (dt <= 0) return; const ge = this.gear;
    // Beyond what legs can do the road is taken in pieces of 35 cm: no kerb, deck or wall is jumped over
    if (ge.motor && !this.part) { const n = Math.ceil(Math.abs(this.v) * dt / .35); if (n > 1) { let crash = 0, car = null; this.part = 1; const q = { ...k }; for (let i = 0; i < n; i++) { this.step(dt / n, q, env); crash = Math.max(crash, this.crash); car ||= this.hitCar; q.hop = q.flick = 0; } this.part = 0; this.crash = crash; this.hitCar = car; return; } }
    const h = 1.12, G = 9.81, fx = Math.sin(this.a), fz = Math.cos(this.a), f0 = floor(this.x + fx * .62, this.z + fz * .62, this.y + .4), f1 = floor(this.x - fx * .5, this.z - fz * .5, this.y + .4), raw = Math.atan2(cl(f0.h - f1.h, -.9, .9), h), v0 = this.v; this.tick += dt; this.ft = dt; const tn = this.tune, tt = tn.top * ge.k, kk = tt / 33.8 * (1 - .15 * Math.max(0, 1 - tt / 33.8)) /* slow bikes meet less wind */, on = this.flip && !this.air; this.brk = k.brake > .1 || !!k.skid || !!on;
    if (k.steer) this.side0 = Math.sign(k.steer); if (k.flick && !this.flip && !this.air) { const len = cl(Math.abs(this.v) / 8.5, .62, 1.5); this.flip = { t: 0, len, dir: k.steer ? Math.sign(k.steer) : this.side0 || -1, dv: this.v / len, done: 0 }; }
    // --- push: a small motor and two legs; power, not force, sets the speed, so hills bite
    const top = (k.stand ? 13.4 : 10.4) * kk * (this.off ? .66 : 1), P = (k.stand ? 17 : 12.5) * Math.max(1, kk ** 2.6) * ge.push, F = (k.stand ? 4.4 : 3.1) * Math.max(1, Math.sqrt(kk)) * ge.F, stroke = 1 + .16 * Math.cos(this.cad * 2) * cl(1 - this.v / 9, 0, 1); this.pw += ((k.gas && !(k.brake > .1) && !k.skid && !this.flip ? k.gas : 0) - this.pw) * Math.min(1, dt * (k.gas ? 5 : 12));
    if (!this.air && ge.motor) { // the electric one: power and a limiter; a hill takes a few km/h, no more
      const s = Math.sin(this.slope), lim = ge.lim * (this.off ? .5 : 1), v = this.v, on = this.pw * cl((lim - v) * 1.5, 0, 1); let acc = on * Math.min(ge.F * (k.stand ? 1.15 : 1), ge.P / Math.max(1, Math.abs(v))) - 9.81 * s; acc -= (.11 + v * v * ge.drag + this.rough * .12 + (this.off ? .55 + Math.max(0, v - lim) * .8 : 0)) * Math.sign(v);
      if (Math.abs(v) < .25 && !k.gas && !(k.brake > 0)) { acc = 0; this.v = 0; } this.v += acc * dt;
    } else if (!this.air) {
      const s = this.slope; let acc = this.pw * stroke * Math.min(F, P / Math.max(.5, Math.abs(this.v))) * cl(1.25 - Math.pow(Math.max(0, this.v) / top, 4) * 1.25, 0, 1); { const g = this.on?.own ? Math.min(Math.sin(s), .15) /* the stairs of a landmark: he helps with a foot */ : Math.sin(s); acc -= G * (g > 0 ? ge.hill : 1) * (g < 0 ? g * .95 : Math.min(g, .1) * (.9 + 1.2 * this.pw) + Math.max(0, g - .1) * .25); } // a hill of 10 % halves the speed; steeper ones stay possible
      acc -= (.11 + this.v * this.v * .0052 + (this.off ? .55 : 0) + this.rough * .12) * Math.sign(this.v);
      if (tn.top < 33.8 && this.v > top * 1.12) acc -= (this.v - top * 1.12) * 1.6; // who asked for a slow bike gets one downhill too
      if (Math.abs(this.v) < .25 && !k.gas && !(k.brake > 0)) { acc = 0; this.v = 0; } // a foot on the ground holds the bike on any hill
      this.v += acc * dt;
    }
    if (!this.air) { if (on) { const f = this.flip; this.v = f.t + dt >= f.len ? 0 : f.dv * Math.max(0, f.len - f.t - dt); } else if (k.skid && this.v > 0) this.v = Math.max(0, this.v - (3 + Math.abs(this.dr) * 1.5) * dt); else if (k.brake > 0) { if (this.v > .2) this.v = Math.max(0, this.v - (this.skid >= 1 ? 6.6 : 8.4) * k.brake * dt); else if (v0 <= .2) this.v = Math.max(-1.5, this.v - 2.6 * dt); } else if (this.v < 0 && !k.gas) this.v = Math.min(0, this.v + 3 * dt);
    }
    this.v = Math.min(this.v, ge.cap); const v = this.v, av = Math.abs(v), fast = cl((av - 1.6) / 3.2, 0, 1), F2 = fast * fast * (3 - 2 * fast);
    // --- turning: walking pace is steered by the bars, above that the bike leans into the bend and the bars follow. Standing still, he hops the back wheel round.
    // Always worked out in steps of 1/120 s, so that a slow computer rides the same bike as a fast one.
    const max = tn.ang * Math.PI / 180, se = tn.sens, reach = .55 + .45 * tn.ang / 55, lim = Math.atan(Math.min(Math.tan(max), 6.4 * reach * h / Math.max(.1, av * av))), slide = !this.air && !this.flip && k.skid && v > 1.7 && Math.abs(k.steer) > .1,
      lock = !this.air && (k.brake > .8 && v > 4.5 || k.skid && v > 1.7), wantL = k.steer * Math.min(.60, av * .15) * reach * (this.off ? .85 : 1) * (1 - this.wheelie * .6) * (this.flip ? 0 : 1), n = Math.max(1, Math.ceil(dt * 120 - 1e-6)), q = dt / n, kb = 150 * se * se, db = 20 * se, kl = 90 * se, dl = 16 * Math.sqrt(se), still = this.air || this.flip || k.brake > .1 || v < -.05 ? 0 : cl(1 - av / .7, 0, 1);
    let mx = 0, mz = 0, spun = 0;
    for (let i = 0; i < n; i++) {
      this.lv += ((wantL - this.lean) * kl - this.lv * dl) * q; this.lean = cl(this.lean + this.lv * q, -.68, .68); let side = 0, turn;
      const slow = v * Math.tan(this.steer) / h, bend = G * Math.tan(this.lean) * 1.32 / Math.max(2.2, av); turn = this.air ? this.lean * .5 : slow * (1 - F2) + bend * F2 * Math.sign(v || 1);
      let goal = k.steer * lim * (1 - F2) + F2 * cl(Math.atan(h * turn / Math.max(1.5, av)) * 1.6 - this.lv * .045, -max, max); // the short turn the other way that tips a bike over
      if (this.flip && !this.air) { const f = this.flip, e = Math.min(1, (f.t += q) / f.len), w = Math.PI * ease(e); turn = f.dir * (w - f.done) / q; f.done = w; goal = f.dir * max * .8 * (1 - e * e); this.dr += turn * q; if (e >= 1) { this.flip = null; this.dr = 0; } }
      else if (slide) { turn = k.steer * Math.min(4.2, 1.5 + v * .45) * reach; this.dr = cl(this.dr + turn * q - this.dr * 2.6 * q, -1.25, 1.25); goal = k.steer * max * .55; } // the back steps out: the bike already looks round the corner while it still slides the old way
      else { side = turn * .5; /* the wheels roll where they point: the back one follows inside the front one */ this.dr -= this.dr * Math.min(1, (this.air ? .4 : 7) * q); if (still > 0 && Math.abs(k.steer) > .1) { const p = 2.9 * Math.sqrt(se) * k.steer * still * cl(Math.abs(this.steer) / lim * 1.6 - .6, 0, 1); turn += p; spun += Math.abs(p) * q; } }
      this.sv += ((goal - this.steer) * kb - this.sv * db) * q; this.steer = cl(this.steer + this.sv * q, -max, max); this.a -= turn * q;
      const w = this.a + this.dr; mx += (Math.sin(w) * v - Math.cos(this.a) * side) * q; mz += (Math.cos(w) * v + Math.sin(this.a) * side) * q;
    }
    // little hops while turning on the spot, one for each quarter of a right angle
    if (spun > 0) { this.piv += spun / .4; this.pivOn = .14; } else if ((this.pivOn = (this.pivOn || 0) - dt) < 0) this.piv = 0; { const p = this.pivOn > 0 ? Math.abs(Math.sin(this.piv * Math.PI)) : 0; if (p < this.hopA && p < .3 && !this.hopD) { this.susV += .5; this.hopD = 1; } if (p > .6) this.hopD = 0; this.hopA += (p - this.hopA) * Math.min(1, dt * 22); }
    // --- skid: the back wheel locks and steps out
    this.skid = lock || this.flip && av > 2 ? 1 : Math.max(0, this.skid - dt * 4); this.slip += ((lock && !slide ? cl(k.steer * .42 + noise(this.tick * 2) * .09, -.5, .5) : 0) - this.slip) * Math.min(1, dt * (lock ? 3.2 : 7)); if (lock && !slide) this.a -= this.slip * dt * 1.8;
    let nx = this.x, nz = this.z, hit = null; this.free = Math.max(0, (this.free || 0) - dt);
    // --- walls and cars: a glancing touch slides along and costs a little, a square one stops the bike and throws it back
    const far = Math.hypot(mx, mz); { const n = Math.max(1, Math.ceil(far / .36)), w = WHO; w.x = this.x; w.z = this.z; w.y = this.y; w.a = this.a; w.on = this.on; for (let i = 0; i < n; i++) { nx = w.x + mx / n; nz = w.z + mz / n; const h = this.bumpInto(nx, nz, env, w); if (h) { nx = h.x; nz = h.z; const into = -(mx * h.nx + mz * h.nz) / (far || 1); if (!hit || into > hit.into) { hit = HIT; hit.nx = h.nx; hit.nz = h.nz; hit.into = into; } } w.x = nx; w.z = nz; if (hit && hit.into > .86) break; } }
    this.touch = Math.max(0, this.touch - dt); this.crash = 0;
    if (hit && hit.into > 0 && av > 0) {
      const into = hit.into, first = this.touch <= 0; if (first) this.crash = av * into; this.touch = .15; const tx = -hit.nz, tz = hit.nx, s = Math.sign(Math.sin(this.a) * tx + Math.cos(this.a) * tz) || 1, want = Math.atan2(tx * s, tz * s), d = Math.atan2(Math.sin(want - this.a), Math.cos(want - this.a)), mine = k.steer * d > 0 && av < 1.5 /* he is turning away from it himself, through the wall's square: let him */;
      if (into < .86) { if (!mine && !this.flip) this.a += d * (1 - Math.exp(-dt * (5 + av))); this.dr *= Math.exp(-dt * 6); this.v *= Math.max(0, 1 - (first ? into * into * .55 : 0)) * Math.exp(-dt * (.3 + into * 2.2)); if (first) { this.lv += Math.sign(d) * Math.min(1.6, this.crash * .35); this.susV += Math.min(2.5, this.crash * .4); }
        if (Math.hypot(nx - this.x, nz - this.z) < far * .25) this.v *= Math.exp(-dt * 14); } // between two walls
      else { if (first) { this.susV += Math.min(4, this.crash * .8); this.dv -= Math.min(1.6, this.crash * .22); this.wheelie *= .3; } this.v = av > 1.2 ? -Math.min(1.1, av * .14) * Math.sign(v) : 0; this.dr = 0; if (this.flip) this.flip.dv = 0; if (k.gas && !mine && into < .985) this.a += Math.sign(d) * Math.min(Math.abs(d), dt * 1.5); } // still pedalling at it: the bars give way to the easier side
    }
    if (Math.min(nx - W.X0, W.X1 - nx, nz - W.Z0, W.Z1 - nz) < Math.min(60, this.x - W.X0, W.X1 - this.x, this.z - W.Z0, W.Z1 - this.z)) { // the rim, but the way back in is always free
      this.v = 0; nx = this.x; nz = this.z; }
    const d = Math.hypot(nx - this.x, nz - this.z); this.odo += d; this.trip += d; this.spin += this.v * dt / this.fit.wr; this.coast = this.v > .8 && this.pw < .1; if (k.gas && !this.coast && !ge.motor) this.cad += dt * (k.stand ? 1.2 : 1.6) * Math.min(7.2, 2 + Math.max(0, this.v) * .62); this.x = nx; this.z = nz;
    // --- ground, wheels off it, and the soft tyres and arms between it and the rider
    const fl = floor(nx, nz, this.y + .4), y0 = this.y; this.on = fl.on;
    if (this.air) { this.vy -= G * dt; this.y += this.vy * dt; this.airT += dt; if (this.y <= fl.h) { this.y = fl.h; this.air = false; this.susV += Math.min(9, -this.vy * 1.55); this.landed = this.airT; this.vy = 0; } }
    else if (k.hop) { this.vy = (3.1 + Math.min(.9, av * .09)) * ge.hop; this.air = true; this.airT = 0; this.y += .02; this.susV -= 2.4; }
    else if (fl.h < this.y - .35 || (fl.h < this.y + this.lag * dt - .06 && this.lag < -1.2 && v > 6)) { this.air = true; this.airT = 0; this.vy = this.lag > 0 ? this.lag * .5 : Math.max(-6, this.lag); } // a road going down steadily keeps the wheels, only a drop beyond it lets go
    else { const q = fl.h - this.y; this.y += Math.abs(q) > .5 ? q : q * Math.min(1, dt * (ge.motor ? 26 + av * 2 : 26)); const step = Math.abs(q) > .045 && Math.abs(q) < .4 && av > 1.5; if (step) { this.susV += Math.sign(q) * Math.min(1.9, Math.abs(q) * 5.5 + av * .05) * dt * 14; if (q > .07) this.v *= 1 - dt * 1.6; } }
    this.lag += ((this.y - y0) / dt - this.lag) * Math.min(1, dt * 8);
    const buzz = this.air ? 0 : this.rough * Math.min(1, av / 6); if (buzz > .02) this.susV += (Math.random() - .5) * buzz * ge.soft * 34 * dt * Math.min(2, 60 * dt + 1); this.susV += (-this.sus * 230 - this.susV * 15) * dt; this.sus = cl(this.sus + this.susV * dt, -.35, 1); this.bump = this.sus * 2.6 > 1 ? 1 : this.sus * 2.6 + this.pw * Math.sin(this.cad * 2) * .035;
    // --- nose down on the brakes, up on the pedals
    const dec = this.air ? 0 : cl((v0 - this.v) / dt, -4, 9); this.dv += ((dec * .0062 - this.dive) * 120 - this.dv * 15) * dt; this.dive = cl(this.dive + this.dv * dt, -.06, .10); this.slope += ((this.air ? this.slope * .6 : raw) - this.slope) * Math.min(1, dt * 10); { const g = this.flip ? .30 * Math.sin(Math.PI * Math.min(1, this.flip.t / this.flip.len)) : !this.air && k.stand && k.brake > .8 && !k.skid && this.v > 2.2 && this.wheelie < .02 ? .42 : 0; this.nv += ((g - this.nose) * 70 - this.nv * 14) * dt; this.nose += this.nv * dt; if (this.nose < 0) { if (this.nv < -.8) this.susV += Math.min(2.5, -this.nv); this.nose = this.nv = 0; } } // the back wheel in the air: hard on the front brake while standing up
    this.pitch = this.slope - this.dive + (this.air ? cl(this.vy * .03, -.12, .12) : 0);
    // --- wheelie: held up by pulling, kept there by feathering the pedals; too much and it falls back down
    const up = k.wheelie && !this.air && !this.flip && v > .9 && !(k.brake > .5); this.wt = cl(this.wt + (up ? (k.gas ? dt * .075 : -dt * .16) : -dt * 1.5), 0, .6); const wg = up ? .47 + .1 * k.gas + this.wt - k.brake * .3 + noise(this.tick * 1.6) * .045 : 0; this.wv += ((wg - this.wheelie) * (up ? 17 : 30) - this.wv * (up ? 6.5 : 4)) * dt; this.wheelie += this.wv * dt;
    if (this.wheelie < 0) { if (this.wv < -.7) this.susV += Math.min(4, -this.wv * 1.7); this.wheelie = 0; this.wv = 0; } if (this.wheelie > .93) { this.wt = 0; this.wv = -3; this.v *= .55; this.susV += 2; }
    this.stand += ((k.stand && (k.gas || this.air || this.nose > .02) ? 1 : 0) - this.stand) * Math.min(1, dt * 5); this.foot += ((av < .35 && !this.air ? 1 : 0) - this.foot) * Math.min(1, dt * 5);
    if (this.t2 = (this.t2 || 0) - dt, this.t2 < 0) { this.t2 = .3; const n = nearest(this.x, this.z, 30, e => !e.tu && e.c < 15); this.near = n; this.off = !(n && n.d < n.e.w / 2 + 3.5) && !this.on; const lk = n?.e.lk; this.rough = this.off ? .62 : lk?.cob ? .85 : lk?.pk === 2 && n.d > n.e.w / 2 ? .35 : .10; }
  }
  /* Where { x, z } ends when somebody (the rider, or he on foot) at `who` wants to be there: out of house walls, landmarks, posts, people and cars.
     What cannot be solved within a few turns (a corner, a gap too narrow) leaves him where he was, so nothing ever pushes him through a wall. */
  bumpInto(x, z, env, who = this, r = .42) {
    const x0 = who.x, z0 = who.z, up = who.y - W.h(x, z), high = who.on && (up > 3.5 || up < -2.5) /* a bridge over the houses, a tunnel under them */, p = PU; let out = null, car = null, busy = 1; p.x = x; p.z = z; p.y = who.y; p.nx = p.nz = 0;
    for (let it = 0; it < 8 && busy; it++) {
      busy = 0;
      if (!high) { const ti = Math.floor((p.x - W.X0) / TS), tj = Math.floor((p.z - W.Z0) / TS); for (let j = tj - 1; j <= tj + 1; j++) for (let i = ti - 1; i <= ti + 1; i++) { const S = env.segs(j * W.TX + i); if (S) for (let q = 0; q < S.length; q += 6) { const ax = S[q], az = S[q + 1], bx = S[q + 2], bz = S[q + 3]; if ((ax < bx ? ax : bx) > p.x + 1 || (ax < bx ? bx : ax) < p.x - 1 || (az < bz ? az : bz) > p.z + 1 || (az < bz ? bz : az) < p.z - 1) continue;
        const dx = bx - ax, dz = bz - az, t = ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1), k = t < 0 ? 0 : t > 1 ? 1 : t, px = p.x - ax - dx * k, pz = p.z - az - dz * k, d = Math.hypot(px, pz); if (d >= r - .001) continue;
        if (t === k || d < .001) { p.nx = S[q + 4]; p.nz = S[q + 5]; } else { p.nx = px / d; p.nz = pz / d; } /* round the end of a wall, straight out of its face */ p.x = ax + dx * k + p.nx * r; p.z = az + dz * k + p.nz * r; busy = 1; } } }
      p.hit = 0; env.solid.push(p, r - .001); if (!high) W.fences?.push(p, r - .001); if (p.hit) busy = 1;
      if (!(this.free > 0)) {
        const L = env.posts(p.x, p.z); for (const P of L) if (P && !(high && P === L[0])) for (const o of P) { const m = (o[2] || .1) + r - .1, dx = p.x - o[0], dz = p.z - o[1]; if (dx > m || dx < -m || dz > m || dz < -m) continue; const d = Math.hypot(dx, dz); if (d >= m - .001) continue; p.nx = d ? dx / d : 1; p.nz = d ? dz / d : 0; p.x = o[0] + p.nx * m; p.z = o[1] + p.nz * m; busy = 1; }
        const c = env.cars.hit(p.x, p.z, r - .07, who.y); if (c) { const l = Math.hypot(c.x, c.z); if (l > .001) { p.x += c.x; p.z += c.z; p.nx = c.x / l; p.nz = c.z / l; car = c.c; busy = 1; } }
      }
      if (busy) out = p;
    }
    if (!who.on && !out && floor(p.x, p.z, who.y + .4).h > who.y + 1.2) busy = 1;
    if (busy) { const l = Math.hypot(p.x - x0, p.z - z0); this.wedged = (this.wedged || 0) + (this.ft || 1 / 60) * 60; if (this.wedged > 40) { this.wedged = 0; this.free = 1.2; } if (out && l > .001 && p.nx) { } else { p.nx = -Math.sin(who.a); p.nz = -Math.cos(who.a); } p.x = x0; p.z = z0; out = p; } else this.wedged = 0;
    if (out) this.hitCar = car || this.hitCar; return out;
  }
  // Segment figures like on a real bike computer, white on near black
  display(kmh, dist, clock, lit) {
    const g = this.disp.getContext('2d'), en = globalThis.document?.documentElement.lang === 'en', n3 = Math.round(Math.abs(kmh)), v = String(Math.min(this.gear.motor ? 199 : 99, n3)), full = this.gear.motor ? 125 : 45; this.lit = lit; if (this.face === 'dial') return this.needle(g, Math.abs(kmh), dist, lit); g.fillStyle = lit ? '#04070a' : '#0a0f13'; g.fillRect(0, 0, 384, 272); const ink = lit ? '#dfe9ee' : '#f4f8fa', dim = lit ? 'rgba(200,220,230,.05)' : 'rgba(210,225,235,.07)';
    const S = { 0: 63, 1: 6, 2: 91, 3: 79, 4: 102, 5: 109, 6: 125, 7: 7, 8: 127, 9: 111 }, w = 78, h = 150, t = 21, seg = (x, y, k) => { const m = h / 2, L = [[0, 0, 1], [w, 0, 0], [w, m, 0], [0, h, 1], [0, m, 0], [0, 0, 0], [0, m, 1]][k], e = 3; let [a, b, c] = L; a += x; b += y; g.beginPath(); if (c) { g.moveTo(a + e, b); g.lineTo(a + e + t / 2, b - t / 2); g.lineTo(a + w - e - t / 2, b - t / 2); g.lineTo(a + w - e, b); g.lineTo(a + w - e - t / 2, b + t / 2); g.lineTo(a + e + t / 2, b + t / 2); } else { g.moveTo(a, b + e); g.lineTo(a + t / 2, b + e + t / 2); g.lineTo(a + t / 2, b + m - e - t / 2); g.lineTo(a, b + m - e); g.lineTo(a - t / 2, b + m - e - t / 2); g.lineTo(a - t / 2, b + e + t / 2); } g.fill(); };
    g.save(); g.transform(1, 0, -.09, 1, 14, 0); for (let i = 0; i < 2; i++) { const c = v.length > 1 ? v.at(i - 2) : i ? v : null, x = 46 + i * 116 + (v.length > 2 ? 14 : 0); for (let k = 0; k < 7; k++) { g.fillStyle = c !== null && S[c] >> k & 1 ? ink : dim; seg(x, 42, k); } } if (v.length > 2) { g.fillStyle = ink; seg(-50, 42, 1); seg(-50, 42, 2); } g.restore();
    const bat = 1 - (dist / 42000) % .85; g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(296, 42, 60, 32); g.fillStyle = ink; g.fillRect(358, 51, 6, 14); for (let i = 0; i < 4; i++) if (bat > i * .25 + .02) g.fillRect(302 + i * 12.6, 49, 10, 18);
    g.textBaseline = 'alphabetic'; g.textAlign = 'right'; g.font = `600 ${en ? 42 : 37}px Figtree, "Noto Sans Georgian", "DejaVu Sans", Arial, sans-serif`; g.fillText(en ? 'km/h' : 'კმ/სთ', 366, 190);
    const n = 20, f = Math.min(1, Math.abs(kmh) / full) * n; for (let i = 0; i < n; i++) { g.fillStyle = i < f ? ink : 'rgba(210,225,235,.17)'; g.fillRect(24 + i * 17, 230, 13, 9); } this.dt.needsUpdate = true;
  }
  // The old-timer's speedometer: a cream face with a needle, drawn on the same small picture, everything round it chrome-coloured
  needle(g, kmh, dist, lit) {
    g.fillStyle = '#777b7e'; g.fillRect(0, 0, 384, 272); const x = 192, y = 136, R = 122, A = v => (-220 + v / 50 * 260) * Math.PI / 180; g.fillStyle = lit ? '#d8c48c' : '#f1e8d0'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#231a14'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 27px Figtree, "DejaVu Sans", Arial, sans-serif';
    for (let v = 0; v <= 50; v += 5) { const a = A(v), c = Math.cos(a), s = Math.sin(a), b = v % 10 ? 10 : 18; g.lineWidth = v % 10 ? 3 : 6; g.beginPath(); g.moveTo(x + c * (R - 6), y + s * (R - 6)); g.lineTo(x + c * (R - 6 - b), y + s * (R - 6 - b)); g.stroke(); if (!(v % 10)) g.fillText(v, x + c * (R - 42), y + s * (R - 42)); }
    g.font = '600 20px "DejaVu Sans", Arial, sans-serif'; g.fillText(String(dist / 1000 | 0).padStart(4, '0'), x, y + 62); const a = A(Math.min(54, kmh)); g.strokeStyle = '#a8202e'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - Math.cos(a) * 18, y - Math.sin(a) * 18); g.lineTo(x + Math.cos(a) * (R - 26), y + Math.sin(a) * (R - 26)); g.stroke(); g.fillStyle = '#231a14'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); this.dt.needsUpdate = true;
  }
  mount(t) { this.mt = t; } // 0 = beside the bike, 1 = in the saddle
  pose(m) {
    if (m !== undefined) this.mt = m; if (!this.rider) return; const st = this.steer, t = this.tick, night = shared.uNight.value; glow.front.value = .35 + night * 5; glow.tail.value = .45 + night * .9 + (this.brk ? 1.3 : 0); if (HG?.m) HG.m.color.setScalar(1.25 + night * 1.5);
    // cockpit: the frame stays while the bars turn, the wheel rolls, the road shakes it all a little
    const r = this.rig, b = this.air ? 0 : Math.min(1, Math.abs(this.v) / 7) * (.18 + this.rough), j = (f, p) => Math.sin(this.odo * f + p) * .6 + Math.sin(this.odo * f * 2.37 + p * 3) * .4; r.position.set(j(9, 1) * b * .0011, .155 + j(11, 0) * b * .0019 + this.sus * .035 - this.dive * .16, .05 - this.dive * .10); r.rotation.set(this.dive * .35 + j(7, 2) * b * .0035, Math.PI + j(5, 4) * b * .0035, j(6, 5) * b * .004 + Math.sin(this.cad) * .008 * (this.pw + this.stand)); this.rigF.rotation.y = st; const fit = this.fit, mo = this.gear.motor; if (this.arms) for (let i = 0; i < 2; i++) this.arms[i].rotation.y = .26 + fit.turn + (i ? -1 : 1) * st * .36; /* wrists give, the elbows stay with the rider */ this.rigW.rotation.x = this.spin;
    const o = this.model; if (!o.visible) return; const inn = this.in, park = globalThis.game?.st?.walk, empty = this.empty ?? !!park, still = empty ? 1 : this.foot * (1 - this.wheelie);
    o.position.set(this.x, this.y, this.z); o.rotation.set(-this.pitch, this.a, this.lean + (this.mt < 1 ? .05 * (1 - this.mt) : 0) - (this.mt >= 1 ? still * .085 : 0), 'YXZ'); const w = this.wheelie, c = Math.cos(w), s = Math.sin(w); inn.rotation.x = -w; const wr = fit.wr, zf = fit.zf, zr = -fit.zr; inn.position.set(0, wr - wr * c + zr * s, -zr + zr * c + wr * s); const nn = w > .01 ? 0 : this.nose + this.hopA * .11; if (nn > .001) { const c = Math.cos(nn), s = Math.sin(nn); inn.rotation.x = nn; inn.position.set(0, wr - wr * c + zf * s, zf - zf * c - wr * s); } if (this.slip) o.rotation.y -= this.slip * .35;
    const sa = empty ? .35 : -st; this.st.quaternion.setFromAxisAngle(AX, sa); this.wh[0].rotation.x = this.wh[1].rotation.x = this.spin; const cad = this.cad + (mo ? Math.PI / 2 : 0), B0 = fit.bb; this.cr.rotation.x = cad;
    this.pd.forEach((p, i) => { const e = i ? -1 : 1; p.position.set(e * .103, B0[1] + e * Math.cos(cad) * .168, B0[2] + e * Math.sin(cad) * .168); });
    this.rider.group.visible = !empty; if (empty) return; const S = this.s, up = this.stand, lay = Math.max(0, w - .1), bob = Math.sin(cad * 2) * .008 * this.pw, side = mo ? 0 : Math.sin(cad), hip = fit.hip, GRIP = fit.grip, GOUT = fit.gout;
    S.hip[0] = side * (.012 * this.pw + .045 * up) + still * .05; S.hip[1] = hip[0] + up * .10 + bob - this.sus * .10 - still * .03 - lay * .02; S.hip[2] = hip[1] + up * .20 - lay * .10 - this.nose * .28; S.lean = .30 + fit.lean + up * .20 + Math.min(.10, Math.abs(this.v) * .009) - lay * .42 - this.dive * .8 - this.nose * .5; S.roll = -this.lean * .28 + side * .03 * (this.pw + up * 1.5) + still * .06; S.yaw = -st * .30; S.look[0] = cl(-st * .7 - this.lean * .35, -.7, .7); S.look[1] = .05 + w * .8 + this.pitch * .5;
    for (let i = 0; i < 2; i++) { const e = i ? -1 : 1, g = S.grips[i]; g.p.set(e * GRIP[0], GRIP[1], GRIP[2]).sub(HD).applyQuaternion(this.st.quaternion).add(HD); g.out.set(e * GOUT[0], GOUT[1], GOUT[2]).applyQuaternion(this.st.quaternion); g.elbow.set(e * (.11 + GRIP[0]), .98 + up * .06 + (GRIP[1] - FIT.grip[1]) * .6, -.10 + (GRIP[2] - FIT.grip[2]) * .5);
      const f = S.feet[i], a = cad + (i ? Math.PI : 0), px = this.pd[i].position; f.p.set(e * .155, px.y + .012, px.z + .028); f.pitch = .16 + Math.sin(a + .5) * .20 * (.4 + this.pw * .6) + up * .12; f.out = 0; if (!i && still > .01) { f.p.lerp(_a.set(.235, .035, .03), ease(Math.min(1, still))); f.pitch += (.42 - f.pitch) * still; } }
    const mt = this.mt, D = this.rider.moves?.M?.clips?.mount?.dur || 2.2; this.rider.pose(S, mt < 1 ? 'mount' : null, mt * D, mt < 1 ? 1 - ease(cl((mt - .82) / .18, 0, 1)) : 0);
  }
}

/* A row of n docked city bikes: x along the row (.76 m each, centred), bikes face +z, posts at z ≈ 1.06, ground y = 0. One draw call each for posts, near bikes and far bikes. skip = places left empty. */
let DM; export function dock(n, { skip = [], near = 16, gap = .76 } = {}) {
  const g = new T.Group(); g.name = 'dock'; g.userData.size = [n * gap, 2.2]; g.ready = parts().then(Q => {
    DM ||= bikeMat(false); const id = [...Array(n).keys()], bikes = id.filter(i => !skip.includes(i)), put = (q, L, turn) => { const m = new T.InstancedMesh(q, DM, L.length); L.forEach((i, k) => { _q.setFromEuler(_e.set(0, turn ? ((i * 37 % 11) / 11 - .5) * .035 : 0, turn ? ((i * 53 % 7) / 7 - .5) * .05 : 0)); m.setMatrixAt(k, _m.compose(_a.set((i - (n - 1) / 2) * gap, 0, 0), _q, ONE)); }); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; q.userData.shared = true; return m; };
    g.add(put(Q.dock, id)); if (!bikes.length) return g; const l = new T.LOD(); l.addLevel(put(Q.parked, bikes, 1), 0); l.addLevel(put(Q.far, bikes, 1), near, .1); g.add(l); return g;
  }); return g;
}

/* For tools/look.mjs. p.v: cock (rider's eye at 0,1.56,0 looking to −z) · side (the bike alone) · ride (with rider; p.s = fields of the bike) · dock */
export async function lab({ scene, R, p }) {
  if (p.v === 'dock') { const g = dock(p.n || 6, { skip: p.skip || [], near: p.near }); scene.add(g); await g.ready; return; }
  const b = new Bike(R, null); await b.ready; b.tick = 1; Object.assign(b, p.s || {}); b.display(p.kmh ?? 13, 1840, '17:42', false);
  if (p.v === 'cock') { const g = b.bars; g.position.set(0, 1.09 - b.stand * .1, -.6); g.rotation.set(-.02, -b.steer, -b.lean * .82, 'YXZ'); scene.add(g); b.model.visible = false; b.pose(); return; }
  b.empty = p.v === 'side'; scene.add(b.model); b.pose(p.mount); return (t, s) => { if (s.s) { Object.assign(b, s.s); b.pose(s.mount); } };
}
