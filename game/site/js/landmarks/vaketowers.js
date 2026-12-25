// The tall houses of Chavchavadze Avenue that everybody knows: Liberty Tower with its red portal, the leaning İşbank house beside it, the yellow and grey Wissol tower at Vake Park,
// Pixel with its tilted panes, and the lawn before the Axis Towers with the poet's monument and the stairs down to the underpass.
// Plans: OpenStreetMap (ODbL). Looks: own reading of street photographs of 2017 to 2019; the leaning house was still a shell then, its finish is a guess. Letters are our own type.
import * as T from '../../lib/three.module.js';
import { W } from '../world.js';
import { shared } from '../sky.js';
import { S, GL, Place } from './iveria.js';
import { Spot, free, bench, lamp, figure, lawn, cleared, inHouse } from './stadium.js';
import { fell } from './oldchurches.js';
import { others, stand, front, exitSign } from './metro.js';
import { wall as stopWall } from '../solids.js';

const { hypot, sin, cos, PI, max, min, floor, round } = Math, mix = (a, b, t) => a + (b - a) * t, hash = n => { const q = sin(n * 127.1) * 43758.5453; return q - floor(q); };
const O = { x: -3930, y: 485, z: -1975 }, PX = { x: -2605, y: 0, z: -1719 };     // Liberty, İşbank and Wissol are one place, Pixel another

// ---------- walls. A side runs from p to q, left to right for somebody looking at it from outside; u along it, y up, k metres in front
const side = (p, q) => { const L = hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L; return { L, P: (u, y, k = 0) => [p[0] + dx * u - dz * k, y, p[1] + dz * u + dx * k], a: Math.atan2(-dz, dx) }; };
const face = (s, F, u0, u1, y0, y1, k = 0, k1 = k) => s.quad(F.P(u0, y0, k), F.P(u1, y0, k1), F.P(u1, y1, k1), F.P(u0, y1, k), [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
// a slab in front of a side; ends and lids as asked: t top, b bottom, l left, r right
const slab = (s, F, u0, u1, y0, y1, k, w = 'tblr') => { face(s, F, u0, u1, y0, y1, k); const P = F.P; if (w.includes('t')) s.quad(P(u0, y1, k), P(u1, y1, k), P(u1, y1), P(u0, y1)); if (w.includes('b')) s.quad(P(u0, y0), P(u1, y0), P(u1, y0, k), P(u0, y0, k), 0, [.5, .5, .8, .8]); if (w.includes('l')) s.quad(P(u0, y0), P(u0, y0, k), P(u0, y1, k), P(u0, y1)); if (w.includes('r')) s.quad(P(u1, y0, k), P(u1, y0), P(u1, y1), P(u1, y1, k)); };
// single window: a pane with its frame, lit now and then
const WIN = (w, h, seed, frame = 0x4a4c4e) => GL(frame, w, h, 0, 3, 0x56666e, seed);
const pane = (g, F, u, y, w, h, k, seed, frame) => { g.mat(WIN(w, h, seed, frame)); g.quad(F.P(u, y, k), F.P(u + w, y, k), F.P(u + w, y + h, k), F.P(u, y + h, k), [[0, 0], [w, 0], [w, h], [0, h]]); };

// ---------- letters: one sheet, one mesh a place, plain type
const ROWS = [['ვისოლი', '#ffb21e'], ['WISSOL', '#ffb21e'], ['ლიბერთი', '#ffffff'], ['LIBERTY TOWER', '#ffffff'], ['იშბანკი  ISBANK', '#ffffff'], ['PIXEL', '#ffffff'], ['პიქსელი', '#ffffff'], ['AXIS TOWERS', '#ffffff']];
let sheet = null; const WIDE = [];
function type() {
  if (sheet) return sheet; const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => { g.clearRect(0, 0, 1024, 1024); g.textBaseline = 'middle'; g.textAlign = 'left'; ROWS.forEach(([s, col], i) => { g.fillStyle = col; g.globalAlpha = .012; g.fillRect(0, i * 128, 1024, 128); g.globalAlpha = 1; g.font = '700 92px "Borbali Sans","Noto Sans Georgian","DejaVu Sans",sans-serif'; const w = g.measureText(s).width || 500; WIDE[i] ||= min(1000, w); g.save(); g.translate(8, i * 128 + 66); g.scale(WIDE[i] / w, 1); g.fillText(s, 0, 0); g.restore(); }); t.needsUpdate = true; };
  draw(); document.fonts?.ready?.then?.(draw); sheet = new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, alphaTest: .35, roughness: .5 }); return sheet;
}
// L: [row, side, middle u, foot y, height of the letters, k]
function letters(L) {
  const m = type(), P = [], N = [], U = [], I = []; for (const [i, F, u, y, h, k] of L) { const w = WIDE[i] / 92 * h, b = P.length / 3, a = F.P(0, 0, 0), n = F.P(0, 0, 1), d = [n[0] - a[0], 0, n[2] - a[2]], q = h * .195; for (const [x, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(...F.P(u + (x - .5) * w, y + (v ? h + q : -q), k)); N.push(...d); U.push((8 + x * WIDE[i]) / 1024, 1 - (i * 128 + (v ? 2 : 126)) / 1024); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return new T.Mesh(g, m);
}

const rel = (o, L) => L.map(p => [p[0] - o.x, p[1] - o.z]), FELT = S(0x55575a, -1, .9), WHITE = S(0xe4e6e6, -3, .4, .1), RED = S(0xb71f24, -1, .42, .1);
const lid = (s, P, y) => { s.mat(FELT); s.lid(P, y); };

// ---------- Liberty Tower: two blue glass bays with a white ladder of bands between them, on a dark podium under a folded red portal
const LB = rel(O, [[-3879.4, -1994.1], [-3927.1, -2000.5], [-3929.6, -1982], [-3881.9, -1975.6]]), LN = side(LB[0], LB[1]), LW = side(LB[1], LB[2]), LS = side(LB[2], LB[3]), LE = side(LB[3], LB[0]), LH = 58, FH = 3.5;
function* liberty(s, g, near) {
  const blue = GL(0x9fb6c0, 1.5, FH, .9, 1, 0x86bcd6, .21), ladder = GL(0xe9ebea, 1.6, FH, 1.75, 0, 0x5f8297, .37), n = near ? 8 : 4, y0 = 13.4;
  const bay = (F, a, b, bow, top) => { g.mat(blue); for (let i = 0; i < n; i++) { const u = mix(a, b, i / n), v = mix(a, b, (i + 1) / n), k = t => bow * (1 - (2 * t - 1) ** 2); face(g, F, u, v, y0, top, k(i / n) + .02, k((i + 1) / n) + .02); } };
  bay(LN, .9, 12, .5, LH); bay(LN, 21.4, 47.2, 1.5, LH + 1.6); g.mat(ladder); face(g, LN, 12.8, 20.6, y0, LH - 1, .1); bay(LW, .8, 5.6, .5, LH); bay(LW, 6.6, 12.2, .7, LH); bay(LW, 13.2, 17.9, .5, LH);
  g.mat(ladder); face(g, LS, 15, 31, 0, LH - 1, .1); g.mat(blue); face(g, LS, .9, 14.2, 0, LH, .1); face(g, LS, 31.8, 47.2, 0, LH, .1); face(g, LE, .8, 9.5, y0, LH, .1); g.mat(ladder); face(g, LE, 10.3, 17.9, y0, LH, .1);
  s.mat(WHITE); for (const [F, U, d] of [[LN, [[0, .9], [12, 12.8], [20.6, 21.4], [47.2, 48.13]], .8], [LW, [[0, .8], [5.6, 6.6], [12.2, 13.2], [17.9, 18.67]], .9], [LS, [[0, .9], [14.2, 15], [31, 31.8], [47.2, 48.13]], .35], [LE, [[0, .8], [9.5, 10.3], [17.9, 18.67]], .35]]) for (const [a, b] of U) slab(s, F, a, b, F === LS ? -6 : y0 - .4, LH + .9, d, 'tlr');
  for (const [F, a, b, h] of [[LN, 0, 21.4, LH], [LN, 21.4, 48.1, LH + 1.6], [LW, 0, 18.67, LH], [LS, 0, 48.1, LH], [LE, 0, 18.67, LH]]) slab(s, F, a, b, h, h + .9, F === LN && a ? 1.6 : .6);
  lid(s, LB, LH + .3); s.mat(S(0xb9bfc0, -3, .5, .2)); s.ring(LB.map(p => { const c = LB.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]); return [mix(c[0], p[0], .55), mix(c[1], p[1], .5)]; }), LH, LH + 4, true); yield;
  // podium: dark glass, white course above it on the west side
  g.mat(GL(0x2c3236, 1.8, 4.4, .5, 1, 0x4b6470, .62)); face(g, LN, 0, LN.L, 0, 11.4, 2.4); face(g, LW, 0, LW.L, 0, 11.6, .3); face(g, LE, 0, LE.L, 0, y0, .15); s.mat(S(0x8f8c86, 10, .8)); for (const F of [LN, LW, LE]) face(s, F, 0, F.L, -9, .02, F === LN ? 2.5 : .4); face(s, LS, 0, LS.L, -9, .02, .12); s.mat(WHITE); slab(s, LW, 0, LW.L, 11.6, 14, .8); s.mat(FELT); s.quad(LN.P(0, 11.4, 2.4), LN.P(LN.L, 11.4, 2.4), LN.P(LN.L, 11.4), LN.P(0, 11.4)); s.mat(S(0x2c3236, -1, .4, .3)); for (const u of [0, LN.L]) { const a = LN.P(u, 0, 2.4), b = LN.P(u, 0), c = LN.P(u, 11.4), d = LN.P(u, 11.4, 2.4); u ? s.quad(a, b, c, d) : s.quad(b, a, d, c); }
  // the portal: a band that rises to the west and falls to the ground there in a wedge
  const K = 5.2, Q = [[-1, 9.5], [44.2, 10.7], [49, 0], [50.6, 0], [50.6, 13.9], [-1, 12]]; s.mat(RED); const tri = T.ShapeUtils.triangulateShape(Q.map(p => new T.Vector2(...p)), []); for (const k of [K, 2.45]) for (const t of tri) { const [a, b, c] = t.map(i => LN.P(Q[i][0], Q[i][1], k)); k === K ? s.quad(a, b, c, c) : s.quad(c, b, a, a); } for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; s.quad(LN.P(a[0], a[1], K), LN.P(a[0], a[1], 0), LN.P(b[0], b[1], 0), LN.P(b[0], b[1], K)); }
  if (near) { s.mat(S(0xfff0d8, -1, .5, 0, 7)); for (let u = 3; u < 44; u += 4.1) { const y = 9.5 + (u + 1) / 45.2 * 1.2 - .03; s.quad(LN.P(u, y, 3.2), LN.P(u + .5, y, 3.2), LN.P(u + .5, y, 3.7), LN.P(u, y, 3.7)); } } yield;
}

// ---------- the leaning house: a dark glass front that hangs over the pavement, pale gables pierced with small squares
const IT = rel(O, [[-3834.9, -1989.8], [-3872.8, -1995.1], [-3878.8, -1955], [-3849.6, -1952.4]]), IB = rel(O, [[-3841.8, -1986], [-3871.6, -1990.2], [-3877.4, -1955.2], [-3851.6, -1952.7]]), IH = 33;
function* leaning(s, g, near) {
  const at = (i, u, v) => { const j = (i + 1) % 4, t = [mix(IT[i][0], IT[j][0], u), mix(IT[i][1], IT[j][1], u)], b = [mix(IB[i][0], IB[j][0], u), mix(IB[i][1], IB[j][1], u)], y = v * IH, w = i ? 0 : 2.4 * sin(u * PI) * v, l = hypot(IT[j][0] - IT[i][0], IT[j][1] - IT[i][1]), nx = -(IT[j][1] - IT[i][1]) / l, nz = (IT[j][0] - IT[i][0]) / l; return (k = 0) => [mix(b[0], t[0], v) + nx * (k - w), y - (i ? 0 : 1.6 * sin(u * PI) * v), mix(b[1], t[1], v) + nz * (k - w)]; };
  const W_ = [38.3, 40.5, 29.3, 40.2], cell = (q, i, u0, u1, v0, v1, k = 0) => q.quad(at(i, u0, v0)(k), at(i, u1, v0)(k), at(i, u1, v1)(k), at(i, u0, v1)(k), [[u0 * W_[i], v0 * IH], [u1 * W_[i], v0 * IH], [u1 * W_[i], v1 * IH], [u0 * W_[i], v1 * IH]]);
  const pale = S(0xcfccc2, -2, .62), dark = GL(0x2b3034, 1.5, 3.9, .7, 1, 0x4e626c, .44), n = near ? 10 : 5;
  for (let i = 0; i < n; i++) { g.mat(dark); cell(g, 0, i / n, (i + 1) / n, .13, .915); g.mat(GL(0x24282b, 2.4, 4.3, .3, 1, 0x6e8792, .73)); cell(g, 0, i / n, (i + 1) / n, 0, .13, -1.2); s.mat(pale); cell(s, 0, i / n, (i + 1) / n, .915, 1, .15); }
  s.mat(S(0x2b3034, -1, .6)); s.quad(at(0, 0, .13)(-1.2), at(0, 1, .13)(-1.2), at(0, 1, .13)(0), at(0, 0, .13)(0)); s.mat(pale); for (const i of [1, 3]) for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) cell(s, i, a / 6, (a + 1) / 6, b / 5, (b + 1) / 5);     /* a twisted plane: cut finely, or the panes sink into it */ g.mat(GL(0xcfccc2, 1.5, 3.9, 1.5, 0, 0x5f7682, .15)); cell(g, 2, 0, 1, 0, 1); lid(s, IT, IH - .9); s.mat(S(0x77746d, 2, .85)); s.ring(IB, -9, .02, false); yield;
  // the front's frame along both slanting edges
  s.mat(pale); for (const [a, b] of [[0, .035], [.965, 1]]) cell(s, 0, a, b, 0, 1, .2);
  const m = near ? 13 : 7, r = near ? 11 : 6; for (const i of [1, 3]) for (let a = 0; a < m; a++) for (let b = 0; b < r; b++) { const h = hash(a * 17 + b * 71 + i * 5), h2 = hash(a * 3.7 + b * 9.1 + i); if (h < .2) continue; const w = (h > .62 ? 1.55 : .95) * (near ? 1 : 1.5), u = (a + .15 + h2 * .4) / m, v = .1 + (b + .15 + hash(h * 99) * .4) / r * .86; g.mat(WIN(w, w, hash(a + b * 13) * .9)); const u1 = u + w / W_[i], v1 = v + w / IH; if (u1 > .97 || v1 > .97) continue; g.quad(at(i, u, v)(.12), at(i, u1, v)(.12), at(i, u1, v1)(.12), at(i, u, v1)(.12), [[0, 0], [w, 0], [w, w], [0, w]]); }
  if (near) { s.mat(S(0x26292b, -1, .5)); for (let i = 0; i < 26; i++) { const u = .05 + i / 26 * .9, h = hash(i * 3.3); cell(s, 0, u, u + .012 + h * .01, .94, .955 + h * .03, .18); } } yield;
}

// ---------- Wissol: a yellow drum with small square windows to the east, round balconies at its sides, grey storeys striped with rough stone, long curved loggias to the west
const WC = [-3979.9 - O.x, -1961.3 - O.z], WA = .121, WY = 474 - O.y, WF = 3.2, WN = 19, WH = WF * WN;
const wp = (a, b) => [WC[0] + a * cos(WA) - b * sin(WA), WC[1] + a * sin(WA) + b * cos(WA)], arc = (fn, n) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const drum = t => { const a = mix(1.02, -1.02, t); return [-3.6 + 16.4 * cos(a), 11 * sin(a) / sin(1.02)]; };      // from the south to the north, as seen from the east: left to right
const west = t => { const a = mix(-1, 1, t); return [3.4 - 14.6 * cos(a) - .3, 15 * sin(a) / sin(1)]; };
function* wissol(s, g, near) {
  const Y = WY, yel = S(0xcbb67f, 0, .85), grey = S(0xa9a49a, 0, .85), stone = S(0x8b8781, 11, .9), dk = S(0x2a2a29, -1, .9), y1 = Y + WH, nd = near ? 14 : 7;
  const D = arc(drum, nd).map(p => wp(...p)), Wt = arc(west, near ? 14 : 8).map(p => wp(...p)); let L = 0; const run = Q => { const U = [0]; for (let i = 1; i < Q.length; i++) U.push(U[i - 1] + hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); return U; };
  const band = (q, Q, a, b, k = 0) => { const U = run(Q); for (let i = 1; i < Q.length; i++) { const F = side(Q[i - 1], Q[i]), w = U[i] - U[i - 1]; q.quad(F.P(0, a, k), F.P(w, a, k), F.P(w, b, k), F.P(0, b, k), [[U[i - 1], a], [U[i], a], [U[i], b], [U[i - 1], b]]); } };
  // drum
  s.mat(yel); band(s, D, Y - 4, y1 + 1.2); const U = run(D), DL = U.at(-1), on = (u, k) => { let i = 1; while (i < U.length - 1 && U[i] < u) i++; const F = side(D[i - 1], D[i]); return [F, u - U[i - 1], k]; };
  for (let f = 0; f < WN; f++) { const y = Y + f * WF; if (near) { s.mat(S(0x9a8654, -1, .9)); band(s, D, y, y + .07, .012); } if (f) for (const c of near ? [.2, .265, .33, .6, .665, .73] : [.23, .3, .63, .7]) { const w = near ? .95 : 1.25, [F, u] = on(c * DL, 0); pane(g, F, u - w / 2, y + 1.15, w, w, .05, hash(f * 7 + c * 50) * .95, 0x5a5348); } } yield;
  // grey core behind the balconies, flat fronts to the south and the north
  const box = [[7.2, 15], [-4.6, 15], [-4.6, -15], [7.2, -15]].map(p => wp(...p)), SF = side(box[1], box[0]), NF = side(box[3], box[2]), top7 = Y + WF * 8; const ES = side(box[0], wp(7.2, 10.8)), EN = side(wp(7.2, -10.8), box[3]);
  for (const F of [SF, NF]) for (let f = -1; f < 8; f++) { const y = Y + f * WF, e = f < 0 ? 0 : 1; s.mat(grey); slab(s, F, 0, F.L, y, y + (e ? 1.35 : WF), .9, 'lr' + (f === 7 ? '' : '')); if (!e) continue; s.mat(stone); slab(s, F, 0, F.L, y + 1.35, y + WF, .8, 'lr'); for (const u of [2.3, 6.4, 9.6]) if (f || F === NF) pane(g, F, u - .7, y + 1.1, 1.4, 1.75, .95, hash(f * 3 + u), 0xe2e1dc); }
  s.mat(grey); for (const F of [SF, NF]) { s.quad(F.P(0, top7, .9), F.P(F.L, top7, .9), F.P(F.L, top7), F.P(0, top7)); slab(s, F, 0, F.L * .62, top7, y1 - 2, .35, 'tlr'); s.mat(yel); face(s, F, F.L * .62, F.L, top7, y1 + 1.2); s.mat(grey); for (let f = 8; f < WN; f++) { const y = Y + f * WF; pane(g, F, F.L * .7, y + .9, 1.5, 1.7, .05, hash(f * 11 + F.L), 0xe2e1dc); if (f < 11) { s.mat(grey); slab(s, F, F.L * .62, F.L, y, y + 1.2, .9); } } } for (const F of [ES, EN]) { s.mat(grey); face(s, F, 0, F.L, Y - 4, y1); } yield;
  // western loggias: dark slots between grey parapets that follow the curve
  g.mat(GL(0x9d988e, 2.4, WF, 1.3, 0, 0x33424a, .55)); band(g, Wt, Y, y1); s.mat(grey); band(s, Wt, Y - 6, Y + .02, .02); for (let f = 0; f < WN; f += near ? 1 : 2) { const y = Y + f * WF; s.mat(grey); if (near) { band(s, Wt, y - .05, y + 1.2, .75); const V = Wt.length; for (let i = 1; i < V; i++) { const F = side(Wt[i - 1], Wt[i]); s.quad(F.P(0, y + 1.2, .75), F.P(F.L, y + 1.2, .75), F.P(F.L, y + 1.2), F.P(0, y + 1.2)); s.quad(F.P(0, y - .05), F.P(F.L, y - .05), F.P(F.L, y - .05, .75), F.P(0, y - .05, .75), 0, [.4, .4, .7, .7]); } } if (f % 6 === 5) yield; }
  // round balconies in four stacks; the upper storeys of the southern pair are closed drums
  const nb = near ? 9 : 5; for (const [a, b, shut] of [[7.6, 13.2, 14], [7.6, -13.2, 14]]) { const c = wp(a, b), R = 1.95, C = arc(t => { const q = mix(1.45, -1.45, t) + (-WA); return [c[0] + R * cos(q), c[1] + R * -sin(q) * -1]; }, nb); for (let f = 1; f < WN; f++) { const y = Y + f * WF; if (!near && f % 2) continue; s.mat(yel); if (f >= shut) { band(s, C, y, y + WF * (near ? 1 : 2)); } else { band(s, C, y - .1, y + 1.15); s.mat(S(0x8f7a45, 0, .9)); s.lid(C, y + .1); s.mat(S(0x6d5e38, 0, .9)); const i0 = s.n; for (const p of C) s.v([p[0], y - .1, p[1]], [0, -1, 0], p[0], p[1], .5); for (let i = 1; i + 1 < C.length; i++) s.I.push(i0, i0 + i, i0 + i + 1, i0, i0 + i + 1, i0 + i); if (near) { const F = b > 0 ? ES : EN; pane(g, F, F.L / 2 - .7, y + .1, 1.4, 2.2, .04, hash(f * 5 + b), 0xe2e1dc); } } } s.mat(yel); s.lid(C, y1); yield; }
  // recessed kitchens' balconies beside the drum
  if (near) for (const [p, q] of [[wp(7.2, 11), wp(6.2, 9.9)], [wp(6.2, -9.9), wp(7.2, -11)]]) { const F = side(p, q); for (let f = 1; f < WN; f++) { const y = Y + f * WF; s.mat(yel); slab(s, F, 0, F.L, y, y + 1.2, 1.3); } }
  // roof: parapet, two set back storeys, water tank house
  const R = [...D, wp(7.2, -15), wp(-4.6, -15), ...Wt.slice(1, -1), wp(-4.6, 15), wp(7.2, 15)]; lid(s, R, y1); s.mat(yel); const I = R.map(p => [mix(WC[0], p[0], .74), mix(WC[1], p[1], .74)]); s.ring(I, y1, y1 + 5.6, false); lid(s, I, y1 + 5.4); s.mat(grey); s.ring(I.map(p => [mix(WC[0], p[0], 1.05), mix(WC[1], p[1], 1.05)]), y1 + 5.2, y1 + 5.9, true); s.turn(...WC, [[3.6, y1 + 5.8], [3.6, y1 + 9.4], [3.9, y1 + 9.4], [3.9, y1 + 9.8], [0, y1 + 9.8]], near ? 16 : 8);
  g.mat(GL(0x77736a, 1.6, 2.8, .9, 0, 0x4b5f6a, .8)); for (let i = 0; i < I.length; i += 3) { const F = side(I[i], I[(i + 1) % I.length]); if (F.L > 1.5 && F.L < 9) face(g, F, .2, F.L - .2, y1 + .6, y1 + 5, .04); }
  // entrance to the south
  s.mat(S(0x9aa0a2, -1, .4, .3)); slab(s, SF, 2, 8.4, Y + 3.7, Y + 4.7, 2.2); slab(s, SF, 2, 8.4, Y + 7.4, Y + 8.4, 1.2); g.mat(GL(0x3b4246, 1.6, 3.4, 0, 1, 0x7fa9bd, .7)); face(g, SF, 2.4, 7.8, Y, Y + 3.7, 1); face(g, SF, 3, 7.4, Y + 4.8, Y + 7.3, 1); yield;
}

// ---------- Pixel: a grid of small square panes and pale panels, each tilted on its own, with some deep dark holes; shops behind a slit at its foot
const PP = rel(PX, [[-2576.8, -1737.1], [-2621.5, -1748.6], [-2633.6, -1701.6], [-2588.9, -1690.1]]), PH = 36;
function* pixel(s, g, near) {
  const cw = near ? 2.3 : 4.6, ch = near ? 1.9 : 3.8, y0 = 5; for (let e = 0; e < 4; e++) {
    const F = side(PP[e], PP[(e + 1) % 4]), nx = round(F.L / cw), ny = round((PH - y0) / ch), w = F.L / nx, h = (PH - y0) / ny, HO = e < 2 ? [[.22, .1, .09, .13], [.5, .06, .13, .17], [.4, .45, .06, .16], [.33, .72, .07, .15], [.74, .3, .06, .2], [.68, .72, .1, .1]] : [[.3, .3, .08, .15], [.7, .6, .08, .12]];
    s.mat(S(0x5e6163, -1, .8)); face(s, F, 0, F.L, y0, PH, -.05); g.mat(GL(0x3a3f42, 2.8, 4.6, .4, 1, 0x7d949e, .33 + e * .1)); face(g, F, 0, F.L, 0, y0, -1.6); s.mat(S(0x74716b, 10, .85)); face(s, F, -1, F.L + 1, -8, .02, .1); s.mat(S(0x4c4e50, -1, .7)); s.quad(F.P(0, y0, -1.7), F.P(F.L, y0, -1.7), F.P(F.L, y0), F.P(0, y0)); if (near) { s.mat(S(0xa9aaa8, 2, .7)); for (let u = .4; u < F.L; u += 7.2) slab(s, F, u, u + .5, 0, y0, -.2, ''); }
    for (let j = 0; j < ny; j++) { const off = j % 2 ? w * .5 : 0; for (let i = -1; i < nx; i++) { const u = max(0, i * w + off), v = min(F.L, i * w + off + w * .97); if (v - u < .4) continue; const y = y0 + j * h, m = (u + v) / 2 / F.L, t = (y + h / 2 - y0) / (PH - y0), id = i * 13 + j * 57 + e * 131, r = hash(id); if (HO.some(q => m > q[0] && m < q[0] + q[2] && t > q[1] && t < q[1] + q[3])) { g.mat(GL(0x2a2d2f, 2.3, 3.8, .3, 1, 0x3a464c, .5)); face(g, F, u, v, y, y + h, -.02); continue; }
      const up = .1 + r * .42, dn = .02 + hash(id + 5) * .16, A = [F.P(u, y, dn), F.P(v, y, dn), F.P(v, y + h * .97, up), F.P(u, y + h * .97, up)], uv = [[0, 0], [v - u, 0], [v - u, h], [0, h]]; if (hash(id + 9) < .46) { g.mat(GL(0x9da3a5, max(1, v - u), h, 0, 3, 0x7f9aa6, hash(id + 2))); g.quad(...A, uv); } else { const c = .82 + .3 * hash(id + 3); s.mat(S(new T.Color(0xa5a9ab).multiplyScalar(c * c), -1, .42, .25)); s.quad(...A); } if (near) { s.mat(S(0x83878a, -1, .6)); s.quad(F.P(u, y + h * .97, up), F.P(v, y + h * .97, up), F.P(v, y + h * .97), F.P(u, y + h * .97)); } } if (near && j % 6 === 5) yield; }
  } lid(s, PP, PH - .1); const c = [0, 1].map(i => PP.reduce((a, p) => a + p[i] / 4, 0)), I = PP.map(p => [mix(c[0], p[0], .66), mix(c[1], p[1], .66)]); g.mat(GL(0x8d9395, 1.6, 3.6, .8, 0, 0x5c7480, .66)); g.ring(I, PH - .1, PH + 3.6); lid(s, I, PH + 3.6); s.mat(S(0x9da3a5, -3, .5, .2)); s.ring(I.map(p => [mix(c[0], p[0], 1.04), mix(c[1], p[1], 1.04)]), PH + 3.5, PH + 4, true); yield;
}

// ---------- the lawn before the Axis Towers
const AX = { x: -3783, z: -2030, r: 34 }, LAWN = [[-3795.9, -2040.7], [-3791, -2043.3], [-3784.3, -2044.5], [-3778.4, -2043.6], [-3772.8, -2040.6], [-3768.5, -2036.1], [-3766.2, -2030.1], [-3766, -2024.9], [-3766.8, -2020], [-3767.8, -2016.9], [-3769.8, -2013.8], [-3785.8, -2018], [-3805, -2023.9], [-3803.2, -2030.7], [-3799.8, -2036.8]], MON = [-3782.5, -2031];
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const TOY = Math.atan2(8, 27);     // the monument looks to the avenue, over the path
function* court(k, near) {
  const y0 = W.h(AX.x, AX.z), H = (x, z) => W.h(x, z) - y0, V = (p, d = 0) => [p[0] - AX.x, H(p[0], p[1]) + d, p[1] - AX.z];
  // granite kerb round the grass, cut finely enough to lie on the land; gap where the path comes in
  const n = LAWN.length; for (let i = 0; i < n; i++) { const a = LAWN[i], b = LAWN[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), m = max(1, round(l / 3)), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (let j = 0; j < m; j++) { const at = (t, o) => [a[0] + (b[0] - a[0]) * t - uz * o, a[1] + (b[1] - a[1]) * t + ux * o], p = j / m, q = (j + 1) / m, c = at((p + q) / 2, 0); if (hypot(c[0] + 3785.5, c[1] + 2018) < 3) continue; k.s('ashlar', 0xb4b0a7); for (const o of [.17, -.17]) k.q(V(at(p, o), -.2), V(at(q, o), -.2), V(at(q, o), .26), V(at(p, o), .26), [-uz * o, 0, ux * o]); k.q(V(at(p, -.17), .26), V(at(q, -.17), .26), V(at(q, .17), .26), V(at(p, .17), .26), [0, 1, 0]); } } yield;
  // round paved place under the monument, a path to the avenue
  const ring = (r0, r1, d, m) => { for (let i = 0; i < m; i++) { const a = i / m * 2 * PI, b = (i + 1) / m * 2 * PI, P = (r, t) => V([MON[0] + sin(t) * r, MON[1] + cos(t) * r], d); k.q(P(r0, a), P(r0, b), P(r1, b), P(r1, a), [0, 1, 0]); } }; k.s('pave', 0xb7b1a3); ring(1, 4.6, .07, near ? 28 : 12); k.s('pave', 0x8d877c); ring(4.6, 5.1, .1, near ? 28 : 12);
  { const e = [-3786, -2017.4], l = hypot(e[0] - MON[0], e[1] - MON[1]), dx = (e[0] - MON[0]) / l, dz = (e[1] - MON[1]) / l; k.s('pave', 0xb7b1a3); for (let t = 4.8; t < l - .2; t += 2) { const P = (u, w) => V([MON[0] + dx * u - dz * w, MON[1] + dz * u + dx * w], .07), v = min(l, t + 2); k.q(P(t, -1.3), P(v, -1.3), P(v, 1.3), P(t, 1.3), [0, 1, 0]); } }
  // the poet: bronze on a tall block of grey granite (figure and plinth from the map's word "statue" only)
  k.push(MON[0] - AX.x, H(...MON), MON[1] - AX.z, TOY); k.s('ashlar', 0x9a958c).box(-1.6, 1.6, -.5, .3, -1.6, 1.6).box(-1.2, 1.2, .3, .55, -1.2, 1.2); k.s('ashlar', 0x6f6b66).box(-.72, .72, .55, 2.75, -.72, .72).box(-.84, .84, 2.75, 2.95, -.84, .84, ''); if (near) { figure(k, 2.95, 1.6, 0x4a4637); k.s('metal', 0xa8925a).box(-.42, .42, 1.6, 1.98, .72, .745, 'k'); } else k.s('metal', 0x4a4637).box(-.42, .42, 2.95, 5.4, -.3, .3).box(-.18, .18, 5.4, 6, -.16, .16); k.pop(); yield;
  if (near) for (const a of [TOY + 1.1, TOY - 1.1, TOY + 2.2, TOY - 2.2]) { const p = [MON[0] + sin(a) * 4, MON[1] + cos(a) * 4]; bench(k, p[0] - AX.x, H(...p) + .07, p[1] - AX.z, a + PI); }
  // flower bed towards the avenue
  if (near) for (let i = 0; i < 70; i++) { const a = TOY + PI + (hash(i) - .5) * 2.4, r = 5.7 + hash(i + 90) * 1.5, p = [MON[0] + sin(a) * r, MON[1] + cos(a) * r], y = H(...p); k.s('rough', [0xb8323a, 0xd8b23a, 0xd9d2de][i % 3]).box(p[0] - AX.x - .16, p[0] - AX.x + .16, y, y + .34, p[1] - AX.z - .16, p[1] - AX.z + .16); }
  for (const [x, z] of [[-3796.5, -2036], [-3770.5, -2034], [-3772.5, -2018.5], [-3797, -2025], [-3780, -2047.6], [-3762.4, -2024]]) if (free(x, z, .4) || hypot(x - MON[0], z - MON[1]) < 14) { k.push(x - AX.x, H(x, z), z - AX.z); k.s('metal', 0x35393b).cyl(0, 0, -.2, .35, .1, .08, 8).cyl(0, 0, .35, 4.2, .05, .045, near ? 8 : 4, false); k.s('lamp', 0xfff0d2); k.r = .8; k.cyl(0, 0, 4.2, 4.6, .13, .2, near ? 10 : 5, false); k.s('metal', 0x35393b).cyl(0, 0, 4.6, 4.68, .3, .22, near ? 10 : 5); k.pop(); } yield;
  // flags and barriers of the drive
  for (let i = 0; i < 3; i++) { const p = [-3762.3 + i * 1.7, -2045.4 - i * 1.3], y = H(...p); k.s('metal', 0xc9cccc).cyl(p[0] - AX.x, p[1] - AX.z, y - .2, y + 9, .07, .04, 6); k.s('paint', [0xe9e7e0, 0x223a5a, 0xe9e7e0][i]).box(p[0] - AX.x + .05, p[0] - AX.x + 1.6, y + 7.7, y + 8.8, p[1] - AX.z - .015, p[1] - AX.z + .015, ''); }
  for (const [x, z, a] of [[-3776.6, -2003.4, 1.1], [-3797.5, -2052.3, 2.8]]) { k.push(x - AX.x, H(x, z), z - AX.z, a); k.s('metal', 0xd9dcdb).box(-.17, .17, -.2, 1.05, -.14, .14); for (let i = 0; i < 5; i++) k.s('paint', i % 2 ? 0xf0f0ec : 0xc22a26).box(.17 + i * .62, .79 + i * .62, .86, .95, -.035, .035, ''); k.pop(); } k.r = 0;
}
const plants = () => { const L = { bush: [], hedge: [], boxball: [] }, n = LAWN.length; for (let i = 0; i < n; i++) { const a = LAWN[i], b = LAWN[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (let t = .6; t < l; t += 1.05) { const p = [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l], d = hypot(MON[0] - p[0], MON[1] - p[1]); p[0] += (MON[0] - p[0]) / d * .75; p[1] += (MON[1] - p[1]) / d * .75; if (hypot(p[0] + 3785.5, p[1] + 2018) < 2.6) continue; L.hedge.push([p[0], W.h(...p) - .25, p[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 1]); } }
  for (let i = 0; i < 9; i++) { const a = TOY + PI + (i - 4) * .33, p = [MON[0] + sin(a) * 8.6, MON[1] + cos(a) * 8.6]; if (inside(LAWN, ...p)) L[i % 2 ? 'bush' : 'boxball'].push([p[0], W.h(...p), p[1], i, i % 2 ? 1.5 : 1.2]); } return L; };
// Stairs of the passage under the crossing (map: steps on all four corners): before the lawn, and across both streets
const WAY = { x: -3812, z: -2005, r: 45, show: 240, f: s => { s.pit([-3790.4, -2017.3], [-3799.7, -2020.1], 2.8, { col: 0xb3aea2, layer: 'ashlar', L: 9 }); s.pit([-3841.5, -2031.9], [-3832, -2029.7], 2.8, { col: 0xb3aea2, layer: 'ashlar', L: 9 }); s.pit([-3826.5, -1973.2], [-3825.3, -1982.4], 2.8, { col: 0xb3aea2, layer: 'ashlar', L: 9 }); for (const [x, z] of [[-3788.6, -2014.6], [-3843.4, -2034.6], [-3824.2, -1971.6]]) s.try(x, z, front(x, z).a, k => exitSign(k), .3); } };
others.push(WAY);

export const ids = ['liberty', 'wissol', 'pixel'];
const own = [[-3904.5, -1988.1], [-3856.8, -1972.4], [-3972.8, -1960.2], [-3977.6, -1952.5], [-3981.3, -1949.4], [-3978.4, -1971.4], [-3975.6, -1968.5], [-3989.9, -1962.1], [-3988.6, -1962], [-3981.9, -1961.1]];
export const clear = cleared([...own.map(p => [...p, .5]), [-2604.9, -1719.4, 6]], () => fell((x, z) => hypot(x - MON[0], z - MON[1]) < 7.5, [[...MON, 9]]));
export function build(ctx) {
  const { group, tex, solids, place } = ctx, all = near => function* (s, g) { s.in(); g.in(); yield* liberty(s, g, near); yield* leaning(s, g, near); yield* wissol(s, g, near); };
  const A = new Place(tex, all(false), all(true), 75, 260); A.position.set(O.x, O.y, O.z); group.add(A); A.updateMatrixWorld(true);
  const ctr = (a, b, w) => { const m = [a, b]; return side(wp(...m[0]), wp(...m[1])); }, y1 = WY + WH, crown = [ctr([11, 11], [11, -11]), ctr([6.5, -13.2], [-6, -13.2]), ctr([-6, 13.2], [6.5, 13.2]), ctr([-10, -8], [-10, 8])], SF = side(wp(-4.6, 15), wp(7.2, 15));
  A.add(letters([[0, crown[0], crown[0].L / 2, y1 + 6.4, 3.7, 1.2], [1, crown[1], crown[1].L / 2, y1 + 6.4, 2.9, .4], [0, crown[2], crown[2].L / 2, y1 + 6.4, 3, .4], [1, crown[3], crown[3].L / 2, y1 + 6.4, 3.4, .8], [1, SF, 5.2, WY + 3.88, .64, 2.28], [0, SF, 5.2, WY + 7.58, .64, 1.28],
    [2, LN, 34.4, LH - 6.4, 3.4, 1.75], [2, LS, 23, LH + 1, 3, .7], [2, LN, 13, 10.55, .95, 5.28], [3, LN, 34, 11.35, .95, 5.28], [4, side([IT[0][0], IT[0][1]], [IT[1][0], IT[1][1]]), 19.6, IH * .13 + .5, 1.5, -1.05]]));
  PX.y = max(...PP.map(p => W.h(p[0] + PX.x, p[1] + PX.z))) + 1.05; /* its floor stands over the avenue, steps in w9ilia.js */ const B = new Place(tex, (s, g) => pixel(s, g, false), (s, g) => pixel(s, g, true), 32, 240); B.position.set(PX.x, PX.y, PX.z); group.add(B); const F = side(PP[0], PP[1]); B.add(letters([[5, F, 9, 5.5, 2, .75], [6, F, 37, 5.5, 1.7, .75]]));
  place('liberty', -3904.5, -1988.1, 486); place('wissol', -3979.9, -1961.3, 474); place('pixel', PX.x, PX.z, PX.y);
  const shut = (o, P) => P.forEach((p, i) => { const q = P[(i + 1) % P.length]; stopWall(solids, [p[0] + o.x, p[1] + o.z], [q[0] + o.x, q[1] + o.z], .4); }); shut(O, [LN.P(0, 0, 2.4), LN.P(LN.L, 0, 2.4), [LB[2][0], 0, LB[2][1]], [LB[3][0], 0, LB[3][1]]].map(p => [p[0], p[2]])); shut(O, IB); shut(O, [...arc(drum, 6), [7.2, -15], [-4.6, -15], ...arc(west, 6).slice(1, -1), [-4.6, 15], [7.2, 15]].map(p => wp(...p))); shut(PX, PP);
  AX.y = W.h(AX.x, AX.z); group.add(new Spot({ ...AX, show: 220, make: court, plants }, tex)); solids.push([...MON, 1.8]); stand(WAY, ctx);
}
export function update() { if (sheet) sheet.emissiveIntensity = shared.uNight.value * .85; }
// { "what": "corner" | "pixel", "far": true }
export async function lab({ scene, tex }) { if (!W.h) W.h = () => 0; const made = {}; return (t, o) => { const w = o.what || 'corner', k = w + (o.far ? 1 : 0); if (!made[k]) { const f = near => w === 'pixel' ? (s, g) => pixel(s, g, near) : function* (s, g) { yield* liberty(s, g, near); yield* leaning(s, g, near); yield* wissol(s, g, near); }; scene.add(made[k] = new Place(tex, f(false), f(true), 75, o.far ? -1e5 : 900)); } for (const q in made) made[q].visible = q === k; update(); }; }
