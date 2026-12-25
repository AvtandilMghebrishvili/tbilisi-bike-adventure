import * as T from '../lib/three.module.js';
/* The picture of the land from above, 4096 pixels wide. A small one stands for it while the cover is up; the sixteen sharp pieces (tools/above_split.py)
   come after it, nearest first, and melt into the big one a little at a time. Everybody holds the same texture from the start, so nothing has to be swapped. */
const N = 4;
export class Above {
  constructor(first, w, h) {
    const t = this.rt = new T.WebGLRenderTarget(w, h, { depthBuffer: false, colorSpace: T.SRGBColorSpace, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 8 }); this.texture = t.texture;
    this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(0, 1, 1, 0, -1, 1); this.geo = new T.PlaneGeometry(1, 1).translate(.5, .5, 0); this.live = []; this.first = first;
  }
  piece(t, x, y, s, o) { const m = new T.Mesh(this.geo, new T.MeshBasicMaterial({ map: t, opacity: o, transparent: o < 1, toneMapped: false, fog: false, depthTest: false, depthWrite: false })); m.position.set(x, y, 0); m.scale.set(s, s, 1); m.frustumCulled = false; this.scene.add(m); return m; }
  draw(R) { const old = R.getRenderTarget(); R.setRenderTarget(this.rt); R.render(this.scene, this.cam); R.setRenderTarget(old); }
  done(m) { this.scene.remove(m); m.material.map.dispose(); m.material.dispose(); }
  // Before the first picture
  start(R) { const m = this.piece(this.first, 0, 0, 1, 1); this.draw(R); this.done(m); this.first = null; }
  // u, v: where the eye is, 0…1 from the north-west corner. Two at a time.
  async sharpen(u, v) {
    const q = [...Array(N * N).keys()].sort((a, b) => { const d = k => Math.hypot((k % N + .5) / N - u, ((k / N | 0) + .5) / N - v); return d(a) - d(b); }), L = new T.TextureLoader();
    const one = async () => { for (let k; (k = q.shift()) !== undefined;) try { const i = k % N, j = k / N | 0, t = await L.loadAsync(`data/above-${j}${i}.webp`); t.colorSpace = T.SRGBColorSpace; const m = this.piece(t, i / N, 1 - (j + 1) / N, 1 / N, .16); m.visible = false; this.live.push({ m, n: 0 }); } catch { /* the soft picture stays there */ } }; await Promise.all([one(), one()]);
  }
  // One coat of each piece that has come, every second frame; after sixteen it covers
  step(R) { if (!this.live.length || (this.c = !this.c)) return; const L = this.live.slice(0, 2); for (const p of L) { p.m.visible = true; if (++p.n > 15) p.m.material.opacity = 1; } this.draw(R); for (const p of L) if (p.n > 15) { this.done(p.m); this.live.splice(this.live.indexOf(p), 1); } }
}
