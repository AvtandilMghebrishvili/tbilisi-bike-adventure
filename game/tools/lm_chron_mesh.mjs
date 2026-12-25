// Dense relief panels → few triangles where nothing happens, many along the figures. Writes models/lm-chron.json: per panel u (0..1), v (0..1), depth in cm, triangles.
import fs from 'fs'; import { MeshoptSimplifier as M } from 'meshoptimizer'; await M.ready;
const P = JSON.parse(fs.readFileSync('/home/user/assets/icons/panels.json')), out = {}; let tris = 0;
for (const [k, p] of Object.entries(P)) {
  const v = new Float32Array(p.nx * p.ny * 3), I = []; for (let j = 0; j < p.ny; j++) for (let i = 0; i < p.nx; i++) { const o = (j * p.nx + i) * 3; v[o] = i / (p.nx - 1) * 5.2; v[o + 1] = p.h * (1 - j / (p.ny - 1)); v[o + 2] = p.z[j * p.nx + i] * 1.6; if (i < p.nx - 1 && j < p.ny - 1) { const a = j * p.nx + i; I.push(a, a + p.nx, a + 1, a + 1, a + p.nx, a + p.nx + 1); } }
  const [R] = M.simplify(new Uint32Array(I), v, 3, (p.h > 6 ? 470 : k === 'capital' ? 90 : 290) * 3, 1, []), m = new Map(), q = [], t = [];
  for (const i of R) { if (!m.has(i)) { m.set(i, q.length / 3); q.push(+(v[3 * i] / 5.2).toFixed(4), +(v[3 * i + 1] / p.h).toFixed(4), Math.round(v[3 * i + 2] / 1.6 * 100)); } t.push(m.get(i)); }
  out[k] = { h: p.h, uv: p.uv, p: q, i: t }; tris += t.length / 3; console.log(k, t.length / 3);
}
fs.writeFileSync('site/models/lm-chron.json', JSON.stringify(out)); console.log(tris, fs.statSync('site/models/lm-chron.json').size);
