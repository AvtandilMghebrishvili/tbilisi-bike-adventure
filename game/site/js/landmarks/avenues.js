// Vazha-Pshavela Avenue and Nutsubidze Street from end to end: the real names over the shops, and the trees moved out of the carriageway where lanes.js gives it its real width.
// Names, places and lanes: OpenStreetMap (ODbL). Look: own reading of street photographs. Notes: notes/y-nuts.md
import * as T from '../../lib/three.module.js';
import { W, along, nearest } from '../world.js';
import { shared } from '../sky.js';
import { cleared } from './stadium.js';
import { fell } from './oldchurches.js';
import NAMES1 from './avenames.js';
import CHAV2 from './w8chav2names.js';
const NAMES = [...NAMES1, ...CHAV2]; // each part has its own sheet of letters, made when its first front comes near

export const ids = ['avenues'];
const AVE = /^(Vazha-Pshavela Avenue|Shalva Nutsubidze Street)$/, mine = e => e.n && e.c < 9 && !e.tu && AVE.test(W.names[e.n - 1][1]);
export const near = (x, z) => x < -2690 && x > -7060 && z < -3180 && z > -4140; // the two streets and what stands along them
W.noMosaic = i => near(W.b.x[i], W.b.z[i]); // no invented mosaics on the gables here (detail/soviet.js)
W.noKiosk = mine; // the blue bread kiosks were invented; the photographs show none
export const clear = cleared([], () => {
  // rows that stood on the old, narrower edge go back to where the new one is; what then stands in another street, in a house or on top of another tree goes
  const t = W.t, bad = new Set(), o = [0, 0, 0, 0], E = W.edges.filter(mine), taken = new Set(), key = (x, z) => Math.round(x / 3) + ',' + Math.round(z / 3);
  const house = (x, z) => { const i = Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200), B = W.b; for (let b = W.bFirst[i]; b < W.bFirst[i + 1]; b++) { if (B.kind[b] === 8) continue; const c = Math.cos(B.a[b]), s = Math.sin(B.a[b]), u = x - B.x[b], v = z - B.z[b]; if (Math.abs(u * c + v * s) < B.w[b] / 2 + 1 && Math.abs(v * c - u * s) < B.d[b] / 2 + 1) return true; } return false; };
  for (let i = 0; i < t.n; i++) {
    const x = t.x[i], z = t.z[i]; if (!near(x, z)) continue; const r = nearest(x, z, 14, mine); if (!r) continue; const need = r.e.w / 2 + 1.5; if (r.d > need - .7) continue;
    const X = r.x - r.dz * r.side * need, Z = r.z + r.dx * r.side * need, q = nearest(X, Z, 12, e => !e.tu && e.c < 9), k = key(X, Z);
    if (r.d < 1.5 || q && q.d < q.e.w / 2 + .8 || taken.has(k) || house(X, Z)) { bad.add(x * 8192 + z); continue; } taken.add(k); t.x[i] = X; t.z[i] = Z;
  }
  fell((x, z) => bad.has(x * 8192 + z)); W.aveTrees = [taken.size, bad.size];
});

// ---------- names: one sheet, a board over the front the map puts the shop in
const CW = 512, CH = 48, COLS = 4, SETS = [NAMES1, CHAV2].map(L => { const LIST = [...new Set(L.map(n => n[2]))]; return { LIST, AT: new Map(LIST.map((n, i) => [n, i])), ROWS: Math.ceil(LIST.length / COLS), sheet: null }; }), G = [['#f2f1ec', '#1d2326'], ['#1f2427', '#f1efe8'], ['#24476f', '#ffffff'], ['#8c2f2b', '#fff6e6'], ['#2f5a45', '#ffffff'], ['#e9e2d2', '#7a2f24'], ['#5d3a55', '#ffffff'], ['#c9702c', '#ffffff']];
const OWN = [[/სპარი|ჯპს|ლიბრე|ფარმადეპო/, '#0c7a43', '#ffffff'], [/ნიკორა|ლიბერთი|მაკდონ|ვორტმანი|დომინო/, '#c3262a', '#ffffff'], [/საქართველოს ბანკი|Bank of Georgia|ორი ნაბიჯი|დანკინ/, '#e8661f', '#ffffff'], [/თიბისი|სელფი/, '#13a0dc', '#ffffff'], [/კარფური|ბაზისბანკი|პსპ/, '#1c4e9c', '#ffffff'], [/ავერსი/, '#f4f3ee', '#1d5fa8'], [/სმარტი/, '#f4f3ee', '#d3231d']];
const hash = s => { let h = 7; for (const c of s) h = h * 31 + c.charCodeAt(0) >>> 0; return h; };
function type(o) {
  const { LIST, ROWS } = o; if (o.sheet) return o.sheet; const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * ROWS; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => { g.textAlign = 'center'; g.textBaseline = 'middle'; LIST.forEach((n, i) => { const x = i % COLS * CW, y = (i / COLS | 0) * CH, o = OWN.find(o => o[0].test(n)), [bg, fg] = o ? o.slice(1) : G[hash(n) % G.length]; g.fillStyle = bg; g.fillRect(x, y, CW, CH); g.fillStyle = fg; g.font = '700 32px "Borbali Sans","Noto Sans Georgian","DejaVu Sans",sans-serif'; g.fillText(n, x + CW / 2, y + CH / 2 + 2, CW - 60); }); t.needsUpdate = true; };
  draw(); document.fonts?.load?.('700 32px "Borbali Sans"', 'ა').then(draw, () => { }); return o.sheet = new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: .5 });
}
// detail/shops.js asks here when it has the fronts of a tile: each name goes to the nearest front; the invented name there is left out
const left = NAMES.map((n, i) => i), chav = (x, z) => x > -4260 && x < -3080 && z < -1790 && z > -2130, CH_AV = e => e.n && e.c < 9 && !e.tu && W.names[e.n - 1][1] === 'Ilia Chavchavadze Avenue';
W.brand = (id, bays) => {
  const x0 = W.X0 + id % W.TX * 200, z0 = W.Z0 + Math.floor(id / W.TX) * 200; const c2 = [[100, 100], [0, 0], [200, 200], [200, 0], [0, 200]].some(q => chav(x0 + q[0], z0 + q[1])); if (!c2 && !near(x0 + 100, z0 + 100) && !near(x0, z0) && !near(x0 + 200, z0 + 200)) return; const P = [];
  for (const i of left) { const [x, z] = NAMES[i]; if (x < x0 - 25 || x > x0 + 225 || z < z0 - 25 || z > z0 + 225) continue; bays.forEach((b, j) => { if (b.door || b.terr) return; const u = (x - b.x) * b.nz - (z - b.z) * b.nx, d = (x - b.x) * b.nx + (z - b.z) * b.nz; if (d > 6 || d < -22) return; const c = Math.max(0, Math.abs(u) - b.w / 2) + Math.abs(d) * .25; if (c < 9) P.push([c, i, j]); }); }
  P.sort((a, b) => a[0] - b[0]); const done = new Set(); for (const [, i, j] of P) if (!done.has(i) && !bays[j].br) { done.add(i); const b = bays[j]; b.br = NAMES[i][2]; b.t = NAMES[i][3]; b.c = false; b.pier = b.pier || null; }
  for (const b of bays) if (b.br === undefined && !b.door && !b.terr && b.t && (c2 ? chav(b.x, b.z) && nearest(b.x, b.z, 40, CH_AV) : nearest(b.x, b.z, 34, mine))) b.br = ''; // a shop the map has no name for keeps a board without one
};
W.brandPut = (group, bays) => {
  const L = bays.filter(b => b.br && b.HH); if (!L.length) return; const o = SETS[+chav(L[0].x, L[0].z)], { AT, ROWS } = o, m = type(o), P = [], N = [], U = [], I = [], cx = L[0].x, cy = L[0].fl, cz = L[0].z;
  for (const b of L) { const i = AT.get(b.br), w = Math.min(b.w + .06, 7.4), h = .7, y1 = b.fl + b.HH - .02 - cy, y0 = y1 - h, tx = b.nz, tz = -b.nx, x = b.x - cx, z = b.z - cz, u0 = i % COLS / COLS, v1 = 1 - (i / COLS | 0) / ROWS, q = (a, y, d) => P.push(x + tx * a + b.nx * d, y, z + tz * a + b.nz * d), k = Math.min(1, w / h / (CW / CH)), e = .004, D = .53;
    const face = (n, uv) => { const s = P.length / 3 - 4; for (let j = 0; j < 4; j++) { N.push(...n); U.push(...uv[j]); } I.push(s, s + 1, s + 2, s, s + 2, s + 3); }, c = [u0 + e, v1 - .2 / ROWS], flat = [c, c, c, c], a = u0 + (1 - k) / 2 / COLS + e * .2, z1 = u0 + (1 + k) / 2 / COLS - e * .2;
    q(-w / 2, y0, D); q(w / 2, y0, D); q(w / 2, y1, D); q(-w / 2, y1, D); face([b.nx, 0, b.nz], [[a, v1 - .97 / ROWS], [z1, v1 - .97 / ROWS], [z1, v1 - .03 / ROWS], [a, v1 - .03 / ROWS]]);
    q(-w / 2, y1, D); q(w / 2, y1, D); q(w / 2, y1, 0); q(-w / 2, y1, 0); face([0, 1, 0], flat); q(-w / 2, y0, 0); q(w / 2, y0, 0); q(w / 2, y0, D); q(-w / 2, y0, D); face([0, -1, 0], flat);
    q(w / 2, y0, D); q(w / 2, y0, 0); q(w / 2, y1, 0); q(w / 2, y1, D); face([tx, 0, tz], flat); q(-w / 2, y0, 0); q(-w / 2, y0, D); q(-w / 2, y1, D); q(-w / 2, y1, 0); face([-tx, 0, -tz], flat); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); const w = new T.Mesh(g, m); w.position.set(cx, cy, cz); w.receiveShadow = true; w.name = 'names'; w.userData.near = 260; w.userData.rings = 0; group.add(w); W.brands = (W.brands || 0) + L.length;
};
export function build() { }
export function update() { for (const o of SETS) if (o.sheet) o.sheet.emissiveIntensity = shared.uNight.value * .8; }
