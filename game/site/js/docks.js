// Rows of city bikes at every W.docks point near the eye. The models come from bike.js; this file places, frees and collides them.
import * as T from '../lib/three.module.js';
import { W, rand } from './world.js';
import { dock } from './bike.js';
const GAP = .76, NEAR = 150, FAR = 190;
export class Docks {
  constructor(scene, green) { this.green = green; this.group = new T.Group(); this.group.name = 'docks'; this.group.userData.rings = 3; scene.add(this.group); this.live = new Map(); this.t = -9; }
  make(d, i) {
    const R = rand(i * 7919 + 13), n = Math.max(3, Math.min(d.real ? 9 : 6, 4 + (R() * 6 | 0), d.e.L * .6 / GAP | 0)), skip = []; for (let k = 0; k < n; k++) if (R() < .3) skip.push(k); if (skip.length === n) skip.pop();
    const sx = Math.sin(d.a), sz = Math.cos(d.a), ox = -sz * d.side, oz = sx * d.side, x = d.x + ox * .1, z = d.z + oz * .1, th = Math.atan2(ox, oz), g = dock(n, { skip }), hw = n * GAP / 2;
    // the row's own x axis on the ground, tilted with the pavement
    const rx = Math.cos(th), rz = -Math.sin(th), y0 = W.h(x - rx * hw, z - rz * hw), y1 = W.h(x + rx * hw, z + rz * hw); g.position.set(x, (y0 + y1) / 2, z); g.rotation.set(0, th, Math.atan2(y1 - y0, 2 * hw), 'YXZ'); this.group.add(g);
    const pts = []; for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * GAP, px = x + rx * u, pz = z + rz * u; pts.push([px + ox * 1.06, pz + oz * 1.06, .12]); if (!skip.includes(k)) pts.push([px - ox * .5, pz - oz * .5, .22], [px + ox * .3, pz + oz * .3, .22]); }
    // flowers at the ends of most rows, one kind to a row (one call)
    let plants = null; const F = rand(i * 131 + 5); if (this.green?.put && F() < .7) { const kind = ['mumpot', 'mumpot', 'geranium', 'boxball'][F() * 4 | 0], L = []; for (const e of [-1, 1]) for (const k of [0, 1]) if (F() < (k ? .55 : .9)) { const u = e * (hw + .38 + k * .72), v = .55 + F() * .2; const px = x + rx * u + ox * v, pz = z + rz * u + oz * v; L.push([px, W.h(px, pz), pz, F() * 6, 1 + F() * .25]); pts.push([px, pz, .24]); } plants = this.green.put(this.group, kind, L); }
    return { g, pts, x, z, plants };
  }
  update(t, eye, high = 0) {
    if (Math.abs(t - this.t) < .4 || high > 260) return; this.t = t; let made = 0;
    W.docks.forEach((d, i) => { const l = Math.hypot(d.x - eye.x, d.z - eye.z), q = this.live.get(i); if (q && l > FAR) { this.group.remove(q.g); if (q.plants) { this.group.remove(q.plants); q.plants.dispose(); } q.g.traverse(o => o.isInstancedMesh && o.dispose()); this.live.delete(i); } else if (!q && l < NEAR && !made++) this.live.set(i, this.make(d, i)); });
    if (made > 1) this.t = -9;
  }
  // Things a wheel can hit near x, z
  *near(x, z) { for (const q of this.live.values()) if (Math.abs(q.x - x) < 9 && Math.abs(q.z - z) < 9) yield* q.pts; }
}
