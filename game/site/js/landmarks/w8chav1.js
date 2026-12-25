// Chavchavadze Avenue from the TSU corner to Taktakishvili Street, house by house: no. 9 (dark rough foot, bank), 11 (golden house with the dark foot, stone loggia house of tall arches beside it),
// 13, 17, 25-29 (white over dark granite), 37-50 on the south side, 18-22 (ochre arcade), 24, 28, Ilia University A, the building sites at no. 33 and behind the TSU garden.
// Outlines, storeys and the names of the shops: OpenStreetMap (ODbL), December 2026. Looks: own reading of 360° street photographs of 2017 (trees in leaf). Notes: notes/w8-chav1.md
import * as T from '../../lib/three.module.js';
import { W } from '../world.js';
import { shared } from '../sky.js';
import { beside, Spot, cleared, trees, free, inHouse, lawn, bench } from './stadium.js';
import { fell } from './oldchurches.js';
import { wall as stopWall } from '../solids.js';
import { HOUSES, SITE33, ROUND, DIRT } from './w8chav1map.js';

const { hypot, sin, cos, PI, max, min, round, floor, atan2, abs } = Math, mix = (a, b, t) => a + (b - a) * t, hash = n => { const q = sin(n * 127.1) * 43758.5453; return q - floor(q); };
const area = P => { let s = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; }); return s; };

/* ---------- styles. B top of the foot above the highest pavement, n storeys of F metres over it, bay in metres;
   bc, bl foot colour and surface; c, l wall; g what stands in a bay of the foot; u(i, j, n, N) the window of bay i, storey j of N; pil pilasters; cor cornice colour; tc window trim */
const win = (w = 1.25, h = 1.9, o = {}) => ({ w, h, ...o }), bal = (o = {}) => win(1.35, 2.35, { low: 1, bal: 1, ...o }), log = (o = {}) => ({ w: 0, h: 2.7, low: 1, deep: 1.1, bal: 2, ...o });
const mid = (i, n) => abs(i - (n - 1) / 2) < 1.1, every = (i, m, a = 0) => i % m === a;
const STY = {
  bank: { B: 6.4, n: 4, F: 3.5, bay: 3.9, bc: 0x655e55, bl: 'rough', c: 0xd9c49c, l: 'plaster', g: 'tall', rust: 1, tc: 0xc2aa80, cor: 0xc9b28a, pil: 0xcbb389, band: 0x1a93b8, bandT: 'თიბისი ბანკი', u: (i, j, n) => every(i, 3, 1) ? j < 3 ? bal() : win(1.3, 2, { arch: 1 }) : win() },
  gold: { B: 6, n: 5, F: 3.6, bay: 3.7, bc: 0x625b53, bl: 'rough', c: 0xc6aa78, l: 'plaster', g: 'shop', rust: 1, tc: 0xae9468, cor: 0xa38d68, u: (i, j, n, N) => every(i, 5, 2) ? j < N - 1 ? log({ h: 2.6 }) : win(1.8, 2, { arch: 1 }) : every(i, 5, 0) ? bal() : win(1.2, 1.9) },
  arcade: { B: 7.2, n: 2, F: 3.4, bay: 5.4, bc: 0xd3bf9a, bl: 'ashlar', c: 0xd6c39f, l: 'ashlar', g: 'plain', tc: 0xb9a37b, cor: 0xb59f77, loggia: 9.2, u: (i, j) => j ? win(1.9, 2, { arch: 1 }) : win(2.2, 2.2, { arch: 1, bal: 1, low: 1 }) },
  grey: { B: 4.6, n: 5, F: 3.4, bay: 3.6, bc: 0x77746e, bl: 'ashlar', c: 0x8f8b84, l: 'plaster', g: 'shop', tc: 0x6f6c66, cor: 0x7c7973, u: (i, j) => every(i, 3, 1) ? bal() : win() },
  pale: { B: 4.6, n: 5, F: 3.4, bay: 3.6, bc: 0xb9bab0, bl: 'ashlar', c: 0xcdcdc3, l: 'plaster', g: 'shop', tc: 0xf0f0ea, cor: 0xc8c8be, pil: 0xe9e9e2, u: (i, j, n, N) => j === N - 1 ? win(1.3, 2.2, { arch: 1 }) : every(i, 2, 1) ? bal() : win(1.2, 1.9) },
  yellow: { B: 4.6, n: 5, F: 3.3, bay: 3.7, bc: 0xb7a57e, bl: 'ashlar', c: 0xd6c194, l: 'plaster', g: 'shop', tc: 0xcdb27a, cor: 0xe6e2d6, stone: 1, pil: 0xe9e5da, slit: 5, u: (i, j) => j && every(i, 5, 1) || j && every(i, 5, 3) ? bal() : win(1.3, 1.9) },
  uni: { edu: 1, B: 4.9, n: 3, F: 3.7, bay: 3.3, bc: 0xc9b48e, bl: 'plaster', c: 0xc6b08a, l: 'plaster', g: 'office', plinth: 0x6e6b66, tc: 0xb99d69, cor: 0xb9a57d, pil: 0x918d88, portal: 1, u: () => win(1.6, 2.2) },
  store: { B: 7.4, n: 6, F: 3.25, bay: 4.4, bc: 0x33363a, bl: 'ceramic', c: 0xd4d7d7, l: 'plaster', g: 'glass', tc: 0xb9bdc0, cor: 0x3b3f43, pil: 0xf2f3f3, panel: 0xc3c7ca, flat: 1, u: () => win(1.5, 2) },
  arches: { B: 7, n: 4, F: 3.45, bay: 4.1, bc: 0xb5a27c, bl: 'ashlar', c: 0xe7dfc8, l: 'plaster', g: 'arch', rust: 1, tc: 0xb8a684, cor: 0xbfb094, stone: 1, u: (i, j, n) => every(i, 5, 2) ? log({ h: 2.75, col: 0xb99f70 }) : win(1.25, 1.9) },
  pearl: { B: 5, n: 3, F: 3.8, bay: 4, bc: 0xaeb1b0, bl: 'ashlar', c: 0xd2d5d3, l: 'plaster', g: 'mixed', tc: 0xe6e7e3, cor: 0x7d8784, u: (i, j) => every(i, 4, 2) ? bal() : win(1.3, 2.1) },
  white: { B: 6.3, n: 4, F: 3.55, bay: 3.9, bc: 0x7f807e, bl: 'ashlar', c: 0xcfd2cf, l: 'ashlar', g: 'shop', tc: 0xd0d4d3, cor: 0x7b8a8b, balu: 1, u: (i, j, n, N) => every(i, 4, 1) && j < N - 1 ? bal() : win(1.25, 1.95) },
  beige: { B: 5.2, n: 5, F: 3.2, bay: 3.8, bc: 0xc3b697, bl: 'ashlar', c: 0xccbf9f, l: 'ashlar', g: 'arch', tc: 0xb5a888, cor: 0xa99d80, u: (i, j) => every(i, 4, 2) ? bal() : win() },
  pink: { B: 5.2, n: 4, F: 3.6, bay: 3.8, bc: 0xc9b797, bl: 'tuff', c: 0xd2ae9c, l: 'plaster', g: 'column', tc: 0xe9d9bd, cor: 0xd9c7a5, pil: 0xe3d2b1, u: (i, j, n, N) => every(i, 3, 1) ? log({ arch: j === N - 1, h: 2.7 }) : win(1.3, 2) },
  rose: { B: 6, n: 4, F: 3.65, bay: 3.9, bc: 0x675f56, bl: 'rough', c: 0xc9ab91, l: 'ashlar', g: 'shop', rust: 1, tc: 0xb39479, cor: 0x9f866e, u: (i, j) => every(i, 3, 1) ? bal() : win() },
  orange: { B: 4, n: 3, F: 3.5, bay: 3.8, bc: 0x9a7b58, bl: 'plaster', c: 0xcda582, l: 'plaster', g: 'shop', tc: 0xbd9676, cor: 0xd2b192, thin: 1, u: () => win(1.7, 1.7) },
  lime: { B: 4, n: 3, F: 3.5, bay: 3.8, bc: 0x8b9484, bl: 'plaster', c: 0xb4bfa2, l: 'plaster', g: 'shop', tc: 0xd9dfc9, cor: 0xcfd6bd, thin: 1, u: i => every(i, 3, 1) ? bal() : win(1.3, 1.9) },
  // Ilia University B, C, D, its theatre and the houses by Gegeshidze Park (w9iliamap.js)
  inst: { edu: 1, B: 4.4, n: 3, F: 3.6, bay: 3.5, bc: 0xc2ad86, bl: 'plaster', c: 0xcbb68e, l: 'plaster', g: 'office', plinth: 0x74716b, tc: 0xb99d69, cor: 0xb9a57d, thin: 1, u: () => win(1.6, 2) },
  instc: { edu: 1, B: 4.7, n: 3, F: 3.6, bay: 3.6, bc: 0xc3ae88, bl: 'plaster', c: 0xcdb990, l: 'plaster', g: 'office', plinth: 0x6e6b66, portal: 1, tc: 0xb99d69, cor: 0xb9a57d, pil: 0xb7a67f, u: () => win(1.6, 2.1) },
  dcor: { edu: 1, B: 4, n: 5, F: 3.2, bay: 3.4, bc: 0x9b958b, bl: 'ashlar', c: 0xd9c3aa, l: 'plaster', g: 'office', tc: 0xe6ddce, cor: 0xc4b09a, flat: 1, u: () => win(1.8, 1.8) },
  hall: { edu: 1, B: 4.6, n: 1, F: 5, bay: 4.2, bc: 0x8d877d, bl: 'ashlar', c: 0xc9b795, l: 'plaster', g: 'office', tc: 0xb5a27e, cor: 0xa99777, flat: 1, u: i => win(1.6, 3, i % 2 ? { arch: 1 } : {}) },
  flats: { B: 4.2, n: 4, F: 3.1, bay: 3.5, bc: 0x9d9789, bl: 'ashlar', c: 0xcabfa6, l: 'plaster', g: 'shop', tc: 0xe2dac8, cor: 0xb7ac94, thin: 1, u: (i, j) => every(i, 4, 2) ? bal() : win(1.4, 1.7) },
  flats6: { B: 4, n: 5, F: 3.05, bay: 3.5, bc: 0xa19484, bl: 'ashlar', c: 0xc9ae93, l: 'plaster', g: 'shop', tc: 0xdccdb7, cor: 0xb19a82, thin: 1, u: i => every(i, 3, 1) ? log({ h: 2.5 }) : win(1.4, 1.7) },
  four: { B: 4, n: 3, F: 3.4, bay: 3.7, bc: 0xb3a78f, bl: 'ashlar', c: 0xd8ccae, l: 'plaster', g: 'mixed', tc: 0xe9e2cf, cor: 0xc6b998, u: i => every(i, 4, 1) ? bal() : win(1.3, 1.9) },
  fourb: { B: 4, n: 3, F: 3.4, bay: 3.7, bc: 0x9f8e7c, bl: 'ashlar', c: 0xc8a88c, l: 'plaster', g: 'mixed', tc: 0xe3d3bb, cor: 0xb3987f, u: i => every(i, 4, 2) ? bal() : win(1.3, 1.9) },
  fourc: { B: 4, n: 3, F: 3.3, bay: 3.6, bc: 0x918b80, bl: 'ashlar', c: 0xbfc0ac, l: 'plaster', g: 'shop', tc: 0xe4e3d3, cor: 0xa6a793, thin: 1, u: i => every(i, 3, 1) ? bal() : win(1.3, 1.8) },
  low: { B: 4, n: 2, F: 3.4, bay: 3.7, bc: 0xa98d74, bl: 'plaster', c: 0xd3b792, l: 'plaster', g: 'shop', tc: 0xe8d8bb, cor: 0xbfa27d, thin: 1, u: () => win(1.4, 1.9) },
};
const PAINT = [['#1d3a5c', '#fff'], ['#f3f1ea', '#26292b'], ['#a82a2c', '#fff'], ['#2a2c2e', '#f1e6cf'], ['#24584a', '#fff'], ['#efe7d4', '#6b2a2a'], ['#4d2f52', '#fff'], ['#b8bfc2', '#1c2a33']];
const KNOWN = { 'აფთიაქი': 4, 'ავერსი': 2, 'პსპ': 4, 'საქართველოს ბანკი': 2, 'სპარი': 4, 'Albatros Deluxe': 3, 'Montblanc': 3, 'Emporio Armani': 3, 'Jo Malone': 1, 'Yves Rocher': 4, 'Intimissimi': 1, 'Calzedonia': 1, 'თიბისი ბანკი': 0 };

// ---------- signs: plain lettering, one sheet for all of them
let sheet = null; const ROWS = new Map(); const row = t => { if (!ROWS.has(t) && ROWS.size < 128) ROWS.set(t, ROWS.size); return ROWS.get(t); };
function board() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 2048; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => { for (const [s, i] of ROWS) { const x = (i & 3) * 512, y = (i >> 2) * 64, [bg, fg] = s === 'თიბისი ბანკი' ? ['#1a93b8', '#fff'] : PAINT[KNOWN[s] ?? floor(hash(i * 3.7) * PAINT.length)]; g.fillStyle = bg; g.fillRect(x, y, 512, 64); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 44; do g.font = `600 ${z--}px "Borbali Sans","Noto Sans Georgian","DejaVu Sans",sans-serif`; while (g.measureText(s).width > 480 && z > 12); g.fillText(s, x + 256, y + 34); } t.needsUpdate = true; };
  draw(); document.fonts?.ready?.then?.(draw); sheet = new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: .5 });
}
function signMesh(L) {
  const P = [], N = [], U = [], I = []; for (const [s, k, x, y, z, w, h] of L) { const i = row(s); if (i === undefined) continue; const [c, sn, X, Y, Z] = k, b = P.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const lx = x + (u - .5) * w, ly = y + (v - .5) * h; P.push(X + c * lx + sn * z, Y + ly, Z - sn * lx + c * z); N.push(sn, 0, c); U.push(((i & 3) + .01 + u * .98) / 4, 1 - ((i >> 2) + .02 + (1 - v) * .96) / 32); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

// ---------- one wall. Local x to the right, z outwards, y above the house's zero; G(x) = the pavement there
const inset = (P, d) => P.map((p, i) => { const n = P.length, a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = hypot(...u) || 1, lv = hypot(...v) || 1, n1 = [-u[1] / lu, u[0] / lu], n2 = [-v[1] / lv, v[0] / lv], q = 1 + n1[0] * n2[0] + n1[1] * n2[1], f = min(2.2, 1 / max(.3, q)); return [p[0] + (n1[0] + n2[0]) * d * f, p[1] + (n1[1] + n2[1]) * d * f]; });
function balcony(k, x, y, w, near, z0 = 0, col = 0xcfc5ae, stone = true) {
  k.s('ashlar', col).box(x - w / 2, x + w / 2, y - .22, y, z0, z0 + .95, 'k'); if (!near) { k.box(x - w / 2, x + w / 2, y, y + .95, z0 + .8, z0 + .95, 'b'); return; }
  k.box(x - w / 2 - .06, x + w / 2 + .06, y - .32, y - .22, z0, z0 + .7, 'kt'); const n = max(3, round(w / .28)); if (stone) { k.box(x - w / 2, x + w / 2, y + .84, y + .98, z0 + .76, z0 + .98, ''); for (let i = 0; i <= n; i++) { const u = x - w / 2 + .08 + (w - .16) * i / n; k.box(u - .055, u + .055, y, y + .84, z0 + .81, z0 + .93, 'btk'); } }
  else { k.s('metal', 0x2d2b29); k.box(x - w / 2, x + w / 2, y + .95, y + 1, z0 + .88, z0 + .94, ''); for (let i = 0; i <= n * 2; i++) { const u = x - w / 2 + .03 + (w - .06) * i / n / 2; k.box(u - .012, u + .012, y, y + .95, z0 + .9, z0 + .925, 'btk'); } }
  for (const s of [-1, 1]) k.box(x + s * (w / 2 - .05) - .05, x + s * (w / 2 - .05) + .05, y + (stone ? 0 : .9), y + .98, z0, z0 + .9, 'btk'); k.s('ashlar', col); for (const s of [-1, 1]) k.box(x + s * w * .33 - .1, x + s * w * .33 + .1, y - .75, y - .32, z0, z0 + .45, 'kt');
}
const awn = (k, x, y, w, col) => { k.s('paint', col).q([x - w / 2, y, .1], [x + w / 2, y, .1], [x + w / 2, y - .55, 1.35], [x - w / 2, y - .55, 1.35], [0, 1, .4]).q([x - w / 2, y - .55, 1.35], [x + w / 2, y - .55, 1.35], [x + w / 2, y - .8, 1.35], [x - w / 2, y - .8, 1.35], [0, 0, 1]); };
function* front(k, l, S, G, near, SG, shops, seed, xz) {
  const n = max(1, round(l / S.bay)), w = l / n, H = S.B + (S.loggia || 0) + S.n * S.F, X = i => (i + .5) * w - l / 2, foot = min(G(-l / 2), G(0), G(l / 2)) - 1.4;
  for (let i = 0; i < n; i++) {     // ---- the foot
    const x = X(i), a = x - w / 2, b = x + w / 2, g = max(G(a), G(x), G(b)) + .08, hd = S.B - g, nm = shops[i], gate = i === n - 1 && n > 5 && S.g !== 'office' && S.g !== 'glass'; k.s(S.bl, S.bc); let o;
    if (S.portal && mid(i, n)) o = { x, y: g + 1.15, w: 1.7, h: 3, fill: 'door', d: .5, dr: 0x3b2a20, fr: 0x3b2a20, trim: .22, tc: 0xeae7de };
    else if (S.g === 'office' || (S.g === 'plain' || S.g === 'mixed') && !nm) o = { x, y: g + 1.5, w: S.g === 'plain' ? 1.7 : 1.5, h: min(2, hd - 2.2), fill: 'win', trim: .14, tc: S.tc };
    else if (gate) o = { x, y: g, w: min(2.9, w - .8), h: min(4.2, hd - .7), arch: S.g === 'arch' || S.rust, fill: 'gate', d: .9, fr: 0x23282b };
    else if (S.g === 'arch') o = { x, y: g + .1, w: min(2.9, w - .8), h: min(4.6, hd - .7), arch: true, fill: 'win', d: .4, fr: 0x2a2c2d, mul: 2, trim: .24, tc: S.tc };
    else if (S.g === 'glass') o = { x, y: g + .1, w: w - .9, h: hd - .75, fill: 'win', d: .35, fr: 0x1e2123, mul: 3 };
    else if (S.g === 'tall') o = every(i, 5, 2) ? { x, y: g + .1, w: 2, h: 3.4, fill: 'door', d: .5, fr: 0x15687f, dr: 0x15687f } : { x, y: g + 1.1, w: 1.9, h: min(3.7, hd - 1.9), fill: 'win', d: .45, fr: 0x3a3734, mul: 1 };
    else if (S.g === 'column') o = { x, y: g + .1, w: w - .9, h: hd - 1.1, fill: 'win', d: .8, fr: 0xe9e2d0, mul: 2 };
    else o = nm || hash(i * 7 + seed) < .8 ? { x, y: g + .15, w: w - .9, h: min(3.3, hd - 1.15), fill: 'win', d: .3, fr: [0x2a2c2d, 0xe5e2d8, 0x4b3a2c][floor(hash(i + seed * 3) * 3)], mul: 2 } : { x, y: g + .05, w: 1.35, h: 2.6, fill: 'door', d: .35, trim: .14, tc: S.tc };
    if (S.portal && near && abs(i - (n - 1) / 2) < .6) SG.pr ??= [x, g];
    k.pan(a, b, foot, S.B, o); if (S.plinth) { k.s('ashlar', S.plinth).box(a, b, foot, g + 1.05, 0, .1, 'klrb'); }
    if (near && S.rust) for (const [p, q] of [[a, o.x - o.w / 2 - .1], [o.x + o.w / 2 + .1, b]]) for (let y = g - .1; y < S.B - .8 && q - p > .25; y += .62) k.s(S.bl, S.bc).box(p + (p === a ? 0 : .03), q - (q === b ? 0 : .03), y, y + .54, 0, .1, 'kb');
    if (near && S.g === 'column') { k.s('tuff', S.tc).cyl(b - .28, .28, g, S.B - .55, .24, .2, 10); }
    if (near && o.fill === 'win' && o.h > 2.6 && S.g !== 'tall') { const z = -(o.d ?? .25) + .03, L = o.x - o.w / 2 + .12, R = o.x + o.w / 2 - .12, h0 = hash(i * 3.3 + seed), T0 = o.y + (o.arch ? o.h - o.w / 2 : min(o.h, 3)) - .35; k.r = .9; k.s('lamp', 0xffe9c4).box(L + .1, R - .1, T0, T0 + .07, z, z + .02, 'klrtb'); k.s('paint', [0xb9ab95, 0x8a9598, 0xa88f78, 0xc6c2b6][floor(h0 * 4)]).box(L, R, o.y + .1, o.y + .5 + h0 * .4, z, z + .02, 'klrtb'); for (let q = 0; q < 3; q++) if (hash(i * 11 + q + seed) < .6) { const u = mix(L + .4, R - .4, (q + .5) / 3); k.s('paint', [0xd8d3c6, 0x9e3a34, 0x33495f, 0xc59a52, 0x4d6350][floor(hash(i + q * 7 + seed) * 5)]).box(u - .28, u + .28, o.y + .7, o.y + 1.5 + hash(q + i) * .6, z, z + .025, 'klrtb'); } k.r = 0; }
    if (S.g === 'glass') { k.s('ceramic', 0x2a2d30).box(a + .45, b - .45, g + 3.35, g + 3.75, -.33, -.05, 'kbt'); }
    if (nm && !gate && o.fill === 'win') { const y = S.g === 'arch' ? min(g + 4.9, S.B - .55) : S.g === 'glass' ? g + 3.55 : min(o.y + o.h + .42, S.B - .5), sw = min(w - .7, 3.9), z = S.g === 'glass' ? .06 : .2; k.s('metal', 0x33373a).box(x - sw / 2 - .04, x + sw / 2 + .04, y - .3, y + .3, z - .2, z - .01, 'k'); SG.push([nm, k.m, x, y, z, sw, .56]); if (near && S.g === 'shop' && hash(i * 5 + seed) < .3) awn(k, x, y - .33, w - .8, [0xa83230, 0x2d4c3d, 0x26364f][i % 3]); }
  }
  if (S.band) { const g = max(G(-l / 2), G(l / 2)); k.s('paint', S.band).box(-l / 2, l / 2, S.B - 1.35, S.B - .6, 0, .22, 'k'); for (let i = 1; i < n; i += 4) SG.push([S.bandT, k.m, X(i), S.B - .98, .235, 4.6, .56]); }
  k.s(S.bl === 'rough' ? 'ashlar' : S.bl, S.cor).box(-l / 2, l / 2, S.B - .3, S.B, 0, .32, 'k'); if (S.balu && near) for (let i = 1; i < n; i += 2) balcony(k, X(i), S.B, w * .8, near, 0, S.tc); yield;
  let y0 = S.B; if (S.loggia) {     // ---- the row of tall arches of no. 11
    for (let i = 0; i < n; i++) { const x = X(i), e = i === 0 || i === n - 1; k.s(S.l, S.c); if (e) { k.pan(x - w / 2, x + w / 2, y0, y0 + S.loggia * .5, { x, y: y0 + .3, w: 2, h: 2.8, arch: 1, fill: 'win', trim: .2, tc: S.tc }).pan(x - w / 2, x + w / 2, y0 + S.loggia * .5, y0 + S.loggia, { x, y: y0 + S.loggia * .5 + .9, w: 1.5, h: 2.2, fill: 'win', trim: .15, tc: S.tc }); balcony(k, x, y0 + .3, 2.8, near, 0, S.c); } else { k.pan(x - w / 2, x + w / 2, y0, y0 + S.loggia, { x, y: y0 + .25, w: w - 1.1, h: S.loggia - .9, arch: 1, fill: 'dark', d: 1.9, trim: near ? .3 : 0, tc: S.tc }); if (near) { k.with('glass', 0x46505a, () => { k.r = hash(i + 3); for (const s of [-1, 1]) for (const q of [.5, 4.1]) k.box(x + s * 1 - .6, x + s * 1 + .6, y0 + q, y0 + q + 2.4, -1.89, -1.82, 'klrtb'); }); k.s('ashlar', S.tc).box(x - w / 2 + .55, x + w / 2 - .55, y0 + 3.5, y0 + 3.75, -1.9, -.9, 'k').box(x - w / 2 + .55, x + w / 2 - .55, y0 + 1.05, y0 + 1.2, -.32, -.05, ''); for (let q = x - w / 2 + .75; q < x + w / 2 - .6; q += .32) k.box(q - .06, q + .06, y0 + .25, y0 + 1.05, -.24, -.12, 'btk'); } } }
    y0 += S.loggia; k.s('ashlar', S.cor).box(-l / 2, l / 2, y0 - .14, y0 + .1, 0, .22, 'k'); yield;
  }
  for (let j = 0; j < S.n; j++) {     // ---- the storeys
    const y = y0 + j * S.F, stone = S.stone && j === 0, col = stone ? S.bc : S.c; for (let i = 0; i < n; i++) {
      const x = X(i), u = S.u(i, j, n, S.n), slit = S.slit && !stone && every(i, 5, 2), uw = slit ? .9 : u.w || w - .8, o = slit ? { x, y: y + .05, w: uw, h: S.F - .1, fill: 'win', d: .12, fr: 0xf2f0ea, mul: 1 } : { x, y: y + (u.low ? .12 : .95), w: uw, h: min(u.h, S.F - (u.low ? .4 : 1.2)), arch: u.arch, fill: 'win', d: u.deep || .24, fr: hash(i * 3 + j * 17 + seed) < .7 ? 0xeceae2 : 0x6a4a35, trim: u.deep || S.thin ? 0 : .13, tc: S.tc };
      k.s(stone ? S.bl : S.l, u.col ?? col).pan(x - w / 2, x + w / 2, y, y + S.F, o); if (u.bal && !slit) balcony(k, x, y + .12, u.bal === 2 ? w - .5 : 2.3, near, u.bal === 2 ? -.62 : 0, S.tc, u.bal === 2 || S.balu || S.B > 5);
      if (S.panel) { k.s('plaster', S.panel); for (const s of [-1, 1]) k.box(x + s * 1.35 - .45, x + s * 1.35 + .45, y + .75, y + S.F - .35, 0, .05, 'k'); }
      if (near && !u.bal && !slit && hash(i * 13 + j * 7 + seed) < .16) k.s('metal', 0xdad9d3).box(x + uw / 2 + .2, x + uw / 2 + .95, y + 1, y + 1.55, 0, .3, 'k');
    } if (near) k.s(S.l, S.cor).box(-l / 2, l / 2, y + S.F - .07, y + S.F + .07, 0, j === S.n - 2 ? .2 : .07, 'k'); yield;
  }
  if (S.pil) { const yb = S.B + (S.stone ? S.F : 0); for (let i = S.slit ? 1 : 0; i <= n; i++) { if (S.slit && !(every(i, 5, 2) || every(i, 5, 3) || i === n)) continue; if (S.B === 6.4 && i % 3) continue; const x = min(l / 2 - .3, max(-l / 2 + .3, i * w - l / 2)); k.s('plaster', S.pil).box(x - .3, x + .3, yb, H - .4, 0, .16, 'kb'); if (near) k.box(x - .4, x + .4, H - .75, H - .4, 0, .26, 'k'); } }
  k.s('ashlar', S.cor).box(-l / 2 - .3, l / 2 + .3, H - .35, H, 0, .45, '').box(-l / 2 - .55, l / 2 + .55, H, H + .22, 0, .8, ''); if (near && !S.flat && !S.thin) for (let x = -l / 2 + .3; x < l / 2; x += .75) k.box(x - .12, x + .12, H - .22, H, .45, .72, 'kt'); if (S.flat || S.thin) k.s(S.l, S.c).box(-l / 2, l / 2, H + .22, H + .95, 0, .18, ''); yield;
}
// a wall nobody sees from the avenue: plain, windows as panes
function back(k, l, S, G, seed) { const lo = k.lo; k.lo = true; const n = max(1, round(l / 3.5)), w = l / n, H = S.B + (S.loggia || 0) + S.n * S.F, N = max(2, round(H / 3.4)), F = H / N, b = min(G(-l / 2), G(l / 2)) - 1.4; k.s('plaster', S.c); k.q([-l / 2, b, 0], [l / 2, b, 0], [l / 2, 0, 0], [-l / 2, 0, 0], [0, 0, 1]); for (let j = 0; j < N; j++) for (let i = 0; i < n; i++) { const x = (i + .5) * w - l / 2; k.s('plaster', S.c).pan(x - w / 2, x + w / 2, j * F, (j + 1) * F, l < 2.5 ? undefined : { x, y: j * F + 1, w: 1.5, h: 1.75, fill: 'win' }); if (l > 9 && j && !S.edu && hash(i * 3 + j * 19 + seed) < .24) { const y = j * F + .1, e = hash(i + j * 5 + seed); k.s('plaster', [0xc9c4b8, 0xa79f90, 0x9db0b5, 0xb79d7c][floor(e * 4)]).box(x - w * .42, x + w * .42, y, y + 1.05, 0, 1, ''); k.s('tin', 0x9a9c98).box(x - w * .45, x + w * .45, y + 2.6, y + 2.7, 0, 1.1, ''); k.r = e; k.s('glass', 0x46505a).box(x - w * .41, x + w * .41, y + 1.05, y + 2.6, 0, .96, 'kbt'); k.r = 0; } } k.s('ashlar', S.cor).box(-l / 2, l / 2, H - .1, H + .22, 0, .4, ''); k.lo = lo; }

function* house(k, h, near) {
  const P = area(h.O) > 0 ? h.O : [...h.O].reverse(), SG = []; let id = 0, top = 0;      // walked so that the outside lies to the left of nobody: z outwards comes from atan2 below
  for (let e = 0; e < P.length; e++) {
    let a = P[e], b = P[(e + 1) % P.length]; const L = hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) continue;
    // cut where one house ends and the next begins
    const cuts = [0, 1]; for (const [x] of h.parts.slice(1)) { const t = (x - a[0]) / (b[0] - a[0] || 1e-9); if (t > .04 && t < .96) cuts.push(t); } cuts.sort((p, q) => p - q);
    for (let c = 1; c < cuts.length; c++) {
      const p = [0, 1].map(i => mix(a[i], b[i], cuts[c - 1])), q = [0, 1].map(i => mix(a[i], b[i], cuts[c])), l = hypot(q[0] - p[0], q[1] - p[1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, nx = uz, nz = -ux, S = STY[[...h.parts].reverse().find(r => m[0] >= r[0])?.[1] || h.parts[0][1]];
      // outwards is (nx, nz); x runs to the right for somebody who looks at the wall
      const G = x => W.h(m[0] - ux * x + nx * 1.2, m[1] - uz * x + nz * 1.2) - h.y; k.push(m[0] - h.x, 0, m[1] - h.z, atan2(nx, nz)); id++; if (HOUSES.some(q => q !== h && within(q.O, m[0] + nx * .8, m[1] + nz * .8))) { k.pop(); continue; }
      let st = false; if (l > 5.5) for (const d of [7, 13, 20]) if (!road(m[0] + nx * d, m[1] + nz * d)) st = true; else if (inHouse(m[0] + nx * d, m[1] + nz * d)) break;
      if (st) { const n = max(1, round(l / S.bay)), sh = []; for (const [x, z, t] of h.shops) { const dx = x - m[0], dz = z - m[1], v = -(dx * ux + dz * uz), off = abs(dx * nx + dz * nz); if (off < 9 && abs(v) < l / 2 + 1) { let i = min(n - 1, max(0, floor((v + l / 2) / l * n))); if (sh[i]) i = !sh[i + 1] && i < n - 1 ? i + 1 : max(0, i - 1); sh[i] ??= t; } } yield* front(k, l, S, G, near, SG, sh, id * 31 + (h.x | 0) % 97); if (S.portal && SG.pr) portal(k, ...SG.pr, S, near), SG.pr = null; }
      else back(k, l, S, G, id); k.pop(); top = max(top, S.B + (S.loggia || 0) + S.n * S.F);
    } yield;
  }
  // roofs: a low tin roof on the old houses, felt on the new
  const R = P.map(p => [p[0] - h.x, p[1] - h.z]), flat = h.parts.length < 2 && STY[h.parts[0][1]].flat, H = p => { const s = STY[[...h.parts].reverse().find(r => p[0] + h.x >= r[0])?.[1] || h.parts[0][1]]; return s.B + (s.loggia || 0) + s.n * s.F + .2; }, I = inset(R, flat ? .3 : 3.4), up = flat ? 0 : 1.7;
  if (h.parts.length > 1 && new Set(P.map(p => H([p[0] - h.x]).toFixed(1))).size > 1) { /* houses of unequal height: each its own lid */ const X = [...h.parts.map(p => p[0]), 1e9]; X[0] = -1e9; for (let i = 0; i + 1 < X.length; i++) { let C = clip(clip(R, X[i] - h.x, 1), X[i + 1] - h.x, -1); if (C.length < 3) continue; const s = STY[h.parts[i][1]], y = s.B + (s.loggia || 0) + s.n * s.F + .2; k.s('tin', h.roof ?? tin(h)).plan(C, y - .1, y, { side: 0 }); for (const x of [X[i], X[i + 1]]) if (abs(x) < 1e8) { const Q = R.flatMap((a, j) => { const b = R[(j + 1) % R.length], t = (x - h.x - a[0]) / (b[0] - a[0] || 1e-9); return t >= 0 && t < 1 ? [mix(a[1], b[1], t)] : []; }).sort((a, b) => a - b); k.s('plaster', s.c); for (let j = 0; j + 1 < Q.length; j += 2) k.q([x - h.x, 0, Q[j]], [x - h.x, 0, Q[j + 1]], [x - h.x, y + .2, Q[j + 1]], [x - h.x, y + .2, Q[j]], [x === X[i] ? -1 : 1, 0, 0]); } } }
  else { const y = H([0]); k.s('tin', h.roof ?? tin(h)); if (!flat) for (let i = 0; i < R.length; i++) { const j = (i + 1) % R.length, o = R[i], q = R[j]; k.q([o[0], y, o[1]], [q[0], y, q[1]], [I[j][0], y + up, I[j][1]], [I[i][0], y + up, I[i][1]], [0, 1, 0]); } k.s(flat ? 'bitumen' : 'tin', flat ? 0x5d5b58 : h.roof ?? tin(h)).plan(flat ? R : I, y, y + up, { side: 0 }); }
  const c = R.reduce((a, p) => [a[0] + p[0] / R.length, a[1] + p[1] / R.length], [0, 0]); if (near) for (let i = 0; i < R.length * 2; i++) { const p = R[i % R.length], t = .25 + hash(i * 5.1 + h.x) * .3, q = [mix(p[0], c[0], t), mix(p[1], c[1], t)]; if (!within(I, ...q)) continue; const y = H(q) + up; hash(i + 2) < .55 ? k.s('brick', 0x9a6a50).box(q[0] - .35, q[0] + .35, y - .3, y + 1.3, q[1] - .3, q[1] + .3) : k.s('metal', 0xb9bdbf).box(q[0] - .7, q[0] + .7, y - .2, y + .9, q[1] - .5, q[1] + .5); }
  h.sg = SG;
}
const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const clip = (P, x, s) => { const O = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], u = (a[0] - x) * s, v = (b[0] - x) * s; if (u >= 0) O.push(a); if (u >= 0 !== v >= 0) O.push([x, mix(a[1], b[1], u / (u - v))]); }); return O; };
const road = (x, z) => { const L = W.tileEdges?.[floor((z - W.Z0) / 200) * W.TX + floor((x - W.X0) / 200)]; if (L) for (const e of L) if (e.c < 8 && !e.tu) for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, q = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (hypot(x - ax - dx * q, z - az - dz * q) < e.w / 2 + 3) return false; } return true; };     // false on a road, as free() in stadium.js
// three doors of the university in one frame of white stone, up a flight of steps
function portal(k, x, g, S, near) { k.s('ashlar', 0xe6e3da); for (const s of [-5.1, -1.7, 1.7, 5.1]) k.box(x + s - .28, x + s + .28, g + 1.05, g + 4.5, 0, .42, 'kb'); k.box(x - 5.6, x + 5.6, g + 4.5, g + 5.15, 0, .7, ''); k.s('ashlar', 0xa9a59c); for (let i = 0; i < 7; i++) k.box(x - 6.4, x + 6.4, g - .8, g + 1.1 - i * .155, 0, 1.7 + i * .34, 'kb'); if (near) for (const s of [-6.6, 6.6]) k.s('ashlar', 0x8e8a83).box(x + s - .3, x + s + .3, g - .6, g + 1.5, 0, 3.9, 'kb'); }

// ---------- building sites: no. 33 (the old three-storey house is gone, hoarding along the avenue) and the round house behind the lawn at the TSU corner
const hoard = (k, P, o, near, col = 0x2f6f5c) => { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 2.5)); for (let j = 0; j < n; j++) { const p = [0, 1].map(q => mix(a[q], b[q], j / n)), q = [0, 1].map(r => mix(a[r], b[r], (j + 1) / n)), y = max(W.h(...p), W.h(...q)) - o.y, dx = q[0] - p[0], dz = q[1] - p[1], w = hypot(dx, dz); k.push((p[0] + q[0]) / 2 - o.x, y, (p[1] + q[1]) / 2 - o.z, atan2(-dz, dx)); k.s('tin', (j + i) % 6 === 0 ? 0xe4e6e2 : col).box(-w / 2, w / 2, -.7, 2.5, -.04, .04, 'b'); if (near) k.s('metal', 0x8f9496).box(-w / 2 - .04, -w / 2 + .04, -.7, 2.62, -.08, .08); k.pop(); } } };
function* site33(k, near) {
  const o = S33; hoard(k, [...SITE33, SITE33[0]], o, near); yield; const p = (x, z, f, a = .13) => { const y = W.h(x, z) - o.y; k.push(x - o.x, y, z - o.z, a); f(); k.pop(); };
  p(-3118, -1899, () => { k.s('tin', 0xe8e6de).box(-3, 3, .2, 2.8, -1.2, 1.2, ''); k.s('tin', 0x3c74a6).box(-3, 3, 2.8, 5.4, -1.2, 1.2, 'b'); if (near) { k.s('glass', 0x46505a); for (const y of [1.1, 3.7]) for (const x of [-1.8, 1.2]) k.box(x - .5, x + .5, y, y + 1, 1.2, 1.24, 'k'); k.s('metal', 0x54585a); for (let i = 0; i < 10; i++) k.box(3.1, 4, .28 * i, .28 * i + .06, -1.2 + i * .24, -.95 + i * .24, ''); } });
  p(-3098, -1893, () => k.s('gravel', 0x9a8468).lathe(0, 0, [[5.2, -.6], [4, 1], [2.2, 2.2], [0, 2.7]], near ? 16 : 8, { soft: 1 })); p(-3088, -1896, () => k.s('gravel', 0x8d7a60).lathe(0, 0, [[3.6, -.6], [2.4, .9], [0, 1.6]], near ? 14 : 7, { soft: 1 }));
  p(-3072, -1884, () => { for (let i = 0; i < 4; i++) k.s('concrete', 0xaaa79f).box(-1.6, 1.6, i * .62, i * .62 + .5, -.6 + (i % 2) * .1, .6 + (i % 2) * .1, ''); });
  // an excavator at work
  p(-3084, -1885, () => { k.s('metal', 0x34363a).box(-1.7, 1.7, 0, .75, -1.25, -.65, 'b').box(-1.7, 1.7, 0, .75, .65, 1.25, 'b'); k.s('paint', 0xe0a81f).box(-1.5, 1.2, .9, 1.9, -1.15, 1.15, '').box(-.1, 1.1, 1.9, 2.9, .1, 1.1, 'b'); k.s('paint', 0xd59d18).bar([1, 1.6, -.3], [3.6, 3.9, -.3], .38).bar([3.6, 3.9, -.3], [5.5, 1.6, -.3], .3); k.s('metal', 0x4a4a48).box(5.1, 5.9, .7, 1.6, -.75, .15, ''); k.s('glass', 0x46505a).box(.98, 1.12, 2, 2.75, .2, 1, ''); }, .7); yield;
}
function* rotunda(k, near) {
  const o = RND, R = 9.9, n = near ? 40 : 18, m = 14, g = W.h(o.x, o.z) - o.y; k.push(0, g, 0);
  for (let f = 0; f <= 3; f++) k.s('concrete', 0xb4b1a9).lathe(0, 0, [[0, f * 3.7 - .32], [R + .5, f * 3.7 - .32], [R + .5, f * 3.7], [0, f * 3.7]].slice(f ? 0 : 1), n);
  k.s('concrete', 0xa3a098); for (let i = 0; i < m; i++) { const a = i / m * 2 * PI; for (let f = 0; f < 3; f++) k.cyl(sin(a) * (R - .4), cos(a) * (R - .4), f * 3.7, f * 3.7 + 3.4, .26, .26, near ? 8 : 4, false); }
  k.cyl(0, 0, 0, 13.4, 3, 3, near ? 20 : 8); yield;     // the core
  if (near) { k.s('metal', 0xc3a13a); for (let f = 1; f <= 3; f++) for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI, b = (i + 1) / 28 * 2 * PI, y = f * 3.7; k.bar([sin(a) * R, y + 1, cos(a) * R], [sin(b) * R, y + 1, cos(b) * R], .05).bar([sin(a) * R, y, cos(a) * R], [sin(a) * R, y + 1, cos(a) * R], .04); } k.s('metal', 0x7a4a34); for (let i = 0; i < m; i++) { const a = i / m * 2 * PI; for (const d of [-.1, .1]) k.box(sin(a + d * .1) * (R - .4) - .02, sin(a + d * .1) * (R - .4) + .02, 11.1, 12.1, cos(a + d * .1) * (R - .4) - .02, cos(a + d * .1) * (R - .4) + .02, 'b'); } }
  // brick going up between the lower columns, scaffold on the street side
  k.s('brick', 0xb98f72); for (let i = 0; i < m; i++) { if (i % 5 === 3) continue; const a = i / m * 2 * PI + .06, b = (i + 1) / m * 2 * PI - .06, h = i % 3 ? 2.2 : 3.3, p = [sin(a) * (R - .4), cos(a) * (R - .4)], q = [sin(b) * (R - .4), cos(b) * (R - .4)]; for (const f of i % 2 ? [0] : [0, 1]) { k.q([p[0], f * 3.7, p[1]], [q[0], f * 3.7, q[1]], [q[0], f * 3.7 + h, q[1]], [p[0], f * 3.7 + h, p[1]], [sin(a), 0, cos(a)]).q([p[0], f * 3.7, p[1]], [q[0], f * 3.7, q[1]], [q[0], f * 3.7 + h, q[1]], [p[0], f * 3.7 + h, p[1]], [-sin(a), 0, -cos(a)]); } } k.pop(); yield;
  hoard(k, DIRT, o, near, 0x3d6f8f);
}
const S33 = { x: -3092, z: -1893, r: 52, show: 300 }, RND = { x: ROUND[0], z: ROUND[1], r: 60, show: 300 };

export const ids = ['w8chav1'];
export let yard = 0;
export const clear = cleared([...HOUSES.map(h => [h.at[0], h.at[1], .6]), [-3088.8, -1889.9, .6], [ROUND[0], ROUND[1], 2]], () => {
  // the ground: bare earth inside the hoardings, grass and trees on the scrap of park beside no. 29
  const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; }; lay(4, SITE33); lawn([[-3035.7, -1887.3], [-3037.6, -1873], [-3014, -1869.5], [-3012, -1884]]);
  fell((x, z) => within(SITE33, x, z) || hypot(x - ROUND[0], z - ROUND[1]) < 12.5, [[-3092, -1893, 55], [...ROUND, 14]]);
  // no green stripes across the avenue: the map's short cycle crossings are not painted in the street
  for (const E of W.tileEdges) for (let i = E.length - 1; i >= 0; i--) { const e = E[i], x = e.P[0], z = e.P[1]; if (e.c === 10 && e.L < 60 && x > -2800 && x < -2030 && z < -1715 && z > -1830) E.splice(i, 1); }
  // the planes are of different ages: every third one is an old, tall tree
  { const t = W.t; for (let i = 0; i < t.n; i++) if (t.k[i] === 3 && t.x[i] > -3130 && t.x[i] < -2130 && t.z[i] < -1690 && t.z[i] > -1880) t.k[i] = hash(t.x[i]) < .4 ? 64 : hash(t.x[i]) < .6 ? 65 : 3; }
  // cedars and pines before Ilia University A, no. 7 and TSU 5 stand behind the planes (photographs); different ages
  const L = [[-2518, -1727], [-2529, -1730], [-2551, -1736.5], [-2563, -1739], [-2571, -1741.5], [-2206, -1767], [-2214, -1764], [-2225, -1759.5], [-2236, -1756], [-2659, -1755], [-2672, -1758], [-2686, -1761], [-2697, -1763.5], [-3031, -1882], [-3024, -1879], [-3018, -1877], [-3028, -1875]];
  trees(L.filter(p => free(...p, 1) && !inHouse(...p)).map((p, i) => [...p, [43, 44, 75, 45, 43][i % 5]]));
  // the yards behind the houses are full of trees (seen over the roofs in every photograph; where each one stands is a guess)
  const Y = []; for (let x = -3110; x < -2140; x += 11) for (let z = -1900; z < -1640; z += 11) { const q = hash(x * .37 + z * .91), a = x + q * 8, b = z + hash(z * .53 + x * .17) * 8; if (hash(x + z * 3.1) > .5 || within(SITE33, a, b) || hypot(a - ROUND[0], b - ROUND[1]) < 60 || !free(a, b, 2.6)) continue; if ([[0, 0], [3.4, 0], [-3.4, 0], [0, 3.4], [0, -3.4]].some(d => inHouse(a + d[0], b + d[1]) || HOUSES.some(h => within(h.O, a + d[0], b + d[1])))) continue; const t = W.t, i = floor((b - W.Z0) / 200) * W.TX + floor((a - W.X0) / 200); let c = false; for (let j = W.tFirst[i]; j < W.tFirst[i + 1]; j++) if (hypot(t.x[j] - a, t.z[j] - b) < 6.5) c = true; if (!c) Y.push([a, b, [34, 35, 36, 45, 39, 34][floor(q * 6)]]); }
  trees(Y); yard = Y.length;
});
// zero of a house: the highest pavement along the walls that stand on a street
const tin = h => [0x8d8f8e, 0x86594a, 0x7c6e66, 0x77857f][floor(hash(h.x) * 4)];     // guessed
const zero = h => { const P = area(h.O) > 0 ? h.O : [...h.O].reverse(); let y = -1e9; P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 9) return; const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; if ([7, 13, 20].every(d => road((a[0] + b[0]) / 2 + nx * d, (a[1] + b[1]) / 2 + nz * d))) return; for (const t of [.05, .5, .95]) y = max(y, W.h(mix(a[0], b[0], t) + nx, mix(a[1], b[1], t) + nz)); }); return (y > 0 ? y : max(...h.O.map(p => W.h(...p)))) + .1; };
let SPOTS = [];
export function build(ctx) {
  const { group, tex, solids, place } = ctx; SPOTS = []; SITE33.splice(0, 99, ...beside([...SITE33, SITE33[0]]).slice(0, -1));
  const shut = P => P.forEach((a, i) => stopWall(solids, a, P[(i + 1) % P.length], .35));
  for (const h of HOUSES) { const X = h.O.map(p => p[0]), Z = h.O.map(p => p[1]); h.x = (min(...X) + max(...X)) / 2; h.z = (min(...Z) + max(...Z)) / 2; h.y = zero(h); const s = new Spot({ x: h.x, y: h.y, z: h.z, r: hypot(max(...X) - h.x, max(...Z) - h.z) * .8, show: 170, make: (k, near) => house(k, h, near) }, tex); group.add(s); h.spot = s; shut(h.O); }
  for (const h of HOUSES) for (const q of h.sg) row(q[0]); board(); for (const h of HOUSES) { h.s = h.sg.length ? new T.Mesh(signMesh(h.sg), sheet) : null; if (h.s) { h.spot.add(h.s); h.s.updateMatrixWorld(true); } SPOTS.push(h); }
  for (const [o, f] of [[S33, site33], [RND, rotunda]]) { o.y = W.h(o.x, o.z); group.add(new Spot({ ...o, make: f }, tex)); } shut(SITE33); solids.push([...ROUND, 10.2]); for (let i = 1; i < DIRT.length; i++) stopWall(solids, DIRT[i - 1], DIRT[i], .2);
  place('w8chav1', -2383, -1740, W.h(-2383, -1740));
}
export function update(t, eye) { if (sheet) sheet.emissiveIntensity = shared.uNight.value * .8; if (eye) for (const h of SPOTS) if (h.s) h.s.visible = hypot(eye.x - h.x, eye.z - h.z, max(0, eye.y - h.y - 40)) < 230; }
