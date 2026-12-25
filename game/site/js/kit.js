// Small helpers for making models by hand out of coloured parts.
import * as T from '../lib/three.module.js';
export class Kit {
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; this.n = 0; this.m = new T.Matrix4(); this.c = new T.Color(1, 1, 1); this.stack = []; }
  color(h) { this.c = h.isColor ? h : new T.Color(h); return this; }
  at(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { this.m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z); if (this.stack.length) this.m.premultiply(this.stack.at(-1)); return this; }
  push(x, y, z, ry = 0, rx = 0, rz = 0) { this.at(x, y, z, ry, rx, rz); this.stack.push(this.m.clone()); return this; }
  pop() { this.stack.pop(); return this; }
  add(g) { const p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(this.m), b = this.n; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(this.m); this.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z); this.C.push(this.c.r, this.c.g, this.c.b); } if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(b + g.index.array[i]); else for (let i = 0; i < p.count; i++) this.I.push(b + i); this.n += p.count; return this; }
  box(w, h, d) { return this.add(new T.BoxGeometry(w, h, d)); }
  cyl(r, r2, h, s = 12, open = false) { return this.add(new T.CylinderGeometry(r2, r, h, s, 1, open)); }
  ball(r, s = 12, sy = 1) { const g = new T.SphereGeometry(r, s, Math.max(6, s * .7 | 0)); if (sy !== 1) { g.scale(1, sy, 1); g.computeVertexNormals(); } return this.add(g); }
  dome(r, s = 20, sy = 1) { const g = new T.SphereGeometry(r, s, 10, 0, 6.2832, 0, Math.PI / 2); g.scale(1, sy, 1); return this.add(g); }
  torus(r, t, a = 6.2832, s = 24, q = 8) { return this.add(new T.TorusGeometry(r, t, q, s, a)); }
  lathe(pts, s = 20) { return this.add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), s)); }
  // A tube through points, with a radius at each
  tube(pts, r, s = 8, seg = 0) { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = seg || pts.length * 5, f = c.computeFrenetFrames(n), P = [], N = [], I = []; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), q = i / n * (Array.isArray(r) ? r.length - 1 : 1), a = Math.min(q | 0, (r.length || 1) - 2), R = Array.isArray(r) ? r[a] + (r[a + 1] - r[a]) * (q - a) : r; for (let j = 0; j <= s; j++) { const t = j / s * 6.2832, x = f.normals[i].clone().multiplyScalar(Math.cos(t)).addScaledVector(f.binormals[i], Math.sin(t)); N.push(x.x, x.y, x.z); P.push(o.x + x.x * R, o.y + x.y * R, o.z + x.z * R); if (i < n && j < s) { const k = i * (s + 1) + j; I.push(k, k + 1, k + s + 1, k + 1, k + s + 2, k + s + 1); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return this.add(g); }
  // A capsule between two points
  limb(a, b, r, r2 = r, s = 10) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), l = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), P = []; for (let i = 0; i <= 4; i++) { const t = -Math.PI / 2 + i / 4 * Math.PI / 2; P.push([Math.max(1e-4, Math.cos(t) * r), Math.sin(t) * r]); } for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; P.push([Math.max(1e-4, Math.cos(t) * r2), l + Math.sin(t) * r2]); } const o = this.m.clone(); this.m = o.clone().multiply(new T.Matrix4().compose(A, q, new T.Vector3(1, 1, 1))); this.lathe(P, s); this.m = o; return this; }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); return g; }
  mesh(mat) { const m = new T.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = true; return m; }
}
export const paint = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: .75, ...o });
