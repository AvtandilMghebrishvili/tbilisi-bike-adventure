// The square by Vake Park where Tamarashvili Avenue leaves Chavchavadze Avenue: the green triangle with its round basin and paved walks, the three stairs of the underpass,
// the SPAR shop in the white corner house, the screen on the roof of the tan house, and the yard of the tall white house that rises behind its fence.
// Plan: OpenStreetMap (ODbL). Looks: own reading of street photographs; the picture on the screen is our own. The heights of the street itself: RELIEF in world.js. Notes: notes/w9vake.md
import * as T from '../../lib/three.module.js';
import { W, wells } from '../world.js';
import { shared } from '../sky.js';
import { restand } from '../stand.js';
import { wall as stopWall } from '../solids.js';
import { cleared, trees, lawn, level, bench, lamp, Spot } from './stadium.js';
import { others, stand, exitSign } from './metro.js';
import { fell } from './oldchurches.js';

const { hypot, sin, cos, PI, max, min, atan2 } = Math, soft = t => (t = max(0, min(1, t)), t * t * (3 - 2 * t));
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; };
const strip = (L, w) => { const a = [], b = []; L.forEach((p, i) => { const q = L[max(0, i - 1)], r = L[min(L.length - 1, i + 1)], l = hypot(r[0] - q[0], r[1] - q[1]) || 1, nx = -(r[1] - q[1]) / l * w / 2, nz = (r[0] - q[0]) / l * w / 2; a.push([p[0] + nx, p[1] + nz]); b.push([p[0] - nx, p[1] - nz]); }); return [...a, ...b.reverse()]; };
const disc = (x, z, r, n = 28) => Array.from({ length: n }, (_, i) => [x + sin(i / n * 2 * PI) * r, z + cos(i / n * 2 * PI) * r]);

// ---------- the plan
const TRI = [[-4068, -2058], [-4142, -2087], [-4146, -2086.4], [-4166.4, -2094.6], [-4166.6, -2087], [-4168, -2075], [-4171, -2064], [-4174.5, -2058.4], [-4134, -2058]], F = [-4154, -2076], R = 6.6;
const ALL = [[-4207, -2049.4], [-4024, -2049.4], [-4024, -2056], [-4079, -2077], [-4137, -2101], [-4190, -2121], [-4177, -2104], [-4176, -2070], [-4184, -2062], [-4207, -2056]];
const WALKS = [[[-4170, -2064.6], [-4152, -2064.4], [-4135, -2063.4], [-4101, -2062.6], [-4087, -2061.2]], [[-4089, -2063.4], [-4096, -2066.6], [-4116, -2074], [-4143, -2084.2], [-4161, -2089], [-4166, -2090.6]], [[-4134, -2058], [-4135, -2064], [-4138, -2077], [-4142.4, -2086]], [[-4161, -2089], [-4163, -2077], [-4167.6, -2066]]];
const CROSS = [[-4134, -2054], [-4133, -2045], [-4137, -2099], [-4140, -2091], [-4175, -2069], [-4171, -2091], [-4075, -2085]], near0 = (x, z) => x > -4215 && x < -4050 && z > -2130 && z < -2035;
{ const z0 = W.noZebra; W.noZebra = (x, z) => near0(x, z) && !CROSS.some(c => hypot(c[0] - x, c[1] - z) < 13) || z0?.(x, z); }
// Trees: both long sides, the ring round the basin, and a few in the lawn. [x, z, species + 32]
const ROWS = [];
for (let x = -4166; x < -4098; x += 8.5) if (abs(x + 4134) > 3.4) ROWS.push([x, -2060.4 - .4 * sin(x), 32]);
for (let u = .1; u < 1; u += .125) ROWS.push([-4097 - 41 * u, -2069.2 - 15.6 * u + 3.4, 33]);
for (const q of [.5, 1.7, 2.9, 4.1, 5.4]) ROWS.push([F[0] + sin(q) * 10.4, F[1] + cos(q) * 10.4, 34]);
function abs(v) { return Math.abs(v); }
// The yard of the tall white house: up to its floor inside the fence, a grass bank down to the slip road and the way out
const YARD = [[-4428, -2169.6], [-4430, -2190], [-4428.6, -2194.6], [-4412, -2193.2], [-4394.8, -2190.2], [-4372, -2186.6], [-4372, -2166], [-4428, -2166]], BANK = [[-4430.4, -2169.6], [-4432.4, -2190], [-4431, -2202], [-4412, -2202], [-4390, -2196], [-4368, -2190], [-4366, -2178], [-4384, -2178], [-4388, -2190], [-4418, -2190], [-4421, -2169.6]];
export const ids = ['w9vake'];
export const clear = cleared([], () => {
  { const L = wells(); for (let i = L.length; i--;) if (near0(L[i].x, L[i].z)) L.splice(i, 1); } // the plain stairs of the open map stood in the road and across the pavement
  level(-4400, -2184, 34, (x, z, h) => { const w = soft((x + 4430) / 9) * soft((-4362 - x) / 14) * soft((-2160 - z) / 12) * soft((z + 2200) / 11); return h + (max(h, 494.7) - h) * w; });
  level(F[0], F[1], 11, (x, z, h) => h + (W.h(F[0], F[1]) - h) * .55);
  restand(W, -4445, -2210, -4360, -2150);
  lay(1, BANK);
  lay(9, ALL); lay(1, TRI); for (const L of WALKS) lay(3, strip(L, 2.3)); lay(3, disc(F[0], F[1], R + 2.6));
  fell((x, z) => inside(ALL, x, z) || inside(TRI, x, z) || STAIRS.some(s => { const l = hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), t = max(0, min(1, ((x - s[0][0]) * (s[1][0] - s[0][0]) + (z - s[0][1]) * (s[1][1] - s[0][1])) / l / l)); return hypot(x - s[0][0] - (s[1][0] - s[0][0]) * t, z - s[0][1] - (s[1][1] - s[0][1]) * t) < 3.4; }), [[-4120, -2080, 100]]);
  trees(ROWS.filter(p => inside(TRI, p[0], p[1])));
});

// ---------- the stairs, and what stands on the triangle
const STAIRS = [[[-4173.6, -2124.3], [-4163.9, -2118.9]], [[-4185.6, -2066], [-4181, -2075.6]], [[-4182, -2100], [-4180, -2090]]];
const basin = (k, near) => { // its rim is level; the wall shows more on the lower side
  const n = near ? 40 : 20; k.s('ashlar', 0xc3bcae).lathe(0, 0, [[R + .25, -1.6], [R + .25, .72], [R + .3, .72], [R + .3, .86], [R - .35, .86], [R - .35, .1]], n); k.s('glass', 0x2f6b74); k.r = .2; k.lathe(0, 0, [[R - .3, .6], [0, .6]], n);
  k.s('ashlar', 0xb4ad9f).cyl(0, 0, -.2, .8, 1.5, 1.3, near ? 16 : 8); k.s('metal', 0x7f8a86); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.bar([sin(a) * .9, .8, cos(a) * .9], [sin(a + 2.3) * .5, 4.4, cos(a + 2.3) * .5], .16); } if (near) k.lathe(0, 0, [[.55, 4.2], [.7, 4.35], [.55, 4.5]], 14); };
const post = (k, near) => { k.s('metal', 0x23282a).cyl(0, 0, -.2, .5, .12, .1, 8).cyl(0, 0, .5, 3.7, .055, .045, 6); k.s('lamp', 0xfff0d2); k.r = .8; k.lathe(0, 0, [[.1, 3.7], [.2, 3.9], [.2, 4.1], [0, 4.25]], near ? 10 : 6); };
const SQ = { x: -4150, z: -2085, r: 70, show: 240, f: s => {
  for (const [a, b] of STAIRS) { s.pit(a, b, 2.6, { col: 0xb3aea2, layer: 'ashlar', L: 11 }); const l = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; s.try(a[0] - dx * .6 - dz * 2.4, a[1] - dz * .6 + dx * 2.4, atan2(dx, dz), k => exitSign(k), .3); }
  s.put(F[0], F[1], 0, basin, R + .3);
  for (const [x, z, a] of [[-4110, -2070.6, 2.75], [-4099, -2066.2, 2.75], [-4124, -2066.2, 0], [-4132, -2075.6, 1.3], [-4147, -2066.4, PI], [-4113, -2064.8, PI]]) s.put(x, z, a, k => bench(k, 0, 0, 0, 0), .6);
  for (const [x, z] of [[-4092, -2064.6], [-4106, -2068.4], [-4120, -2073.4], [-4133, -2066], [-4148, -2083.4], [-4163.4, -2067.4], [-4164, -2084], [-4120, -2064.6]]) s.put(x, z, 0, post, .2);
} };
others.push(SQ);

// ---------- the shop and the screen
const FONT = '"Borbali Sans","Noto Sans Georgian","DejaVu Sans",sans-serif', GREEN = '#0c7a43';
let signM, ledM;
function sheets() {
  if (signM) return; const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => { g.fillStyle = GREEN; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 76px ${FONT}`; g.fillText('სპარი', 300, 68); g.fillText('SPAR', 724, 68); t.needsUpdate = true; }; draw(); document.fonts?.load?.('700 76px "Borbali Sans"', 'ა').then(draw, () => { });
  signM = new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: .5 });
  const d = document.createElement('canvas'); d.width = 1024; d.height = 512; const q = d.getContext('2d'), u = new T.CanvasTexture(d); u.colorSpace = T.SRGBColorSpace; u.anisotropy = 8;
  const hill = (col, y, a, f, s) => { q.fillStyle = col; q.beginPath(); q.moveTo(0, 512); for (let x = 0; x <= 1024; x += 16) q.lineTo(x, y - a * (sin(x * f + s) + .4 * sin(x * f * 2.7 + s * 3))); q.lineTo(1024, 512); q.fill(); };
  const paint = () => { const s = q.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#25347c'); s.addColorStop(.5, '#e0567a'); s.addColorStop(.8, '#ffb45e'); q.fillStyle = s; q.fillRect(0, 0, 1024, 512); q.fillStyle = '#ffe9a8'; q.beginPath(); q.arc(740, 250, 84, 0, 7); q.fill();
    hill('#7b3f7a', 330, 46, .008, 1); hill('#46336f', 390, 30, .012, 3); hill('#1d2450', 452, 14, .009, 5);
    q.strokeStyle = '#ffffff'; q.lineWidth = 9; q.lineCap = 'round'; const w = (x, y, r) => { q.beginPath(); q.arc(x, y, r, 0, 7); q.stroke(); }, l = (...P) => { q.beginPath(); P.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.stroke(); }; w(640, 408, 46); w(778, 408, 46); l([640, 408], [676, 340], [752, 340], [706, 408], [640, 408]); l([706, 408], [668, 322]); l([778, 408], [746, 316], [770, 306]); l([652, 320], [686, 320]);
    q.fillStyle = '#fff'; q.textAlign = 'left'; q.textBaseline = 'middle'; q.font = `700 92px ${FONT}`; q.fillText('ვაკე', 64, 120); q.font = `700 50px ${FONT}`; q.fillText('იარე ველოსიპედით', 64, 210, 520); u.needsUpdate = true; };
  paint(); document.fonts?.load?.('700 92px "Borbali Sans"', 'ა').then(paint, () => { });
  ledM = new T.MeshStandardMaterial({ color: 0x555555, map: u, emissiveMap: u, emissive: 0xffffff, emissiveIntensity: .55, roughness: .6 });
}
// A front along one wall: a = left end, b = right end seen from the street; floor at the higher end, a plinth below it
const A = [-4175.4, -2126], B = [-4167.6, -2140.4], CC = [-4186.4, -2132.1], HT = 3.1;
const shop = function* (k, near) {
  for (const [p, q, door] of FR) {
    const l = hypot(q[0] - p[0], q[1] - p[1]), a = atan2(-(q[1] - p[1]), q[0] - p[0]), n = Math.round(l / 2.3), w = l / n; k.push(p[0] - SH.x, 0, p[1] - SH.z, a);
    k.s('ashlar', 0x6f6d68).box(0, l, -2.4, .35, -.1, .22, 'bk'); k.s('paint', 0x0c7a43).box(0, l, HT, HT + .95, -.1, .42, 'k'); k.s('paint', 0xf2f3ef).box(0, l, HT + .95, HT + 1.05, -.1, .48, 'k');
    for (let i = 0; i < n; i++) { const d = i === door; k.s('glass', 0x46505a); k.r = .9 + i * .007; k.q([i * w, d ? .02 : .35, .12], [i * w + w, d ? .02 : .35, .12], [i * w + w, HT, .12], [i * w, HT, .12]); if (near) { k.s('paint', d ? 0x0c7a43 : 0xdfe2df).box(i * w, i * w + .09, 0, HT, .1, .2, 'bk').box(i * w + w - .09, i * w + w, 0, HT, .1, .2, 'bk'); if (d) k.box(i * w + w / 2 - .04, i * w + w / 2 + .04, 0, HT - .6, .1, .2, 'bk').box(i * w, i * w + w, HT - .65, HT - .55, .1, .2, 'k'); }
      if (d) { k.s('concrete', 0xaaa69b); for (let j = 0; j < 9; j++) k.box(i * w - .3, i * w + w + .3, -.17 * (j + 1) - .3, -.17 * j, .2, 1.1 + .32 * j, 'bk'); } }
    k.pop(); yield;
  }
};
const SH = { x: -4172, z: -2132, y: 0, a: 0, r: 14, show: 200, make: shop }, FR = [[A, B, 1], [CC, A, -1]];
const board = (p, q, y, w, h, off, m) => { const l = hypot(q[0] - p[0], q[1] - p[1]), g = new T.Mesh(new T.PlaneGeometry(w, h), m), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l; g.position.set((p[0] + q[0]) / 2 - dz * off, y, (p[1] + q[1]) / 2 + dx * off); g.rotation.y = atan2(-dz, dx); return g; };
const LW = 13, LH = 6.5, LED = { x: -4195.6, z: -2085.8, y: 0, a: atan2(36.5, 7.5), r: 10, show: 420, make: function* (k, near) { // steel frame on the flat roof, looking over the square
  k.s('metal', 0x33383b).box(-LW / 2 - .2, LW / 2 + .2, 1.7, 1.7 + LH + .4, -.45, .04, ''); for (const x of [-5.4, -1.8, 1.8, 5.4]) { k.s('metal', 0x565d60).bar([x, -.6, -.3], [x, 1.9, -.3], .2).bar([x, -.6, -3.4], [x, 6.4, -.5], .16); if (near) k.bar([x, 2, -.4], [x, .2, -3], .1); } if (near) for (const y of [.5, 1.3]) k.bar([-5.6, y, -.3], [5.6, y, -.3], .09); yield; } };
export function build(ctx) {
  const { group, tex, solids } = ctx; sheets(); stand(SQ, ctx);
  const hs = FR.flatMap(f => f.slice(0, 2)).map(p => W.h(p[0], p[1])); SH.y = max(...hs) + .12; group.add(new Spot(SH, tex)); for (const [p, q] of FR) stopWall(solids, p, q, .4);
  for (const [p, q] of FR) { const l = hypot(q[0] - p[0], q[1] - p[1]), w = min(7.4, l * .8), m = board(p, q, SH.y + HT + .475, w, .9, .435, signM); m.name = 'names'; group.add(m); }
  const b = W.at?.[94281] ?? 94281 /* houses are numbered anew after clear() */, y = W.b.y[b] + W.b.h[b]; LED.y = y; group.add(new Spot(LED, tex)); const s = new T.Mesh(new T.PlaneGeometry(LW, LH), ledM); s.position.set(LED.x + sin(LED.a) * .07, y + 1.9 + LH / 2, LED.z + cos(LED.a) * .07); s.rotation.y = LED.a; s.name = 'led'; group.add(s);
}
export function update() { if (!signM) return; const n = shared.uNight.value; signM.emissiveIntensity = n * .9; ledM.emissiveIntensity = .5 + n * .7; }
