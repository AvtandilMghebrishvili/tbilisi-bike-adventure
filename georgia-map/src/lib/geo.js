// Geometry and estimates shared by the page and the server. Polygons are [[lon,lat],…] rings; a shape is a list of {out, holes}.
const D = Math.PI / 180, R = 6371.0072;
export function ringArea(r) { // km², equal-area projection
  let s = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * D * (Math.sin(r[i][1] * D) + Math.sin(r[j][1] * D));
  return Math.abs(s) * R * R / 2;
}
export const area = shape => shape.reduce((s, p) => s + ringArea(p.out) - p.holes.reduce((h, r) => h + ringArea(r), 0), 0);
export function inRing(x, y, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }
  return c;
}
export const inside = (x, y, shape) => shape.some(p => inRing(x, y, p.out) && !p.holes.some(h => inRing(x, y, h)));
export function bbox(shape) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const p of shape) for (const [x, y] of p.out) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; }
  return [a, b, c, d];
}
export function samples(shape, n = 24) { // points spread evenly inside
  const [a, b, c, d] = bbox(shape), o = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = a + (i + .5) / n * (c - a), y = b + (j + .5) / n * (d - b); if (inside(x, y, shape)) o.push([x, y]); }
  return o.length ? o : [centre(shape)];
}
export function centre(shape) {
  const p = shape.reduce((m, q) => ringArea(q.out) > ringArea(m.out) ? q : m), [a, b, c, d] = bbox([p]), x = (a + c) / 2, y = (b + d) / 2;
  if (inside(x, y, [p])) return [x, y];
  let best = p.out[0], bd = 1e9;
  for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const u = a + i / 16 * (c - a), v = b + j / 16 * (d - b), e = Math.hypot(u - x, v - y); if (e < bd && inside(u, v, [p])) { bd = e; best = [u, v]; } }
  return best;
}
// share of `shape` already covered by any of `others`
export function covered(shape, others, n) { const s = samples(shape, n); return s.filter(([x, y]) => others.some(o => inside(x, y, o))).length / s.length; }
// share of `shape` held by someone else. Places in `open` are shared: anyone may join there, so they never block.
export function blocked(shape, held, open, n) { const s = samples(shape, n); return s.filter(([x, y]) => held.some(o => inside(x, y, o)) && !open.some(o => inside(x, y, o))).length / s.length; }
export const unitShape = u => u.p.map(r => ({ out: r[0], holes: r.slice(1) }));
export function circle(lon, lat, km, n = 20) { const o = []; for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI; o.push([+(lon + Math.cos(t) * km / (111.32 * Math.cos(lat * D))).toFixed(5), +(lat + Math.sin(t) * km / 111.06).toFixed(5)]); } return o; }
// What a claim covers. ref: {t:'region',id} | {t:'units',ids} | {t:'poly',polys:[ring,…]}
export function shapeOf(ref, units) {
  if (ref.t === 'region') return units.filter(u => u.r === ref.id).flatMap(unitShape);
  if (ref.t === 'units') return ref.ids.flatMap(i => unitShape(units[i]));
  return ref.polys.map(out => ({ out, holes: [] }));
}
// half-plane clip: keep a·x+b·y<=c
function clip(r, a, b, c) {
  const o = [];
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], d = a * p[0] + b * p[1] - c, e = a * q[0] + b * q[1] - c;
    if (d <= 0) o.push(p);
    if (d < 0 && e > 0 || d > 0 && e < 0) { const t = d / (d - e); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return o;
}
const cut = (shape, a, b, c) => shape.map(p => ({ out: clip(p.out, a, b, c), holes: p.holes.map(h => clip(h, a, b, c)).filter(h => h.length > 2) })).filter(p => p.out.length > 2 && ringArea(p.out) > .02);
// Split into n parts with about equal work. pts: [lon,lat,weight]
export function split(shape, pts, n) {
  if (n < 2) return [shape];
  const k = Math.floor(n / 2), kx = Math.cos(42 * D); let sw = 0, mx = 0, my = 0;
  for (const [x, y, w] of pts) { sw += w; mx += x * kx * w; my += y * w; } mx /= sw; my /= sw;
  let xx = 0, yy = 0, xy = 0; for (const [x, y] of pts) { const u = x * kx - mx, v = y - my; xx += u * u; yy += v * v; xy += u * v; }
  const t = .5 * Math.atan2(2 * xy, xx - yy), a = Math.cos(t) * kx, b = Math.sin(t), q = pts.map(p => [a * p[0] + b * p[1], p[2], p]).sort((p, r) => p[0] - r[0]);
  let s = 0, i = 0; while (i < q.length - 1 && (s += q[i][1]) < sw * k / n) i++;
  const c = q[i][0], lo = q.filter(p => p[0] <= c).map(p => p[2]), hi = q.filter(p => p[0] > c).map(p => p[2]);
  if (!hi.length || !lo.length) return [shape];
  return [...split(cut(shape, a, b, c), lo, k), ...split(cut(shape, -a, -b, -c), hi, n - k)];
}
export function simplify(r, max) { // drop the least important corners until max remain
  r = r.slice(); const w = i => { const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length]; return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])); };
  while (r.length > max) { let m = 0, v = 1e9; for (let i = 0; i < r.length; i++) { const e = w(i); if (e < v) { v = e; m = i; } } r.splice(m, 1); }
  return r;
}
// Estimate, scaled from the measured Tbilisi build. 90% of the work follows buildings, 10% follows area: our assumption.
export const BASE = { usd: 594.5, buildings: 159346, km2: 399.6, week: 2045, month: 200 };
export function estimate(km2, buildings) {
  const usd = Math.max(15, BASE.usd * (.9 * buildings / BASE.buildings + .1 * km2 / BASE.km2)), weeks = usd / BASE.week;
  return { usd, week: weeks * 100, plan: weeks * BASE.month * 12 / 52 };
}
