// Streets that were rebuilt after the map this city was made from. mend(W) runs right after the net is read: old pieces are taken out of it, new ones are added at the end,
// so that every other piece keeps its number. Outlines: OpenStreetMap, December 2026.
const away = new Set([38796, 38880, 38881, 38882, 38883, 38884, 38885, 38887, 38890, 38891, 38892, 38893, 38894, 38895, 38896, 38897, 38898, 38899, 38903, 39020, 39021, 132712]);
export function mend(W) {
  const E = W.edges, N = W.nodeEdges, line = (e, P) => { const k = P.length, A = new Float32Array(2 * k), S = new Float32Array(k); P.forEach((p, j) => { A[2 * j] = p[0]; A[2 * j + 1] = p[1]; if (j) S[j] = S[j - 1] + Math.hypot(p[0] - P[j - 1][0], p[1] - P[j - 1][1]); }); e.P = A; e.S = S; e.k = k; e.L = S[k - 1]; };
  if (E[38796]?.c !== 2 || E[132712]?.c !== 2) return; // another map
  const at = (e, b) => b ? [e.P[2 * e.k - 2], e.P[2 * e.k - 1]] : [e.P[0], e.P[1]], node = (e, b) => ({ id: b ? e.b : e.a, p: at(e, b) }), fresh = (x, z) => { N.push([]); return { id: N.length - 1, p: [x, z] }; };
  const add = (from, mid, to, w, n, c = 2) => { const e = { i: E.length, a: from.id, b: to.id, n, c, w, br: 0, tu: 0, ow: 4, un: 0, ramp: 0, Y: null, open: null, h0: 0, h1: 0 }; line(e, [from.p, ...mid, to.p]); E.push(e); N[from.id].push(e); N[to.id].push(e); return e; };
  const SQ = E[39018].n, RU = E[38885].n;
  // Republic Square and the head of Rustaveli Avenue: one round island with one tree, the way over the tunnels to the metro and back
  const R1 = node(E[38897], 0), R2 = node(E[38796], 0), far = node(E[38796], 1), tail = Array.from({ length: E[38796].k }, (_, j) => [E[38796].P[2 * j], E[38796].P[2 * j + 1]]).filter(p => p[0] > -672 && p[0] < far.p[0] - 1);
  const K1 = node(E[38887], 0), K2 = node(E[38885], 1), Q = node(E[39017], 0), S1 = node(E[39019], 1), yard = node(E[39073], 1), up = node(E[38379], 0), low = node(E[38380], 0);
  for (const i of away) { const e = E[i]; for (const n of [e.a, e.b]) N[n] = N[n].filter(q => q !== e); const p = at(e, 0); line(e, [p, [p[0] + .1, p[1]]]); e.c = 12; e.w = .1; e.n = 0; e.tu = 2; }
  const A = fresh(-690, -1047), B = fresh(-701, -1050.5), C = fresh(-733, -1049.5), D = fresh(-707, -1032), I = fresh(-692.5, -1039), F = fresh(-673, -1012), G = fresh(-717, -1066);
  add(R1, [], A, 10.1, RU); add(A, [[-694, -1054], [-696.5, -1058.5], [-702, -1064.5]], Q, 9.6, SQ); add(A, [[-695, -1049.3]], B, 7, RU); add(B, [[-711, -1050.5], [-722, -1050]], C, 7, RU);
  add(C, [[-741, -1050], [-751, -1051], [-768, -1053], [-782, -1056], [-791, -1059], [-799, -1063], [-810, -1068]], K2, 10.1, RU); add(K1, [[-795, -1053], [-786, -1049.5], [-776, -1046.5], [-768, -1044.5], [-741, -1039], [-717, -1035]], D, 10.1, RU);
  add(D, [[-698, -1028]], R2, 10.1, RU); add(R2, [[-684, -1019.5], [-678, -1015.5]], F, 10.1, RU); add(F, tail, far, 10.1, RU);
  add(D, [[-699, -1033.6], [-695, -1036]], I, 5, 0); add(I, [[-690.3, -1043]], A, 5, 0); add(B, [[-697, -1045]], I, 5, 0); add(I, [[-684, -1028.5], [-678, -1019]], F, 5, 0);
  line(E[39017], [Q.p, [-717, -1080], [-727, -1091.5], [-740, -1105], at(E[39017], 1)]);
  add(low, [[-934.5, -1196], [-931, -1200.3], [-926, -1203.6], [-917, -1206.4], [-900, -1209.4], [-882, -1212], [-870, -1212.6], [-860, -1210.4], [-850, -1204.6], [-841, -1196.6], [-837.3, -1193], [-782.3, -1137.8], [-765.5, -1120], [-750.5, -1103.5], [-735.5, -1088], [-723.5, -1075]], G, 4.6, SQ);
  add(G, [[-709.5, -1059]], B, 6, SQ); add(G, [[-722, -1061]], C, 5, SQ);
  add(S1, [[-847, -1213], [-855, -1217.6], [-863, -1219.6], [-873, -1220], [-885, -1219], [-897, -1217]], yard, 9.6, SQ); add(yard, [[-918, -1213.6], [-931, -1211.6], [-940, -1211.8]], up, 7.4, SQ);
  vakeSquare(E);
  kingRoad(W);
  garageRoad(W);
}
// The square by Vake Park: the bus roads round the green triangle are streets with kerbs, not service lanes (they keep their own line)
function vakeSquare(E) { for (const i of [33724, 33725, 33726, 33753, 33754, 33755, 33756, 33762, 33860]) { const e = E[i], x = e?.P[0], z = e?.P[1]; if (e?.c === 8 && x < -3990 && x > -4270 && z < -2040 && z > -2130) { e.c = 5; e.w = 5.6; } }
  // the bus road along the triangle keeps a step off the avenue, so that a whole kerbed strip lies between them and no slivers
  for (const i of [33755, 33756]) { const e = E[i]; if (e?.c !== 5 || e.w !== 5.6) continue; const P = e.P, S = e.S; for (let j = 1; j < e.k - 1; j++) { const x = P[2 * j], f = x > -4044 || x < -4174.5 ? 0 : x > -4050 || x < -4173.5 ? .6 : 1; P[2 * j] -= .5 * f; P[2 * j + 1] += (i === 33756 ? 1.5 : 1.2) * f; } for (let j = 1; j < e.k; j++) S[j] = S[j - 1] + Math.hypot(P[2 * j] - P[2 * j - 2], P[2 * j + 1] - P[2 * j - 1]); e.L = S[e.k - 1]; } }
// The climb from the embankment to the bridge below King David: one even slope of six per cent, the first 228 metres on columns along the foot of the hill. [metres from its foot, height]; the land is in kingrelief.js
const CLIMB = [[0, 403.55], [12, 403.75], [40, 404.9], [80, 407.2], [120, 409.6], [160, 412.1], [200, 414.7], [228, 416.55]];
function kingRoad(W) {
  const E = W.edges, L = [27335, 132652].map(i => E[i]), up = E[132653]; if (L.some(e => !e) || !up || Math.hypot(L[0].P[0] + 1433, L[0].P[1] + 2911) > 3 || Math.hypot(up.P[0] + 1326, up.P[1] + 2711) > 3) return; // another map
  const top = s => { let i = 1; while (i < CLIMB.length - 1 && CLIMB[i][0] < s) i++; const [a, p] = CLIMB[i - 1], [b, q] = CLIMB[i]; return p + (q - p) * Math.min(1, Math.max(0, (s - a) / (b - a))); }; let s0 = 0;
  for (const e of L) { const m = Math.ceil(e.L / 4); e.Y = Float32Array.from({ length: m + 1 }, (_, j) => top(s0 + e.L * j / m)); e.h0 = e.Y[0]; e.h1 = e.Y[m]; s0 += e.L; e.w = 13.4; e.sd = 1.3; e.ramp = e.un = 0; if (!e.br) { e.br = 1; W.decks.push(e); } } up.w = 13.4;
  const flat = E[132654]; if (flat?.br && Math.hypot(flat.P[0] + 1298, flat.P[1] + 2728) < 3) { flat.br = flat.ramp = flat.un = 0; flat.Y = null; flat.h0 = flat.h1 = 0; W.decks = W.decks.filter(e => e !== flat); } // the embankment itself is no bridge
}
// Beside the Radisson, on the Rustaveli side: the way up from the embankment ends on the square; its last seventeen metres lie on the ground there and need no cutting with parapets across the road
function garageRoad(W) { const e = W.edges[38874]; if (!e?.un || Math.hypot(e.P[0] + 651, e.P[1] + 1120) > 4) return; e.un = e.br = e.ramp = 0; e.Y = e.open = null; e.h0 = e.h1 = 0; W.decks = W.decks.filter(q => q !== e); }
