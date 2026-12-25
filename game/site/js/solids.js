// What landmarks put in the way of wheels and feet: rounds [x, z, r] and straight walls [ax, az, bx, bz, half thickness], found by squares of 16 m.
// A round with .live = 1 moves (the parapet beside the rider) and is looked at every time.
const S = 16, key = (i, j) => i * 65536 + j, NONE = [];
export class Solids {
  constructor(rounds, walls) { this.rounds = rounds; this.walls = walls; this.n = -1; }
  build() {
    this.n = this.rounds.length + this.walls.length; const M = this.M = new Map(); this.live = this.rounds.filter(c => c.live);
    const put = (o, a, b, c, d) => { for (let i = Math.floor(a / S); i <= Math.floor(c / S); i++) for (let j = Math.floor(b / S); j <= Math.floor(d / S); j++) { const k = key(i, j); (M.get(k) || M.set(k, []).get(k)).push(o); } };
    for (const c of this.rounds) if (!c.live) put(c, c[0] - c[2] - 1, c[1] - c[2] - 1, c[0] + c[2] + 1, c[1] + c[2] + 1);
    for (const w of this.walls) { const m = w[4] + 1; put(w, Math.min(w[0], w[2]) - m, Math.min(w[1], w[3]) - m, Math.max(w[0], w[2]) + m, Math.max(w[1], w[3]) + m); }
  }
  at(x, z) { if (this.n !== this.rounds.length + this.walls.length) this.build(); return this.M.get(key(Math.floor(x / S), Math.floor(z / S))) || NONE; }
  // Moves p = { x, z, nx, nz, hit } out of whatever it overlaps
  push(p, r) { for (const o of this.at(p.x, p.z)) one(o, p, r); for (const o of this.live) one(o, p, r); return p; }
  free(x, z, r) { P.x = x; P.z = z; P.hit = 0; for (const o of this.at(x, z)) one(o, P, r); return !P.hit; }
}
const P = { x: 0, z: 0, nx: 0, nz: 0, hit: 0 };
function one(o, p, r) {
  if (o.length > 5 && p.y !== undefined && (p.y < o[5] || p.y > o[6])) return; // it stands on a deck above him, or in the passage below
  let cx = o[0], cz = o[1], m = o[2]; if (o.length > 3 && o[4] !== undefined) { const dx = o[2] - cx, dz = o[3] - cz, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - cx) * dx + (p.z - cz) * dz) / l)); cx += dx * t; cz += dz * t; m = o[4]; }
  m += r; const dx = p.x - cx, dz = p.z - cz; if (Math.abs(dx) >= m || Math.abs(dz) >= m) return; const d = Math.hypot(dx, dz); if (d >= m) return; const k = d || 1; p.nx = d ? dx / k : 1; p.nz = dz / k; p.x = cx + p.nx * m; p.z = cz + p.nz * m; p.hit = 1;
}
// For the modules: a straight wall instead of a row of rounds; lo, hi: only for wheels between these heights. Labs pass a bare list, there nothing is needed.
export const wall = (solids, a, b, r, lo, hi) => solids.segs ? solids.segs.push(lo === undefined ? [a[0], a[1], b[0], b[1], r] : [a[0], a[1], b[0], b[1], r, lo, hi]) : solids.push([a[0], a[1], r]);
// A floor of a landmark that can be ridden on: a strip from world point a to b, w wide, at heights ya and yb. It is a small bridge nobody else uses, so floor() finds it like any other.
// top: a ramp that stands on another such floor
export const deck = (W, a, b, w, ya, yb, top) => {
  if (!W.tileEdges) return; const TS = 200, P = new Float32Array([a[0], a[1], b[0], b[1]]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), h0 = ya - .12, h1 = yb - .12, m = w / 2 + 1, e = { i: 0, a: -1, b: -1, n: 0, c: 13, w: w - .6, br: 1, tu: 0, ow: 0, own: true, top, P, S: new Float32Array([0, L]), k: 2, L, h0, h1, Y: new Float32Array([h0, h1]), open: new Uint8Array(2) };
  for (let j = Math.floor((Math.min(P[1], P[3]) - m - W.Z0) / TS); j <= Math.floor((Math.max(P[1], P[3]) + m - W.Z0) / TS); j++) for (let i = Math.floor((Math.min(P[0], P[2]) - m - W.X0) / TS); i <= Math.floor((Math.max(P[0], P[2]) + m - W.X0) / TS); i++) W.tileEdges[j * W.TX + i]?.push(e);
};
// Four walls round a square or oblong block; to: from the block's own places to the world
export const walls = (solids, to, x0, z0, x1, z1, r = .6) => { const Q = [[x0 + r, z0 + r], [x1 - r, z0 + r], [x1 - r, z1 - r], [x0 + r, z1 - r]].map(p => to(...p)); for (let i = 0; i < 4; i++) wall(solids, Q[i], Q[(i + 1) % 4], r); };
