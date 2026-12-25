// Undoes tools/pack_data.py. A packed file keeps each field of its records as one column (differences, low bytes apart from high ones), which deflates far better;
// this puts every byte back where the original layout has it. A file that is not packed comes back untouched.
export function unpack(buf) {
  const v = new DataView(buf); if (buf.byteLength < 8 || v.getUint32(0, true) !== 0x314c4f43) return buf; const l = v.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, l))), I = new Uint8Array(buf, 8 + l), out = new ArrayBuffer(H.size), O = new Uint8Array(out); let p = 0;
  for (const [at, stride, w, n, lag] of H.cols) { // lag: how many records back the difference was taken from, 0 = plain
    const past = new Int32Array(lag || 1); let k = 0;
    for (let i = 0, o = at; i < n; i++, o += stride) { let x = I[p + i]; if (w > 1) x |= I[p + n + i] << 8; if (w > 2) x |= I[p + 2 * n + i] << 16 | I[p + 3 * n + i] << 24; if (lag) { x = past[k] = past[k] + (x >>> 1 ^ -(x & 1)) | 0; if (++k === lag) k = 0; } O[o] = x; if (w > 1) O[o + 1] = x >> 8; if (w > 2) { O[o + 2] = x >> 16; O[o + 3] = x >> 24; } }
    p += n * w;
  } return out;
}
// The original bytes of a packed, deflated file
export const packed = async u => unpack(await inflated(u));
// The host hands .bin files only to invited guests, so tools/dist.mjs ships x.bin as x.bin.json: one string of base64. The dev server (tools/lib.mjs) makes the same on the fly.
export const letters = s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return b; };
export const raw = async u => { const r = await fetch(u + '.json'); if (!r.ok) throw new Error(u + ' ' + r.status); return letters(await r.json()).buffer; };
export const inflated = async u => new Response(new Blob([await raw(u)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
// A model packed by tools/pack_data.py (models/x.bin holds x.glb)
export const glb = async u => { const { GLTFLoader } = await import('../lib/loaders/GLTFLoader.js'); return new GLTFLoader().parseAsync(await packed(u), 'models/'); };
