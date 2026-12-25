// Every roof of the city. Near: the real outline under a hipped or gabled roof (straight skeleton) or a flat one with
// felt and parapet, eaves, gutters, ridge caps and the things people put up there, all in one mesh a tile.
// Far: FarRoofs, one instanced frustum for roofs, chimneys, lift houses and tanks.
import * as T from '../../lib/three.module.js';
import { W, TS, rand } from '../world.js';
import { shared } from '../sky.js';
import { Pack, sortAll, sorted } from '../cull.js';
export const name = 'roofs';
export const owns = k => k !== 8 && k !== 6;   // landmarks and churches bring their own roofs

/* ---------- what a roof is made of ---------- */
const PAINT = 0, TIN = 1, TILE = 2, FELT = 3, SLATE = 4, BRICK = 5, PLASTER = 6, GLASS = 7, WOOD = 8, LEAF = 9, S = (l, wear = 4) => l * 16 + wear, TINT = 0xff00ff;
// Shares counted on photos from Narikala: zinc about half of all roofs, red-brown paint a quarter, then asbestos sheet, clay tile, bright red.
const SILVER = [0xaab3b5, 0x9aa6a8, 0xb9c0c0, 0x8f9a9c, 0xa3a8a4, 0xc3c8c6], BLUE = [0x8a9dac, 0x7d92a3], RUST = [0x73503c, 0x66483a, 0x7d5a45, 0x594037, 0x6e5546], RED = [0x96492f, 0x8a4230, 0xa05836], CRIMSON = [0xa32f35, 0xb23a3a, 0x8c2b34], GREEN = [0x4d6b5a, 0x5b7a6d], DARK = [0x4a535b, 0x3f464d, 0x5a4a44],
  SHEET = [0xa39c8e, 0x8f897d, 0xb0a998, 0x7f7a70], CLAY = [0xa66a42, 0x955b38, 0xb07a4e, 0x8a563a, 0xb58558], FELTS = [0x55534f, 0x625f5a, 0x716d66, 0x4b4a48, 0x7f7b73, 0x8d8f8e, 0xa6a8a6, 0xbfbfba, 0xd6d6d0, 0x969a9c];
const MIX = { 0: [[TIN, SILVER, 42], [TIN, BLUE, 8], [SLATE, SHEET, 18], [TIN, RUST, 15], [TIN, RED, 5], [TIN, CRIMSON, 3], [TIN, GREEN, 2], [TILE, CLAY, 5], [TIN, DARK, 2]], 1: [[TIN, RUST, 29], [TIN, SILVER, 36], [TILE, CLAY, 13], [TIN, RED, 7], [TIN, CRIMSON, 4], [TIN, DARK, 5], [SLATE, SHEET, 6]],
  2: [[TIN, SILVER, 46], [TIN, RUST, 30], [TIN, DARK, 14], [TIN, GREEN, 6], [TIN, RED, 4]], 5: [[TIN, RUST, 28], [TIN, SILVER, 30], [SLATE, SHEET, 32], [TIN, BLUE, 6], [FELT, FELTS, 4]], 6: [[TIN, SILVER, 45], [TILE, CLAY, 25], [TIN, DARK, 15], [TIN, GREEN, 15]] };
const hash = (s, q) => { let h = Math.imul(s + 1, 0x9E3779B1) ^ Math.imul(q + 7, 0x85EBCA6B); h ^= h >>> 15; h = Math.imul(h, 0xC2B2AE35); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
// Shape and look from kind and seed alone, so near and far agree. col = colour from the map, or -1.
export function form(k, seed, w, d, h = 9, col = -1) {
  const pitched = k === 0 || k === 5 ? hash(seed, 1) < .95 : k === 1 ? hash(seed, 1) < .93 : k === 2 ? seed % 2 === 1 : k === 6 ? true : k === 3 && h < 14 ? hash(seed, 1) < .45 : false;
  let s = FELT, c = FELTS[hash(seed, 2) * FELTS.length | 0];
  if (pitched && Math.min(w, d) < 60) { const M = MIX[k] || MIX[2]; let r = hash(seed, 3) * 100; for (const m of M) { s = m[0]; c = m[1][hash(seed, 4) * m[1].length | 0]; if ((r -= m[2]) < 0) break; } }
  if (col >= 0) c = col;
  const slope = s === TILE ? .46 + .12 * hash(seed, 5) : k === 5 ? .2 + .15 * hash(seed, 5) : k === 6 ? .55 : .28 + .22 * hash(seed, 5), wear = s === TIN ? [1, 2, 4, 6, 9][hash(seed, 6) * 5 | 0] : hash(seed, 6) * 15 | 0;
  return { pitched: pitched && Math.min(w, d) < 60, s, c, slope, wear, gable: k === 6 || hash(seed, 7) < (k === 2 ? .1 : k === 5 ? .85 : .42), ov: k === 2 ? 0 : k === 5 ? .22 : .42, tone: .88 + .24 * hash(seed, 8) };
}
const formOf = i => { const B = W.b; return form(B.kind[i], B.seed[i], B.w[i], B.d[i], B.h[i], B.roof[i]); };
export const roofLook = i => { const f = formOf(i); return { s: f.s, c: new T.Color(f.c), pitched: f.pitched }; };
// The colour FarRoofs shows, for the plain boxes that take over farther out
export const farColor = i => { const f = formOf(i), c = new T.Color(mul(f.c, f.tone)), g = c.r * .3 + c.g * .55 + c.b * .15; return c.setRGB(g + (c.r - g) * .9, g + (c.g - g) * .9, g + (c.b - g) * .9).multiplyScalar(1.04); };
const mul = (c, k) => { const q = v => Math.min(255, Math.max(0, v * k)) | 0; return q(c >> 16) << 16 | q(c >> 8 & 255) << 8 | q(c & 255); };

/* ---------- a growing mesh ---------- */
class Buf {
  constructor(n) { this.n = this.t = 0; this.size(n); }
  size(n) { const o = this; const g = (A, k, old) => { const a = new A(n * k); if (old) a.set(old); return a; }; this.P = g(Float32Array, 3, o.P); this.N = g(Int8Array, 4, o.N); this.U = g(Float32Array, 2, o.U); this.C = g(Uint8Array, 4, o.C); this.I = g(Uint32Array, 3, o.I); this.cap = n; }
  room(k) { if (this.n + k > this.cap || this.t / 3 + k > this.cap) this.size(Math.max(this.cap * 2, this.n + k)); }
  v(x, y, z, nx, ny, nz, u, w, c, a) { const i = this.n++, p = i * 3, q = i * 4; this.P[p] = x; this.P[p + 1] = y; this.P[p + 2] = z; this.N[q] = nx * 127; this.N[q + 1] = ny * 127; this.N[q + 2] = nz * 127; this.U[i * 2] = u; this.U[i * 2 + 1] = w; this.C[q] = c >> 16; this.C[q + 1] = c >> 8; this.C[q + 2] = c; this.C[q + 3] = a; return i; }
  tri(a, b, c) { this.I[this.t++] = a; this.I[this.t++] = b; this.I[this.t++] = c; }
  // four corners counter-clockwise seen from outside; uv in metres
  quad(a, b, c, d, col, lay, u0 = 0, v0 = 0) {
    this.room(4); const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const u = Math.hypot(ax, ay, az), v = Math.hypot(bx, by, bz);
    const i = this.v(a[0], a[1], a[2], nx, ny, nz, u0, v0, col, lay); this.v(b[0], b[1], b[2], nx, ny, nz, u0 + u, v0, col, lay); this.v(c[0], c[1], c[2], nx, ny, nz, u0 + u, v0 + v, col, lay); this.v(d[0], d[1], d[2], nx, ny, nz, u0, v0 + v, col, lay); this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3);
  }
  // box standing on y, without a bottom unless asked
  box(x, y, z, w, h, d, c, lay, bottom) {
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, g = y + h;
    this.quad([a, y, f], [b, y, f], [b, g, f], [a, g, f], c, lay); this.quad([b, y, e], [a, y, e], [a, g, e], [b, g, e], c, lay); this.quad([b, y, f], [b, y, e], [b, g, e], [b, g, f], c, lay); this.quad([a, y, e], [a, y, f], [a, g, f], [a, g, e], c, lay); this.quad([a, g, f], [b, g, f], [b, g, e], [a, g, e], c, lay); if (bottom) this.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], c, lay); return this;
  }
  // straight stick with 3 or more sides between two points
  rod(a, b, r, c, lay, s = 4, r2 = r, cap = false) {
    this.room(s * 2 + 4 + s); const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, x = dx / l, y = dy / l, z = dz / l; let ux = Math.abs(y) > .9 ? 1 : 0, uy = Math.abs(y) > .9 ? 0 : 1, uz = 0; let px = uy * z - uz * y, py = uz * x - ux * z, pz = ux * y - uy * x; const q = Math.hypot(px, py, pz); px /= q; py /= q; pz /= q; const qx = y * pz - z * py, qy = z * px - x * pz, qz = x * py - y * px, i = this.n;
    for (let j = 0; j <= s; j++) { const t = (j + .5) / s * 6.28319, k = Math.cos(t), m = Math.sin(t), nx = px * k + qx * m, ny = py * k + qy * m, nz = pz * k + qz * m; this.v(a[0] + nx * r, a[1] + ny * r, a[2] + nz * r, nx, ny, nz, t * r, 0, c, lay); this.v(b[0] + nx * r2, b[1] + ny * r2, b[2] + nz * r2, nx, ny, nz, t * r, l, c, lay); }
    for (let j = 0; j < s; j++) { const k = i + j * 2; this.tri(k, k + 2, k + 1); this.tri(k + 1, k + 2, k + 3); }
    if (cap) { const o = this.n; for (let j = 0; j < s; j++) { const k = (i + j * 2 + 1) * 3; this.v(this.P[k], this.P[k + 1], this.P[k + 2], x, y, z, 0, 0, c, lay); } for (let j = 1; j < s - 1; j++) this.tri(o, o + j, o + j + 1); } return this;
  }
  // copy a prepared thing: turned by (cos, sin), scaled, TINT replaced
  stamp(g, x, y, z, co, si, sx = 1, sy = sx, sz = sx, tint = 0xffffff, lay = -1) {
    const n = g.n, b = this.n; this.room(Math.max(n, g.t / 3 | 0)); const { P, N, U, C, I } = this;
    for (let i = 0, p = b * 3, q = b * 4, a = 0, e = 0; i < n; i++, p += 3, q += 4, a += 3, e += 4) {
      const lx = g.P[a] * sx, lz = g.P[a + 2] * sz; P[p] = x + co * lx + si * lz; P[p + 1] = y + g.P[a + 1] * sy; P[p + 2] = z - si * lx + co * lz;
      N[q] = co * g.N[e] + si * g.N[e + 2]; N[q + 1] = g.N[e + 1]; N[q + 2] = -si * g.N[e] + co * g.N[e + 2]; U[(b + i) * 2] = g.U[i * 2]; U[(b + i) * 2 + 1] = g.U[i * 2 + 1];
      if (g.C[e] === 255 && g.C[e + 1] === 0 && g.C[e + 2] === 255) { C[q] = tint >> 16; C[q + 1] = tint >> 8; C[q + 2] = tint; C[q + 3] = lay < 0 ? g.C[e + 3] : lay; } else { C[q] = g.C[e]; C[q + 1] = g.C[e + 1]; C[q + 2] = g.C[e + 2]; C[q + 3] = g.C[e + 3]; }
    }
    for (let i = 0; i < g.t; i++) I[this.t++] = b + g.I[i]; this.n += n;
  }
  geometry() {
    const g = new T.BufferGeometry(), n = this.n; g.setAttribute('position', new T.BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(this.N.slice(0, n * 4), 4, true)); g.setAttribute('aU', new T.BufferAttribute(this.U.slice(0, n * 2), 2)); g.setAttribute('aC', new T.BufferAttribute(this.C.slice(0, n * 4), 4, true)); g.setIndex(new T.BufferAttribute(n < 65536 ? Uint16Array.from(this.I.subarray(0, this.t)) : this.I.slice(0, this.t), 1)); return g;
  }
}

/* ---------- things on roofs, made once ---------- */
const PR = {};
function things() {
  const mk = (n, f) => { const b = new Buf(160); f(b); PR[n] = b; }, GREY = 0x9a9c9a, WHITE = 0xd5d4ce, STEEL = 0x8d9395, BLACK = 0x25272a;
  const chim = (b, w, d, h, pots) => { b.box(0, -.9, 0, w, h + .9, d, TINT, S(BRICK)); b.box(0, h - .16, 0, w + .1, .08, d + .1, TINT, S(BRICK), 1); b.box(0, h, 0, w + .12, .07, d + .12, 0x8f8a80, S(PLASTER, 9), 1); for (let i = 0; i < pots; i++) b.rod([(i - (pots - 1) / 2) * .34, h + .05, 0], [(i - (pots - 1) / 2) * .34, h + .34, 0], .1, 0x7a4637, S(PAINT, 8), 6, .085); };
  mk('chim1', b => chim(b, .52, .46, .95, 1)); mk('chim2', b => chim(b, .95, .5, 1.15, 2)); mk('chim3', b => { chim(b, 1.7, .55, 1.3, 4); });
  mk('chimtin', b => { chim(b, .5, .46, .75, 0); b.quad([-.4, .82, .32], [.4, .82, .32], [.4, 1.12, 0], [-.4, 1.12, 0], STEEL, S(TIN, 7)); b.quad([.4, .82, -.32], [-.4, .82, -.32], [-.4, 1.12, 0], [.4, 1.12, 0], STEEL, S(TIN, 7)); for (const x of [-.3, .3]) for (const z of [-.22, .22]) b.rod([x, .75, z], [x, .92, z], .02, BLACK, 0, 3); });
  mk('pipe', b => { b.rod([0, -.6, 0], [0, 1, 0], .08, TINT, S(TIN, 7), 7); b.rod([0, 1.03, 0], [0, 1.2, 0], .18, TINT, S(TIN, 7), 7, .02); });
  mk('flue', b => { b.rod([0, -.6, 0], [0, 1.9, 0], .11, 0xa9adad, S(TIN, 6), 8); b.rod([0, 1.95, 0], [0, 2.12, 0], .22, 0xa9adad, S(TIN, 6), 8, .03); b.rod([0, 1.3, 0], [.7, -.2, .5], .012, BLACK, 0, 3); b.rod([0, 1.3, 0], [-.7, -.2, .5], .012, BLACK, 0, 3); });
  mk('dish', b => { b.rod([0, -.5, -.25], [0, .75, -.25], .025, GREY, S(PAINT, 6), 4); b.rod([0, .72, -.25], [0, .8, .02], .025, GREY, 0, 3);
    const r = .45, A = 10, tl = .62, C = Math.cos(tl), Q = Math.sin(tl), at = (rr, a) => { const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 1.06, z = rr * rr * .55; return [x, .8 + y * C + z * Q, z * C - y * Q]; }; const ring = (q, back) => { const o = b.n; b.room(40); for (let i = 0; i < A; i++) { const p = at(q, i / A * 6.2832); const k = back ? -1 : 1, s = q * .9; b.v(p[0], p[1], p[2], -Math.cos(i / A * 6.2832) * s * k, Q * k, C * k * .8, 0, 0, TINT, S(PAINT, 5)); } return o; };
    for (const back of [0, 1]) { const c = b.n; b.room(60); b.v(0, .8, 0, 0, Q * (back ? -1 : 1), C * (back ? -1 : 1), 0, 0, TINT, S(PAINT, 5)); const a = ring(.25, back), e = ring(r, back); for (let i = 0; i < A; i++) { const j = (i + 1) % A; if (back) { b.tri(c, a + j, a + i); b.tri(a + i, a + j, e + i); b.tri(e + i, a + j, e + j); } else { b.tri(c, a + i, a + j); b.tri(a + i, e + i, a + j); b.tri(e + i, e + j, a + j); } } }
    b.rod([0, .8 - .4, .28], [0, 1.02, .52], .014, BLACK, 0, 3); b.box(0, .98, .52, .06, .1, .1, 0xc9c9c4, 0, 1); });
  mk('yagi', b => { b.rod([0, -.6, 0], [0, 2.7, 0], .022, GREY, S(PAINT, 8), 4); b.rod([-.55, 2.45, 0], [.75, 2.45, 0], .014, GREY, 0, 3); for (let i = 0; i < 7; i++) b.rod([-.5 + i * .19, 2.45, -.42 + i * .03], [-.5 + i * .19, 2.45, .42 - i * .03], .009, GREY, 0, 3); b.rod([-.3, 1.9, 0], [.35, 1.9, 0], .012, GREY, 0, 3); for (const x of [-.25, 0, .28]) b.rod([x, 1.9, -.6], [x, 1.9, .6], .009, GREY, 0, 3); });
  mk('mast', b => { for (const [x, z] of [[-.2, -.12], [.2, -.12], [0, .23]]) b.rod([x, 0, z], [x * .4, 7, z * .4], .022, 0xb04a3c, S(PAINT, 6), 3); for (let i = 0; i < 9; i++) { const y = i * .78, k = 1 - y / 7 * .6, m = 1 - (y + .7) / 7 * .6; b.rod([-.2 * k, y, -.12 * k], [.2 * m, y + .7, -.12 * m], .012, i & 1 ? 0xd5d0c8 : 0xb04a3c, 0, 3); b.rod([.2 * k, y, -.12 * k], [0, y + .7, .23 * m], .012, 0xb04a3c, 0, 3); } b.box(.12, 5.4, .15, .28, 1.2, .14, WHITE, S(PAINT, 3), 1); b.box(-.2, 5.2, -.1, .22, 1.3, .14, WHITE, S(PAINT, 3), 1); });
  mk('tankv', b => { b.box(0, 0, 0, 1.15, .28, 1.15, 0x7a7468, S(PLASTER, 8)); b.rod([0, .28, 0], [0, 1.55, 0], .55, TINT, S(PAINT, 5), 12, .55); b.rod([0, 1.55, 0], [0, 1.72, 0], .55, TINT, S(PAINT, 5), 12, .2, true); b.rod([0, 1.72, 0], [0, 1.8, 0], .2, BLACK, 0, 8, .2, true); b.rod([.5, .4, 0], [.95, .4, 0], .03, GREY, 0, 4); b.rod([.95, .4, 0], [.95, -.1, 0], .03, GREY, 0, 4); });
  mk('tankh', b => { for (const x of [-.6, .6]) { b.box(x, 0, 0, .1, .85, .8, 0x54504a, S(PAINT, 12)); } b.rod([-1, 1.2, 0], [1, 1.2, 0], .5, TINT, S(TIN, 9), 12, .5, true); b.rod([1, 1.2, 0], [-1, 1.2, 0], .5, TINT, S(TIN, 9), 12, .5, true); b.rod([0, 1.65, 0], [0, 1.85, 0], .14, GREY, 0, 6, .14, true); });
  mk('solar', b => { b.quad([-.95, .15, .75], [.95, .15, .75], [.95, 1.25, -.55], [-.95, 1.25, -.55], 0x1b2430, S(GLASS, 12)); b.quad([.95, .1, .75], [-.95, .1, .75], [-.95, 1.2, -.55], [.95, 1.2, -.55], STEEL, 0); b.rod([-1.05, 1.42, -.6], [1.05, 1.42, -.6], .23, 0xc9cccb, S(PAINT, 3), 10, .23, true); b.rod([1.05, 1.42, -.6], [-1.05, 1.42, -.6], .23, 0xc9cccb, S(PAINT, 3), 10, .23, true); for (const x of [-.85, .85]) { b.rod([x, 0, -.75], [x, 1.25, -.6], .02, STEEL, 0, 3); b.rod([x, 0, .72], [x, 1.25, -.55], .02, STEEL, 0, 3); } });
  mk('pv', b => { b.quad([-1, .12, .55], [1, .12, .55], [1, .62, -.5], [-1, .62, -.5], 0x18202e, S(GLASS, 15)); b.quad([1, .08, .55], [-1, .08, .55], [-1, .58, -.5], [1, .58, -.5], STEEL, 0); for (const x of [-.9, .9]) b.rod([x, 0, -.45], [x, .6, -.48], .02, STEEL, 0, 3); });
  mk('ac', b => { b.box(0, .12, 0, .85, .62, .34, 0xcfcfc8, S(PAINT, 6), 1); b.rod([-.12, .43, .17], [-.12, .43, .18], .24, 0x3a3d40, 0, 10, .24, true); for (const x of [-.3, .3]) b.box(x, 0, 0, .05, .12, .36, BLACK, 0); });
  mk('chiller', b => { b.box(0, .25, 0, 2.6, 1.35, 1.3, 0xb7bab6, S(PAINT, 7), 1); for (const x of [-.65, .65]) { b.rod([x, 1.6, 0], [x, 1.78, 0], .48, 0x8b8f8d, 0, 12); b.rod([x, 1.66, 0], [x, 1.68, 0], .46, 0x2c2f31, 0, 12, .46, true); } for (const z of [-.655, .655]) { const s = Math.sign(z); b.quad([-1.15 * s, .4, z], [1.15 * s, .4, z], [1.15 * s, 1.4, z], [-1.15 * s, 1.4, z], 0x5d6262, S(SLATE, 0)); } for (const x of [-1.1, 1.1]) b.box(x, 0, 0, .12, .25, 1.2, BLACK, 0); });
  mk('duct', b => { b.box(0, .3, 0, 4.6, .55, .7, 0xa6acac, S(TIN, 3), 1); b.box(2, 0, 0, .7, .3, .7, 0xa6acac, S(TIN, 3)); b.rod([-1.9, .8, 0], [-1.9, 1.5, 0], .22, 0xa6acac, S(TIN, 3), 8); b.rod([-1.9, 1.55, 0], [-1.9, 1.75, 0], .36, 0xa6acac, S(TIN, 3), 8, .05); });
  mk('vent', b => { b.box(0, 0, 0, 1.35, 1.25, .62, TINT, S(PLASTER, 9)); b.box(0, 1.42, 0, 1.6, .1, .86, 0x8b877f, S(PLASTER, 11), 1); for (const x of [-.6, 0, .6]) b.box(x, 1.25, 0, .12, .17, .55, TINT, S(PLASTER, 9)); b.box(0, 1.25, 0, 1.2, .02, .5, 0x1a1a1a, 0); });
  const door = (b, x, y, z, w = .85, h = 1.95) => { b.quad([x - w / 2 - .07, y, z], [x + w / 2 + .07, y, z], [x + w / 2 + .07, y + h + .07, z], [x - w / 2 - .07, y + h + .07, z], 0x4a4742, S(PAINT, 8)); b.quad([x - w / 2, y, z + .015], [x + w / 2, y, z + .015], [x + w / 2, y + h, z + .015], [x - w / 2, y + h, z + .015], 0x5c6a68, S(PAINT, 12)); b.box(x + w * .33, y + .95, z + .03, .05, .12, .04, BLACK, 0, 1); };
  const pane = (b, x, y, z, w, h, fr = 0xc9c4b8) => { b.quad([x - w / 2 - .07, y - .07, z], [x + w / 2 + .07, y - .07, z], [x + w / 2 + .07, y + h + .07, z], [x - w / 2 - .07, y + h + .07, z], fr, S(PAINT, 6)); for (const q of [-1, 1]) b.quad([x + q * w / 4 - w / 4 + .03, y + .02, z + .012], [x + q * w / 4 + w / 4 - .03, y + .02, z + .012], [x + q * w / 4 + w / 4 - .03, y + h, z + .012], [x + q * w / 4 - w / 4 + .03, y + h, z + .012], 0x222a30, S(GLASS, 2)); };
  mk('lift', b => { b.box(0, 0, 0, 4.2, 2.7, 3.4, TINT, S(PLASTER, 9)); b.box(0, 2.7, 0, 4.7, .18, 3.9, 0x7c7870, S(PLASTER, 12), 1); b.box(.6, 2.88, 0, 1.2, .5, 1, TINT, S(PLASTER, 11)); door(b, -1.1, 0, 1.71); pane(b, 1, 1.35, 1.71, .9, .6, 0x5a5750); b.rod([2.13, 0, .8], [2.13, 3.2, .8], .02, BLACK, 0, 3); b.rod([2.13, 0, 1.2], [2.13, 3.2, 1.2], .02, BLACK, 0, 3); for (let i = 1; i < 9; i++) b.rod([2.13, i * .33, .8], [2.13, i * .33, 1.2], .012, BLACK, 0, 3); });
  mk('hut', b => { b.box(0, 0, 0, 2.2, 2.15, 2.6, TINT, S(PLASTER, 10)); b.quad([-1.3, 2.05, 1.55], [1.3, 2.05, 1.55], [1.3, 2.55, -1.5], [-1.3, 2.55, -1.5], 0x8d9496, S(TIN, 10)); b.quad([1.3, 1.98, 1.55], [-1.3, 1.98, 1.55], [-1.3, 2.48, -1.5], [1.3, 2.48, -1.5], 0x4a4038, S(WOOD, 8)); b.quad([-1.3, 1.95, 1.55], [1.3, 1.95, 1.55], [1.3, 2.06, 1.55], [-1.3, 2.06, 1.55], 0x6d5a48, S(WOOD, 8)); door(b, 0, 0, 1.31, .8, 1.85); });
  mk('hatch', b => { b.box(0, 0, 0, 1, .35, 1, 0x7b766c, S(PLASTER, 9)); b.box(0, .35, 0, 1.1, .06, 1.1, 0x868d8f, S(TIN, 9), 1); });
  mk('dormer', b => { // window faces +z; the roof falls that way by .45
    const w = .72, h = 1.05, r = 1.55, k = 1 / .45, g = 0xffffff; b.quad([-w, -.35, 0], [w, -.35, 0], [w, h, 0], [-w, h, 0], TINT, S(WOOD, 5)); b.room(3); const i = b.v(-w, h, 0, 0, 0, 1, 0, 0, TINT, S(WOOD, 5)); b.v(w, h, 0, 0, 0, 1, 1.4, 0, TINT, S(WOOD, 5)); b.v(0, r - .02, 0, 0, 0, 1, .7, .5, TINT, S(WOOD, 5)); b.tri(i, i + 1, i + 2);
    for (const s of [-1, 1]) { const a = [s * w, -.35, 0], c = [s * w, h, 0], e = [s * w, h, -h * k], f = [s * w, -.35, -h * k]; s > 0 ? b.quad(a, f, e, c, TINT, S(WOOD, 6)) : b.quad(f, a, c, e, TINT, S(WOOD, 6)); const p = [s * (w + .2), h - .14, .2], q = [0, r, .2], m = [0, r, -r * k], n = [s * (w + .2), h - .14, -(h - .14) * k]; s > 0 ? b.quad(p, n, m, q, g, 255) : b.quad(n, p, q, m, g, 255); s > 0 ? b.quad([p[0], p[1] - .07, .2], [p[0], p[1], .2], [0, r, .2], [0, r - .09, .2], 0xb9b2a2, S(WOOD, 4)) : b.quad([p[0], p[1], .2], [p[0], p[1] - .07, .2], [0, r - .09, .2], [0, r, .2], 0xb9b2a2, S(WOOD, 4)); }
    pane(b, 0, .12, .02, .95, .85); });
  mk('eye', b => { const n = 7, k = 1 / .4; for (let i = 0; i < n; i++) { const a = i / n * Math.PI, c = (i + 1) / n * Math.PI, p = t => [Math.cos(t) * .62, Math.sin(t) * .62, .12], q = t => [Math.cos(t) * .62, Math.sin(t) * .62, -Math.sin(t) * .62 * k - .02]; b.quad(p(a), q(a), q(c), p(c), 0xffffff, 255); b.room(3); const o = b.v(0, 0, .02, 0, 0, 1, 0, 0, 0x20262b, S(GLASS, 2)); const A = p(a), B2 = p(c); b.v(A[0] * .82, A[1] * .82, .02, 0, 0, 1, 0, 0, 0x20262b, S(GLASS, 2)); b.v(B2[0] * .82, B2[1] * .82, .02, 0, 0, 1, 0, 0, 0x20262b, S(GLASS, 2)); b.tri(o, o + 1, o + 2); } });
  mk('sky', b => { b.box(0, -.3, 0, .95, .4, 1.25, 0x5b6063, S(PAINT, 6)); b.quad([-.4, .105, .55], [.4, .105, .55], [.4, .105, -.55], [-.4, .105, -.55], 0x26323a, S(GLASS, 2)); });
  mk('lantern', b => { const w = 1.5, d = 1, h = .75, r = 1.45; b.box(0, -.4, 0, 2 * w, h + .4, 2 * d, 0xb5aa94, S(WOOD, 5)); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { const x = -w + (i + .5) * w / 2; b.quad([s * (x - .3), .1, s * (d + .015)], [s * (x + .3), .1, s * (d + .015)], [s * (x + .3), h - .08, s * (d + .015)], [s * (x - .3), h - .08, s * (d + .015)], 0x2a343a, S(GLASS, 2)); } b.quad([-s * (w + .15), h, s * (d + .15)], [s * (w + .15), h, s * (d + .15)], [s * (w - .6), r, 0], [-s * (w - .6), r, 0], 0x33454e, S(GLASS, 5)); b.quad([s * (w + .15), h, s * (d + .15)], [s * (w + .15), h, -s * (d + .15)], [s * (w - .6), r, 0], [s * (w - .6), r, 0], 0x33454e, S(GLASS, 5)); } b.rod([-w + .6, r, 0], [w - .6, r, 0], .05, 0xb5aa94, 0, 4); });
  mk('table', b => { b.rod([0, 0, 0], [0, .72, 0], .03, BLACK, 0, 4); b.rod([0, .72, 0], [0, .75, 0], .4, 0xb9a88c, S(WOOD, 2), 9, .4, true); for (const [x, z] of [[.75, .1], [-.72, -.15], [.05, .78]]) { b.box(x, .42, z, .42, .05, .42, TINT, 0, 1); b.box(x * 1.25, .47, z * 1.25, Math.abs(x) > .5 ? .05 : .42, .42, Math.abs(x) > .5 ? .42 : .05, TINT, 0, 1); for (const q of [-.17, .17]) b.rod([x + q, 0, z + q], [x + q, .42, z + q], .015, BLACK, 0, 3); } });
  mk('parasol', b => { b.rod([0, 0, 0], [0, 2.5, 0], .025, 0xb0a288, 0, 4); b.rod([0, 2.1, 0], [0, 2.6, 0], 1.45, TINT, S(PAINT, 2), 8, .03); b.rod([0, 2.58, 0], [0, 2.08, 0], .03, mul(0xffffff, .5), S(PAINT, 2), 8, 1.44); });
  mk('plant', b => { b.rod([0, 0, 0], [0, .42, 0], .2, TINT, S(PLASTER, 5), 7, .26); const L = [0x4d6b34, 0x5f7f3c, 0x3f5b31]; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .12 + .12 * (i % 3), t = .62 + (i * .37 % 1) * .7, q = .26, c = Math.cos(a), s = Math.sin(a), x = c * r, z = s * r; b.quad([x - s * q, t - q, z + c * q], [x + s * q, t - q * .6, z - c * q], [x + s * q + c * .15, t + q, z - c * q + s * .15], [x - s * q + c * .1, t + q * .8, z + c * q + s * .1], L[i % 3], S(LEAF, 5)); b.quad([x + s * q, t - q * .6, z - c * q], [x - s * q, t - q, z + c * q], [x - s * q + c * .1, t + q * .8, z + c * q + s * .1], [x + s * q + c * .15, t + q, z - c * q + s * .15], L[(i + 1) % 3], S(LEAF, 5)); } });
  mk('junk', b => { for (let i = 0; i < 5; i++) b.box(-.4 + i * .12, .02 + i * .045, .1 * i, .16, .04, 2.3 - i * .2, [0x7a6a55, 0x8d7a60, 0x665844][i % 3], S(WOOD, 9), 1); b.box(.9, 0, .4, .5, .4, .4, 0x9a8a6a, S(PAINT, 9)); b.rod([1.2, .02, -.6], [1.2, .28, -.6], .16, 0x3b5f7a, S(PAINT, 6), 8, .19); b.quad([.35, .02, -1.1], [1.1, .02, -1.2], [.95, .8, -1.35], [.2, .8, -1.25], 0x8e9698, S(TIN, 12)); b.quad([1.1, .02, -1.2], [.35, .02, -1.1], [.2, .8, -1.25], [.95, .8, -1.35], 0x8e9698, S(TIN, 12)); });
  mk('line', b => { for (const x of [-2, 2]) { b.rod([x, 0, 0], [x, 1.9, 0], .03, GREY, S(PAINT, 9), 4); b.rod([x, 1.8, -.4], [x, 1.8, .4], .02, GREY, 0, 3); } for (const z of [-.35, .35]) b.rod([-2, 1.82, z], [2, 1.78, z], .006, 0xc0c0ba, 0, 3); const C = [0xd9d6cc, 0x8ba0b5, 0xb56a5a, 0xe4e0d4, 0x5c6470]; for (let i = 0; i < 5; i++) { const x = -1.6 + i * .72, w = .5 + (i % 2) * .15, h = .6 + (i % 3) * .3, z = i % 2 ? .35 : -.35; b.quad([x, 1.78 - h, z + .04], [x + w, 1.78 - h, z + .02], [x + w, 1.79, z], [x, 1.79, z], C[i], S(PAINT, 1)); b.quad([x + w, 1.78 - h, z + .015], [x, 1.78 - h, z + .035], [x, 1.79, z - .005], [x + w, 1.79, z - .005], C[i], S(PAINT, 1)); } });
}

/* ---------- straight skeleton ---------- */
// P: outline with positive area. Returns faces [{a,b,dx,dz,nx,nz,l,p:[nodes]}], nodes {x,z,t}: t = distance from the eaves, so height = t × slope.
export function skeleton(P) {
  const m = P.length, E = [], nodes = [], node = (x, z, t) => { for (const n of nodes) if (Math.abs(n.x - x) < .03 && Math.abs(n.z - z) < .03 && Math.abs(n.t - t) < .05) return n; const n = { x, z, t, f: 0, i: m + nodes.length }; nodes.push(n); return n; };
  for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) return null; const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; E.push({ a, b, dx, dz, nx: -dz, nz: dx, l, p: [] }); }
  const rec = (n, ...es) => { for (const e of es) if (!e.p.includes(n)) { e.p.push(n); n.f++; } };
  const vert = (x, z, t, l, r) => { const det = l.nx * r.nz - l.nz * r.nx; let vx, vz; if (Math.abs(det) < 1e-5) { const same = l.nx * r.nx + l.nz * r.nz > 0; vx = same ? l.nx : 0; vz = same ? l.nz : 0; } else { vx = (r.nz - l.nz) / det; vz = (l.nx - r.nx) / det; } return { x, z, t, vx, vz, l, r, re: l.dx * r.dz - l.dz * r.dx < -1e-6 }; };
  const X = (v, t) => v.x + v.vx * (t - v.t), Z = (v, t) => v.z + v.vz * (t - v.t), todo = [[E.map((e, i) => vert(e.a[0], e.a[1], 0, E[(i + m - 1) % m], e)), 0]]; let guard = 0;
  while (todo.length) {
    let [L, t] = todo.pop();
    while (L.length > 2) {
      if (++guard > 200) return null; const n = L.length; let bt = 1e9, bi = -1, bj = -1;
      for (let i = 0; i < n; i++) { const a = L[i], b = L[(i + 1) % n], e = a.r, g = (X(b, t) - X(a, t)) * e.dx + (Z(b, t) - Z(a, t)) * e.dz, r = (b.vx - a.vx) * e.dx + (b.vz - a.vz) * e.dz; let q = g < 1e-4 ? t : r < -1e-7 ? t - g / r : 1e9; if (q < bt - 1e-7) { bt = q; bi = i; bj = -1; } }
      for (let i = 0; i < n; i++) { const v = L[i]; if (!v.re) continue; const x = X(v, t), z = Z(v, t); for (let j = 0; j < n; j++) { const a = L[j], b = L[(j + 1) % n], e = a.r; if (a === v || b === v || e === v.l || e === v.r) continue; const s = (x - e.a[0]) * e.nx + (z - e.a[1]) * e.nz - t, r = v.vx * e.nx + v.vz * e.nz - 1; if (s < -1e-3 || r > -1e-7) continue; const q = t - s / r; if (q >= bt - 1e-5) continue; const hx = X(v, q), hz = Z(v, q), ka = (hx - X(a, q)) * e.dx + (hz - Z(a, q)) * e.dz, kb = (X(b, q) - hx) * e.dx + (Z(b, q) - hz) * e.dz; if (ka < -.01 || kb < -.01) continue; bt = q; bi = i; bj = j; } }
      if (bi < 0 || bt > 1e8) return null; t = Math.max(t, bt); const v = L[bi], x = X(v, t), z = Z(v, t); if (!isFinite(x + z)) return null; const o = node(x, z, t);
      if (bj < 0) { const b = L[(bi + 1) % n]; rec(o, v.l, v.r, b.r); if (n === 3) { L = []; break; } const w = vert(x, z, t, v.l, b.r); L[bi] = w; L.splice((bi + 1) % n, 1); if (L.length === 2) for (const q of L) rec(node(X(q, t), Z(q, t), t), q.l, q.r); }
      else { const e = L[bj].r; rec(o, v.l, v.r, e); const A = [vert(x, z, t, e, v.r)], B = [vert(x, z, t, v.l, e)]; for (let k = (bi + 1) % n; ; k = (k + 1) % n) { A.push(L[k]); if (k === bj) break; } for (let k = (bj + 1) % n; k !== bi; k = (k + 1) % n) B.push(L[k]); for (const Q of [A, B]) if (Q.length === 2) for (const q of Q) rec(node(X(q, t), Z(q, t), t), q.l, q.r); todo.push([B, t]); L = A; }
    }
  }
  let ar = 0, sum = 0, top = 0; for (let i = 0; i < m; i++) ar += P[i][0] * P[(i + 1) % m][1] - P[(i + 1) % m][0] * P[i][1];
  for (const e of E) { if (!e.p.length) return null; for (const n of e.p) { n.u = (n.x - e.a[0]) * e.dx + (n.z - e.a[1]) * e.dz; top = Math.max(top, n.t); } e.p.sort((p, q) => q.u - p.u || q.t - p.t); e.p = e.p.slice(); let q = [e.a, e.b, ...e.p.map(n => [n.x, n.z])], s = 0; for (let i = 0; i < q.length; i++) { const c = q[(i + 1) % q.length]; s += q[i][0] * c[1] - c[0] * q[i][1]; } if (s < -.02) return null; sum += s; }
  return Math.abs(sum / ar - 1) < .02 ? { E, top, area: ar / 2 } : null;
}
// clean outline, turned to positive area, pushed out by d
function outline(O, d) {
  let P = O.map(p => [p[0], p[1]]), a = 0; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; a += P[i][0] * q[1] - q[0] * P[i][1]; } if (a < 0) P.reverse();
  for (let go = true; go && P.length > 3;) { go = false; for (let i = 0; i < P.length; i++) { const p = P[(i + P.length - 1) % P.length], c = P[i], q = P[(i + 1) % P.length], l1 = Math.hypot(c[0] - p[0], c[1] - p[1]), l2 = Math.hypot(q[0] - c[0], q[1] - c[1]), s = (c[0] - p[0]) * (q[1] - c[1]) - (c[1] - p[1]) * (q[0] - c[0]); if (l1 < .35 || Math.abs(s) < .035 * l1 * l2 || Math.abs(s) < .12 * Math.min(l1, l2)) { P.splice(i, 1); go = true; break; } } }
  if (!d) return P; const m = P.length; return P.map((c, i) => { const p = P[(i + m - 1) % m], q = P[(i + 1) % m]; let ax = c[1] - p[1], az = p[0] - c[0], bx = q[1] - c[1], bz = c[0] - q[0], l = Math.hypot(ax, az), k = Math.hypot(bx, bz); ax /= l; az /= l; bx /= k; bz /= k; const f = d / Math.max(.35, 1 + ax * bx + az * bz); return [c[0] + (ax + bx) * f, c[1] + (az + bz) * f]; });
}

/* ---------- one house ---------- */
const BR = [0x8a4f3c, 0x7a4636, 0x96604a, 0x6b4034], WATER = [0x2f4c66, 0xb9bcba, 0x33373a, 0x4d7ea8, 0xc8c6bd], PLAST = [0xb5ab98, 0xa69d8e, 0xc4b9a4, 0x9b9488];
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const edgeDist = (P, x, z) => { let d = 1e9; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return d; };
export function house(b, h, f, rich = 1) {
  const R = rand(h.seed * 7 + 13), lay = S(f.s, f.wear), c = mul(f.c, f.tone), inn = f.pitched && h.k === 2, P0 = outline(h.O, 0); if (P0.length < 3) return; const wc = '#' + h.wc.getHexString(), wall = parseInt(wc.slice(1), 16);
  if (f.pitched) { const P = f.ov || inn ? outline(h.O, inn ? -.32 : f.ov) : P0, y0 = inn ? h.y + h.H + .12 : (h.top ?? h.y + h.H) - .04 + (f.ov ? .06 : 0), sk = P.length > 2 && P.length < 40 ? skeleton(P) : null; if (sk) return pitch(b, h, f, sk, P0, y0, R, c, lay, wall, rich, inn); }
  flat(b, h, P0, R, f.pitched ? FELTS[h.seed % 6] : c, f, rich, wall);
}
function pitch(b, h, f, sk, P0, y0, R, c, lay, wall, rich, inn) {
  const E = sk.E, m = E.length, k = Math.min(f.slope, (h.k === 5 ? 1.6 : h.k === 6 ? 6 : 4.6) / sk.top), q = Math.sqrt(1 + k * k), Y = n => y0 + n.t * k, uo = (h.seed % 97) * 1.37;
  if (f.gable) for (let i = 0; i < m; i++) { const e = E[i], a = E[(i + m - 1) % m], d = E[(i + 1) % m]; if (e.p.length !== 1 || e.p[0].f !== 3 || e.l > 16 || a.dx * d.dx + a.dz * d.dz > -.99 || a.p.length < 2 || d.p.length < 2) continue; const n = e.p[0], s = (n.x - e.a[0]) * e.nx + (n.z - e.a[1]) * e.nz, w = (e.nx * a.dx + e.nz * a.dz) || 1; n.x -= a.dx * s / w; n.z -= a.dz * s / w; e.gable = n; n.g = 1; }
  // slopes
  const CO = E.map((e, i) => ({ x: e.a[0], z: e.a[1], t: 0, i }));
  for (let i = 0; i < m; i++) {
    const e = E[i]; if (e.gable) continue; const pts = [CO[i], CO[(i + 1) % m], ...e.p]; e.pts = pts; const nx = -e.nx * k / q, ny = 1 / q, nz = -e.nz * k / q; b.room(pts.length + 4); const o = b.n, us = pts.map(p => (p.x - e.a[0]) * e.dx + (p.z - e.a[1]) * e.dz); pts.forEach((p, i) => b.v(p.x, Y(p), p.z, nx, ny, nz, us[i] + uo, p.t * q, c, lay)); e.q = pts.map(p => [p.x, p.z]); e.deep = 0; for (const p of pts) e.deep = Math.max(e.deep, p.t);
    if (pts.length < 5 && !(pts.length === 4 && pts[3].t < 0)) for (let i = 1; i < pts.length - 1; i++) b.tri(o, o + i + 1, o + i); else for (const t of T.ShapeUtils.triangulateShape(pts.map((p, i) => new T.Vector2(us[i], p.t)), [])) { const s = (us[t[1]] - us[t[0]]) * (pts[t[2]].t - pts[t[0]].t) - (us[t[2]] - us[t[0]]) * (pts[t[1]].t - pts[t[0]].t); s > 0 ? b.tri(o + t[0], o + t[2], o + t[1]) : b.tri(o + t[0], o + t[1], o + t[2]); }
  }
  // eaves: fascia, soffit, gutter; gable ends
  const cap = R() < .35 && f.s === TIN ? 0x9da6a7 : mul(c, f.s === SLATE ? .85 : .8), gut = R() < .55 ? 0x9aa3a5 : mul(c, .75), ov = f.ov, wood = [0x6d5743, 0x5a4636, 0x8c7a62, 0x9b9484][h.seed % 4], th = f.s === TILE ? .13 : .1;
  if (!inn) for (let i = 0; i < m; i++) {
    const e = E[i], g = e.gable, A = [e.a[0], y0, e.a[1]], B = [e.b[0], y0, e.b[1]], lo = p => [p[0], p[1] - th, p[2]];
    if (!g) {
      b.quad(lo(B), lo(A), A, B, wood, S(WOOD, 7));
      if (e.l > 2.2 && h.k !== 5) { const x = -e.nx * .07, z = -e.nz * .07, r = .075, a = [A[0] + x, y0 - .05, A[2] + z], d = [B[0] + x, y0 - .07, B[2] + z]; b.quad([d[0] - x * 1, d[1] - r, d[2] - z], [a[0] - x, a[1] - r, a[2] - z], [a[0] + x, a[1], a[2] + z], [d[0] + x, d[1], d[2] + z], gut, S(TIN, 8)); b.quad([d[0] + x, d[1], d[2] + z], [a[0] + x, a[1], a[2] + z], [a[0] + x * 1.2, a[1] + .05, a[2] + z * 1.2], [d[0] + x * 1.2, d[1] + .05, d[2] + z * 1.2], gut, S(TIN, 8)); b.quad([a[0] - x, a[1] - r * .7, a[2] - z], [d[0] - x, d[1] - r * .7, d[2] - z], [d[0] + x, d[1] + .02, d[2] + z], [a[0] + x, a[1] + .02, a[2] + z], 0x2c2a28, 0);
        // funnel, swan neck and pipe; old.js hangs its own on kinds 0 and 1
        if (h.k === 3 && i % 2 === h.seed % 2) { const s = .35, px = B[0] - e.dx * s + x, pz = B[2] - e.dz * s + z, wx = px + e.nx * (ov + .02), wz = pz + e.nz * (ov + .02); b.rod([px, y0 - .32, pz], [px, y0 - .1, pz], .05, gut, S(TIN, 8), 6, .13); b.rod([px, y0 - .3, pz], [wx, y0 - .75, wz], .05, gut, S(TIN, 8), 5); b.rod([wx, y0 - .72, wz], [wx, y0 - 1.5, wz], .05, gut, S(TIN, 8), 5); b.rod([wx, y0 - 1.45, wz], [wx, Math.max(h.lo + .25, h.bot), wz], .05, gut, S(TIN, 8), 5); } }
      // barrel tiles show their round ends along the eaves
      if (f.s === TILE && rich > .5) { const n = Math.min(90, e.l / .2 | 0), w = e.l / n; b.room(n * 3 + 3); for (let j = 0; j < n; j++) { const u = j * w, x = -e.nx * .03, z = -e.nz * .03, o = b.n; b.v(A[0] + e.dx * u + x, y0 - .02, A[2] + e.dz * u + z, -e.nx, 0, -e.nz, u, 0, mul(c, .55), 0); b.v(A[0] + e.dx * (u + w) + x, y0 - .02, A[2] + e.dz * (u + w) + z, -e.nx, 0, -e.nz, u, 0, mul(c, .55), 0); b.v(A[0] + e.dx * (u + w / 2) + x, y0 + .075, A[2] + e.dz * (u + w / 2) + z, -e.nx, .3, -e.nz, u, 0, mul(c, .8), 0); b.tri(o, o + 2, o + 1); } }
    } else { // wall triangle above the plate, barge boards, an attic window
      const X = [g.x, Y(g), g.z], s = ov, ix = e.nx * s, iz = e.nz * s, wA = [A[0] + ix + e.dx * s, y0 + s * k, A[2] + iz + e.dz * s], wB = [B[0] + ix - e.dx * s, y0 + s * k, B[2] + iz - e.dz * s], wX = [X[0] + ix, X[1], X[2] + iz], kind = h.seed % 5 === 0 ? S(WOOD, 7) : h.seed % 5 < 3 ? S(PLASTER, 6) : S(BRICK, 5), col = h.seed % 5 === 0 ? wood : h.seed % 5 < 3 ? wall : BR[h.seed % 4], base = [[wA[0], y0 - .15, wA[2]], [wB[0], y0 - .15, wB[2]]];
      b.quad(base[1], base[0], wA, wB, col, kind); b.room(3); const o = b.v(wA[0], wA[1], wA[2], -e.nx, 0, -e.nz, 0, 0, col, kind); b.v(wB[0], wB[1], wB[2], -e.nx, 0, -e.nz, e.l, 0, col, kind); b.v(wX[0], wX[1] - .03, wX[2], -e.nx, 0, -e.nz, e.l / 2, X[1] - y0, col, kind); b.tri(o, o + 2, o + 1);
      for (const [p, w] of [[A, 0], [B, 1]]) { const v = [lo(p), p, X, [X[0], X[1] - th - .04, X[2]]]; w ? b.quad(v[0], v[3], v[2], v[1], wood, S(WOOD, 6)) : b.quad(v[3], v[0], v[1], v[2], wood, S(WOOD, 6)); const ub = [p[0] + ix * 1.02, p[1] - th * .4, p[2] + iz * 1.02], uX = [X[0] + ix * 1.02, X[1] - th * .4, X[2] + iz * 1.02], a = [p[0], p[1] - th * .4, p[2]], d = [X[0], X[1] - th * .4, X[2]]; w ? b.quad(d, a, ub, uX, mul(wood, .7), S(WOOD, 8)) : b.quad(a, d, uX, ub, mul(wood, .7), S(WOOD, 8)); }
      if (X[1] - y0 > 1.25 && h.k !== 5) { const z = X[1] - y0, s2 = Math.min(1, z / 2.2), ww = .42 * s2, y1 = y0 + z * .22, y2 = y1 + .85 * s2, d = -.03, mx = wX[0] + e.nx * d, mz = wX[2] + e.nz * d, Q = (u, y, o) => [mx - e.dx * u - e.nx * o, y, mz - e.dz * u - e.nz * o]; b.quad(Q(-ww - .08, y1 - .08, 0), Q(ww + .08, y1 - .08, 0), Q(ww + .08, y2 + .08, 0), Q(-ww - .08, y2 + .08, 0), 0xb9b0a0, S(PAINT, 6)); b.quad(Q(-ww, y1, .015), Q(ww, y1, .015), Q(ww, y2, .015), Q(-ww, y2, .015), 0x20272c, S(GLASS, 2)); b.quad(Q(-.02, y1, .025), Q(.02, y1, .025), Q(.02, y2, .025), Q(-.02, y2, .025), 0xb9b0a0, 0); }
    }
    // soffit
    if (ov > .1 && !g) { const W0 = [e.a[0] + e.nx * (ov + .05), y0 - th + .01, e.a[1] + e.nz * (ov + .05)], W1 = [e.b[0] + e.nx * (ov + .05), y0 - th + .01, e.b[1] + e.nz * (ov + .05)]; b.quad(lo(A), lo(B), W1, W0, mul(wood, .8), S(WOOD, 8)); }
  }
  // ridge and hip caps, dark lead in the valleys
  const seen = new Set(), ridge = [], key = (p, r) => p.i < r.i ? p.i * 4096 + r.i : r.i * 4096 + p.i;
  for (let i = 0; i < m; i++) { const e = E[i]; if (e.gable) continue; const p = e.pts; for (let j = 1; j < p.length; j++) { const u = p[j], v = p[(j + 1) % p.length], s = key(u, v); if (seen.has(s)) continue; seen.add(s); const o = j === 1 ? E[(i + 1) % m] : j === p.length - 1 ? E[(i + m - 1) % m] : null; if (o?.gable) continue; const base = u.t === 0 || v.t === 0, L = Math.hypot(u.x - v.x, u.z - v.z); if (L < .3) continue; const re = o && (j === 1 ? e.dx * o.dz - e.dz * o.dx : o.dx * e.dz - o.dz * e.dx) < 0;
    const r = f.s === TILE ? .11 : .07, up = base && re ? .012 : f.s === TILE ? .03 : .02, nx = (u.z - v.z) / L * r * 1.5, nz = -(u.x - v.x) / L * r * 1.5, a = [u.x, Y(u) + up + (re ? 0 : r * .7), u.z], d = [v.x, Y(v) + up + (re ? 0 : r * .7), v.z], w = base ? r * k * .75 : r * k * 1.5, dn = re ? -w : w + r * .5; if (!base) ridge.push([u, v, L]);
    const cc = re ? mul(c, .55) : cap, ly = f.s === TILE ? S(PAINT, 9) : S(TIN, f.wear), s1 = [a[0] + nx, a[1] - dn, a[2] + nz], s2 = [d[0] + nx, d[1] - dn, d[2] + nz], t1 = [a[0] - nx, a[1] - dn, a[2] - nz], t2 = [d[0] - nx, d[1] - dn, d[2] - nz]; const up2 = (A, B2, C, D) => { const y = (B2[2] - A[2]) * (D[0] - A[0]) - (B2[0] - A[0]) * (D[2] - A[2]); y > 0 ? b.quad(A, B2, C, D, cc, ly) : b.quad(B2, A, D, C, cc, ly); }; up2(s1, s2, d, a); up2(t1, t2, d, a); } }
  if (h.k === 5 && R() > .25 * rich) return;
  // chimneys sit by the ridge, dormers half way up, the rest anywhere
  const F = E.filter(e => !e.gable && e.l > 3 && e.pts.length > 2).sort((p, q2) => q2.l - p.l); if (!F.length) return; const ax = F[0], used = h.gd?.towers ? E.map(e => [e.a[0], e.a[1], 3]) : []; // corners with a turret stay free
  const spot = (e, u, t) => { const x = e.a[0] + e.dx * u + e.nx * t, z = e.a[1] + e.dz * u + e.nz * t; if (!inside(e.q, x, z)) return null; for (const s of used) if (Math.hypot(s[0] - x, s[1] - z) < s[2]) return null; return [x, y0 + t * k, z]; };
  const put = (g, e, u, t, r, co, si, sc = 1, tint, ly) => { const p = spot(e, u, t); if (!p) return null; used.push([p[0], p[2], r]); b.stamp(g, p[0], p[1], p[2], co, si, sc, sc, sc, tint, ly); return p; };
  const deep = e => e.deep, nCh = Math.round((h.k === 5 ? .7 : h.k === 0 ? .8 + 1.3 * R() : 2.2 + sk.area / 70 * R()) * Math.min(1, rich * 1.2)), br = BR[h.seed % 4], CH = ['chim1', 'chim1', 'chimtin', 'chim2', 'chim2', 'chim3'], ends = [];
  for (let j = 0, n = 0; j < 14 && n < Math.min(nCh, 9); j++) { const e = F[R() * Math.min(3, F.length) | 0], t = deep(e) * (.45 + .45 * R()), g = PR[h.k === 0 || h.k === 5 ? CH[R() * 4 | 0] : CH[R() * 6 | 0]], p = put(g, e, e.l * (.12 + .76 * R()), t, 2.3, e.dx, -e.dz, .85 + .3 * R(), R() < .3 ? wall : br); if (p) { n++; ends.push(p); } }
  if (h.k !== 5 && deep(ax) * k > 1.3 && R() < (h.k === 1 ? .5 : h.k === 2 ? .7 : .22) * rich) { const n = Math.max(1, Math.min(4, ax.l / (4 + 4 * R()) | 0)), big = R() < .7, sc = Math.min(1.15, deep(ax) * k / 1.9), e = R() < .6 ? ax : F[1] || ax, dk = R() < .5 ? 0xb9ad98 : wood; for (let j = 0; j < n; j++) { const t = deep(e) * (big ? .3 : .42), p = spot(e, e.l * (j + .5) / n, t); if (!p) continue; used.push([p[0], p[2], 1.8]); const g = big ? PR.dormer : PR.eye; b.stamp(g, p[0], p[1], p[2], -e.nz, -e.nx, sc, sc, sc * (big ? .45 : .4) / k, dk); recolour(b, g, c, lay); } }
  if (h.k !== 5 && f.s !== SLATE && R() < .16 * rich) { const e = F[R() * F.length | 0], p = spot(e, e.l * (.25 + .5 * R()), deep(e) * .4); if (p) { used.push([p[0], p[2], 1.4]); const n = b.n; b.stamp(PR.sky, p[0], p[1] + .02, p[2], -e.nz, -e.nx); tilt(b, n, p, e, k, q); } }
  if (h.k === 2 || h.k === 1 && R() < .06) { const l = ridge.sort((p, r) => r[2] - p[2])[0]; if (l && l[2] > 4 && R() < .5) { const [u, v] = l, L = l[2]; b.stamp(PR.lantern, (u.x + v.x) / 2, Y(u) - .1, (u.z + v.z) / 2, (v.x - u.x) / L, -(v.z - u.z) / L, 1, 1, 1); } }
  const e1 = () => F[R() * F.length | 0], face = 2.35 + .5 * R(); // dishes all look at the same satellites, south
  if (R() < (h.k === 5 ? .1 : .55) * rich) for (let j = 1 + (R() * 2.4 | 0); j--;) { const e = e1(); put(PR.dish, e, e.l * (.1 + .8 * R()), deep(e) * (.25 + .6 * R()), 1.1, Math.cos(face - 2.35), Math.sin(face - 2.35), .85 + .5 * R(), [0xd8d8d2, 0xc2c4c2, 0x8f9496][R() * 3 | 0]); }
  if (R() < .34 * rich) { const e = e1(), p = put(PR.yagi, e, e.l * (.2 + .6 * R()), deep(e) * .8, 1, Math.cos(R() * 6), Math.sin(R() * 6), 1); if (p) ends.push([p[0], p[1] + 2, p[2]]); }
  if (R() < .5 * rich) for (let j = 1 + (R() * 2 | 0); j--;) { const e = e1(); put(R() < .75 ? PR.pipe : PR.flue, e, e.l * R(), deep(e) * R(), .7, 1, 0, 1, mul(cap, .95)); }
  if (R() < .05 * rich && h.k < 2) { const e = e1(); put(PR.solar, e, e.l * .5, deep(e) * .5, 1.8, 1, 0, 1); }
  if (R() < .05 * rich && h.k < 2) { const e = e1(); put(PR.tankh, e, e.l * .5, deep(e) * .7, 1.8, e.dx, -e.dz, .8, 0x9aa3a5); }
  h.up = ends;
}
// parts marked 255 in a stamp take the roof's own colour and surface
function recolour(b, g, c, lay) { const o = (b.n - g.n) * 4; for (let i = 0; i < g.n; i++) if (g.C[i * 4 + 3] === 255) { b.C[o + i * 4] = c >> 16; b.C[o + i * 4 + 1] = c >> 8; b.C[o + i * 4 + 2] = c; b.C[o + i * 4 + 3] = lay; } }
// lean a stamped thing with the slope it lies on
function tilt(b, n, p, e, k, q) { const s = k / q, c = 1 / q; for (let i = n; i < b.n; i++) { const j = i * 3, x = b.P[j] - p[0], y = b.P[j + 1] - p[1], z = b.P[j + 2] - p[2], a = x * e.nx + z * e.nz, d = a * c - y * s - a; b.P[j] += e.nx * d; b.P[j + 2] += e.nz * d; b.P[j + 1] = p[1] + a * s + y * c; const m = i * 4, N = b.N, w = N[m] * e.nx + N[m + 2] * e.nz, v = w * c - N[m + 1] * s - w; N[m + 1] = w * s + N[m + 1] * c; N[m] += e.nx * v; N[m + 2] += e.nz * v; } }

function flat(b, h, P, R, c, f, rich, wall) {
  const par = h.par || 0, yy = (h.top ?? h.y + h.H) - par + .05, lay = S(FELT, f.wear), m = P.length; b.room(m); const o = b.n; for (const p of P) b.v(p[0], yy, p[1], 0, 1, 0, p[0], p[1], c, lay); for (const t of T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[0], p[1])), [])) { const [A, B, C] = t.map(i => P[i]); (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0 ? b.tri(o + t[0], o + t[2], o + t[1]) : b.tri(o + t[0], o + t[1], o + t[2]); }
  let area = 0, lb = 0, ld = [1, 0]; const cop = [0x9ba2a3, 0x8b8f8e, mul(wall, .8), 0x7a5a4c][h.seed % 4], top = yy - .05 + par;
  for (let i = 0; i < m; i++) { const p = P[i], q = P[(i + 1) % m], l = Math.hypot(q[0] - p[0], q[1] - p[1]); area += p[0] * q[1] - q[0] * p[1]; if (l > lb) { lb = l; ld = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; } if (l < .4) continue; const dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, nx = -dz, nz = dx, X = (u, s, y) => [p[0] + dx * u + nx * s, y, p[1] + dz * u + nz * s];
    b.quad(X(l + .04, -.06, top - .1), X(-.04, -.06, top - .1), X(-.04, -.06, top + .05), X(l + .04, -.06, top + .05), cop, S(TIN, 6)); b.quad(X(l + .04, -.06, top + .05), X(-.04, -.06, top + .05), X(.1, .24, top + .07), X(l - .1, .24, top + .07), cop, S(TIN, 6)); if (par) { b.quad(X(.1, .22, yy - .02), X(l - .1, .22, yy - .02), X(l - .1, .22, top + .07), X(.1, .22, top + .07), mul(wall, .8), S(PLASTER, 11)); // tar turned up at the foot of the parapet
      b.quad(X(.1, .42, yy + .012), X(l - .1, .42, yy + .012), X(l - .1, .21, yy + .2), X(.1, .21, yy + .2), mul(c, .6), S(PAINT, 8)); } }
  area /= 2; const co = ld[0], si = -ld[1], used = h.gd?.towers ? P.map(p => [p[0], p[1], 3]) : [], ends = []; if (h.k === 5 && area < 60) return;
  const put = (g, r, sc = 1, tint, turn = 0, edge = .5) => { for (let t = 0; t < 7; t++) { const p = P[R() * m | 0], q = P[R() * m | 0], s = P[R() * m | 0]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const x = p[0] + (q[0] - p[0]) * u + (s[0] - p[0]) * v, z = p[1] + (q[1] - p[1]) * u + (s[1] - p[1]) * v; if (!inside(P, x, z) || edgeDist(P, x, z) < r * edge + .3 || used.some(a => Math.hypot(a[0] - x, a[1] - z) < a[2] + r)) continue; used.push([x, z, r]); let a = co, e = si; if (turn) { [a, e] = turn === 1 ? [-si, co] : [Math.cos(turn), Math.sin(turn)]; } b.stamp(g, x, yy, z, a, e, sc, sc, sc, tint); return [x, yy, z]; } return null; };
  const times = (n, fn) => { for (let j = 0; j < n; j++) fn(j); }, r1 = rich, tall = h.k === 3, many = Math.min(1, area / 500), face = 2.35 + .5 * R();
  if (h.k === 4) times(Math.max(1, Math.min(5, area / 330 | 0)), () => { const p = put(PR.lift, 2.9, .85 + .3 * R(), R() < .6 ? wall : PLAST[R() * 4 | 0], R() < .5 ? 0 : Math.PI + Math.atan2(si, co), .75); if (p) ends.push([p[0], p[1] + 3.3, p[2]]); });
  else if (!tall && area > 120 && R() < .6) put(R() < .6 ? PR.hut : PR.hatch, 1.6, 1, PLAST[R() * 4 | 0]);
  if (tall || h.k === 7 || h.k === 2) times(Math.min(12, area / (tall ? 48 : 110) * r1 | 0), () => { const p = put(PR.vent, 1.1, .8 + .3 * R(), R() < .4 ? BR[R() * 4 | 0] : PLAST[R() * 4 | 0], R() < .7 ? 0 : 1); if (p) ends.push([p[0], p[1] + 1.4, p[2]]); });
  if (h.k === 4 || h.k === 7) { times(Math.min(6, area / 200 * r1 | 0), () => put(PR.chiller, 1.6, .8 + .3 * R(), 0, R() < .5 ? 0 : 1)); if (R() < .5) put(PR.duct, 2.4, 1, 0, 0); if (h.k === 7 && R() < .2) times(Math.min(16, area / 40 | 0), () => put(PR.pv, 1.05, 1)); }
  if (h.H > 40 && R() < .5 || h.k === 3 && R() < .12) put(PR.mast, 1, .8 + .5 * R());
  times((R() * 4.5 * many + .5) * r1 | 0, () => put(PR.dish, .6, .9 + .7 * R(), [0xd8d8d2, 0xb9bbb9, 0x8f9496][R() * 3 | 0], face - 2.35 || .01));
  times((R() * 4 * many + .4) * r1 | 0, () => { const p = put(PR.yagi, .7, .9 + .5 * R(), 0, R() * 6); if (p) ends.push([p[0], p[1] + 2.4, p[2]]); });
  times((R() * 3.4 * many + .3) * r1 | 0, () => put(R() < .65 ? PR.tankv : PR.tankh, 1.2, .8 + .5 * R(), WATER[R() * 5 | 0], R() * 6)); if (R() < .16 + .3 * many) times(1 + R() * 2 * many | 0, () => put(PR.solar, 1.3, 1, 0, .01));
  times((R() * 4 * many + .7) * r1 | 0, () => put(R() < .6 ? PR.pipe : PR.flue, .4, 1.1, 0x8f9799)); times((R() * 3 * many + .3) * r1 | 0, () => put(PR.ac, .7, 1.1, 0, R() < .5 ? 0 : 1)); if (R() < .45) put(PR.junk, 1.5, 1, 0, R() * 6); if (R() < .3 && h.k !== 4) put(PR.line, 2.1, 1, 0, R() < .5 ? 0 : 1); if (tall && R() < .35) times(1 + R() * 3 | 0, () => put(PR.hut, 1.9, 1 + .2 * R(), PLAST[R() * 4 | 0], R() < .5 ? 0 : 1));
  // pipes laid along the roof on little blocks
  if (area > 150 && R() < .6) { let cx = 0, cz = 0; for (const p of P) { cx += p[0] / m; cz += p[1] / m; } const off = (R() - .5) * 3, d = [-ld[1], ld[0]], A = [cx + d[0] * off, cz + d[1] * off]; let a = 0, z = 0; while (a < 28 && inside(P, A[0] + ld[0] * (a + 2), A[1] + ld[1] * (a + 2))) a += 1; while (z < 28 && inside(P, A[0] - ld[0] * (z + 2), A[1] - ld[1] * (z + 2))) z += 1; if (a + z > 5) { const q = R() < .4 ? 2 : 1; for (let j = 0; j < q; j++) { const g = j * .22; b.rod([A[0] - ld[0] * z + d[0] * g, yy + .2, A[1] - ld[1] * z + d[1] * g], [A[0] + ld[0] * a + d[0] * g, yy + .2, A[1] + ld[1] * a + d[1] * g], .06, j ? 0x7a6a58 : 0x9da3a2, S(TIN, 9), 5); } for (let s = -z + .6; s < a; s += 3.2) b.box(A[0] + ld[0] * s, yy, A[1] + ld[1] * s, .3, .16, .3, 0x8a857b, S(PLASTER, 9)); } }
  // a terrace behind glass
  if (area > 70 && (h.k === 4 ? R() < .35 : h.k === 7 || h.k === 1 || h.k === 2 ? R() < .4 : h.k === 0 && R() < .35)) for (let t = 0; t < 8; t++) { let x = 0, z = 0; const p = P[R() * m | 0], q = P[R() * m | 0], s = P[R() * m | 0]; x = (p[0] + q[0] + s[0]) / 3; z = (p[1] + q[1] + s[1]) / 3; const w2 = 2.2 + 2 * R(), d2 = 1.8 + 1.4 * R(), Q = (u, v) => [x + ld[0] * u - ld[1] * v, z + ld[1] * u + ld[0] * v], K = [Q(-w2, -d2), Q(w2, -d2), Q(w2, d2), Q(-w2, d2)]; if (!K.every(a => inside(P, ...a) && edgeDist(P, ...a) > .4) || used.some(a => Math.hypot(a[0] - x, a[1] - z) < a[2] + Math.hypot(w2, d2) * .85)) continue;
    used.push([x, z, w2]); const y = yy + .12; b.quad([K[3][0], y, K[3][1]], [K[2][0], y, K[2][1]], [K[1][0], y, K[1][1]], [K[0][0], y, K[0][1]], 0x8f7354, S(WOOD, 3)); for (let i = 0; i < 4; i++) { const A = K[i], B = K[(i + 1) % 4], l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(l / 1.4)); b.rod([A[0], y + 1.08, A[1]], [B[0], y + 1.08, B[1]], .025, 0x9fa5a6, S(PAINT, 1), 4); for (let j = 0; j < n; j++) { const g = (j + .03) / n, e = (j + .97) / n, a = [A[0] + (B[0] - A[0]) * g, A[1] + (B[1] - A[1]) * g], d = [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e]; b.rod([a[0], y - .1, a[1]], [a[0], y + 1.08, a[1]], .022, 0x9fa5a6, 0, 4); b.quad([a[0], y + .08, a[1]], [d[0], y + .08, d[1]], [d[0], y + 1.02, d[1]], [a[0], y + 1.02, a[1]], 0x7f979c, S(GLASS, 6)); b.quad([d[0], y + .08, d[1]], [a[0], y + .08, a[1]], [a[0], y + 1.02, a[1]], [d[0], y + 1.02, d[1]], 0x7f979c, S(GLASS, 6)); } }
    const sc = [0xe0dacb, 0xb5503c, 0xd8c79c][R() * 3 | 0]; for (const u of w2 > 3.2 ? [-w2 / 2, w2 / 2] : [0]) { const a = Q(u, 0); b.stamp(PR.table, a[0], y, a[1], co, si, 1, 1, 1, 0x4b4f50); if (R() < .7) b.stamp(PR.parasol, a[0] + .1, y, a[1] + .1, co, si, 1, 1, 1, sc); } for (let i = 0; i < 4; i++) { const a = Q((i & 1 ? 1 : -1) * (w2 - .35), (i & 2 ? 1 : -1) * (d2 - .35)); b.stamp(PR.plant, a[0], y, a[1], Math.cos(i), Math.sin(i), .9 + .5 * R(), .9 + .5 * R(), .9 + .4 * R(), [0x9a5b43, 0xcfcac0, 0x4c4e4f][R() * 3 | 0]); } break; }
  h.up = ends;
}

/* ---------- surface ---------- */
let mat = null;
async function pictures(names, k) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(names.length * 512 * 512 * 4); await Promise.all(names.map(async (n, i) => { const im = await createImageBitmap(await (await fetch(new URL(`../../tex/${n}-${k}.jpg`, import.meta.url))).blob()); g.drawImage(im, 0, 0, 512, 512); d.set(g.getImageData(0, 0, 512, 512).data, i * 512 * 512 * 4); })); const t = new T.DataArrayTexture(d, 512, 512, names.length); if (k === 'd') t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }
const blank = (n, v) => { const t = new T.DataArrayTexture(new Uint8Array(4 * n).map((_, i) => v[i & 3]), 1, 1, n); t.needsUpdate = true; return t; };
export function init() {
  if (mat) return; things(); const uD = { value: blank(6, [170, 170, 170, 255]) }, uB = { value: blank(2, [128, 128, 255, 255]) };
  init.ready = Promise.all([pictures(['roof-tile', 'roof-rust', 'roof-metal', 'roof-felt', 'brick', 'plaster'], 'd').then(t => uD.value = t), pictures(['roof-tile', 'brick'], 'n').then(t => uB.value = t)]).catch(e => console.error('roof pictures', e));
  mat = new T.MeshStandardMaterial({ roughness: .8 }); mat.shadowSide = T.FrontSide;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uD, uB });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aU; attribute vec4 aC; varying vec2 vU; flat varying vec3 vK; flat varying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=aU; vK=pow(aC.rgb,vec3(2.2)); vK=mix(vec3(dot(vK,vec3(.3,.55,.15))),vK,.8); { float q=floor(aC.a*255.+.5); vL=vec2(floor(q/16.),mod(q,16.)/15.); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uD,uB; varying vec2 vU; flat varying vec3 vK; flat varying vec2 vL; float gRo,gMe; vec3 gB;
      float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }`)
      .replace('#include <map_fragment>', `
      vec2 p=vU; float K=vL.x, wear=vL.y, px=max(length(dFdx(p)),length(dFdy(p))); vec3 c=vK; gRo=.8; gMe=0.; gB=vec3(0.);
      #define TX(l,q) (texture(uD,vec3(q,l)).rgb*2.5)
      if(K<.5){ float n=TX(2.,p*.7).g; c*=mix(1.,n,.25+.5*wear); gRo=.62; }
      else if(K<1.5){ // painted or bare sheet with standing seams, one sheet newer than the next
        float s=p.x/.56, id=floor(s), f=fract(s), rib=smoothstep(.07+px*1.5,.015,min(f,1.-f))*smoothstep(.5,.12,px); float r=(p.y+h2(vec2(id,3.))*1.9)/1.9, ir=floor(r), a=h2(vec2(id,ir)), jr=smoothstep(.02+px,.004,min(fract(r),1.-fract(r))*1.9)*smoothstep(.25,.05,px);
        vec3 m=TX(2.,p*.23), ru=TX(1.,p*vec2(.45,.3)); float big=TX(2.,p*.06+.31).g; c*=(.92+.15*a)*mix(1.,m.g,.75)*mix(1.,big,.45);
        float rn=ru.g*.55+big*.3+m.g*.25+(a-.5)*.35+jr*.12+rib*.08, rust=smoothstep(1.28-.42*wear,1.5-.42*wear,rn)*step(.05,wear); vec3 rc=vec3(.19,.085,.045)*ru;
        float nw=step(.985-.05*wear,h2(vec2(id*1.7,ir+9.))); c=mix(c,mix(vec3(.36,.38,.385)*m,rc*1.25,step(.5,h2(vec2(id,ir*3.+1.)))),nw*.9);
        c=mix(c,rc,rust*.85); c*=1.-.16*jr; c*=1.-.42*smoothstep(.2,.07,f)*step(.03,f)*smoothstep(.4,.1,px)+.1*rib; c*=1.-.18*smoothstep(.5,0.,p.y);
        gB.x=(f<.5?1.:-1.)*rib*1.1; gB.xy+=(vec2(TX(2.,p*.5).g,TX(2.,p.yx*.5).g)-1.)*.16; gRo=mix(.42+.2*wear,.92,rust); gMe=.35*(1.-rust)*step(abs(vK.r-vK.b),.09); }
      else if(K<2.5){ vec2 q=p*.25, id=floor(q*vec2(20.,11.)); vec3 t=TX(0.,q); float a=h2(id), n=TX(2.,p*.09).g; c*=mix(vec3(1.),t,.9)*(.72+.5*a); c=mix(c,vec3(.33,.27,.2)*t.g,step(.93-.1*wear,h2(id+7.))*.6); c=mix(c,vec3(.075,.08,.055),smoothstep(1.02-.1*wear,1.35,n)*.5*wear); gB=(texture(uB,vec3(q,0.)).xyz*2.-1.)*vec3(1.1,1.1,0.)*smoothstep(.2,.03,px); gRo=.9; }
      else if(K<3.5){ // rolls of felt, tarred joints, newer pieces, pools where it sags
        float s=p.x+.12*sin(p.y*.21), id=floor(s), f=fract(s); float r=(p.y+h2(vec2(id,1.))*9.)/9., a=h2(vec2(id,floor(r))), j=smoothstep(.035+px,.008,min(f,1.-f))+smoothstep(.05+px,.01,min(fract(r),1.-fract(r))*9.); vec3 t=TX(3.,p*.5); float n=TX(2.,p*.045).g, n2=TX(2.,p*.17+.4).g;
        c*=(.82+.34*a)*mix(vec3(1.),t,.8)*mix(1.,n2,.8)*mix(1.,n,.9); c=mix(c,vec3(.035),min(j,1.)*.55*smoothstep(.4,.1,px)); vec2 g=floor(p/vec2(3.1,2.3)); if(h2(g+5.)>.9) c=mix(c,h2(g)>.5?vec3(.30,.31,.31)*n2:vec3(.05,.05,.052),smoothstep(.0,.1,min(min(fract(p.x/3.1),1.-fract(p.x/3.1)),min(fract(p.y/2.3),1.-fract(p.y/2.3)))-.12)*.75);
        float w=vn(p*.21+40.)*.72+vn(p*.9+9.)*.2+vn(p*3.)*.08, pool=smoothstep(.215,.185,w), rim=smoothstep(.32,.2,w)*(1.-pool); c=mix(c,vec3(.24,.225,.19)*n2,rim*.35); c=mix(c,c*.22,pool); gRo=mix(.93,.06,pool); gB.xy=(vec2(t.g,TX(3.,p.yx*.5).g)-1.)*.25*(1.-pool)*smoothstep(.05,.01,px); }
      else if(K<4.5){ float w=p.x*35.5, k=smoothstep(.09,.03,px), r=(p.y+step(.5,fract(p.x/2.26))*.0)/1.55, a=h2(vec2(floor(p.x/1.13),floor(r))), n=TX(2.,p*.13).g, d=TX(2.,p*.5).g; c*=(.78+.36*a)*mix(1.,n,.9)*mix(1.,d,.6); c*=1.-.24*k*(.5+.5*cos(w)); c=mix(c,vec3(.10,.095,.075),smoothstep(1.02,1.3,n*.6+d*.45)*wear*.8); c*=1.-.45*smoothstep(.05+px,.0,fract(r)*1.55)*smoothstep(.4,.1,px); gB.x=sin(w)*.7*k; gRo=.94; }
      else if(K<5.5){ vec3 t=TX(4.,p*.55); float l=t.g; c*=mix(vec3(1.),t/max(l,.05),.35)*(.35+.75*l)*1.15; gB=(texture(uB,vec3(p*.55,1.)).xyz*2.-1.)*vec3(.9,.9,0.); gRo=.92; }
      else if(K<6.5){ float n=TX(5.,p*.4).g, d=TX(2.,p*vec2(.35,.08)).g; c*=mix(1.,n,.8); c*=mix(1.,d,.4+.9*wear); gRo=.92; }
      else if(K<7.5){ if(wear>.7){ vec2 g=abs(fract(p/vec2(wear>.9?.166:.115,wear>.9?.17:3.))-.5); float e=smoothstep(.40,.47,max(g.x,g.y*step(.9,wear))); c=mix(c,c*2.6+.03,e*smoothstep(.15,.03,px)); gMe=.3; } gRo=.07; }
      else if(K<8.5){ vec3 t=TX(1.,p*vec2(.9,.12)); float b=fract(p.x/.14); c*=mix(1.,t.g,.7)*(1.-.35*smoothstep(.08,.0,min(b,1.-b))*smoothstep(.1,.02,px)); c*=1.-.25*wear*TX(2.,p*.3).g; gRo=.85; }
      else { c*=.55+.9*h2(floor(p*14.)); gRo=.7; }
      diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMe;')
      .replace('#include <normal_fragment_maps>', `if(dot(gB,gB)>1e-6){ vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vU),s1=dFdy(vU); vec3 a1=cross(q1,normal),a0=cross(normal,q0); vec3 Tt=a1*s0.x+a0*s1.x, Bt=a1*s0.y+a0*s1.y; float dd=max(dot(Tt,Tt),dot(Bt,Bt)); if(dd>0.){ float iv=inversesqrt(dd); normal=normalize(normal+Tt*iv*gB.x*.8+Bt*iv*gB.y*.8); } }`);
  };
}

/* ---------- a tile ---------- */
const spare = []; let fine = null;
export function tile(id, group, out) { for (const _ of slices(id, group, out)); }
// the same in steps of about a millisecond, for a builder that can wait
export function* slices(id, group, out) {
  if (!mat) init(); const b = spare.pop() || new Buf(120000); b.n = b.t = 0; let step = 0; const H = out.houses.filter(h => owns(h.k)); if (!H.length) { spare.push(b); return; } yield; const rich = Math.max(.35, Math.min(1, 105 / H.length)), LIM = 57000 * 3;
  for (const h of H) { const B = W.b, i = h.i, f = h.form || form(h.k, h.seed, B.w[i], B.d[i], B.h[i], B.roof[i]), n = b.n, t = b.t; try { house(b, h, f, b.t > LIM * .8 ? .1 : rich); } catch (e) { b.n = n; b.t = t; flat(b, h, outline(h.O, 0), rand(h.seed), FELTS[h.seed % 6], f, 0, 0x999999); } if (b.t - step > 9000) { step = b.t; yield; } }
  // wires from house to house
  const U = H.filter(h => h.up?.length).map(h => h.up[0]); for (let i = 0, n = 0; i < U.length && n < 26; i += 2) { let best = null, bd = 34; for (let j = i + 1; j < U.length; j++) { const d = Math.hypot(U[i][0] - U[j][0], U[i][2] - U[j][2]); if (d < bd && d > 7 && Math.abs(U[i][1] - U[j][1]) < 6) { bd = d; best = U[j]; } } if (!best) continue; n++; const a = [U[i][0], U[i][1] + .6, U[i][2]], c = [best[0], best[1] + .6, best[2]]; let p = a; for (let k = 1; k <= 5; k++) { const t = k / 5, q = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - bd * .16 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; b.rod(p, q, .012, 0x1c1c1c, 0, 3); p = q; } }
  yield; const m = new T.Mesh(b.geometry(), mat); spare.push(b); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'roofs'; group.add(m); strip(out.mesh); yield; if (out.mesh) sorted(out.mesh, false); for (const o of group.children) if (o !== m) o.userData.rings = 3; yield* sortAll(group);
  // the far roofs of this tile go when these are seen for the first time
  if (fine) { m.onBeforeRender = () => { m.onBeforeRender = () => { }; if (!m.userData.gone) { fine.d[id] = 255; W.flagV++; } }; m.userData.free = () => { m.userData.gone = 1; fine.d[id] = 0; W.flagV++; }; }
}
// take the plain roofs out of the walls' mesh, now that the real ones stand
function strip(mesh) { const g = mesh?.geometry, A = g?.attributes.aI, I = g?.index; if (!A || !I) return; const a = A.array, s = A.itemSize, x = I.array; let n = 0; for (let i = 0; i < x.length; i += 3) { const k = a[x[i] * s]; if (k > 19.5 && k < 22.5) continue; x[n++] = x[i]; x[n++] = x[i + 1]; x[n++] = x[i + 2]; } if (n < x.length) { delete g.userData.cells; g.setIndex(new T.BufferAttribute(x.slice(0, n), 1)); } }

/* ---------- the whole city from the air ---------- */
const LOW = k => k < 2 || k === 3 || k === 5;
// One frustum for everything: base w×d, top drawn in by hx, hz. Ridge: hz = d/2. Box: 0, 0.
export class FarRoofs {
  // lip: how far the plain far boxes stick up above the eaves of low houses (buildings.js); 0 once they stop doing that
  constructor(scene, lip = 0) {
    fine = { d: new Uint8Array(W.TX * W.TZ) };
    const P = [], F = [], I = [], q = (a, f) => { const o = P.length / 3; for (const v of a) { P.push(...v); F.push(f); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }, h = .5; q([[-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h]], 0); q([[h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h]], 1); q([[h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h]], 2); q([[-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h]], 3); q([[-h, 1, h], [h, 1, h], [h, 1, -h], [-h, 1, -h]], 4);
    const pos = new T.Float32BufferAttribute(P, 3), fa = new T.Float32BufferAttribute(F, 1), u = {};
    const head = 'attribute vec4 iA,iB; attribute vec4 iC; attribute vec2 iH; ', body = `float c=cos(iB.x),s=sin(iB.x); vec2 e=iA.zw*.5-iH*position.y; vec3 l=vec3(position.x*2.*e.x,iB.z*position.y,position.z*2.*e.y); vec3 transformed=vec3(iA.x+c*l.x-s*l.z,iB.y+l.y,iA.y+s*l.x+c*l.z);`;
    const m = new T.MeshStandardMaterial({ roughness: .75 }), dep = new T.MeshDepthMaterial({ depthPacking: T.BasicDepthPacking });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${head} attribute float aFace; varying vec2 vU; varying vec3 vK; flat varying vec2 vS;`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal; { float c=cos(iB.x),s=sin(iB.x); vec3 n=aFace<.5?vec3(0.,iH.y,iB.z):aFace<1.5?vec3(0.,iH.y,-iB.z):aFace<2.5?vec3(iB.z,iH.x,0.):aFace<3.5?vec3(-iB.z,iH.x,0.):vec3(0.,1.,0.); n=normalize(n); objectNormal=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z); }`)
      .replace('#include <begin_vertex>', `${body} vU=aFace<1.5?vec2(l.x,position.y*length(vec2(iH.y,iB.z))):vec2(l.z,position.y*length(vec2(iH.x,iB.z))); vK=pow(iC.rgb,vec3(2.2)); vK=mix(vec3(dot(vK,vec3(.3,.55,.15))),vK,.9)*1.06; if(iC.a>.5&&iH.x<.02&&aFace>1.5&&aFace<3.5) vK=vec3(.42,.36,.29); vS=vec2(iC.a,fract(iA.x*.37+iA.y*.11));`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU; varying vec3 vK; flat varying vec2 vS; float h2(vec2 p){ return fract(sin(dot(p,vec2(41.31,289.17)))*45758.5453); }').replace('#include <map_fragment>', `float px=max(length(dFdx(vU)),length(dFdy(vU))); vec2 q=vec2(vU.x/.56,vU.y/1.9+vS.y*3.); float a=h2(floor(q)+vS.y*31.), b=h2(floor(vec2(vU.x/3.1,vU.y/2.4))+vS.y*77.), f=min(fract(q.x),1.-fract(q.x)); diffuseColor.rgb=vK*mix(1.,(.86+.26*a)*(1.-.2*smoothstep(.12,.0,f)),vS.x*smoothstep(1.2,.25,px))*mix(1.,.8+.36*b,smoothstep(3.,.8,px));`); };
    dep.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + head).replace('#include <begin_vertex>', body); };
    const B = W.b, nt2 = W.TX * W.TZ, from = new Uint32Array(nt2 + 1), all = [];
    for (let t = 0; t < nt2; t++) {
      const R1 = [], R2 = []; from[t] = all.length;
      for (let i = W.bFirst[t]; i < W.bFirst[t + 1]; i++) {
        if (B.kind[i] === 8) continue;
        const k = B.kind[i], sd = B.seed[i], fm = formOf(i), fi = Math.sqrt(Math.max(.3, B.fill[i])), R = rand(sd * 7 + 13), top = B.y[i] + B.h[i]; let w = B.w[i] * fi, d = B.d[i] * fi, a = B.a[i], base = top, rise = 0; const c = mul(fm.c, fm.tone);
        if (d > w) { [w, d] = [d, w]; a += Math.PI / 2; }
        if (fm.pitched) { w += fm.ov * 2; d += fm.ov * 2; const k2 = Math.min(fm.slope, 9.2 / d); rise = d / 2 * k2; const g = fm.gable && w - d > .5; R1.push([B.x[i], B.z[i], w, d, a, base + (LOW(k) && (k !== 5 || sd % 3) ? lip : 0) - .05, rise, g ? 0 : Math.min(w / 2 - .02, d / 2), d / 2, c, 255]); }
        const co = Math.cos(a), si = Math.sin(a), u0 = LOW(k) ? lip : 0, add = (u, v, y0, W2, D2, H2, col) => R2.push([B.x[i] + co * u - si * v, B.z[i] + si * u + co * v, W2, D2, a, y0, H2, 0, 0, col, 0]);
        if (k === 6) { const q = Math.min(w, d) * .5, qh = q * 1.1; if (q > 2) { add(0, 0, base + rise * .5, q, q, qh, 0xb9a684); R2.push([B.x[i], B.z[i], q * 1.15, q * 1.15, a, base + rise * .5 + qh, q * 1.05, q * .57, q * .57, c, 0]); } }
        else if (fm.pitched) { if (k !== 5) for (let n = k === 0 ? 1 : 1 + R() * 3 | 0; n--;) { const v = (R() - .5) * d * .5; add((R() - .5) * w * .75, v, base + u0, .6 + (n & 1) * .5, .55, rise * (1 - Math.abs(v) / d * 2) + 1, R() < .7 ? BR[sd % 4] : 0xb0aa9e); } }
        else { const A = w * d; if (k === 3 || k === 4) for (let n = Math.max(1, Math.min(4, A / 330 | 0)); n--;) add((R() - .5) * w * .7, (R() - .5) * d * .4, base, 4.2, 3.4, 2.9, PLAST[sd % 4]); if (k > 1 && k !== 5) for (let n = Math.min(6, A / 90 | 0); n--;) add((R() - .5) * w * .85, (R() - .5) * d * .75, base, 1.4, .8, 1.4, [0x9b9488, 0x8a4f3c, 0xb5ab98][R() * 3 | 0]); if (k !== 5) for (let n = Math.min(3, 1 + A / 200 | 0); n--;) add((R() - .5) * w * .8, (R() - .5) * d * .7, base, 1.1, 1.1, 1.6, WATER[R() * 5 | 0]); }
      }
      // size: how large it must be on the screen before it is worth its triangles; the boxes of buildings.js have a plain roof of their own
      for (const r of R1) r.s = Math.max(r[2], r[3]) / 4.5; for (const r of R2) r.s = Math.max(r[2], r[3], r[6] * .7); for (const r of R1.concat(R2).sort((a, b) => b.s - a.s)) all.push(r);
    } from[nt2] = all.length;
    const N = all.length, A = new Float32Array(N * 4), Bb = new Float32Array(N * 3), H = new Float32Array(N * 2), C = new Uint8Array(N * 4), Z = new Float32Array(N); all.forEach((r, i) => { A[i * 4] = r[0]; A[i * 4 + 1] = r[1]; A[i * 4 + 2] = r[2]; A[i * 4 + 3] = r[3]; Bb[i * 3] = r[4]; Bb[i * 3 + 1] = r[5]; Bb[i * 3 + 2] = r[6]; H[i * 2] = r[7]; H[i * 2 + 1] = r[8]; C[i * 4] = r[9] >> 16; C[i * 4 + 1] = r[9] >> 8; C[i * 4 + 2] = r[9]; C[i * 4 + 3] = r[10]; Z[i] = r.s; });
    const base = new T.BufferGeometry(); base.setIndex(I); base.setAttribute('position', pos); base.setAttribute('aFace', fa); this.pack = new Pack(base, { iA: [A, 4], iB: [Bb, 3], iH: [H, 2], iC: [C, 4, true] }, from, Z, i => [all[i][5] - 1, all[i][5] + all[i][6]], m, dep, { skip: t => fine.d[t] > 0 }); all.length = 0; /* only the numbers stay */ this.g = this.pack.g; this.g.name = 'farRoofs'; scene.add(this.g);
  }
  lod() { } // cull.js decides
}

/* ---------- the lab ---------- */
export async function labThings({ scene }) { init(); await init.ready; const b = new Buf(9000); let i = 0; for (const n in PR) { b.stamp(PR[n], (i % 8 - 3.5) * 5.2, .02, (i / 8 | 0) * 5 - 8, .9, .43, 1, 1, 1, [0x8a4f3c, 0xc8c6bd, 0x9aa3a5][i % 3]); recolour(b, PR[n], 0x9aa6a8, S(TIN, 4)); console.warn(n, PR[n].t / 3); i++; } const m = new T.Mesh(b.geometry(), mat); m.castShadow = m.receiveShadow = true; scene.add(m); }
export async function lab({ scene, tex, T: _, p }) {
  init(tex); await init.ready; const L = (x, z, pts) => pts.map(q => [x + q[0], z + q[1]]), rc = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  const set = p.set || [[1, 5, L(-17, -9, rc(16, 10)), 9], [1, 4, L(3, -9, [[-9, -7], [9, -7], [9, 1], [1, 1], [1, 7], [-9, 7]]), 10], [0, 11, L(20, -9, rc(11, 9)), 6], [3, 21, L(-13, 12, rc(24, 12)), 15], [2, 7, L(7, 11, [[-8, -7], [8, -7], [8, 7], [3, 7], [3, 1], [-3, 1], [-3, 7], [-8, 7]]), 13], [0, 23, L(23, 10, [[-6, -5], [6, -5], [6, 5], [-1, 5], [-1, 2], [-6, 2]]), 6.5]];
  const g = new T.Group(), houses = set.map(([k, seed, O, H, over]) => { const pitched = k !== 3, par = k === 2 || k === 3 ? .7 : 0; return { i: 0, k, seed, O, y: 0, H, par, top: H + par, bot: 0, lo: 0, wc: new T.Color([0xc9bca4, 0xd8b98a, 0xe2d5b8, 0xb8b2a6][k] || 0xb8b2a6), form: { ...form(k, seed, 12, 10, H), pitched, ...(p.over || {}), ...over } }; });
  const wm = new T.MeshStandardMaterial({ map: tex.concrete, side: T.DoubleSide, roughness: .95 }); for (const h of houses) { const P = [], I = [], U = []; h.O.forEach((a, i) => { const b = h.O[(i + 1) % h.O.length], o = P.length / 3, l = Math.hypot(b[0] - a[0], b[1] - a[1]); P.push(a[0], 0, a[1], b[0], 0, b[1], b[0], h.top, b[1], a[0], h.top, a[1]); U.push(0, 0, l / 3, 0, l / 3, h.top / 3, 0, h.top / 3); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); const w = wm.clone(); w.color.copy(h.wc); const m = new T.Mesh(q, w); m.castShadow = m.receiveShadow = true; g.add(m); }
  if (!W.b) W.b = { w: [12], d: [10], h: [9], roof: [-1] }; tile(0, g, { houses }); scene.add(g);
}
