/* Music: a quiet radio (off until somebody turns it on) and the same three recordings heard from three corners of the town. The files are streamed, and only once wanted.
   Who recorded them: credits/music.json, tools/music_build.py */
const TRACKS = ['strings', 'choir', 'duduk'], CORNERS = [['strings', 712, 372], ['choir', 1185, -461], ['duduk', -965, -1105]], FAR = 85; // Meidan, the yard of Sameba, Rustaveli by the metro
export class Music {
  constructor(sound) { this.s = sound; this.c = sound.c; this.on = false; this.vol = .5; this.n = -1; this.live = {}; this.t = 0; document.addEventListener('visibilitychange', () => { this.away = document.hidden; if (this.away) this.hush(); else if (this.on) this.a?.play().catch(() => { }); }); }
  hush() { this.a?.pause(); for (const k in this.live) this.live[k].a.pause(); }
  element(n, to) { const a = new Audio(this.s.base + 'm-' + n + '.mp3'); a.preload = 'auto'; this.c.createMediaElementSource(a).connect(to); return a; }
  // The radio: straight to the ear, beside the city, never louder than it
  radio(on, vol = this.vol) {
    this.vol = vol; if (!this.g) { if (!on) return; this.g = this.c.createGain(); this.g.gain.value = 0; this.g.connect(this.s.out); } this.g.gain.setTargetAtTime(on ? vol * vol * .55 : 0, this.c.currentTime, .25); if (on === this.on) return; this.on = on; clearTimeout(this.off);
    if (!on) { this.off = setTimeout(() => this.a?.pause(), 1200); return; } if (this.a && !this.a.ended) this.a.play().catch(() => { }); else this.next();
  }
  next() { this.n = (this.n + 1) % TRACKS.length; (this.els ||= {}); const a = this.a = this.els[this.n] ||= this.element(TRACKS[this.n], this.g); a.currentTime = 0; a.onended = () => setTimeout(() => { if (this.on && this.a === a) this.next(); }, 2500); a.onerror = () => { a.onerror = null; if ((this.bad = (this.bad || 0) + 1) < 3) this.next(); }; if (!this.away) a.play().catch(() => { }); }
  // Twice a second: is one of the corners near? Nobody plays there at night, and nobody plays against the radio
  update(dt, night, high) {
    if ((this.t -= dt) > 0) return; this.t = .5; const S = this.s, P = S.pose, now = this.c.currentTime;
    for (const [n, x, z] of CORNERS) {
      const d = Math.hypot(x - P.x, z - P.z), want = d < FAR && !this.on && night < .5 && high < 40 && !this.away; let q = this.live[n]; if (!q) { if (!want) continue; const p = S.panner(6, true), f = this.c.createBiquadFilter(), g = this.c.createGain(); f.type = 'lowpass'; g.gain.value = 0; g.connect(f); f.connect(p); p.connect(S.bus.world); q = this.live[n] = { p, f, g, a: this.element(n, g), wait: 0 }; q.a.onended = () => { q.wait = 9; }; }
      if (q.a.ended && (q.wait -= .5) > 0) continue; q.g.gain.setTargetAtTime(want ? .8 * Math.min(1, (FAR - d) / 25) : 0, now, .5); if (want) { S.put(q.p, x, 1.2, z, now); q.f.frequency.setTargetAtTime(S.dull(d, S.hidden(x, z)), now, .3); if (q.a.paused) q.a.play().catch(() => { }); } else if (!q.a.paused && d > FAR + 15 || this.on || this.away) q.a.pause();
    }
  }
}
