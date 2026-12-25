// The browser refuses WebGL: for good (3 browsers' texts), or for the first N asks only.
import { open } from './lib.mjs';
const [,, times = '99', ua = '', out = '', w = 1380, h = 850] = process.argv; const o = await open('credits.json', +w, +h, ua ? { userAgent: ua } : {}), p = o.p;
await p.addInitScript(n => { const g = HTMLCanvasElement.prototype.getContext; let k = 0; HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (/webgl2/.test(t) && this.id === 'view' && k++ < n || /webgl/.test(t) && n > 50) { this.dispatchEvent(new WebGLContextEvent('webglcontextcreationerror', { statusMessage: 'test: refused' })); return null; } return g.call(this, t, ...a); }; }, +times);
const t = Date.now(); await p.goto(new URL('/', p.url()).href); await p.waitForFunction(() => !document.getElementById('note').hidden || document.body.dataset.mode === 'fly', null, { timeout: 150000 }).catch(() => console.log('TIMEOUT'));
console.log(times, Date.now() - t, await p.evaluate(() => [document.body.dataset.mode, document.getElementById('note').innerText].join('|'))); if (out) await p.screenshot({ path: out }); process.exit(0);
