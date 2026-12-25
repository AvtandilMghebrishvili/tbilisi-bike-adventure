// What passers-by say. Recorded Georgian lines (snd/v-*.mp3, snd/voices.json, made by tools/voices_build.py) given to the people of people.js:
// remarks to the rider (bumped, brushed past, skidded beside, rung at, stopped next to) and quiet talk among themselves. Notes: notes/sound.md
const BY = { tan_w: 'W', bebo: 'W', stout_w: 'W', cap_m: 'M', frock_m: 'M', suit_m: 'M', field_m: 'M', sweeper: 'M', boy: 'c', girl: 'c' }, TALK = ['talk_a', 'talk_b', 'talk_c'];
// Older people have few recordings of their own: they borrow the younger ones', a shade deeper
const BORROW = { M: ['m', .91], W: ['w', .93] }, KID = 1.12;

export class Voices {
  constructor({ sound, people, lang = () => 'ka', box }) { Object.assign(this, { sound, people, lang, box, t: 0, lines: null, hush: 0, greetT: 0, chatT: 3, later: [], runs: [], fast: 0, still: 0, R: Math.random, log: [], said: [] }); sound.ready.then(() => this.load()); }
  async load() { try { const L = await (await fetch(this.sound.base + 'voices.json')).json(); for (const q of L) q.last = -999; this.lines = L; await this.sound.need('v-react'); } catch (e) { console.warn('without voices', e.message); } }
  // Everybody keeps one voice: kind, age and a pitch of his own
  who(c) { return c.vo ||= { v: BY[c.K.id] || (/_w$/.test(c.K.id) ? 'w' : 'm'), rate: .965 + this.R() * .075 }; }
  /** a line for this mouth and occasion: never one heard lately, by its words, whoever said it */
  take(c, use, odd) {
    const v = this.who(c).v, b = BORROW[v], hr = this.sound.hour, ok = this.lines.filter(q => (q.u.includes(use) || use === 'g' && hr < 11.5 && hr > 5 && q.u.includes('G')) && q.u.includes('o') === !!odd && (q.v === v || b && q.v === b[0] || v === 'c' && q.u.includes('k'))); if (!ok.length) return null;
    const heard = this.heard ||= [], free = ok.filter(q => !heard.includes(q.ka || q.a) && this.t - q.last > (use === 't' || use === 'p' ? 150 : 28)); if (!free.length && (use === 't' || use === 'p')) return null; // rather silence than the same talk again
    const L = free.length ? free : ok.sort((a, b) => a.last - b.last).slice(0, 1), q = L[this.R() * L.length | 0]; for (const p of this.lines) if (p === q || q.ka && p.ka === q.ka) p.last = this.t; heard.push(q.ka || q.a); if (heard.length > 7) heard.shift(); return q;
  }
  speak(c, q, vol, ref, at = 0) { const w = this.who(c), k = q.v === w.v ? 1 : w.v === 'c' ? KID : BORROW[w.v]?.[1] || 1, r = w.rate * k; return this.sound.say(q, c, vol, { ref, rate: r, at, y: 1.5 * (c.h || 1) * (c.K.small ? .75 : 1) }) || q.d / r + at; }
  /** c answers the rider. why: b n s r g */
  react(c, why, first) {
    const t = this.t; if (!this.lines || t < (first ? this.hush - 1.2 : this.hush) || t < (c.mum || 0)) return false; const q = this.take(c, why); if (!q) return false; let at = 0;
    this.sound.quiet(c); this.runs = this.runs.filter(r => !r.m.includes(c)); // he drops what he was talking about
    if (why === 'b' || why === 'n' && this.R() < .4) { const o = this.R() < .45 && this.take(c, why, true); if (o) { this.speak(c, o, .8, 3.2); at = Math.min(.6, o.d * .8); } }
    const d = this.speak(c, q, why === 'g' ? .8 : 1, 3.2, at); c.mum = t + d + 5; this.hush = t + d + (why === 'b' ? .5 : 1.1); c.speak = d + .35; c.says = TALK[this.R() * 3 | 0]; if ((why === 'b' || why === 's') && c.K.rows.startle && c.mode !== 'sit') c.fear = c.K.rows.startle.dur; else if (why === 'g') { c.greet = 0; c.wave = 0; }
    this.show(c, q, d); this.log.push([+t.toFixed(1), why, c.K.id, q.ka]); if (this.log.length > 60) this.log.shift();
    // somebody beside him has a word to add, or laughs
    if (why !== 'g' && this.R() < (why === 'b' ? .45 : .2)) { const p = this.other(c, 8); if (p) this.later.push({ t: t + d + .25, f: () => { const l = this.R() < .4 && this.lines.filter(x => x.u === 'lo' && x.v === this.who(p).v.toLowerCase()); if (l?.length) this.speak(p, l[this.R() * l.length | 0], .6, 3); else this.react(p, 'n', true); } }); } return true;
  }
  other(c, far) { let b = null, bd = far; for (const p of this.people.list) { const d = Math.hypot(p.x - c.x, p.z - c.z); if (p !== c && d < bd && this.who(p).v !== 'c') { bd = d; b = p; } } return b; }
  /** the bell: a greeting for one who rings politely, a grumble for one who rings and rings, or comes fast. n: rings in a row */
  ring(n = 1) { const m = this.me; if (!m || !this.lines) return; let b = null, bd = 13; for (const c of this.people.list) { const dx = c.x - m.x, dz = c.z - m.z, d = Math.hypot(dx, dz) + (dx * Math.sin(m.a) + dz * Math.cos(m.a) < 0 ? 5 : 0); if (d < bd && this.t > (c.mum || 0)) { bd = d; b = c; } } if (b) { const why = n > 3 || Math.abs(m.v) > 5 && bd < 6 ? 'r' : 'g'; this.later.push({ t: this.t + .45, f: () => this.react(b, why) }); } }

  update(dt, me, { skid = 0, high = 0 } = {}) {
    this.me = me; const t = this.t += dt; if (!this.lines) return; for (let i = this.later.length - 1; i >= 0; i--) if (this.later[i].t <= t) this.later.splice(i, 1)[0].f();
    const v = Math.abs(me.v), L = this.people.list; this.fast = Math.max(v, this.fast - dt * 9); this.still = me.on && v < .4 ? this.still + dt : 0; // fast: how fast he was a moment ago, for a bump has stopped him
    if (me.on) for (const c of L) {
      const dx = c.x - me.x, dz = c.z - me.z; if (dx > 5 || dx < -5 || dz > 5 || dz < -5) continue; const d = Math.hypot(dx, dz);
      if (d < .66 && this.fast > 1.1) { if (!(c.hitT > t - 3)) { c.hitT = t; this.react(c, 'b', true); } }
      else if (d < 1.6 && v > 3.2) { if (!(c.nearT > t - 6)) { c.nearT = t; if (this.R() < .5 + v * .05) this.react(c, 'n'); } }
      else if (d < 4.6 && skid > .35 && v > 2) { if (!(this.skidT > t - 3)) { this.skidT = t; if (this.R() < .8) this.react(c, 's'); } }
      else if (d < 2.9 && this.still > 1.6 && t > this.greetT && !(c.metT > t - 90)) { c.metT = t; if (this.react(c, 'g')) this.greetT = t + 14; }
    }
    this.chat(high);
  }
  /* ---------- talk among themselves ---------- */
  chat(high) {
    const t = this.t, m = this.me, R = this.R, L = this.people.list, hr = this.sound.hour, night = hr > 21 || hr < 7 ? 1 : 0; if (!m.on || high > 25) { this.runs.length = 0; return; }
    for (let i = this.runs.length - 1; i >= 0; i--) { const r = this.runs[i]; if (t < r.t) continue; const c = r.m[r.i % r.m.length]; if (!r.left || Math.hypot(c.x - m.x, c.z - m.z) > 24 || r.m.some(q => q.fear > 0 || q.speak > 0)) { this.runs.splice(i, 1); continue; } const q = this.take(c, r.use); r.i += 1 + (r.m.length > 2 ? R() * 2 | 0 : 0); r.left--; if (!q) { r.t = t; continue; }
      const d = this.speak(c, q, .56 - night * .14, 2.4); r.t = t + d + .25 + R() * .9; if (c.g) { c.g.t = d + 1.2; for (const p of c.g.m) p.want = p === c ? TALK[R() * 3 | 0] : 'idle_listen'; } this.log.push([+t.toFixed(1), r.use, c.K.id, q.ka]); if (this.log.length > 60) this.log.shift(); }
    if (t < this.chatT || t < this.hush) return; this.chatT = t + (1.5 + R() * 4) * (night ? 3 : 1); if (this.runs.length >= (night ? 1 : 2)) return;
    const Q = []; for (const c of L) { if (Math.hypot(c.x - m.x, c.z - m.z) > 15 || t < (c.mum || 0) || c.K.work || this.runs.some(r => r.m.includes(c))) continue; const g = c.g?.m || (c.mode === 'sit' && c.spot ? L.filter(p => p.spot === c.spot) : c.mate ? [c, c.mate] : null); if (g && g.length > 1) Q.push([g, 't']); else if (/phone/.test(c.clip) && R() < .5) Q.push([[c], 'p']); }
    if (!Q.length) return; const [g, use] = Q[R() * Q.length | 0]; for (const c of g) for (const n of this.need(c)) this.sound.need(n); this.runs.push({ m: [...g], use, i: R() * g.length | 0, left: use === 'p' ? 1 + (R() * 2 | 0) : 2 + (R() * 3 | 0), t });
  }
  need(c) { const v = this.who(c).v; return v === 'm' || v === 'M' ? ['v-men'] : ['v-women']; }
  /* ---------- the words over the head ---------- */
  show(c, q, d) { if (!this.box || !q.ka) return; let s = this.said.find(s => s.c === c) || this.said.find(s => !s.c); if (!s) { if (this.said.length > 2) return; const el = document.createElement('div'); el.className = 'said'; el.hidden = true; this.box.append(el); this.said.push(s = { el }); } s.c = c; s.end = this.t + Math.max(1.6, d + .5); s.el.textContent = q.ka; if (this.lang() === 'en') { const e = document.createElement('small'); e.textContent = q.en; s.el.append(e); } }
  /** once a frame: p = a vector to work in */
  place(cam, p, on) {
    for (const s of this.said) { if (!s.c) continue; let ok = on && this.t < s.end; if (this.t >= s.end) { s.c = null; s.el.hidden = true; continue; } const c = s.c; p.set(c.x, (c.y || 0) + (c.K.small ? 1.35 : 1.78) * (c.h || 1) + (c.mode === 'sit' ? -.35 : .12), c.z); if (p.distanceTo(cam.position) > 16) ok = false; p.project(cam); if (p.z > 1) ok = false; if (s.el.hidden === ok) s.el.hidden = !ok; if (!ok) continue; const w = (s.el.offsetWidth || 160) / 2 + 8, x = Math.max(w, Math.min(innerWidth - w, (p.x + 1) / 2 * innerWidth)), y = Math.max(150, (1 - p.y) / 2 * innerHeight); s.el.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-100%)`; }
  }
}
