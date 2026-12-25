// Lands on random points of the whole map and says what is wrong: node tools/land_test.mjs [n] [seed] [x,z …]
import { open } from './lib.mjs'; const n = +(process.argv[2] || 40), seed = +(process.argv[3] || 1);
const o = await open('?still&q=low', 320, 200), p = o.p; await p.waitForFunction(() => window.game, null, { timeout: 280000 });
const r = await p.evaluate(({ n, seed }) => {
  const g = window.game, W = g.W; let a = seed * 7919; const R = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const inside = (x, z, m = .35) => { const T = Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200); for (const q of [T, T - 1, T + 1, T - W.TX, T + W.TX]) { if (!(q >= 0 && q < W.TX * W.TZ)) continue; for (let i = W.bFirst[q]; i < W.bFirst[q + 1]; i++) { if (W.b.kind[i] === 8 || W.b.mh[i] > 2.5) continue; const O = W.outline(i); let c = false, d = 1e9; for (let j = 0, k = O.length - 1; j < O.length; k = j++) { const [ax, az] = O[j], [bx, bz] = O[k]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } if (c || d < m) return i; } } return -1; };
  const out = []; for (let i = 0; i < n; i++) {
    const x = W.X0 + R() * (W.X1 - W.X0), z = W.Z0 + R() * (W.Z1 - W.Z0), bad = []; let ok, b = g.bike;
    try { ok = g.land(x, z, true); } catch (e) { bad.push('THROW ' + e.message); }
    if (!ok) { out.push({ x: x | 0, z: z | 0, ok: false, bad: ['no road'], far: +(g.nearest(x, z, 6000, e => !e.tu && !e.br && e.c < 14)?.d | 0) }); continue; }
    const e = g.nearest(b.x, b.z, 30, e => !e.tu), hw = e ? e.e.w / 2 : 0, f = g.floor(b.x, b.z, b.y + .5), s = Math.sin(b.a), c = Math.cos(b.a); let free = 0; while (free < 20 && inside(b.x + s * free, b.z + c * free) < 0) free += 1;
    if (!e || e.d > hw + 1.9) bad.push('off street ' + (e ? (e.d - hw).toFixed(1) : '-')); if (inside(b.x, b.z) >= 0) bad.push('in wall ' + inside(b.x, b.z)); else if (free < 6) bad.push('wall ahead ' + free); if (Math.abs(f.h - b.y) > .4) bad.push('height ' + (b.y - f.h).toFixed(1)); if (Math.abs(b.pitch) > .3) bad.push('steep ' + b.pitch.toFixed(2)); if (W.riverSD?.(b.x, b.z) < 0 && !f.on) bad.push('in river'); for (const w of W.water) { if (w.r) continue; const r = w.p[0]; let q = false; for (let j = 0, k = r.length - 1; j < r.length; k = j++) if (r[j][1] > b.z !== r[k][1] > b.z && b.x < (r[k][0] - r[j][0]) * (b.z - r[j][1]) / (r[k][1] - r[j][1]) + r[j][0]) q = !q; if (q && !f.on) bad.push('in lake'); }
    if (b.x < W.X0 + 150 || b.x > W.X1 - 150 || b.z < W.Z0 + 150 || b.z > W.Z1 - 150) bad.push('at the edge');
    out.push({ x: x | 0, z: z | 0, ok, to: [b.x | 0, b.z | 0], d: Math.hypot(b.x - x, b.z - z) | 0, c: e?.e.c, w: e?.e.w, L: e?.e.L | 0, y: +b.y.toFixed(1), bad });
  } return { ext: [W.X0, W.Z0, W.X1, W.Z1, W.TX, W.TZ], out };
}, { n, seed });
console.log(r.ext.join(' ')); let bad = 0; for (const q of r.out) if (q.bad.length) { bad++; console.log(JSON.stringify(q)); } console.log(`${r.out.length - bad} good of ${r.out.length}`); await o.close();
