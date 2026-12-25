// Shaders get ready before anything is drawn with them. The first public build made some eighty of them inside its first picture; Direct3D 11 wants up to several
// seconds for one, the browser's graphics process stood still for longer than its watchdog allows, and the picture was lost. Now, while a picture is drawn:
//   - at most a few new programs are started (P.limit), and what is not compiled yet is left out instead of waited for (two marked places in lib/three.module.js);
//   - only so many megabytes of new geometry go to the card (P.fits).
// Between pictures step() works through everything in the scene that nobody has seen yet, hidden things too, so that it is there when it is wanted.
import * as T from '../lib/three.module.js';
const ROOM = 24e6; let BUSY = Math.max(3, Math.min(6, (globalThis.navigator?.hardwareConcurrency || 6) / 2 | 0));
const weigh = g => { let n = g.index?.array?.byteLength || 0; for (const k in g.attributes) { const a = g.attributes[k]; n += (a.data || a).array?.byteLength || 0; } return n; };
const soft3d = R => { try { const g = R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|basic render/i.test(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { return false; } }; // no graphics card: every picture is dear, so everything at once
const kind = o => (o.isInstancedMesh ? 1 : 0) + (o.instanceColor ? 2 : 0) + (o.receiveShadow ? 4 : 0) + (o.geometry?.attributes.color ? 8 : 0) + (o.geometry?.attributes.tangent ? 16 : 0) + (o.isPoints ? 32 : 0) + (o.isLine ? 64 : 0) + (o.isSkinnedMesh ? 128 : 0);
export class Warm {
  constructor(R, scene, cam, sky, soft) {
    Object.assign(this, { R, scene, cam, sky, soft }); this.list = []; this.seen = new WeakMap(); this.met = new WeakSet(); this.n = 0; this.pend = []; this.count = 0; this.stale = false; this.fresh = 2; this.first = -1e9;
    this.blind = !R.extensions.has('KHR_parallel_shader_compile'); // Firefox: a program is made while the page stands still, so all of them belong behind the cover
    const me = this; this.P = { limit: 1e9, held: 0, room: ROOM, slow: soft3d(R), fits(g) { if (me.met.has(g)) return true; if (this.room <= 0) { this.held++; return false; } me.met.add(g); this.room -= weigh(g); return true; } };
    this.one = { o: null, traverse(f) { f(this.o); }, traverseVisible() { } };
  }
  // programs still being compiled; every new one is also held for good: tiles come and go, and a program nobody uses for a moment would have to be made again
  busy() { const L = this.R.info.programs; for (const p of L) if (!p.kept) { p.kept = true; p.usedTimes++; this.pend.push(p); } if (this.pend.length) this.pend = this.pend.filter(p => !p.isReady()); return this.pend.length; }
  begin() { const P = this.P; P.limit = P.slow ? 1e9 : this.R.info.programs.length + Math.min(this.fresh, Math.max(0, BUSY - this.busy())); P.held = 0; P.room = ROOM; this.R.patient = P; }
  end() { this.R.patient = null; if (this.P.held) this.stale = true; if (this.stale && (!this.P.held || ++this.n % 15 === 0)) { this.stale = this.P.held > 0; for (const c of this.sky.c) c.age = 1e9; } /* far shadows are drawn seldom: once more, now that all throw theirs */ }
  add(root, scene = this.scene, cam = this.cam, out = null) {
    root.traverse(o => { if (!o.material || !(o.isMesh || o.isPoints || o.isLine)) return; const k = kind(o); for (const m of [o.material].flat()) { let s = this.seen.get(m); if (!s) this.seen.set(m, s = new Set()); if (s.has(k)) continue; s.add(k);
      if (this.soft() && m.alphaTest > 0 && !m.transparent && !m.alphaToCoverage) { m.alphaToCoverage = true; m.needsUpdate = true; } /* post.js would ask for it later, and that is another program */
      const e = { o, m, scene, cam }; if (out) out.push(e); else this.list.push(e); } }); return out;
  }
  make({ o, m, scene, cam }) {
    if (o.material !== m && ![o.material].flat().includes(m)) return null; const R = this.R, own = this.scene === scene; this.one.o = o;
    if (own) scene.traverseVisible = f => { f(this.sky.light); f(this.sky.hemi); }; // three.js looks through the whole city for lamps otherwise
    try { R.compile(this.one, cam, scene); } catch (e) { console.warn('warm', e.message); } finally { if (own) delete scene.traverseVisible; this.one.o = null; } return R.properties.get(m).currentProgram;
  }
  // The passes that make the final picture come first: they are drawn last, and would find every place in the queue taken
  async lead(passes, breath, over) { this.fresh = BUSY; for (const f of passes) { while (this.busy() >= BUSY && !over()) await breath(); if (over()) return; f(); } while (this.busy() && !over()) await breath(); }
  // After the card fell over once: one program at a time
  static gently() { BUSY = 1; }
  // Everything that is in the list, now, for as long as there is time
  async drain(breath, over) { let n = 0; while (this.list.length && !over()) { this.make(this.list.shift()); if (++n % 2 === 0) await breath(); } return n; }
  // Between two pictures: a look round now and then, and one new program at most
  step(calm) { if (this.blind && !calm) return; if (performance.now() - this.first < 150) return; /* a tile is waiting: its turn */ if (++this.count % 80 === 1) this.add(this.scene); const n = this.R.info.programs.length, t = performance.now(); while (this.list.length && this.R.info.programs.length === n && performance.now() - t < 2) { if (this.busy() >= BUSY) return; this.make(this.list.shift()); } }
  // For one group that is about to be shown: hand back a generator that ends when all of it can be drawn
  *group(g, most = 12000) { const L = this.add(g, this.scene, this.cam, []), W = [], t0 = performance.now(); for (const e of L) { while (this.busy() >= BUSY && performance.now() - t0 < most) { this.first = performance.now(); yield 'wait'; } const n = this.R.info.programs.length, p = this.make(e); if (p) W.push(p); if (this.R.info.programs.length > n) yield 'wait'; } while (W.some(p => !p.isReady()) && performance.now() - t0 < most) yield 'wait'; }
}
