import { W, mods } from './world.mjs'; import fs from 'fs';
const C = {}; for (let i = 0; i < W.b.n; i++) { const lon = 44.8015 + W.b.x[i] / (111320 * Math.cos(41.6934 * Math.PI / 180)), lat = 41.6934 - W.b.z[i] / 111060, k = Math.floor((lon - 44.66) / .02) + ',' + Math.floor((lat - 41.64) / .0175); C[k] = (C[k] || 0) + 1; }
fs.writeFileSync('/tmp/w-fences/cells.json', JSON.stringify(C)); const K = {}; for (const k of W.b.kind) K[k] = (K[k] || 0) + 1; const Q = {}; for (const g of W.ground) Q[g.k] = (Q[g.k] || 0) + 1; const E = {}; for (const e of W.edges) E[e.c] = (E[e.c] || 0) + 1;
console.log('mods', mods, W.b.n, 'kinds', K, 'ground', Q, 'edges', E, W.X0, W.X1, W.Z0, W.Z1, W.TX, W.TZ, 'cells', Object.values(C).filter(v => v > 25).length, 'trees', W.t.n);
