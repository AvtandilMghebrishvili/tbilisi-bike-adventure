// The map file calls every piece a bridge that hangs together with a bridge or a tunnel, and lifts it. Most of them lie on the ground: the footways round a square, the square itself, a park over a tunnel.
// Before anybody reads the streets: what crosses nothing comes down to the land (or the land comes up to it, where a carriageway leads on to a real bridge), and stops being a deck: no parapets, no planks.
import { heroes } from './heroesdecks.js';
const at = (e, s, o) => { const { S, P, k } = e; let j = 1; while (j < k - 1 && S[j] < s) j++; const l = S[j] - S[j - 1] || 1, t = Math.min(1, Math.max(0, (s - S[j - 1]) / l)), x = P[2 * j - 2], z = P[2 * j - 1]; o[0] = x + (P[2 * j] - x) * t; o[1] = z + (P[2 * j + 1] - z) * t; return o; };
const deck = (e, s) => { const Y = e.Y, m = Y.length - 1, t = e.L ? Math.min(m, Math.max(0, s / e.L * m)) : 0, j = Math.min(m - 1, t | 0); return Y[j] + (Y[j + 1] - Y[j]) * (t - j); };
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

// Rike and Metekhi by hand, after the open map and street photographs. The two tubes of the embankment stay deep under the park until they pass Europe Square; one lane goes down to them on either side, in an open cut of its own.
function rike(W) {
  const E = W.edges, find = (c, x0, z0, x1, z1) => E.find(e => { const n = 2 * e.k, d = (i, x, z) => Math.hypot(e.P[i] - x, e.P[i + 1] - z) < 2.5; return e.c === c && !e.tu && d(0, x0, z0) && d(n - 2, x1, z1); });
  const tubes = [[654, 82, 640, -133], [630, -133, 643, 83], [643, 83, 1554, 525], [1596, 546, 654, 82]].map(q => find(2, ...q)), east = [[767, 202, 697, 136], [697, 136, 686, 119], [686, 119, 654, 82]].map(q => find(2, ...q)), west = [[758, 231, 662, 134], [662, 134, 652, 117], [652, 117, 643, 83]].map(q => find(2, ...q) || find(2, q[2], q[3], q[0], q[1]));
  if ([...tubes, ...east, ...west].every(Boolean)) {
    const o = [0, 0]; for (const e of tubes) { const m = e.Y.length - 1; for (let i = 0; i <= m; i++) { at(e, e.L * i / m, o); if (o[0] < 780 && o[1] > -14 && o[1] < 215) e.Y[i] = Math.min(e.Y[i], 392.2 - Math.max(0, (o[1] + 14) / 229) * 1.6); else if (o[0] < 660 && o[1] <= -14) e.Y[i] = Math.min(e.Y[i], 393.9 - 1.7 * ease((o[1] + 133) / 62)); } }
    // the north mouth is where the map ends the tunnel: the way down starts 70 metres before it, between walls
    const north = [[640, -202, 400.1], [640, -148, 395.2], [640, -133, 393.9], [631, -198, 400.1], [631, -182, 399], [630, -133, 393.9], [667, -197, 400]], hy = (x, z) => north.find(q => Math.hypot(q[0] - x, q[1] - z) < 2.5)?.[2];
    for (const q of [[640, -148, 640, -202], [640, -132, 640, -148], [640, -148, 667, -197], [631, -198, 631, -182], [631, -182, 630, -133]]) { const e = find(2, ...q); if (!e || e.br) continue; const a = hy(q[0], q[1]) ?? 393.9, b = hy(q[2], q[3]), m = Math.max(2, Math.ceil(e.L / 4)); e.Y = Float32Array.from({ length: m + 1 }, (_, j) => a + (b - a) * j / m); e.br = 1; e.un = 8; e.ramp = 16; W.decks.push(e); }
    const foot = 392.2 - 96 / 229 * 1.6;
    // [top, height at the mouth]: a steady way down, a little gentler where it starts and ends
    for (const [L, top, mx, mz, ym] of [[east, 403.95, 686, 119, 394.15], [west, 403.25, 652, 117, 393.75]]) {
      let all = 0, mouth = 0; for (const e of L) { all += e.L; if (e !== L[2]) mouth = all; } let s0 = 0;
      const y = s => { const f = s < mouth ? s / mouth : 1, a = top + (ym - top) * (f * .86 + ease(f) * .14); return s < mouth ? a : ym + (foot - ym) * ease((s - mouth) / (all - mouth)) * .5 + (foot - ym) * (s - mouth) / (all - mouth) * .5; };
      L.forEach((e, i) => { const [px, pz] = i === 0 ? L === east ? [767, 202] : [758, 231] : i === 1 ? L === east ? [697, 136] : [662, 134] : [mx, mz], f = Math.hypot(e.P[0] - px, e.P[1] - pz) < 3, m = Math.max(2, Math.ceil(e.L / 4)); e.Y = new Float32Array(m + 1); for (let j = 0; j <= m; j++) { const t = f ? j / m : 1 - j / m; e.Y[j] = y(s0 + e.L * t); } s0 += e.L; e.w = 6.4; if (!e.br) W.decks.push(e); e.br = 1; e.un = 8; if (i < 2) e.ramp = 16; });
    }
  }
  const bridge = find(3, 665, 366, 748, 314) || E.find(e => e.br && e.n && W.names?.[e.n - 1]?.[1] === 'Metekhi Bridge' && e.L > 80); if (bridge) bridge.w = 18; // six lanes
  // Gorgasali Street runs on a terrace above the embankment, not on a dam
  return new Set([[3, 710, 430, 669, 385], [3, 669, 385, 664, 366], [4, 647, 373, 669, 385], [4, 664, 366, 647, 373], [3, 748, 314, 774, 303], [3, 761, 286, 748, 314], [3, 774, 303, 761, 286], [3, 774, 303, 801, 287]].map(q => find(...q)).filter(Boolean));
}

// Republic Square after street photographs: the streets on top lie on one level slab (world.js, RELIEF), the junction in front of the two tubes is plain asphalt and no cutting; the footways along the edge are part of rosesquare.js
export const plate = s => 439.5 + Math.max(0, s - 35) * .0275; // height of the slab, s metres along its edge from (-821.8, -1220.2)
function republic(W) {
  const E = W.edges, o = [0, 0], find = (c, x0, z0, x1, z1) => E.find(e => { const n = 2 * e.k, d = (i, x, z) => Math.hypot(e.P[i] - x, e.P[i + 1] - z) < 2.5; return e.c === c && !e.tu && d(0, x0, z0) && d(n - 2, x1, z1); });
  const top = [[2, -760, -1124.8, -839.9, -1206.5], [5, -839.9, -1206.5, -864.4, -1244.4], [2, -827.6, -1178.5, -756.8, -1102.2]].map(q => find(...q)), flat = [[2, -825.2, -1231.6, -834.8, -1241.6], [2, -825.2, -1231.6, -813.7, -1242.6], [2, -811, -1266.6, -834.8, -1241.6], [2, -813.7, -1242.6, -802.5, -1258.4]].map(q => find(...q)), tube = find(2, -835.5, -1241, -877.4, -1201.6); if (![...top, ...flat, tube].every(Boolean)) return;
  for (const e of top) if (e.Y) for (let j = 0, m = e.Y.length - 1; j <= m; j++) { at(e, e.L * j / m, o); const s = (o[0] + 821.8) * .6607 + (o[1] + 1220.2) * .7507; e.Y[j] = plate(s) + .03 + .4 * ease((s - 112) / 19) - .6 * ease((-30 - s) / 16); }
  for (const e of flat) { e.br = e.un = e.ramp = 0; e.Y = null; e.h0 = e.h1 = 0; } tube.Y.set([431.7, 431.5, 431.35]);
  for (const q of [[11, -865, -1269.3, -821.8, -1220.2], [11, -760.1, -1177.1, -817.4, -1214.7], [14, -804.9, -1234.6, -821.8, -1220.2], [11, -796, -1238.2, -792.7, -1227.6], [11, -804.9, -1234.6, -796.5, -1225.2], [11, -822, -1226.2, -796, -1238.2], [11, -835.4, -1249, -839.6, -1245.2], [11, -1302, -1611, -1282, -1624] /* the way over Kostava Street at the Philharmonic is not there any more */]) { const e = find(...q); if (e) { e.tu = 2; e.br = 0; e.Y = null; } }
  for (const e of E) if (e.tu && e.c === 11 && [[-839.6, -1245.2], [-861.4, -1192.5]].some(q => Math.hypot(e.P[0] - q[0], e.P[1] - q[1]) < 1)) e.c = 12; /* the pavements in the two tubes are no passages with stairs of their own */ W.decks = W.decks.filter(e => e.br);
}

// The road bridge over the Vere by the university: nearly level with the footbridge beside it, and up to the highway only behind the valley (the map file made one slope of it, 12 m too high). [z, height]
const VERE = [[-2482, 528.85], [-2400, 528.5], [-2330, 528.6], [-2290, 529.2], [-2244, 532.6], [-2194, 537.4], [-2175, 539.2], [-2160, 540.55]];
function vere(W) {
  const o = [0, 0], y = z => { let i = 1; while (i < VERE.length - 1 && VERE[i][0] < z) i++; const [a, p] = VERE[i - 1], [b, q] = VERE[i]; return p + (q - p) * Math.min(1, Math.max(0, (z - a) / (b - a))); }, soft = z => (y(z - 9) + y(z - 4) + y(z) + y(z + 4) + y(z + 9)) / 5;
  for (const e of W.decks) { if (e.un) continue; let ok = true; for (let j = 0; j < e.k && ok; j++) ok = e.P[2 * j] > -6526 && e.P[2 * j] < -6495 && e.P[2 * j + 1] > -2483 && e.P[2 * j + 1] < -2158; if (!ok) continue; const m = e.Y.length - 1; for (let j = 0; j <= m; j++) { at(e, e.L * j / m, o); e.Y[j] = o[1] > -2170 || o[1] < -2470 ? y(o[1]) : soft(o[1]); } e.h0 = e.Y[0]; e.h1 = e.Y[m]; }
}

export function plainDecks(W) {
  vere(W);
  republic(W); const fly = heroes(W), high = rike(W), { H, NX, NZ, X0, Z0, C } = W, hg = W.hg || W.h, o = [0, 0], CS = 40, cell = new Map(), key = (x, z) => Math.floor(x / CS) * 4096 + Math.floor(z / CS) + 2e7, was = W.decks.length;
  // carriageways and rails by squares of 40 m, near decks only
  const want = new Set(); for (const e of W.decks) for (let s = 0; ; s += 15) { at(e, Math.min(s, e.L), o); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) want.add(key(o[0] + i * CS, o[1] + j * CS)); if (s >= e.L) break; }
  for (const e of W.edges) if (!e.tu && (e.c < 9 || e.c === 15)) for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], bx = e.P[2 * j], bz = e.P[2 * j + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 20) || 1; let last = -1; for (let i = 0; i <= n; i++) { const k = key(ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (k === last || !want.has(k)) continue; last = k; (cell.get(k) || cell.set(k, []).get(k)).push(e, j); } }
  const around = (x, z, r, f) => { for (let a = Math.floor((x - r) / CS); a <= Math.floor((x + r) / CS); a++) for (let b = Math.floor((z - r) / CS); b <= Math.floor((z + r) / CS); b++) { const L = cell.get(a * 4096 + b + 2e7); if (L) for (let i = 0; i < L.length; i += 2) { const e = L[i], j = L[i + 1], ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, l = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l)), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < e.w / 2 + r && f(e, d, e.S[j - 1] + Math.sqrt(l) * t)) return true; } } return false; };
  const crosses = e => { const n = Math.ceil(e.L / 3) || 1; for (let i = 0; i <= n; i++) { const s = e.L * i / n, y = deck(e, s); at(e, s, o); const x = o[0], z = o[1], g = hg(x, z); if (around(x, z, 1, (q, d, u) => { if (q === e) return false; for (const m of [e.a, e.b]) if ((q.a === m || q.b === m) && (m === e.a ? s : e.L - s) < 14) return false; const v = q.br ? deck(q, u) : g; const r = y - v > 3.2 && !(q.un && g - v > 5.3); if (r && !q.un) e.high = 1; return r; })) return true; } return false; };
  const mine = e => e.br && !e.un && e.c < 15, keep = new Set(), tied = new Set(), go = []; for (const e of W.decks) if (mine(e) && (fly.has(e) || !e.ramp || crosses(e))) { keep.add(e); go.push(e); }
  while (go.length) { const e = go.pop(); for (const n of [e.a, e.b]) { const y = n === e.a ? e.Y[0] : e.Y[e.Y.length - 1], i = n === e.a ? 0 : e.k - 1; if (y - hg(e.P[2 * i], e.P[2 * i + 1]) < .8) continue; for (const q of W.nodeEdges[n]) if (mine(q) && !keep.has(q) && !tied.has(q)) { tied.add(q); go.push(q); } } }
  // a path over an open cut lies level with the land on both sides of it
  for (const e of keep) if (e.ramp && e.c > 8 && e.c < 14 && !e.high) { const m = Math.max(2, Math.ceil(e.L / 3)); e.Y = Float32Array.from({ length: m + 1 }, (_, j) => { at(e, e.L * j / m, o); return hg(o[0], o[1]) + .03; }); }
  // the land beside carriageways that lead somewhere: each point of the grid takes the height of the nearest of them
  const up = new Map(), road = new Set(W.decks.filter(e => mine(e) && !keep.has(e) && (e.c < 9 || tied.has(e) && e.c < 14)));
  for (const e of road) { const hw = e.w / 2, R = hw + 15, cap = high.has(e) ? 5.4 : 2.6, m = Math.ceil(e.L / 3) || 1; for (let i = 0; i <= m; i++) { const s = e.L * i / m, y = deck(e, s) - .03; at(e, s, o); const x = o[0], z = o[1]; if (y - hg(x, z) > cap || y - hg(x, z) < -1.6) continue;
    for (let b = Math.max(0, Math.ceil((z - R - Z0) / C)); b <= Math.min(NZ - 1, (z + R - Z0) / C); b++) for (let a = Math.max(0, Math.ceil((x - R - X0) / C)); a <= Math.min(NX - 1, (x + R - X0) / C); a++) { const k = b * NX + a, d = Math.hypot(X0 + a * C - x, Z0 + b * C - z), v = y - H[k]; if (d > R || v > cap + .8 || v < -2.4) continue; const f = 1 - ease((d - hw - 5) / 10), g = 1 / (d * d + 3); let q = up.get(k); if (!q) up.set(k, q = [0, 0, 0, 1e9]); q[0] += v * g; q[1] += g; q[2] = Math.max(q[2], f); q[3] = Math.min(q[3], d - hw); } } }
  for (const [k, [v, g, f, d]] of up) { const x = X0 + k % NX * C, z = Z0 + (k / NX | 0) * C, y = v / g; if (Math.abs(y) > .4 && around(x, z, 7, (q, r) => !road.has(q) && !keep.has(q) && !q.un && q.c < 9 && r - q.w / 2 < Math.max(d, 0))) continue; H[k] += y * f; } // another street of its own height is nearer
  const flat = e => { const m = Math.ceil(e.L / 3) || 1; for (let i = 0; i <= m; i++) { const s = e.L * i / m; at(e, s, o); if (Math.abs(deck(e, s) - hg(o[0], o[1])) > .6) return false; } return true; };
  let n = 0; W.decks = W.decks.filter(e => {
    if (fly.has(e) || !mine(e) || keep.has(e) && !(e.ramp && flat(e))) return true;
    if (e.c < 9 || tied.has(e)) { const m = Math.ceil(e.L / 5) || 1; for (let i = 0; i <= m; i++) { const s = e.L * i / m; at(e, s, o); const d = deck(e, s) - hg(o[0], o[1]); if (e.c < 9 ? Math.abs(d) > 1.1 : d > 1.3) return true; } }
    e.br = 0; e.ramp = 0; e.Y = null; e.h0 = e.h1 = 0; n++; return false;
  });
  // a deck that is left ends where the land now is
  for (const e of W.decks) if (mine(e) && !fly.has(e)) for (const k of [0, 1]) { const N = k ? e.b : e.a; if (!W.nodeEdges[N].some(q => !q.br)) continue; const m = e.Y.length - 1, i = k ? e.k - 1 : 0, d = hg(e.P[2 * i], e.P[2 * i + 1]) - e.Y[k ? m : 0], R = Math.min(e.L, 30); if (Math.abs(d) < .05 || Math.abs(d) > 5.4) continue; for (let j = 0; j <= m; j++) e.Y[j] += d * (1 - ease((k ? m - j : j) / m * e.L / R)); }
  W.vaulted = false; W.plained = { was, down: n, crossing: keep.size, tied: tied.size };
}

// Last look at the decks, when the land lies as it will (called at the end of beds()). A driven deck begins and ends exactly on the street it joins, without a kink;
// a foot bridge that hangs lower over a carriageway than a walker is tall is none: it comes down before the kerb and crosses on the ground, or, if it is high enough to be one, keeps its height until it is over.
export function settle(W) {
  const o = [0, 0], move = (e, a, b, R0) => { const Y = e.Y, m = Y.length - 1, R = Math.min(e.L, R0); for (let j = 0; j <= m; j++) { const s = e.L * j / m; Y[j] += a * (1 - ease(s / R)) + b * (1 - ease((e.L - s) / R)); } e.h0 = Y[0]; e.h1 = Y[m]; }, drv = e => e.c < 9 && !e.tu, held = W.nodeEdges;
  // another street or a deck so near that the ground at this corner is a mixture (beds())
  const beside = (x, z, n) => { const T = new Set([-9, 9].flatMap(a => [-9, 9].map(b => Math.floor((z + b - W.Z0) / 200) * W.TX + Math.floor((x + a - W.X0) / 200)))); for (const t of T) for (const q of W.tileEdges[t] || []) { if (!q.H && !q.br || q.br && q.un || q.a === n || q.b === n) continue; const r = q.w / 2 + 12; for (let j = 1; j < q.k; j++) { const ax = q.P[2 * j - 2], az = q.P[2 * j - 1], bx = q.P[2 * j], bz = q.P[2 * j + 1]; if (Math.max(ax, bx) < x - r || Math.min(ax, bx) > x + r || Math.max(az, bz) < z - r || Math.min(az, bz) > z + r) continue; const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l)); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r) return true; } } return false; };
  W.settled = { joints: 0, bends: 0, down: 0, over: 0, shut: 0 };
  for (const e of W.decks) { if (!drv(e)) continue; const m = e.Y.length - 1, off = (n, i, y) => { if (!held[n].some(q => q !== e && drv(q) && !q.br)) return 0; const q = held[n].find(q => q !== e && drv(q) && !q.br && q.H), x = e.P[2 * i], z = e.P[2 * i + 1], d = (q && e.c > 1 && !beside(x, z, n) ? q.H[q.a === n ? 0 : q.H.length - 1] : W.h(x, z)) - y; return Math.abs(d) < .8 ? d : 0; }, a = off(e.a, 0, e.Y[0]), b = off(e.b, e.k - 1, e.Y[m]); if (Math.abs(a) + Math.abs(b) > .03) { move(e, a, b, 24); W.settled.joints++; } }
  // round a kink within a deck of more than 8 %: every point moves a little towards the middle of its neighbours, the ends stay
  for (const e of W.decks) { if (!drv(e) || e.L < 12) continue; const Y = e.Y, m = Y.length - 1, d = e.L / m; let hit = false; for (let t = 0; t < 12; t++) { let any = false; for (let j = 1; j < m; j++) { const k = Y[j - 1] + Y[j + 1] - 2 * Y[j]; if (Math.abs(k) / d > .08) { Y[j] += k * .3; any = hit = true; } } if (!any) break; } if (hit) W.settled.bends++; }
  // foot bridges (and yard lanes on stilts) over a carriageway
  let box = [0, 0, 0, 0]; const L = [], gather = e => { L.length = 0; box = [1e9, 1e9, -1e9, -1e9]; for (let j = 0; j < e.k; j++) { const x = e.P[2 * j], z = e.P[2 * j + 1]; box = [Math.min(box[0], x), Math.min(box[1], z), Math.max(box[2], x), Math.max(box[3], z)]; } const T = new Set(); for (const x of [box[0], (box[0] + box[2]) / 2, box[2]]) for (const z of [box[1], (box[1] + box[3]) / 2, box[3]]) for (const q of W.tileEdges[Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200)] || []) T.add(q);
    for (const q of T) { if (q === e || !drv(q) || q.a === e.a || q.a === e.b || q.b === e.a || q.b === e.b) continue; const r = q.w / 2 + .4; for (let j = 1; j < q.k; j++) { const ax = q.P[2 * j - 2], az = q.P[2 * j - 1], bx = q.P[2 * j], bz = q.P[2 * j + 1]; if (Math.max(ax, bx) > box[0] - r && Math.min(ax, bx) < box[2] + r && Math.max(az, bz) > box[1] - r && Math.min(az, bz) < box[3] + r) L.push([q, j, ax, az, bx - ax, bz - az, r]); } } };
  const street = (x, z) => { let y = null; for (const [q, j, ax, az, dx, dz, r] of L) { const l = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l)); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r) { const v = q.br ? deck(q, q.S[j - 1] + Math.sqrt(l) * t) : W.h(x, z); if (y === null || v > y) y = v; } } return y; };
  const plain = new Set(); for (const e of W.decks) {
    if (e.un || e.held || e.tu || !(e.c > 8 && e.c < 14 || e.c === 8 && e.L < 60)) continue; gather(e); if (!L.length) continue; const n = Math.max(3, Math.ceil(e.L / 1.5)), d = e.L / n, R = new Float64Array(n + 1).fill(NaN), G = new Float64Array(n + 1), y = new Float64Array(n + 1); let top = 0, low = 1e9, any = false;
    for (let j = 0; j <= n; j++) { at(e, d * j, o); y[j] = deck(e, d * j); G[j] = W.h(o[0], o[1]); top = Math.max(top, y[j] - G[j]); const r = street(o[0], o[1]); if (r !== null && r < y[j] + 1.5) { R[j] = r; if (y[j] - r < low) low = y[j] - r; any = true; } } if (!any || low > 4) continue;
    if (top < 2.2) { if (held[e.a].some(q => q !== e && q.br && !q.un && q.c < 9 && !(e.c === 8 && top < .8)) || held[e.b].some(q => q !== e && q.br && !q.un && q.c < 9 && !(e.c === 8 && top < .8))) continue; plain.add(e); continue; }
    if (e.c === 8) continue; const t = low < 2.3 ? .02 : 4.3, Z = y.slice(); for (let j = 0; j <= n; j++) if (R[j] === R[j] && y[j] - R[j] < 4.1) for (const k of t < 1 ? [j] : [j - 1, j, j + 1]) if (k > 0 && k < n) Z[k] = t < 1 ? R[j] + t : Math.max(Z[k], R[j] + t);
    // from there a slope as of steps to whatever comes next; the ends stay
    const g = .62 * d; if (t < 1) { const f = R.map((v, j) => v === v && y[j] - v < 4.1 ? 1 : 0); for (let p = 0; p < 2; p++) { for (let j = 1; j <= n; j++) if (!f[j]) Z[j] = Math.min(Z[j], Math.max(Z[j - 1] + g, G[j])); for (let j = n - 1; j >= 0; j--) if (!f[j]) Z[j] = Math.min(Z[j], Math.max(Z[j + 1] + g, G[j])); } if (Math.abs(Z[0] - y[0]) > .3 && held[e.a].some(q => q !== e && q.br) || Math.abs(Z[n] - y[n]) > .3 && held[e.b].some(q => q !== e && q.br)) continue; W.settled.down++; }
    else { for (let j = 1; j < n; j++) Z[j] = Math.max(Z[j], Z[j - 1] - g); for (let j = n - 1; j > 0; j--) Z[j] = Math.max(Z[j], Z[j + 1] - g); W.settled.over++; }
    e.Y = Float32Array.from(Z); e.h0 = Z[0]; e.h1 = Z[n];
  }
  for (const e of plain) { e.br = 0; e.ramp = 0; e.Y = null; e.h0 = e.h1 = 0; W.settled.down++; } if (plain.size) W.decks = W.decks.filter(e => !plain.has(e));
  // no lane for wheels where a great road leaves less than two metres above it
  for (const e of W.decks) if (!e.un && e.c < 4 && e.L < 30) for (let j = 1; j < 4; j++) { at(e, e.L * j / 4, o); for (const q of W.tileEdges[Math.floor((o[1] - W.Z0) / 200) * W.TX + Math.floor((o[0] - W.X0) / 200)] || []) if (q.c === 8 && !q.br && !q.tu && ![q.a, q.b].some(n => n === e.a || n === e.b)) for (let i = 1; i < q.k; i++) { const ax = q.P[2 * i - 2], az = q.P[2 * i - 1], dx = q.P[2 * i] - ax, dz = q.P[2 * i + 1] - az, l = dx * dx + dz * dz || 1, u = ((o[0] - ax) * dx + (o[1] - az) * dz) / l; if (u > 0 && u < 1 && Math.abs((o[0] - ax) * dz - (o[1] - az) * dx) / Math.sqrt(l) < 2 && deck(e, e.L * j / 4) - W.h(o[0], o[1]) < 2.2) { q.tu = 2; W.settled.shut++; } } }
}
