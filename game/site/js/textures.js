import * as T from '../lib/three.module.js';
import { Above } from './above.js';
// What is only seen from the saddle loads after the cover has opened, in order of need. The tools (?still) and the labs wait for everything instead.
export const PATIENT = new URLSearchParams(location.search).has('still') || !document.getElementById('b-ride');
export const cover = PATIENT ? Promise.resolve() : new Promise(r => { const b = document.body, o = new MutationObserver(() => { if (b.dataset.mode && b.dataset.mode !== 'load') { o.disconnect(); r(); } }); o.observe(b, { attributes: true, attributeFilter: ['data-mode'] }); });
// Level low (chosen for touch screens, or kept from the last visit) holds smaller pictures
export const SMALL = (() => { let q = new URLSearchParams(location.search).get('q'), s = {}; try { s = JSON.parse(localStorage.getItem('tbilisi-ride') || '{}'); } catch { } q ||= s.quality; if (!/^(low|mid|high|max)$/.test(q || '')) q = s.lvl || (matchMedia('(pointer:coarse)').matches ? 'low' : 'mid'); return q === 'low'; })();
// … and so do all pictures loaded one by one: half their width and height from 1024 pixels up
if (SMALL) { const load = T.TextureLoader.prototype.load; T.TextureLoader.prototype.load = function (u, on, ...r) { return load.call(this, u, t => { const i = t.image, w = i.naturalWidth || i.width, h = i.naturalHeight || i.height; if (Math.max(w, h) >= 1024 && !/above-|outer/.test(u)) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w >> 1; c.height = h >> 1; g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; } on?.(t); }, ...r); }; }
// Random numbers on a lattice as a picture: a texel holds its own and its three neighbours', so soft noise in a shader costs one read instead of four hashes.
// Direct3D's compiler writes every use out in full; with the hashes the ground alone took it seven seconds. NOISE(p) is the GLSL for it, f(i, j) the numbers.
export function lattice(f, N = 256) { const V = new Uint8Array(N * N), D = new Uint8Array(N * N * 4), h = N >> 1; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) V[j * N + i] = Math.min(255, f(i < h ? i : i - N, j < h ? j : j - N) * 255 + .5); for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k += 4) { const i1 = (i + 1) % N, j1 = (j + 1) % N * N; D[k] = V[j * N + i]; D[k + 1] = V[j * N + i1]; D[k + 2] = V[j1 + i]; D[k + 3] = V[j1 + i1]; } const t = new T.DataTexture(D, N, N); t.needsUpdate = true; return t; }
export const latticeGLSL = (name, N = 256) => `uniform sampler2D ${name}; float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec4 t=texelFetch(${name},ivec2(i)&${N - 1},0); vec2 q=mix(t.xz,t.yw,f.x); return mix(q.x,q.y,f.y); }`;
// Between heavy steps: lets the cover move
export const rest = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; requestAnimationFrame(() => c.port2.postMessage(0)); setTimeout(r, 60); });
export async function texture(u, srgb = true, rep = true) { const t = await new T.TextureLoader().loadAsync(u); if (srgb) t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }
const array = (d, s, n, srgb) => {
  const t = new T.DataArrayTexture(d, s, s, n); t.format = T.RGBAFormat; if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
};
const bitmap = async u => createImageBitmap(await (await fetch(u)).blob(), { colorSpaceConversion: 'none' });
// Wall and roof materials, same order as LAY in grid.js. Every colour layer is evened out to a mean of .4 in each channel:
// shown colour = wanted colour × layer / .4. OWN is the material's natural colour (linear), SCALE its repeats per metre.
export const WALLS = ['plaster', 'brick', 'concrete', 'ashlar', 'tiles', 'tin', 'peeling', 'thinbrick', 'tuff', 'eclar', 'ceramic', 'rough', 'whitebrick', 'wood', 'bitumen', 'gravel'];
export const OWN = [[.36, .32, .28], [.27, .125, .08], [.25, .235, .21], [.38, .31, .215], [.29, .115, .06], [.2, .2, .19], [.36, .30, .235], [.31, .185, .12], [.35, .27, .19], [.41, .325, .215], [.33, .31, .27], [.35, .33, .30], [.38, .35, .30], [.17, .11, .07], [.075, .072, .07], [.30, .28, .25]];
export const SCALE = [.45, .5, .4, .333, .385, .37, .4, .75, .36, .5, .55, .5, .5, .6, .1, .55];
// Until the pictures are there every wall has its own plain colour; the arrays are filled in place, so whoever holds them sees the real ones.
function walls(small) {
  const n = WALLS.length, plain = c => { const d = new Uint8Array(n * 16 * 4); for (let i = 0; i < d.length; i++) d[i] = c[i & 3]; return d; }, a = array(plain([170, 170, 170, 255]), 4, n, true), b = array(plain([128, 128, 255, 215]), 4, n, false);
  return [a, b, cover.then(() => paint(small)).then(async p => { for (const [i, t] of [a, b].entries()) { t.dispose(); t.image = p[i].image; t.needsUpdate = true; if (!PATIENT) t.onUpdate = () => { t.image.data = null; /* the card has it now */ t.onUpdate = null; }; if (!PATIENT) { await rest(); await rest(); } } }).catch(e => console.error('walls', e))];
}
async function paint(small) {
  const S = small ? 512 : 1024, n = WALLS.length, D = new Uint8Array(S * S * 4 * n), N = new Uint8Array(S * S * 4 * n), h = S / 2, o = { willReadFrequently: true };
  const c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = c.height = S; e.width = S * 2; e.height = S * 1.5; const g = c.getContext('2d', o), f = e.getContext('2d', o);
  let turn = Promise.resolve(); // fetched together, worked through one a frame
  await Promise.all(WALLS.map(async (w, i) => {
    const got = Promise.all([bitmap(`tex/wall-${w}.webp`), bitmap(`tex/wall-${w}-n.webp`)]), mine = turn; let next; turn = new Promise(r => next = r); const [a, b] = await got.catch(e => { next(); throw e; }); await mine; if (!PATIENT) await rest(); const at = i * S * S * 4;
    g.drawImage(a, 0, 0, S, S); D.set(g.getImageData(0, 0, S, S).data, at); f.drawImage(b, 0, 0, S * 2, S * 1.5); const q = f.getImageData(0, 0, S * 2, S * 1.5).data; a.close(); b.close();
    // grey sheet → red, green: slope; blue: shade in the joints; alpha: roughness
    for (let y = 0, k = at; y < S; y++) { const r = y * S * 8, l = (S + (y >> 1)) * S * 8; for (let x = 0; x < S; x++, k += 4) { const m = l + (x >> 1) * 4; N[k] = q[r + x * 4]; N[k + 1] = q[r + (S + x) * 4]; N[k + 2] = q[m]; N[k + 3] = q[m + h * 4]; } }
    next();
  }));
  return [array(D, S, n, true), array(N, S, n, false)];
}
// Land pictures the landmarks and hills share; the last two only stand in the post lab
const LIST = { grass: ['grass-d'], soil: ['soil-d'], concrete: ['concrete-d'], ...(document.getElementById('b-ride') ? {} : { paving: ['paving-d'], bark: ['bark-d'] }) };
export async function loadTex() {
  const L = LIST, tex = {};
  const small = SMALL;
  const [a, b, done] = walls(small); tex.wall = a; tex.wallN = b;
  await Promise.all([PATIENT && done, ...Object.entries(L).map(async ([k, [f, s]]) => { tex[k] = await texture(`tex/${f}.jpg`, s !== 0); }), PATIENT ? texture('data/above.webp', true, false).then(t => tex.above = t) : texture('data/above-s.webp', true, false).then(t => { tex.land = new Above(t, small ? 2048 : 4096, small ? 1852 : 3704); tex.above = tex.land.texture; }), texture('tex/wall-rooms.webp', true, false).then(t => { t.anisotropy = 1; tex.rooms = t; })]);
  return tex;
}
