// All sound: recordings (site/snd, made by tools/sound_build.py) placed round the rider's head. What feeds it: notes/sound.md
const HOUR = { sunrise: 6.5, morning: 9, midday: 13, afternoon: 16, late: 18.6, dusk: 20, night: 23.5 }, C340 = 340, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, near = (d, a, b) => clamp((b - d) / (b - a));
const BEDS = ['avenue', 'quarter', 'night', 'yard', 'park', 'river', 'crickets', 'hills', 'murmur', 'cafe'], RIDE = ['rush', 'asphalt', 'cobbles', 'gravel', 'chain', 'free1', 'free2', 'free3', 'skid'];
// Kinds of cars.js by number: 10 van, 11 marshrutka, 12 lorry, 13 bus, 0 electric; anything else has a petrol engine
const HEAVY = k => k === 13 || k === 12, DIESEL = k => k === 10 || k === 11;
const PLACES = [['sameba', 1250, -461], ['sioni', 501, 229], ['metekhi', 810, 362], ['kashveti', -183, -508], ['church', 447, -235], ['church', -1040, -1612], ['cafe', 591, 337], ['cafe', 205, 278], ['cafe', 565, 280], ['funicular', -803, -209], ['funicular', -590, -215], ['cable', 750, -40], ['cable', 512, 419]];

export class Sound {
  constructor(o = {}) { this.vol = .8; this.o = o; this.base = o.base || new URL('../snd/', import.meta.url).href; this.buf = {}; this.man = null; this.L = {}; this.cars = []; this.R = o.random || Math.random; this.W = null; this.t = 0; this.next = { dog: 9, bird: 6, wings: 5, honk: 4, stop: 0, squeal: 0, bells: 0, look: 0, step: 0 }; this.env = { cls: 5, trees: .3, built: .5, occ: 0 }; this.places = PLACES.map(([id, x, z]) => ({ id, x, z })); this.want = {}; this.pose = { x: 0, z: 0, fx: 0, fz: 1, h: 0 }; this.hour = 13; this.bn = 0; this.on = 0; this.ready = new Promise(r => this.done = r); }

  /* ---------- waking up and loading ---------- */
  start() {
    if (this.c) { if (this.c.state === 'suspended' && !this.o.ctx && !document.hidden) this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A && !this.o.ctx) return;
    const c = this.c = this.o.ctx || new A({ latencyHint: 'interactive' }), g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    // everything → volume → gentle levelling → a soft ceiling, so no pile-up of horns and bells can clip
    const top = c.createWaveShaper(), N = 2049, cv = new Float32Array(N); for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .7 ? a : .7 + .25 * Math.tanh((a - .7) / .25)); } top.curve = cv; top.connect(c.destination);
    const l = c.createDynamicsCompressor(); l.threshold.value = -16; l.knee.value = 12; l.ratio.value = 4; l.attack.value = .004; l.release.value = .22; l.connect(top); this.out = g(this.vol, l); this.bus = { bed: g(.5, this.out), bike: g(.8, this.out), world: g(1, this.out), ui: g(.6, this.out), voice: g(this.talkVol ?? .8, this.out) };
    if (!this.o.ctx) document.addEventListener('visibilitychange', () => document.hidden ? c.suspend() : c.resume());
    this.load(); if (!this.o.ctx) import('./music.js').then(m => { this.music = new m.Music(this); this.radio(); }, () => { }); import('./world.js').then(m => this.W = m, () => { });
  }
  // First what the hands and wheels need, then the street, then the rest; three files at a time
  async load() {
    try { this.man = await (await fetch(this.base + 'index.json')).json(); } catch { this.done(); return; }
    const q = ['core', 'city', 'life', ...(this.o.ctx ? ['bed'] : [])].flatMap(g => Object.keys(this.man).filter(n => this.man[n].g === g)), one = async () => { for (let n; n = q.shift();) await this.need(n); };
    await Promise.all([one(), one(), one()]); this.done();
  }
  // The long beds (night, river, café …) come when they are first wanted
  need(n) { return (this.asked ||= {})[n] ||= (async () => { try { const r = await fetch(this.base + n + '.mp3'); if (!r.ok) throw new Error(r.status); this.buf[n] = await this.c.decodeAudioData(await r.arrayBuffer()); this.got?.(n); } catch (e) { console.warn('sound', n, e.message); } })(); }
  // tune: { on, vol }, kept until the sound has woken up
  radio(q = this.tuned) { this.tuned = q; if (q && this.music) this.music.radio(!!q.on, q.vol); }
  set(v) { this.vol = v; if (this.out) this.out.gain.setTargetAtTime(v, this.c.currentTime, .05); }

  /* ---------- the flying cart: made here, no recordings ---------- */
  // Air through five boards (noise that beats with the blades), wind that grows with speed, and dry wood that creaks when the frame is loaded. s: the cart, or null for silence
  cart(dt, s) {
    const c = this.c; if (!c || !s && !this.K) return; const t = c.currentTime; if (!this.K) {
      const N = c.sampleRate * 2, b = c.createBuffer(1, N, c.sampleRate), d = b.getChannelData(0); let p = 0; for (let i = 0; i < N; i++) { const w = this.R() * 2 - 1; p = p * .94 + w * .06; d[i] = w * .35 + p * 1.6; } const g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; }, f = (type, hz, q, to) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; n.connect(to); return n; }, src = to => { const n = c.createBufferSource(); n.buffer = b; n.loop = true; n.connect(to); n.start(t, this.R()); return n; };
      const K = this.K = { out: g(0, this.bus.bike), n: 0, load: 0, next: 1 }; K.beat = g(.0, K.out); K.pf = f('lowpass', 420, 1.1, K.beat); src(K.pf); K.wind = g(0, K.out); K.wf = f('bandpass', 500, .6, K.wind); src(K.wf); K.rf = f('lowpass', 190, .8, K.road = g(0, K.out)); src(K.rf); K.osc = c.createOscillator(); K.osc.type = 'sawtooth'; K.osc.frequency.value = 5; K.depth = g(0, K.beat.gain); K.osc.connect(K.depth); K.osc.start(t); K.f = f; K.g = g;
    }
    const K = this.K; K.out.gain.setTargetAtTime(s ? .9 : 0, t, .12); if (!s) return; const v = Math.abs(s.v), r = s.rps; K.osc.frequency.setTargetAtTime(Math.max(1, r * 5), t, .1); const a = clamp(r / 5) * .55; K.beat.gain.setTargetAtTime(a * .55, t, .15); K.depth.gain.setTargetAtTime(a * .5, t, .15); K.pf.frequency.setTargetAtTime(240 + r * 90, t, .2);
    K.wind.gain.setTargetAtTime(Math.min(.5, v * v * .00032 + (s.air ? .05 : 0)), t, .3); K.wf.frequency.setTargetAtTime(300 + v * 16 + Math.sin(this.t * .7) * 60, t, .3); K.road.gain.setTargetAtTime(s.air ? 0 : clamp(v / 9) * .7, t, .08);
    K.load += ((Math.abs(s.k.climb) * .5 + Math.abs(s.bank) * .9 + Math.abs(s.susV) * .5 + (s.air ? .15 : clamp(v / 8) * .6)) - K.load) * Math.min(1, dt * 3); if ((K.next -= dt * (.25 + K.load * 1.6)) < 0) { K.next = .35 + this.R() * 1.5; this.creak(.05 + clamp(K.load) * .12); }
  }
  // A board that sticks and slips: a row of clicks that runs up or down through two hollow resonances
  creak(v) { const c = this.c, K = this.K, t = c.currentTime + .01, d = .16 + this.R() * .34, o = c.createOscillator(), e = K.g(0, K.out), f1 = K.f('bandpass', 480 + this.R() * 520, 7, e), f2 = K.f('bandpass', 1300 + this.R() * 900, 9, e), f0 = 32 + this.R() * 46; o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (.7 + this.R() * .9), t + d * .6); o.frequency.linearRampToValueAtTime(f0 * .8, t + d); o.connect(f1); o.connect(f2); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * 6, t + d * .25); e.gain.linearRampToValueAtTime(v * 3, t + d * .7); e.gain.linearRampToValueAtTime(0, t + d); o.start(t); o.stop(t + d + .02); o.onended = () => e.disconnect(); }
  cartKnock(v) { if (!this.K) return; const c = this.c, K = this.K, t = c.currentTime; for (const [hz, q, w] of [[95, 3, 1], [230, 6, .6], [610, 9, .3]]) { const e = K.g(0, K.out), f = K.f('bandpass', hz * (.9 + this.R() * .2), q, e), n = c.createBufferSource(); n.buffer = this.noise ||= (() => { const b = c.createBuffer(1, 4800, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < 4800; i++) d[i] = (this.R() * 2 - 1) * Math.exp(-i / 900); return b; })(); n.connect(f); e.gain.setValueAtTime(v * w * 3.4, t); e.gain.exponentialRampToValueAtTime(.001, t + .35); n.start(t); n.onended = () => e.disconnect(); } this.creak(v * .14); }

  /* ---------- the two ways to play ---------- */
  source(n, rate = 1) { const m = this.man[n], s = this.c.createBufferSource(); s.buffer = this.buf[n]; s.playbackRate.value = rate; if (m.l) { s.loop = true; s.loopStart = m.m; s.loopEnd = m.m + m.l; } return s; }
  // A loop that starts when first wanted and stops after a while of silence. to: a bus, or a voice's own chain
  loop(key, n, to, v, rate = 1, tc = .12) {
    let q = this.L[key]; const t = this.c.currentTime; if (!q) { if (v < .003 || !this.buf[n]) { if (v > .02 && this.man[n]?.g === 'bed') this.need(n); return; } const g = this.c.createGain(), s = this.source(n, rate); g.gain.value = 0; s.connect(g); g.connect(to); s.start(t, this.man[n].m + this.R() * this.man[n].l); q = this.L[key] = { s, g, idle: 0, v: -1, r: rate }; }
    if (Math.abs(v - q.v) > .002 || v === 0 && q.v) { q.g.gain.setTargetAtTime(v, t, tc); q.v = v; } if (Math.abs(rate - q.r) > .003) { q.s.playbackRate.setTargetAtTime(rate, t, .06); q.r = rate; }
    q.idle = v < .003 ? q.idle + 1 : 0; if (q.idle > 240) { q.s.stop(); q.g.disconnect(); delete this.L[key]; }
  }
  // World → head: right, up, back
  put(p, x, y, z, t) { const o = this.pose, dx = x - o.x, dz = z - o.z, r = dz * o.fx - dx * o.fz, f = dx * o.fx + dz * o.fz, X = r, Y = y - o.h, Z = -f; if (t === undefined || !p.positionX) { if (p.positionX) { p.positionX.value = X; p.positionY.value = Y; p.positionZ.value = Z; } else p.setPosition(X, Y, Z); } else { p.positionX.setTargetAtTime(X, t, .04); p.positionY.setTargetAtTime(Y, t, .04); p.positionZ.setTargetAtTime(Z, t, .04); } }
  panner(ref, hrtf) { const p = this.c.createPanner(); p.panningModel = hrtf ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1; p.maxDistance = 1500; return p; }
  // Air and houses eat the treble: cheap stand-in for real occlusion
  dull(d, o) { return Math.max(260, 17000 * Math.exp(-d / 160) * (1 - .9 * o)); }
  one(n, v, { x, z, y = 1.2, ref = 5, rate = 1, at = 0, bus = 'world', pan } = {}) {
    if (!this.c || !this.buf[n] || !this.man) return; const c = this.c, s = this.source(n, rate), g = c.createGain(), end = []; s.connect(g); let o = 0, d = 0;
    if (x !== undefined) { d = Math.hypot(x - this.pose.x, z - this.pose.z); o = this.hidden(x, z); const f = c.createBiquadFilter(), p = this.panner(ref, true); f.type = 'lowpass'; f.frequency.value = this.dull(d, o); f.Q.value = .3; this.put(p, x, y, z); g.connect(f); f.connect(p); p.connect(this.bus[bus]); end.push(f, p); }
    else if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.bus[bus]); end.push(p); } else g.connect(this.bus[bus]);
    g.gain.value = v * (1 - .45 * o); s.onended = () => { g.disconnect(); for (const e of end) e.disconnect(); }; s.start(c.currentTime + at + d / C340); return s;
  }

  // A person speaks: q = { f file, a from, d long } of snd/voices.json. The voice goes along with who = { x, z }; y: height of the mouth. Gives back how long it lasts, 0 when it cannot be heard yet
  say(q, who, v = 1, { ref = 3, rate = 1, at = 0, y = 1.55 } = {}) {
    const b = this.buf[q.f], c = this.c; if (!c) return 0; if (!b) { this.need(q.f); return 0; } const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), p = this.panner(ref, true), T = this.talk ||= [], o = this.hidden(who.x, who.z), d = Math.hypot(who.x - this.pose.x, who.z - this.pose.z);
    s.buffer = b; s.playbackRate.value = rate; f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = this.dull(d, o); g.gain.value = v * (1 - .45 * o); this.put(p, who.x, y, who.z); s.connect(g); g.connect(f); f.connect(p); p.connect(this.bus.voice); const e = { s, g, p, who, y }; T.push(e); s.onended = () => { g.disconnect(); f.disconnect(); p.disconnect(); const i = T.indexOf(e); if (i >= 0) T.splice(i, 1); }; s.start(c.currentTime + at, q.a, q.d); return q.d / rate + at;
  }
  // He breaks off
  quiet(who) { for (const e of this.talk || []) if (e.who === who) { e.g.gain.setTargetAtTime(0, this.c.currentTime, .03); e.s.stop(this.c.currentTime + .15); } }
  voices(v) { this.talkVol = v; if (this.bus) this.bus.voice.gain.setTargetAtTime(v, this.c.currentTime, .05); }

  /* ---------- what the game calls ---------- */
  bell() { this.one(['bell1', 'bell3', 'bell2'][this.bn++ % 3], .55, { bus: 'bike', rate: .98 + this.R() * .04 }); }
  // near 0…1, car: who honks (otherwise the closest one). Impatient by nature: it has been waiting for you
  horn(v = 1, car) { car ||= this.cars[0]?.c; const n = this.pick(['honk1', 'honk2', 'honk3', 'horn4']); this.next.honk = Math.max(this.next.honk, this.t + 5); if (car && car.x !== undefined) this.one(n, .75 * v, { x: car.x, z: car.z, ref: 7, rate: this.tune(car) }); else this.one(n, .3 * v, { pan: this.R() - .5 }); }
  church(v = .8) { this.peal(v * .5, null, 1); }
  find() { [['note1', 1, 0], ['note1', 1.26, .1], ['note1', 1.498, .2], ['note1', 2, .32]].forEach(([n, r, at]) => this.one(n, .5, { rate: r, at, bus: 'ui' })); }
  land(v) { v = clamp(v, 0, 1.2); this.one(v > .55 ? 'land' : this.pick(['kerb1', 'kerb2']), .35 + .6 * v, { bus: 'bike', rate: 1.06 - v * .14 + this.R() * .06 }); }
  crash(v) { v = clamp(v); this.one(v > .45 ? 'crash1' : 'crash2', .3 + .6 * v, { bus: 'bike', rate: .95 + this.R() * .1 }); if (v > .3) this.one('land', v * .8, { bus: 'bike', rate: .85 }); }
  shutter() { this.one('shutter', .9, { bus: 'ui' }); } click() { this.one('click', .8, { bus: 'ui' }); }
  dock() { this.one('dock', .9, { bus: 'bike' }); } door(x, z) { this.one('door', .7, { x, z }); }
  brake(v = .5) { if (this.t < this.next.squeal) return; this.next.squeal = this.t + 2.5; this.one('squeal', .1 + .25 * clamp(v), { bus: 'bike', rate: .92 + this.R() * .16 }); }
  wings(x, z) { this.one(this.pick(['wings1', 'wings2']), .6, { x, z, y: 2 }); }

  /* ---------- helpers ---------- */
  pick(a) { return a[this.R() * a.length | 0]; }
  tune(c) { return .93 + (c.seed ?? .5) * .14; }
  around(a, b) { const an = this.R() * 6.283, d = a + this.R() * (b - a); return { x: this.pose.x + Math.cos(an) * d, z: this.pose.z + Math.sin(an) * d }; }
  // Georgian ringing: a slow great bell under a quick running pattern of small ones
  peal(v, p, big) {
    const o = p ? { x: p.x, z: p.z, y: this.pose.h + 18, ref: 45 } : {}, k = big ? .72 : .95, b = .42; for (let i = 0; i < 6; i++) this.one('zari1', v, { ...o, rate: k, at: i * b * 4 }); const run = [1, 1.26, 1.12, 1.5, 1.26, 1, 1.12, .75];
    for (let i = 4; i < 26; i++) { if (i % 8 === 7) continue; this.one('zari3', v * .34, { ...o, rate: run[i % 8] * 1.5 * k, at: i * b + this.R() * .02 }); if (i % 4 === 2) this.one('zari2', v * .5, { ...o, rate: 1.12 * k, at: i * b }); }
  }
  hidden(x, z) { // 0 open … 1 behind houses: a few looks along the line
    const o = this.o.occ || this.occ; if (o) return clamp(+o(x, z)); const M = this.W, P = this.pose; if (!M?.W.b || !M.W.bFirst) return 0; const W = M.W, B = W.b, d = Math.hypot(x - P.x, z - P.z), n = Math.min(7, d / 6 | 0); let hit = 0;
    for (let k = 1; k < n && hit < 2; k++) { const px = P.x + (x - P.x) * k / n, pz = P.z + (z - P.z) * k / n, t = M.tileOf(px, pz); if (!(t >= 0 && t < W.TX * W.TZ)) continue; for (let i = W.bFirst[t]; i < W.bFirst[t + 1]; i++) { const ux = px - B.x[i], uz = pz - B.z[i]; if (ux > 40 || ux < -40 || uz > 40 || uz < -40 || B.h[i] < 3 || B.mh[i] > 3) continue; const c = Math.cos(B.a[i]), s = Math.sin(B.a[i]); if (Math.abs(ux * c + uz * s) < B.w[i] / 2 && Math.abs(-ux * s + uz * c) < B.d[i] / 2) { hit++; break; } } }
    return hit / 2;
  }
  // Twice a second: which road is this, how green, how built up, what stands near
  look(s) {
    const e = this.env, P = this.pose, M = this.W, W = M?.W, t = W?.tileEdges && W.b ? M.tileOf(P.x, P.z) : -1, ok = t >= 0 && W && t < W.TX * W.TZ; let cls = s.class ?? s.road, trees = s.trees, built = s.built;
    if (ok) { if (cls === undefined) { const n = M.nearest(P.x, P.z, 60); cls = n ? n.e.c : 13; e.d = n ? n.d : 60; } if (trees === undefined && W.tFirst) { let k = 0; for (let i = W.tFirst[t]; i < W.tFirst[t + 1]; i++) if (Math.abs(W.t.x[i] - P.x) < 45 && Math.abs(W.t.z[i] - P.z) < 45) k++; trees = clamp(k / 45); } if (built === undefined) { let k = 0; for (let i = W.bFirst[t]; i < W.bFirst[t + 1]; i++) if (Math.abs(W.b.x[i] - P.x) < 70 && Math.abs(W.b.z[i] - P.z) < 70) k++; built = clamp(k / 14); }
      if (!this.church0 && W.city) { this.church0 = 1; for (const m of W.city.marks || []) if (m[4] === 6 && !this.places.some(p => Math.hypot(p.x - m[2], p.z - m[3]) < 60)) this.places.push({ id: 'church', x: m[2], z: m[3] }); for (const f of W.city.points?.fountain || []) this.places.push({ id: 'fountain', x: f[0], z: f[1] }); } }
    if (cls !== undefined) e.cls = cls; if (trees !== undefined) e.trees = trees; if (built !== undefined) e.built = built;
    // no surface in the data: lanes of the old town between Metekhi and Gudiashvili count as cobbled
    e.cob = Math.hypot(P.x - 560, P.z - 300) < 420 && e.cls > 5 && e.cls < 12 ? .85 : 0;
    let c = 0, n = 0; for (const q of s.cars || []) if (Math.abs(q.x - P.x) < 70 && Math.abs(q.z - P.z) < 70) { n++; if (q.v > 2) c++; } e.moving = c; e.near = n;
    let N = 0, close = 0; if (Array.isArray(s.people)) { for (const q of s.people) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < 25) N++; if (d < 9) close++; } } else { N = s.people || 0; close = N > 3 ? 1 : 0; } e.people = N; e.close = close;
    const L = s.places ? s.places.map(p => p.d === undefined ? { ...p, d: Math.hypot(p.x - P.x, p.z - P.z) } : p) : this.places, best = e.best ||= {}; for (const k in best) best[k] = null; for (const p of L) { const d = p.x === undefined || p.z === undefined ? p.d : p.d = Math.hypot(p.x - P.x, p.z - P.z), k = p.id === 'cafe' || p.id === 'fountain' || p.id === 'dock' ? p.id : p.id === 'cable' || p.id === 'cablecar' || p.id === 'funicular' ? 'cable' : 'church'; if (d < 700 && !(best[k]?.d <= d)) best[k] = p; }
  }

  /* ---------- every frame ---------- */
  update(dt, s) {
    if (!this.c || !this.man) return; const c = this.c, w = s.scene || {}, k = Math.abs(s.v || 0), e = this.env, P = this.pose, B = this.bus, N = this.next; this.t += dt; const t = this.t;
    // where the ears are: the camera when given, else x, z, a
    const m = w.eye?.matrixWorld?.elements; if (m) { P.x = m[12]; P.z = m[14]; const l = Math.hypot(m[8], m[10]) || 1; P.fx = -m[8] / l; P.fz = -m[10] / l; } else if (w.x !== undefined) { P.x = w.x; P.z = w.z; P.fx = Math.sin(w.a || 0); P.fz = Math.cos(w.a || 0); } P.h = 1.6;
    const H = w.hour, hr = typeof H === 'number' ? H : H ? H.clock ?? HOUR[H.id || H] ?? 13 : 13, high = Math.max(0, w.h || 0), up = s.fly ? near(high, 60, 420) : 1, night = hr > 21.5 || hr < 5.5 ? 1 : hr > 20 ? (hr - 20) / 1.5 : hr < 7 ? (7 - hr) / 1.5 : 0, day = 1 - night, riding = !s.fly;
    if (this.talk) for (const e of this.talk) this.put(e.p, e.who.x, e.y, e.who.z, c.currentTime);
    this.hour = hr; if (t >= N.look) { N.look = t + .5; this.look(w); }

    // — city beds: weights by place and hour, evened so the sum stays about as loud —
    const b = this.want, cls = e.cls, big = cls <= 3 ? 1 : cls === 4 ? .6 : cls <= 6 ? .2 : 0, flow = clamp((e.moving || 0) / 7), lone = clamp(1 - e.built * 1.6), rv = clamp(w.river ?? s.river ?? 0);
    b.avenue = day * clamp(big * .75 + flow * .3) * (1 - lone * .5); b.quarter = day * clamp(1 - big) * (.25 + .6 * e.built) * .8; b.night = night * (.35 + .5 * big) * (1 - lone * .4); b.yard = day * (1 - big) * clamp(e.built * .7 + .15) * (1 - e.trees * .4) * .55; b.park = day * e.trees * (1 - big * .6) * .75;
    b.crickets = night * clamp(.15 + e.trees * .7 + lone * .4) * (1 - big * .7) * .5; b.hills = lone * .4 + (s.fly ? clamp(high / 500) * .5 : 0); b.river = rv * .6; const cafe = e.best?.cafe; b.cafe = cafe && hr > 9 ? near(cafe.d, 8, 60) * .6 : 0; b.murmur = clamp((e.people || 0) / 16) * (.12 + .2 * day) * (1 - b.cafe);
    let sum = .25; for (const n of BEDS) sum += b[n] * b[n]; const lev = Math.min(1.25, .62 / Math.sqrt(sum)); for (const n of BEDS) this.loop('b' + n, n, B.bed, b[n] * lev * (n === 'hills' ? 1 : up) * (s.fly ? .8 : 1), 1, .9);

    // — the bike —
    const roll = riding && !s.air ? 1 : 0, cob = +(s.cobbles ?? w.cobbles ?? e.cob ?? 0), r = s.rough ? 1 : 0, g = roll * clamp(k / 7); const pr = clamp(.62 + k * .055, .6, 1.45);
    this.loop('asphalt', 'asphalt', B.bike, g * .3 * (1 - r) * (1 - cob * .8), pr); this.loop('cobbles', 'cobbles', B.bike, g * .5 * cob * (1 - r), pr); this.loop('gravel', 'gravel', B.bike, g * .42 * r, pr);
    this.loop('rush', 'rush', B.bike, s.fly ? .1 : Math.min(.55, k * k * .0032), clamp(.75 + k * .035, .75, 1.4), .25); this.loop('skid', 'skid', B.bike, roll * clamp(s.skid || 0) * clamp(k / 3) * .4, .92 + k * .012, .03);
    this.hum(s.motor && !s.fly, k, s.gas || 0); const pedal = s.gas > 0 && k > .4 && roll && !s.motor ? 1 : 0; this.loop('chain', 'chain', B.bike, pedal * (.07 + .012 * Math.min(k, 8)), clamp(.6 + k * .07, .6, 1.3), .08);
    const f = !pedal && riding && k > .7 && !s.motor ? k * 6.4 : 0, F = [[14, 'free1'], [30, 'free2'], [58, 'free3']]; for (let i = 0; i < 3; i++) { const v = f && (i === 0 ? f < 21 : i === 1 ? f >= 21 && f < 42 : f >= 42) ? .2 : 0; this.loop(F[i][1], F[i][1], B.bike, v, f ? clamp(f / F[i][0], .5, 1.5) : 1, .05); }
    if ((s.brake || 0) > .5 && k > 4 && !this.braked) { this.braked = 1; if (this.R() < .45) this.brake(k / 12); } if (!s.brake) this.braked = 0;

    this.music?.update(dt, night, high); this.traffic(dt, w.cars, up, k, hr, night); this.life(dt, w, hr, night, up, k);
  }

  // The electric bike: three soft tones that rise with the wheels, a little louder when pulling. Made only when that bike is ridden, let go when it is left
  hum(on, k, gas) {
    const c = this.c, t = c.currentTime; let m = this.mot; if (!on) { if (m) { this.mot = null; m.g.gain.setTargetAtTime(0, t, .08); for (const o of m.o) o.stop(t + .6); setTimeout(() => m.g.disconnect(), 900); } return; }
    if (!m) { const g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .5; f.connect(g); g.connect(this.bus.bike); g.gain.value = 0; m = this.mot = { g, f, o: [['triangle', .55], ['sine', .32], ['sawtooth', .07]].map(([type, v]) => { const o = c.createOscillator(), a = c.createGain(); o.type = type; a.gain.value = v; o.connect(a); a.connect(f); o.start(); return o; }) }; }
    const w = 62 + k * 13; [1, 2.01, 5.98].forEach((r, i) => m.o[i].frequency.setTargetAtTime(w * r, t, .07)); m.f.frequency.setTargetAtTime(320 + k * 55 + gas * 350, t, .1); m.g.gain.setTargetAtTime(clamp(k / 2.5 + gas * .3) * (.045 + .075 * gas), t, .12);
  }

  /* ---------- traffic: the six nearest cars get a voice ---------- */
  traffic(dt, L, up, k, hr, night) {
    const P = this.pose, V = this.cars, c = this.c, now = c.currentTime, t = this.t, N = this.next; if (!this.v6) { if (!this.buf.car1) return; this.v6 = Array.from({ length: 6 }, (_, i) => { const p = this.panner(4.5), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.Q.value = .3; g.gain.value = 0; g.connect(f); f.connect(p); p.connect(this.bus.world); return { i, p, f, g, c: null, o: 0, d: 0, vr: 0, v: 0, on: 0, k: 0 }; }); }
    // pick: a car keeps its voice until another is clearly nearer
    if ((this.pt = (this.pt || 0) - dt) < 0) {
      this.pt = .25; const Q = []; for (const q of L || []) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < 130) Q.push([d - (this.v6.some(v => v.c === q) ? 8 : 0), q]); } Q.sort((a, b) => a[0] - b[0]); const best = Q.slice(0, 6).map(q => q[1]);
      // snapshots instead of live objects: follow the one that is where ours should be by now
      for (const v of this.v6) if (v.c && !best.includes(v.c)) { const same = (L || []).includes(v.c) ? null : best.find(q => Math.hypot(q.x - v.x, q.z - v.z) < 3 + v.v * .4 && !this.v6.some(u => u.c === q)); if (same) v.c = same; else { v.c = null; v.g.gain.setTargetAtTime(0, now, .12); v.free = t + .5; } }
      for (const q of best) if (!this.v6.some(v => v.c === q)) { const v = this.v6.find(v => !v.c && !(v.free > t)); if (!v) break; v.c = q; v.d = Math.hypot(q.x - P.x, q.z - P.z); v.vr = 0; v.v = q.v; v.k = q.k; v.o = this.hidden(q.x, q.z); v.f.frequency.value = this.dull(v.d, v.o); this.put(v.p, q.x, .7, q.z); v.g.gain.setTargetAtTime(1, now, .3); for (const h of ['d', 'i']) { const n = this.L[h + v.i]; if (n) { n.s.stop(); n.g.disconnect(); delete this.L[h + v.i]; } } }
      V.length = 0; for (const v of this.v6) if (v.c) V.push(v); V.sort((a, b) => a.d - b.d); const v = this.v6[this.oi = ((this.oi || 0) + 1) % 6]; if (v.c) v.o += (this.hidden(v.c.x, v.c.z) - v.o) * .8;
    }
    let still = 0;
    for (const v of this.v6) {
      if (!v.c) { this.loop('d' + v.i, '', v.g, 0); this.loop('i' + v.i, '', v.g, 0); continue; } const q = v.c, d = Math.hypot(q.x - P.x, q.z - P.z), vr = clamp((d - v.d) / Math.max(dt, .004), -45, 45), h = HEAVY(q.k), di = DIESEL(q.k); v.vr += (vr - v.vr) * Math.min(1, dt * 7); v.d = d; v.x = q.x; v.z = q.z; const was = v.v; v.v = q.v; if (q.v < .6) still++;
      const dop = clamp(C340 / (C340 + v.vr), .86, 1.16), tn = this.tune(q), sp = clamp(q.v / 13, 0, 1.3), pull = clamp((q.v - was) / Math.max(dt, .004) / 2.5); v.pull = (v.pull || 0) + (pull - (v.pull || 0)) * Math.min(1, dt * 3);
      this.put(v.p, q.x, .7, q.z, now); v.f.frequency.setTargetAtTime(this.dull(d, v.o), now, .15);
      this.loop('d' + v.i, h || di ? 'car1' : (q.seed ?? .4) < .5 ? 'car2' : 'car3', v.g, clamp(q.v / 2) * (.16 + .75 * sp) * (h ? 1.35 : 1) * up, dop * tn * (.72 + sp * .42) * (h ? .8 : 1), .1);
      this.loop('i' + v.i, h ? 'bus' : di ? 'diesel' : 'idle', v.g, q.k === 0 ? 0 : (h ? .75 : di ? .55 : .3) * (1 + v.pull * .6) * (1 - .35 * sp) * up, dop * tn * (1 + sp * .75 + v.pull * .35), .12);
      // a bus settles with a sigh, a marshrutka slides its door
      if (was > 1.2) v.roll = 1; if (v.roll && q.v < .35) { v.roll = 0; if (d < 60 && t > N.stop && up > .5) { N.stop = t + 4; if (q.k === 13) { this.one(this.pick(['hiss1', 'hiss2']), .4, { x: q.x, z: q.z, ref: 6 }); if (this.R() < .5) this.one('busstop', .3, { x: q.x, z: q.z, ref: 6 }); } else if (q.k === 11 && this.R() < .6) { this.one('door', .6, { x: q.x, z: q.z, at: .9 }); this.one('door', .7, { x: q.x, z: q.z, at: 5.5, rate: 1.06 }); } else if (q.k === 12) this.one('hiss2', .3, { x: q.x, z: q.z }); } }
    }
    // Tbilisi talks with its horn: a short hello most of the time, a long one when the queue stands
    if (t > N.honk && L?.length && up > .3) { const n = this.env.near || 0, R = this.R; N.honk = t + (3 + R() * 16) * (1 + night * 2.5) / (.35 + Math.min(n, 14) / 9 + still * .12); const Q = L.filter(q => { const d = Math.hypot(q.x - P.x, q.z - P.z); return d > 12 && d < 150; }); if (Q.length && n > 1) { const q = this.pick(Q), jam = q.v < .8 && still > 2, a = jam && R() < .45 ? ['honk1', 'honk2', 'honk3'] : ['horn1', 'horn2', 'horn2', 'horn3', 'horn4']; this.one(this.pick(a), jam ? .5 : .42, { x: q.x, z: q.z, ref: 7, rate: this.tune(q) * (HEAVY(q.k) ? .72 : 1) }); if (jam && R() < .4) { const p = this.pick(Q); this.one('horn4', .4, { x: p.x, z: p.z, ref: 7, rate: this.tune(p) * 1.05, at: .5 + R() }); } } }
  }

  /* ---------- people, animals, bells, water ---------- */
  life(dt, w, hr, night, up, k) {
    const e = this.env, P = this.pose, t = this.t, N = this.next, R = this.R, B = this.bus, now = this.c.currentTime, F = e.best || {};
    // steps: people.js counts each walker's stride in ph; without it, they walk at 1.9 steps a second
    if (up > .9 && k < 9) if (Array.isArray(w.people)) { let n = 0; for (const q of w.people) { const dx = q.x - P.x, dz = q.z - P.z, d = dx * dx + dz * dz; if (d > 196) continue; if (++n > 5) break; const S = this.steps ||= new WeakMap(), ph = q.ph !== undefined ? Math.floor(q.ph / Math.PI) : Math.floor(t * 1.9 + q.x); if (S.has(q) && S.get(q) !== ph && Math.abs(q.v ?? 1) > .2 && t > N.step) { N.step = t + .06; this.one('step' + (1 + (R() * 4 | 0)), .32, { x: q.x, z: q.z, y: 0, ref: 2.2, rate: .88 + R() * .24 }); } S.set(q, ph); } }
      else if (e.close && t > N.step) { N.step = t + .5 + R() * .06; this.one('step' + (1 + (R() * 4 | 0)), .25, { ...(this.sp = R() < .1 || !this.sp ? this.around(3, 9) : this.sp), y: 0, ref: 2.2, rate: .9 + R() * .2 }); }
    if (t > N.dog) { N.dog = t + 14 + R() * 40 * (1 - night * .5); if (up > .4 && e.cls > 3) this.one(this.pick(['dog1', 'dog2', 'dog3']), .55, { ...this.around(70, 170), ref: 14, rate: .85 + R() * .25 }); }
    if (t > N.bird) { N.bird = t + 12 + R() * 30; if (up > .4) { if (hr > 6 && hr < 21 && e.built > .3) this.one('swifts', .3, { ...this.around(20, 60), y: 25, ref: 14, rate: .95 + R() * .1 }); else if (night && e.trees > .2) { const p = this.around(30, 80); for (let i = 0; i < 3; i++) this.one('owl', .3, { ...p, y: 9, ref: 12, at: i * 4.1 }); } } }
    // pigeons go up in front of a fast bike, on squares and under trees
    if (t > N.wings) { N.wings = t + 9 + R() * 22; if (!night && up > .9 && k > 2.5 && e.cls > 3 && (e.people > 3 || e.trees > .3)) { const d = 6 + R() * 8, a = (R() - .5) * 1.6, x = P.fx * Math.cos(a) - P.fz * Math.sin(a), z = P.fz * Math.cos(a) + P.fx * Math.sin(a); this.wings(P.x + x * d, P.z + z * d); } }
    // bells: on coming near, then every few minutes of the day
    const ch = F.church; if (ch && up > .3 && hr > 6 && hr < 21 && t > N.bells && ch.d < (ch.id === 'sameba' ? 420 : 170) && t - (ch.rung ?? -999) > 260 && this.buf.zari1) { ch.rung = t; N.bells = t + 75; if (ch.x !== undefined) this.peal(ch.id === 'sameba' ? .95 : .6, ch, ch.id === 'sameba'); else this.peal(.5 * near(ch.d, 20, 400), null, ch.id === 'sameba'); }
    // standing sources: one voice each for the nearest fountain and the nearest rope station
    for (const [key, n, v, ref, far] of [['fountain', 'fountain', .55, 5, 90], ['cable', 'cable', .45, 9, 140]]) { const p = F[key], q = this['s_' + key], on = p && p.d < far ? 1 : 0; if (on && !q && this.buf[n]) { const pn = this.panner(ref), f = this.c.createBiquadFilter(); f.type = 'lowpass'; f.connect(pn); pn.connect(B.world); this['s_' + key] = { p: pn, f }; } const o = this['s_' + key]; if (!o) continue; if (on) { if (p.x !== undefined) this.put(o.p, p.x, 1, p.z, now); else o.p.positionX && (o.p.positionZ.value = -p.d); if ((o.n = (o.n || 0) - 1) < 0) { o.n = 25; o.f.frequency.setTargetAtTime(this.dull(p.d, p.x === undefined ? 0 : this.hidden(p.x, p.z)), now, .3); } } this.loop('s' + key, n, o.f, on * v * near(p?.d ?? 999, far * .5, far) * up, 1, .4); }
  }
}
