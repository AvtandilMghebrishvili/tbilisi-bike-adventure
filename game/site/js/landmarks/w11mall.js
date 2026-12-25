// City Mall Saburtalo and the crossroads beside it: the mall with its fins, roof beam and City Tower, the screens that change slowly, the drive with barriers and hoarding,
// the row of shops on Kavtaradze Street (Samsung, Elit, Alta), the petrol station on the point, and the junction as one open sheet of asphalt.
// Plan: OpenStreetMap (ODbL). Looks: own reading of street photographs of January 2026 (looked at only); every advert is invented. Notes: notes/w11mall.md
import * as T from '../../lib/three.module.js';
import { W } from '../world.js';
import { shared } from '../sky.js';
import { wall as stopWall } from '../solids.js';
import { spot as pool } from '../glow.js';
import { aside, Spot, cleared, lawn, rnd } from './stadium.js';
import { fell } from './oldchurches.js';

const { hypot, min, max, round, atan2, sin, cos, PI, abs, floor } = Math;
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const rim = (P, x, z) => { let d = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ax = P[j][0], az = P[j][1], dx = P[i][0] - ax, dz = P[i][1] - az, t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(x - ax - dx * t, z - az - dz * t)); } return inside(P, x, z) ? -d : d; };
const land = (x, z) => (W.h0 || W.h)(x, z), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const ids = ['w11mall'];

// ================================================================ plan
// The open sheet: its north and south kerbs; on the other sides it runs into the streets
export const SHEET = [[-5226, -3497], [-5209, -3499.3], [-5176, -3503], [-5147, -3506], [-5140, -3506.6], [-5140.5, -3492], [-5144, -3479], [-5141.5, -3451], [-5142, -3440.6], [-5180, -3436.6], [-5188, -3435], [-5192, -3437], [-5193.5, -3455], [-5196, -3470], [-5204, -3483], [-5219, -3489]];
const FRONT = [[-5234.6, -3473.6], [-5391, -3454.9]];                    // on Vazha-Pshavela, left to right as seen from the street
const TWR = [[-5206.2, -3458.4], [-5208.4, -3477.7], [-5234.4, -3474.9], [-5231.9, -3454.6], [-5221.3, -3447.1], [-5211.9, -3448.2]];
const WING = [[-5202.2, -3436], [-5204, -3450], [-5245, -3450], [-5243, -3431.5]];
const NORTH = [[-5391, -3454.9], [-5234.6, -3473.6], [-5232, -3452], [-5245, -3450], [-5243, -3431.5], [-5240.5, -3405], [-5397, -3386]], SOUTH = [[-5397, -3386], [-5240.5, -3405], [-5232, -3322], [-5293, -3314], [-5292, -3305], [-5400, -3292], [-5405, -3337]];
const BLOCK = [[-5391, -3454.9], [-5208.4, -3477.7], [-5206.2, -3458.4], [-5202.2, -3436], [-5243, -3431.5], [-5232, -3322], [-5293, -3314], [-5292, -3305], [-5400, -3292], [-5408, -3340]];
const F0 = [-5196.2, -3399], F1 = [-5190.2, -3347.5], F2 = [-5217.5, -3327], ROW = [F0, F1, F2, [-5220, -3329.5], [-5227.5, -3399]];   // Samsung, Elit, Alta
const HOARD = [[-5196.6, -3400.5], [-5199.6, -3424.4], [-5239, -3419.8]];
const POSTS = [[[-5176, -3449.6], [-5167.5, -3456.2], [-5148, -3472]], [[-5168, -3354.8], [-5155, -3358.2], [-5143, -3362.3]]];
const KERB = [[-5265, -3491.9], [-5226, -3497], [-5209, -3499.3], [-5176, -3503], [-5147, -3506]];                                     // north kerb of Vazha-Pshavela
const ZIG = [[-5198.6, -3441], [-5201.2, -3457], [-5203.4, -3470], [-5222, -3480.6], [-5262, -3474.6], [-5300, -3469.8], [-5340, -3465]];
const SOLAR = [[-5171.2, -3372.8], [-5161.8, -3374.4], [-5160.2, -3364.6], [-5169.6, -3362.9]];                                        // petrol canopy
const near5 = (x, z) => x > -5420 && x < -5080 && z > -3560 && z < -3260;

export const clear = cleared([], () => {
  const B = W.b; for (let i = 0; i < B.n; i++) { const x = B.x[i], z = B.z[i]; if (near5(x, z) && (inside(BLOCK, x, z) || inside(ROW, x, z) || hypot(x + 5171, z + 3373.2) < 3 || x > -5242 && x < -5199 && z > -3478 && z < -3420)) B.kind[i] = 8; }
  W.sheets = [...W.sheets || [], { P: SHEET, box: [-5230, -3510, -5136, -3432] }];
  const on = (x, z, m) => x > -5235 && x < -5130 && z > -3515 && z < -3428 && rim(SHEET, x, z) < m, or = (n, f) => { const o = W[n]; W[n] = (x, z) => f(x, z) || !!o?.(x, z); };
  const built = (x, z) => near5(x, z) && (inside(BLOCK, x, z) || inside(ROW, x, z));
  or('unpainted', (x, z) => on(x, z, 0)); or('noStrip', (x, z) => on(x, z, 5)); or('noZebra', (x, z) => on(x, z, 1.5) && !(z > -3437 || x > -5142)); or('noStop', (x, z) => on(x, z, 2));
  or('metroOff', (x, z) => on(x, z, .3) || built(x, z)); or('noStand', (x, z) => on(x, z, .5) || built(x, z) || inside(SOLAR, x, z) || x > -5204 && x < -5188 && z > -3437 && z < -3398);
  const bare = (x, z) => on(x, z, 1) || built(x, z) || near5(x, z) && (x > -5209 && x < -5196.5 && z > -3480 && z < -3398 || x > -5180 && x < -5158 && z > -3378 && z < -3354);
  fell(bare, [[-5180, -3470, 60], [-5300, -3390, 130], [-5180, -3365, 30]]); or('treeless', bare); or('noFence', (x, z) => on(x, z, 2) || built(x, z) || near5(x, z) && x > -5245 && x < -5185 && z > -3430 && z < -3320);
  const gone = P => { let n = 0; for (let i = 0; i < P.length; i += 2) if (on(P[i], P[i + 1], 3) || near5(P[i], P[i + 1]) && P[i] > -5245 && P[i] < -5185 && P[i + 1] > -3440 && P[i + 1] < -3320) n++; return n * 4 > P.length; }; for (const h of ['fenceSkip', 'lineSkip']) { const o = W[h]; W[h] = P => gone(P) || !!o?.(P); }
  or('noFuel', (x, z) => hypot(x + 5166, z + 3368) < 30);     // the station is built here
  const pt = W.city?.points || {}; for (const n of ['bollard', 'waste_disposal', 'crossing']) if (pt[n]) pt[n] = pt[n].filter(p => !on(p[0], p[1], n === 'crossing' ? -1 : 1));
  for (const [t, q] of W.bays || []) if (q.some(b => near5(b.x, b.z))) W.bays.set(t, q.filter(b => !on(b.x, b.z, 2) && !built(b.x, b.z)));
  const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; }; for (const g of W.ground) if (g.k === 6 && g.box[0] > -5250 && g.box[2] < -5185 && g.box[1] > -3435 && g.box[3] < -3320) g.k = 10;
  lay(3, [[-5209, -3480], [-5207, -3458], [-5204, -3436], [-5197, -3437], [-5196, -3400], [-5189, -3346], [-5184, -3352], [-5190, -3399], [-5191, -3437], [-5195, -3470], [-5206, -3484]]); lay(3, [[-5190, -3348], [-5184, -3350], [-5213, -3321], [-5219, -3327]]); lay(12, [[-5232, -3400], [-5227, -3400], [-5219, -3326], [-5232, -3322], [-5240, -3400]]);
  // cars: nose-in before the grey house, along the posts, at the pumps, on the drive and before the south door
  const L = W.lots ||= []; let s = 51100; const car = (x, z, a, k) => L.push({ x, z, a, s: s++, ...k && { k } });
  for (let i = 0; i < 11; i++) if (i !== 7) car(-5176.5 + i * 2.75, -3440 - i * .29, .107 + .03 * sin(i * 5)); for (let i = 0; i < 6; i++) if (i !== 2) car(-5162.4 + i * 2.25, -3457.6 - i * 1.82, atan2(-.63, -.777));
  car(-5167.6, -3361.2, 1.4); car(-5214, -3426.6, -1.45); car(-5220, -3431.2, 1.69); for (const [x, z] of [[-5250, -3316.6], [-5262, -3315.1], [-5268, -3314.4]]) car(x, z, -1.45); for (let i = 0; i < 4; i++) car(-5229.6 + i * .33, -3372 + i * 6, .1);
});

// ================================================================ pictures: signs with a ground, letters cut out, screens
const FONT = '"Borbali Sans","Noto Sans Georgian","DejaVu Sans",sans-serif', C = {}, LT = {}; let boardM, redM, greenM, ledM, screens, dressed;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return [c.getContext('2d'), t]; };
const word = (g, s, x, y, px, col, w, al = 'center') => { g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.font = `700 ${px}px ${FONT}`; g.fillText(s, x, y, w); };
const gem = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.fill(); };
function boards(g) {
  const cell = (n, x, y, w, h, f) => { C[n] = [x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, fill = (c, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
  const RED = '#c8202b', band = (w, h) => { fill('#eceae4', w, h); g.fillStyle = RED; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * .62); g.lineTo(w, h * .62); g.lineTo(w, h); g.fill(); };
  cell('band', 0, 0, 1024, 100, (w, h) => { band(w, h); for (const x of [250, 760]) { word(g, 'ელიტ', x - 90, 31, 46, RED); word(g, 'ELIT', x + 90, 31, 46, RED); g.fillStyle = RED; gem(g, x, 31, 24); } word(g, 'ელექტრონიქსი   ELECTRONICS', 505, 81, 22, '#fff'); });
  cell('ee', 0, 100, 512, 100, (w, h) => { band(w, h); g.fillStyle = RED; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .6, 0); g.quadraticCurveTo(w * .72, 0, w * .82, h * .62); g.lineTo(0, h * .62); g.fill(); word(g, 'ee.ge', 150, 50, 56, '#fff'); });
  cell('num', 512, 100, 512, 100, (w, h) => { band(w, h); g.fillStyle = RED; g.beginPath(); g.moveTo(w, 0); g.lineTo(w * .4, 0); g.quadraticCurveTo(w * .28, 0, w * .18, h * .62); g.lineTo(w, h * .62); g.fill(); word(g, '* 48 48', 350, 50, 54, '#fff'); });
  cell('sam', 0, 200, 1024, 100, (w, h) => { fill('#0b0c0e', w, h); word(g, 'სამსუნგი', 270, 52, 50, '#f3f3f0'); word(g, 'SAMSUNG', 760, 52, 54, '#f3f3f0'); });
  cell('alta', 0, 300, 1024, 100, (w, h) => { fill('#f0efea', w, h); g.fillStyle = '#e4572a'; g.fillRect(0, 84, w, 16); word(g, 'ალტა', 300, 45, 74, '#e4572a'); word(g, 'ALTA', 700, 45, 74, '#23272c'); });
  cell('city', 0, 400, 1024, 100, (w, h) => { fill('#f1f0ec', w, h); word(g, 'სითი მოლი', 260, 52, 62, RED); word(g, 'CITY MALL', 640, 52, 62, RED); word(g, 'SABURTALO', 910, 54, 30, '#2f6b45'); });
  cell('tow', 0, 500, 512, 100, (w, h) => { fill('#7fa38f', w, h); word(g, 'City Tower', 130, 54, 44, '#f4f8f4'); word(g, 'City Tower', 382, 54, 44, '#f4f8f4'); });
  cell('opt', 512, 500, 512, 100, (w, h) => { fill('#2a2d30', w, h); word(g, 'ოპტიმა', 160, 52, 56, '#f3c81c'); g.fillStyle = '#f3c81c'; g.beginPath(); g.moveTo(310, 82); g.lineTo(345, 18); g.lineTo(380, 82); g.fill(); word(g, '24', 445, 52, 52, '#f3c81c'); });
  cell('price', 1888, 512, 160, 512, (w, h) => { fill('#24272a', w, h); g.fillStyle = '#f3c81c'; g.beginPath(); g.moveTo(30, 100); g.lineTo(80, 14); g.lineTo(130, 100); g.fill(); [['98', '3.49'], ['95', '3.19'], ['92', '2.99'], ['D', '3.09'], ['LPG', '1.79']].forEach(([a, b], i) => { word(g, a, 40, 160 + i * 74, 34, '#fff', 56); word(g, b, 108, 160 + i * 74, 38, '#ffb020', 84); }); });
  // hoarding: black panels, a drawing of the house that is to come
  const tower = (x, y, s) => { g.fillStyle = '#3c5f9b'; g.fillRect(x, y - 150 * s, 60 * s, 150 * s); g.fillStyle = '#9ec2ea'; for (let i = 0; i < 14; i++) g.fillRect(x + 4 * s, y - (146 - i * 10) * s, 52 * s, 4 * s); g.fillStyle = '#b2402e'; g.beginPath(); g.moveTo(x - 60 * s, y); g.lineTo(x - 74 * s, y - 44 * s); g.lineTo(x + 130 * s, y - 60 * s); g.lineTo(x + 118 * s, y); g.fill(); g.fillStyle = '#ffcf7a'; g.fillRect(x - 58 * s, y - 9 * s, 174 * s, 6 * s); };
  cell('hoA', 0, 600, 512, 256, (w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0a0c12'); s.addColorStop(1, '#16274d'); g.fillStyle = s; g.fillRect(0, 0, w, h); tower(330, 200, 1); word(g, 'CITY MALL', 120, 90, 40, '#fff', 210); word(g, 'SHOPPING CENTER', 120, 126, 19, '#c9ced6', 210); word(g, 'მალე გაიხსნება', 120, 176, 24, '#ffcf7a', 210); g.fillStyle = '#eee'; g.fillRect(0, h - 5, w, 5); });
  cell('hoB', 512, 600, 512, 256, (w, h) => { fill('#0b0b0d', w, h); g.strokeStyle = '#d8dce2'; g.lineWidth = 9; g.beginPath(); g.ellipse(100, 128, 42, 88, .2, 0, 7); g.stroke(); g.fillStyle = '#d8dce2'; g.fillRect(118, 96, 26, 50); word(g, 'დრო შენია', 330, 112, 48, '#d8dce2'); word(g, 'საათები · სამკაულები', 330, 160, 22, '#9aa2ad'); g.fillStyle = '#eee'; g.fillRect(0, h - 5, w, 5); });
  // billboards over the shops
  cell('bbA', 1024, 0, 1024, 256, (w, h) => { fill('#e9ebec', w, h); g.fillStyle = '#c3d9e6'; g.fillRect(560, 40, 36, 150); g.fillStyle = '#3a4047'; g.fillRect(470, 180, 170, 26); g.beginPath(); g.arc(596, 52, 30, 0, 7); g.fill(); word(g, 'სუფთა სახლი', 230, 100, 62, '#6f7a84'); word(g, 'უსადენო მტვერსასრუტი', 230, 160, 30, '#8b959d'); word(g, '-20%', 850, 128, 110, '#c8202b'); });
  cell('bbB', 1024, 256, 1024, 256, (w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#5c5f58'); s.addColorStop(1, '#a9aca2'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#8b9077'; for (const [x, y, a, b] of [[90, 130, 480, 66], [100, 70, 130, 70], [245, 64, 140, 72], [400, 74, 140, 66], [70, 100, 50, 96]]) g.fillRect(x, y, a, b); g.fillStyle = '#6d7260'; g.fillRect(90, 184, 480, 14); word(g, 'რბილი ავეჯი', 800, 110, 58, '#f0f0ea'); word(g, 'ახალი კოლექცია', 800, 170, 34, '#e2e2da'); });
  cell('bbC', 1024, 512, 512, 256, (w, h) => { fill('#36393c', w, h); g.fillStyle = '#8c9196'; g.fillRect(40, 40, 300, 176); g.fillStyle = '#15171a'; g.fillRect(56, 54, 268, 148); g.fillStyle = '#5a6066'; g.fillRect(370, 90, 100, 126); word(g, 'სამზარეულო', 190, 128, 40, '#dfe3e6'); });
  cell('bbD', 1536, 512, 352, 256, (w, h) => { fill('#dcd9d2', w, h); g.fillStyle = '#b8b2a6'; g.fillRect(30, 130, 120, 60); g.fillRect(190, 60, 110, 90); word(g, 'ტექნიკა სახლისთვის', 176, 224, 26, '#8d8679'); });
  const goods = (bg, L) => (w, h) => { fill(bg, w, h); g.fillStyle = 'rgba(255,240,210,.35)'; g.fillRect(0, 0, w, 30); for (let i = 0; i < 26; i++) { g.fillStyle = L[i % L.length]; const x = (i * 67) % w, y = 60 + (i * 41) % 110; g.fillRect(x, y, 26 + i * 13 % 34, 22 + i * 7 % 40); } g.fillStyle = 'rgba(0,0,0,.4)'; for (let y = 98; y < h; y += 44) g.fillRect(0, y, w, 5); for (let x = 0; x <= w; x += w / 4) g.fillRect(x - 3, 0, 6, h); };
  cell('goA', 1024, 768, 512, 200, goods('#4a1a18', ['#d2352f', '#e7e2d8', '#8f2320', '#f0c43a', '#383c42'])); cell('goB', 1536, 768, 352, 200, goods('#23292f', ['#6fa7d8', '#e4e6e8', '#3a4a5a', '#101418', '#e4572a']));
  cell('salon', 0, 856, 512, 80, (w, h) => { fill('#3a4a3f', w, h); word(g, 'აფთიაქი   ოპტიკა   ყვავილები', 256, 42, 34, '#eef0e6'); }); cell('mango', 512, 856, 512, 80, (w, h) => { fill('#101113', w, h); word(g, 'MANGO', 256, 42, 52, '#e9e6de'); });
}
function letters(g) { const row = (n, i, s, W_ = 1) => { word(g, s, 512, i * 128 + 66, 104, '#fff', 1010); LT[n] = [0, 1 - (i + 1) / 5, 1, 1 - i / 5]; }; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 640); row('city', 0, 'სითი მოლი'); row('elit', 1, 'ელიტ     ELIT'); g.fillStyle = '#fff'; gem(g, 500, 194, 52); row('gka', 2, 'გუდვილი'); row('gen', 3, 'GOODWILL'); row('el2', 4, 'ELECTRONICS'); }
// Four pictures lie on one sheet; a screen changes by looking at another quarter of it, nothing is painted again
function adverts(g) {
  const at = (i, f) => { g.save(); g.beginPath(); g.rect(i % 2 * 1024, (i >> 1) * 512, 1024, 512); g.clip(); g.translate(i % 2 * 1024, (i >> 1) * 512); f(); g.restore(); };
  at(0, () => { g.fillStyle = '#d8141f'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#e02530'; for (let i = 0; i < 6; i++) g.fillRect(i * 200 - 60, 0, 40, 512); word(g, 'ახალი წელი', 512, 190, 150, '#fff'); word(g, 'CITY MALL', 512, 360, 110, '#ffe0dc'); });
  at(1, () => { const s = g.createLinearGradient(0, 0, 1024, 512); s.addColorStop(0, '#ff7a1a'); s.addColorStop(1, '#ff3f6b'); g.fillStyle = s; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#ffd6e4'; for (const [x, y, r] of [[800, 160, 90], [900, 330, 60], [700, 380, 46]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } word(g, 'ფასდაკლება', 350, 190, 100, '#fff', 620); word(g, '-50%', 340, 350, 170, '#fff'); });
  at(2, () => { const s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#071233'); s.addColorStop(1, '#1b6fae'); g.fillStyle = s; g.fillRect(0, 0, 1024, 512); g.strokeStyle = '#7fe0ff'; g.lineWidth = 10; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(780, 520, 80 + i * 60, PI, 2 * PI); g.stroke(); } word(g, 'კინო', 260, 180, 170, '#fff'); word(g, 'დღეს 19:30', 300, 340, 84, '#ffd76a'); });
  at(3, () => { g.fillStyle = '#0c1a12'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#2f9a55'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(120 + i * 110, 470 - i % 3 * 26, 74, 150, .3 - i * .08, 0, 7); g.fill(); } word(g, 'იარე ველოსიპედით', 512, 130, 96, '#fff', 960); word(g, 'თბილისი', 512, 250, 90, '#ffd23f'); });
}
class Flat {      // flat pictures in the world, one mesh for one sheet
  constructor(x, y, z) { this.o = [x, y, z]; this.P = []; this.N = []; this.U = []; this.I = []; }
  quad(p, n, c) { const o = this.P.length / 3; p.forEach((q, i) => { this.P.push(q[0] - this.o[0], q[1] - this.o[1], q[2] - this.o[2]); this.N.push(...n); this.U.push(c[i === 1 || i === 2 ? 2 : 0], c[i > 1 ? 3 : 1]); }); this.I.push(o, o + 1, o + 2, o, o + 2, o + 3); return this; }
  // on the frame of a wall: u0…u1 along it, y0…y1 up, out in front of it; lean pushes the upper edge out
  on(f, u0, u1, y0, y1, out, c, lean = 0) { const a = f.at(u0, out), b = f.at(u1, out), d = f.at(u1, out + lean), e = f.at(u0, out + lean); return this.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [d[0], y1, d[1]], [e[0], y1, e[1]]], [sin(f.A), 0, cos(f.A)], c); }
  mesh(m, cast) { const g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k)); f('position', this.P, 3); f('normal', this.N, 3); f('uv', this.U, 2); g.setIndex(this.I); const e = new T.Mesh(g, m); e.position.set(...this.o); e.castShadow = !!cast; return e; }
}
// A wall seen from outside: a its left end, b its right end; u runs from its middle to the right
const face = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; return { l, h: l / 2, x, z, A: atan2(-dz, dx), at: (u, w = 0) => [x + dx * u - dz * w, z + dz * u + dx * w] }; };
const FN = face(...FRONT), TN = face(TWR[1], TWR[2]), TE = face(TWR[0], TWR[1]), TC = face(TWR[5], TWR[0]), WE = face(WING[0], WING[1]), WS = face(WING[3], WING[0]), SS = face([-5293, -3314], [-5232, -3322]), SE = face([-5232, -3322], [-5240.5, -3405]);
const RE = face(F1, F0), RS = face(F2, F1), PS = face([-5169.6, -3362.9], [-5160.2, -3364.6]), PW = face(SOLAR[0], SOLAR[3]), HE = face(HOARD[0], HOARD[1]), HN = face(HOARD[1], HOARD[2]);
const to = (k, f, y, g) => { k.push(f.x, y, f.z, f.A); g(f.h); k.pop(); };

// ================================================================ the mall and its tower. y = 0 is the pavement before the front
const GREY = 0xaeb4b6, WHITE = 0xdfe2e2, FRAME = 0x1b1e21, H = 15.4, HT = 69.5, BASE = 480.4;
const M = { x: -5290, z: -3410, y: 484, a: 0, r: 100, show: 380, make: mall };
// glass between thin joints; lit: share of panes that shine after dark
const glaze = (k, near, x0, x1, y0, y1, w, h, col, z = .03, lit = .35, fr = FRAME, sky = 0) => { // sky: most panes mirror a bright sky (the pale blue of the tower)
  k.s('paint', fr).q([x0, y0, z - .03], [x1, y0, z - .03], [x1, y1, z - .03], [x0, y1, z - .03]); const n = near ? max(1, round((x1 - x0) / w)) : 1, m = near ? max(1, round((y1 - y0) / h)) : 1, a = (x1 - x0) / n, b = (y1 - y0) / m, e = near ? .05 : 0; k.s('glass', col);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const on = rnd() < lit; k.r = on ? .64 + rnd() * .35 : rnd() * .6; if (sky) { if (on && near) k.s('glass', col); else { const q = .82 + .1 * sin(j * .5 + i * .21) + .08 * rnd(); k.s('paint', col); k.c = k.c.map(v => v * q * q); } } const l = x0 + i * a + e, r = l + a - 2 * e, d = y0 + j * b + e, t = d + b - 2 * e; k.q([l, d, z], [r, d, z], [r, t, z], [l, t, z]); } k.r = 0;
};
function* mall(k, near) {
  const o = this; k.push(-o.x, 0, -o.z); const lo = BASE - o.y - 5;
  // roofs and plain walls
  k.s('bitumen', 0x9a9c9b).plan(NORTH, lo, H + .4, { side: 0 }).plan(SOUTH, lo, 9.4, { side: 0 }); k.s('paint', WHITE).plan(NORTH, lo, H + .4, { lid: 0 }).plan(SOUTH, lo, 9.4, { lid: 0 });
  if (near) { // joints of the panels, plant on the roof
    for (const [P, y1] of [[NORTH, H + .4], [SOUTH, 9.4]]) for (let i = 0; i < P.length; i++) { const f = face(P[(i + 1) % P.length], P[i]), g = face(P[i], P[(i + 1) % P.length]), F = inside(P, ...f.at(0, 1)) ? g : f; if (P === NORTH && i === 0) continue; to(k, F, 0, h => { k.s('dark', 0x8a8e8f); for (let u = -h + 3; u < h; u += 4.2) k.box(u - .03, u + .03, lo, y1, 0, .012, 'kbt'); for (const y of [2.6, 5.8, 9, 12.2]) if (y < y1) k.box(-h, h, y - .03, y + .03, 0, .012, 'kb'); k.s('metal', 0x8d9395).box(-h, h, y1 - .1, y1 + .5, -.3, .1); }); }
    for (let i = 0; i < 34; i++) { const s = i < 20, x = -5380 + (i * 47 % 128), z = s ? -3440 + (i * 13 % 34) : -3378 + (i * 17 % 52), y = s ? H + .4 : 9.4; k.push(x, y, z, .12); k.s(i % 4 ? 'metal' : 'concrete', i % 3 ? 0xb4b8b8 : 0x8c9294).box(-1.6 - i % 3, 1.6 + i % 3, 0, 1.3 + i % 4 * .4, -1.1, 1.1); if (i % 4 === 1) k.s('dark', 0x2b2e30).cyl(0, 0, 1.6, 2.1, .7, .7, 10); k.pop(); }
    k.s('glass', 0x6d8795).box(-5345, -5292, H + .4, H + 3, -3436, -3424); k.s('paint', 0xc3c8c8); for (let x = -5344; x < -5292; x += 2.6) k.box(x, x + .1, H + .4, H + 3.05, -3436.05, -3423.95);
  } yield;
  // the front on Vazha-Pshavela: black glass, two groups of folded fins, the slanting beam
  to(k, FN, 0, h => {
    k.s('ashlar', 0x4b4e50).box(-h, h, -4, .5, -.3, .35, 'kb'); glaze(k, near, -h, h, .5, H, 1.55, 3.8, 0x35444c, .03, .3);
    if (near) { k.s('paint', 0x2a2e31); for (let u = -h; u <= h; u += 3.1) k.box(u - .05, u + .05, .5, H, .03, .2, 'kbt'); }
    for (const [a, n, s] of [[-h + 3.4, 8, 1], [h - 27, 8, -1]]) for (let i = 0; i < n; i++) {
      const x = a + i * 2.75, w = 1.75, t = [[0, -1.5 * s, .5], [5.2, 0, 2.3], [H + .2, 0, 1.1]]; k.s('tin', 0x9fb3aa);
      for (let j = 0; j < 2; j++) { const [y0, d0, z0] = t[j], [y1, d1, z1] = t[j + 1], m = near ? 2 : 1; for (let q = 0; q < m; q++) { const f = q / m * w, g = (q + 1) / m * w, b = m > 1 ? .28 : 0, za = q ? b : 0, zb = q ? 0 : b; k.q([x + d0 + f, y0, z0 + za], [x + d0 + g, y0, z0 + zb], [x + d1 + g, y1, z1 + zb], [x + d1 + f, y1, z1 + za], [0, 0, 1]); } if (near) { k.s('dark', 0x23282a); for (const e of [0, w]) k.q([x + d0 + e, y0, .1], [x + d0 + e, y0, z0], [x + d1 + e, y1, z1], [x + d1 + e, y1, .1], [e ? 1 : -1, 0, 0]); k.s('tin', 0x9fb3aa); } }
    }
    k.s('metal', 0xa9afb1); const A = [[H - .6, .2], [H - .2, 2.7], [H + 2.7, 1.6], [H + 3, -2.6], [H, -2.6]]; for (let i = 0; i < A.length; i++) { const a = A[i], b = A[(i + 1) % A.length]; k.s(i ? 'metal' : 'paint', i === 0 ? 0x54595b : 0xa9afb1).q([-h, a[0], a[1]], [h, a[0], a[1]], [h, b[0], b[1]], [-h, b[0], b[1]], [0, (a[0] + b[0]) / 2 - H - 1, (a[1] + b[1]) / 2 - .4]); }
    for (const s of [-1, 1]) k.s('metal', 0x9aa0a2).q([s * h, A[0][0], A[0][1]], [s * h, A[1][0], A[1][1]], [s * h, A[2][0], A[2][1]], [s * h, A[3][0], A[3][1]], [s, 0, 0]);
    if (near) { k.s('dark', 0x6f7577); for (let u = -h + 6; u < h; u += 6.2) k.q([u, H - .18, 2.72], [u + .05, H - .18, 2.72], [u + .05, H + 2.7, 1.62], [u, H + 2.7, 1.62], [0, 0, 1]); for (let i = 0; i < 9; i++) { k.s('lamp', 0xfff0d8); k.r = .7; const u = -h + 9 + i * 17.3; k.box(u - .25, u + .25, H - .55, H - .46, 1.2, 1.5, 't'); k.r = 0; } // doors
      for (const u of [-30, 22]) { k.s('metal', 0x2b2f31).box(u - 3.2, u + 3.2, 3.5, 3.85, 0, 1.9); k.s('glass', 0x55646a); k.r = .95; k.q([u - 2.8, .02, .45], [u + 2.8, .02, .45], [u + 2.8, 3.4, .45], [u - 2.8, 3.4, .45]); k.r = 0; k.s('metal', 0xb9bcbc); for (let i = -2; i < 3; i++) k.box(u + i * 1.4 - .05, u + i * 1.4 + .05, 0, 3.4, .42, .55, 'kb'); } }
  }); yield;
  // the tower
  for (let i = 0; i < 6; i++) { const f = face(TWR[i], TWR[(i + 1) % 6]); to(k, f, 0, h => { k.s('ashlar', 0x3c3f41).box(-h, h, lo, -.5, -.3, .25, 'kb'); glaze(k, near, -h, h, -.5, 12, 1.6, 3.6, 0x35505f, .03, .4, 0x23292d); glaze(k, near, -h, h, 12, HT, 1.6, 3.38, 0x7ba6cc, .03, .16, 0x4c6272, 1); if (near) { k.s('metal', 0x8fa0aa); for (let y = 15.4; y < HT; y += 3.38 * 3) k.box(-h, h, y - .06, y + .06, .02, .1, 'kb'); } }); yield; }
  k.s('metal', 0x8b9194).plan(TWR, 60, HT + .1, { side: 0 }); k.s('concrete', 0xb4b7b6).box(-5228, -5213, HT, HT + 3.2, -3470, -3459); k.s('metal', 0x99a0a3).bar([-5216, HT + 3, -3462], [-5216, HT + 11, -3462], .16);
  // two white slanting bands towards Kavtaradze Street
  const slant = (f, a0, a1, b0, b1) => to(k, f, 0, () => { const z = .55, y0 = -.5, y1 = HT + 1.2; k.s('paint', WHITE).q([a0, y0, z], [a1, y0, z], [b1, y1, z], [b0, y1, z], [0, 0, 1]).q([a0, y0, 0], [a0, y0, z], [b0, y1, z], [b0, y1, 0], [-1, 0, 0]).q([a1, y0, 0], [a1, y0, z], [b1, y1, z], [b1, y1, 0], [1, 0, 0]).q([b0, y1, 0], [b1, y1, 0], [b1, y1, z], [b0, y1, z], [0, 1, 0]); if (near) { k.s('dark', 0x9da3a5); for (let y = 4; y < y1; y += 3.4) { const t = (y - y0) / (y1 - y0); k.box(a0 + (b0 - a0) * t, a1 + (b1 - a1) * t, y - .03, y + .03, z, z + .012, 'kbt'); } } });
  slant(TE, -8.2, -1.6, -4.4, .4); slant(TC, -5.4, .2, -1.6, 3.4); yield;
  // the wing with the big screen: a grey frame round black glass
  k.s('bitumen', 0x9a9c9b).plan(WING, lo, 14.4, { side: 0 }); const wy = -2.6;
  to(k, WE, 0, h => { k.s('ashlar', 0x43474a).box(-h, h, lo, wy + 1, -.3, .5, 'kb'); glaze(k, near, -h, h, wy + 1, 13.4, 1.9, 3.1, 0x3c5563, .03, .45); k.s('metal', GREY).box(-h - .2, h + .2, 12.6, 14.8, -.2, 1.5, '').box(-h - .3, -h + 1.9, wy + 1, 14.8, -.2, 1.5, 'b').box(h - 1.1, h + .2, wy + 1, 12.6, -.2, 1.5, 'b'); if (near) { k.s('dark', 0x7d8486); for (let y = 1; y < 14; y += 1.9) k.box(-h - .3, -h + 1.9, y, y + .04, 1.5, 1.512, 'kbt'); } });
  to(k, WS, 0, h => { k.s('ashlar', 0x43474a).box(-h, h, lo, wy + .9, -.3, .25, 'kb'); glaze(k, near, -h, h - 5, wy + .9, 14.4, 1.7, 3.3, 0xa3bcbf, .03, .2, 0x5b6a6d, 1); k.s('metal', GREY).box(h - 5, h + .3, wy + .9, 14.8, -.2, .5, 'b'); });
  // stairs with glass rails before the wing and the tower
  if (near) for (const [f, u, y] of [[WE, 2, wy + 1], [TC, 3, -.5], [TE, -4, -.5]]) to(k, f, 0, () => { const g = min(land(...f.at(u, 2)), land(...f.at(u + 3, 2))) - o.y; k.s('ashlar', 0x55595a).box(u - 4, u, g - .5, y, .1, 1.9, 'b'); const n = max(2, round((y - g) / .17)); for (let i = 0; i < n; i++) k.box(u + i * .3, u + (i + 1) * .3, g - .5, y - (i + 1) * (y - g) / (n + 1), .1, 1.9, 'b'); k.s('metal', 0x9fb8ab); k.bar([u - 4, y + 1.05, 1.86], [u, y + 1.05, 1.86], .05).bar([u, y + 1.05, 1.86], [u + n * .3, g + 1.05, 1.86], .05); for (let i = 0; i < 4; i++) k.bar([u - 4 + i * 1.33, y, 1.86], [u - 4 + i * 1.33, y + 1.05, 1.86], .04); });
  yield;
  // red bows for the New Year under the corner screen
  const bow = (f, u, y, s) => to(k, f, 0, () => { k.push(u, y, .75).s('paint', 0xc3121c, .35); for (const d of [-1, 1]) { k.prism([[0, 0], [d * 1.2 * s, .75 * s], [d * 1.45 * s, 0], [d * 1.2 * s, -.6 * s]], -.12, .12).prism([[0, 0], [d * .35 * s, -.1 * s], [d * .95 * s, -1.9 * s], [d * .5 * s, -1.7 * s]], -.06, .06); } k.box(-.25 * s, .25 * s, -.25 * s, .25 * s, -.2, .22, ''); k.pop(); }); bow(TE, 6.2, 5.6, 1); bow(TN, -9.4, 5.6, 1);
  // backs of the screens
  const back = (f, a, b, y0, y1, d) => to(k, f, 0, () => k.s('dark', 0x16181a).box(a, b, y0, y1, .05, d, '')); back(TE, 1.4, 9.95, 7.7, 14.6, 1.15); back(TN, -13.3, -4, 7.7, 14.6, 1.15); back(WE, -5, 5.6, 5, 12, 1.1); back(FN, -29, -17, 6.2, 13.2, .9);
  // the south door: canopy, black band with firs above it, white wall
  const cn = 485.2 - o.y - 0, g0 = land(-5250, -3317) - o.y; for (const [f, a, b] of [[SS, -f0(SS), f0(SS)], [SE, -f0(SE), -f0(SE) + 26]]) to(k, f, 0, () => { glaze(k, near, a, b, g0 - .6, g0 + 4, 2.2, 4.6, 0x50606a, .06, .9); k.s('paint', 0x2c2f31).q([a, g0 + 5, .08], [b, g0 + 5, .08], [b, g0 + 7.4, .08], [a, g0 + 7.4, .08]); k.s('paint', 0xeeeeea).box(a - (f === SE ? 3.4 : 0), b + (f === SS ? 3.4 : 0), g0 + 4, g0 + 5.05, 0, 3.4, ''); k.s('metal', 0xc9cccb); for (let u = a + 2; u < b; u += 7) k.box(u - .16, u + .16, g0 - 1, g0 + 4, 2.7, 3, 'bt'); if (near) for (let u = a + 3; u < b; u += 6.2) { k.push(u, g0 + 5.05, 1.7).s('rough', 0x1f4a2a).lathe(0, 0, [[.95, .1], [.35, 1.1], [.7, 1.1], [.2, 2], [.45, 2], [0, 3]], 7); k.s('lamp', 0xffe2a0); k.r = .7; k.box(-.06, .06, 3, 3.12, -.06, .06, ''); k.r = 0; k.pop(); } }); k.pop();
}
const f0 = f => f.h;

// ================================================================ the street: shops, hoarding, drive, petrol station, posts, lamps
const Q = { x: -5190, z: -3420, y: 482, a: 0, r: 70, show: 300, make: street };
const barrier = (k, x, z, a) => { k.push(x, land(x, z) - Q.y, z, a); for (const s of [0, 1]) for (let i = 0; i < 5; i++) k.s('paint', i % 2 ? 0xe9e7e2 : 0xc62a22).box(-1 + i * .4, -.6 + i * .4, .3 + s * .38, .56 + s * .38, -.03, .03, ''); k.s('paint', 0xc62a22); for (const d of [-.95, .95]) k.box(d - .04, d + .04, 0, 1, -.22, .22, 'b'); k.pop(); };
function* street(k, near) {
  const o = this; k.push(-o.x, 0, -o.z); const Y = 480.95 - o.y, lo = Y - 4, G = 3.5, U = 5, TOP = Y + G + 1.4 + U;
  // the row: a plinth with a step, glass, the red band, billboards, a glass storey set back
  k.s('bitumen', 0x8f9190).plan(ROW, lo, TOP, { side: 0 }); k.s('plaster', 0xb9b4a8).plan(ROW, lo, TOP, { lid: 0 }); const IN = [[-5200, -3396], [-5194.6, -3350], [-5217.6, -3332], [-5224.5, -3396]]; k.s('metal', 0x7e8486).plan(IN, TOP, TOP + 2.9, { side: 0 });
  for (let i = 0; i < 4; i++) { const a = IN[i], b = IN[(i + 1) % 4], f = inside(IN, ...face(a, b).at(0, 1)) ? face(b, a) : face(a, b); to(k, f, 0, h => glaze(k, near, -h, h, TOP, TOP + 2.7, 1.8, 2.7, 0x5e7682, .04, .5)); }
  for (const f of [RE, RS]) to(k, f, 0, h => {
    k.s('concrete', 0xa3a19a).box(-h, h, lo, Y, 0, 1.25, 'kb').box(-h, h, lo, Y - .17, 1.25, 1.6, 'kb'); k.s('dark', 0x17191b).q([-h, Y, .03], [h, Y, .03], [h, Y + G, .03], [-h, Y + G, .03]); k.s('metal', 0xd9dbd9).box(-h, h, TOP - .1, TOP + .12, -.2, .5, ''); k.s('metal', 0x2a2d2f).box(-h, h, Y + G - .12, Y + G, 0, .6, '');
    if (near) { k.s('metal', 0x24282a); for (let u = -h; u <= h; u += 2.45) k.box(u - .05, u + .05, Y, Y + G, .05, .22, 'kbt'); for (let u = -h + 5; u < h; u += 7.6) { k.s('metal', 0x43484a).bar([u, TOP, .2], [u, TOP + .9, 1.6], .05); k.s('lamp', 0xfff2dc); k.r = .8; k.box(u - .2, u + .2, TOP + .84, TOP + .92, 1.4, 1.75, 't'); k.r = 0; } k.s('metal', 0x24282a); for (const u of f === RE ? [-17, 3, 21.6] : [-10, 6]) { k.box(u - 1.1, u + 1.1, Y + 2.5, Y + 2.6, .1, .3, ''); k.s('glass', 0x5a6870); k.r = .97; k.q([u - 1, Y, .28], [u + 1, Y, .28], [u + 1, Y + 2.5, .28], [u - 1, Y + 2.5, .28]); k.r = 0; k.s('metal', 0xc9cccc).box(u - .1, u - .05, Y + .8, Y + 1.7, .3, .36, '').box(u + .05, u + .1, Y + .8, Y + 1.7, .3, .36, ''); k.s('metal', 0x24282a); } }
  }); // yellow slanted panel at the corner
  to(k, RE, 0, h => k.s('paint', 0xd8b429).q([-h + .4, Y, .26], [-h + 4.6, Y, .26], [-h + 3, Y + G, .26], [-h + 1.6, Y + G, .26])); yield;
  // iron behind the roof signs
  k.s('metal', 0xa03038); for (const [f, a, b, z] of [[RE, -20, -6, -4], [RE, 14, 22, -4]]) to(k, f, TOP, () => { for (let u = a; u <= b; u += 2) k.bar([u, 0, z - .2], [u, 5.4, z - .2], .07).bar([u, 0, z - 2], [u, 4.6, z - .2], .06); k.bar([a, 2.9, z - .2], [b, 2.9, z - .2], .07); });
  // hoarding under a sheet-metal awning, concrete blocks at its foot
  for (const f of [HE, HN]) to(k, f, 0, h => { const y = min(land(...f.at(-h, 1)), land(...f.at(h, 1))) - o.y; k.s('paint', 0x121315).box(-h, h, y - 1, y + 4.4, -.25, 0, 'b'); k.s('tin', 0x55595b).q([-h - .3, y + 4.3, 1.5], [h + .3, y + 4.3, 1.5], [h + .3, y + 4.9, -.6], [-h - .3, y + 4.9, -.6], [0, 1, 0]).q([-h - .3, y + 4.27, 1.5], [h + .3, y + 4.27, 1.5], [h + .3, y + 4.87, -.6], [-h - .3, y + 4.87, -.6], [0, -1, 0]); if (near) { k.s('concrete', 0xb1ada3); for (let u = -h + 3; u < h; u += 6.4) k.box(u - 1.1, u + 1.1, y - .2, y + .35, .3, 1.1, 'b'); k.s('metal', 0x2c2f31); for (let u = -h; u <= h; u += 4.8) k.bar([u, y + 3.6, 0], [u, y + 4.35, 1.4], .05); } });
  // the drive: island, booths, arms, lines of darker sets
  { const ax = -5207.5, az = -3429.3, y = land(ax, az) - o.y; k.push(ax, y, az, .1).s('concrete', 0xc4c2bb).box(-3.4, 3.4, -.3, .18, -.45, .45, 'b'); for (const [u, s] of [[-2.2, 1], [2, -1]]) { k.s('paint', 0xe7e8e6).box(u - .2, u + .2, .18, 1.3, -.2, .2, 'b'); k.s('dark', 0x14171a).box(u - .13, u + .13, .85, 1.15, .2 * s - .01, .2 * s + .01, ''); for (let i = 0; i < 7; i++) k.s('paint', i % 2 ? 0xc62a22 : 0xf0efea).box(u - .04, u + .04, .98, 1.08, s * (.2 + i * .42), s * (.62 + i * .42), ''); } k.pop(); }
  if (near) { barrier(k, -5200.4, -3426.2, .2); barrier(k, -5202.8, -3425.6, .1); barrier(k, -5201.6, -3434.4, .1); for (const [x, z, a] of [[-5210.5, -3480.2, .1], [-5213.6, -3480.9, .1], [-5217, -3480.8, .06], [-5228, -3479.4, .1], [-5229.5, -3324, 1.4], [-5229.2, -3327, 1.5], [-5229.6, -3330, 1.5], [-5222, -3322.6, .7]]) barrier(k, x, z, a);
    k.s('concrete', 0x55524c); for (let i = 0; i < 9; i++) { const P = [[-5197.6 - i * 1.5, -3434.6 + i * .1], [-5197 - i * 1.5, -3434.6 + i * .1], [-5196.4 - i * 1.5, -3425.8 + i * .1], [-5197 - i * 1.5, -3425.8 + i * .1]].map(p => [p[0], W.h(...p) - o.y + .03, p[1]]); k.q(...P, [0, 1, 0]); } } yield;
  // cream diamonds in the pavement along the tower and the wing
  if (near) { k.s('ashlar', 0xe2d5b4); for (const [a, b] of [[[-5199.6, -3438.6], [-5201.2, -3449]], [[-5201.4, -3450.4], [-5204, -3467]], [[-5238, -3475], [-5380, -3458]]]) { const n = floor(hypot(b[0] - a[0], b[1] - a[1]) / 2.7); for (let i = 0; i <= n; i++) { const [x, z] = mix(a, b, i / n); for (const [u, v] of [[.36, 0], [-.36, 0], [0, .36], [0, -.36]]) k.q(...[[.24, 0], [0, .24], [-.24, 0], [0, -.24]].map(([p, q]) => [x + u + p, land(x + u + p, z + v + q) - o.y + .025, z + v + q]), [0, 1, 0]); } } }
  // zigzag lamps
  for (const [x, z] of ZIG) { const y = land(x, z) - o.y, s = z > -3475 && x > -5210 ? 1.5 : 3.1; k.push(x, y, z, s).s('metal', 0x1c1e20).bar([0, -.3, 0], [0, 3.3, 0], .2).bar([0, 3.3, 0], [.85, 4.3, 0], .18).bar([.85, 4.3, 0], [.1, 5.5, 0], .18); k.s('lamp', 0xfff0d2); k.r = 1; k.bar([.78, 4.3, .02], [.08, 5.42, .02], .1); k.r = 0; if (near) k.s('paint', 0xe6e2da).box(-.62, -.1, 1.7, 3.1, -.02, .02, ''); k.pop(); } yield;
  // green and white posts (soft plastic: nobody is stopped by them)
  for (const P of POSTS) for (let i = 1; i < P.length; i++) { const l = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), n = round(l / (near ? 1.7 : 3.4)); for (let j = 0; j < n; j++) { const [x, z] = mix(P[i - 1], P[i], j / n), y = W.h(x, z) - o.y; k.push(x, y, z); if (near) { k.s('paint', 0x14553c).cyl(0, 0, -.05, .1, .17, .15, 8).cyl(0, 0, .1, .8, .075, .075, 8); k.s('paint', 0xf0f1ee, .25).cyl(0, 0, .34, .45, .085, .085, 8, false).cyl(0, 0, .56, .67, .085, .085, 8, false); } else k.s('paint', 0x2a6a50).box(-.08, .08, 0, .8, -.08, .08); k.pop(); } }
  // bins, signs of the car park, the blue mast with its board
  if (near) for (let i = 0; i < 4; i++) { const x = -5184.6 + i * 1.7, z = -3437.6 - i * .16, y = land(x, z) - o.y; k.push(x, y, z, .1).s('paint', i % 2 ? 0x2b3a34 : 0x1f7a3e).box(-.7, .7, .12, 1.15, -.45, .45).s('dark', 0x202624).box(-.74, .74, 1.15, 1.25, -.5, .5); k.pop(); }
  { const x = -5184, z = -3431.5, y = land(x, z) - o.y; k.push(x, y, z, 0).s('paint', 0x1d4a86).cyl(0, 0, -.3, 9, .32, .28, 10); k.box(-2.6, 2.6, 6.6, 9.8, -.2, .2, '').pop(); }
  for (const [x, z, a] of [[-5178, -3452, -2.4], [-5150, -3474, -2.4]]) { const y = land(x, z) - o.y; k.push(x, y, z, a).s('metal', 0xa9adad).cyl(0, 0, -.1, 2.9, .035, .035, 6); k.s('paint', 0x1f57a8, .15).box(-.3, .3, 2.2, 2.8, .04, .07, ''); k.s('paint', 0xf4f4f2, .2).box(-.12, -.05, 2.3, 2.7, .07, .08, 'k').box(-.05, .12, 2.62, 2.7, .07, .08, 'k').box(-.05, .12, 2.46, 2.53, .07, .08, 'k').box(.06, .12, 2.53, 2.62, .07, .08, 'k'); k.pop(); } yield;
  // north side: red bark under the planes, shrubs, the low wall of the park, the black board on its post
  const kz = x => { let i = 1; while (i < KERB.length - 1 && KERB[i][0] < x) i++; return mix(KERB[i - 1], KERB[i], (x - KERB[i - 1][0]) / (KERB[i][0] - KERB[i - 1][0]))[1]; }, gap = x => [-5254.5, -5217, -5198].some(q => abs(q - x) < 2.6);
  for (let x = -5264; x < -5151; x += 4) { if (gap(x + 2)) continue; const p = (X, d) => [X, land(X, kz(X) - d) - o.y + .06, kz(X) - d]; k.s('gravel', 0x9c4327).q(p(x, .35), p(x + 4, .35), p(x + 4, 2.3), p(x, 2.3), [0, 1, 0]); const a = p(x, 4.4), b = p(x + 4, 4.4); k.s('ashlar', 0xd6cbb0); const f = face([a[0], a[2]], [b[0], b[2]]); to(k, f, 0, h => k.box(-h, h, min(a[1], b[1]) - .5, max(a[1], b[1]) + .5, -.16, .16, 'b')); if (near && x % 8 === 0) { const q = p(x + 1.4, 1.5); k.push(q[0], q[1], q[2]).s('rough', 0x3f6630).lathe(0, 0, [[.55, 0], [.72, .3], [.45, .66], [0, .75]], 8, { soft: 1 }); k.pop(); } }
  { const x = -5160, z = -3507, y = land(x, z) - o.y; k.push(x, y, z, -PI / 2).s('metal', 0x1e2022).cyl(0, 0, -.3, 5, .16, .14, 8); k.s('dark', 0x111315).box(-2.5, 2.5, 4.9, 7.7, -.22, .22, '').pop(); } yield;
  // petrol station: dark canopy with a yellow line, pumps, kiosk with louvres, price mast, plank fence
  { const y = land(-5166, -3368) - o.y; k.s('paint', 0x2a2d30).plan(SOLAR, y + 4.5, y + 5.3); k.s('dark', 0x3a3d40).plan(SOLAR, y + 4.4, y + 4.5, { lid: 0 }); const c = [-5165.7, -3368.7]; k.push(c[0], y, c[1], atan2(-.98, .18) + PI / 2); k.s('metal', 0x3a3e42); for (const s of [-1, 1]) k.box(s * 2.6 - .15, s * 2.6 + .15, -.5, 4.5, -.15, .15, 'bt'); k.s('concrete', 0xb5b3ac).box(-3.6, 3.6, -.3, .16, -.6, .6, 'b'); for (const s of [-1.2, 1.2]) { k.s('paint', 0x2b2e31).box(s - .45, s + .45, .16, 1.9, -.28, .28, 'b'); k.s('paint', 0xf0c419, .2).box(s - .46, s + .46, 1.5, 1.92, -.29, .29, ''); k.s('lamp', 0xcfe8ff); k.r = .3; k.box(s - .25, s + .25, 1.05, 1.35, -.3, .3, ''); k.r = 0; } k.s('lamp', 0xfff4e0); k.r = 1; for (const s of [-2.6, 0, 2.6]) for (const d of [-2, 2]) k.box(s - .3, s + .3, 4.36, 4.42, d - .3, d + .3, 't'); k.r = 0; k.pop();
    k.push(-5171.4, y, -3375.4, .15).s('paint', 0x3a4045).box(-3.2, 3.2, -.6, 3.1, -2.2, 2.2); k.s('metal', 0x595f63).box(-3.4, 3.4, 3.1, 3.3, -2.4, 2.4); if (near) { k.s('dark', 0x1b1e20); for (let i = 0; i < 9; i++) k.box(-2.4, -.8, .8 + i * .2, .9 + i * .2, 2.2, 2.26, 'k'); k.s('glass', 0x55646a); k.r = .95; k.q([.2, .1, 2.24], [2.7, .1, 2.24], [2.7, 2.4, 2.24], [.2, 2.4, 2.24]); k.r = 0; } k.pop(); k.push(-5158.8, y, -3362.6, .2).s('paint', 0x24272a).box(-.75, .75, -.4, 5.6, -.16, .16, 'b').pop();
    const pf = [[-5178.5, -3388], [-5176.8, -3377.8], [-5174.6, -3377.6]]; for (let i = 1; i < 3; i++) to(k, face(pf[i - 1], pf[i]), y, h => k.s('wood', 0x8a5227).box(-h, h, -.6, 1.9, -.05, .05, 'b')); }
  // yellow stripes and the ramp down into the house
  { k.s('dark', 0x101214); to(k, SE, 0, h => { const u = h - 14; k.box(u - 4, u + 4, 480.8 - o.y - 1, 484.4 - o.y, .02, .12, 'k'); }); const n = 9; k.s('paint', 0xe2a91e); if (near) for (let i = 0; i < n; i++) { const [x, z] = mix([-5229, -3318.6], [-5220.5, -3312.6], i / n), P = [[0, 0], [.5, .35], [-1.3, 2.9], [-1.8, 2.55]].map(([u, v]) => [x + u, W.h(x + u, z + v) - o.y + .03, z + v]); k.q(...P, [0, 1, 0]); } }
  k.pop();
}

// ================================================================
const LED = [];       // [first vertex, which picture first]
export function build(ctx) { for (const p of ZIG) [p[0], p[1]] = aside(p[0], p[1], .6);
  const { group, solids, tex } = ctx; M.y = land(-5300, -3467) + .1; Q.y = 482; group.add(new Spot(M, tex), new Spot(Q, tex));
  const [bg, bt] = canvas(2048, 1024), [lg, lt] = canvas(1024, 640), [ag, at] = canvas(2048, 1024); const paint = () => { boards(bg); letters(lg); adverts(ag); bt.needsUpdate = lt.needsUpdate = at.needsUpdate = true; }; paint(); document.fonts?.load?.('700 92px "Borbali Sans"', 'აბ').then(paint, () => { });
  lt.colorSpace = T.NoColorSpace; boardM = new T.MeshStandardMaterial({ map: bt, emissiveMap: bt, emissive: 0xffffff, emissiveIntensity: 0, roughness: .5 }); ledM = new T.MeshStandardMaterial({ color: 0x555555, map: at, emissiveMap: at, emissive: 0xffffff, emissiveIntensity: .6, roughness: .6 });
  const lm = c => new T.MeshStandardMaterial({ color: c, alphaMap: lt, alphaTest: .45, roughness: .5, emissive: c, emissiveIntensity: 0 }); redM = lm(0xc4141d); greenM = lm(0x1f6b3f);
  const b = new Flat(-5210, 482, -3390), r = new Flat(-5250, 490, -3420), g = new Flat(-5250, 485, -3330), s = new Flat(-5220, 490, -3470), y = M.y, Y = 480.95, B1 = Y + 3.5, B2 = B1 + 1.4, TOP = B2 + 5;
  // Kavtaradze Street: from the corner (left) Elit, then Samsung
  const e = RE.h, sx = e - 11; b.on(RE, sx, e, B1, B2, .62, C.sam).on(RE, -e, -e + 9, B1, B2, .62, C.ee).on(RE, sx - 9, sx, B1, B2, .62, C.num); { const a = -e + 9, c = sx - 9, m = (a + c) / 2; b.on(RE, a, m, B1, B2, .62, C.band).on(RE, m, c, B1, B2, .62, C.band); }
  b.on(RE, -e, -e + 20, B2, TOP, .5, C.bbA).on(RE, -e + 20, sx, B2, TOP, .5, C.bbB).on(RE, sx, e, B2, TOP, .5, C.bbC); for (let i = 0, n = 4, w = (sx + e) / n; i < n; i++) b.on(RE, -e + i * w + .1, -e + (i + 1) * w - .1, Y + .1, B1 - .2, .06, C.goA); b.on(RE, sx + .2, e - .2, Y + .1, B1 - .2, .06, C.goB);
  // round the corner: Elit's end, other shops, Alta at the far end
  const q = RS.h; b.on(RS, q - 10, q, B1, B2, .62, C.ee).on(RS, -q, -q + 14, B1, B2, .62, C.alta).on(RS, -q + 14, q - 10, B1, B2, .62, C.salon).on(RS, q - 10, q, B2, TOP, .5, C.bbA).on(RS, -q + 14, q - 10, B2, TOP, .5, C.bbD).on(RS, -q, -q + 14, B2, TOP, .5, C.bbC).on(RS, q - 9.8, q - .2, Y + .1, B1 - .2, .06, C.goA).on(RS, -q + .2, -q + 13.8, Y + .1, B1 - .2, .06, C.goB).on(RS, -q + 14.2, q - 10.2, Y + .1, B1 - .2, .06, C.goB);
  for (const [f, L] of [[HE, ['hoA', 'hoB', 'hoA']], [HN, ['hoA', 'hoB', 'hoA', 'hoB']]]) { const h = f.h, w = f.l / L.length, y0 = min(land(...f.at(-h, 1)), land(...f.at(h, 1))) + .45; L.forEach((n, i) => b.on(f, -h + i * w + .1, -h + (i + 1) * w - .1, y0, y0 + 3.8, .04, C[n])); }
  { const p = land(-5166, -3368); b.on(PS, -PS.h + .3, PS.h - .3, p + 4.52, p + 5.28, .05, C.opt).on(PW, -PW.h + .3, PW.h - .3, p + 4.52, p + 5.28, .05, C.opt); const f = { A: .2, at: (u, w) => [-5158.8 + cos(.2) * u + sin(.2) * w, -3362.6 - sin(.2) * u + cos(.2) * w] }; b.on(f, -.7, .7, p + .8, p + 5.5, .18, C.price); const w = { A: .2 + PI, at: (u, w) => [-5158.8 - cos(.2) * u - sin(.2) * w, -3362.6 + sin(.2) * u - cos(.2) * w] }; b.on(w, -.7, .7, p + .8, p + 5.5, .18, C.price); }
  { const g0 = land(-5250, -3317); for (const [f, a, c] of [[SS, -SS.h, SS.h + 3.4], [SE, -SE.h - 3.4, -SE.h + 26]]) { const n = round((c - a) / 11), w = (c - a) / n; for (let i = 0; i < n; i++) b.on(f, a + i * w, a + (i + 1) * w, g0 + 4, g0 + 5.05, 3.43, C.city); } g.on(SS, -8, 24, g0 + 8.3, g0 + 11.5, .2, LT.gka).on(SE, -SE.h + 1, -SE.h + 25, g0 + 8.3, g0 + 11.5, .2, LT.gen); }
  b.on(WE, -2, 2, y - 1.55, y - .6, 1.92, C.tow).on(TC, -1, 3, y - .45, y + .5, 1.92, C.tow).on(TE, -8, -4, y - .45, y + .5, 1.92, C.tow).on(FN, -44, -36, y + 4.2, y + 5.4, .24, C.mango); { const f = { A: 0, at: (u, w) => [-5184 + u, -3431.5 + w] }, z = land(-5184, -3431.5), n = { A: PI, at: (u, w) => [-5184 - u, -3431.5 - w] }; b.on(n, -2.5, 2.5, z + 6.7, z + 9.7, .22, C.bbD).on(f, -2.5, 2.5, z + 6.7, z + 9.7, .22, C.bbD); }
  // letters with a body: a few sheets one behind the other
  for (let i = 0; i < 5; i++) { r.on(FN, -13, 15, y + H + 1.4, y + H + 4.9, 2.1 + i * .1, LT.city); if (i < 3) r.on(RE, -20, -6, TOP + 2.9, TOP + 5.2, -4 + i * .08, LT.elit).on(RE, -15, -8, TOP + 2.2, TOP + 2.95, -4 + i * .08, LT.el2); }
  { const f = face([-5208, -3396.5], [-5197.5, -3395.2]), n = { ...f, A: f.A + PI, at: (u, w) => f.at(-u, -w) }; r.on(n, -5, 5, TOP + 3, TOP + 4.9, .1, LT.elit); }
  const led = (f, a, c, y0, y1, d, i) => { LED.push([s.P.length / 3, i, f, a, c]); s.on(f, a, c, y0, y1, d, [0, 0, 1, 1]); };
  led(TE, 1.6, 9.95, y + 7.9, y + 14.4, 1.18, 0); led(TN, -13.1, -4.2, y + 7.9, y + 14.4, 1.18, 0); led(WE, -4.8, 5.4, y + 5.2, y + 11.8, 1.13, 2); led(FN, -28.8, -17.2, y + 6.4, y + 13, .93, 3); { const z = land(-5160, -3507), f = { A: -PI / 2, at: (u, w) => [-5160 - w, -3507 + u] }, n = { A: PI / 2, at: (u, w) => [-5160 + w, -3507 - u] }; led(f, -2.4, 2.4, z + 5, z + 7.6, .24, 1); led(n, -2.4, 2.4, z + 5, z + 7.6, .24, 3); }
  screens = s.mesh(ledM); screens.name = 'led'; dressed = [b.mesh(boardM), g.mesh(greenM)]; group.add(screens, r.mesh(redM, true), ...dressed); turnTo(0);
  const ring = P => { for (let i = 0; i < P.length; i++) stopWall(solids, P[i], P[(i + 1) % P.length], .3); }; ring(NORTH); ring(SOUTH); ring(TWR); ring(WING); ring(ROW); for (let i = 1; i < 3; i++) stopWall(solids, HOARD[i - 1], HOARD[i], .3); ring([[-5174.9, -3377.1], [-5168.6, -3378], [-5168, -3373.8], [-5174.2, -3372.9]]);
  for (const [x, z] of ZIG) { solids.push([x, z, .2]); pool(x, z, 10); } for (const p of [[-5165, -3366, 12], [-5193, -3352, 9], [-5195, -3372, 9], [-5197.6, -3392, 9], [-5203, -3334, 9], [-5214, -3325.5, 8], [-5240, -3316, 11], [-5262, -3313, 11], [-5207, -3428.5, 8], [-5160, -3503, 9], [-5204, -3480, 11]]) pool(...p); solids.push([-5184, -3431.5, .4], [-5160, -3507, .25]);
}
// Every screen shows one of the four pictures; every nine seconds one of them goes on to the next
let shown = -1; function turnTo(n) { if (n === shown) return; shown = n; const U = screens.geometry.attributes.uv; LED.forEach(([o, i], j) => { const p = (i + floor((n + (LED.length - (j < 2 ? 0 : j))) / 3)) % 4, x = p % 2 / 2, y = p < 2 ? .5 : 0, m = .002; U.setXY(o, x + m, y + m); U.setXY(o + 1, x + .5 - m, y + m); U.setXY(o + 2, x + .5 - m, y + .5 - m); U.setXY(o + 3, x + m, y + .5 - m); }); U.needsUpdate = true; }
export function update(t, eye) {
  if (!screens) return; const e = eye || globalThis.game?.cam?.position, d = e ? hypot(e.x + 5230, e.z + 3400) : 0; screens.visible = d < 2200; for (const m of dressed) m.visible = d < 900; if (d > 2200) return;
  const n = shared.uNight.value; boardM.emissiveIntensity = n * .55; redM.emissiveIntensity = n * 1.5; greenM.emissiveIntensity = n * .9; ledM.emissiveIntensity = .6 + n * .6; turnTo(floor((t || 0) / 9));
}
