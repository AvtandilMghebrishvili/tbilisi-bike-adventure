// Gldani, round the metro station Akhmeteli: the black railings with a key pattern that keep people off Khizanishvili and Vekua streets, and the low concrete wall that holds the bank up along Vekua.
// On the right bank at Vashlijvari: the concrete balustrade between pavement and river.
// Looks and stretches from street photographs of 2023; what is guessed stands in notes/r-north.md.
import * as T from '../../lib/three.module.js';
import { W, along } from '../world.js';
import { wall as stopWall } from '../solids.js';

const ll = (lon, lat) => [(lon - 44.8015) * 111320 * Math.cos(41.6934 * Math.PI / 180), (41.6934 - lat) * 111060];
const PANEL = 2.2, H = 1.02, MID = ll(44.8163, 41.7929), REACH = 330, CHUNKS = [];
const h0 = (x, z) => (W.h0 || W.h)(x, z);

// One panel from bars: [x0, y0, x1, y1, thickness]; far away only posts, rails and three uprights stay
function panel(fine) {
  const L = PANEL, B = [[0, 0, 0, H + .06, .07], [0, H, L, H, .05], [0, .14, L, .14, .04]], c = L / 2, a = .42, b = .24; // two angular spirals that hold each other in the middle
  if (fine) B.push([c - a, .14, c - a, .72, .03], [c - a, .72, c + .08, .72, .03], [c + .08, .72, c + .08, .42, .03], [c + .08, .42, c - .16, .42, .03], [c + a, H, c + a, .30, .03], [c + a, .30, c - b, .30, .03], [c - b, .30, c - b, .56, .03], [.18, .14, .18, H, .025], [.38, .14, .38, H, .025], [L - .18, .14, L - .18, H, .025], [L - .38, .14, L - .38, H, .025], [.38, .57, c - a, .57, .025], [c + a, .57, L - .38, .57, .025]);
  else B.push([.3, .14, .3, H, .035], [c, .3, c, H, .035], [L - .3, .14, L - .3, H, .035]);
  const P = [], N = [], I = [];
  for (const [x0, y0, x1, y1, t] of B) { const up = Math.abs(x1 - x0) < 1e-6, u0 = up ? x0 - t / 2 : x0 - t / 2, u1 = up ? x0 + t / 2 : x1 + t / 2, v0 = Math.min(y0, y1) - (up ? 0 : t / 2), v1 = Math.max(y0, y1) + (up ? 0 : t / 2), d = t / 2;
    for (const [n, q] of [[[0, 0, 1], [[u0, v0, d], [u1, v0, d], [u1, v1, d], [u0, v1, d]]], [[0, 0, -1], [[u1, v0, -d], [u0, v0, -d], [u0, v1, -d], [u1, v1, -d]]], up ? [[1, 0, 0], [[u1, v0, d], [u1, v0, -d], [u1, v1, -d], [u1, v1, d]]] : [[0, 1, 0], [[u0, v1, d], [u1, v1, d], [u1, v1, -d], [u0, v1, -d]]], ...(up ? [[[-1, 0, 0], [[u0, v0, -d], [u0, v0, d], [u0, v1, d], [u0, v1, -d]]]] : [])]) { const k = P.length / 3; for (const p of q) { P.push(...p); N.push(...n); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
// Runs of points along one side of a street, broken at junctions, crossings, stops, paths and walls
function runs(name, side, off, ok, step, mid = MID, river = 0) {
  const ids = new Set(W.names.flatMap((n, i) => name.test(n[1]) ? [i + 1] : [])), stops = [...W.city.points.crossing || [], ...W.city.points.traffic_signals || [], ...(W.city.points.bus_stop || []).map(p => [p[0], p[1], 9])].filter(p => Math.abs(p[0] - mid[0]) < 1500 && Math.abs(p[1] - mid[1]) < 1500 && !(river && p[2] === 9)), R = [], o = [0, 0, 0, 0];
  const box = e => { if (BOX.has(e)) return BOX.get(e); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let j = 0; j < e.k; j++) { a = Math.min(a, e.P[2 * j]); c = Math.max(c, e.P[2 * j]); b = Math.min(b, e.P[2 * j + 1]); d = Math.max(d, e.P[2 * j + 1]); } const r = [a, b, c, d]; BOX.set(e, r); return r; };
  const crossed = (e, x, z) => { for (const q of W.tileEdges[Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200)] || []) { if (q === e || q.tu || q.c > 13) continue; const own = ids.has(q.n), r = q.w / 2 + (own ? .1 : q.c < 9 ? 2.6 : 1.1), b = box(q); if (x > b[0] - r && z > b[1] - r && x < b[2] + r && z < b[3] + r && near(q, x, z) < r && !(q.c > 9 && Math.abs(near.d[0] * o[2] + near.d[1] * o[3]) > .85)) return true; } return false; }; // a walk along the street does not break the row
  for (const e of W.edges) { if (!ids.has(e.n) || e.tu || e.br || e.c > 6) continue; let run = [];
    for (let s = 1; s < e.L; s += step) { along(e, s, o); const x = o[0] - o[3] * side * (e.w / 2 + off), z = o[1] + o[2] * side * (e.w / 2 + off);
      const free = ok(x, z) && (!river || W.riverSD(x - o[3] * side * 6, z + o[2] * side * 6) < W.riverSD(x, z) - 1.5) && !stops.some(p => Math.hypot(p[0] - x, p[1] - z) < (p[2] === 9 ? 9 : 4.2) + e.w / 2) && !crossed(e, x, z);
      if (free) run.push([x, z]); else { if (run.length > 2) R.push(run); run = []; } }
    if (run.length > 2) R.push(run); }
  return R;
}
const BOX = new Map(), near = (e, x, z) => { let m = 1e9; near.d = [0, 0]; for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); const d = Math.hypot(x - ax - dx * t, z - az - dz * t), l = Math.hypot(dx, dz) || 1; if (d < m) { m = d; near.d = [dx / l, dz / l]; } } return m; };

// One length of the concrete balustrade over the river: a post, a sill, a coping and seven square balusters thicker at the foot
function rail(fine) {
  const P = [], N = [], I = [], box = (x0, y0, z0, x1, y1, z1, k = 1) => { const c = (x0 + x1) / 2, w = (x1 - x0) / 2, d = (z1 - z0) / 2, m = (z0 + z1) / 2, v = (sx, y, sz) => [c + sx * w * (y === y1 ? k : 1), y, m + sz * d * (y === y1 ? k : 1)]; for (const [n, q] of [[[0, 0, 1], [v(-1, y0, 1), v(1, y0, 1), v(1, y1, 1), v(-1, y1, 1)]], [[0, 0, -1], [v(1, y0, -1), v(-1, y0, -1), v(-1, y1, -1), v(1, y1, -1)]], [[1, 0, 0], [v(1, y0, 1), v(1, y0, -1), v(1, y1, -1), v(1, y1, 1)]], [[-1, 0, 0], [v(-1, y0, -1), v(-1, y0, 1), v(-1, y1, 1), v(-1, y1, -1)]], [[0, 1, 0], [v(-1, y1, 1), v(1, y1, 1), v(1, y1, -1), v(-1, y1, -1)]]]) { const o = P.length / 3; for (const p of q) { P.push(...p); N.push(...n); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  box(-.16, -.5, -.17, .16, 1.04, .17); box(.16, -.5, -.15, PANEL - .16, .2, .15); box(.1, .82, -.16, PANEL - .1, .98, .16); const n = fine ? 7 : 4; for (let i = 0; i < n; i++) { const x = .16 + (PANEL - .32) * (i + .5) / n, w = fine ? .075 : .11; box(x - w, .2, -.08, x + w, .82, .08, .72); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

export const ids = ['northplaces'];
export const clear = [];
export function build({ group, solids }) {
  const m = new T.Matrix4(), up = new T.Vector3(0, 1, 0), v = new T.Vector3();
  const row = (R, r, [F, S], mat, reach, big) => { const cells = new Map(); // r: half thickness for the wheel
    for (const L of R) {
      for (let i = 0; i + 1 < L.length; i++) { const [a, b] = [L[i], L[i + 1]], ya = h0(...a), yb = h0(...b), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > PANEL * 1.5) continue; // leans with the street, posts stay upright
        const ex = new T.Vector3((b[0] - a[0]) / PANEL, (yb - ya) / PANEL, (b[1] - a[1]) / PANEL); v.crossVectors(ex, up).normalize(); m.makeBasis(ex, up, v).setPosition(a[0], ya, a[1]); const k = Math.floor(a[0] / big) + ',' + Math.floor(a[1] / big); cells.has(k) || cells.set(k, []); cells.get(k).push(m.clone()); }
      for (let i = 0; i + 1 < L.length; i += 5) stopWall(solids, L[i], L[Math.min(L.length - 1, i + 5)], r);
    }
    for (const L of cells.values()) { const mk = g => { const q = new T.InstancedMesh(g, mat, L.length); L.forEach((a, i) => q.setMatrixAt(i, a)); q.computeBoundingSphere(); q.matrixAutoUpdate = false; q.visible = false; group.add(q); return q; }, a = mk(F), b = mk(S); a.castShadow = a.receiveShadow = b.receiveShadow = true; CHUNKS.push({ a, b, c: a.boundingSphere.center, r: a.boundingSphere.radius, near: 60, far: reach }); } };
  const inGldani = (x, z) => Math.hypot(x - MID[0], z - MID[1]) < REACH && Math.hypot(x - 1152, z + 10824) > 17, A = ll(44.7768, 41.7538), B = ll(44.7688, 41.7425), quay = (x, z) => z > A[1] && z < B[1] && W.riverSD && W.riverSD(x, z) < 75 && W.riverSD(x, z) > 2;
  row([/Khizanishvili/, /Vekua/].flatMap(st => [-1, 1].flatMap(sd => runs(st, sd, .32, inGldani, PANEL, MID))), .1, [panel(true), panel(false)], new T.MeshStandardMaterial({ color: 0x17181a, roughness: .55, metalness: .35 }), 280, 90);
  // only the outer side of the carriageway next to the water: from there no other street lies between
  row([-1, 1].flatMap(sd => runs(/Akaki Bakradze|Right Embankment/, sd, 3.5, quay, PANEL, A, sd)), .2, [rail(true), rail(false)], new T.MeshStandardMaterial({ color: 0x8f8b82, roughness: .93 }), 380, 130);
  bank(group, solids);
}
// A wall of poured concrete at the back of the pavement, knee to hip high, cast in lengths of six metres
function bank(group, solids) {
  const lo = ll(44.8194, 41.7951), hi = ll(44.8243, 41.8003), ok = (x, z) => z < lo[1] && z > hi[1] && !house(x, z, 2.2), P = [], N = [], C = [], I = [];
  const quad = (p, n, c) => { const k = P.length / 3; for (const q of p) { P.push(...q); N.push(...n); C.push(c, c, c * .97); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (const side of [-1, 1]) for (const r of runs(/Vekua/, side, 3.75, ok, 3)) for (let i = 0; i + 1 < r.length; i++) {
    const a = r[i], b = r[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 5) continue; const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, nx = -uz * .15, nz = ux * .15, ya = h0(...a), yb = h0(...b), t = .74, j = i % 2 ? 0 : .02, c = .40 + .05 * ((i * 37) % 5) / 5, A = [a[0] + ux * j, a[1] + uz * j];
    for (const s of [-1, 1]) { const p = [A[0] + nx * s, A[1] + nz * s], q = [b[0] + nx * s, b[1] + nz * s], w = [[p[0], ya - .4, p[1]], [q[0], yb - .4, q[1]], [q[0], yb + t, q[1]], [p[0], ya + t, p[1]]]; quad(s > 0 ? w : [w[1], w[0], w[3], w[2]], [nx * s / .15, 0, nz * s / .15], c * .9); }
    quad([[A[0] + nx, ya + t, A[1] + nz], [b[0] + nx, yb + t, b[1] + nz], [b[0] - nx, yb + t, b[1] - nz], [A[0] - nx, ya + t, A[1] - nz]], [0, 1, 0], c * 1.15); stopWall(solids, a, b, .16);
    for (const [q, s, y] of [[A, -1, ya], [b, 1, yb]]) if (s < 0 ? !i : i + 2 === r.length) quad([[q[0] - nx * s, y - .4, q[1] - nz * s], [q[0] + nx * s, y - .4, q[1] + nz * s], [q[0] + nx * s, y + t, q[1] + nz * s], [q[0] - nx * s, y + t, q[1] - nz * s]], [ux * s, 0, uz * s], c * .9); }
  if (!I.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); const q = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: T.DoubleSide })); g.computeBoundingSphere(); q.receiveShadow = q.castShadow = true; q.matrixAutoUpdate = false; q.visible = false; group.add(q); CHUNKS.push({ a: q, c: g.boundingSphere.center, r: g.boundingSphere.radius, near: 420, far: 420 });
}
const house = (x, z, m) => { const t = Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200), B = W.b; for (let b = W.bFirst[t]; b < W.bFirst[t + 1]; b++) { if (B.kind[b] === 8) continue; const a = B.a[b], c = Math.cos(a), s = Math.sin(a), ux = x - B.x[b], uz = z - B.z[b]; if (Math.abs(ux * c + uz * s) < B.w[b] / 2 + m && Math.abs(uz * c - ux * s) < B.d[b] / 2 + m) return true; } return false; };
export function update(t, eye) { if (!eye) return; for (const q of CHUNKS) { const d = Math.hypot(q.c.x - eye.x, q.c.z - eye.z) - q.r; q.a.visible = d < q.near; if (q.b) q.b.visible = d >= q.near && d < q.far; } }
