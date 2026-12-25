// Saakadze Square: the horseman (M. Berdzenishvili) on his tall plinth, the garden behind him, the filling station and the wall along the Descent.
// Outlines: OpenStreetMap. Looks: street photographs of 2018-2023 (looked at only).
import { W, along } from '../world.js';
import { spot } from '../glow.js';
import { Spot, cleared, trees, local, free, bench, ring, rnd, level } from './stadium.js';
import { fell } from './oldchurches.js';
import { wall as stopWall } from '../solids.js';
import { soft, skin } from './palace.js';
import { sign } from './iveria.js';

export const ids = ['saakadze'];
const { PI, sin, cos, atan2, hypot, max, min, round } = Math;
const inside = (P, x, z) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) on = !on; } return on; };

// ---------- where things stand (world metres) ----------
const MON = { x: -2078.1, z: -3454, a: .366 }, ML = local(MON.x, MON.z, MON.a), HP = 10.4, K = 2.78;      // looks down the square to the south-south-east; K: man's size to bronze
const ISLE = [[-2119.5, -3483.9], [-2117.5, -3489.9], [-2109.8, -3499.5], [-2097.9, -3504.6], [-2086.9, -3503.4], [-2078, -3498.4], [-2072, -3490.4], [-2062.8, -3454.8], [-2061.3, -3442.4], [-2063.7, -3434.7], [-2070.3, -3428], [-2078.3, -3425.6], [-2087, -3428.3], [-2091.5, -3432.1], [-2116.5, -3468], [-2119.7, -3477.7]];
const WALK = [[-2111.7, -3483.2], [-2108.2, -3491.1], [-2100.9, -3496.4], [-2092.4, -3497.5], [-2085.5, -3495.4], [-2080.3, -3490.5], [-2077.2, -3484], [-2069.9, -3454.8], [-2070.5, -3448], [-2074.1, -3442.6], [-2079.8, -3439.9], [-2085.7, -3440.5], [-2090.9, -3444.1], [-2109.7, -3472], [-2111.9, -3478.8]];
const NOSE = [[-2055.3, -3421.8], [-2056.2, -3425.6], [-2063.6, -3417.8], [-2071.5, -3414.4], [-2079.1, -3414], [-2080.2, -3406.3], [-2084.1, -3401.7], [-2075.8, -3402.3]];
// the pavement of the Technical University has three trees only; the islets and the open asphalt of the Descent have none
const BARE = [[-2027, -3340], [-2044, -3340], [-2058, -3430], [-2068, -3500], [-2064, -3524], [-2042, -3524], [-2034, -3440]], SOUTH = [[-2078, -3404], [-2060, -3392], [-2050, -3345], [-2038, -3326], [-2040, -3420], [-2055, -3421]], WAY = [[-2046, -3540], [-1996, -3547], [-1940, -3535], [-1890, -3529], [-1884, -3552], [-1940, -3564], [-2000, -3577], [-2046, -3570]], ISLET = [[-2069, -3507], [-2100, -3521], [-2101, -3530], [-2076, -3540], [-2066, -3530]];
const RND = { x: -2094.4, z: -3479.6, r: 13.7 };
const BOWS = [[-2066.4, -3448], [-2069.6, -3472], [-2074, -3491], [-2092, -3501], [-2114.6, -3485], [-2108, -3462.5], [-2091, -3438]], GLOBES = [[-2073, -3462], [-2077, -3478], [-2083.5, -3491], [-2099, -3494.5], [-2109, -3482], [-2104, -3466.5], [-2093, -3451], [-2085, -3443.5]];
const PINES = [[-2069.5, -3441.5, 0], [-2083.5, -3435.5, 1], [-2064.7, -3459, 2], [-2070.2, -3480.5, 3], [-2099.6, -3454.5, 4], [-2112.5, -3472.5, 5], [-2106, -3496, 6]];
const GAS = { x: -2026.4, z: -3537.4, a: .4 }, GL = local(GAS.x, GAS.z, GAS.a), GY = 441.3;
// crossings and stop lines the map names; nothing else is painted here
const CROSS = [[44.7765, 41.72397], [44.77631, 41.72397], [44.77694, 41.72423], [44.77666, 41.72508], [44.77616, 41.72521], [44.7772, 41.72562], [44.77693, 41.72559], [44.77704, 41.7256], [44.77645, 41.72606]].map(([o, a]) => [(o - 44.8015) * 111320 * cos(41.6934 * PI / 180), (41.6934 - a) * 111060]);
const near0 = (x, z) => hypot(x - MON.x, z - MON.z + 25) < 118;

export const clear = cleared([], () => {
  const z0 = W.noZebra; W.noZebra = (x, z) => near0(x, z) && !CROSS.some(c => hypot(c[0] - x, c[1] - z) < 15) || z0?.(x, z);
  const t0 = W.treeless, grown = (P, x, z, f, a, b) => inside(P, a + (x - a) / f, b + (z - b) / f), mine = (x, z) => grown(ISLE, x, z, 1.16, -2090, -3465) || grown(NOSE, x, z, 1.4, -2071, -3411) || grown(ISLET, x, z, 1.3, -2086, -3525) || inside(BARE, x, z) || inside(SOUTH, x, z) || inside(WAY, x, z); W.treeless = (x, z) => mine(x, z) || t0?.(x, z);
  // the station stands level behind its wall while the street falls away
  level(GAS.x, GAS.z, 26, (x, z, h) => { const [u, w] = GL.from(x, z), d = max(Math.abs(u) - 9, Math.abs(w) - 11, 0), t = max(0, 1 - d / 9); return free(x, z, 1.5) ? h + (GY - h) * t * t * (3 - 2 * t) : h; });
  const plane = [[-2045, -3464], [-2054, -3505]];
  fell((x, z) => mine(x, z) || GL.from(x, z).every((v, i) => Math.abs(v) < [10, 12][i]) || plane.some(p => hypot(x - p[0], z - p[1]) < 5) || hypot(x + 2070, z + 3511) < 7, [[MON.x, MON.z - 20, 90], [-2050, -3380, 70], [-1965, -3552, 85], [GAS.x, GAS.z, 20]]);
  trees([[-2045, -3464, 64], [-2054.4, -3505.5, 64 + 1], [-2050, -3486, 32 + 3], [-2058.6, -3517, 32 + 11], [-2060.5, -3521, 32 + 3]]);
});

// ---------- the bronze: cones in a man's metres, [ax ay az bx by bz ra rb flat]; z = the way the horse goes, x = its left ----------
const HORSE = [
  // barrel, breast, croup
  [0, 1.33, -.62, 0, 1.36, .1, .36, .37, 1], [0, 1.36, .1, 0, 1.42, .52, .37, .31, 1], [-.12, 1.28, .62, -.1, 1.02, .55, .19, .15, 1], [.12, 1.28, .62, .1, 1.02, .55, .19, .15, 1], [-.12, 1.4, -.72, -.13, 1.28, -.95, .28, .25, 1], [.12, 1.4, -.72, .13, 1.28, -.95, .28, .25, 1],
  // arched neck bent to its right, head with chin drawn in, ears, forelock and mane
  [0, 1.5, .52, -.05, 1.88, .74, .3, .22, 1], [-.05, 1.88, .74, -.17, 2.14, .78, .22, .165, 1], [-.17, 2.14, .78, -.29, 2.2, .86, .15, .145, 1], [-.29, 2.19, .87, -.44, 2.03, 1.0, .135, .1, 1], [-.44, 2.03, 1.0, -.56, 1.89, 1.09, .1, .078, 1], [-.56, 1.89, 1.09, -.6, 1.84, 1.11, .078, .07, 1], [-.33, 2.05, .9, -.5, 1.88, 1.04, .08, .045, 1],
  [-.15, 2.3, .8, -.17, 2.44, .84, .045, .012, 1], [-.29, 2.3, .74, -.33, 2.43, .77, .045, .012, 1], [-.2, 2.32, .76, -.12, 2.26, .62, .06, .07, 1], [-.12, 2.26, .62, 0, 1.98, .5, .075, .085, 1], [0, 1.98, .5, .03, 1.68, .3, .085, .06, 1], [-.26, 2.3, .85, -.36, 2.17, .99, .04, .02, 1],
  // fore legs planted: the right one straight, the left one giving at the knee
  [-.17, 1.12, .52, -.19, .66, .62, .145, .085, 1], [-.19, .66, .62, -.19, .56, .63, .088, .075, 1], [-.19, .56, .63, -.19, .2, .67, .055, .048, 1], [-.19, .2, .67, -.19, .12, .7, .062, .05, 1], [-.19, .11, .7, -.19, .03, .75, .06, .088, 1],
  [.17, 1.12, .52, .2, .7, .74, .145, .088, 1], [.2, .7, .74, .2, .6, .73, .09, .075, 1], [.2, .6, .73, .19, .22, .52, .055, .048, 1], [.19, .22, .52, .19, .12, .56, .062, .05, 1], [.19, .11, .56, .19, .03, .62, .06, .088, 1],
  // hind legs: the right one carries, the left one is thrown up behind
  [-.17, 1.2, -.85, -.2, .82, -.72, .23, .135, 1], [-.2, .82, -.72, -.2, .56, -1.0, .125, .075, 1], [-.2, .56, -1.0, -.2, .22, -.92, .062, .05, 1], [-.2, .22, -.92, -.2, .12, -.86, .062, .05, 1], [-.2, .11, -.86, -.2, .03, -.8, .06, .088, 1],
  [.17, 1.2, -.9, .22, .9, -.95, .23, .14, 1], [.22, .9, -.95, .25, .92, -1.36, .13, .075, 1], [.25, .92, -1.36, .25, .62, -1.5, .06, .05, 1], [.25, .62, -1.5, .25, .52, -1.53, .06, .05, 1], [.25, .52, -1.53, .25, .43, -1.52, .062, .085, 1],
  // tail, carried off the croup
  [0, 1.5, -1.08, 0, 1.5, -1.3, .07, .085, 1], [0, 1.5, -1.3, -.03, 1.12, -1.47, .09, .11, 1], [-.03, 1.12, -1.47, -.05, .68, -1.42, .11, .03, 1]];
HORSE.push([-.2, 1.36, .42, -.24, 1.1, .5, .15, .1, 1], [.2, 1.36, .42, .24, 1.1, .5, .15, .1, 1], [-.22, 1.3, -.78, -.25, 1.02, -.8, .16, .1, 1], [.22, 1.3, -.82, .26, 1.02, -.92, .16, .1, 1], [-.36, 2.08, .9, -.38, 2.06, .9, .1, .1, 1], [-.08, 1.6, .82, -.02, 1.3, .84, .08, .1, 1]);
const RIDER = [
  // seat, coat with its skirts, breast, shoulders, neck, bearded head turned to his right, tall fur hat
  [0, 1.72, -.2, .01, 1.95, -.2, .19, .165, 1], [.01, 1.95, -.2, .02, 2.16, -.17, .175, .185, 1], [-.17, 2.2, -.16, .21, 2.2, -.2, .105, .105, 1], [.02, 2.26, -.17, .01, 2.36, -.14, .07, .07, 1], [0, 2.43, -.12, -.02, 2.5, -.12, .098, .1, 1], [-.07, 2.38, -.05, -.09, 2.31, -.02, .055, .03, 1], [-.1, 2.45, -.05, -.12, 2.43, -.035, .03, .02, 1], 
  // thighs over the saddle, shins, boots with the toes out
  [-.12, 1.72, -.15, -.38, 1.42, .16, .15, .11, 1], [-.38, 1.42, .16, -.45, 1.0, -.03, .1, .065, 1], [-.45, 1.0, -.03, -.46, .94, -.02, .06, .055, 1], [-.46, .93, -.05, -.57, .95, .17, .058, .04, 1], [.12, 1.72, -.15, .38, 1.42, .16, .15, .11, 1], [.38, 1.42, .16, .45, 1.0, -.03, .1, .065, 1], [.45, .93, -.05, .52, .95, .17, .058, .04, 1],
  [-.14, 1.62, -.35, -.34, 1.18, -.42, .13, .06, 1], [.14, 1.62, -.35, .34, 1.18, -.42, .13, .06, 1], [0, 1.68, -.4, 0, 1.6, -.62, .15, .07, 1],
  // the right hand on the hilt before him, the left one out on the scabbard
  [-.2, 2.19, -.16, -.42, 1.97, .02, .092, .066, 1], [-.42, 1.97, .02, -.14, 1.9, .24, .064, .045, 1], [-.14, 1.9, .24, -.05, 1.89, .26, .052, .045, 1], [.24, 2.19, -.2, .56, 1.98, -.3, .092, .068, 1], [.56, 1.98, -.3, .6, 1.76, -.14, .066, .045, 1], [.6, 1.76, -.14, .6, 1.7, -.13, .052, .048, 1],
  // cloak thrown back from the shoulders
  [-.1, 2.18, -.3, .02, 1.75, -.5, .07, .1, 1], [.18, 2.18, -.32, .2, 1.72, -.52, .07, .11, 1], [.05, 1.75, -.52, .05, 1.45, -.68, .11, .05, 1]];
const SWORD = [[-.22, 1.93, .33, -.02, 1.88, .24, .026, .026, 1], [-.24, 1.94, .34, -.23, 1.935, .335, .045, .045, 1], [-.02, 1.96, .22, .0, 1.8, .24, .024, .024, 1], [.0, 1.88, .23, .62, 1.72, -.12, .04, .05, 1], [.62, 1.72, -.12, 1.62, 1.44, -.68, .05, .036, 1], [1.62, 1.44, -.68, 1.72, 1.412, -.735, .03, .01, 1]];
// what must stay sharp: hat, beard and brows, moustache, belt and collar, saddle bows and cloth, mane in locks, hoofs' coronets, eyes and nostrils
const HAT = [[0, 2.545, -.13, 0, 2.69, -.145, .125, .14, 1, 1], [0, 2.52, -.13, 0, 2.55, -.13, .118, .128, 1]], FACE = [[-.075, 2.49, -.055, -.118, 2.445, -.038, .022, .024, 1], [-.03, 2.41, -.06, -.085, 2.31, -.025, .062, .03, 1, 1], [-.1, 2.415, -.03, -.05, 2.405, -.025, .018, .012, 1], [-.1, 2.415, -.03, -.11, 2.4, -.085, .018, .012, 1], [-.09, 2.505, -.03, -.095, 2.495, -.1, .016, .016, 1]];
const COAT = [[.01, 1.895, -.2, .01, 1.925, -.2, .19, .19, 1], [0, 1.72, .06, 0, 1.6, .12, .05, .09, 1], [-.17, 1.74, -.44, .17, 1.74, -.44, .05, .05, 1], [-.17, 1.7, -.42, -.36, 1.3, -.34, .06, .035, 1], [.17, 1.7, -.42, .36, 1.3, -.34, .06, .035, 1], [-.24, 1.66, -.3, -.39, 1.22, -.24, .05, .03, 1], [.24, 1.66, -.3, .39, 1.22, -.24, .05, .03, 1], [-.05, 2.27, -.08, .07, 2.27, -.1, .06, .06, 1]];
const MANE = [[-.31, 2.35, .84, -.42, 2.16, 1.0, .03, .012, 1]]; for (let i = 0; i < 9; i++) { const t = i / 8, x = -.16 + .22 * t, y = 2.36 - .62 * t, z = .72 - .42 * t; MANE.push([x, y, z, x + .15 + .06 * t, y - .16, z + .03 - .05 * t, .055, .016, 1]); MANE.push([x + .02, y - .03, z - .02, x + .2, y - .26, z - .03, .045, .012, 1]); }
const HARD = [[-.42, 2.13, .985, -.425, 2.13, .985, .022, .022, 1], [-.265, 2.14, 1.0, -.27, 2.14, 1.0, .022, .022, 1], [-.36, 2.2, 1.0, -.53, 1.97, 1.12, .035, .03, 1]];
for (const [x, z] of [[-.19, .7], [.19, .57], [-.2, -.84]]) HARD.push([x, .125, z, x, .06, z + .03, .066, .07, 1], [x, .055, z + .03, x, .03, z + .045, .078, .094, 1]);
const bronze = soft([HORSE, RIDER, SWORD, HAT, FACE, COAT, MANE, HARD], .062), BOX = [[-.95, -.06, -1.75], [2.85, 2.98, 3.15]];
// the kit draws in metres of the world: a view of it that makes everything K times as large
const scaled = k => new Proxy(k, { get: (o, p) => p === 'v' ? (q, ...r) => o.v([q[0] * K, q[1] * K, q[2] * K], ...r) : typeof o[p] === 'function' ? o[p].bind(o) : o[p], set: (o, p, v) => { o[p] = v; return true; } });

function* horseman(k, near, o) {
  const G = (x, z) => { const p = ML.to(x, z); return W.h(...p) - o.y; }, w = 2.25, l = 2.75, ST = 0x625c56;
  // two low steps, the shaft of dark polished stone, its narrower ribs on the long sides, the cap
  k.s('pave', 0x8d877c).box(-w - 1.5, w + 1.5, -1.2, .16, -l - 1.5, l + 1.5).box(-w - .8, w + .8, .1, .34, -l - .8, l + .8);
  k.s('ashlar', ST, .05).box(-w, w, .3, HP - .3, -l, l); for (const s of [-1, 1]) { k.box(s > 0 ? w - .05 : -w - .32, s > 0 ? w + .32 : -w + .05, .3, HP - .75, -l + .5, l - 1.3); k.box(s > 0 ? w : -w - .5, s > 0 ? w + .5 : -w, .3, HP - 1.3, -l + 1, l - 2.2); }
  k.s('concrete', 0x7d776d, .05).box(-w + .35, w - .35, HP - .3, HP, -l + .3, l - .3, 'b');
  if (near) { // joints of the slabs; the name on the front
    k.s('dark', 0x46413b); for (let i = 1; i < 8; i++) { const y = .3 + i * 1.23; for (const z of [-l - .004, l + .004]) k.q([-w, y, z], [w, y, z], [w, y + .018, z], [-w, y + .018, z], [0, 0, z]); for (const x of [-w - .004, w + .004]) k.q([x, y, l - 1.3], [x, y, l], [x, y + .018, l], [x, y + .018, l - 1.3], [x, 0, 0]); }
    for (let i = 0; i < 8; i++) { const y = .3 + i * 1.23, x = i % 2 ? -.7 : .7; for (const z of [-l - .004, l + .004]) k.q([x, y, z], [x + .018, y, z], [x + .018, min(HP - .3, y + 1.23), z], [x, min(HP - .3, y + 1.23), z], [0, 0, z]); }
  } yield;
  k.s('metal', 0x3a3e3a, .1); k.push(0, HP, 0); yield* skin(scaled(k), near ? .03 : .085, bronze, ...BOX);
  const at = (x, y, z) => [x * K, y * K, z * K]; // straps and reins, stirrups, belt, eyes
  if (near) { k.s('metal', 0x23261f, .1); for (const s of [-1, 1]) { const m = s < 0 ? at(-.63, 1.92, 1.01) : at(-.45, 1.92, 1.1); let q = m; for (let i = 1; i <= 6; i++) { const t = i / 6, e = at(-.53 + .47 * t + s * .24 * sin(t * PI), 1.92 - .03 * t - .16 * sin(t * PI), 1.05 - .78 * t); k.bar(q, e, .05, 4); q = e; }
      k.bar(at(s * .39, 1.45, .1), at(s * .47, .92, .06), .06).bar(at(s * .38, .9, .06), at(s * .57, .9, .06), .07); }
    k.lathe(0, -.2 * K, [[.2 * K, 1.86 * K], [.2 * K, 1.91 * K]], 18); for (const [a, b] of [[at(-.34, 2.31, .86), at(-.43, 2.11, 1.07)]]) k.bar(a, b, .08, 4); }
  k.pop(); yield;
}

// ---------- the garden: black lamp masts with a bow across the top, white globes, benches, clipped pines, kerbs of the paving ----------
function* garden(k, near, o) {
  const H = (x, z) => W.h(x, z) - o.y, X = (x, z, y = 0) => [x - o.x, H(x, z) + y, z - o.z];
  for (const [x, z] of BOWS) { k.push(x - o.x, H(x, z), z - o.z, atan2(x - RND.x, z - RND.z)); k.s('metal', 0x17191b).cyl(0, 0, -.3, .9, .15, .13, 8).cyl(0, 0, .9, 8.6, .1, .075, near ? 8 : 5); let a; for (let i = 0; i <= 8; i++) { const t = i / 4 - 1, b = [t * 1.75, 7.1 + t * t * .75, 0], c = [b[0], b[1] + .2, 0]; if (a) { k.bar(a[0], b, .06, 4); if (near) k.bar(a[1], c, .045, 4).bar(b, c, .04, 3); } a = [b, c]; } if (near) for (const s of [-1, 1]) k.bar([0, 8.5, 0], [s * 1.7, 7.95, 0], .02, 3);
    for (let i = 0; i < 4; i++) k.s('metal', 0x17191b).box(-.34, .34, 7.45 + i * .3, 7.55 + i * .3, -.2, .2, ''); k.s('lamp', 0xfff1d2); k.r = .9; for (const s of [-1, 1]) k.box(s * 1.2 - .2, s * 1.2 + .2, 7.34, 7.4, -.13, .13, 't'); k.r = 0; k.pop(); } yield;
  for (const [x, z] of GLOBES) { k.push(x - o.x, H(x, z), z - o.z); k.s('metal', 0x2a2d2f).cyl(0, 0, -.2, .3, .1, .08, 8).cyl(0, 0, .3, 3, .045, .04, 6); k.s('lamp', 0xfff4de); k.r = .85; k.lathe(0, 0, [[.05, 3], [.2, 3.12], [.23, 3.25], [.18, 3.4], [0, 3.48]], near ? 12 : 6, { soft: 1 }); k.r = 0; k.pop(); }
  if (near) for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + .3, x = RND.x + sin(a) * 15.2, z = RND.z + cos(a) * 15.2; bench(k, x - o.x, H(x, z), z - o.z, a + PI); } yield;
  // low kerb round the round lawn and between paving and grass
  const edge = (L, r) => { for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], n = near ? max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 3)) : 1; for (let j = 0; j < n; j++) { const f = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; k.bar(X(...f(j / n), .03), X(...f((j + 1) / n), .03), .2, 4); } } };
  k.s('concrete', 0xb4afa4); edge(Array.from({ length: 32 }, (_, i) => [RND.x + sin(i / 16 * PI) * RND.r, RND.z + cos(i / 16 * PI) * RND.r])); edge(WALK); yield;
  for (const [x, z, n] of PINES) { k.s('wood', 0x5b4634); let p = X(x, z, -.2); for (const [q] of pads(n)) { const e = [x - o.x + q[0], H(x, z) + q[1], z - o.z + q[2]], m = [x - o.x + q[0] * .3, H(x, z) + q[1] * .62, z - o.z + q[2] * .3]; k.bar(p, m, .16, 6).bar(m, e, .08, 5); p = m; } }
}
const pads = n => { const L = []; for (let i = 0; i < 5; i++) { const a = n * 1.7 + i * 2.3, r = i === 4 ? 0 : 1.15 - i * .1; L.push([[sin(a) * r, 1.15 + i * .5, cos(a) * r], 1.25 - i * .12]); } return L; };
const gardenPlants = () => { const L = { bush: [], hedge: [], tuft: [] }, y = (x, z) => W.h(x, z) - .04, put = (t, x, z, s, a = x, h = 0, sy = 1) => L[t].push([x, y(x, z) + h, z, a, s, 0, 0, sy]);
  for (const [x, z, n] of PINES) for (const [q, s] of pads(n)) put('bush', x + q[0], z + q[2], s, n, q[1] - .32, .55);
  // hedge outside the paving, open at both ends
  const c = [-2089, -3466]; for (let i = 0; i < WALK.length; i++) { const a = WALK[i], b = WALK[(i + 1) % WALK.length], l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l); for (let j = 0; j < n; j++) { const t = (j + .5) / n; let x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; const d = hypot(x - c[0], z - c[1]); x += (x - c[0]) / d * 1.1; z += (z - c[1]) / d * 1.1; if (hypot(x + 2098, z + 3498) < 3.5) continue; put('hedge', x, z, .75, atan2(-(b[1] - a[1]), b[0] - a[0])); } }
  // clipped balls along the kerb, now a big one, now three small
  for (let i = 0; i < ISLE.length; i++) { const a = ISLE[i], b = ISLE[(i + 1) % ISLE.length], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 4.2)); for (let j = 0; j < n; j++) { const t = (j + .5) / n, x0 = a[0] + (b[0] - a[0]) * t, z0 = a[1] + (b[1] - a[1]) * t, d = hypot(x0 - c[0], z0 - c[1]), q = 3 + (i * 3 + j) % 3 * .6; put('bush', x0 - (x0 - c[0]) / d * q, z0 - (z0 - c[1]) / d * q, [1.35, .8, 1.05, .7][(i + j) % 4], i + j); } }
  // rose beds round the plinth and in the round lawn
  for (let i = 0; i < 30; i++) { const a = i / 30 * 2 * PI; put('bush', RND.x + sin(a) * 9.6, RND.z + cos(a) * 9.6, .5 + .1 * (i % 3), i); } for (let i = 0; i < 9; i++) put('bush', RND.x + sin(i * 2.4) * i * .42, RND.z + cos(i * 2.4) * i * .42, .85, i); for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { const p = ML.to(s * 4.6, -4 + i * .66); put('bush', ...p, .5, i); }
  for (let i = 0; i < 8; i++) { const x = -2062 - i * 2, z = -3414.5 - (i % 2) * 3 + i * .8; if (inside(NOSE, x, z)) put('bush', x, z, .9, i); } return L; };

// ---------- the filling station over the bend: a dark blue wing of a roof, four pillars, shop, pumps, price pylon, wall and rail towards the street ----------
function* station(k, near, o) {
  const G = (x, z) => W.h(...GL.to(x, z)) - o.y; k.s('concrete', 0x8c8a85).box(-8.6, 8.6, -7, .06, -10.6, 10.6);
  const E = [[-7.8, 5.3], [-6.6, 6.05], [6.6, 6.05], [8.6, 5.55], [6.4, 5.1], [-6.4, 5.1]]; k.s('tin', 0x1f3a6b, .05).prism(E, -10.4, 10.4); k.s('paint', 0xe4e6e6).box(-6.3, 6.3, 5.04, 5.1, -10.2, 10.2, 't'); k.s('paint', 0xe2502a, .2).box(-8, 8.1, 5.42, 5.56, 10.4, 10.46, 'k').box(-8, 8.1, 5.42, 5.56, -10.46, -10.4, 'f');
  for (const x of [-3.6, 3.6]) for (const z of [-6, 6]) k.s('paint', 0xd9dbdb).box(x - .28, x + .28, 0, 5.1, z - .28, z + .28, 'bt'); k.s('lamp', 0xf4f7ff); k.r = 1; for (const x of [-2, 2]) for (const z of [-7.5, -2.5, 2.5, 7.5]) k.box(x - .35, x + .35, 5.0, 5.04, z - .35, z + .35, 't'); k.r = 0; yield;
  for (const x of [-3.6, 3.6]) for (const z of [-2.6, 2.6]) { k.s('concrete', 0xb5b2aa).box(x - .6, x + .6, 0, .2, z - 1.5, z + 1.5); k.s('paint', 0xe6e7e5).box(x - .28, x + .28, .2, 1.95, z - .5, z + .5).s('paint', 0xe2502a, .1).box(x - .3, x + .3, 1.65, 1.95, z - .52, z + .52, 'b').s('dark', 0x14181b).box(x - .29, x + .29, 1.1, 1.5, z - .36, z + .36, 'bt'); if (near) for (const s of [-1, 1]) k.s('dark', 0x1a1a1a).bar([x + s * .3, 1.2, z + .3], [x + s * .42, .55, z + .36], .04, 4).bar([x + s * .42, .55, z + .36], [x + s * .3, .9, z + .4], .04, 4); }
  // shop at the back
  k.push(12.6, 0, -1.4); k.s('plaster', 0xdcdcd8).box(-4, 4, -8, 3.9, -5.5, 5.5, 'b'); k.s('glass', 0x46505a); k.r = .85; k.box(-4.05, -3.98, .5, 2.9, -4.8, 4.8, 'rb'); k.r = 0; k.s('metal', 0x2b3033); for (let i = 0; i <= 6; i++) k.box(-4.1, -4, .3, 3, -4.84 + i * 1.6, -4.76 + i * 1.6, 'rb'); k.s('tin', 0x1f3a6b, .1).box(-4.3, 4.1, 3.2, 4.1, -5.7, 5.7); k.pop(); yield;
  k.push(-9.6, G(-9.6, 9.5), 9.5); k.s('paint', 0x20242a).box(-.2, .2, -.5, 6.2, -.85, .85); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.s('lamp', [0xff8a5a, 0xffffff, 0xffffff, 0xffffff, 0xffffff][i]).with('lamp', 0xf4f4ee, () => { k.r = .6; k.box(s > 0 ? .2 : -.23, s > 0 ? .23 : -.2, 1.6 + i * .8, 2 + i * .8, -.55, .55, ''); k.r = 0; }); k.pop();
  // wall and rail over the street
  for (const [a, b] of [[[-8.9, -10.9], [8.9, -10.9]], [[-8.9, -10.9], [-8.9, 4]], [[8.9, -10.9], [8.9, -7]]]) { const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 1.8)), dx = (b[0] - a[0]), dz = b[1] - a[1], u = Math.abs(dx) > 1 ? [0, .14] : [.14, 0]; k.s('rough', 0xc4c0b6).box(min(a[0], b[0]) - u[0], max(a[0], b[0]) + u[0], -7, .35, min(a[1], b[1]) - u[1], max(a[1], b[1]) + u[1]); k.s('metal', 0x7d8486); for (let i = 0; i <= n; i++) { const x = a[0] + dx * i / n, z = a[1] + dz * i / n; k.bar([x, .3, z], [x, 1.2, z], .05); } for (const y of [.75, 1.2]) k.bar([a[0], y, a[1]], [b[0], y, b[1]], .05); }
}

// ---------- the wall that holds the lawn of the university along the Descent ----------
const EDGE = [22889, 22890]; const bank = () => { const L = [], o = [0, 0, 0, 0]; for (const i of EDGE) { const e = W.edges[i]; if (!e || hypot(e.P[0] + 2020, e.P[1] + 3550) > 40) continue; for (let s = 0; s < e.L; s += 4) { along(e, s, o); if (o[0] < -1996 || o[0] > -1938) continue; const p = q => [o[0] - o[3] * q, o[1] + o[2] * q], u = e.w / 2 + 2.9, a = p(u), b = p(-u); L.push(a[1] > b[1] ? a : b); } } return L; };
function* holding(k, near, o) { const L = bank(), n = L.length; for (let i = 1; i < n; i++) { const a = L[i - 1], b = L[i], q = [b[1] - a[1], a[0] - b[0]], l = hypot(...q) || 1, N = [-q[0] / l, -q[1] / l], h = 1.75 * min(1, i / 3, (n - i) / 3), P = (p, s, y) => [p[0] - o.x + N[0] * s, W.h(p[0], p[1]) - o.y + y, p[1] - o.z + N[1] * s];
  for (const s of [-.18, .18]) k.s('rough', 0xb0aba0).q(P(a, s, -1.2), P(b, s, -1.2), P(b, s, h), P(a, s, h), [N[0] * s, 0, N[1] * s]); k.s('concrete', 0xc1bcb1).q(P(a, -.24, h), P(b, -.24, h), P(b, .24, h), P(a, .24, h), [0, 1, 0]); for (const s of [-.24, .24]) k.q(P(a, s, h - .14), P(b, s, h - .14), P(b, s, h), P(a, s, h), [N[0] * s, 0, N[1] * s]); } }

export function build(ctx) {
  const { group, tex, solids } = ctx, add = q => { const make = q.make; q.make = (k, n) => make(k, n, q); const s = new Spot(q, tex); group.add(s); return s; };
  const y = W.h(MON.x, MON.z); add({ ...MON, y, r: 8, show: 330, make: horseman }); add({ x: RND.x + 6, z: RND.z + 12, y, r: 40, show: 190, make: garden, plants: gardenPlants }); ctx.place?.('saakadze', MON.x, MON.z, y);
  add({ ...GAS, y: GY, r: 16, show: 230, make: station }); const L = bank(); if (L.length > 2) { const m = L[L.length >> 1]; add({ x: m[0], z: m[1], y: W.h(...m), r: 34, show: 200, make: holding }); for (let i = 1; i < L.length; i++) stopWall(solids, L[i - 1], L[i], .3); }
  if (globalThis.document) for (const [t, w, u, z, r, h] of [['ROMPETROL', 6, -.6, 10.48, 0, .8], ['ROMPETROL', 6, .6, -10.48, PI, .8]]) { const e = sign(t, w, h, { color: 0xf2f2f0 }), p = GL.to(u, z); e.position.set(p[0], GY + 5.73, p[1]); e.rotation.y = GAS.a + r; group.add(e); }
  ring(solids, [[-3, -3.5], [3, -3.5], [3, 3.5], [-3, 3.5]].map(p => ML.to(...p)), .4); for (const [x, z] of [...BOWS, ...GLOBES]) { solids.push([x, z, .18]); } for (const [x, z] of BOWS) spot(x, z, 12); for (const [x, z] of GLOBES) spot(x, z, 6); for (const z of [-6, 0, 6]) spot(...GL.to(0, z), 9);
  for (const x of [-3.6, 3.6]) for (const z of [-6, 6, -2.6, 2.6]) solids.push([...GL.to(x, z), .8]); ring(solids, [[8.6, -6.9], [16.6, -6.9], [16.6, 4.1], [8.6, 4.1]].map(p => GL.to(...p)), .3);
  for (const [a, b] of [[[-8.9, -10.9], [8.9, -10.9]], [[-8.9, -10.9], [-8.9, 4]]]) stopWall(solids, GL.to(...a), GL.to(...b), .25);
}
export function update() { }
// { "p": { "what": "horse" | "gas" } }: one by itself on flat ground
export async function lab({ scene, tex, p }) { W.h = () => 0; const gas = p.what === 'gas', o = { x: 0, y: 0, z: 0, a: 0, r: 8, make: null }; o.make = (k, n) => (gas ? station : horseman)(k, n, o); const s = new Spot(o, tex); scene.add(s); s.updateMatrixWorld(true); }
