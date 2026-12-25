// Plays the missions of jobs.js. main.js asks for it when the first mission starts, so without one nothing here costs anything.
// While one runs: a ring, a beam and the thing itself (three draw calls), one person and perhaps an animal among the usual ones, and a look at the distances five times a second.
import * as T from '../lib/three.module.js';
import { Kit, paint } from './kit.js';
import { W, nearest, along } from './world.js';
import { JOBS } from './jobs.js';
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), o4 = [0, 0, 0, 0], $ = id => document.getElementById(id);

/* ----- the things, about as large as life; y = 0 is the underside, the long side lies across ----- */
const WOOD = 0x8a5a34, CARD = 0xc79a63, CREAM = 0xf3e6cf, RED = 0x9d2f2c, BRASS = 0xc58b2e, GREEN = 0x3f6b3f;
const THINGS = {
  pills(k) { k.color(0xf6f4ee).at(0, .13, 0).box(.34, .26, .2); k.color(0x2f8f5b).at(0, .13, .102).box(.16, .05, .008).at(0, .13, .102).box(.05, .16, .01); k.at(0, .262, 0).box(.12, .006, .04).at(0, .262, 0).box(.04, .008, .12); },
  box(k) { k.color(CARD).at(0, .035, 0).box(.46, .07, .46); k.color(0xd8b07c).at(0, .075, 0).box(.47, .02, .47); k.color(RED).at(0, .087, 0).cyl(.13, .13, .006, 24); k.color(CREAM).at(0, .091, 0).cyl(.1, .1, .006, 24); k.color(RED).at(0, .04, 0).box(.476, .02, .05); },
  gear(k) { k.color(0x767b80).at(0, .11, 0, 0, 0, Math.PI / 2).cyl(.1, .1, .3, 20); k.color(0x4b4f54).at(.2, .11, 0, 0, 0, Math.PI / 2).cyl(.08, .05, .12, 16); k.color(0xa8874a).at(-.16, .11, 0, 0, 0, Math.PI / 2).cyl(.085, .085, .04, 20); k.color(0x5d6267).at(.02, .24, 0, 0, 0, Math.PI / 2).cyl(.05, .05, .2, 14); k.color(0xb9bdc0); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; k.at(.275, .11 + Math.cos(a) * .045, Math.sin(a) * .045, 0, -a, 0).box(.05, .022, .014); } },
  violin(k) { k.color(0x3a2620); k.at(-.2, .07, 0).cyl(.15, .15, .13, 22).at(.06, .07, 0).cyl(.12, .12, .13, 20).at(-.07, .07, 0).box(.26, .13, .2).at(.29, .07, 0).box(.36, .12, .11); k.color(BRASS); for (const x of [-.2, .04, .3]) k.at(x, .075, x > .2 ? .057 : x < 0 ? .15 : .121).box(.035, .035, .012); k.color(0x241814).at(-.02, .16, 0, 0, 0, Math.PI / 2).torus(.05, .012, Math.PI, 12, 6); },
  flowers(k) { k.color(0xe9dcc4).at(0, .19, 0).cyl(.035, .15, .34, 14, true); const C = [RED, 0xd86a7e, 0xf1cfd3, 0xc33a4a, 0xf4efe4, 0xd86a7e, RED]; for (let i = 0; i < 13; i++) { const r = i ? (i < 6 ? .075 : .14) : 0, a = i * 2.4; k.color(C[i % 7]).at(Math.cos(a) * r, .42 - r * .5, Math.sin(a) * r).ball(.048, 9, .85); } k.color(GREEN); for (let i = 0; i < 9; i++) { const a = i * .7; k.at(Math.cos(a) * .15, .34, Math.sin(a) * .15, -a, 0, -.6).box(.13, .008, .045); } k.color(RED).at(0, .14, 0, 0, Math.PI / 2).torus(.066, .012, Math.PI * 2, 14, 6); },
  sack(k) { k.color(0xb79a6b).lathe([[0, 0], [.14, .01], [.17, .1], [.155, .24], [.09, .31], [.12, .36]], 16); k.color(0x6d4a25).at(0, .31, 0, 0, Math.PI / 2).torus(.09, .014, Math.PI * 2, 16, 6); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4; k.color(i % 2 ? 0x6b2c22 : 0x8d4a26); for (let j = 0; j < 5; j++) k.at(Math.cos(a) * (.06 + j * .012), .36 + j * .035, Math.sin(a) * (.06 + j * .012)).ball(.024 - j * .002, 8, 1.3); } },
  coat(k) { k.color(0x2f5d73).at(0, .05, 0).box(.42, .1, .3); k.color(0x3b7390).at(0, .115, 0).box(.4, .05, .28); k.color(0xe2b23c).at(0, .143, .03).box(.13, .012, .11).at(0, .1, .152).box(.42, .02, .01); k.color(CREAM).at(-.17, .15, -.1).ball(.02, 8).at(.17, .15, -.1).ball(.02, 8); },
  cake(k) { k.color(0xe9e4da).at(0, .01, 0).cyl(.23, .23, .02, 28); k.color(0xf7dfe0).at(0, .08, 0).cyl(.2, .2, .13, 28); k.color(0xfff7ec).at(0, .19, 0).cyl(.145, .145, .1, 24); k.color(0xf7dfe0).at(0, .28, 0).cyl(.09, .09, .09, 20); k.color(0xc9566a); for (const [r, y, n] of [[.2, .145, 18], [.145, .24, 13], [.09, .325, 8]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; k.at(Math.cos(a) * r * .97, y, Math.sin(a) * r * .97).ball(.016, 7); } k.color(0x5b3320).at(0, .365, 0).ball(.034, 10, 1.25).at(0, .415, .016).ball(.023, 9).at(-.012, .438, .012).ball(.008, 6).at(.012, .438, .012).ball(.008, 6).at(0, .39, -.045, 0, -.5).ball(.026, 9, 1.9); },
  bulb(k) { k.color(0x55595d).at(0, .05, 0).cyl(.07, .07, .1, 18); k.color(0x8b9095); for (const y of [.03, .055, .08]) k.at(0, y, 0, 0, Math.PI / 2).torus(.071, .007, Math.PI * 2, 18, 6); k.color(0xd3312b).at(0, .2, 0).ball(.12, 18, 1.15); k.color(0x3c3f42).at(0, .1, 0).cyl(.1, .1, .02, 18); },
  book(k) { k.color(0x6b2130).at(0, .008, 0).box(.3, .016, .4).at(0, .082, 0).box(.3, .016, .4).at(-.145, .045, 0).box(.016, .09, .4); k.color(0xefe3c8).at(.004, .045, 0).box(.28, .06, .38); k.color(BRASS).at(0, .092, 0).box(.18, .004, .02).at(0, .092, -.05).box(.12, .004, .012); k.color(0x2b6e6f).at(.05, .045, .21).box(.02, .004, .08); },
  samovar(k) { k.color(0xc9973f).lathe([[0, 0], [.12, 0], [.12, .03], [.05, .06], [.05, .1], [.13, .16], [.17, .28], [.17, .36], [.12, .45], [.06, .48], [.06, .54], [.08, .56], [0, .57]], 24); k.color(0x9c7230).at(0, .23, .17, 0, Math.PI / 2).cyl(.018, .014, .1, 10).at(0, .25, .215).box(.05, .012, .012); k.color(0x3b2a20); for (const s of [-1, 1]) k.at(s * .185, .37, 0, 0, 0, s * Math.PI / -2).torus(.05, .013, Math.PI, 12, 6); k.color(0xeae4d6).at(0, .6, 0).ball(.055, 12, .8); },
  letter(k) { k.color(0xf3ead6).at(0, .02, 0).box(.34, .02, .23); k.color(0xd9caa8).at(0, .032, -.045, 0, 0, 0).box(.32, .004, .012).at(-.08, .032, -.02, .6).box(.2, .004, .008).at(.08, .032, -.02, -.6).box(.2, .004, .008); k.color(RED).at(0, .034, .025).cyl(.028, .028, .012, 14); k.color(0x2b6e6f).at(.12, .032, .075).box(.05, .004, .06); },
  basket(k) { k.color(0xa9793f).lathe([[0, 0], [.17, 0], [.23, .16], [.24, .17], [.22, .17], [.165, .02], [0, .02]], 22); k.color(0x7e5527); for (const y of [.04, .09, .14]) k.at(0, y, 0, 0, Math.PI / 2).torus(.17 + y * .37, .011, Math.PI * 2, 22, 6); k.at(0, .16, 0).torus(.225, .014, Math.PI, 20, 6); k.color(0xd79a48); for (const [x, z] of [[-.09, .04], [.09, .05], [0, -.09]]) k.at(x, .16, z).ball(.09, 14, .5); k.color(0xf4efe4).at(.02, .19, .13, .3, .5).box(.22, .012, .12); },
};
const beamGeo = () => { const n = 14, P = [], C = [], I = [], a = [.5, .22, .07, 0], y = [0, 14, 55, 130]; for (let j = 0; j < 4; j++) for (let i = 0; i <= n; i++) { const q = i / n * Math.PI * 2; P.push(Math.cos(q), y[j], Math.sin(q)); C.push(1, 1, 1, a[j]); if (j && i < n) { const e = (j - 1) * (n + 1) + i, f = e + n + 1; I.push(e, f, e + 1, e + 1, f, f + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 4)); g.setIndex(I); return g; };

/* ----- the way there: from the goal outwards once over all streets, some milliseconds a frame; afterwards the way from anywhere is known ----- */
class Way {
  constructor(x, z) {
    const n = nearest(x, z, 120, e => !e.tu && e.c < 14 && W.nodeEdges[e.a]?.includes(e)), N = W.nodeEdges.length; this.x = x; this.z = z; this.ok = false; if (!n) return; this.e = n.e; this.s = n.s; this.D = new Float64Array(N).fill(1e9); this.up = new Int32Array(N).fill(-1); this.job = this.run();
  }
  static cost(e) { return e.c === 14 ? 7 : e.c < 9 ? 1 : e.c < 12 ? 1.25 : 1.7; }
  *run() {
    const { D, up, e, s } = this, H = [], push = (d, v) => { let i = H.length; H.push([d, v]); while (i) { const p = i - 1 >> 1; if (H[p][0] <= d) break; H[i] = H[p]; i = p; } H[i] = [d, v]; }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[i] = H[c]; i = c; } H[i] = l; } return t; };
    const k = Way.cost(e); D[e.a] = s * k; D[e.b] = (e.L - s) * k; push(D[e.a], e.a); push(D[e.b], e.b); let q = 0;
    while (H.length) { const [d, v] = pop(); if (d > D[v]) continue; for (const g of W.nodeEdges[v]) { const o = g.a === v ? g.b : g.a, c = d + g.L * Way.cost(g); if (c < D[o]) { D[o] = c; up[o] = g.i; push(c, o); } } if (++q % 400 === 0) yield; }
    this.ok = true;
  }
  work(ms) { if (!this.job) return; const t = performance.now(); while (performance.now() - t < ms) if (this.job.next().done) { this.job = null; break; } }
  /** the way from P as [x, z, x, z …] and its length, no longer than `most` metres of it */
  from(P, most = 1e9) {
    if (!this.ok) return null; const n = nearest(P.x, P.z, 70, e => !e.tu && e.c < 15 && this.D[e.a] < 1e8); if (!n) return null; const e = n.e, L = [n.x, n.z]; let len = n.d;
    const run = (g, s0, s1) => { const d = Math.sign(s1 - s0); for (let j = d > 0 ? 0 : g.k - 1; j >= 0 && j < g.k; j += d) if (d > 0 ? g.S[j] > s0 && g.S[j] < s1 : g.S[j] < s0 && g.S[j] > s1) L.push(g.P[2 * j], g.P[2 * j + 1]); along(g, s1, o4); L.push(o4[0], o4[1]); len += Math.abs(s1 - s0); };
    if (e === this.e) { run(e, n.s, this.s); return { L, len }; }
    const k = Way.cost(e); let v = this.D[e.a] + n.s * k < this.D[e.b] + (e.L - n.s) * k ? e.a : e.b; run(e, n.s, v === e.a ? 0 : e.L);
    for (let i = 0; i < 4000 && (v !== this.e.a && v !== this.e.b || this.up[v] >= 0); i++) { const g = W.edges[this.up[v]]; if (!g) break; if (len < most) run(g, g.a === v ? 0 : g.L, g.a === v ? g.L : 0); else len += g.L; v = g.a === v ? g.b : g.a; }
    if (len < most) run(this.e, v === this.e.a ? 0 : this.e.L, this.s); else len += v === this.e.a ? this.s : this.e.L - this.s; return { L, len };
  }
}

export class Missions {
  // h: what main.js lends: { scene, st, bike, save, keep, L, ll, toast, sound, people, beasts(), cart(), spot, housed, land, warm, cam }
  constructor(h) {
    this.h = h; this.G = new T.Group(); this.G.name = 'missions'; h.scene.add(this.G); this.t = 0; this.lt = 0; this.folk = []; this.beasts = [];
    const m = c => new T.MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false });
    this.beam = new T.Mesh(beamGeo(), m(0xffffff)); this.beam.frustumCulled = false; this.beam.renderOrder = 5; { const g = new T.RingGeometry(2.1, 2.6, 40, 1); g.rotateX(-Math.PI / 2); g.setAttribute('color', new T.Float32BufferAttribute(Array(g.attributes.position.count).fill([1, 1, 1, .85]).flat(), 4)); this.ring = new T.Mesh(g, m(0xffffff)); this.ring.renderOrder = 4; this.ring.material.polygonOffset = true; this.ring.material.polygonOffsetFactor = this.ring.material.polygonOffsetUnits = -4; }
    this.mat = paint({ roughness: .62 }); this.thing = new T.Mesh(new T.BoxGeometry(.1, .1, .1), this.mat); this.thing.castShadow = true; this.G.add(this.beam, this.ring, this.thing); this.G.visible = false;
  }
  get on() { return !!this.J; }
  done(id) { return this.h.save.jobs[id]; }
  static count(save) { return JOBS.filter(j => save.jobs[j.id]).length; }
  /* ----- places ----- */
  end(q) { // where the bicycle stops, and where somebody waits beside the street
    const [x0, z0] = this.h.ll(q[0], q[1]), p = this.h.spot(x0, z0) || { x: x0, z: z0 }, n = nearest(p.x, p.z, 30, e => e === p.e) || nearest(p.x, p.z, 60), o = { x: p.x, z: p.z, y: W.h(p.x, p.z), q }; let side = 1; const free = n && [0, 5, -5, 10, -10, 16, -16].some(d => [[n.side || 1, 1.1], [n.side || 1, .6], [-(n.side || 1), 1.1], [-(n.side || 1), .6]].some(([s, k]) => { along(n.e, cl(n.s + d, 0, n.e.L), o4); const u = (n.e.w / 2 + k) * s, x = o4[0] - o4[3] * u, z = o4[1] + o4[2] * u; if (this.h.housed(x, z, .35) || Math.abs(W.h(x, z) - o.y) > 1.5) return false; const m = nearest(x, z, 12, e => !e.tu && e !== n.e && e.c < 9); if (m && m.d < m.e.w / 2 + .3) return false; o.px = x; o.pz = z; side = s; o.a = Math.atan2(o4[3] * side, -o4[2] * side); return true; })); if (!free) { o.px = p.x + 2; o.pz = p.z; o.a = 0; } o.py = W.h(o.px, o.pz); return o;
  }
  /* ----- running ----- */
  start(id, back) {
    const J = JOBS.find(j => j.id === id), { save, st } = this.h; if (!J) return; this.clear(); this.J = J; this.stage = back ? save.job.stage : 0; this.time = back ? save.job.t || 0 : 0; this.hits = back ? save.job.h || 0 : 0; this.par = 0; this.A = this.end(J.from); this.B = this.end(J.to);
    const k = new Kit(); THINGS[J.thing](k); this.thing.geometry.dispose(); this.thing.geometry = k.geo(); if (!this.hot) { this.hot = 1; this.h.warm?.(this.G); } this.keep(); this.go(); document.body.classList.add('hasjob');
    if (back) return; this.say(null, J.call, 3); const P = st.mode === 'fly' ? null : st.walk || this.h.bike; if (!st.cart && (!P || Math.hypot(P.x - this.A.x, P.z - this.A.z) > 1300)) { const n = nearest(this.A.x, this.A.z, 60), d = n ? [n.x - n.dx * 70, n.z - n.dz * 70] : [this.A.x, this.A.z]; if (!this.h.land(...d)) this.h.land(this.A.x, this.A.z); }
  }
  keep() { this.h.save.job = this.J ? { id: this.J.id, stage: this.stage, t: Math.round(this.time), h: this.hits } : null; this.h.keep(); }
  /** the present goal: marks, person, way */
  go() {
    const E = this.E = this.stage ? this.B : this.A, col = this.stage ? 0xd2453c : 0xf2b233, W1 = E.q; this.G.visible = true; this.G.updateMatrixWorld(); for (const m of [this.beam, this.ring]) { m.material.color.set(col); m.position.set(E.x, E.y + (m === this.ring ? .1 : 0), E.z); } const d = 2, gx = (W.h(E.x + d, E.z) - W.h(E.x - d, E.z)) / 2 / d, gz = (W.h(E.x, E.z + d) - W.h(E.x, E.z - d)) / 2 / d; this.ring.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-gx, 1, -gz).normalize());
    this.way = new Way(E.x, E.z); this.path = null; this.carry(); this.who = { kind: W1[4], x: E.px, y: E.py, z: E.pz, a: E.a, c: null, met: 0 }; if (this.stage && (this.J.cat || this.J.dog)) this.pet(E); this.hud(true);
  }
  // On the rack behind, in the basket of the city bicycle, or in the cart behind the driver
  carry() {
    const { st, bike } = this.h, t = this.thing, where = !this.J ? null : !this.stage ? this.G : st.cart ? st.cart.model.children[0] : bike.in; if (!where) return; if (t.parent !== where) where.add(t); t.rotation.set(0, 0, 0); t.scale.setScalar(1);
    if (where === this.G) t.position.set(this.A.x, this.A.y + 1.25, this.A.z); else if (st.cart) { t.position.set(0, 1.02, -1.35); t.scale.setScalar(1.25); } else { const b = !this.h.save.bike || this.h.save.bike === 'city'; t.position.set(0, b ? .715 : .8, b ? -.62 : -.6); }
  }
  pet(E) { const a = this.h.beasts(); if (!a?.kinds) return; const k = this.J.cat ? 'cat' : 'dog', s = Math.sin(E.a), c = Math.cos(E.a), x = E.px + c * .75 + s * .2, z = E.pz - s * .75 + c * .2, b = a.beast(k, { x, z, y: W.h(x, z), a: E.a + .5, home: 1, hold: 1e9, tag: 1, coat: k === 'cat' ? 1 : 2, clip: k === 'cat' ? 'nap' : 'down' }); a.list.push(b); this.beasts.push(b); this.b = b; }
  person(P) {
    const w = this.who, pe = this.h.people; if (!w || !pe.kinds.length) return; const d = Math.hypot(P.x - w.x, P.z - w.z); if (d > 120) return;
    if (!w.c) { const k = pe.kinds.findIndex(K => K.id === w.kind); if (k < 0) return; w.c = pe.person({ kind: k, mode: 'wait', keep: 1, x: w.x, y: w.y, z: w.z, a: w.a, want: 'idle_look' }); this.folk.push(w.c); } if (!pe.list.includes(w.c)) pe.list.unshift(w.c);
    if (d < 22 && !w.met) { w.met = 1; w.c.wave = 2; }
  }
  /** somebody speaks: over the picture, long enough to be read; a call has no speaker beside the street */
  say(name, t, face = 0) { const L = this.h.L, s = L(...t), e = $('say'); e.querySelector('b').textContent = name || L('ახალი მისია', 'New mission'); e.querySelector('p').textContent = s; e.querySelector('span').textContent = ''; e.hidden = false; this.saidT = 3.5 + s.length * .062 + (name ? 0 : 1); if (name && this.who?.c) Object.assign(this.who.c, { speak: Math.min(7, this.saidT), says: 'talk_a', wave: 0, greet: 0 }); }
  hush() { $('say').hidden = true; this.saidT = 0; }
  update(dt, paused) {
    if (this.saidT > 0 && !paused && this.h.st.mode !== 'dive' && (this.saidT -= dt) <= 0) this.hush(); if (!this.J) return; const { st, bike, cam } = this.h, P = st.mode === 'fly' ? this.h.fly : st.walk || bike; this.way?.work(2.5); if (paused) return;
    if (st.mode === 'ride' && this.stage) { this.time += dt; if (this.J.soft && !st.walk) { const c = st.cart, k = c ? c.hits : bike.crash > 1.6 ? 1 : 0; if (c ? k > (this.ch ?? k) : k && !(this.ct > 0)) this.knock(); this.ch = c ? k : undefined; this.ct = bike.crash > 1.6 ? 1 : (this.ct || 0) - dt; } }
    this.t += dt; const E = this.E, far = Math.hypot(cam.position.x - E.x, cam.position.z - E.z), w = Math.max(.7, far / 260); this.beam.scale.set(w, Math.max(1, far / 900), w); this.beam.material.opacity = cl((far - 5) / 25, 0, 1) * (.85 + .15 * Math.sin(this.t * 2.4)); const r = 1 + .08 * Math.sin(this.t * 3); this.ring.scale.set(r, 1, r); this.ring.visible = far < 500; if (!this.stage) { this.thing.rotation.y = this.t * 1.1; this.thing.position.y = E.y + 1.25 + Math.sin(this.t * 1.7) * .07; this.thing.scale.setScalar(1.5); this.thing.visible = far < 260; } else this.thing.visible = st.mode !== 'fly';
    this.point(P, dt); if ((this.lt -= dt) > 0) return; this.lt = .2; if (st.mode !== 'ride') { this.hud(); return; } this.person(P); if (this.stage) this.carry();
    // --- there? On wheels or on foot: stop beside the ring. In the cart: come low over it, slowly or not
    const d = Math.hypot(P.x - E.x, P.z - E.z), v = Math.abs(bike.v), c = st.cart, near = c ? d < 26 && c.y - E.y < 14 : d < 7.5 && Math.abs((P.y ?? bike.y) - E.y) < 7; this.close = c ? d < 200 : d < 30; if (near && (c || st.walk || v < 3.2)) { this.stage ? this.finish() : this.take(); return; } this.hud();
  }
  knock() { this.hits++; this.h.toast(this.J.id === 'cake' ? this.h.L('ფრთხილად! ტორტი შეირხა.', 'Careful! The cake wobbled.') : this.h.L('ფრთხილად! ყუთში რაღაცამ დაიჟღრიალა.', 'Careful! Something rattled in the case.'), 2600); this.keep(); }
  take() { const J = this.J; this.say(this.h.L(J.from[5], J.from[6]), J.give); this.stage = 1; this.time = 0; this.hits = 0; this.h.sound.dock?.(); this.leave(); this.go(); this.keep(); }
  /** seconds for three stars: the way at 23 km/h and a little for getting lost */
  goal() { if (this.par) return this.par; const a = this.A, b = this.B; return this.par = Math.max(60, Math.hypot(a.x - b.x, a.z - b.z) * 1.25 / 6.5 + 30); }
  finish() {
    const J = this.J, { save, L, sound } = this.h, p = this.goal(), t = Math.round(this.time), s = Math.max(1, (t <= p ? 3 : t <= p * 1.7 ? 2 : 1) - (this.hits > 0 ? 1 : 0)), old = save.jobs[J.id]; save.jobs[J.id] = { s: Math.max(s, old?.s || 0), t: Math.min(t, old?.t || 1e9), n: (old?.n || 0) + 1 };
    this.say(L(J.to[5], J.to[6]), J.thanks); $('say').querySelector('span').textContent = '★'.repeat(s) + '☆'.repeat(3 - s) + '  ' + clock(t) + (this.hits ? L('  ·  ცოტა შეირხა', '  ·  a little shaken') : ''); this.saidT += 2; sound.find?.(); if (this.b) { const a = this.h.beasts(); try { a.play(this.b, this.J.cat ? 'sit' : 'wag'); } catch { } }
    const n = Missions.count(save); this.leave(); this.J = null; this.keep(); this.G.visible = false; this.G.add(this.thing); this.way = this.path = null; $('job').hidden = true; document.body.classList.remove('hasjob'); const last = JOBS.find(j => j.after === n); if (last && !save.jobs[last.id] && !old) setTimeout(() => this.h.toast(L('ყველა მისია შესრულდა. გაიხსნა ბოლო: ' + last.ka, 'All missions done. The last one is open: ' + last.en), 6500), 9000);
  }
  /** those who have had their part stay for a while like anybody else */
  leave() { if (this.who?.c) { this.who.c.mode = 'stand'; this.who.c.keep = 0; } this.who = null; }
  clear() { this.leave(); const a = this.h.beasts(); if (a) for (const b of this.beasts) b.home = 0; this.beasts = []; this.b = null; this.J = null; this.way = this.path = null; this.G.visible = false; this.G.add(this.thing); $('job').hidden = true; document.body.classList.remove('hasjob'); this.hush(); }
  drop() { this.clear(); this.keep(); }
  /* ----- arrow, distance, clock ----- */
  point(P) {
    const st = this.h.st, E = this.E; let x = E.x, z = E.z; const R = this.path?.L; if (R && !st.cart && st.mode === 'ride') { let left = 28; for (let i = 0; i + 3 < R.length; i += 2) { const l = Math.hypot(R[i + 2] - R[i], R[i + 3] - R[i + 1]); if (l >= left) { x = R[i] + (R[i + 2] - R[i]) * left / l; z = R[i + 1] + (R[i + 3] - R[i + 1]) * left / l; break; } left -= l; } }
    const a = st.mode === 'fly' ? this.h.fly.yaw + Math.PI : P.a ?? this.h.bike.a, q = Math.round(-wrap(Math.atan2(x - P.x, z - P.z) - a) * 57.3 / 3) * 3; if (q !== this.q) { this.q = q; $('job').querySelector('svg').style.transform = `rotate(${q}deg)`; }
  }
  hud(now) {
    const { st, bike, L } = this.h, e = $('job'), J = this.J, E = this.E, P = st.mode === 'fly' ? this.h.fly : st.walk || bike; if (now) { e.hidden = false; e.classList.toggle('to', !!this.stage); this.pt = 0; }
    if ((this.pt = (this.pt || 0) - 1) <= 0 && st.mode === 'ride') { this.pt = 3; this.path = st.cart ? null : this.way?.from(P, 700) || null; } const d = this.path && !st.cart && st.mode === 'ride' ? this.path.len : Math.hypot(P.x - E.x, P.z - E.z);
    const v = Math.abs(bike.v), t1 = this.close && !st.cart && d < 30 && v >= 3.2 ? L('გააჩერე რგოლთან', 'Stop by the ring') : this.close && st.cart && st.cart.y - E.y > 14 ? L('დაბლა ჩაიქროლე რგოლს', 'Come low over the ring') : this.stage ? L('მიიტანე: ', 'Deliver ') + L(J.ika, J.ien) : L('აიღე: ', 'Pick up ') + L(J.ika, J.ien), w = this.time / this.goal(), t2 = L(E.q[2], E.q[3]) + (this.stage ? '  ·  ' + clock(this.time) + (J.warm ? '  ·  ' + (w < 1 ? L('ცხელია', 'hot') : w < 1.7 ? L('თბილია', 'warm') : L('გაცივდა', 'cold')) : '') : ''), t3 = d < 950 ? Math.round(d / 10) * 10 + L(' მ', ' m') : (d / 1000).toFixed(1) + L(' კმ', ' km');
    const b = e.querySelector('b'), s = e.querySelector('small'), m = e.querySelector('em'); if (b.textContent !== t1) b.textContent = t1; if (s.textContent !== t2) s.textContent = t2; if (m.textContent !== t3) m.textContent = t3;
  }
  /** for the plan and the small window */
  mark() { return this.J ? { x: this.E.x, z: this.E.z, col: this.stage ? '#d2453c' : '#f2b233', job: 1, ka: (this.stage ? 'მიიტანე აქ: ' : 'აიღე აქ: ') + this.J.ika, en: (this.stage ? 'Deliver here: ' : 'Pick up here: ') + this.J.ien, hka: this.E.q[2], hen: this.E.q[3] } : null; }
  line(P) { return this.J && !this.h.st.cart ? this.way?.from(P)?.L : null; }
}
const clock = t => (t / 60 | 0) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
