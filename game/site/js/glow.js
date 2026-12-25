import * as T from '../lib/three.module.js';
import { W } from './world.js';
import { shared, lamp, lampPic } from './sky.js';
/* The light of the city after sunset, without real lamps. Seen from above, all light that street lamps and shop fronts throw is painted into one small picture round the eye;
   sky.js lets every lit material read it (ground, walls, people, cars, leaves) and mirror it in damp asphalt and in the river.
   Lists of lamps come from street.js (W.lamps), shop fronts from the houses of each tile (W.fronts). From high up whole streets are painted instead, and a bright point stands for each lamp.
   Nothing here is drawn by day. */
const V = 'uniform vec4 uBox; vec4 at(vec2 p){ return vec4(((p-uBox.xy)/uBox.z)*2.-1.,0.,1.); }';
const one = { depthTest: false, depthWrite: false, transparent: true, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor };
const WARM = [1, .44, .13], GOLD = [1, .55, .21], COOL = [1, .76, .50];
const h1 = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

// A lamp that a hand-made place puts up itself: where, how far it reaches (metres)
export const spot = (x, z, r = 9) => { const M = W.lamps ||= new Map(), L = M.get('own') || M.set('own', []).get('own'); if (L.some(q => Math.abs(q[0] - x) + Math.abs(q[1] - z) < 1)) return; L.push([x, z, r, [1, .6, .3]]); W.lampN = (W.lampN || 0) + 1; };

export class Glow {
  constructor(R, scene, big) {
    this.R = R; this.scene = scene; this.n = big ? 1024 : 512; this.box = { value: new T.Vector4(0, 0, 1, 0) }; this.cam = new T.Camera(); this.key = -1; this.due = -1e9; this.x = 1e9; this.z = 0; this.s = 0;
    const t = this.rt = new T.WebGLRenderTarget(this.n, this.n, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); t.texture.clone = () => t.texture; lampPic[0] = t.texture;
    this.set = new T.Scene(); this.set.matrixWorldAutoUpdate = false; const add = (g, m) => { const o = new T.Mesh(g, m); o.frustumCulled = false; this.set.add(o); return o; };
    // 1: height of the ground, so that light stays near the street
    const N = this.N = 65, g = new T.BufferGeometry(), I = []; g.setAttribute('position', new T.BufferAttribute(this.H = new Float32Array(N * N * 3), 3)); for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const k = j * N + i; I.push(k, k + 1, k + N, k + 1, k + N + 1, k + N); } g.setIndex(I);
    this.base = add(g, new T.ShaderMaterial({ uniforms: { uBox: this.box }, depthTest: false, depthWrite: false, blending: T.NoBlending, side: T.DoubleSide, vertexShader: V + 'varying float h; void main(){ h=position.y; gl_Position=at(position.xz); }', fragmentShader: 'varying float h; void main(){ gl_FragColor=vec4(0.,0.,0.,h); }' }));
    // 2: lamps (round) and shop fronts (strips before the wall)
    const q = new T.InstancedBufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); this.cap = 6000; for (const k of ['iA', 'iB']) { const a = new T.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); a.setUsage(T.DynamicDrawUsage); q.setAttribute(k, a); } q.instanceCount = 0;
    this.pools = add(q, new T.ShaderMaterial({ ...one, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { uBox: this.box },
      vertexShader: V + `attribute vec4 iA,iB; varying vec2 q; varying vec4 c; varying float l; void main(){ q=position.xy; c=iB; vec2 p; if(iB.w<0.){ p=iA.xy+q*iA.z; l=0.; } else { vec2 d=iA.zw-iA.xy; l=length(d); d/=l; vec2 n=vec2(cos(iB.w),sin(iB.w)); q.x=(q.x*.5+.5)*(l+3.)-1.5; q.y=(q.y*.5+.5)*7.-.8; p=iA.xy+d*q.x+n*q.y; } gl_Position=at(p); }`,
      fragmentShader: `varying vec2 q; varying vec4 c; varying float l; void main(){ float k; if(c.w<0.){ float d=dot(q,q), r=min(1.,d*2.9), e=max(0.,1.-sqrt(d)); k=(1.-r)*(1.-r)/pow(1.+7.*r,1.35)*1.15+.075*e*e; /* the pool, and a faint skirt that reaches yards and slopes */ } else { float y=max(q.y,0.); k=(1.-smoothstep(0.,1.,y/6.2))/(1.+.20*y*y)*smoothstep(-1.5,1.2,q.x)*smoothstep(l+1.5,l-1.2,q.x)*smoothstep(-.8,.2,q.y); } gl_FragColor=vec4(c.rgb*k,0.); }` }));
    this.group = new T.Group(); this.group.visible = false; scene.add(this.group);
  }
  quality(l) { this.lv = l; if (this.dots) this.dots.geometry.setDrawRange(0, this.dots.userData.n * (l === 'low' ? .5 : 1) | 0); }
  // All streets of the city, once, when first wanted: bands of light to paint, a point for every lamp, and the traffic as moving points
  city() {
    if (this.bands || !W.edges) return; const P = [], C = [], I = [], D = [], E = [], M = [], F = [], J = []; let v = 0;
    for (const e of W.edges) {
      if (e.tu || e.c > 11 || e.c === 10 || e.L < 6) continue; const main = e.c < 5, dim = e.c > 8, k = main ? 1 : dim ? .22 : e.c === 8 ? .3 : .55, st = main ? 27 : dim ? 34 : 31, wide = e.w > 8 && main, c = main ? GOLD : WARM, pw = Math.max(e.w / 2 + 3.5, 5);
      const hy = s => e.Y ? e.Y[Math.min(e.Y.length - 1, Math.round(s / e.L * (e.Y.length - 1)))] : null;
      for (let j = 1, j0 = 0; j < e.k; j++) { if (j < e.k - 1 && e.S[j] - e.S[j0] < 16) continue; /* a street's bends come in small steps: from afar every third will do */ const ax = e.P[2 * j0], az = e.P[2 * j0 + 1], bx = e.P[2 * j], bz = e.P[2 * j + 1], l = Math.hypot(bx - ax, bz - az), s0 = e.S[j0]; j0 = j; if (l < .5) continue; const nx = -(bz - az) / l, nz = (bx - ax) / l; for (const [x, z, s] of [[ax, az, s0], [bx, bz, e.S[j]]]) for (const sd of [-1, 1]) { P.push(x, hy(s) ?? W.hg(x, z), z); C.push(nx * sd, nz * sd, pw, s / st, sd, k * .8, k * .36, k * .10); } I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); if (e.br && !e.un) J.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); v += 4; }
      // lamps by turns on both sides, or on both at once where the street is wide
      const n = Math.max(1, Math.round(e.L / st)), o = [0, 0, 0, 0]; for (let i = 0; i < n; i++) for (const sd of wide ? [1, -1] : [i % 2 ? 1 : -1]) { const s = e.L * (i + .5) / n; seg(e, s, o); const u = (e.w / 2 + .6) * sd, x = o[0] - o[3] * u, z = o[1] + o[2] * u, r = h1(x, z); if (dim && r > .7) continue; const w = r > .9 ? COOL : r > .5 ? [1, .50, .15] : [1, .38, .08], b = (main ? 1 : dim ? .4 : .62) * (.7 + .6 * h1(z, x)); D.push(x, (hy(s) ?? W.hg(x, z)) + (main ? 7.5 : 6), z); E.push(w[0] * b, w[1] * b, w[2] * b); if (e.br && e.own && !dim) spot(x, z, 13); }
      if (e.c > 0 && e.c < 6 && e.L > 20) { const gap = e.c < 3 ? 30 : e.c < 5 ? 46 : 95, m = Math.max(1, Math.round(e.L / gap)), g = e.L / m; for (const d of e.ow ? [1] : [1, -1]) for (let i = 0; i < m; i++) { if (h1(e.i, i * 2 + d) > .8) continue; const a = d > 0 ? g * i : e.L - g * i; seg(e, a, o); const x = o[0], z = o[1], y0 = hy(a) ?? W.hg(x, z), b = a + d * g; seg(e, Math.max(0, Math.min(e.L, b)), o); const u = (e.ow ? h1(i, e.i) - .5 : .45) * e.w * .5 * d, dx = o[0] - x, dz = o[1] - z, l = Math.hypot(dx, dz) || 1; M.push(x - dz / l * u, y0 + .8, z + dx / l * u); F.push(dx, (hy(b) ?? W.hg(o[0], o[1])) - y0, dz, (e.c < 3 ? 15 : 9) / g); } }
    }
    { const g = new T.BufferGeometry(), a = new T.InterleavedBuffer(new Float32Array(C), 8); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aN', new T.InterleavedBufferAttribute(a, 4, 0)); g.setAttribute('aC', new T.InterleavedBufferAttribute(a, 4, 4)); g.setIndex(I);
      const m = this.bands = new T.Mesh(g, new T.ShaderMaterial({ ...one, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.ZeroFactor, uniforms: { uBox: this.box }, vertexShader: V + `attribute vec4 aN,aC; varying vec3 c; varying vec2 q; varying float h; void main(){ float tx=uBox.z/uBox.w, w=max(aN.z,tx*1.3); c=aC.yzw*min(1.,aN.z/w*1.35); q=vec2(aN.w,aC.x); h=position.y; gl_Position=at(position.xz+aN.xy*w); }`,
        fragmentShader: 'varying vec3 c; varying vec2 q; varying float h; void main(){ float d=1.-q.y*q.y, s=.5+.5*cos(q.x*6.2832); gl_FragColor=vec4(c*d*mix(.42,1.25,s*s),h); }' })); m.frustumCulled = false; m.visible = false; this.set.add(m);
      // the light that spills from the street over yards and slopes: without it every hill was black right behind the kerb
      const sp = this.spill = new T.Mesh(g, new T.ShaderMaterial({ ...one, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { uBox: this.box }, vertexShader: V + 'attribute vec4 aN,aC; varying vec3 c; varying float y; void main(){ float w=max(aN.z*3.2+8.,uBox.z/uBox.w*2.); c=aC.yzw*min(1.,aN.z*3.2/w); y=aN.w; gl_Position=at(position.xz+aN.xy*w); }', fragmentShader: 'varying vec3 c; varying float y; void main(){ float d=1.-abs(y); gl_FragColor=vec4(c*d*d*.24,0.); }' })); sp.frustumCulled = false; sp.visible = false; this.set.add(sp);
      // near by only the bridges of these bands are needed: they lift the ground to their deck, or their lamps would light the water
      const g2 = new T.BufferGeometry(); for (const k in g.attributes) g2.setAttribute(k, g.attributes[k]); g2.setIndex(J); const d = this.decks = new T.Mesh(g2, new T.ShaderMaterial({ ...one, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.ZeroFactor, uniforms: { uBox: this.box }, vertexShader: V + 'attribute vec4 aN; varying float h; void main(){ h=position.y; gl_Position=at(position.xz+aN.xy*(aN.z+1.)); }', fragmentShader: 'varying float h; void main(){ gl_FragColor=vec4(0.,0.,0.,h); }' })); d.frustumCulled = false; this.set.add(d); }
    // shuffled, so that half of them are still the whole city
    const n = D.length / 3, ord = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = h1(i, 3) * (i + 1) | 0; [ord[i], ord[j]] = [ord[j], ord[i]]; } const p2 = new Float32Array(n * 3), c2 = new Float32Array(n * 3); ord.forEach((o, i) => { for (let k = 0; k < 3; k++) { p2[i * 3 + k] = D[o * 3 + k]; c2[i * 3 + k] = E[o * 3 + k]; } });
    const uH = this.uH = { value: 600 }, mk = (at, vs) => { const g = new T.BufferGeometry(); for (const [k, a, s] of at) g.setAttribute(k, new T.BufferAttribute(a, s)); const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uH, uNight: shared.uNight, uTime: shared.uTime, uFade: this.fade ||= { value: new T.Vector2() } }, vertexShader: `uniform float uH,uNight,uTime; uniform vec2 uFade; varying vec3 vC; ${vs}`,
      fragmentShader: `varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float a=1.-r*r; gl_FragColor=vec4(vC*a*a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 4; m.onBeforeRender = r => { uH.value = r.getRenderTarget()?.height || r.domElement.height; }; this.group.add(m); return m; };
    // px: how many pixels a metre is there. A point is never smaller than two pixels, but fainter instead
    const head = 'vec4 m=modelViewMatrix*vec4(p,1.); float d=length(m.xyz), px=projectionMatrix[1][1]*uH*.5/max(-m.z,1.), air=exp(-d*uFade.x);';
    this.dots = mk([['position', p2, 3], ['aC', c2, 3]], `attribute vec3 aC; void main(){ vec3 p=position; ${head} float near=smoothstep(uFade.y,uFade.y*1.7,d), s=max(1.9*px,2.3); vC=aC*uNight*near*air*1.7*clamp(700./d,.10,1.)*(.93+.07*sin(uTime*5.+position.x)); m.xyz*=1.-min(2.5/d,.2); gl_Position=projectionMatrix*m; gl_PointSize=near>0.?min(s,9.):0.; }`); this.dots.userData.n = n; this.quality(this.lv);
    this.cars = mk([['position', new Float32Array(M), 3], ['aD', new Float32Array(F), 4]], `attribute vec4 aD; void main(){ vec3 p=position+aD.xyz*fract(uTime*aD.w); ${head} float f=dot(normalize(cameraPosition-p),normalize(aD.xyz+1e-4)); vC=mix(vec3(1.,.07,.03)*1.2,vec3(1.,.86,.66)*1.7,smoothstep(-.12,.12,f))*uNight*air*clamp(600./d,.12,1.)*1.5; m.xyz*=1.-min(2.5/d,.2); gl_Position=projectionMatrix*m; gl_PointSize=clamp(1.5*px,2.,6.); }`);
  }
  // Lamps and shop fronts of the tiles round the eye
  gather(x, z, s, up) {
    const A = this.pools.geometry.attributes, a = A.iA.array, b = A.iB.array; let n = 0; const h = s / 2 + 14;
    for (const L of W.lamps?.values() || []) for (const [X, Z, r, c, k = 1] of L) { if (n >= this.cap || Math.abs(X - x) > h || Math.abs(Z - z) > h) continue; const R = r * 2.64, o = n * 4; a[o] = X; a[o + 1] = Z; a[o + 2] = R; a[o + 3] = 0; const w = c[2] > .6 ? COOL : c[2] > .4 ? GOLD : WARM, i = up * k * (r > 10 ? 2.1 : r > 6 ? 3.8 : 1.8); b[o] = w[0] * i; b[o + 1] = w[1] * i; b[o + 2] = w[2] * i; b[o + 3] = -1; n++; }
    for (const L of W.fronts?.values() || []) for (const f of L) { if (n >= this.cap || Math.abs(f[0] - x) > h || Math.abs(f[1] - z) > h) continue; const o = n * 4; a.set(f.subarray(0, 4), o); b.set(f.subarray(4, 8), o); for (let k = 0; k < 3; k++) b[o + k] *= up * 1.15; n++; }
    this.pools.geometry.instanceCount = n; A.iA.needsUpdate = A.iB.needsUpdate = true;
  }
  // p: point on the ground that is looked at, high: height of the eye over the ground
  update(p, high, cam, bike, dt = .016) {
    const night = shared.uNight.value, on = night > .2; lamp[0].w = 0; this.group.visible = false; if (!on) return; const k = Math.min(1, (night - .15) / .6);
    if (bike) { lamp[1].set(bike.x, bike.y, bike.z, bike.on ? night * 9 : 0); lamp[2].set(bike.dx, bike.dy, bike.dz, 0); } else lamp[1].w = 0;
    this.city(); if (this.bands) { this.group.visible = true; this.cars.visible = high > 230; this.fade.value.set((this.scene.fog?.density || 1e-4) * .8, high > 60 ? 60 : 210); }
    const wide = high > 260, s = wide ? 1.35 ** Math.ceil(Math.log(Math.min(15000, high * 5.5)) / Math.log(1.35)) : 760, f = Glow.f ||= new T.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize(); const x = p.x + f.x * s * (wide ? .28 : .22), z = p.z + f.z * s * (wide ? .28 : .22), key = (W.lampN || 0), now = performance.now();
    if (s !== this.s || Math.hypot(x - this.x, z - this.z) > s * .06 || key !== this.key && now > this.due && !wide) {
      this.due = now + 600; this.key = key; this.s = s; const t = s / this.n; this.x = Math.round(x / t) * t; this.z = Math.round(z / t) * t; this.box.value.set(this.x - s / 2, this.z - s / 2, s, this.n);
      const H = this.H, N = this.N; for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 3) { const X = H[o] = this.x + (i / (N - 1) - .5) * s, Z = H[o + 2] = this.z + (j / (N - 1) - .5) * s; H[o + 1] = W.h(Math.min(W.X1 - 1, Math.max(W.X0 + 1, X)), Math.min(W.Z1 - 1, Math.max(W.Z0 + 1, Z))); } this.base.geometry.attributes.position.needsUpdate = true;
      if (!wide) this.gather(this.x, this.z, s, 1 + Math.min(1.6, high / 130)); this.pools.visible = !wide; if (this.bands) { this.bands.visible = this.spill.visible = wide; this.decks.visible = !wide; }
      const R = this.R, was = R.getRenderTarget(), au = R.shadowMap.autoUpdate, ac = R.autoClear; R.shadowMap.autoUpdate = false; R.autoClear = false; R.setRenderTarget(this.rt); R.render(this.set, this.cam); R.setRenderTarget(was); R.shadowMap.autoUpdate = au; R.autoClear = ac;
    }
    lamp[0].set(this.box.value.x, this.box.value.y, this.s, k); lamp[3].set(wide ? 9 : 4.2, wide ? .10 : .20, wide ? .5 : 1, wide ? 16 : 2.5); /* last: how far below its lamp the ground is still lit; from high up its height is only known roughly, and a tight measure tore holes into the light on every slope */
  }
}
// Point s metres along a street: x, z, direction
function seg(e, s, o) { let j = 1; while (j < e.k - 1 && e.S[j] < s) j++; const a = e.S[j - 1], l = e.S[j] - a || 1, t = (s - a) / l, ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az; o[0] = ax + dx * t; o[1] = az + dz * t; o[2] = dx / l; o[3] = dz / l; }
// Shop fronts of one tile, from its houses: what they throw on the pavement. Every shop has its own colour of lamp.
export function fronts(id, houses) {
  const L = []; for (const h of houses || []) for (const e of h.E) if (e.shop && e.l > 2) { const n = Math.max(1, Math.round(e.l / 8)); for (let i = 0; i < n; i++) { const r = h1(e.a[0] + i, e.a[1]), c = r > .82 ? [.98, .90, .80] : r > .45 ? [1, .83, .6] : [1, .68, .38], k = r > .93 ? .25 : .9 + 1.5 * h1(i, e.a[0]), t = i / n, u = (i + 1) / n, dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1]; L.push(new Float32Array([e.a[0] + dx * t, e.a[1] + dz * t, e.a[0] + dx * u, e.a[1] + dz * u, c[0] * k, c[1] * k, c[2] * k, (Math.atan2(e.nz, e.nx) + 6.2832) % 6.2832])); } }
  (W.fronts ||= new Map()).set(id, L); W.lampN = (W.lampN || 0) + 1;
}
