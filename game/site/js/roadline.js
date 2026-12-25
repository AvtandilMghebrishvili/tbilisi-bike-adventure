// Streets as one line: the map gives them in short straight pieces with their own width and the heights of a ten-metre grid.
// plan(): pieces that run on into one another are joined and bent smoothly, widths run over into each other. grade(): one smooth slope along the whole net.
// beds(): the land under every street, level from side to side, on a lattice of 2.5 m, laid over the coarse grid wherever somebody asks for a height.
import { aprons } from './stand.js'; import { settle } from './plaindecks.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
// Half the carriageway at s metres: runs over to the width of what follows
export const halfAt = (e, s) => { let h = e.w / 2; if (e.la && s < e.la) h += (e.ta - e.w / 2) * (1 - ease(s / e.la)); if (e.lb && e.L - s < e.lb) h += (e.tb - e.w / 2) * (1 - ease((e.L - s) / e.lb)); return h; };

const mine = e => !e.tu && e.c < 9 && e.a !== e.b && e.L > .2;
// way out of node n, taken over the first metres and not from a stub of ten centimetres
function out(e, n, r = 7) { const { P, S, k } = e, a = e.a === n; let j = a ? 1 : k - 2; if (a) while (j < k - 1 && S[j] < r) j++; else while (j > 0 && e.L - S[j] < r) j--; const i = a ? 0 : k - 1, x = P[2 * j] - P[2 * i], z = P[2 * j + 1] - P[2 * i + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }
function chains(W) {
  const next = new Map(), key = (e, n) => e.i * 2 + (e.b === n ? 1 : 0);
  W.nodeEdges.forEach((L, n) => {
    if (L.length < 2) return; const A = L.filter(mine); if (A.length < 2) return; const d = A.map(e => out(e, n)), C = [];
    for (let i = 0; i < A.length; i++) for (let j = 0; j < i; j++) { const p = A[i], q = A[j], c = d[i][0] * d[j][0] + d[i][1] * d[j][1], two = A.length === 2; if (c > (two ? .8 : -.78) || p.c === 8 !== (q.c === 8) && !(two && c < -.8)) continue; C.push([c - (p.n && p.n === q.n ? .35 : 0) - (p.c === q.c ? .1 : 0) - (!p.ow === !q.ow ? .05 : 0), p, q]); }
    C.sort((a, b) => a[0] - b[0]); const used = new Set(); for (const [, p, q] of C) if (!used.has(p) && !used.has(q)) { used.add(p); used.add(q); next.set(key(p, n), q); next.set(key(q, n), p); }
  });
  const seen = new Uint8Array(W.edges.length), out_ = [];
  for (const e0 of W.edges) { if (seen[e0.i] || !mine(e0)) continue; let e = e0, n = e0.a, q; const was = new Set([e0]); while ((q = next.get(key(e, n))) && !was.has(q)) { was.add(q); n = q.a === n ? q.b : q.a; e = q; }
    const closed = q === e0 && was.size > 1, C = []; if (closed) { e = e0; n = e0.a; } for (let g = e; g && !seen[g.i];) { seen[g.i] = 1; C.push([g, g.a === n]); n = g.a === n ? g.b : g.a; g = next.get(key(g, n)); } C.closed = closed; out_.push(C); }
  return out_;
}
const DS = 2; let X = new Float64Array(4096), Z = new Float64Array(4096), U = new Float64Array(4096), V = new Float64Array(4096), T = new Float64Array(4096);
const box = (A, n, r, closed) => { for (let t = 0; t < 3; t++) { const a = A[0], b = A[n], at = i => i < 0 ? closed ? A[i + n] : 2 * a - A[-i] : i > n ? closed ? A[i - n] : 2 * b - A[2 * n - i] : A[i]; let s = 0; for (let i = -r; i <= r; i++) s += at(i); const m = 2 * r + 1; for (let i = 0; i <= n; i++) { T[i] = s / m; s += at(i + r + 1) - at(i - r); } for (let i = 0; i <= n; i++) A[i] = T[i]; } };
function thin(Q, tol) { // keeps the points the curve needs
  const n = Q.length / 2, keep = new Uint8Array(n), st = [0, n - 1]; keep[0] = keep[n - 1] = 1; while (st.length) { const b = st.pop(), a = st.pop(), ax = Q[2 * a], az = Q[2 * a + 1], dx = Q[2 * b] - ax, dz = Q[2 * b + 1] - az, l = Math.hypot(dx, dz); let m = tol, k = -1; for (let i = a + 1; i < b; i++) { const d = l < .01 ? Math.hypot(Q[2 * i] - ax, Q[2 * i + 1] - az) : Math.abs((Q[2 * i] - ax) * dz - (Q[2 * i + 1] - az) * dx) / l; if (d > m) { m = d; k = i; } } if (k > 0) { keep[k] = 1; st.push(a, k, k, b); } }
  const R = []; for (let i = 0; i < n; i++) if (keep[i]) R.push(Q[2 * i], Q[2 * i + 1]); return R;
}
const lay = (e, R) => { const k = R.length / 2, P = Float32Array.from(R), S = new Float32Array(k); for (let j = 1; j < k; j++) S[j] = S[j - 1] + Math.hypot(P[2 * j] - P[2 * j - 2], P[2 * j + 1] - P[2 * j - 1]); e.P = P; e.S = S; e.k = k; e.L = S[k - 1]; };
// Five metres of "land" between two decks hang in the air like the decks: a deck too
function gaps(W) { const y = (e, n) => e.a === n ? e.Y[0] : e.Y[e.Y.length - 1], up = (n, e) => W.nodeEdges[n].find(q => q !== e && q.br && q.Y && !q.un && q.c < 9); W.gaps = 0; for (const e of W.edges) { if (e.br || e.tu || e.c > 8 || e.L > 16) continue; const p = up(e.a, e), q = up(e.b, e); if (!p && !q) continue; const l = 2 * e.k - 2, ga = W.hg(e.P[0], e.P[1]), gb = W.hg(e.P[l], e.P[l + 1]), a = p ? y(p, e.a) : ga, b = q ? y(q, e.b) : gb; if (p && q ? Math.abs(a - b) > e.L * .16 + .1 && e.L > 6 : e.L > 11 || Math.abs(a - b) > e.L * .16 || (p ? a - ga : b - gb) < .5) continue; e.br = 1; e.ramp = 16; e.Y = Float32Array.of(a, (a + b) / 2, b); e.h0 = a; e.h1 = b; W.decks.push(e); W.gaps++; } }
export function plan(W) {
  gaps(W);
  const N = W.nodeEdges.length, nx = new Float64Array(N).fill(NaN), nz = new Float64Array(N), mx = new Float32Array(N), mz = new Float32Array(N), L = chains(W); for (const C of L) { C.w = 0; for (const [e] of C) C.w = Math.max(C.w, e.w - (e.c === 8 ? 50 : 0)); } L.sort((a, b) => b.w - a.w);
  for (const C of L) {
    widths(C); const Q = [], at = []; for (const [e, f] of C) { at.push(Q.length / 2 - (Q.length ? 1 : 0)); for (let j = Q.length ? 1 : 0; j < e.k; j++) { const i = f ? j : e.k - 1 - j; Q.push(e.P[2 * i], e.P[2 * i + 1]); } } at.push(Q.length / 2 - 1);
    const nodes = C.map(([e, f]) => f ? e.a : e.b); { const [e, f] = C.at(-1); nodes.push(f ? e.b : e.a); }
    const fixed = nodes.map(n => !Number.isNaN(nx[n])), m = Q.length / 2; if (m === 2 && !fixed[0] && !fixed[1]) { nx[nodes[0]] = Q[0]; nz[nodes[0]] = Q[1]; nx[nodes[1]] = Q[2]; nz[nodes[1]] = Q[3]; continue; }
    const S = new Float64Array(m); for (let i = 1; i < m; i++) S[i] = S[i - 1] + Math.hypot(Q[2 * i] - Q[2 * i - 2], Q[2 * i + 1] - Q[2 * i - 1]); const all = S[m - 1], n = Math.max(2, Math.ceil(all / DS)), ds = all / n; if (X.length < n + 2) { const q = n * 2; X = new Float64Array(q); Z = new Float64Array(q); U = new Float64Array(q); V = new Float64Array(q); T = new Float64Array(q); }
    for (let i = 0, j = 1; i <= n; i++) { const s = i * ds; while (j < m - 1 && S[j] < s) j++; const t = clamp((s - S[j - 1]) / (S[j] - S[j - 1] || 1), 0, 1); X[i] = U[i] = Q[2 * j - 2] + (Q[2 * j] - Q[2 * j - 2]) * t; Z[i] = V[i] = Q[2 * j - 1] + (Q[2 * j + 1] - Q[2 * j - 1]) * t; }
    // the wider the street, the longer its bends; never further from the map than a part of its width
    const w = C.reduce((a, [e]) => a + e.w * e.L, 0) / C.reduce((a, [e]) => a + e.L, 0), yard = C[0][0].c === 8, r = Math.min(n >> 1, Math.max(1, Math.round((yard ? 2.6 : clamp(w * .78, 3.6, 9)) / ds))), cap = yard ? 1 : Math.min(3.2, .2 * w + .5); box(U, n, r, C.closed); box(V, n, r, C.closed);
    for (let i = 0; i <= n; i++) { const dx = U[i] - X[i], dz = V[i] - Z[i], d = Math.hypot(dx, dz); if (d > .01) { const f = cap * Math.tanh(d / cap) / d; U[i] = X[i] + dx * f; V[i] = Z[i] + dz * f; } }
    const get = (A, s) => { const t = clamp(s / ds, 0, n), i = Math.min(n - 1, t | 0); return A[i] + (A[i + 1] - A[i]) * (t - i); };
    // through the places where streets already laid cross this one
    const F = []; nodes.forEach((q, i) => { if (fixed[i]) { const s = S[at[i]]; F.push([s, nx[q] - get(U, s), nz[q] - get(V, s)]); } });
    if (F.length) for (let i = 0, a = -1; i <= n; i++) { const s = i * ds; while (a + 1 < F.length && F[a + 1][0] <= s) a++; for (let v = 0; v < 2; v++) { const f = F[a + v], o = F[a + 1 - v]; if (!f || Math.abs(s - f[0]) >= 26) continue; const R = o ? Math.min(26, Math.abs(o[0] - f[0]) || 1) : 26, h = 1 - ease(Math.abs(s - f[0]) / R); U[i] += f[1] * h; V[i] += f[2] * h; } }
    nodes.forEach((q, i) => { if (fixed[i]) return; const s = S[at[i]]; nx[q] = get(U, s); nz[q] = get(V, s); if (C.closed && i === nodes.length - 1) { nx[q] = nx[nodes[0]]; nz[q] = nz[nodes[0]]; } });
    C.forEach(([e, f], i) => { const s0 = S[at[i]], s1 = S[at[i + 1]], a = nodes[i], b = nodes[i + 1], ox = f ? 0 : e.k - 1, oy = f ? e.k - 1 : 0; mx[a] = nx[a] - e.P[2 * ox]; mz[a] = nz[a] - e.P[2 * ox + 1]; mx[b] = nx[b] - e.P[2 * oy]; mz[b] = nz[b] - e.P[2 * oy + 1];
      const R = [nx[a], nz[a]]; for (let j = Math.ceil((s0 + .5) / ds); j * ds < s1 - .5; j++) R.push(U[j], V[j]); R.push(nx[b], nz[b]); let q = thin(R, yard ? .1 : .06); if (!f) { const t = []; for (let j = q.length - 2; j >= 0; j -= 2) t.push(q[j], q[j + 1]); q = t; } lay(e, q); });
  }
  // paths, stairs and tunnels hold on to the streets they came from
  for (const e of W.edges) { if (e.c > 14 || mine(e) || !(mx[e.a] || mz[e.a] || mx[e.b] || mz[e.b])) continue; const R = Array.from(e.P), l = Math.min(14, e.L) || 1; for (let j = 0; j < e.k; j++) { const p = 1 - ease(e.S[j] / l), q = 1 - ease((e.L - e.S[j]) / l); R[2 * j] += mx[e.a] * p + mx[e.b] * q; R[2 * j + 1] += mz[e.a] * p + mz[e.b] * q; } lay(e, R); }
  flights(W);
}
// A short piece between two alike is as they are; elsewhere one width runs over into the other
function widths(C) {
  const E = C.map(q => q[0]), like = (a, b) => Math.abs(a.w - b.w) < .3 && !a.ow === !b.ow;
  for (let t = 0; t < 2; t++) for (let i = 1; i < E.length - 1; i++) { const p = E[i - 1], e = E[i], q = E[i + 1]; if (e.c === 8 || p.c === 8 || q.c === 8 || e.L > 70 || !like(p, q) || !e.ow !== !p.ow) continue; e.w = p.w; if (p.c === q.c) e.c = p.c; }
  for (let i = 1; i < E.length; i++) { const p = E[i - 1], e = E[i]; if (p.c !== 8 && e.c !== 8 && p.n === e.n && !p.ow === !e.ow && Math.min(p.L, e.L) < 35) { const [s, l] = p.L < e.L ? [p, e] : [e, p]; s.w = l.w; s.c = l.c; } }
  const n = E.length; for (let i = C.closed ? 0 : 1; i < n; i++) { const [p, pf] = C[(i + n - 1) % n], [e, ef] = C[i], d = Math.abs(p.w - e.w); if (d < .06) continue; const h = p.br && e.br ? 0 : p.br ? p.w / 2 : e.br ? e.w / 2 : (p.w + e.w) / 4; if (!h) continue;
    for (const [q, end] of [[p, pf], [e, !ef]]) if (!q.br) { const l = Math.min(q.L * .5, 4 + 4 * d); if (end) { q.tb = h; q.lb = l; } else { q.ta = h; q.la = l; } } }
}
// Stairs the map draws along the side of a street are its pavement: no planks beside the wheels
function flights(W) {
  const cell = new Map(), key = (x, z) => Math.floor(x / 25) * 8192 + Math.floor(z / 25); W.flights = 0; const S = W.edges.filter(e => e.c === 14 && !e.tu && !e.br && e.L > 1); for (const e of S) for (let j = 0; j < e.k; j++) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) cell.set(key(e.P[2 * j] + a * 25, e.P[2 * j + 1] + b * 25), []);
  for (const e of W.edges) if (!e.tu && !e.un && e.c < 9) for (let j = 1; j < e.k; j++) { const l = e.S[j] - e.S[j - 1], n = Math.ceil(l / 20) || 1; let was = null; for (let i = 0; i <= n; i++) { const c = cell.get(key(e.P[2 * j - 2] + (e.P[2 * j] - e.P[2 * j - 2]) * i / n, e.P[2 * j - 1] + (e.P[2 * j + 1] - e.P[2 * j - 1]) * i / n)); if (c && c !== was) c.push([e, j]); was = c; } }
  for (const e of S) { let hit = 0, n = 0; for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, l = Math.hypot(dx, dz) || 1; for (let s = .5; s < l; s++) { n++; const x = ax + dx * s / l, z = az + dz * s / l; if ((cell.get(key(x, z)) || []).some(([q, i]) => { const bx = q.P[2 * i - 2], bz = q.P[2 * i - 1], ex = q.P[2 * i] - bx, ez = q.P[2 * i + 1] - bz, m = Math.hypot(ex, ez) || 1, t = clamp(((x - bx) * ex + (z - bz) * ez) / m / m, 0, 1), d = Math.hypot(x - bx - ex * t, z - bz - ez * t); return d < q.w / 2 || d < q.w / 2 + 2.6 && Math.abs(dx * ex + dz * ez) / l / m > .9; })) hit++; } } if (n && hit > n * .55) { e.c = 11; W.flights++; } }
}

// ---------- heights
// A few metres of land right above a street that passes below: the deck goes on until it is clear of that street
function over(W) { const hg = W.hg, tile = (x, z) => W.tileEdges[Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200)] || []; for (const d of [...W.decks]) { if (d.un || d.c > 8) continue; for (const [n, i, y] of [[d.a, 0, d.Y[0]], [d.b, d.k - 1, d.Y[d.Y.length - 1]]]) { const x = d.P[2 * i], z = d.P[2 * i + 1]; for (const e of W.nodeEdges[n]) { if (e.br || e.tu || e.c > 8 || e.L > 14) continue; const f = e.a === n, m = f ? e.b : e.a, j = f ? 2 * e.k - 2 : 0; let below = false;
  for (const q of tile(x, z)) { if (q.br || q.tu || q.c > 7 || [q.a, q.b].some(v => v === e.a || v === e.b)) continue; for (let k = 1; k < q.k && !below; k++) { const ax = q.P[2 * k - 2], az = q.P[2 * k - 1], dx = q.P[2 * k] - ax, dz = q.P[2 * k + 1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); below = Math.hypot(x - ax - dx * t, z - az - dz * t) < q.w / 2 + 9 && hg(ax + dx * t, az + dz * t) < y - 2.5; } if (below) break; }
  if (!below) continue; const o = W.nodeEdges[m].find(q => q !== e && q.br && q.Y && !q.un), g = o ? o.a === m ? o.Y[0] : o.Y[o.Y.length - 1] : hg(e.P[j], e.P[j + 1]); e.br = 1; e.ramp = 16; e.Y = f ? Float32Array.of(y, (y + g) / 2, g) : Float32Array.of(g, (y + g) / 2, y); e.h0 = e.Y[0]; e.h1 = e.Y[2]; W.decks.push(e); W.gaps++; } } } }
// Streets that run on evenly through their crossings; the side streets give way. Not for all: elsewhere it makes steep ends.
const EVEN = /^Shota Rustaveli Avenue$/;
export function grade(W) {
  over(W);
  const deckAt = new Uint8Array(W.nodeEdges.length); for (const e of W.decks) if (e.c < 9) deckAt[e.a] = deckAt[e.b] = 1; const street = e => !e.tu && e.L > .2 && (e.c < 8 || e.c === 8 && (e.br || deckAt[e.a] || deckAt[e.b]));
  const { H, NX, NZ, X0, Z0, C } = W, hg = W.hg, E = W.edges.filter(street), M = W.nodeEdges.length, sum = new Float64Array(M), wt = new Float64Array(M), pin = new Uint8Array(M), o = [0, 0];
  const at = (e, s) => { const { S, P, k } = e; let j = 1; while (j < k - 1 && S[j] < s) j++; const l = S[j] - S[j - 1] || 1, t = clamp((s - S[j - 1]) / l, 0, 1), dx = P[2 * j] - P[2 * j - 2], dz = P[2 * j + 1] - P[2 * j - 1]; o[0] = P[2 * j - 2] + dx * t; o[1] = P[2 * j - 1] + dz * t; o[2] = dx / l; o[3] = dz / l; };
  // where decks meet they agree; the last metres of each lead there
  for (const e of E) if (e.br) for (const [n, y] of [[e.a, e.Y[0]], [e.b, e.Y[e.Y.length - 1]]]) { sum[n] += y; wt[n]++; } const Ny = new Float64Array(M); for (let n = 0; n < M; n++) if (wt[n]) Ny[n] = sum[n] / wt[n]; for (const e of E) if (e.br && e.un) pin[e.a] = pin[e.b] = 1; // underpasses stay as they are, other decks give way a little
  for (const e of E) if (e.br) { const Y = e.Y, m = Y.length - 1, a = clamp(Ny[e.a] - Y[0], -1.5, 1.5), b = clamp(Ny[e.b] - Y[m], -1.5, 1.5); if (Math.abs(a) + Math.abs(b) > .01) for (let j = 0; j <= m; j++) { const s = e.L * j / m, R = Math.min(e.L, 22); Y[j] += a * (1 - ease(s / R)) + b * (1 - ease((e.L - s) / R)); } }
  sum.fill(0); wt.fill(0); const live = E.filter(e => !e.br || !e.un);
  for (const e of live) { if (e.br) { e.H = Float32Array.from(e.Y); } else { const n = Math.max(2, Math.ceil(e.L / 5)), h = e.H = new Float32Array(n + 1); for (let i = 0; i <= n; i++) { at(e, e.L * i / n); const u = e.w * .4; h[i] = (hg(o[0], o[1]) * 2 + hg(o[0] - o[3] * u, o[1] + o[2] * u) + hg(o[0] + o[3] * u, o[1] - o[2] * u)) / 4; } } e.Q = Float32Array.from(e.H); }
  for (const e of live) e.even = !e.br && e.n && EVEN.test(W.names[e.n - 1][1]);
  for (let t = 0; t < 40; t++) { // slopes run into one another like heat along a wire
    sum.fill(0); wt.fill(0); for (const e of live) { const h = e.H, n = h.length - 1, g = n / e.L * (e.even ? 5 : 1); if (n > 1) { sum[e.a] += h[1] * g; sum[e.b] += h[n - 1] * g; } else { sum[e.a] += h[1] * g; sum[e.b] += h[0] * g; } wt[e.a] += g; wt[e.b] += g; }
    for (const e of live) { const h = e.H, q = e.Q, n = h.length - 1, m = e.br ? .35 : 2.6, M_ = e.br ? 1 : 2.6; h[0] = pin[e.a] ? Ny[e.a] : sum[e.a] / wt[e.a]; h[n] = pin[e.b] ? Ny[e.b] : sum[e.b] / wt[e.b]; let p = h[0]; for (let i = 1; i < n; i++) { const v = h[i]; h[i] = clamp((p + h[i + 1]) * .25 + v * .5, q[i] - m, q[i] + M_); p = v; } }
  }
  for (const e of live) { if (e.br) { e.Y.set(e.H); e.H = undefined; e.h0 = e.Y[0]; e.h1 = e.Y[e.Y.length - 1]; } e.Q = undefined; } for (const e of E) if (e.br && e.un) { e.h0 = e.Y[0]; e.h1 = e.Y[e.Y.length - 1]; }
  // the coarse grid leans towards it too, so that far land, houses and the fine bed differ by little
  const land = live.filter(e => !e.br); for (let t = 0; t < 4; t++) for (const e of land) { const h = e.H, n = h.length - 1, r = e.w / 2 + 1.5; for (let i = 0; i <= n; i++) { at(e, e.L * i / n); for (const u of [0, r, -r]) { const a = clamp((o[0] - o[3] * u - X0) / C, 0, NX - 1.01), b = clamp((o[1] + o[2] * u - Z0) / C, 0, NZ - 1.01), I = a | 0, J = b | 0, k = J * NX + I, x = a - I, z = b - J; let k0, k1, k2, w0, w1, w2; if (x + z < 1) { k0 = k; k1 = k + 1; k2 = k + NX; w0 = 1 - x - z; w1 = x; w2 = z; } else { k0 = k + NX + 1; k1 = k + NX; k2 = k + 1; w0 = x + z - 1; w1 = 1 - x; w2 = 1 - z; } const d = clamp(h[i] - H[k0] * w0 - H[k1] * w1 - H[k2] * w2, -1, 1) * .45 / (w0 * w0 + w1 * w1 + w2 * w2); H[k0] += d * w0; H[k1] += d * w1; H[k2] += d * w2; } } }
}
const over1 = (q, x, z, e) => { // does street q own this point? Not where it only ends in the same corner as deck e
  const P = q.P, r = (q.w / 2 + 1) ** 2; for (let j = 1; j < q.k; j++) { const ax = P[2 * j - 2], az = P[2 * j - 1], dx = P[2 * j] - ax, dz = P[2 * j + 1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < r && !(j === 1 && t === 0 && (q.a === e.a || q.a === e.b)) && !(j === q.k - 1 && t === 1 && (q.b === e.a || q.b === e.b))) return true; } return false; };
// Height of a street's middle at s
export const lineY = (e, s) => { const h = e.H, n = h.length - 1, t = clamp(s / e.L * n, 0, n), i = Math.min(n - 1, t | 0); return h[i] + (h[i + 1] - h[i]) * (t - i); };

export const BS = 2.5, BN = 80; const BW = BN + 1;
export function beds(W, TS, deckY, deckHalf) {
  const hg = W.hg, F = new Map(), nt = W.TX * W.TZ, NONE = { D: null }, sg = new Float32Array(BW * BW), sy = new Float32Array(BW * BW), al = new Float32Array(BW * BW), md = new Float32Array(BW * BW), my = new Float32Array(BW * BW); let late = false, stamp = 0, last = -1, lastB = null; W.bedN = 0;
  const each = (e, x0, z0, r, put) => { const { P, S } = e; for (let j = 1; j < e.k; j++) { const ax = P[2 * j - 2] - x0, az = P[2 * j - 1] - z0, dx = P[2 * j] - P[2 * j - 2], dz = P[2 * j + 1] - P[2 * j - 1], l2 = dx * dx + dz * dz; if (l2 < 1e-4) continue; const l = Math.sqrt(l2), i0 = Math.max(0, Math.ceil((Math.min(ax, ax + dx) - r) / BS)), i1 = Math.min(BN, Math.floor((Math.max(ax, ax + dx) + r) / BS)), j0 = Math.max(0, Math.ceil((Math.min(az, az + dz) - r) / BS)), j1 = Math.min(BN, Math.floor((Math.max(az, az + dz) + r) / BS)); for (let v = j0; v <= j1; v++) for (let u = i0; u <= i1; u++) { const px = u * BS - ax, pz = v * BS - az, t = clamp((px * dx + pz * dz) / l2, 0, 1), qx = px - dx * t, qz = pz - dz * t, d = Math.sqrt(qx * qx + qz * qz); if (d < r) put(v * BW + u, d, S[j - 1] + t * l); } } };
  const make = id => {
    const ti = id % W.TX, tj = id / W.TX | 0, x0 = W.X0 + ti * TS, z0 = W.Z0 + tj * TS, L = [], DK = []; stamp++; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { if (ti + i < 0 || ti + i >= W.TX) continue; for (const e of W.tileEdges[id + j * W.TX + i] || []) { if (e.bs === stamp || !e.H && !(e.br && e.Y && !e.un && e.c < 15)) continue; e.bs = stamp; const P = e.P; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let q = 0; q < 2 * e.k; q += 2) { a = Math.min(a, P[q]); c = Math.max(c, P[q]); b = Math.min(b, P[q + 1]); d = Math.max(d, P[q + 1]); } if (a < x0 + TS + 17 && c > x0 - 17 && b < z0 + TS + 17 && d > z0 - 17) (e.H ? L : DK).push(e); } }
    if (!L.length && !W.aprons?.has(id)) return NONE; W.bedN++; sg.fill(0); sy.fill(0); al.fill(0);
    for (const e of L) { const r0 = e.w / 2 + (e.c < 5 ? 3.4 : 2), r1 = r0 + 5, touched = []; const cliff = e.c < 5 && e.P[0] > 700 && e.P[0] < 1250 && e.P[1] > 100 && e.P[1] < 420; /* the descent from Avlabari: the street above must not lift its pavement */ each(e, x0, z0, r1, (k, d, s) => { if (e.only && !e.only(x0 + k % BW * BS, z0 + (k / BW | 0) * BS)) return; /* beside a wall: only its own side */ if (md[k] === 0) { md[k] = d + 1; my[k] = s; touched.push(k); } else if (d + 1 < md[k]) { md[k] = d + 1; my[k] = s; } }); for (const k of touched) { const d = md[k] - 1, a = 1 - ease((d - r0) / 5), q = Math.max(0, d - e.w / 2 - (cliff ? 3 : 0)), g = (a + 1e-4) * (1 / (q * q + 1.6) + 1 / (d * d + 2)) * (cliff && q < 1.5 ? 6 : 1); /* on its own carriageway a street has the say */ sg[k] += g; sy[k] += g * lineY(e, my[k]); if (a > al[k]) al[k] = a; md[k] = 0; } }
    const D = new Int16Array(BW * BW), A = new Uint8Array(BW * BW), base = k => hg(x0 + k % BW * BS, z0 + (k / BW | 0) * BS); for (let k = 0; k < D.length; k++) if (sg[k]) { D[k] = Math.round(clamp(al[k] * (sy[k] / sg[k] - base(k)), -30, 30) * 1000); A[k] = al[k] * 255; }
    aprons(W, id, x0, z0, base, D, A, BS);
    for (const e of DK) each(e, x0, z0, deckHalf(e) + 1.6, (k, d, s) => { const b = base(k), top = deckY(e, s) - clamp(.03 + (Math.min(s, e.L - s) - 3.5) * .035, .03, .16); if (b > top) { if (e.c < 9 && s > 6 && s < e.L - 6 && b - top < 1.6 && A[k] < 230) D[k] = (top - b) * 1000; /* the coarse grid sticks out through the foot of a ramp */ return; } if (D[k] && b + D[k] / 1000 > top) D[k] = (top - b) * 1000; }); // never up through a deck
    if (late) { for (const e of DK) foot(e, id, D); for (const e of DK) if (e.c < 9 && !e.un) for (const [n, i, y] of [[e.a, 0, deckY(e, 0)], [e.b, 2 * e.k - 2, deckY(e, e.L)]]) heel(n, e.P[i], e.P[i + 1], y, x0, z0, D); } return { D, A };
  };
  // A tile laid anew after settle() meets the ends of its decks as they lie since then
  const heel = (n, x, z, y, x0, z0, D) => { const u = (x - x0) / BS, v = (z - z0) / BS; if (u < 0 || v < 0 || u >= BN || v >= BN || !W.nodeEdges[n].some(q => q.H)) return; const d = y - hg(x, z) - W.bedAt(D, u, v); if (Math.abs(d) < .03 || Math.abs(d) > .6) return; for (let j = Math.max(0, Math.ceil(v - 4)); j <= Math.min(BN, v + 4); j++) for (let i = Math.max(0, Math.ceil(u - 4)); i <= Math.min(BN, u + 4); i++) D[j * BW + i] += Math.round(d * 1000 * (1 - ease((Math.hypot(i - u, j - v) - 1.5) / 2.5))); };
  // The street that leads to a ramp ends in a flat round: from 3.7 to 7 metres along the ramp it goes down with it, else the wheel climbs from one to the other. Not where another street or the end of another deck has a say.
  const foot = (e, id, D) => { if (e.c > 8 || e.un || e.L < 20) return; const x0 = W.X0 + id % W.TX * TS, z0 = W.Z0 + (id / W.TX | 0) * TS, P = e.P, m = 2 * e.k - 2, T = W.tileEdges[id]; if ([0, m].every(i => P[i] < x0 - 12 || P[i] > x0 + TS + 12 || P[i + 1] < z0 - 12 || P[i + 1] > z0 + TS + 12)) return;
    each(e, x0, z0, e.w / 2 + 1, (k, d, s) => { const r = Math.min(s, e.L - s); if (r < 3.7 || r > 7) return; const x = x0 + k % BW * BS, z = z0 + (k / BW | 0) * BS; if ([0, m].some(i => (P[i] - x) ** 2 + (P[i + 1] - z) ** 2 < 13)) return; const b = hg(x, z), top = deckY(e, s) - .05, h = b + D[k] / 1000; if (h < top + .03 || h > top + 1.2 || T.some(q => q !== e && q.c < 9 && (q.H ? over1(q, x, z, e) : q.br && !q.un && [0, 2 * q.k - 2].some(i => Math.abs(q.P[i] - x) < 5 && Math.abs(q.P[i + 1] - z) < 5)))) return; D[k] = Math.round((top - b) * 1000); }); };
  const bed = W.bed = id => { if (id === last) return lastB; if (!(id >= 0 && id < nt)) return NONE; let b = F.get(id); if (!b) { b = make(id); if (F.size > 1400) { let n = 0; for (const k of F.keys()) { if (n++ > 300) break; F.delete(k); } } F.set(id, b); } last = id; return lastB = b; };
  W.unbed = id => { F.delete(id); last = -1; }; // the land there has changed: lay it anew when somebody asks
  // one triangle of the lattice, split like the grid's cells
  W.bedAt = (D, a, b) => { const i = Math.min(BN - 1, a | 0), j = Math.min(BN - 1, b | 0), k = j * BW + i, u = a - i, v = b - j, p = D[k + 1], q = D[k + BW]; if (u + v < 1) { const o = D[k]; return (o + (p - o) * u + (q - o) * v) / 1000; } const o = D[k + BW + 1]; return (o + (q - o) * (1 - u) + (p - o) * (1 - v)) / 1000; };
  W.h = (x, z) => { const u = (x - W.X0) / TS, v = (z - W.Z0) / TS, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W.TX || j >= W.TZ) return hg(x, z); const b = bed(j * W.TX + i); return b.D ? hg(x, z) + W.bedAt(b.D, (u - i) * BN, (v - j) * BN) : hg(x, z); };
  // paths and stairs on decks begin and end on the land as it now lies
  for (const e of W.decks) { if (e.c < 9 || e.c > 14) continue; const Y = e.Y, m = Y.length - 1, P = e.P, off = (n, i, y) => { if (W.nodeEdges[n].some(q => q !== e && q.br)) return 0; const d = W.h(P[2 * i], P[2 * i + 1]) - y; return Math.abs(d) < 1.8 ? d : 0; }, a = off(e.a, 0, Y[0]), b = off(e.b, e.k - 1, Y[m]); if (a || b) for (let j = 0; j <= m; j++) { const s = e.L * j / m, R = Math.min(e.L, 24); Y[j] += a * (1 - ease(s / R)) + b * (1 - ease((e.L - s) / R)); } e.h0 = Y[0]; e.h1 = Y[m]; }
  settle(W); late = true; for (const e of W.decks) if (e.c < 9 && !e.un && e.L >= 20) { const S = new Set(); for (const i of [0, 2 * e.k - 2]) for (const a of [-9, 9]) for (const b of [-9, 9]) S.add(Math.floor((e.P[i + 1] + b - W.Z0) / TS) * W.TX + Math.floor((e.P[i] + a - W.X0) / TS)); for (const id of S) { const b = F.get(id); if (b?.D) foot(e, id, b.D); } }
}
