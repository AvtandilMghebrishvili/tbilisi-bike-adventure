// Nutsubidze Plateau, first microdistrict: the three towers with half-round loggias (1-3) tied to each other and to the upper street by bridges in the air.
// Plan: OpenStreetMap (ODbL). Look: own reading of street photographs. The passage can be ridden from Bedia Street. Notes: notes/z-nuts.md
import * as T from '../../lib/three.module.js';
import { W, rand } from '../world.js';
import { deck, wall as stop } from '../solids.js';
import { Mk, L, skin, Site, spot, labOf } from './chronicle.js';
import { cleared, trees } from './stadium.js';
import { fell } from './oldchurches.js';

export const ids = ['skybridge'];
// The whole group stands square to the line of the bridges: u to the east, v up the hill, from the north door of tower 1
const O = [-6850.5, -3615.2], A = .1374, C = Math.cos(A), S = Math.sin(A), at = (u, v) => [O[0] + u * C - v * S, O[1] - u * S - v * C], uv = (x, z) => [(x - O[0]) * C - (z - O[1]) * S, -(x - O[0]) * S - (z - O[1]) * C];
const TW = [[-5.3, 8.15, -27.8, 0], [-18.65, 1.95, 17, 29.7], [-2.05, 18.6, 46.8, 59.6]], END = 104.6, D = 585.6, G = 586.55, DARK = 0x2b2320;
const LOW = [-11, -9, -7], UP = [6, 7, 9]; // storeys below and above the passage

export const clear = cleared([], () => {
  const B = W.b, [px, pz] = at(-1.5, -30); for (let i = 0; i < B.n; i++) if (Math.abs(B.x[i] - px) < 6 && Math.abs(B.z[i] - pz) < 5 && B.h[i] > 30) B.kind[i] = 8; // two storeys of shop, drawn below; the survey makes it 45 m
  const mine = e => e.br && e.c > 10 && e.c < 15 && [0, e.k - 1].every(j => { const [u, v] = uv(e.P[2 * j], e.P[2 * j + 1]); return Math.abs(u) < 4 && v > -22 && v < 112; });
  W.decks = W.decks.filter(e => !mine(e)); const seen = new Set(); for (const [u, v] of [[0, -20], [0, 50], [0, 106]]) { const [x, z] = at(u, v), t = Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200); if (!seen.has(t) && W.tileEdges?.[t]) { seen.add(t); W.tileEdges[t] = W.tileEdges[t].filter(e => !mine(e)); } }
  const [cx, cz] = at(0, 20); fell((x, z) => { const [u, v] = uv(x, z); return TW.some(t => u > t[0] - 2.5 && u < t[1] + 2.5 && v > t[2] - 2.5 && v < t[3] + 2.5) || Math.abs(u) < 3 && v > -34 && v < 108; }, [[cx, cz, 95]]);
  trees([[13, -20, 12], [14.5, -10, 12], [18, -3, 12], [12.5, 5, 12], [21, -14, 12]].map(([u, v, k]) => [...at(u, v), 64 + k])); // the cedars beside tower 1
});

const four = (k, [u0, u1, v0, v1], f) => { const w = u1 - u0, d = v1 - v0, cu = (u0 + u1) / 2, cv = -(v0 + v1) / 2; for (let i = 0; i < 4; i++) { k.push(cu + (i === 1 ? w / 2 : i === 3 ? -w / 2 : 0), 0, cv + (i === 0 ? d / 2 : i === 2 ? -d / 2 : 0), i * Math.PI / 2); f(i, i % 2 ? d : w); k.pop(); } }; // 0 south, 1 east, 2 north, 3 west; every face looks to +z
const ARC = Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI / 2; return [Math.cos(a), Math.sin(a)]; });
// one panel with the half-round opening, flat side up: glazed later, bricked up round a small window, or still an open loggia
function half(k, x, y, b, R, wall, own) {
  const x0 = x - b / 2, x1 = x + b / 2, r = Math.min(1.42, b / 2 - .22), top = y + 2.62, ry = 1.78, m = R(), d = m < .24 ? 1.15 : .16, p = [[r, top], ...ARC.map(([c, s]) => [r * c, top - .32 - ry * s])], c0 = wall[0], l0 = wall[1];
  k.lay(l0, c0).rect(x0, top, x1, y + 3, 0).rect(x0, y, x1, p.at(-1)[1], 0);
  for (let i = 1; i < p.length; i++) { const [a, ya] = p[i - 1], [c, yc] = p[i]; k.quad([x0, yc, 0], [x - c, yc, 0], [x - a, ya, 0], [x0, ya, 0]).quad([x + c, yc, 0], [x1, yc, 0], [x1, ya, 0], [x + a, ya, 0]); }
  k.lay(L.concrete, 0x8d8a83); for (let i = 1; i < p.length; i++) { const [a, ya] = p[i - 1], [c, yc] = p[i]; k.quad([x - a, ya, 0], [x - c, yc, 0], [x - c, yc, -d], [x - a, ya, -d], [.9, .9, .45, .45]).quad([x + c, yc, 0], [x + a, ya, 0], [x + a, ya, -d], [x + c, yc, -d], [.9, .9, .45, .45]); } k.quad([x - r, top, -d], [x + r, top, -d], [x + r, top, 0], [x - r, top, 0], [.35, .35, .6, .6]);
  const back = m < .24 ? [L.plaster, 0x8b857a, .5] : m < .44 ? [L.plain, 0x55585a, .8] : [[L.concrete, 0x6f6e6b, 1], [L.rough, 0x8a7a66, .9], [L.plaster, 0x9a968c, 1]][R() * 3 | 0]; k.lay(back[0], back[1]);
  for (let i = 1; i < p.length; i++) { const [a, ya] = p[i - 1], [c, yc] = p[i]; k.quad([x - c, yc, -d], [x + c, yc, -d], [x + a, ya, -d], [x - a, ya, -d], back[2]); }
  const fr = own < .7 ? 0xdedcd5 : 0x5f4a38, z = -d + .05, win = (a, y0, y1, n) => { k.pane(x - a, y0, x + a, y1, z); k.lay(L.plain, fr); for (let i = 0; i <= n; i++) { const q = x - a + 2 * a * i / n; k.rect(q - .045, y0, q + .045, y1, z + .03); } k.rect(x - a, y0 - .04, x + a, y0 + .04, z + .03).rect(x - a, y1 - .08, x + a, y1, z + .03); };
  if (m < .24) { win(.7, y + .75, y + 2.45, 2); k.lay(L.plain, 0x6b4a40).rect(x - r * .93, y + 1.42, x + r * .93, y + 1.47, -.05); if (m < .07) for (let i = 0; i < 4; i++) k.lay(L.plain, [0xe4e1da, 0x3f6f9c, 0xa84a42, 0x3b3d42][R() * 4 | 0]).rect(x - .95 + i * .5, y + .85, x - .55 + i * .5, y + 1.4, .1); }
  else if (m < .44) win(r * .93, y + 1.15, top - .03, 4); else win(.58 + R() * .25, y + 1.05, top - .1, 2);
  if (R() < .13) k.lay(L.plain, 0xd8d7d2).at(x + r * .6, y + .42, .2).box(.8, .55, .32);
}
function tower(k, j, rich) {
  const t = TW[j], y0 = D + 3 * LOW[j], n = UP[j] - LOW[j], y1 = D + UP[j] * 3, R = rand(911 + j * 7), con = [0xb9b2a5, 0xbab6ab, 0xc0bbb0][j], rib = [0xc6c0b4, 0xcfccc4, 0xcfccc4][j], w = t[1] - t[0], d = t[3] - t[2], cu = (t[0] + t[1]) / 2, cv = -(t[2] + t[3]) / 2;
  four(k, t, (i, l) => {
    const brown = !j && i < 2, own = j === 2 && i === 0 ? 0 : i === 0 || i === 2 ? 1 : !j ? 1 : 0; // half-round fields, or plain windows
    // where the blank bay with the slits is, along this face: the stair by the passage; the south end of the long sides of tower 1
    const cross = i === 0 || i === 2 ? (i === 0 ? 1 : -1) * (0 - cu) : null, s = cross !== null ? (!j && !i ? null : [cross - 2, cross + 2]) : !j ? (i === 1 ? [-l / 2, -l / 2 + 4] : [l / 2 - 4, l / 2]) : null, door = cross !== null && !(!j && !i);
    const runs = s ? [[-l / 2, s[0]], [s[1], l / 2]].filter(q => q[1] - q[0] > .4) : [[-l / 2, l / 2]];
    k.lay(L.concrete, con).rect(-l / 2, y0 - 9, l / 2, y0, 0, [.7, .7, .95, .95]);
    if (!rich) { for (const [a, b] of runs) { k.lay(brown ? L.wood : L.concrete, brown ? 0x5f4c3e : con).rect(a, y0, b, y1, 0); const m = Math.max(1, Math.round((b - a) / 3.35)), q = (b - a) / m; k.lay(L.plain, 0x55534f); for (let c = 0; c < m; c++) for (let f = 0; f < n; f++) k.rect(a + c * q + .5, y0 + f * 3 + .9, a + c * q + q - .5, y0 + f * 3 + 2.5, .03); } if (s) k.lay(L.concrete, con).rect(s[0], y0, s[1], y1, 0); }
    else for (const [a, b] of runs) {
      const m = Math.max(1, Math.round((b - a) / 3.35)), q = (b - a) / m;
      for (let f = 0; f < n; f++) for (let c = 0; c < m; c++) {
        const x = a + (c + .5) * q, y = y0 + f * 3, wall = brown ? [!i && R() < .5 ? 0x8a6040 : [0x5c493b, 0x675242, 0x52423a][R() * 3 | 0], L.wood] : [con, L.concrete];
        if (!j && f < 2 && i < 2) { k.lay(L.plaster, 0xb9c2c2).rect(a + c * q, y, a + c * q + q, y + 3, 0); k.pane(x - q / 2 + .25, y + .7, x + q / 2 - .25, y + 2.6, .03); k.lay(L.plain, 0x5b7f92); for (let e = 0; e < 3; e++) k.rect(x - q / 2 + .25 + e * (q / 2 - .29), y + .7, x - q / 2 + .33 + e * (q / 2 - .29), y + 2.6, .06); continue; } // offices in the foot of the first tower
        if (own && q > 2.4) half(k, x, y, q, R, wall, R()); else { k.lay(wall[1], wall[0]); const g = q > 2.2 ? 1.45 : q * .55; k.rect(x - q / 2, y, x + q / 2, y + .9, 0).rect(x - q / 2, y + 2.4, x + q / 2, y + 3, 0).rect(x - q / 2, y + .9, x - g / 2, y + 2.4, 0).rect(x + g / 2, y + .9, x + q / 2, y + 2.4, 0).hole(x - g / 2, y + .9, x + g / 2, y + 2.4, .16, { nx: 2, frame: R() < .7 ? 0xdedcd5 : 0x5f4a38 }); if (R() < .16) k.lay(L.plain, 0xd8d7d2).at(x + .4, y + .5, .2).box(.8, .55, .32); else if (R() < .12) { k.lay(L.plain, 0x2c2e30); for (let e = 0; e < 6; e++) k.rect(x - g / 2 + e * g / 5 - .015, y + .85, x - g / 2 + e * g / 5 + .015, y + 2.45, .07); } }
      }
      k.lay(brown ? L.wood : L.concrete, brown ? 0x463830 : rib); const y00 = !j && i < 2 ? y0 + 6 : y0; for (let c = 0; c <= m; c++) k.at(a + c * q, (y00 + y1) / 2, brown ? .14 : .03).box(brown ? .14 : .17, y1 - y00, brown ? .34 : .12); for (let f = (y00 - y0) / 3; f <= n; f++) k.at((a + b) / 2, y0 + f * 3, brown ? .12 : .02).box(b - a, brown ? .2 : .15, brown ? .3 : .1);
    }
    if (s && rich) { // the blank bay: narrow slits, and the way through at the height of the bridges
      const m = (s[0] + s[1]) / 2; k.lay(L.concrete, con); for (let f = 0; f < n; f++) { const y = y0 + f * 3; if (door && f === -LOW[j]) { k.rect(s[0], y, m - 1.45, y + 3, 0).rect(m + 1.45, y, s[1], y + 3, 0).rect(m - 1.45, y + 2.55, m + 1.45, y + 3, 0); continue; } const e = m + (door ? .4 : 0); k.rect(s[0], y, e - .2, y + 3, 0).rect(e + .2, y, s[1], y + 3, 0).rect(e - .2, y, e + .2, y + .9, 0).rect(e - .2, y + 2.3, e + .2, y + 3, 0).hole(e - .2, y + .9, e + .2, y + 2.3, .2, { nx: 1, frame: 0xc9c7c0, f: .03 }); }
      k.lay(L.concrete, rib); for (let f = 0; f <= n; f++) k.at(m, y0 + f * 3, .01).box(4, .1, .06); for (const x of s) k.at(x, (y0 + y1) / 2, .03).box(.17, y1 - y0, .12);
      if (door) { k.lay(L.tin, 0x86776a).at(m, D + 2.95, 1, 0, .16).box(3.6, .06, 2.1); k.lay(L.plain, 0x7a7340); for (const e of [-1, 1]) k.at(m + e * 1.6, D + 1.45, 1.8).box(.08, 2.9, .08); }
    }
    k.lay(L.concrete, con).at(0, y1 + .5, -.1).box(l + .3, 1.1, .35); if (rich) { k.lay(L.concrete, rib); for (let c = 0; c < l / 1.7; c++) k.at(-l / 2 + .8 + c * 1.7, y1 + .55, .1).box(.12, 1.15, .1); }
  });
  k.lay(L.bitumen, 0x6b6864).at(cu, y1, cv).box(w, .2, d); k.lay(L.concrete, con).at(cu, y1 + 1.6, cv).box(w * .3, 3.2, Math.min(5, d * .4)); if (!rich) return;
  for (let i = 0; i < 9; i++) { const x = cu + (R() - .5) * w * .85, z = cv + (R() - .5) * d * .85; k.lay(L.plain, 0x6a6c6c).at(x, y1 + 1.6, z).cyl(.03, .03, 3.2, 5).at(x, y1 + 2.9, z, R() * 3).box(1.4, .03, .03); } for (let i = 0; i < 4; i++) k.lay(L.tin, 0xb3b4b0).at(cu + (R() - .5) * w * .7, y1 + .8, cv + (R() - .5) * d * .7).cyl(.6, .6, 1.6, 12);
  // the passage itself
  const a = -t[3], b = j ? -t[2] : 7; k.lay(L.plaster, 0xb7b7ae).at().quad([-1.45, D, b], [-1.45, D, a], [-1.45, D + 2.55, a], [-1.45, D + 2.55, b], .7).quad([1.45, D, a], [1.45, D, b], [1.45, D + 2.55, b], [1.45, D + 2.55, a], .7).quad([-1.45, D + 2.55, b], [-1.45, D + 2.55, a], [1.45, D + 2.55, a], [1.45, D + 2.55, b], .45); if (!j) k.rect(-1.45, D, 1.45, D + 2.55, .01); k.lay(L.concrete, 0x7f8578).quad([-1.45, D, b], [1.45, D, b], [1.45, D, a], [-1.45, D, a], .8);
  if (!j) k.lay(L.tin, 0x5a4638).at(0, D + 1.05, 6.9).box(1.1, 2.1, .1); else for (const e of [.33, .66]) k.lay(L.lamp, 0xffe2b0).at(0, D + 2.5, a + (b - a) * e).box(.5, .06, .16);
}
// the two short bridges: riveted steel, brown-black with rust, open to the sky
function truss(k, v0, v1, rich) {
  const n = 5, l = v1 - v0, s = l / n, z = i => -(v0 + i * s), w = 1.62, h = 2.7, bar = (a, b, t) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), m = A.clone().add(B).multiplyScalar(.5), e = B.sub(A), len = e.length(); k.at(...m.toArray(), Math.atan2(e.x, e.z), -Math.asin(e.y / len)).box(t, t * 1.15, len); };
  k.lay(L.bitumen, 0x77736c).at(0, D - .09, (z(0) + z(n)) / 2).box(3.1, .18, l); k.lay(L.tin, DARK); for (const q of [-1, 1]) { const x = q * w; bar([x, D - .28, z(0)], [x, D - .28, z(n)], .34); bar([x, D + h, z(.55)], [x, D + h, z(n - .55)], .3); bar([x, D - .2, z(0)], [x, D + h, z(.55)], .26); bar([x, D - .2, z(n)], [x, D + h, z(n - .55)], .26);
    for (let i = 1; i < n; i++) { bar([x, D - .2, z(i)], [x, D + h, z(i)], .22); if (i < n - 1) bar(i % 2 ? [x, D + h, z(i)] : [x, D - .1, z(i)], i % 2 ? [x, D - .1, z(i + 1)] : [x, D + h, z(i + 1)], .2); if (rich) k.at(x, D + h - .28, z(i)).box(.06, .5, .8); }
    k.lay(L.tin, 0x4a2c22); bar([x * .94, D + 1.12, z(0)], [x * .94, D + 1.12, z(n)], .08); bar([x * .94, D + .12, z(0)], [x * .94, D + .12, z(n)], .05); if (rich) for (let i = 0; i < l / .19; i++) k.at(x * .94, D + .6, z(0) - i * .19).box(.028, 1, .028); else k.at(x * .94, D + .6, (z(0) + z(n)) / 2).box(.02, .35, l); k.lay(L.tin, DARK); }
  for (let i = 0; i < n; i++) { const a = z(Math.max(.55, i)), b = z(Math.min(n - .55, i + 1)); bar([-w, D + h, a], [w, D + h, a], .16); bar([-w, D - .4, z(i)], [w, D - .4, z(i)], .24); if (rich) { bar([-w, D + h + .02, a], [w, D + h + .02, b], .11); bar([w, D + h - .06, a], [-w, D + h - .06, b], .11); } } bar([-w, D + h, z(n - .55)], [w, D + h, z(n - .55)], .16);
}
// the long gangway from tower 3 to the street above: concrete, white rails
function gangway(k, H, rich) {
  const a = 60.7, b = END, l = b - a, m = -(a + b) / 2; k.lay(L.concrete, 0xa29b8e).at(0, G - .16, m).box(2.9, .32, l); for (const q of [-1, 1]) k.at(q * .95, G - .62, m).box(.32, .62, l); k.lay(L.gravel, 0x9b958a).at(0, G + .005, m).box(2.5, .02, l);
  for (const v of [74.5, 89.5]) { const y = Math.min(H(-1, -v), H(1, -v)) - 1.5; k.lay(L.concrete, 0x9a9488); for (const q of [-1, 1]) k.at(q * .95, (y + G - .9) / 2, -v).box(.42, G - .9 - y, .5); k.at(0, G - 1.05, -v).box(3, .4, .6); }
  const st = (v, s, y) => { k.lay(L.concrete, 0x9d968a); const dy = G - y, n = Math.max(2, Math.round(dy / .15)); for (let i = 0; i < n; i++) k.at(0, G - dy * (i + 1) / n - .4 + dy / n * .5, -(v + s * (i + .5) * 1.7 / n)).box(2.7, .8, 1.7 / n + .02); }; st(a, -1, D); st(b, 1, H(0, -(b + 1.9)));
  k.lay(L.plain, 0xd9dad6); const n = Math.round(l / 1.45); for (const q of [-1, 1]) { const x = q * 1.32; for (const [y, t] of [[1.1, .07], [.84, .03], [.58, .03], [.32, .03]]) k.at(x, G + y, m).box(t, t * (t < .05 ? 1.6 : 1), l); if (rich) for (let i = 0; i <= n; i++) k.at(x, G + .55, -(a + l * i / n)).box(i % 3 ? .03 : .08, 1.1, i % 3 ? .03 : .08); else k.at(x, G + .7, m).box(.02, .3, l); }
}
// shops under tower 1, on Nutsubidze Street
function shop(k, H, rich) {
  const u0 = -5.5, u1 = 8.6, v0 = -32.6, v1 = -27.8, y = Math.max(H(-5, 32.6), H(8, 32.6)), h = D - 33 + 6.3; four(k, [u0, u1, v0, v1], (i, l) => { if (i === 2) return; k.lay(L.plaster, 0xb9c2c2).rect(-l / 2, y - 2.5, l / 2, h, 0); const n = Math.round(l / 2.8), b = l / n; for (let f = 0; f < 2; f++) for (let c = 0; c < n; c++) { const x = -l / 2 + (c + .5) * b, a = f ? y + 3.5 : y + .35, e = f ? h - .6 : y + 2.75; k.pane(x - b / 2 + .15, a, x + b / 2 - .15, e, .03); if (rich) { k.lay(L.plain, 0x5b7f92); for (const g of [-.5, 0, .5]) k.at(x + g * (b - .3), (a + e) / 2, .06).box(.07, e - a, .07); k.at(x, e, .06).box(b - .3, .07, .07); } }
    k.lay(L.ceramic, 0xa83a34); if (i === 1) k.at(-l / 2 + .7, (y + h) / 2 + 1, .05).box(1.8, h - y - 2, .12); if (!i) k.at(l / 2 - .8, (y + h) / 2 + 1, .05).box(1.8, h - y - 2, .12); k.lay(L.tin, 0x4d7590).at(0, h + .1, .35).box(l + .7, .12, .9); });
  k.lay(L.bitumen, 0x77746e).at((u0 + u1) / 2, h, -(v0 + v1) / 2).box(u1 - u0, .14, v1 - v0);
}
function all(k, H, rich) { for (let j = 0; j < 3; j++) tower(k, j, rich); truss(k, 0, 17, rich); truss(k, 29.7, 46.8, rich); gangway(k, H, rich); shop(k, H, rich); }

export function build(ctx) {
  const { group, solids, place, tex } = ctx, mat = skin(tex), H = (x, z) => W.h(...at(x, -z)), mesh = rich => { const k = new Mk(); k.push(0, -D, 0); all(k, H, rich); return spot(new T.Mesh(k.geo(), mat)); }, s = new Site(mesh(false), () => mesh(true), 360);
  s.position.set(O[0], D, O[1]); s.rotation.y = A; group.add(s); const [mx, mz] = at(0, 24); place('skybridge', mx, mz, D - 25);
  const w = (a, b, r, lo, hi) => stop(solids, at(...a), at(...b), r, lo, hi); for (const [u0, u1, v0, v1] of TW) { const e = .5, P = [[u0 + e, v0 + e], [u1 - e, v0 + e], [u1 - e, v1 - e], [u0 + e, v1 - e]]; P.forEach((p, i) => w(p, P[(i + 1) % 4], e, -1e4, D - 3)); } w([-5, -32.1], [8.1, -32.1], .5); w([8.1, -32.1], [8.1, -28], .5); w([-5, -32.1], [-5, -28], .5);
  for (const v of [74.5, 89.5]) w([-.9, v], [.9, v], .35, -1e4, G - 2.5);
  for (const q of [-1, 1]) w([q * 1.62, -7], [q * 1.62, END], .22, D - 2.5, D + 5); w([-1.6, -7], [1.6, -7], .3, D - 2.5, D + 5);
  const e = END + 1.9, dk = (a, b, ya, yb) => deck(W, at(0, a), at(0, b), 3.4, ya, yb); dk(-7, 59, D, D); dk(59, 60.7, D, G); dk(60.7, END, G, G); dk(END, e, G, H(0, -e) + .02);
}
export function update() { }
export async function lab({ scene, tex, ground, p }) { ground.visible = false; const World = await import('../world.js'); if (!W.b) { await World.load(() => { }); World.index(); } for (const _ of clear); const g = new T.Group(); scene.add(g); return labOf(scene, g, tex, p, [{ build }]); }
