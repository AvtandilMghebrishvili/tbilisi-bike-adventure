// Left bank: what stands between the houses. The stadium's fence of tall concrete piers, Mushtaidi garden's railing and gates, Expo Georgia's overgrown fence,
// the stone fence on Tsereteli avenue below the church, the terrace over Uznadze street, the hall with the mosaic front on Aghmashenebeli avenue,
// the lawn with its stone figure on Saarbruecken square, the bushes on Marjanishvili square.
// Lines come from the open map (metres from Freedom Square), heights and shapes from street photographs. Built with the kit of stadium.js, no files.
import { W } from '../world.js';
import { Mk, Spot, lawn, trees, free, inHouse, cleared, rnd } from './stadium.js';
import { wall as stopWall, walls } from '../solids.js';
import { fell } from './oldchurches.js';
const H = Math.hypot, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), h = (x, z) => W.h ? W.h(x, z) : 0;

// st: kind; P: the line; g: corners of the line with a gate
const LINES = [
  { id: 'dinamo', st: 'arena', P: [[-853.3, -3279.5], [-859.9, -3294.1], [-870.4, -3317.7], [-875.7, -3333.7], [-906.8, -3405.3], [-921.5, -3434.8], [-935.4, -3453], [-947, -3459.2], [-962.2, -3459.9], [-963.7, -3464.8], [-1043.6, -3425.1], [-1057.1, -3417.9], [-1049.9, -3401.2], [-1061.4, -3390.3], [-1080.4, -3368.1], [-1080.3, -3361.4], [-1084.9, -3352.1], [-1125.6, -3328], [-1193.2, -3290]], g: [4, 9] },
  { id: 'dinamo', st: 'arena', P: [[-836.3, -3242.1], [-836.4, -3234.6], [-843.8, -3219.4], [-840.9, -3216.5], [-844.9, -3213.3], [-950.9, -3161.7], [-978, -3148.4], [-1018.7, -3128.1]], g: [5] },
  { id: 'mushtaidi', st: 'bars', P: [[-1387.8, -3153.7], [-1338.4, -3059.1], [-1294.2, -3083.5], [-1273, -3052.4], [-1229.9, -3078], [-1199.5, -3026.1], [-1170.7, -3041], [-1189.3, -3076.7], [-1150.8, -3098.6], [-1122.5, -3114.9], [-1121.6, -3119.4], [-1127, -3128.6], [-1175.9, -3213], [-1180, -3221.1], [-1228.6, -3306.8], [-1256.3, -3355.5], [-1298.6, -3429.8], [-1321.8, -3438.9], [-1349.6, -3439.6], [-1372.4, -3426.9], [-1423.6, -3400.5], [-1457.9, -3379.5], [-1454.4, -3372], [-1463.4, -3356.7], [-1446.6, -3285.5], [-1421.1, -3218.1], [-1415.4, -3207.2]], g: [6, 11, 13] },
  { id: 'expo', st: 'ivy', P: [[-1801.1, -5208.2], [-1832.3, -5286], [-1859.6, -5346.6], [-1873.7, -5384.8], [-1888.3, -5428.8], [-1894.5, -5454.7], [-1913.5, -5549.6], [-1985.2, -5534.6], [-2023.8, -5526.6], [-2019.3, -5504.6], [-2062.9, -5475.4], [-2142.4, -5458.8], [-2127.5, -5392.7]], g: [2, 3] },
  { id: 'tsereteli', st: 'stone', P: [[-1301.9, -3919.3], [-1311.1, -3980.3], [-1261, -4002.2], [-1255.9, -4005], [-1263.2, -4020.8], [-1289.9, -4014.8], [-1309.7, -4019.1], [-1357.1, -3998.2]], g: [3] },
  { id: 'tsereteli', st: 'stone', P: [[-1264.6, -4024.6], [-1281.4, -4060.6], [-1283.3, -4065.2], [-1290.5, -4062.3]], g: [0] }];   // the churchyard, gate by the old fence's corner
const ST = {   // step between piers, pier width and height, plinth height, bars from–to, gap between bars, colours
  arena: { d: 5.6, w: .72, H: 3.25, pl: .42, top: 2.75, s: .16, pc: 0xa8a49a, bc: 0x33463c, cap: 1 },
  bars: { d: 3.1, w: .1, H: 2.2, pl: .45, top: 2.1, s: .15, pc: 0x2a2d2b, bc: 0x2a2d2b, plc: 0xa7a08f },
  ivy: { d: 6.2, w: .55, H: 2.85, pl: .4, top: 2.3, s: .15, pc: 0xa08a72, bc: 0x343a34, cap: 1, ivy: 1 },
  stone: { d: 4.4, w: .5, H: 2.1, pl: .95, top: 1.85, s: .15, pc: 0xb09c80, bc: 0x26292a, plc: 0xaea48f, cap: 1 } };

// Cuts a line into panels [ax, az, bx, bz, kind]; kind 0 fence, 1 gate. A panel that would stand in a road, a path or a house is left open
const panels = L => { if (L.Q) return L.Q; const q = L.Q = [], s = ST[L.st]; for (let i = 1; i < L.P.length; i++) { let [ax, az] = L.P[i - 1], [bx, bz] = L.P[i]; const l = H(bx - ax, bz - az); if (l < .8) continue; const dx = (bx - ax) / l, dz = (bz - az) / l, a0 = L.g.includes(i - 1) && l > 9 ? 5.2 : 0; if (a0) q.push([ax, az, ax + dx * a0, az + dz * a0, 1]); const n = Math.max(1, Math.round((l - a0) / s.d)), t = (l - a0) / n; for (let j = 0; j < n; j++) { const u = a0 + t * j, v = u + t, k = [ax + dx * u, az + dz * u, ax + dx * v, az + dz * v, 0], ok = f => { const x = k[0] + (k[2] - k[0]) * f, z = k[1] + (k[3] - k[1]) * f; return free(x, z, .25) && !inHouse(x, z); }; if (ok(.05) && ok(.35) && ok(.65) && ok(.95)) q.push(k); } } return q; };

const pier = (k, x, y, z, a, w, H_, col, cap, near) => { k.push(x, y, z, a); k.s('ashlar', col, .02).box(-w / 2, w / 2, -.6, H_ - .22, -w / 2, w / 2, 'bt'); if (cap) { const o = w / 2 + .09; k.box(-o, o, H_ - .22, H_ - .08, -o, o, near ? '' : 'b').box(-w / 2, w / 2, H_ - .08, H_, -w / 2, w / 2); if (near) k.box(-w / 2 - .05, w / 2 + .05, -.6, .32, -w / 2 - .05, w / 2 + .05, 'b'); } else k.box(-w / 2, w / 2, H_ - .22, H_, -w / 2, w / 2); k.pop(); };
const fence = id => function* (k, near) {
  const o = SITE[id]; let c = 0; k.ao = near ? (x, y) => 1 : null;
  for (const L of LINES) { if (L.id !== id) continue; const s = ST[L.st], Q = panels(L); let end = null;
    for (const q of Q) {
      const [ax, az, bx, bz, gate] = q, l = H(bx - ax, bz - az), a = Math.atan2(-(bz - az), bx - ax), ya = h(ax, az) - o.y, yb = h(bx, bz) - o.y, X = ax - o.x, Z = az - o.z, big = L.st === 'arena' ? 1.25 : L.st === 'bars' ? .7 : .62, gh = L.st === 'arena' ? 4.2 : L.st === 'bars' ? 3.6 : 2.7;
      const P = (x, y, z) => { const [px, pz] = [bx - o.x, bz - o.z]; pier(k, x ? px : X, x ? yb : ya, x ? pz : Z, a, gate ? big : s.w, gate ? gh : s.H, gate && L.st === 'bars' ? 0xb9ae98 : s.pc, gate || s.cap, near); };
      if (gate || !end || H(end[0] - ax, end[1] - az) > .1 || L.st !== 'bars' && !end[2]) P(0); P(1); end = [bx, bz, gate];
      k.push(X, 0, Z, a); const m = gate ? big / 2 : s.w / 2, y = u => ya + (yb - ya) * u / l;
      if (gate) { // two leaves standing open, turned in by the piers
        if (near) for (const e of [0, 1]) { k.push(e ? l - m : m, y(e ? l : 0), 0, e ? 1.25 : Math.PI - 1.25 + Math.PI); k.s('metal', s.bc); const w = l / 2 - m, d = e ? -1 : 1; for (let i = 0; i <= 12; i++) { const u = d * w * i / 12, t = 2.2 + .35 * Math.sin(i / 12 * Math.PI / 2); k.box(u - .014, u + .014, .1, t, -.014, .014, 'b'); } for (const v of [.18, 1.1, 2.1]) k.box(Math.min(0, d * w), Math.max(0, d * w), v, v + .05, -.02, .02); k.pop(); }
      } else {
        const wall = (z0, z1, lo, hi) => { k.q([m, ya + lo, z1], [l - m, yb + lo, z1], [l - m, yb + hi, z1], [m, ya + hi, z1], [0, 0, 1]).q([m, ya + lo, z0], [l - m, yb + lo, z0], [l - m, yb + hi, z0], [m, ya + hi, z0], [0, 0, -1]).q([m, ya + hi, z0], [l - m, yb + hi, z0], [l - m, yb + hi, z1], [m, ya + hi, z1], [0, 1, 0]); };
        k.s(L.st === 'stone' ? 'rough' : 'concrete', s.plc ?? s.pc); wall(-.17, .17, -.6, s.pl);
        const sheet = L.st === 'arena' && (c * 7 + 3) % 11 < 3; k.s('metal', sheet ? 0x2f7258 : s.bc);
        if (sheet) { wall(-.02, .02, s.pl + .08, s.top); if (near) for (let u = m + .3; u < l - m; u += .3) k.box(u - .02, u + .02, y(u) + s.pl + .08, y(u) + s.top, .02, .045, 'kb'); }
        else if (near) { const n = Math.max(2, Math.round((l - 2 * m) / s.s)); for (let i = 1; i < n; i++) { const u = m + (l - 2 * m) * i / n, e = i % 2 ? .1 : .02; k.box(u - .012, u + .012, y(u) + s.pl - .02, y(u) + s.top + e, -.012, .012, 'b'); } wall(-.02, .02, s.pl + .12, s.pl + .17); wall(-.02, .02, s.top - .16, s.top - .11); }
        else if (L.st === 'ivy') { k.s('dark', 0x33422a); wall(-.1, .1, s.pl, s.top); }
      }
      k.pop(); if (++c % 9 === 0) yield;
    } }
};

// ---- the terrace: garages and stores behind rusticated piers under a balcony-like garden with an iron balustrade, 4.6 m above Uznadze street
const TR = [[84, -1069.7], [140.7, -1051.8], [156.1, -1046.2], [195.1, -1030.1], [221, -1018.8]], UP = 4.6, DEEP = 12, DP = [6.7, 2.7, 2.7, 2.2, 2.2], deep = (i, t) => DP[i - 1] + (DP[i] - DP[i - 1]) * t /* up to the kerb of Pasteur Street */, tr = [];
const terrace = function* (k, near) {
  const o = SITE.terrace; let q = 0; k.ao = near ? (x, y, z, ny) => ny < -.5 ? .5 : 1 : null;
  for (let i = 1; i < TR.length; i++) {
    const [ax, az] = TR[i - 1], [bx, bz] = TR[i], l = H(bx - ax, bz - az), a = Math.atan2(-(bz - az), bx - ax), n = Math.max(2, Math.round(l / 6.4)), w = l / n;
    for (let j = 0; j < n; j++, q++) {
      const at = t => [ax + (bx - ax) * t, az + (bz - az) * t], A = at(j / n), B = at((j + 1) / n), M = at((j + .5) / n), nx = (bz - az) / l, nz = -(bx - ax) / l, gA = h(A[0] - nx * 2, A[1] - nz * 2), gB = h(B[0] - nx * 2, B[1] - nz * 2), da = deep(i, j / n), db = deep(i, (j + 1) / n), y0 = Math.min(gA, gB) - o.y - .5, ta = lev(A) - o.y, tb = lev(B) - o.y;
      k.push(A[0] - o.x, 0, A[1] - o.z, a);     // here z looks out over the street
      const base = (gA + gB) / 2 - o.y, top = Math.min(ta, tb) - .55, f = [{ fill: 'dark', w: 2.7, h: 2.6 }, null, { fill: 'dark', w: 2, h: 1.1, u: 1.7 }, { fill: 'gate', w: 2.8, h: 2.7, fr: 0x40443f }][(q * 5 + 1) % 4];
      k.s('plaster', 0xc6bda9, .02).pan(.5, w - .5, y0, top, f && { x: w / 2, y: base + (f.u || .05), w: f.w, h: Math.min(f.h, top - base - .7), d: .22, fill: f.fill, fr: f.fr });
      if (near && f && !f.u && f.fill === 'dark') { k.s('metal', 0x4a4c48); for (let v = .2; v < 2.5; v += .16) k.box(w / 2 - 1.3, w / 2 + 1.3, base + v, base + v + .1, -.18, -.12, 'k'); }
      k.s('ashlar', 0xc2b79f, .02).box(-.5, .5, y0, ta - .5, -.1, .24, 'kbt'); if (near) for (let v = base + .55; v < ta - .7; v += .55) k.with('dark', 0x5d574b, () => k.box(-.5, .5, v, v + .035, .24, .243, 'kbt'));
      const strip = (z0, z1, lo, hi, p0 = 0, p1 = w) => { const Y = u => ta + (tb - ta) * u / w; k.q([p0, Y(p0) + lo, z1], [p1, Y(p1) + lo, z1], [p1, Y(p1) + hi, z1], [p0, Y(p0) + hi, z1], [0, 0, 1]).q([p0, Y(p0) + lo, z0], [p1, Y(p1) + lo, z0], [p1, Y(p1) + hi, z0], [p0, Y(p0) + hi, z0], [0, 0, -1]).q([p0, Y(p0) + hi, z0], [p1, Y(p1) + hi, z0], [p1, Y(p1) + hi, z1], [p0, Y(p0) + hi, z1], [0, 1, 0]).q([p0, Y(p0) + lo, z0], [p1, Y(p1) + lo, z0], [p1, Y(p1) + lo, z1], [p0, Y(p0) + lo, z1], [0, -1, 0]); };
      k.s('concrete', 0xaaa08d).q([0, top, -.02], [w, top, -.02], [w, tb - .3, -.02], [0, ta - .3, -.02], [0, 0, 1]); strip(-.3, .34, -.6, -.32); strip(-.3, .62, -.32, 0);
      k.s('pave', 0x9a9385).q([0, ta, -da], [w, tb, -db], [w, tb, 0], [0, ta, 0], [0, 1, 0]); k.s('plaster', 0xb5ac99).q([0, y0, -da], [w, y0, -db], [w, tb, -db], [0, ta, -da], [0, 0, -1]);
      if (!q) k.q([0, y0, -da], [0, y0, 0], [0, ta, 0], [0, ta, -da], [-1, 0, 0]); if (i === TR.length - 1 && j === n - 1) k.q([w, y0, -db], [w, y0, 0], [w, tb, 0], [w, tb, -db], [1, 0, 0]);
      k.s('ashlar', 0x6f675a).box(-.34, .34, ta, ta + 1.3, .0, .5, 'b'); k.s('metal', 0x3b352e); strip(.2, .34, 1.02, 1.12, .34, w - .34); strip(.22, .32, .08, .15, .34, w - .34);
      if (near) { const N = Math.round((w - .7) / .34); for (let b = 0; b < N; b++) { const u = .34 + (w - .68) * (b + .5) / N, g = (w - .68) / N, Y = ta + (tb - ta) * u / w; k.box(u - .035, u + .035, Y + .12, Y + .72, .24, .3, 'bt'); for (const s of [-1, 1]) k.bar([u, Y + .7, .27], [u + s * g * .32, Y + .88, .27], .05, 3).bar([u + s * g * .32, Y + .88, .27], [u + s * g / 2, Y + 1.03, .27], .05, 3); } }
      else { k.s('dark', 0x4a443b); strip(.26, .28, .15, 1.02, .34, w - .34); }
      k.pop(); if (q % 2) yield;
    }
  }
};
// a tree under the terrace?
const under = (x, z) => { for (let i = 1; i < TR.length; i++) { const [ax, az] = TR[i - 1], [bx, bz] = TR[i], l = H(bx - ax, bz - az), u = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l, v = ((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l; if (u > -1 && u < l + 1 && v > -1 && v < DEEP + 1) return true; } return false; };
const lev = p => { if (!tr.length) for (const [x, z] of TR) tr.push(h(x, z) + UP); let b = 0, bd = 1e9, v = 0; for (let i = 1; i < TR.length; i++) { const [ax, az] = TR[i - 1], [bx, bz] = TR[i], l2 = (bx - ax) ** 2 + (bz - az) ** 2, t = cl(((p[0] - ax) * (bx - ax) + (p[1] - az) * (bz - az)) / l2), d = H(ax + (bx - ax) * t - p[0], az + (bz - az) * t - p[1]); if (d < bd) { bd = d; v = tr[i - 1] + (tr[i] - tr[i - 1]) * t; } } return v; };

// ---- planting: beds in the squares, the ivy on Expo Georgia's fence
const put = (L, t, x, z, a, s, up = 0) => (L[t] ||= []).push([x, h(x, z) - .04 + up, z, a, s, 0, 0, 1]);
const SAAR = [257, -1036.4], MARJ = [-350, -1806];
const marjPlants = () => { const L = {}; for (let r = 0; r < 4; r++) for (let i = 0; i < 1 + r * 6; i++) { const a = i / (1 + r * 6) * 6.283, x = MARJ[0] + Math.sin(a) * r * 2.1, z = MARJ[1] + Math.cos(a) * r * 2.1; if (free(x, z, .7)) put(L, (i + r) % 3 ? 'boxball' : 'bush', x, z, a, (i + r) % 3 ? 1.35 : 1); } return L; };
const ivyPlants = () => { const L = {}; for (const q of panels(LINES.find(l => l.st === 'ivy'))) { if (q[4]) continue; const l = H(q[2] - q[0], q[3] - q[1]), dx = (q[2] - q[0]) / l, dz = (q[3] - q[1]) / l; for (let u = .6; u < l; u += 1.35) if ((q[0] * 13 + u * 7 | 0) % 6) put(L, 'hedge', q[0] + dx * u - dz * .3, q[1] + dz * u + dx * .3, Math.atan2(-dz, dx), 1.75, .5); } return L; };

// A draped figure of pale stone, 3.4 m with its block
const saar = function* (k, near) { k.s('concrete', 0xc4b08c, .03).box(-.75, .75, -.4, .3, -.75, .75, 'b').lathe(0, 0, [[.62, .3], [.66, .7], [.55, 1.3], [.58, 1.9], [.5, 2.3], [.3, 2.6], [.17, 2.72]], near ? 20 : 8, { soft: 1 }).lathe(0, .04, [[0, 2.62], [.19, 2.74], [.26, 2.95], [.22, 3.2], [0, 3.36]], near ? 16 : 6, { soft: 1 }); if (near) for (let i = 0; i < 14; i++) { const a = i * .45; k.bar([Math.sin(a) * .62, .32, Math.cos(a) * .62], [Math.sin(a + .8) * .53, 2.2, Math.cos(a + .8) * .53], .07, 5); } };

// ---- the hall on Aghmashenebeli avenue: two glazed floors and, above them, a windowless box covered with relief ceramics. The pattern is made here by chance, it is not a copy of the artist's work
const MW = 22.4, MH = 18.4, MB = 6.7, MD = 13;
const mosaic = function* (k, near) {
  k.s('concrete', 0xa9a49a).box(-MW, MW, MB, MH, -MD, 0, 'b').box(-MW, MW, -1.5, MB, -MD, -1.6, 'btf'); k.s('concrete', 0x8f8a80).q([-MW, MB, -1.6], [MW, MB, -1.6], [MW, MB, 0], [-MW, MB, 0], [0, -1, 0]);
  const n = 11, w = 2 * MW / n; for (let i = 0; i < n; i++) { const x = -MW + w * (i + .5); k.push(x, 0, -1.6); k.s('concrete', 0xc4c0b6).pan(-w / 2, w / 2, -1.5, 3.5, { x: 0, y: .05, w: w - .5, h: 3.1, d: .2, fill: i % 4 === 1 ? 'door' : 'win', fr: 0x35383a, dr: 0x35383a, mul: 3 }).pan(-w / 2, w / 2, 3.5, MB, { x: 0, y: 4, w: w - .5, h: 2.2, d: .2, fill: 'win', fr: 0x35383a, mul: 3 }); k.pop(); k.s('concrete', 0xbdb8ac).box(x - w / 2 - .2, x - w / 2 + .2, -1.5, MB, -.5, -.1, 'tb'); } yield;
  k.s('concrete', 0xcac6bb).box(-MW - .4, MW + .4, 3.45, 3.75, -1.6, 2.6, '').box(-MW - .1, MW + .1, MH, MH + .3, -MD, .35, ''); k.s('ceramic', 0x74291a, .02).q([-MW, MB, .06], [MW, MB, .06], [MW, MH, .06], [-MW, MH, .06], [0, 0, 1]);
  const C = [0x1d2030, 0x232838, 0x2a2350, 0x2c3a44, 0xb8451c, 0xc9551f, 0xc9551f, 0xd06a24, 0xb8451c, 0xc98a3a, 0x2f5d70, 0xa59a88], N = near ? 2300 : 200, big = near ? 1 : 2.6; let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) { const x = (R() * 2 - 1) * (MW - .9 * big), y = MB + .7 * big + R() * (MH - MB - 1.4 * big), r = (.22 + R() * .45) * big, a0 = R() * 6.28, sp = .9 + R() * 2.4, th = r * (.3 + R() * .35), z = .08 + (i % 7) * .012, d = near ? .05 + R() * .09 : 0, m = near ? 5 : 3; k.s('ceramic', C[R() * C.length | 0], .02);
    const at = (t, q, zz) => [x + Math.cos(a0 + sp * t) * q, y + Math.sin(a0 + sp * t) * q, zz], wd = t => th * Math.sin(Math.PI * (.12 + .76 * t)); for (let j = 0; j < m; j++) { const t = j / m, u = (j + 1) / m, A = at(t, r + wd(t) / 2, z + d), B = at(u, r + wd(u) / 2, z + d), D = at(u, r - wd(u) / 2, z + d), E = at(t, r - wd(t) / 2, z + d); k.q(A, B, D, E, [0, 0, 1]); if (near) k.q(at(t, r + wd(t) / 2, z), at(u, r + wd(u) / 2, z), B, A, [Math.cos(a0 + sp * t), Math.sin(a0 + sp * t), 0]); } if (i % 120 === 119) yield; }
};
const HALL = [-148.6, -1581.1];     // the one-storey shed of the open map that stands for the hall
const MO = (() => { const a = [-168.5, -1596], b = [-145.1, -1557.1]; return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, a: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) }; })();

const SITE = {
  dinamo: { x: -1000, z: -3300, r: 215, make: fence('dinamo') }, mushtaidi: { x: -1290, z: -3230, r: 260, make: fence('mushtaidi') },
  expo: { x: -1960, z: -5380, r: 240, make: fence('expo'), plants: ivyPlants }, tsereteli: { x: -1305, z: -3990, r: 90, make: fence('tsereteli') },
  terrace: { x: 152, z: -1047, r: 75, make: terrace }, saar: { x: SAAR[0], z: SAAR[1], r: 6, make: saar }, mosaic: { x: MO.x, z: MO.z, a: MO.a, r: 24, make: mosaic }, marj: { x: MARJ[0], z: MARJ[1], r: 6, make: function* () { }, plants: marjPlants } };
// conifers of the churchyard on Tsereteli avenue, along the inside of its fence
const YARD = [[-1270.6, -4030.4, 45], [-1273.6, -4036.6, 45], [-1276.4, -4042.8, 43], [-1279.6, -4049.2, 45], [-1282.6, -4055.6, 43], [-1281, -4037, 45], [-1284.5, -4044, 43], [-1288.2, -4051.6, 45]];
export const ids = [];
export const clear = cleared([[HALL[0], HALL[1], 3]], () => { fell((x, z) => H(x - SAAR[0], z - SAAR[1]) < 6 || under(x, z), [[90, -1070, 400]]); trees(YARD.filter(([x, z]) => !inHouse(x, z) && free(x, z, .8))); lawn(Array.from({ length: 20 }, (_, i) => [SAAR[0] + Math.sin(i / 20 * 6.283) * 5.9, SAAR[1] + Math.cos(i / 20 * 6.283) * 5.9])); });
export function build({ group, tex, solids }) {
  for (const o of Object.values(SITE)) { o.y = h(o.x, o.z); group.add(new Spot(o, tex)); }
  for (const L of LINES) for (const q of panels(L)) if (!q[4]) stopWall(solids, [q[0], q[1]], [q[2], q[3]], .3); else for (const e of [0, 2]) solids.push([q[e], q[e + 1], L.st === 'arena' ? .75 : .45]);
  walls(solids, (u, v) => [MO.x + Math.cos(MO.a) * u + Math.sin(MO.a) * v, MO.z - Math.sin(MO.a) * u + Math.cos(MO.a) * v], -MW, -MD, MW, -1.2, .5); solids.push([SAAR[0], SAAR[1], .9]);
  for (let i = 1; i < TR.length; i++) { const [a, b] = [TR[i - 1], TR[i]], l = H(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], p = DP[i - 1] - .5, q = DP[i] - .5, A = [a[0] + n[0] * p, a[1] + n[1] * p], B = [b[0] + n[0] * q, b[1] + n[1] * q]; stopWall(solids, a, b, .4); stopWall(solids, A, B, .5); if (i === 1) stopWall(solids, a, A, .4); if (i === TR.length - 1) stopWall(solids, b, B, .4); }
}
export function update() { }
// { "p": { "what": "dinamo" } }
export async function lab({ scene, tex, p }) { const o = SITE[p.what || 'terrace']; o.y = 0; const s = new Spot({ ...o, x: 0, z: 0, show: p.far ? -1 : 900 }, tex); scene.add(s); }
