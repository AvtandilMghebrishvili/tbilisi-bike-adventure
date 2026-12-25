// Loaded before everything else: a lost connection or an older browser must not keep the city shut.
import { ImageLoader } from '../lib/three.module.js';

const wait = t => new Promise(r => setTimeout(r, t)), TRIES = 4, own = u => { try { return new URL(u, document.baseURI).origin === location.origin; } catch { return false; } };
// Our own files are asked for again when they do not come: after .5, 1.5 and 4 seconds, and after 25 seconds without any answer
const ask = globalThis.fetch.bind(globalThis);
globalThis.fetch = async (u, o) => {
  const url = typeof u === 'string' ? u : u?.href || u?.url; if (!url || o?.method || o?.signal || !own(url)) return ask(u, o);
  for (let i = 0; ; i++) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 25000 * (i + 1));
    try { const r = await ask(u, { ...o, signal: c.signal }); clearTimeout(t); if (r.ok || i + 1 >= TRIES || r.status < 500 && r.status !== 408 && r.status !== 429) return r; } catch (e) { clearTimeout(t); if (i + 1 >= TRIES) throw e; }
    await wait([500, 1500, 4000][i]);
  }
};
// Pictures too
const load = ImageLoader.prototype.load;
ImageLoader.prototype.load = function (u, done, on, bad) { let i = 0; const go = () => load.call(this, i ? u + (u.includes('?') ? '&' : '?') + 'again=' + i : u, done, on, e => { if (++i < TRIES && !/^(data|blob):/.test(u)) setTimeout(go, 500 * i * i); else bad?.(e); }); return go(); };

// Inflating without DecompressionStream (Safari before 16.4, Firefox before 113)
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
const tree = L => { // a table of 2^15 answers would be large for each block: 2^max of them
  let max = 1; for (const l of L) if (l > max) max = l; const T = new Uint16Array(1 << max), n = new Uint16Array(17), next = new Uint16Array(17); for (const l of L) n[l]++; n[0] = 0; for (let i = 1, c = 0; i < 17; i++) next[i] = c = c + n[i - 1] << 1;
  L.forEach((l, s) => { if (!l) return; let c = next[l]++, r = 0; for (let i = 0; i < l; i++) { r = r << 1 | c & 1; c >>= 1; } for (; r < T.length; r += 1 << l) T[r] = s << 4 | l; }); return { T, m: T.length - 1 };
};
export function inflate(I) { // zlib: two bytes in front, four behind
  let O = new Uint8Array(Math.max(1 << 16, I.length * 4)), o = 0, p = 2, b = 0, n = 0, end = 0; const room = k => { if (o + k > O.length) { const N = new Uint8Array(Math.max(O.length * 2, o + k)); N.set(O); O = N; } };
  const bits = k => { while (n < k) { b |= I[p++] << n; n += 8; } const v = b & (1 << k) - 1; b >>>= k; n -= k; return v; }, sym = t => { while (n < 15 && p < I.length) { b |= I[p++] << n; n += 8; } const v = t.T[b & t.m], l = v & 15; b >>>= l; n -= l; return v >> 4; };
  const fixed = [tree(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)), tree(new Array(30).fill(5))];
  while (!end) {
    end = bits(1); const kind = bits(2); let A = fixed;
    if (kind === 0) { p -= n >> 3; b = n = 0; const l = I[p] | I[p + 1] << 8; p += 4; room(l); O.set(I.subarray(p, p + l), o); o += l; p += l; continue; }
    if (kind === 3) throw new Error('inflate');
    if (kind === 2) { const a = bits(5) + 257, d = bits(5) + 1, c = bits(4) + 4, C = new Array(19).fill(0); for (let i = 0; i < c; i++) C[ORDER[i]] = bits(3); const t = tree(C), L = []; while (L.length < a + d) { const s = sym(t); if (s < 16) L.push(s); else for (let v = s === 16 ? L[L.length - 1] : 0, k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k--;) L.push(v); } A = [tree(L.slice(0, a)), tree(L.slice(a, a + d))]; }
    for (; ;) { const s = sym(A[0]); if (s < 256) { if (o === O.length) room(1); O[o++] = s; continue; } if (s === 256) break; const l = LB[s - 257] + bits(LX[s - 257]), q = sym(A[1]), d = DB[q] + bits(DX[q]); room(l); for (let i = 0; i < l; i++, o++) O[o] = O[o - d]; }
  } return O.slice(0, o);
}
if (!globalThis.DecompressionStream) globalThis.DecompressionStream = class { constructor() { const parts = []; const t = new TransformStream({ transform(c) { parts.push(c); }, async flush(c) { c.enqueue(inflate(new Uint8Array(await new Blob(parts).arrayBuffer()))); } }); this.readable = t.readable; this.writable = t.writable; } };
// Some older browsers refuse the options of createImageBitmap
const map = globalThis.createImageBitmap?.bind(globalThis); if (map) globalThis.createImageBitmap = (...a) => map(...a).catch(e => { const l = a[a.length - 1]; if (a.length > 1 && l && typeof l === 'object') return map(...a.slice(0, -1)); throw e; });
