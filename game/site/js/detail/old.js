// Old Tbilisi: carved balconies, glazed galleries, doors, iron, pipes, vines and washing on the houses of kind 1 and the small ones of kind 0.
// One picture (tools/old_atlas.py) and one material for everything. A tile gets plain but complete parts for all its street walls;
// houses within a stone's throw also get the joinery: turned posts, thick fretwork, brackets, casings, pots, ropes.
import * as T from '../../lib/three.module.js';
import { W, nearest, rand } from '../world.js';
import { shared } from '../sky.js';
import { grid, dress, hash } from '../grid.js';
import { ownDoor } from './shops.js';
export const name = 'old';
export const LOOK = { near: 28, drop: 60, sync: typeof location !== 'undefined' && /[?&]still/.test(location.search) };

/* ---------- the sheet: strips that repeat along their length, and single pictures ---------- */
const PX = 2048, PY = 3072, PM = 400;                        // pixels, pixels per metre
const strip = (y, h, fit = 0) => ({ y, h, fit }), cell = (x, y, w, h, per = 1) => ({ x, y, w, h, per });
const HEM = strip(1024, 128, 1), BEAM = strip(1152, 64, 1), PLAIN = strip(1216, 64), BOARD = strip(1280, 128, 2), BARE = strip(1408, 64), IRON = strip(1472, 64), STUC = strip(1536, 128), FRIEZE = strip(1664, 128, 1), TIN = strip(1792, 64, 1);
const RAILS = [cell(0, 0, 1024, 384, 8), cell(1024, 0, 1024, 384, 4), cell(0, 384, 1024, 384, 8)], SCROLL = cell(1024, 384, 1024, 384, 4), ARCH = cell(0, 768, 1024, 256), LACE = cell(1024, 768, 1024, 256, 8);
const DOORS = [cell(0, 1856, 400, 896), cell(400, 1856, 400, 896)], SASH = [...[800, 1056, 1312].map(x => cell(x, 1856, 256, 640)), cell(1312, 1920, 256, 576)], SHUT = cell(1568, 1856, 160, 480), GRILLE = cell(1728, 1856, 320, 480), METER = cell(1840, 2496, 208, 256), VINE = cell(0, 2752, 640, 320), TAIL = cell(640, 2752, 320, 320), POT = cell(960, 2752, 320, 320), AC = cell(1280, 2752, 384, 256), DISH = cell(1664, 2752, 256, 256);
const PLATE = i => cell(1568 + i % 4 * 120, 2336 + (i >> 2) * 80, 120, 80), WASH = i => cell(800 + i * 208, 2496, 208, 256), SW = i => ({ x: 1940, y: 2764 + i * 80, w: 90, h: 56, sw: 1 }), CABLE = SW(0), GAS = SW(1), CLAY = SW(2), ZINC = SW(3);
// surface: roughness, metal, light behind the glass (0: no glass here), sway in the wind
const WOOD = [170, 0, 0, 0], PIPE = [115, 40, 0, 0], STONE = [235, 0, 0, 0], FE = [125, 60, 0, 0], LEAF = [175, 0, 0, 110], CLOTH = [240, 0, 0, 255], GLASS = l => [150, 0, l, 0];
const lin = h => { const c = new T.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; }, ALL = [255, 255, 255];
const PAINT = [0x4f8784, 0x5e938c, 0x3f7276, 0x6b4227, 0x59351f, 0x7d5232, 0x8a6242, 0xe2ddcf, 0xd6d2c4, 0x8ea68d, 0x5f86a4, 0xb28c50, 0x2f5744, 0x94826c, 0xa39280, 0x7c3f2c].map(lin), DOORP = [0x5b3520, 0x6e4529, 0x2f5744, 0x3f7276, 0x7c3f2c, 0x4a5a66, 0x8a6242].map(lin), FEP = [0x23272a, 0x1f2f2a, 0x3a2f28, 0x4a5452, 0x2b3a44].map(lin), STONEP = [0xd8cdb6, 0xc9bca4, 0xe0d8c6].map(lin), ZINCP = lin(0xb4bab9);

/* ---------- a growing mesh, written in wall space: u to the right, y up, d out ---------- */
class Mesh_ {
  constructor(n = 2048) { this.n = this.t = 0; this.cap = n; this.grow(n); this.tint = ALL; this.ao = 255; this.m = WOOD; }
  grow(n) { const g = (A, k, o) => { const a = new A(n * k); if (o) a.set(o); return a; }; this.P = g(Float32Array, 3, this.P); this.N = g(Int8Array, 4, this.N); this.U = g(Float32Array, 2, this.U); this.C = g(Uint8Array, 4, this.C); this.M = g(Uint8Array, 4, this.M); this.I = g(Uint32Array, 6, this.I); this.cap = n; }
  room(k) { if (this.n + k > this.cap || this.t + k * 6 > this.cap * 6) this.grow(Math.max(this.cap * 2, this.n + k)); }
  frame(h, e) { this.ox = e.a[0]; this.oz = e.a[1]; this.oy = h.y; this.nx = e.nx; this.nz = e.nz; return this; }
  set(tint, m, ao = 255) { this.tint = tint; this.m = m; this.ao = ao; return this; }
  v(u, y, d, nu, ny, nd, s, t) {
    const i = this.n++, p = i * 3, q = i * 4, { nx, nz, tint: c, m } = this; this.P[p] = this.ox + nz * u + nx * d; this.P[p + 1] = this.oy + y; this.P[p + 2] = this.oz - nx * u + nz * d;
    this.N[q] = (nz * nu + nx * nd) * 127; this.N[q + 1] = ny * 127; this.N[q + 2] = (nz * nd - nx * nu) * 127; this.U[i * 2] = s; this.U[i * 2 + 1] = t; this.C[q] = c[0]; this.C[q + 1] = c[1]; this.C[q + 2] = c[2]; this.C[q + 3] = this.ao; this.M[q] = m[0]; this.M[q + 1] = m[1]; this.M[q + 2] = m[2]; this.M[q + 3] = m[3]; return i;
  }
  two(i) { const I = this.I; let t = this.t; I[t++] = i; I[t++] = i + 1; I[t++] = i + 2; I[t++] = i; I[t++] = i + 2; I[t++] = i + 3; this.t = t; }
  // corners counter-clockwise from outside; picture x from a to b, y from a to d
  quad(a, b, c, d, s0, t0, s1, t1, turn, nrm) {
    this.room(4); const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (nrm) { nx = nx * .55 + nrm[0]; ny = ny * .55 + nrm[1]; nz = nz * .55 + nrm[2]; const k = Math.hypot(nx, ny, nz); nx /= k; ny /= k; nz /= k; }
    const i = this.v(a[0], a[1], a[2], nx, ny, nz, s0, t0); this.v(b[0], b[1], b[2], nx, ny, nz, turn ? s0 : s1, turn ? t1 : t0); this.v(c[0], c[1], c[2], nx, ny, nz, s1, t1); this.v(d[0], d[1], d[2], nx, ny, nz, turn ? s1 : s0, turn ? t0 : t1); this.two(i);
  }
  // a rectangle of w × h metres dressed with a strip; the grain follows the longer side
  clad(a, b, c, d, w, h, S, off) {
    if (S.sw) return this.quad(a, b, c, d, S.x / PX, 1 - (S.y + S.h) / PY, (S.x + S.w) / PX, 1 - S.y / PY);
    const turn = h > w && S.fit !== 1, L = turn ? h : w, k = turn ? w : h, full = S.fit === 1 ? S.h : Math.min(S.h, k * PM), s0 = off, s1 = off + L * PM / PX, v0 = 1 - (S.y + 1.5) / PY, v1 = 1 - (S.y + Math.max(4, full) - 1.5) / PY;
    // wide boarded faces repeat by themselves: cut into courses
    if (S.fit === 2 && k > S.h / PM * 1.6) { const n = Math.round(k / (S.h / PM)), m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, o = off + i * .37; if (turn) this.quad(m(a, b, t0), m(a, b, t1), m(d, c, t1), m(d, c, t0), o, v0, o + L * PM / PX, v1, 1); else this.quad(m(a, d, t0), m(b, c, t0), m(b, c, t1), m(a, d, t1), o, v1, o + L * PM / PX, v0); } return; }
    if (turn) this.quad(a, b, c, d, s0, v0, s1, v1, 1); else this.quad(a, b, c, d, s0, v1, s1, v0);
  }
  // sides wanted: f front, l left, r right, t top, b bottom, k back
  box(u0, u1, y0, y1, d0, d1, S, sides = 'flrtb', off = (u0 * .31 + y0 * .17 + d1 * .7)) {
    const w = u1 - u0, h = y1 - y0, d = d1 - d0, ao = this.ao;
    for (let i = 0; i < sides.length; i++) switch (sides.charCodeAt(i)) {
      case 102: this.clad([u0, y0, d1], [u1, y0, d1], [u1, y1, d1], [u0, y1, d1], w, h, S, off); break;
      case 107: this.clad([u1, y0, d0], [u0, y0, d0], [u0, y1, d0], [u1, y1, d0], w, h, S, off); break;
      case 114: this.clad([u1, y0, d1], [u1, y0, d0], [u1, y1, d0], [u1, y1, d1], d, h, S, off + .2); break;
      case 108: this.clad([u0, y0, d0], [u0, y0, d1], [u0, y1, d1], [u0, y1, d0], d, h, S, off + .2); break;
      case 116: this.clad([u0, y1, d1], [u1, y1, d1], [u1, y1, d0], [u0, y1, d0], w, d, S, off + .1); break;
      case 98: this.ao = ao * .62; this.clad([u0, y0, d0], [u1, y0, d0], [u1, y0, d1], [u0, y0, d1], w, d, S, off + .1); this.ao = ao;
    }
    return this;
  }
  // an upright picture between two points of the plan, seen from its right-hand side as you go p → q
  pic(pu, pd, qu, qd, y0, y1, K, f0 = 0, f1 = 1, dy = 0) { const x = K.x + .7, w = K.w - 1.4; this.quad([pu, y0, pd], [qu, y0, qd], [qu, y1, qd + dy], [pu, y1, pd + dy], (x + w * f0) / PX, 1 - (K.y + K.h - .7) / PY, (x + w * f1) / PX, 1 - (K.y + .7) / PY); }
  // round stick between two points
  rod(a, b, r, S, n = 5, r2 = r) {
    this.room(n * 2 + 2); const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, x = dx / l, y = dy / l, z = dz / l, up = Math.abs(y) > .9; let px = up ? 0 : z, py = up ? z : 0, pz = up ? -y : -x; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl; const qx = y * pz - z * py, qy = z * px - x * pz, qz = x * py - y * px, i = this.n;
    const sw = S.sw, s0 = sw ? S.x / PX : a[0] * .2 + a[1] * .13, s1 = sw ? (S.x + S.w) / PX : s0 + l * PM / PX, th = sw ? S.h : Math.min(S.h, r * 6.28 * PM);
    for (let j = 0; j <= n; j++) { const t = j / n * 6.28319, c = Math.cos(t), s = Math.sin(t), nx = px * c + qx * s, ny = py * c + qy * s, nz = pz * c + qz * s, v = 1 - (S.y + 1.5 + (th - 3) * j / n) / PY; this.v(a[0] + nx * r, a[1] + ny * r, a[2] + nz * r, nx, ny, nz, s0, v); this.v(b[0] + nx * r2, b[1] + ny * r2, b[2] + nz * r2, nx, ny, nz, s1, v); }
    for (let j = 0; j < n; j++) { const k = i + j * 2, I = this.I; let t = this.t; I[t++] = k; I[t++] = k + 2; I[t++] = k + 1; I[t++] = k + 1; I[t++] = k + 2; I[t++] = k + 3; this.t = t; }
    return this;
  }
  path(L, r, S, n) { for (let i = 1; i < L.length; i++) this.rod(L[i - 1], L[i], r, S, n); return this; }
  // turned on the lathe: outline [[share of the height, radius], …]
  turn(O, u, d, y0, y1, S, n = 8, k = 1) {
    const m = O.length, H = y1 - y0, i = this.n; this.room((n + 1) * m * 2); for (let r = 0; r < m; r++) { const a = O[Math.max(0, r - 1)], b = O[Math.min(m - 1, r + 1)], dr = (b[1] - a[1]) * k, dh = (b[0] - a[0]) * H || 1e-3, l = Math.hypot(dr, dh), cr = dh / l, cy = -dr / l, R = O[r][1] * k; for (let j = 0; j <= n; j++) { const c = CS[n][j * 2], s = CS[n][j * 2 + 1]; this.v(u + c * R, y0 + O[r][0] * H, d + s * R, c * cr, cy, s * cr, S.sw ? (S.x + 40) / PX : O[r][0] * H * PM / PX + u * .37, S.sw ? 1 - (S.y + 30) / PY : 1 - (S.y + 2 + (S.h - 4) * j / n) / PY); } }
    for (let r = 0; r < m - 1; r++) for (let j = 0; j < n; j++) { const a = i + r * (n + 1) + j, b = a + n + 1, I = this.I; let t = this.t; I[t++] = a; I[t++] = a + 1; I[t++] = b; I[t++] = a + 1; I[t++] = b + 1; I[t++] = b; this.t = t; } return this;
  }
  // small things go last, so that a far block can leave them out by drawing less of its index
  add(o) { const b = this.n; this.room(Math.max(o.n, o.t / 6 | 0) + 1); this.P.set(o.P.subarray(0, o.n * 3), b * 3); this.N.set(o.N.subarray(0, o.n * 4), b * 4); this.U.set(o.U.subarray(0, o.n * 2), b * 2); this.C.set(o.C.subarray(0, o.n * 4), b * 4); this.M.set(o.M.subarray(0, o.n * 4), b * 4); for (let i = 0; i < o.t; i++) this.I[this.t++] = o.I[i] + b; this.n += o.n; return this; }
  mesh() {
    const g = new T.BufferGeometry(), n = this.n; g.setAttribute('position', new T.BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(this.N.slice(0, n * 4), 4, true)); g.setAttribute('uv', new T.BufferAttribute(this.U.slice(0, n * 2), 2)); g.setAttribute('aT', new T.BufferAttribute(this.C.slice(0, n * 4), 4, true)); g.setAttribute('aM', new T.BufferAttribute(this.M.slice(0, n * 4), 4, true)); g.setIndex(new T.BufferAttribute(n > 65535 ? this.I.slice(0, this.t) : new Uint16Array(this.I.subarray(0, this.t)), 1));
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}
const CS = {}; for (const n of [5, 6, 8, 10, 12]) CS[n] = Array.from({ length: (n + 1) * 2 }, (_, i) => i % 2 ? -Math.sin((i >> 1) / n * 6.28319) : Math.cos((i >> 1) / n * 6.28319));

/* ---------- parts. c draws what every house shows, f what is added from near by; either may be null ---------- */
const POSTS = [[[0, .062], [.05, .074], [.09, .058], [.12, .078], [.16, .056], [.34, .076], [.6, .062], [.8, .054], [.84, .074], [.88, .055], [.93, .08], [1, .08]], [[0, .08], [.06, .06], [.1, .068], [.5, .062], [.88, .056], [.92, .074], [.95, .058], [1, .084]], [[0, .07], [.08, .058], [.2, .084], [.36, .06], [.4, .076], [.44, .06], [.62, .082], [.82, .056], [.87, .076], [1, .078]]];
const BULB = [[0, .02], [.2, .05], [.45, .062], [.7, .045], [.86, .02], [1, .004]];

// Fretwork between two plan points; from near by it is as thick as a board, made of a few sheets one behind the other
function fret(c, f, pu, pd, qu, qd, y0, y1, K, bay) {
  const len = Math.hypot(qu - pu, qd - pd), one = K === ARCH ? len : (y1 - y0) / K.h * K.w, n = Math.max(1, Math.ceil(len / one - .15)), iu = (qd - pd) / len, id = -(qu - pu) / len;
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, fr = K === ARCH ? 1 : Math.min(1, Math.max(1, Math.round(len / n / one * K.per)) / K.per), x = (t, o) => pu + (qu - pu) * t + iu * o, z = (t, o) => pd + (qd - pd) * t + id * o;
    c?.pic(x(a, 0), z(a, 0), x(b, 0), z(b, 0), y0, y1, K, 0, fr); if (f) { const ao = f.ao; for (let s = 1; s < 4; s++) { f.ao = ao * (s === 3 ? .8 : .5); f.pic(x(a, s * .009), z(a, s * .009), x(b, s * .009), z(b, s * .009), y0, y1, K, 0, fr); } f.ao = ao; }
  }
}
// A deck on beams. Ends of the beams, a carved edge below, boards on top.
function deck(c, f, u0, u1, y, D, st, R) {
  c?.set(st.p, WOOD).box(u0, u1, y - .19, y - .04, 0, D, BEAM, 'flr'); c?.set(st.p2, WOOD).box(u0 - .03, u1 + .03, y - .045, y, 0, D + .05, PLAIN, 'flr'); c?.set(st.p, WOOD, 150).box(u0, u1, y - .19, y, .02, D, BOARD, 'b'); c?.set(ALL, WOOD).box(u0, u1, y - .1, y, 0, D, BARE, 't');
  const n = Math.max(1, Math.round((u1 - u0) / 1.25));
  for (let i = 0; i <= n; i++) { const u = u0 + .1 + (u1 - u0 - .2) * i / n; f?.set(ALL, WOOD, 215).box(u - .055, u + .055, y - .33, y - .19, 0, D + .1, BARE, 'flrb'); if (f && st.strut) { f.set(st.p, WOOD); f.box(u - .04, u + .04, y - 1.0, y - .33, 0, .07, PLAIN, 'flr'); f.rod([u, y - .95, .05], [u, y - .36, D * .72], .042, PLAIN, 5); f.turn(BULB, u, .06, y - 1.0, y - 1.16, PLAIN, 6, .9); } }
  if (st.hem) { c?.set(st.p2, WOOD); f?.set(st.p2, WOOD); hem(c, f, u0, D + .012, u1, D + .012, y - .43, y - .17); if (D > .5) { hem(c, null, u0 - .01, 0, u0 - .01, D, y - .43, y - .17); hem(c, null, u1 + .01, D, u1 + .01, 0, y - .43, y - .17); } }
}
function hem(c, f, pu, pd, qu, qd, y0, y1) { const len = Math.hypot(qu - pu, qd - pd), n = Math.max(1, Math.round(len * PM / 64 * .8)), s1 = n * 64 / PX, iu = (qd - pd) / len, id = -(qu - pu) / len, v0 = 1 - (HEM.y + HEM.h - .7) / PY, v1 = 1 - (HEM.y + .7) / PY; for (const [b, L] of [[c, [0]], [f, [.009, .018]]]) if (b) for (const o of L) { const ao = b.ao; if (o) b.ao = ao * (o > .01 ? .8 : .5); b.quad([pu + iu * o, y0, pd + id * o], [qu + iu * o, y0, qd + id * o], [qu + iu * o, y1, qd + id * o], [pu + iu * o, y1, pd + id * o], 0, v0, s1, v1); b.ao = ao; } }
// A lean-to of sheet iron over the top gallery, rafters showing
function leanTo(c, f, u0, u1, y, D, st) {
  const o = .3, y1 = y + .1, y0 = y - .1 - D * .16, a = u0 - .16, b = u1 + .16; c?.set(st.tin, FE); const w = (b - a) * 1.6, t0 = 1 - (TIN.y + 2) / PY, t1 = 1 - (TIN.y + TIN.h - 2) / PY;
  if (c) { const n = Math.max(1, Math.round((b - a) / 5)); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; c.quad([p, y0, D + o], [q, y0, D + o], [q, y1, 0], [p, y1, 0], i * .3, t1, i * .3 + (q - p) * PM / PX, t0); } c.set(st.p, WOOD, 150).quad([a, y1 - .05, 0], [b, y1 - .05, 0], [b, y0 - .05, D + o], [a, y0 - .05, D + o], 0, 1 - (BOARD.y + 126) / PY, w * .1, 1 - (BOARD.y + 2) / PY); c.set(st.p2, WOOD).box(a, b, y0 - .15, y0 + .012, D + o - .03, D + o + .004, BEAM, 'f'); }
  if (f) { f.set(st.p, WOOD, 200); const n = Math.round((b - a) / .62); for (let i = 0; i <= n; i++) { const u = a + .05 + (b - a - .1) * i / n; f.rod([u, y1 - .11, 0], [u, y0 - .1, D + o - .02], .036, PLAIN, 5); } }
}
// A carved open balcony along the bays u0…u1, floor at y, ceiling at yt
function balcony(c, f, st, B, y, yt, D, R, o = {}) {
  const u0 = B[0], u1 = B[B.length - 1], rh = .92, yl = yt - .16, K = st.rail, lk = st.lace;
  if (!o.ground) deck(c, f, u0, u1, y, D, st, R); else c?.set(STONEP[0], STONE).box(u0, u1, o.low, y, 0, D + .08, STUC, 'flrt');
  // beam under the ceiling, boards above
  c?.set(st.p, WOOD).box(u0 - .02, u1 + .02, yl, yt - .02, D - .14, D + .02, BEAM, 'flrb'); c?.box(u0, u1, yl, yt, 0, D, BOARD, o.roof ? '' : 'b');
  if (o.roof) leanTo(c, f, u0, u1, yt + .06 + D * .2, D, st);
  for (let i = 0; i < B.length; i++) {
    const u = Math.min(u1 - .07, Math.max(u0 + .07, B[i])), d = D - .07; c?.set(st.p, WOOD).box(u - .043, u + .043, y, yl, d - .043, d + .043, PLAIN, 'flr');
    if (f) { f.set(st.p, WOOD).box(u - .066, u + .066, y, y + rh + .06, d - .066, d + .066, PLAIN, 'flrt'); f.box(u - .085, u + .085, yl - .09, yl, d - .085, d + .085, PLAIN); f.box(u - .075, u + .075, yl - .15, yl - .12, d - .075, d + .075, PLAIN); f.turn(POSTS[st.post], u, d, y + rh + .06, yl - .09, PLAIN); f.box(u - .08, u + .08, y, y + .1, d - .08, d + .08, PLAIN, 'flrt'); }
    if (i === B.length - 1) break; const a = u + .045, b = Math.min(u1 - .07, B[i + 1]) - .045, gap = o.door !== undefined && o.door > a && o.door < b;
    if (!gap) { c?.set(st.p2, WOOD); f?.set(st.p2, WOOD); fret(c, f, a, d + .012, b, d + .012, y + .07, y + rh - .03, K); c?.set(st.p, WOOD).box(a, b, y + rh - .04, y + rh + .025, d - .045, d + .05, PLAIN, f ? 'ftb' : 'ftbk'); f?.set(st.p, WOOD).box(a, b, y + .04, y + .1, d - .03, d + .03, PLAIN, 'ftk'); }
    if (lk) { c?.set(st.p2, WOOD); f?.set(st.p2, WOOD); fret(c, f, a, d + .012, b, d + .012, yl - (lk === ARCH ? .5 : .4), yl + .01, lk); }
  }
  // the two ends
  if (!o.noEnds) for (const s of [0, 1]) { const u = s ? u1 - .06 : u0 + .06, p = s ? D - .1 : 0, q = s ? 0 : D - .1; c?.set(st.p2, WOOD); fret(c, null, u, p, u, q, y + .07, y + rh - .03, K); c?.set(st.p, WOOD).box(u - .04, u + .04, y + rh - .04, y + rh + .025, 0, D - .1, PLAIN, 'lrt'); if (lk) { c?.set(st.p2, WOOD); fret(c, null, u, p, u, q, yl - .4, yl + .01, LACE); } }
  // life: pots on the rail, washing, creepers
  const nP = o.ground ? 0 : R() < .5 ? 0 : 2 + (R() * 4 | 0); for (let i = 0; i < nP; i++) pot(c, f, u0 + .3 + (u1 - u0 - .6) * R(), y + .02, D + .16, R, y + rh);
  if (R() < st.wash && u1 - u0 > 3 && !o.ground) washing(c, f, u0 + .4 + R() * .6, Math.min(u1 - .3, u0 + 3.4 + R() * 2), y + rh + .28, D + .32, D, R);
}
function pot(c, f, u, y, d, R, rail) {
  const s = .8 + R() * .5, k = rail + .02; f?.set(ALL, STONE).turn([[0, .06], [.8, .095], [.82, .108], [1, .108], [1, .09]], u, d - .16, k, k + .19, CLAY, 8); const m = .22 * s, a = R() * 3; c?.set(ALL, LEAF); f?.set(ALL, LEAF);
  const up = [0, .8, .4]; for (const [b, t] of [[c, a], [f, a + 1.2], [f, a + 2.3]]) if (b) { const x = Math.cos(t) * m, z = Math.sin(t) * m * .8; b.quad([u - x, k + .1, d - .16 - z], [u + x, k + .1, d - .16 + z], [u + x, k + .1 + m * 2, d - .16 + z], [u - x, k + .1 + m * 2, d - .16 - z], 962 / PX, 1 - 3070 / PY, 1278 / PX, 1 - 2754 / PY, 0, up); }
}
function washing(c, f, u0, u1, y, d, D, R) {
  let last = -1; if (f) { for (const u of [u0, u1]) f.set(FEP[0], FE).rod([u, y - .28, D - .05], [u, y + .02, d], .011, IRON, 5); f.set(ALL, STONE); const m = (u0 + u1) / 2; f.rod([u0, y, d], [m, y - .04, d], .005, ZINC, 5).rod([m, y - .04, d], [u1, y, d], .005, ZINC, 5); }
  for (let u = u0 + .1; u < u1 - .5;) { let i = R() * 5 | 0; if (i === last) i = (i + 1) % 5; last = i; const w = .52 + R() * .16, h = w * 1.23, K = WASH(i), dy = -.04 * (1 - Math.abs((u + w / 2 - (u0 + u1) / 2) / (u1 - u0) * 2)), t = (R() - .5) * .08; if (c) { c.set(ALL, CLOTH); c.pic(u, d - t, u + w, d + t, y + dy - h, y + dy + .015, K); } u += w + .03 + R() * .2; }
}
// Creeper: a stem from the ground, leaves in loose sheets at different depths, tails hanging down
function creeper(c, f, u, u0, u1, yg, y0, y1, D, R, dense = 1) {
  const s = [], bend = R() * 6; for (let i = 0; i <= 7; i++) { const t = i / 7; s.push([u + (Math.sin(t * 5 + bend) * .07 + Math.sin(t * 11 + bend) * .035) * (.4 + t), yg + (y0 + .15 - yg) * t, .09 + Math.max(0, t - .45) / .55 * (D - .04)]); } c?.set(ALL, WOOD, 200); c?.path(s, .028, BARE, 5); if (f) { f.set(ALL, WOOD, 200); f.path(s.map((p, i) => [p[0] + .07 * (i % 2 ? 1 : -1), p[1], p[2] + .03]), .015, BARE, 5); }
  const n = Math.max(3, Math.round((u1 - u0) * 1.15 * dense)), leaf = (b, x, y, z, w, h, K, lean, turn, ao) => { b.set(ALL, LEAF, ao); const a = [x - w / 2, y - h / 2, z + turn * w / 2], q = [x + w / 2, y - h / 2, z - turn * w / 2]; b.quad(a, q, [q[0], y + h / 2, q[2] - lean], [a[0], y + h / 2, a[2] - lean], (K.x + 1) / PX, 1 - (K.y + K.h - 1) / PY, (K.x + K.w - 1) / PX, 1 - (K.y + 1) / PY, 0, [(R() - .5) * .6, .5, .25]); };
  for (let i = 0; i < n; i++) {
    const x = u0 + (u1 - u0) * (i + .5 + (R() - .5) * .5) / n, y = y0 + (y1 - y0) * (.25 + R() * .55), w = 1.5 + R() * .9, h = .95 + R() * .5, r1 = R(), r2 = R(), r3 = R(), r4 = R();
    if (c) { leaf(c, x, y, D + .05 + r1 * .1, w, h, VINE, .1 + r2 * .25, (r3 - .5) * .3, 235); if (r4 < .55) leaf(c, x + .3, y - h * .7, D + .06, .75, 1.0, TAIL, .02, (r1 - .5) * .4, 215); } else { R(); if (r4 < .55) R(); }
    if (f) { for (let k = 0; k < 2; k++) leaf(f, x + (R() - .5) * .9, y + (R() - .5) * .5, D - .04 + k * .2 + R() * .08, .8 + R() * .5, .5 + R() * .3, k ? VINE : TAIL, .3 * R(), (R() - .5) * .9, k ? 255 : 170); }
  }
}
// A glazed gallery (shushabandi): boarded below, sashes with coloured lights above
function gallery(c, f, st, u0, u1, y, yt, D, R, o = {}) {
  if (D > .3) deck(c, f, u0, u1, y, D, { ...st, hem: st.hem }, R); const ys = y + .86, yl = yt - .2, H = yl - ys, n = Math.max(2, Math.round((u1 - u0 - .1) / (H * .43))), w = (u1 - u0 - .1) / n;
  c?.set(st.p, WOOD).box(u0, u1, y, ys, 0, D, BOARD, 'flr'); c?.set(st.p2, WOOD).box(u0 - .02, u1 + .02, ys - .06, ys, 0, D + .045, PLAIN, 'flrt'); c?.set(st.p2, WOOD).box(u0 - .02, u1 + .02, yl, yt, 0, D + .03, BEAM, 'flr');
  if (o.roof) leanTo(c, f, u0, u1, yt + .1 + D * .2, D, st); else c?.box(u0 - .03, u1 + .03, yt - .02, yt + .02, 0, D + .06, PLAIN, 'flrt');
  for (let i = 0; i < n; i++) { const a = u0 + .05 + i * w, l = R() < .55 ? 150 + R() * 100 | 0 : 20; const v = R(), fl = v < .5 ? 1 : 0; c?.set(st.p2, GLASS(l), 205 + v * 50 | 0).pic(a, D + .004, a + w, D + .004, ys, yl, SASH[st.sash], fl, 1 - fl); if (f) { f.set(st.p, WOOD).box(a - .035, a + .035, ys, yl, D, D + .035, PLAIN, 'flr'); f.set(st.p2, WOOD).box(a + .09, a + w - .09, y + .16, ys - .16, D, D + .022, BOARD, 'flrtb'); f.set(st.p, WOOD).box(a - .035, a + .035, y, ys - .06, D, D + .03, PLAIN, 'flr'); } }
  f?.set(st.p, WOOD).box(u1 - .085, u1 - .015, y, yl, D, D + .035, PLAIN, 'flr'); if (st.lace && f) { f.set(st.p, WOOD); hem(f, f, u0, D + .05, u1, D + .05, yl - .1, yl + .06); }
  if (D > .3) for (const s of [0, 1]) { const u = s ? u1 + .003 : u0 - .003; c?.set(st.p2, GLASS(40)); if (s) c?.pic(u, D - .03, u, .03, ys, yl, SASH[st.sash], 0, Math.min(1, D / w)); else c?.pic(u, .03, u, D - .03, ys, yl, SASH[st.sash], 0, Math.min(1, D / w)); f?.set(st.p, WOOD).box(s ? u1 - .06 : u0 - .012, s ? u1 + .012 : u0 + .06, y, yl, D - .06, D + .012, PLAIN, 'flr'); }
}
// Sololaki: a stone slab on scrolled consoles with a forged railing
const CONSOLE = [[0, .02], [.03, .16], [.10, .30], [.12, .45], [.20, .55], [.30, .60], [.46, .62], [.60, .70], [.72, .84], [.84, .94], [1, 1]];
function ironwork(c, f, st, u0, u1, y, D, R) {
  c?.set(st.stone, STONE).box(u0, u1, y - .13, y, 0, D, STUC); c?.box(u0 + .05, u1 - .05, y - .2, y - .13, 0, D - .06, STUC, 'flrb'); const n = Math.max(2, Math.round((u1 - u0) / 1.5) + 1);
  for (let i = 0; i < n; i++) { const u = u0 + .2 + (u1 - u0 - .4) * i / (n - 1), w = .085, h = .55, L = D * .78; if (f) { f.set(st.stone, STONE); for (let k = 1; k < CONSOLE.length; k++) { const p = CONSOLE[k - 1], q = CONSOLE[k], y0 = y - .2 - h + p[0] * h, y1 = y - .2 - h + q[0] * h; f.quad([u - w, y0, p[1] * L], [u + w, y0, p[1] * L], [u + w, y1, q[1] * L], [u - w, y1, q[1] * L], k * .07, 1 - (STUC.y + 70) / PY, k * .07 + .05, 1 - (STUC.y + 30) / PY); for (const s of [-1, 1]) { const x = u + s * w, a = [x, y0, 0], b = [x, y0, p[1] * L], e = [x, y1, q[1] * L], g = [x, y1, 0]; s < 0 ? f.quad(a, b, e, g, .1, .47, .2, .478) : f.quad(b, a, g, e, .1, .47, .2, .478); } } } else c?.set(st.stone, STONE).box(u - w * .8, u + w * .8, y - .7, y - .2, 0, .14, STUC, 'flr'), c?.box(u - w * .8, u + w * .8, y - .42, y - .2, .14, D * .68, STUC, 'flrb'); }
  const d = D - .05, a = u0 + .05, b = u1 - .05, y1 = y + .98; c?.set(st.fe, FE); f?.set(st.fe, FE); fret(c, null, a, d, b, d, y + .03, y1, SCROLL); fret(c, null, b, d, b, 0, y + .03, y1, SCROLL); fret(c, null, a, 0, a, d, y + .03, y1, SCROLL);
  if (f) { f.pic(a, d - .008, b, d - .008, y + .03, y1, { ...SCROLL }, 0, Math.min(1, Math.max(1, Math.round((b - a) / 2.53 * 4)) / 4) * (b - a > 2.9 ? 0 : 1) || 0); for (const p of [a, b]) { f.box(p - .018, p + .018, y, y1 + .02, d - .018, d + .018, IRON, 'flrk'); f.turn(BULB, p, d, y1 + .03, y1 + .16, IRON, 8, .75); } f.box(a, b, y1 - .005, y1 + .022, d - .03, d + .03, IRON, 'fktb'); f.box(a - .03, a + .03, y1 - .005, y1 + .022, 0, d, IRON, 'lrt'); f.box(b - .03, b + .03, y1 - .005, y1 + .022, 0, d, IRON, 'lrt'); } else c?.box(a, b, y1 - .005, y1 + .02, d - .025, d + .025, IRON, 'ft');
  if (R() < .6) for (let i = 0, k = 1 + (R() * 3 | 0); i < k; i++) pot(c, f, u0 + .25 + (u1 - u0 - .5) * R(), y, D + .11, R, y + .98);
}
// Tall glazed door that leads onto a balcony, in front of the painted window
function french(c, f, st, w, y, R, d = .035) { const h = Math.min(w.y + w.h / 2 + .06 - y, 2.75), a = w.u - w.w / 2 - .02, b = w.u + w.w / 2 + .02, l = w.r > .5 ? 200 : 20, m = w.u; c?.set(st.p2, GLASS(l)); const K = SASH[st.type === 'iron' || w.r2 < .5 ? 3 : st.sash]; c?.pic(a, d, m, d, y, y + h, K, 1, 0); c?.pic(m, d, b, d, y, y + h, K); casing(null, f, st, a, b, y, y + h, 0, .075, 'n'); if (f) f.set(st.p2, WOOD).box(m - .025, m + .025, y, y + h, d, d + .025, PLAIN, 'flr'); }
function casing(c, f, st, a, b, y0, y1, arch, t = .09, kind = 'w') { if (!f) return; f.set(st.pc, WOOD); f.box(a - t, a, y0, y1, 0, t * .6, PLAIN, 'flr'); f.box(b, b + t, y0, y1, 0, t * .6, PLAIN, 'flr'); f.box(a - t, b + t, y1, y1 + t, 0, t * .62, PLAIN); }
// Window dressings: stucco hood and sill, or a plain wooden casing; shutters thrown open
function dressing(c, f, st, w, R) {
  const a = w.u - w.w / 2, b = w.u + w.w / 2, y0 = w.y - w.h / 2, y1 = w.y + w.h / 2;
  if (st.hood) {
    c?.set(st.stone, STONE).box(a - .2, b + .2, y1 + .3, y1 + .4, 0, .16, STUC); c?.box(a - .13, b + .13, y1 + .06, y1 + .3, 0, .05, FRIEZE, 'flr'); c?.box(a - .16, b + .16, y0 - .13, y0 - .02, 0, .12, STUC);
    if (f) { f.set(st.stone, STONE); for (const s of [a - .13, b + .01]) f.box(s, s + .12, y0 - .02, y1 + .06, 0, .055, STUC, 'flr'); f.box(a - .23, b + .23, y1 + .4, y1 + .43, 0, .2, STUC); f.box(a - .15, b + .15, y0 - .28, y0 - .13, 0, .035, STUC, 'flrb'); for (const s of [a - .1, b - .02]) f.box(s, s + .12, y0 - .3, y0 - .13, 0, .09, STUC, 'flrb'); if (st.hood > 1) { f.box(w.u - .09, w.u + .09, y1 - .02, y1 + .34, 0, .12, STUC); f.turn(BULB, w.u, .11, y1 + .1, y1 + .3, STUC, 8, .9); } }
  } else { c?.set(st.stone, STONE).box(a - .1, b + .1, y0 - .07, y0, 0, .11, w.f ? PLAIN : STUC, 'flrtb'); if (!st.sur || w.w < .7) casing(c, f, st, a, b, y0, y1, 0); else { // a flat stone band; some have a lintel on top and a keystone
    const t = .15, d = .05; c?.set(st.stone, STONE).box(a - t, a, y0, y1 + t, 0, d, STUC, 'flr'); c?.box(b, b + t, y0, y1 + t, 0, d, STUC, 'flr'); c?.box(a, b, y1, y1 + t, 0, d, STUC, 'fb'); if (st.sur > 1) c?.box(a - t - .06, b + t + .06, y1 + t, y1 + t + .09, 0, .13, STUC); if (f) { f.set(st.stone, STONE); for (const s of [a - .1, b - .04]) f.box(s, s + .14, y0 - .2, y0 - .07, 0, .08, STUC, 'flrb'); if (st.sur > 1) f.box(w.u - .1, w.u + .1, y1 - .02, y1 + t, d, .1, STUC); } } }
  if (st.shut && R() < .8 && w.w < 1.3) { const sw = w.w / 2 + .02, op = R() < .3 ? .35 : .05; for (const s of [-1, 1]) { const h = s < 0 ? a - .02 : b + .02, e = h + s * sw * (op > .1 ? .82 : 1), d0 = .05, d1 = .05 + op * .8; if (c) { c.set(st.p2, WOOD); const p = s < 0 ? [e, d1, h, d0] : [h, d0, e, d1]; c.pic(p[0], p[1], p[2], p[3], y0, y1, SHUT); if (op > .1) { c.ao = 150; c.pic(p[2], p[3] - .035, p[0], p[1] - .035, y0, y1, SHUT); } } if (f) { const p = s < 0 ? [e, d1, h, d0] : [h, d0, e, d1]; f.set(st.p2, WOOD).box(Math.min(p[0], p[2]) - .004, Math.max(p[0], p[2]) + .004, y0 - .004, y1 + .004, op > .1 ? d1 - .03 : 0, op > .1 ? d1 : d0 - .004, PLAIN, 'lrtb'); } } }
}
function bars(c, f, st, w) { const a = w.u - w.w / 2 - .05, b = w.u + w.w / 2 + .05, y0 = w.y - w.h / 2 - .04, y1 = w.y + w.h / 2 + .04; c?.set(st.fe, FE).pic(a, .09, b, .09, y0, y1, GRILLE); if (f) { f.set(st.fe, FE).pic(a, .078, b, .078, y0, y1, GRILLE); for (const u of [a + .02, b - .02]) for (const y of [y0 + .12, y1 - .12]) f.rod([u, y, 0], [u, y, .085], .011, IRON, 5); } }
// The way in: leaf, frame or portal, step, canopy, number
function door(c, f, st, w, R, g) {
  const a = w.u - w.w / 2, b = w.u + w.w / 2, y0 = w.y - w.h / 2, y1 = w.y + w.h / 2, k = st.portal, i = R() < .7 ? 0 : 1; c?.set(i ? st.fe2 : st.pd, GLASS(R() < .5 ? 190 : 20)).pic(a, .03, b, .03, y0, y1, DOORS[i]);
  if (k) { // art-nouveau portal: piers, whiplash hood, keystone
    for (const s of [a - .3, b + .02]) { c?.set(st.stone, STONE).box(s, s + .28, y0 - .2, y1 + .1, 0, .16, STUC, 'flr'); f?.set(st.stone, STONE).box(s - .03, s + .31, y0 - .2, y0 + .32, 0, .21, STUC, 'flrt'); f?.box(s - .025, s + .305, y1 - .06, y1 + .06, 0, .22, STUC); f?.box(s + .07, s + .21, y0 + .55, y1 - .3, .16, .175, FRIEZE, 'flrtb'); f?.turn(BULB, s + .14, .19, y1 - .28, y1 - .1, STUC, 8, 1.3); }
    c?.set(st.stone, STONE).box(a - .34, b + .34, y1 + .1, y1 + .4, 0, .2, FRIEZE, 'flrb'); c?.box(a - .42, b + .42, y1 + .4, y1 + .5, 0, .34, STUC);
    if (f) { const n = 14, r = (b - a) / 2 + .3; f.set(st.stone, STONE); for (let q = 0; q < n; q++) { const t = v => { const x = -1 + 2 * v / n, z = Math.max(0, Math.cos(x * 1.5708)); return [w.u + x * r, y1 + .5 + Math.pow(z, 1.4) * .52]; }, p = t(q), e = t(q + 1); f.quad([p[0], y1 + .5, .1], [e[0], y1 + .5, .1], [e[0], e[1], .1], [p[0], p[1], .1], q * .05, .48, q * .05 + .05, .49); f.rod([p[0], p[1], .1], [e[0], e[1], .1], .05, STUC, 6); } f.turn(BULB, w.u, .16, y1 + .5, y1 + .86, STUC, 10, 2.2); }
  } else { c?.set(st.stone, STONE).box(a - .12, a, y0 - .1, y1 + .12, 0, .07, STUC, 'flr'); c?.box(b, b + .12, y0 - .1, y1 + .12, 0, .07, STUC, 'flr'); c?.box(a, b, y1, y1 + .12, 0, .07, STUC, 'fb');
    if (R() < .7) { const y = y1 + .32, D = .95; c?.set(st.tin, FE); if (c) { c.quad([a - .3, y - .1, D], [b + .3, y - .1, D], [b + .3, y + .22, 0], [a - .3, y + .22, 0], 0, 1 - (TIN.y + 62) / PY, .4, 1 - (TIN.y + 2) / PY); c.set(st.fe, FE); fret(c, null, a - .3, D, b + .3, D, y - .27, y - .08, LACE); } if (f) for (const u of [a - .16, b + .16]) { f.set(st.fe, FE).rod([u, y - .1, 0], [u, y - .1, D - .04], .014, IRON, 5); const L = []; for (let q = 0; q <= 12; q++) { const t = q / 12 * 7.2, r = .19 * (1 - q / 15); L.push([u, y - .32 + Math.sin(t) * r, .22 + Math.cos(t) * r]); } f.path(L, .011, IRON, 5); f.rod([u, y - .55, 0], [u, y - .12, .7], .013, IRON, 5); } } else R(); }
  const lo = g - .25; c?.set(ALL, STONE).set(STONEP[1], STONE).box(a - .25, b + .25, lo, y0 + .005, 0, .34, STUC, 'flrt'); if (y0 - g > -.02) c?.box(a - .4, b + .4, lo, y0 - .14, 0, .66, STUC, 'flrt');
  const s = R() < .5 ? a - (k ? .62 : .38) : b + (k ? .34 : .16); if (c) c.set(ALL, PIPE).pic(s, .02, s + .27, .02, y0 + 1.95, y0 + 2.13, PLATE(st.no)); f?.set(FEP[3], PIPE).box(s, s + .27, y0 + 1.95, y0 + 2.13, 0, .018, IRON, 'lrtb'); f?.set(ALL, STONE).box(s + .06, s + .15, y0 + 1.3, y0 + 1.46, 0, .03, ZINC);
}
// Yellow gas main along the wall, a riser, the meter in its box
function gas(c, f, st, L, e, x, line, R) {
  const g = u => e.g0 + (e.g1 - e.g0) * u / L, y = line + R() * .06, D = .075; c?.set(ALL, PIPE).rod([.1, y, D], [L - .1, y, D], .024, GAS, 6); const u = x, m = g(u) + 1.25; c?.path([[u, y, D], [u, m + .5, D]], .017, GAS, 6); c?.box(u - .2, u + .2, m, m + .5, 0, .2, ZINC, 'lrtb'); c?.pic(u - .2, .201, u + .2, .201, m, m + .5, METER);
  if (f) { f.set(ALL, PIPE); f.path([[u + .1, m, .1], [u + .1, m - .25, .1], [u + .35, m - .25, .06], [u + .35, m - .25, 0]], .014, GAS, 6); f.turn([[0, .04], [.3, .046], [.7, .046], [1, .04]], u, D, m + .72, m + .8, GAS, 8); f.set(FEP[3], FE); for (let q = .6; q < L - .3; q += 2.1) { f.rod([q, y, 0], [q, y, D], .01, IRON, 5); f.box(q - .012, q + .012, y - .032, y + .032, D - .03, D + .03, IRON); } }
}
function cables(c, f, L, y, n0, R) { const n = 1 + (R() * 3 | 0); for (let k = 0; k < n; k++) { const r = R(), yy = y - k * .11 - r * .1, s = Math.max(2, Math.round(L / 3)); for (let i = 0; i < s; i++) { const q = R() * .12; if (f) { const a = [L * i / s, yy, .035 + k * .012], b = [L * (i + 1) / s, yy, .035 + k * .012]; f.set(ALL, PIPE).path([a, [a[0] + L / s * .28, yy - q * .8, a[2]], [a[0] + L / s * .6, yy - q, a[2]], b], .009, CABLE, 5); f.box(a[0] - .02, a[0] + .02, yy - .03, yy + .03, 0, .05, ZINC); } } } if (f && R() < .7) { const u = L * Math.round((.2 + .6 * R()) * n0) / n0; f.set(ALL, PIPE).box(u - .13, u + .13, y - .75, y - .42, 0, .11, ZINC); f.path([[u, y - .4, .05], [u + .02, y - .2, .04], [u, y, .035]], .01, CABLE, 5); } }
function downpipe(c, f, u, y0, y1, ov) { c?.set(ZINCP, PIPE).path([[u, y1 + .02, ov], [u, y1 - .28, .13], [u, y0 + .3, .13], [u, y0 + .12, .3]], .05, ZINC, 6); if (f) for (let y = y0 + .8; y < y1 - .4; y += 1.9) { f.set(ZINCP, PIPE).turn([[0, .055], [.2, .06], [.8, .06], [1, .055]], u, .13, y, y + .07, ZINC, 8); f.set(FEP[0], FE).rod([u, y + .03, 0], [u, y + .03, .1], .012, IRON, 5); } }
function cooler(c, f, u, y, R) { const w = .8, h = .55, d0 = .1, d1 = .4; c?.set(ALL, PIPE).box(u, u + w, y, y + h, d0, d1, ZINC, 'lrtb'); c?.pic(u, d1 + .002, u + w, d1 + .002, y, y + h, AC); if (f) { f.set(FEP[3], FE); for (const x of [u + .12, u + w - .12]) { f.box(x - .018, x + .018, y - .035, y, 0, d1, IRON); f.box(x - .018, x + .018, y - .32, y, 0, .03, IRON, 'flr'); f.rod([x, y - .3, .02], [x, y - .03, d1 - .06], .012, IRON, 5); } f.set(ALL, STONE).path([[u + w, y + .16, .25], [u + w + .1, y + .1, .2], [u + w + .12, y + .5, .05], [u + w + .12, y + .9, 0]], .02, ZINC, 5); f.path([[u + .5, y, .25], [u + .52, y - .5, .06], [u + .5, y - 1.3, .04]], .009, ZINC, 5); } }
function dish(c, f, u, y, R, d = .55) {
  const r = .36, n = 12, yaw = (R() - .5) * .9, cy = Math.cos(yaw), sy = Math.sin(yaw), el = .5; if (c) { c.set(FEP[3], FE).rod([u, y - .15, 0], [u, y - .1, d - .12], .02, IRON, 5); c.set(ALL, PIPE); c.room(40); const P = (a, b, z) => { const Y = b * Math.cos(el) + z * Math.sin(el), Z = z * Math.cos(el) - b * Math.sin(el); return [u + a * cy + Z * sy, y + Y, d + Z * cy - a * sy]; }, N = (a, b, z) => { const p = P(a, b, z), o = P(0, 0, 0); return [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; }; let i = c.n; const s = c.n, m = N(0, 0, 1), q = P(0, 0, -.09); c.v(...q, ...m, (DISH.x + 128) / PX, 1 - (DISH.y + 128) / PY); for (let j = 0; j <= n; j++) { const t = j / n * 6.28319, x = Math.cos(t), z = Math.sin(t); c.v(...P(x * r, z * r * 1.06, 0), ...N(-x * .45, -z * .45, .85), (DISH.x + 128 + x * 124) / PX, 1 - (DISH.y + 128 - z * 124) / PY); } for (let j = 0; j < n; j++) { c.I[c.t++] = s; c.I[c.t++] = s + 1 + j; c.I[c.t++] = s + 2 + j; } }
  if (f) { const F = [u + .42 * sy, y + .42 * Math.sin(el) * .9 - .1, d + .42 * cy]; f.set(FEP[3], FE).rod([u, y - .34, d - .05], F, .012, IRON, 5); f.set(ALL, STONE).rod(F, [F[0] - .07 * sy, F[1], F[2] - .07 * cy], .03, ZINC, 8); }
}
// Iron spiral stair to a gallery
function spiral(c, f, st, u, d, y0, y1, R) {
  const n = Math.max(8, Math.round((y1 - y0) / .2)), r = .78, tw = 5.0 + (y1 - y0) * .25, a0 = -1.57 - tw; c?.set(st.fe, FE).rod([u, y0 - .1, d], [u, y1 + 1.0, d], .05, IRON, 8); let last = null;
  for (let i = 0; i < n; i++) { const a = a0 + tw * i / n, b = a + tw / n * 1.25, y = y0 + (y1 - y0) * (i + 1) / n, p = (t, k, h) => [u + Math.cos(t) * k, h, d + Math.sin(t) * k]; if (c) { c.set(st.fe, FE); c.quad(p(a, .04, y), p(b, .04, y), p(b, r, y), p(a, r, y), i * .1, 1 - (IRON.y + 60) / PY, i * .1 + .1, 1 - (IRON.y + 4) / PY); c.quad(p(a, r, y - .05), p(b, r, y - .05), p(b, r, y), p(a, r, y), i * .1, 1 - (IRON.y + 24) / PY, i * .1 + .1, 1 - (IRON.y + 4) / PY); c.quad(p(a, .04, y - .05), p(a, r, y - .05), p(a, r, y), p(a, .04, y), i * .1, 1 - (IRON.y + 24) / PY, i * .1 + .2, 1 - (IRON.y + 4) / PY); const h = p(a, r - .02, y + .92); if (last) c.rod(last, h, .022, IRON, 5); last = h; if (i % 2 === 0) c.rod(p(a, r - .02, y), h, .011, IRON, 5); } if (f) { f.set(st.fe, FE); if (i % 2) f.rod(p(a, r - .02, y), p(a, r - .02, y + .92), .011, IRON, 5); f.turn(BULB, p(a, r - .02, 0)[0], p(a, r - .02, 0)[2], y - .1, y - .05, IRON, 6, .5); const m = [a + .06, a + .2].map(t => p(t, r - .02, y + .46)); f.rod(m[0], m[1], .008, IRON, 5); } }
}

/* ---------- one house from its seed ---------- */
function styleOfHouse(h) {
  const q = i => hash(h.seed, i, 4021), pick = (L, i) => L[q(i) * L.length | 0], k1 = h.k === 1, r = q(1); const p = pick(PAINT, 2), same = q(3) < .62;
  const type = k1 ? r < .5 ? 'carved' : r < .68 ? 'glazed' : r < .9 ? 'iron' : 'plain' : (W.plain?.(h.i) /* outer districts: lace balconies are rare */ ? r < .05 ? 'carved' : r < .14 ? 'glazed' : r < .34 ? 'iron' : 'plain' : r < .3 ? 'carved' : r < .4 ? 'glazed' : r < .46 ? 'iron' : 'plain'), iron = type === 'iron';
  return { type, p, p2: same ? p : pick(PAINT, 4), pc: pick(PAINT, 5), pd: pick(DOORP, 6), fe: pick(FEP, 7), fe2: pick(FEP, 8), stone: pick(STONEP, 9), tin: pick([0x8a4a3a, 0x9aa09d, 0x6f7a74, 0xa9aeac, 0x75564a].map(lin), 10), rail: pick(RAILS, 11), lace: q(12) < .82 ? q(13) < .55 ? ARCH : LACE : null, post: q(14) * 3 | 0, hem: q(15) < .55, strut: q(16) < .4, sash: q(17) * 3.9 | 0, wash: q(18) < .5 ? .7 : .1, vine: q(19) < (k1 ? .3 : .34), hood: iron ? q(20) < .6 ? 2 : 1 : k1 && type !== 'carved' && q(20) < .4 ? 1 : 0, shut: !iron && q(21) < (k1 ? .34 : .16), portal: iron && q(22) < .75, no: q(23) * 8 | 0, sur: q(27) < .28 ? 0 : q(27) < .66 ? 1 : 2, depth: 1.0 + q(24) * .45, spiral: q(25) < .4, bars: q(26) < .55 };
}
// Is there a neighbour within reach in front of the wall?
function blocked(h, e, D, near) {
  for (const t of [.12, .5, .88]) { const x = e.a[0] + (e.b[0] - e.a[0]) * t + e.nx * D, z = e.a[1] + (e.b[1] - e.a[1]) * t + e.nz * D; for (const o of near) if (o !== h && x > o.bb[0] && x < o.bb[2] && z > o.bb[1] && z < o.bb[3] && inside(o.O, x, z)) return true; } return false;
}
const inside = (O, x, z) => { let r = false; for (let i = 0, j = O.length - 1; i < O.length; j = i++) { const a = O[i], b = O[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
const isRoad = e => !e.tu && e.c < 14;
// What each wall of a house can carry; asked once
function plan(h, all) {
  const near = all.filter(o => o !== h && o.bb[0] < h.bb[2] + 3 && o.bb[2] > h.bb[0] - 3 && o.bb[1] < h.bb[3] + 3 && o.bb[3] > h.bb[1] - 3), L = [];
  for (const e of h.E) {
    if (e.l < 2.6 || e.gab && e.l < 5 || h.mh > .5 || h.H < 2.4 || blocked(h, e, 1.0, near)) continue; let room = 9, front = 1;
    if (W.tileEdges) { const x = (e.a[0] + e.b[0]) / 2 + e.nx, z = (e.a[1] + e.b[1]) / 2 + e.nz, r = nearest(x, z, 17, isRoad); if (r && ((r.x - x) * e.nx + (r.z - z) * e.nz) > r.d * .5) room = r.d + 1 - r.e.w / 2; else front = 0; } else front = e.nz > .5 ? 1 : 0;
    L.push({ e, front: e.door >= 0 ? 1 : front, room });
  }
  return L;
}
// A blind side wall beside a street: windows bricked up long ago, one small one left, wall anchors, pipe and wires
function blind(c, f, m, st, h, e, L, hi, lo, R) {
  const n = Math.max(1, Math.round(L / 3.4)), fl = Math.max(1, Math.floor((h.H - hi) / 3.5));
  for (let i = 0; i < n; i++) for (let y = 0; y < fl; y++) { const r = R(), u = L * (i + .5) / n, y0 = hi + .95 + y * 3.5, a = u - .5, b = u + .5, y1 = y0 + 1.75; if (y1 > h.H - .7 || r > .72) continue;
    if (r < .2) { const w = { u, y: y0 + 1.05, w: .8, h: 1.3, f: 0, r, r2: .1 }; c?.set(st.p2, GLASS(r < .1 ? 190 : 20)).pic(u - .4, .02, u, .02, y0 + .4, y0 + 1.7, SASH[3], 1, 0); c?.pic(u, .02, u + .4, .02, y0 + .4, y0 + 1.7, SASH[3]); dressing(c, f, { ...st, shut: false, hood: 0, sur: 1 }, w, R); if (y === 0) bars(m, f, st, w); continue; }
    c?.set(st.stone, STONE).box(a - .13, a, y0, y1 + .13, 0, .06, STUC, 'flr'); c?.box(b, b + .13, y0, y1 + .13, 0, .06, STUC, 'flr'); c?.box(a, b, y1, y1 + .13, 0, .06, STUC, 'fb'); c?.box(a - .17, b + .17, y0 - .1, y0, 0, .11, STUC); c?.set([st.stone[0] * .72, st.stone[1] * .7, st.stone[2] * .66], STONE).box(a, b, y0, y1, 0, .018, STUC, 'f'); }
  for (let y = 1; y < fl; y++) for (let i = 0; i <= n; i++) { const u = Math.min(L - .3, Math.max(.3, L * i / n)), q = hi + y * 3.5; c?.set(FEP[2], FE).box(u - .02, u + .02, q - .28, q + .28, 0, .04, IRON, 'flr'); }
  downpipe(m, f, L - .16, lo, h.H - .1, .42); if (R() < .8) cables(m, f, L, Math.min(h.H - .5, hi + 3.3), n, R); if (R() < .4) dish(m, f, L * .7, h.H - 1.2, R, .5);
}
function house(h, c, f, only, m = c) {     // m: where the small things go
  const st = h.old ||= styleOfHouse(h);
  for (const o of h.walls) {
    if (only && o !== only) continue; const { e, front, room } = o;
    if (e.gab && !front) continue; const g = grid(h, e), L = e.l, R = rand(h.seed * 31 + e.j * 977 + 5), hi = Math.max(e.g0, e.g1), lo = Math.min(e.g0, e.g1); c?.frame(h, e); f?.frame(h, e); m?.frame(h, e); if (f && !front) continue; if (e.gab) { blind(c, f, m, st, h, e, L, hi, lo, R); continue; } if (h.lite) { for (let i = 0; i < g.n; i++) { for (let y = Math.max(0, g.f0); y < g.floors; y++) { const w = g.win(i, y); if (!w.blank && w.kind === 'window') dressing(c, f, { ...st, shut: false, sur: Math.max(1, st.sur) }, w, R); } const d = g.door(i); if (d && !ownDoor(h)) door(c, f, st, d, R, d.y - d.h / 2); } downpipe(m, f, .14, lo, h.H - .1, .42); continue; }
    const B = []; for (let i = 0; i <= g.n; i++) B.push(Math.min(L - .1, Math.max(.1, i * g.b))); const top = g.floors - 1, busy = new Set(); let gal = false; for (let i = 0; i < g.n && !gal; i++) for (let y = 1; y <= top; y++) if (g.win(i, y).kind === 'gallery') gal = true;
    const D = Math.min(st.depth, Math.max(.55, room - .2)), kind = gal ? 'glazed' : !front && st.type !== 'plain' ? R() < .5 ? 'carved' : 'plain' : st.type; let vineY = 0, dr = null; for (let i = 0; i < g.n; i++) dr ||= g.door(i);
    // a long front is several houses in a row: each has its own way with balconies and its own paint
    const segs = [], nS = g.n > 8 ? Math.max(2, Math.round(g.n / 5)) : 1; for (let s = 0, a = 0; s < nS; s++) { const b = s === nS - 1 ? g.n : Math.round(g.n * (s + 1) / nS + (hash(h.seed, s, 905) - .5) * 1.6), sx = nS < 2 || !s ? st : styleOfHouse({ k: h.k, seed: h.seed + s * 7919 }), ks = nS < 2 ? kind : gal ? 'glazed' : front ? ['carved', 'plain', 'iron', 'glazed', 'plain', 'iron'][(s * (1 + (h.seed & 1) * 4) + (h.seed >> 1)) % 6] : kind; segs.push({ a, b, st: sx, kind: ks }); if (s && !Array.from({ length: g.n }, (_, i) => g.door(i)).some(d => d && Math.abs(d.u - B[a]) < d.w / 2 + .45)) { c?.set(sx.stone, STONE).box(B[a] - .2, B[a] + .2, e.shop ? g.fh : Math.min(lo, 0) - .2, h.H - .15, 0, .07, STUC, 'flr'); f?.set(sx.stone, STONE).box(B[a] - .25, B[a] + .25, h.H - .6, h.H - .3, 0, .13, STUC); if (!e.shop) f?.box(B[a] - .25, B[a] + .25, lo - .1, lo + .75, 0, .11, STUC, 'flrt'); } a = b; }
    const at = i => segs.find(s => i < s.b).st; let span = null;
    for (const { a: s0, b: s1, st, kind } of segs) {
    // a big house hangs its gallery on part of the front only
    let i0 = s0, i1 = s1; const N = s1 - s0; if (N > 6 && kind === 'carved') { const k = 3 + (R() * 3 | 0); i0 = s0 + Math.floor((N - k) * R()); i1 = i0 + k; } else if (N > 3 && kind === 'glazed' && !gal && R() < .5) { i1 = s1 - 1 - (R() * 2 | 0); }
    const sp = B.slice(i0, i1 + 1), low = !front ? { ...st, lace: null, hem: false, wash: .3 } : st; if (nS > 1 && sp.length > 1) { sp[0] += .24; sp[sp.length - 1] -= .24; } span ||= sp;
    for (let y = 1; y <= top; y++) {
      const yf = y * g.fh, yt = y === top ? h.H - .32 : (y + 1) * g.fh - .24, roof = y === top; if (yf - hi < 2.35 || yt - yf < 2) continue;
      if (kind === 'glazed' && (gal || y === top || R() < .3)) { gallery(c, f, low, sp[0], sp[sp.length - 1], yf, yt, gal ? Math.min(D, .8) : D, R, { roof }); for (let i = i0; i < i1; i++) busy.add(i + ',' + y); }
      else if (kind === 'carved' || kind === 'glazed') { balcony(c, f, low, sp, yf, yt, D, R, { roof }); vineY ||= yf; const q0 = i0 + (R() * (i1 - i0) | 0); for (let i = i0; i < i1; i++) { busy.add(i + ',' + y); const w = g.win(i, y); if (!w.blank && (i === q0 || (i - q0) % 3 === 0)) french(c, f, st, w, yf + .01, R); else if (!w.blank) casing(c, f, st, w.u - w.w / 2, w.u + w.w / 2, w.y - w.h / 2, w.y + w.h / 2, w.arch); } }
      else if (kind === 'iron') for (let i = s0; i < s1; i++) { const mid = dr && nS < 2 ? (i === dr.i) : i === s0 + (N >> 1); if (mid || hash(h.seed, i, 60 + y) < .32 && !busy.has(i - 1 + ',' + y)) { const w = g.win(i, y); if (w.blank) continue; const v = Math.min(g.b * .48, .95); ironwork(c, f, st, Math.max(.08, w.u - v), Math.min(L - .08, w.u + v), yf + .04, Math.min(D, .85), R); french(c, f, { ...st, p2: st.pd }, w, yf + .05, R); busy.add(i + ',' + y); } }
    } }
    // a veranda at the ground for low houses
    if (h.k === 0 && top === 0 && front && kind === 'carved' && room > D + 1.1 && Math.abs(e.g1 - e.g0) < .7 && L > 5 && h.H - hi > 2.5) { balcony(c, f, st, span, hi + .16, h.H - .3, D, R, { roof: 1, ground: 1, low: lo - .3, door: dr ? dr.u : L / 2 }); vineY = h.H - 1.75; }
    for (let i = 0; i < g.n; i++) for (let y = Math.max(0, g.f0); y <= top; y++) { if (busy.has(i + ',' + y)) continue; const w = g.win(i, y); if (w.blank || w.kind !== 'window') continue; const r = hash(h.seed + i, y, 311); if (!front && r > .5) continue; const sw = at(i); dressing(c, f, front ? sw : { ...sw, shut: false, hood: 0 }, w, R); if (y === 0 && st.bars && w.y - w.h / 2 - lo < 2.2 && !st.shut) bars(m, f, st, w); else if (r < .16 && !st.hood && w.y - w.h / 2 - hi > 2.6) cooler(m, f, w.u - .4, w.y - w.h / 2 - .72, R); }
    if (!e.shop && dr && !ownDoor(h)) for (let i = 0; i < g.n; i++) { const d = g.door(i); if (d) door(c, f, st, d, R, d.y - d.h / 2); }
    if (front && !e.shop) for (let i = 0; i < g.n; i++) { // where the hill leaves a tall blank foot: windows of the half-cellar
      const q = g.ground(i), d = g.door(i); if (d || g.b < 1.7) continue; let s = 99; for (let y = g.f0; y <= top && s > 90; y++) { const w = g.win(i, y); if (!w.blank) s = (w.kind === 'window' ? w.y - w.h / 2 : y * g.fh) - q; } if (s < 1.8 || s > 90) continue;
      const w = at(i), u = (i + .5) * g.b, tall = s > 2.75, y0 = q + (tall ? .85 : .3), y1 = Math.min(q + s - (tall ? .55 : .5), y0 + (tall ? 1.45 : .75)), a = u - .46, b = u + .46; if (y1 - y0 < .4) continue;
      c?.set(w.p2, GLASS(hash(h.seed, i, 415) < .4 ? 180 : 20)).pic(a, .02, u, .02, y0, y1, SASH[3], 1, 0); c?.pic(u, .02, b, .02, y0, y1, SASH[3]); c?.set(w.stone, STONE).box(a - .13, a, y0, y1 + .13, 0, .06, STUC, 'flr'); c?.box(b, b + .13, y0, y1 + .13, 0, .06, STUC, 'flr'); c?.box(a, b, y1, y1 + .13, 0, .06, STUC, 'fb'); c?.box(a - .16, b + .16, y0 - .09, y0, 0, .1, STUC); if (w.bars || !tall) bars(m, f, w, { u, y: (y0 + y1) / 2, w: .92, h: y1 - y0 });
    }
    if (front) {
      const over = g.sill + g.wh + (st.hood ? .5 : .2), line = Math.min(h.H - .5, Math.max(0, Math.ceil((hi + 2.3 - over) / g.fh)) * g.fh + over);     // pipes and wires run just above a row of windows
      if (!e.shop && L > 3.5 && R() < .7) { const x = Math.min(L - .4, Math.max(.4, ((dr ? dr.i : 0) + (R() < .5 ? 0 : 1)) * g.b)); gas(m, f, st, L, e, x, line, R); } if (R() < .85) cables(m, f, L, Math.min(h.H - .45, line + .2 + R() * .12), g.n, R);
      downpipe(m, f, R() < .5 ? .14 : L - .14, (R(), lo), h.H - .1, .42); if (R() < .35) dish(m, f, L * (.15 + .7 * R()), h.H - 1.1, R, vineY || kind !== 'plain' ? D + .35 : .5);
      if (st.vine && (vineY || h.H - hi > 3)) { const a = span[0] + .2, b = span[span.length - 1] - .2, u = R() < .5 ? a : b, w = Math.min(b - a, 3 + R() * 4), y = vineY || Math.min(h.H - 1.4, hi + 2.3); creeper(c, f, u, u === a ? a : b - w, u === a ? a + w : b, lo, y + (vineY ? .1 : 0), y + 1.15, vineY ? D : .1, R); }
    } else { if (R() < .3) dish(m, f, L * (.15 + .7 * R()), h.H - 1.2, R, .5); if (st.spiral && top >= 1 && L > 6.5 && room > 2.4) { const yf = g.fh; if (yf - hi < 4.6 && yf - hi > 2.3) { spiral(c, f, st, L - 1.0, (kind === 'plain' ? 0 : D) + .95, lo, yf, R); if (kind === 'plain') { c?.set(st.fe, FE).box(L - 1.7, L - .1, yf - .06, yf, 0, 1.0, IRON); fret(c, null, L - 1.7, .98, L - .1, .98, yf, yf + .95, SCROLL); } } } }
  }
}

/* ---------- the material ---------- */
let mat = null;
export function init() {
  if (mat) return mat; const L = new T.TextureLoader(), t = (u, srgb) => { const x = L.load(u); if (srgb) x.colorSpace = T.SRGBColorSpace; x.wrapS = T.RepeatWrapping; x.anisotropy = 8; return x; }, D = { value: t('tex/old-d.jpg', false) };
  mat = new T.MeshStandardMaterial({ map: t('tex/old-c.webp', true), alphaTest: .5, side: T.DoubleSide, roughness: .8 }); mat.name = 'old'; mat.shadowSide = T.DoubleSide;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uNight: shared.uNight, uTime: shared.uTime, uD: D });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT,aM; varying vec4 vT,vM; uniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vT=aT; vM=aM; { float a=uTime*1.7+dot(position.xz,vec2(1.9,1.3)); transformed.xz+=aM.w*vec2(.028,.022)*(sin(a)+.5*sin(a*2.3+position.y*2.)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT,vM; uniform float uNight; uniform sampler2D uD; vec3 oE; float oR; vec2 oN;')
      .replace('#include <map_fragment>', `vec4 tc=texture2D(map,vMapUv); vec3 dd=texture2D(uD,vMapUv).rgb; vec2 px=max(abs(dFdx(vMapUv)),abs(dFdy(vMapUv)))*vec2(${PX}.,${PY}.); float lod=max(0.,log2(max(px.x,px.y)));
        float gl=vM.z>.02?smoothstep(.62,.7,tc.a)*smoothstep(.9,.8,tc.a)*smoothstep(3.5,1.5,lod):0.; diffuseColor=vec4(tc.rgb*mix(vec3(1.),vT.rgb*1.5,dd.b)*vT.a*mix(1.,.36,gl*smoothstep(.1,.3,max(tc.r,max(tc.g,tc.b))-min(tc.r,min(tc.g,tc.b)))),min(1.,tc.a*(1.+lod*.05)));
        oN=(dd.rg*2.-1.)*(1.-gl); oR=mix(mix(.95,vM.x,.35+.65*dd.b),.05,gl); if(vM.z>.02&&vM.z<.3) oE=vec3(0.); else oE=vec3(1.,.62,.3)*uNight*gl*(.12+tc.rgb*2.6)*vM.z*1.05;`)
      .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.a=1.;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=oR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.y*dd.b;')
      .replace('#include <normal_fragment_maps>', `{ vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition); vec2 s=dFdx(vMapUv),t=dFdy(vMapUv); vec3 q=cross(b,normal),r=cross(normal,a),X=q*s.x+r*t.x,Y=q*s.y+r*t.y; float m=max(dot(X,X),dot(Y,Y)); if(m>0.){ m=inversesqrt(m); normal=normalize(normal+(X*oN.x+Y*oN.y)*m*1.15*faceDirection); } }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=oE;');
  };
  return mat;
}

/* ---------- tiles ---------- */
const wants = h => h.k === 1 || h.k === 0 && h.O.length < 14;
const QUOTA = 60000;      // triangles of the plain set in one tile
let lastFrame = -1, spent = 0;
class Tile {
  constructor(group, out) {
    this.g = group; this.H = out.houses.filter(wants); this.all = out.houses; this.blocks = []; this.big = 0; if (!this.H.length) return;
    for (const h of this.all) if (!h.bb) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of h.O) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } h.bb = [a, b, c, d]; }
    this.H.sort((a, b) => (b.k - a.k) || a.bb[0] - b.bb[0]); this.job = this.build();
    // an invisible speck asks, once a frame, what is still to do
    const t = this.tick = new T.Mesh(SPECK, mat); SPECK.userData.shared = SPECK.userData.speck = true; t.castShadow = t.receiveShadow = true; t.frustumCulled = false; t.matrixAutoUpdate = false; t.onBeforeRender = (r, s, cam) => this.step(r, cam); t.userData.free = () => { this.dead = true; for (const h of this.H) for (const w of h.walls || []) w.near = null; }; group.add(t);
    if (LOOK.sync) this.finish();
  }
  finish() { while (this.job && !this.job.next().done); this.job = null; }
  // four blocks a tile, so that those behind the rider are not drawn
  *build() {
    let ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9; for (const h of this.H) { ax = Math.min(ax, h.bb[0]); az = Math.min(az, h.bb[1]); bx = Math.max(bx, h.bb[2]); bz = Math.max(bz, h.bb[3]); } const mx = (ax + bx) / 2, mz = (az + bz) / 2, Q = [[], [], [], []]; for (const h of this.H) Q[((h.bb[0] + h.bb[2]) / 2 > mx ? 1 : 0) + ((h.bb[1] + h.bb[3]) / 2 > mz ? 2 : 0)].push(h);
    let tri = 0; for (const L of Q) { const m = new Mesh_(4096), small = new Mesh_(2048), box = [1e9, 1e9, -1e9, -1e9]; for (const h of L) { h.walls ||= plan(h, this.all); const n = tri + (m.t + small.t) / 3; h.lite = n > QUOTA * (h.k ? 1 : .8); if (n > QUOTA * 1.5) { h.walls = []; continue; } house(h, m, null, null, small); box[0] = Math.min(box[0], h.bb[0]); box[1] = Math.min(box[1], h.bb[1]); box[2] = Math.max(box[2], h.bb[2]); box[3] = Math.max(box[3], h.bb[3]); yield; } if (this.dead) return; if (m.t) { const big = m.t; tri += (m.t + small.t) / 3; this.big += big / 3; yield; const o = m.add(small).mesh(); o.userData.cut = { big, all: m.t, y: L[0].y, box }; this.blocks.push(o); this.g.add(o); yield; } } this.tris = tri;
  }
  step(r, cam) {
    if (this.dead) return; const n = r.info.render.frame; if (n !== lastFrame) { lastFrame = n; spent = 0; } for (const o of this.blocks) { const { big, all, y, box: b } = o.userData.cut, p = cam.position, d = Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[2]), Math.max(b[1] - p.z, 0, p.z - b[3]), Math.max(0, p.y - y - 20)); o.geometry.setDrawRange(0, d < 75 ? all : big); } const t0 = performance.now(), cap = LOOK.sync ? 1e9 : 2.4; if (spent > cap) return;
    if (this.job) { while (performance.now() - t0 + spent < cap) if (this.job.next().done) { this.job = null; break; } }
    else {
      const e = cam.position; let best = null, bd = LOOK.near;
      for (const h of this.H) {
        if (!h.walls?.length) continue; const fx = Math.max(h.bb[0] - e.x, 0, e.x - h.bb[2]), fz = Math.max(h.bb[1] - e.z, 0, e.z - h.bb[3]), up = Math.max(0, e.y - h.y - h.H - 4), far = Math.hypot(fx, fz, up); if (far > LOOK.drop + 5 || far > LOOK.near && !h.has) continue; h.has = false;
        for (const w of h.walls) { if (!w.front) continue; const { a, b, l, nx, nz } = w.e, t = Math.min(1, Math.max(0, ((e.x - a[0]) * (b[0] - a[0]) + (e.z - a[1]) * (b[1] - a[1])) / (l * l))), d = Math.hypot(e.x - a[0] - (b[0] - a[0]) * t, e.z - a[1] - (b[1] - a[1]) * t, up), faces = (e.x - a[0]) * nx + (e.z - a[1]) * nz > -.5, m = w.near; if (m) { h.has = true; m.visible = faces && d < LOOK.near + 6; m.castShadow = d < 13; if (d > LOOK.drop) { this.g.remove(m); m.geometry.dispose(); w.near = null; } } else if (faces && d < bd) { if (LOOK.sync) this.close(h, w); else { best = [h, w]; bd = d; } } }
      }
      if (best) this.close(...best);
    }
    spent += performance.now() - t0;
  }
  close(h, w) { FINE.n = FINE.t = 0; house(h, null, FINE, w); const m = FINE.t ? FINE.mesh() : new T.Mesh(SPECK, mat); m.frustumCulled = !!FINE.t; this.g.add(m); w.near = m; h.has = true; }
}
// Nothing to see, but the same attributes, so the material is compiled before the first balcony shows up
const SPECK = new T.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2], ['aT', 4], ['aM', 4]]) SPECK.setAttribute(n, new T.BufferAttribute(new Float32Array(3 * k), k));
const FINE = new Mesh_(8192);
export function tile(id, group, out) { init(); return new Tile(group, out); }

/* ---------- three houses to look at ---------- */
export async function lab({ scene, tex, p }) {
  const m = await import('../buildings.js'), set = p.set || [[1, 11, 13, 11.3, 11], [1, 40, 15.5, 11.3, 11], [1, 25, 10, 7.6, 10]]; await m.lab({ scene, tex, p: { set, gap: p.gap ?? 1.4 }, ground: null });
  const gap = p.gap ?? 1.4; let x = -set.reduce((s, q) => s + q[2], 0) / 2; const houses = []; for (const [k, seed, w, H, d] of set) { let O = [[x, -d], [x + w, -d], [x + w, 0], [x, 0]].reverse(); const E = O.map((a, j) => { const b = O[(j + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return { a, b, l, nx: -dz / l, nz: dx / l, g0: 0, g1: 0 }; }), h = { i: 0, k, seed, y: 0, H, mh: 0, lo: 0, O, E }; dress(h, [0, 1]); houses.push(h); x += w + gap; }
  init(); await new Promise(r => { const t = () => mat.map.image && mat.map.image.width ? r() : setTimeout(t, 50); t(); }); await new Promise(r => setTimeout(r, 1500));
  const g = new T.Group(); scene.add(g); LOOK.sync = true; for (const h of houses) if (p.type?.[houses.indexOf(h)]) h.old = { ...styleOfHouse(h), ...p.type[houses.indexOf(h)] }; const t0 = performance.now(), t = tile(0, g, { houses }); t.finish(); const t1 = performance.now(); if (!p.plain) for (const h of houses) for (const w of h.walls) if (w.front && w.e.nz > .5) t.close(h, w); console.warn(`old: plain ${t.tris} triangles (${t.big} from afar) ${(t1 - t0).toFixed(1)} ms; near ${houses.map(h => h.walls.map(w => (w.near?.geometry.index?.count / 3) | 0))} in ${(performance.now() - t1).toFixed(1)} ms; ${houses.map(h => h.old.type)}`); LOOK.sync = false; t.dead = true;
}
