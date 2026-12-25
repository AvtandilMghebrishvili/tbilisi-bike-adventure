// The way into the graphics card. Browsers refuse for a few seconds after the card's process has restarted, so ask more than once,
// each time on a fresh canvas; if it stays shut, say what to press in this very browser and what the browser gave as its reason.
// No smoothing on the page's own canvas: post.js draws one finished sheet on it, and smooths the city in its own picture. At 4K that saves the card some 200 MB and changes no pixel.
const WAYS = [{ powerPreference: 'high-performance' }, {}, { powerPreference: 'low-power' }, {}, {}], PAUSE = [0, 300, 1200, 2500, 3500];
let why = ''; const BUILD = typeof document === 'undefined' ? '' : (import.meta.url.match(/city-(\w+)/) || document.querySelector('script[src*="city-"]')?.src.match(/city-(\w+)/) || [])[1] || '';
export async function renderer(T, id, waiting) {
  for (let i = 0; i < WAYS.length; i++) {
    if (PAUSE[i]) { if (i > 1) waiting(); await new Promise(r => setTimeout(r, PAUSE[i])); }
    let c = document.getElementById(id); if (i) { const n = c.cloneNode(false); c.replaceWith(n); c = n; }
    c.addEventListener('webglcontextcreationerror', e => { if (e.statusMessage) why = e.statusMessage; }, { once: true });
    try { return new T.WebGLRenderer({ canvas: c, ...WAYS[i] }); } catch (e) { why ||= e.message; }
  }
  return null;
}
// What to begin with on this card; measured speed takes over from there (adapt() in main.js), up as well as down.
export function card(R, touch) {
  let name = ''; try { const g = R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); name = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''); } catch { }
  const n = navigator, small = (n.deviceMemory || 8) <= 4 || (n.hardwareConcurrency || 8) <= 2;
  if (/swiftshader|llvmpipe|softpipe|basic render|warp/i.test(name)) return { name, lvl: 'low', lite: true }; // the processor draws
  if (touch) return { name, lvl: 'low', lite: /Mali-[T4]|Mali-G[357]\d(?!\d)|Adreno \(TM\) [3-5]\d\d/.test(name) || (n.deviceMemory || 8) <= 3 };
  if (/Intel.*(HD Graphics|UHD|Iris(?!.*Xe))|GeForce (GT |MX|[6-9]\d\dM?\b|GTX [4-7]\d\d)|Radeon (HD|R[3-7]\b)|Mali|Adreno|Quadro [KM]\d/i.test(name)) return { name, lvl: 'low', lite: small || /HD Graphics( [2-5]\d{3})?\b(?! 6)/.test(name) && !/UHD|HD Graphics 6/.test(name) };
  if (!small && /RTX|GTX 1(0[678]|66)|Radeon( Pro)? (RX|W|VII)|\bArc\b.*A[57]|Apple M\d/i.test(name)) return { name, lvl: /Direct3D/.test(name) ? 'mid' : 'high', lite: false }; // Direct3D needs seconds for each shader: a middle start, then up by itself as soon as the rider stands still
  return { name, lvl: small ? 'low' : 'mid', lite: false };
}
function browser() {
  const u = navigator.userAgent, v = r => u.match(r)?.[1] || '';
  if (/FBAN|FBAV|Instagram|Messenger|TikTok|musical_ly|; wv\)/.test(u)) return ['app', ''];
  if (/Edg\//.test(u)) return ['Edge', v(/Edg\/(\d+)/)]; if (/OPR\//.test(u)) return ['Opera', v(/OPR\/(\d+)/)]; if (/YaBrowser\//.test(u)) return ['Yandex', v(/YaBrowser\/(\d+)/)];
  if (/Firefox\//.test(u)) return ['Firefox', v(/Firefox\/(\d+)/)]; if (/Chrome\//.test(u)) return [navigator.brave ? 'Brave' : 'Chrome', v(/Chrome\/(\d+)/)]; if (/Safari\//.test(u)) return ['Safari', v(/Version\/([\d.]+)/)]; return ['', ''];
}
const system = () => { const u = navigator.userAgent; return /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'macOS' : /Linux|CrOS/.test(u) ? 'Linux' : ''; };
// The refusal wears off by itself after a while: look now and then, and go in as soon as the door opens
let asked = false; const again = () => { if (asked) return; asked = true; const t = setInterval(() => { try { const g = document.createElement('canvas').getContext('webgl2'); if (g) { clearInterval(t); g.getExtension('WEBGL_lose_context')?.loseContext(); location.reload(); } } catch { } }, 15000); setTimeout(() => clearInterval(t), 900000); };
export function explain(L, box, fell = '') {
  const [b, ver] = browser(), os = system(), phone = os === 'Android' || os === 'iOS', name = b && b !== 'app' ? b : L('ბრაუზერი', 'the browser'), S = { Edge: 'edge', Opera: 'opera', Brave: 'brave', Yandex: 'browser' }[b] || 'chrome';
  const t = b === 'app' ? [L('ეს გვერდი აპის შიგნითაა გახსნილი. გახსენი ჩვეულებრივ ბრაუზერში (Chrome ან Safari).', 'This page is open inside an app. Open it in an ordinary browser (Chrome or Safari).')]
    : phone ? [L('დახურე ბრაუზერი მთლიანად და გახსენი თავიდან.', 'Close the browser completely and open it again.'), L('თუ არ უშველა, განაახლე ბრაუზერი ან სცადე სხვა.', 'If that does not help, update the browser or try another one.')]
    : b === 'Firefox' ? [L('პარამეტრები → ზოგადი → წარმადობა: ჩართე აპარატურული აჩქარება.', 'Settings → General → Performance: turn on hardware acceleration.'), L('დახურე Firefox მთლიანად და გახსენი თავიდან.', 'Close Firefox completely and open it again.')]
    : b === 'Safari' ? [L('განაახლე macOS და Safari, მერე გახსენი თავიდან.', 'Update macOS and Safari, then open it again.'), L('თუ არ უშველა, სცადე Chrome-ით.', 'If that does not help, try Chrome.')]
    : [L('დახურე ბრაუზერის ყველა ფანჯარა და გახსენი თავიდან.', 'Close every window of the browser and open it again.'), [L('თუ არ უშველა, ეს ჩასვი მისამართის ველში და ჩართე გრაფიკის აჩქარება:', 'If that does not help, paste this into the address bar and turn on graphics acceleration:'), S + '://settings/system'], L('კიდევ არა? განაახლე ვიდეობარათის დრაივერი ან სცადე სხვა ბრაუზერი.', 'Still not? Update the graphics driver or try another browser.')];
  // Chrome shuts a page out of 3D after its graphics fell over twice. The page's own reload does not lift that, the reader's F5 does.
  const shut = !phone && /block|context loss/i.test(why); if (shut) t.unshift(os === 'macOS' ? L('დააჭირე Cmd + R-ს.', 'Press Cmd + R.') : L('დააჭირე F5-ს (ან Ctrl + R-ს).', 'Press F5 (or Ctrl + R).'));
  const el = (n, x, p) => { const e = document.createElement(n); if (x) e.textContent = x; p.append(e); return e; };
  box.textContent = ''; box.className = 'nogl'; el('b', L(`${name}: 3D გრაფიკა გათიშულია`, `3D graphics are off in ${name}`), box); const ol = el('ol', '', box);
  for (const s of t) { const li = el('li', '', ol); if (typeof s === 'string') { li.textContent = s; continue; } li.append(s[0] + ' '); const c = el('button', s[1], li); c.type = 'button'; c.title = L('დააკოპირე', 'Copy'); c.onclick = async () => { try { await navigator.clipboard.writeText(s[1]); c.textContent = L('დაკოპირდა', 'Copied'); setTimeout(() => c.textContent = s[1], 1500); } catch { getSelection().selectAllChildren(c); } }; }
  const r = el('button', L('თავიდან ცდა', 'Try again'), box); r.type = 'button'; r.className = 'go'; r.onclick = () => location.reload(); if (shut) r.remove(); again();
  let one = false; try { one = !!document.createElement('canvas').getContext('webgl'); } catch { }
  el('small', [b === 'app' ? 'in-app' : b, ver, os, one ? 'WebGL 1 only' : 'no WebGL', why.slice(0, 220), fell && 'last stop: ' + fell, BUILD].filter(Boolean).join(' · '), box); box.hidden = false;
}
