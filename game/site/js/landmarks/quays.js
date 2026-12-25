// Both embankments of the Mtkvari from Metekhi to the Hippodrome turn: the concrete balustrade with its iron lanterns, asphalt walks under two rows of great planes,
// and the retaining walls below the cliffs. Everything follows the bank line of water.js and the carriageways of the map; heights and shapes come from street photographs (notes/w-quays.md). No files.
import * as T from '../../lib/three.module.js';
import { W, TS, nearest, taken } from '../world.js';
import { bankLine } from '../water.js';
import { turn, whole } from '../turn.js';
import { spot } from '../glow.js';
import { wall as stopWall } from '../solids.js';
import { Mk, stone, trees, free, inHouse, rnd } from './stadium.js';
import { fell } from './oldchurches.js';
const H = Math.hypot, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), key = p => p.x.toFixed(1) + '|' + p.z.toFixed(1);
const NAMES = /გამსახურდიას სანაპირო|ალიევის სახელობის|ჟორდანიას სანაპირო|ბარათაშვილის სახელობის მარცხენა|კოსმონავტების სანაპირო/, RIGHT = /გამსახურდიას|ალიევის/, FROM = -4300, TO = 560;
const SHOW = 160, POST = 1.02, plan = { runs: [], walls: [], lamps: [] };
// The slope under Rose Revolution square and the ways into the passages are other people's work
const others = (x, z) => x > -600 && x < 60 && z > -1330 && z < -780;

// a carriageway within m metres of the kerb? The map's footways run along the walks themselves and may have trees beside them
const open = (x, z, m) => { const n = nearest(x, z, 24, e => !e.tu && !e.un && e.c < 9); return !n || n.d > n.e.w / 2 + m; };
const lay = (k, r) => { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[2] = Math.max(b[2], r[i]); b[1] = Math.min(b[1], r[i + 1]); b[3] = Math.max(b[3], r[i + 1]); } const g = { k, r: [Float32Array.from(r)], box: b }; for (let j = Math.floor((b[1] - W.Z0) / TS); j <= Math.floor((b[3] - W.Z0) / TS); j++) for (let i = Math.floor((b[0] - W.X0) / TS); i <= Math.floor((b[2] - W.X0) / TS); i++) W.tileGround[j * W.TX + i]?.push(g); };
let done = false;
function prepare() {
  if (done || !W.tileEdges || !W.water || !W.b) return; done = true; const mine = new Set();
  for (const e of W.edges) if (e.n && e.c < 4 && NAMES.test(W.names[e.n - 1][0]) && e.P[1] > FROM - 60 && e.P[1] < TO + 60) { mine.add(e); if (e.c === 1) { e.c = 2; e.quay = 1; } } // a town street with kerbs and walks here, no motorway with crash barriers
  const road = e => mine.has(e) && !e.tu && !e.un && !e.br, own = W.quayOwn = new Set(), bank = new Map(), cell = (x, z) => Math.floor(x / 16) * 4096 + Math.floor(z / 16), plants = [], land = [];
  for (const w of W.water) if (w.r) w.p.forEach((r, i) => {
    const L = bankLine(r, i > 0); if (!L || i > 0) return; let run = null; const Q = L.Q;
    for (let j = 0; j <= Q.length; j++) { const p = Q[j]; let n = null; if (p && p.z > FROM && p.z < TO && !p.gap && p.k === 'stone') n = nearest(p.x, p.z, 34, road); const gap = n ? n.d - n.e.w / 2 : 0;
      if (!n || gap < 1.2) { run = null; continue; } p.n = n; p.w = gap; p.R = RIGHT.test(W.names[n.e.n - 1][0]); p.ex = n.x + (p.x - n.x) / n.d * (n.e.w / 2 + .3); p.ez = n.z + (p.z - n.z) / n.d * (n.e.w / 2 + .3);
      if (!run || H(p.x - run.at(-1).x, p.z - run.at(-1).z) > 12) plan.runs.push(run = []); run.push(p); } });
  plan.runs = plan.runs.filter(r => r.length > 2);
  for (const r of plan.runs) {
    for (const p of r) { own.add(key(p)); const k = cell(p.x, p.z); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = k + a * 4096 + b; (bank.get(q) || bank.set(q, []).get(q)).push(p); } }
    // asphalt from the kerb to the parapet
    for (let i = 0; i + 1 < r.length; i += 10) { const c = r.slice(i, i + 11); if (c.length > 1) lay(9, [...c.map(p => [p.x + p.nx * .4, p.z + p.nz * .4]), ...c.slice().reverse().map(p => [p.ex, p.ez])].flat()); }
    // the row by the river, nine metres apart; where the walk is wide a second one nearer the parapet
    let due = 4; for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], l = H(b.x - a.x, b.z - a.z); for (; due < l; due += 8.6 + rnd() * 1.6) { const t = due / l, g = a.w + (b.w - a.w) * t, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, ex = a.ex + (b.ex - a.ex) * t, ez = a.ez + (b.ez - a.ez) * t, d = H(x - ex, z - ez) || 1; if (g < 2.6 || rnd() < .08) continue;
      const put = u => { const X = ex + (x - ex) / d * u, Z = ez + (z - ez) / d * u; if (open(X, Z, .7) && !taken(X, Z, 1.2) && !inHouse(X, Z)) plants.push([X, Z, rnd() < .55 ? 64 + (rnd() < .3) : 32 + (rnd() < .3)]); }; put(g < 4.4 ? g * .5 : 2.2); if (g > 11 && rnd() < .6) put(g - 3); } due -= l; }
    // lanterns on every sixth pier
    for (let i = 3; i < r.length - 1; i += 6) plan.lamps.push(r[i]);
    // across the carriageways to the other side: from the road beside each point away from the river until no lane of the embankment is left
    let W_ = null; for (const p of r) { const f = { ok: 0 }; land.push(f); let far = p.n.e.w / 2, miss = 0; const ux = -(p.x - p.n.x) / p.n.d, uz = -(p.z - p.n.z) / p.n.d; for (let t = 0; t < 46 && miss < 9; t += 1) { const n = nearest(p.n.x + ux * t, p.n.z + uz * t, 12, road); if (n && n.d < n.e.w / 2) { far = t; miss = 0; } else miss++; }
      const at = t => [p.n.x + ux * (far + t), p.n.z + uz * (far + t)], [x, z] = at(2.6), y0 = W.h(...at(0)); if (others(x, z)) { W_ = null; continue; }
      let up = 0; for (const t of [6, 8, 10]) up = Math.max(up, W.h(...at(t)) - y0); const [wx, wz] = at(3.3), cliff = p.R && p.z < -1640 && p.z > -3150 /* below Vere hill the wall hardly ever stops */, ok = up > (cliff ? .3 : p.R ? 1.5 : 2.1) && free(wx, wz, .5) && !taken(wx, wz, .8) && !inHouse(wx, wz) && ![5, 7].some(t => { const q = at(t); return inHouse(...q) || !cliff && !free(...q, 0); });
      if (ok) { const q = { x: wx, z: wz, ux, uz, h: cl(up * .8 + .45, cliff ? 1.7 : 1.2, p.R ? 3.7 : 3), R: p.R, y: W.h(wx, wz) }; if (!W_ || H(q.x - W_.at(-1).x, q.z - W_.at(-1).z) > 13) plan.walls.push(W_ = []); W_.push(q); } else W_ = null;
      if (!ok && p.s % 11 < 6 && rnd() < .8 && Math.abs(W.h(x, z) - y0) < 1.3 && open(x, z, .9) && !taken(x, z, 1.2) && !inHouse(x, z) && !inHouse(x + ux * 2.5, z + uz * 2.5) && !plants.some(q => H(q[0] - x, q[1] - z) < 7.5)) plants.push([x, z, rnd() < .5 ? 64 : 32 + (rnd() < .4)]); }
  }
  plan.walls = plan.walls.filter(w => w.length > 3); for (const w of plan.walls) { const h = w.map((_, i) => { let s = 0, n = 0; for (let d = -2; d < 3; d++) if (w[i + d]) { s += w[i + d].h; n++; } return s / n; }); w.forEach((q, i) => q.h = h[i] * (i === 0 || i === w.length - 1 ? .55 : 1)); }
  // what the map scattered between road and river goes, and what would stand in a new wall or under a new crown
  fell((x, z) => { for (const p of bank.get(cell(x, z)) || []) { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx * p.nz - dz * p.nx) < 4.5) { const o = dx * p.nx + dz * p.nz; if (o > -3 && o < p.w + .5) return true; } } return false; });
  { const G = new Map(), k = (x, z) => Math.floor(x / 8) * 8192 + Math.floor(z / 8); const mark = (x, z, r) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = k(x + a * 8, z + b * 8); (G.get(q) || G.set(q, []).get(q)).push([x, z, r]); } }; for (const q of plants) mark(q[0], q[1], 5); for (const w of plan.walls) for (const q of w) mark(q.x, q.z, 3.4); fell((x, z) => (G.get(k(x, z)) || []).some(q => H(q[0] - x, q[1] - z) < q[2])); }
  trees(plants); W.quayPlan = plan;
}
export const ids = [];
export const clear = { *[Symbol.iterator]() { prepare(); } };

// ---- shapes. A strip along a -> b between two heights and two distances from the line, u0…u1 along it (0…1), following both ends' levels
const strip = (k, A, B, n0, n1, y0, y1, faces = 'ftk', u0 = 0, u1 = 1) => { const P = (u, n, y) => [A[0] + (B[0] - A[0]) * u + (A[3] + (B[3] - A[3]) * u) * n, A[1] + (B[1] - A[1]) * u + y, A[2] + (B[2] - A[2]) * u + (A[4] + (B[4] - A[4]) * u) * n], o = [A[3], 0, A[4]], i = [-A[3], 0, -A[4]];
  if (faces.includes('f')) k.q(P(u0, n1, y0), P(u1, n1, y0), P(u1, n1, y1), P(u0, n1, y1), o); if (faces.includes('k')) k.q(P(u0, n0, y0), P(u1, n0, y0), P(u1, n0, y1), P(u0, n0, y1), i); if (faces.includes('t')) k.q(P(u0, n0, y1), P(u1, n0, y1), P(u1, n1, y1), P(u0, n1, y1), [0, 1, 0]); if (faces.includes('b')) k.q(P(u0, n0, y0), P(u1, n0, y0), P(u1, n1, y0), P(u0, n1, y0), [0, -1, 0]);
  if (faces.includes('e')) for (const u of [u0, u1]) { const s = u === u0 ? -1 : 1; k.q(P(u, n0, y0), P(u, n1, y0), P(u, n1, y1), P(u, n0, y1), [(B[0] - A[0]) * s, 0, (B[2] - A[2]) * s]); } };
const BET = 0xb3aa99, BET2 = 0xa39a88;
// balusters: upright slabs between a footing and a heavy rail, as cast for the whole length of the river
function* balustrade(k, r, o) {
  for (let i = 0; i < r.length; i++) { const p = r[i], A = [p.x - o.x, p.t - o.y, p.z - o.z, p.nx, p.nz], a = Math.atan2(p.nx, p.nz); k.push(A[0] + p.nx * .2, A[1], A[2] + p.nz * .2, a); k.s('concrete', BET); k.box(-.29, .29, -.35, POST - .08, -.27, .27, 'bt').box(-.34, .34, POST - .08, POST + .04, -.32, .32, ''); k.pop();
    const q = r[i + 1]; if (!q) break; const B = [q.x - o.x, q.t - o.y, q.z - o.z, q.nx, q.nz], l = H(B[0] - A[0], B[2] - A[2]); if (l > 13) continue; const m = .3 / l;
    k.s('concrete', BET2); strip(k, A, B, -.09, .47, -.4, .15, 'ftk', m, 1 - m); k.s('concrete', BET); strip(k, A, B, -.08, .5, .7, .9, 'ftkb', m, 1 - m);
    const n = Math.max(2, Math.round((l - .6) / .36)); k.s('concrete', BET, 0); for (let j = 0; j < n; j++) { const u = m + (1 - 2 * m) * (j + .5) / n, w = .075 / l; strip(k, A, B, .06, .33, .14, .71, 'fke', u - w, u + w); }
    if (i % 6 === 5) yield; }
}
// A pedestal in the parapet, an iron column and three hanging lanterns
function lantern(k, p, o) {
  k.push(p.x - o.x + p.nx * .2, p.t - o.y, p.z - o.z + p.nz * .2, Math.atan2(p.nx, p.nz)); k.s('ashlar', 0xb6ab97).box(-.42, .42, -.4, 1.25, -.4, .4).box(-.5, .5, 1.25, 1.4, -.48, .48, '').box(-.34, .34, 1.4, 1.6, -.33, .33); k.s('metal', 0x23282a).lathe(0, 0, [[.24, 1.6], [.24, 1.75], [.13, 1.95], [.1, 2.5], [.12, 2.56], [.07, 2.7], [.055, 4.35], [.1, 4.4], [0, 4.6]], 7);
  k.box(-.72, .72, 4.02, 4.08, -.03, .03, ''); for (const [x, y] of [[-.7, 3.62], [.7, 3.62], [0, 4.62]]) { k.s('metal', 0x23282a).lathe(x, 0, [[.05, y - .06], [.13, y]], 6); k.s('lamp', 0xffe2b0); k.r = .55; k.lathe(x, 0, [[.12, y], [.18, y + .3]], 6); k.r = 0; k.s('metal', 0x23282a).lathe(x, 0, [[.23, y + .3], [.05, y + .46], [0, y + .56]], 6); } k.pop();
}
// A wall that holds the hill, its coping, buttress shadows, and the earth behind up to where the slope comes out
function hold(k, w, o) {
  for (let i = 0; i + 1 < w.length; i++) { const a = w[i], b = w[i + 1], A = [a.x - o.x, a.y - o.y, a.z - o.z, -a.ux, -a.uz], B = [b.x - o.x, b.y - o.y, b.z - o.z, -b.ux, -b.uz], P = (q, n, y) => [q.x + q.ux * n - o.x, q.y + y - o.y, q.z + q.uz * n - o.z], out = [-a.ux, 0, -a.uz];
    const tone = a.R ? 0x9c9484 : 0xb0a387; k.s(a.R && a.z < -1900 ? 'concrete' : 'ashlar', tone, .015).q(P(a, 0, -1.4), P(b, 0, -1.4), P(b, .22, b.h), P(a, .22, a.h), out); k.s('concrete', 0xb1a896).q(P(a, -.03, a.h - .02), P(b, -.03, b.h - .02), P(b, -.03, b.h + .16), P(a, -.03, a.h + .16), out).q(P(a, -.03, a.h + .16), P(b, -.03, b.h + .16), P(b, .5, b.h + .16), P(a, .5, a.h + .16), [0, 1, 0]).q(P(a, .5, a.h - .4), P(b, .5, b.h - .4), P(b, .5, b.h + .16), P(a, .5, a.h + .16), [a.ux, 0, a.uz]);
    if (i % 2 === 0) { const l = H(b.x - a.x, b.z - a.z); k.s(a.R && a.z < -1900 ? 'concrete' : 'ashlar', tone); const hy = (a.h + b.h) / 2; strip(k, A, B, -.2, .26, -1.2, Math.min(a.h, b.h) - .06, 'fte', .5 - .25 / l, .5 + .25 / l); }
    const back = q => { for (let n = 1; n < 15; n += .5) if (W.h(q.x + q.ux * n, q.z + q.uz * n) >= q.y + q.h - .05) return n + .6; return 0; }, na = back(a), nb = back(b); if (na && nb) k.s('gravel', 0x6d7046).q(P(a, .5, a.h), P(b, .5, b.h), P(b, nb, b.h + .02), P(a, na, a.h + .02), [0, 1, 0]); }
  for (const [q, s] of [[w[0], 1], [w.at(-1), -1]]) { const P = (n, y) => [q.x + q.ux * n - o.x, q.y + y - o.y, q.z + q.uz * n - o.z], t = [q.uz * s, 0, -q.ux * s]; k.s('concrete', 0x9c9484).q(P(0, -1.4), P(1.6, -1.4), P(1.6, q.h), P(.2, q.h), t).q(P(0, -1.4), P(1.6, -1.4), P(1.6, q.h), P(.2, q.h), [-t[0], 0, -t[2]]); }
}
const ivy = (w, L) => { let c = 0; for (let i = 0; i + 1 < w.length; i++) { const a = w[i], b = w[i + 1], yaw = Math.atan2(-a.ux, -a.uz); for (let u = 0; u < 1; u += .17) { const on = Math.sin((i + u) * .9 + w[0].x) > .15; if (!on) continue; const h = a.h + (b.h - a.h) * u, y = a.y + (b.y - a.y) * u, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u; for (let d = 0; d < 2 && h - d * .9 > .7; d++) if (c++ < 260) L.push([x - a.ux * .02 + a.ux * .16, y + h - .75 - d * .85, z - a.uz * .02 + a.uz * .16, yaw, 1.15]); } } };

// A stretch of about 180 m: made in slices when the eye comes near, shown only there; beyond that the plain parapet of water.js stands
class Near extends T.Object3D {
  constructor(o, m) { super(); this.isLOD = true; this.autoUpdate = true; this.o = o; this.m = m; this.position.set(o.x, o.y, o.z); this.updateMatrixWorld(true); }
  update(cam) { const e = cam.matrixWorld.elements, o = this.o, d = H(e[12] - o.x, e[13] - o.y, e[14] - o.z) - o.r; if (!this.g && d < SHOW + 120 && turn(this)) { if (!this.job) { this.k = new Mk(false); this.job = balustrade(this.k, o.L, o); } const t = performance.now(), all = /[?&]still/.test(globalThis.location?.search || '') || d < 40 && whole(); let q; do q = this.job.next(); while (!q.done && (all || performance.now() - t < 2)); if (q.done) { const m = this.g = new T.Mesh(this.k.geo(), this.m); m.receiveShadow = true; m.castShadow = false; this.k = this.job = null; this.add(m); m.updateMatrixWorld(true); } } if (this.g) this.g.visible = d < SHOW; }
}
export function build({ group, tex, solids }) {
  prepare(); const m = stone(tex), far = new Map(), site = (x, y, z) => { const id = Math.floor(x / 700) + '|' + Math.floor(z / 700); let s = far.get(id); if (!s) far.set(id, s = { x, y, z, k: new Mk(false), ivy: [] }); return s; };
  for (const r of plan.runs) for (let i = 0; i + 1 < r.length; i += 30) { const L = r.slice(i, i + 31), c = L[L.length >> 1]; group.add(new Near({ x: c.x, y: c.t, z: c.z, L, r: Math.max(...L.map(p => H(p.x - c.x, p.z - c.z))) }, m)); }
  for (const p of plan.lamps) { const s = site(p.x, p.t, p.z); lantern(s.k, p, s); spot(p.x + p.nx * 1.5, p.z + p.nz * 1.5, 10); }
  for (const w of plan.walls) { const s = site(w[0].x, w[0].y, w[0].z); hold(s.k, w, s); for (let i = 0; i + 1 < w.length; i++) stopWall(solids, [w[i].x + w[i].ux * .4, w[i].z + w[i].uz * .4], [w[i + 1].x + w[i + 1].ux * .4, w[i + 1].z + w[i + 1].uz * .4], .45); vines.push({ w, x: w[w.length >> 1].x, z: w[w.length >> 1].z, r: w.length * 3 }); }
  for (const s of far.values()) { if (!s.k.n) continue; const e = new T.Mesh(s.k.geo(), m); e.position.set(s.x, s.y, s.z); e.castShadow = e.receiveShadow = true; e.updateMatrix(); e.matrixAutoUpdate = false; group.add(e); }
  home = group;
}
let home = null, next = 0; const vines = [];
export function update(t, eye) {
  if (t < next && next - t < 2) return; next = t + .5; const g = home?.parent?.userData.green, p = g?.eye; if (!g?.put || !p || p.x > 1e8) return;
  for (const v of vines) { const d = H(p.x - v.x, p.z - v.z) - v.r; if (!v.g && d < 130) { const L = []; ivy(v.w, L); const G = v.g = new T.Group(); try { if (L.length) g.put(G, 'ivy', L); home.add(G); } catch { v.g = null; } } if (v.g) v.g.visible = d < 135; }
}
