import { area, bbox, centre, covered, blocked, inside, samples, unitShape, circle, shapeOf, split, simplify, ringArea, estimate, BASE } from './geo.js';
import { createMap } from './map.js';
import { makePrompt } from './prompt.js';
import { makeGuide } from './guide.js';

const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = (v, d = 0) => v.toFixed(d).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, (m, _, o, s) => (s.indexOf(',') >= 0 && o > s.indexOf(',') ? '' : '\u00a0'));
const km = v => num(v, v < 10 ? 2 : v < 1000 ? 1 : 0) + '\u00a0კმ²';
const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return r; };
const post = async (p, b) => { const r = await fetch('/api/' + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); const j = await r.json().catch(() => ({ error: 'server' })); if (!r.ok) throw Object.assign(Error(j.error), { code: j.error }); return j; };
const ERR = { email: 'ეს მეილი დაჯავშნისას მითითებულს არ ემთხვევა. თუ მაშინ მეილი არ მიგითითებია, გახსენი შენი პირადი ლინკი.', tries: 'ბევრი მცდელობა იყო. სცადე ერთ საათში.', name: 'დაწერე სახელი, მინიმუმ ორი ასო.', area: 'ტერიტორია ვერ წავიკითხე. მონიშნე თავიდან.', size: 'ტერიტორია უნდა იყოს 0,05-დან 12 500 კმ²-მდე. დაყავი ნაწილებად ან სხვა ზომა მოხაზე.', outside: 'მონიშნული ადგილის დიდი ნაწილი საქართველოს გარეთაა.', taken: 'ამ ადგილის მეოთხედზე მეტი უკვე დაკავებულია. აირჩიე თავისუფალი ნაწილი.', limit: 'დღეს ამ ქსელიდან მაქსიმალური რაოდენობა უკვე დაიჯავშნა. სცადე ხვალ.', link: 'ლინკი უნდა იწყებოდეს https://-ით.', empty: 'ჩასვი ლინკი ან კოდი.', token: 'ეს პირადი ლინკი აღარ მოქმედებს.', status: 'ეს ადგილი უკვე ჩაბარებულია.', big: 'კოდი ძალიან დიდია. ატვირთე საიტზე და ლინკი გამოგზავნე.' };
const say = e => ERR[e?.code] ?? 'სერვერმა არ უპასუხა. სცადე კიდევ ერთხელ.';

const [data, rawPlaces, cbuf] = await Promise.all([get('/data/units.json?v=2').then(r => r.json()), get('/data/places.json?v=2').then(r => r.json()), get('/data/count.bin?v=2').then(r => r.arrayBuffer())]);
const units = data.units, places = rawPlaces, counts = new Uint16Array(cbuf), B = data.box, W = B[1] - B[0], H = B[3] - B[2];
const density = (lon, lat) => { const x = Math.floor((lon - data.lon0) * data.kx - B[0]), y = Math.floor(B[3] - (lat - data.lat0) * data.ky); return x < 0 || y < 0 || x >= W || y >= H ? 0 : counts[y * W + x]; };
const placeShape = p => p.shape ??= typeof p[8] === 'number' ? [{ out: circle(p[3], p[4], p[8]), holes: [] }] : [{ out: Array.from({ length: p[8].length / 2 }, (_, i) => [p[8][i * 2], p[8][i * 2 + 1]]), holes: [] }];
const short = s => s.replace(' მუნიციპალიტეტი', '');
function weights(shape) { // work points: every km² cell for big areas, a fine grid for small ones
  const a = area(shape), s = samples(shape, a > 4000 ? 90 : a > 300 ? 70 : 44), k = a / s.length;
  return s.map(([x, y]) => { const b = density(x, y) * k; return [x, y, .9 * b / BASE.buildings + .1 * k / BASE.km2, b]; });
}

let claims = [], level = 'unit', sel = null, map = null, mine = JSON.parse(localStorage.getItem('mine') ?? '[]'), drawing = null;
const own = id => mine.find(m => m.id === id), saveMine = () => { localStorage.setItem('mine', JSON.stringify(mine)); $('bMine').hidden = !mine.length; };

// ---- personal link #my=id.token
function readHash() {
  const m = location.hash.match(/^#my=([\w-]+)\.([0-9a-f]{32})$/); if (!m) return false;
  if (!own(m[1])) mine.push({ id: m[1], token: m[2] }); saveMine(); history.replaceState(null, '', location.pathname); return m[1];
}

async function load() {
  const r = await (await get('/api/state')).json();
  claims = r.claims.map(q => { const shape = shapeOf(q.ref, units); return { ...q, shape, bb: bbox(shape), at: q.id === 'tbilisi' ? units[data.tbilisi.unit].c : centre(shape) }; });
  map?.setClaims(claims, new Set(mine.map(m => m.id))); bar(); board();
}
function bar() {
  const ok = q => q.status === 'live' && q.checked, live = claims.filter(ok), work = claims.filter(q => !ok(q)), T = data.total, seen = [], sum = l => l.reduce((s, q) => { const o = seen.filter(k => k.bb[0] < q.bb[2] && k.bb[2] > q.bb[0] && k.bb[1] < q.bb[3] && k.bb[3] > q.bb[1]).map(k => k.shape); seen.push(q); return s + q.km2 * (o.length ? 1 - covered(q.shape, o, 24) : 1); }, 0), d = sum(live), w = sum(work), // shared ground counts once
    who = new Set(claims.map(q => q.name.toLowerCase())).size;
  $('pk').textContent = `${num(d, 1)} კმ² · ${num(d / T * 100, 2)}%`;
  $('pt').textContent = `საქართველოს ${num(T)} კმ²-დან უკვე 3D-შია`;
  $('track').innerHTML = `<i class="d" style="width:${d / T * 100}%"></i><i class="w" style="width:${Math.min(100 - d / T * 100, w / T * 100)}%"></i>`;
  $('track').setAttribute('aria-label', `გაციფრულებულია ${num(d / T * 100, 2)} პროცენტი`);
  $('legend').innerHTML = `<span><i class="d"></i>მზადაა ${num(d, 1)} კმ²</span><span><i class="w"></i>დაჯავშნილია ${num(w, 1)} კმ²</span><span><i></i>თავისუფალია ${num(Math.max(0, T - d - w))} კმ²</span><span>მონაწილე: ${who}</span>`;
}

// ---- board of finished places, each row opens the 3D version directly
const boardEl = $('board'), boardBtn = $('boardBtn');
const doneIn = q => { const u = units[places.find(p => p[0] === q.label && inside(p[3], p[4], q.shape))?.[2] ?? map?.unitAt(...q.at)]; return u && q.id !== 'tbilisi' ? data.regions[u.r].n + ', ' : ''; };
function board() {
  const l = claims.filter(q => q.status === 'live').sort((a, b) => b.km2 - a.km2), tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/><path d="M7 12.4l3.300 3.300 6.700-7"/></svg>';
  $('boardN').textContent = l.length; boardEl.hidden = !l.length;
  $('boardU').innerHTML = l.map(q => {
    const say3d = `aria-label="${esc(q.label)}: შესვლა 3D ვერსიაში"`; // the enter link stretches over the whole row, the GitHub link sits above it
    return `<li data-id="${esc(q.id)}">${tick}<div><b>${esc(q.label)}</b><span>ააწყო: ${personLine(q)}${github(q)}</span><small>${esc(doneIn(q))}${km(q.km2)}</small></div>${q.link ? `<a class="in" href="${esc(q.link)}" target="_blank" rel="noopener nofollow ugc" ${say3d}>შესვლა</a>` : `<button class="in" ${say3d}>შესვლა</button>`}</li>`;
  }).join('');
  keepClear();
}
function keepClear() { map?.setKeep([boardEl, document.querySelector('.zoom')].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left - 6, r.top - 6, r.right + 6, r.bottom + 6])); }
function foldBoard(open) { boardBtn.setAttribute('aria-expanded', open); $('boardL').hidden = !open; keepClear(); }
boardBtn.onclick = () => foldBoard(boardBtn.getAttribute('aria-expanded') !== 'true');
const boardHover = e => { const id = e.target.closest?.('[data-id]')?.dataset.id; map?.hoverPlace(claims.find(q => q.id === id)?.shape ?? null); };
boardEl.addEventListener('pointerover', boardHover); boardEl.addEventListener('pointerleave', () => map?.hoverPlace(null));
$('boardAdd').onclick = () => finishForm(); boardEl.onclick = e => { const b = e.target.closest('button.in'); if (b) openClaim(claims.find(q => q.id === b.closest('li').dataset.id)); };
{ const wide = matchMedia('(min-width:1081px)'); foldBoard(wide.matches); wide.addEventListener('change', () => foldBoard(wide.matches)); addEventListener('resize', keepClear); }

// ---- panel
const panel = $('panel'), body = $('body');
function openPanel(html) { body.innerHTML = html; panel.hidden = false; panel.scrollTop = 0; document.body.classList.add('open'); inset(); }
function closePanel() { panel.hidden = true; document.body.classList.remove('open'); sel = null; map?.select(null); map?.raise([]); inset(); }
function inset() { const phone = innerWidth <= 760, on = !panel.hidden; map?.setInset(on && !phone ? 372 : 0, on && phone ? innerHeight * .56 : phone ? 96 : 92); keepClear(); }
panel.querySelector('.x').onclick = closePanel;

function costHtml(c) {
  const wk = c.week, line = wk < 100 ? `კვირის ლიმიტის დაახლოებით ${wk < 1 ? '1%-ზე ნაკლები' : num(wk) + '%'}` : `დაახლოებით ${num(wk / 100, 1)} კვირის სრული ლიმიტი`;
  return `<div class="cost"><h3>რამდენს წაიღებს Opus 5.6-ით</h3><div class="meter"><i style="width:${Math.max(1, Math.min(100, wk))}%"></i></div><p><b>${line}</b> $200-იან გამოწერაზე, ანუ გამოწერის ფასიდან ≈$${num(c.plan, c.plan < 10 ? 1 : 0)}.</p><p>API-ს ფასით იგივე სამუშაო ≈$${num(c.usd)} ეღირება.</p><small>უხეში შეფასებაა თბილისის გაზომილი ხარჯიდან. <a href="#" data-a="cost">როგორ დავთვალეთ</a></small></div>`;
}
// author pages, by reservation id
const GITHUB = { '0344668d47': 'https://github.com/null0xxx' };
const GH = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';
const github = q => GITHUB[q.id] ? ` <a class="gh" href="${GITHUB[q.id]}" target="_blank" rel="noopener" aria-label="${esc(q.name)}, GitHub">${GH}GitHub</a>` : '';
const personLine = q => esc(q.name) + (q.team ? ', ' + esc(q.team) : '');
const pct = q => q.status === 'live' ? 'მზადაა' : q.status === 'review' ? 'მოწმდება' : (q.approx ? '≈' : '') + q.progress + '%';

function choose(ref, label, opt = {}) {
  const shape = shapeOf(ref, units), km2 = area(shape), pts = weights(shape), buildings = Math.round(opt.buildings ?? pts.reduce((s, p) => s + p[3], 0));
  sel = { ref, label, shape, km2, buildings, pts, n: 1, part: -1, list: null, base: opt.base ?? label, kind: opt.kind };
  map?.raise([]); map?.select(shape); renderSel(); if (opt.fly !== false) map?.fit(shape);
}
const current = () => sel.part < 0 ? sel : sel.list[sel.part];
function cutInto(n) {
  sel.n = n; sel.part = -1; sel.list = null;
  if (n > 1) {
    let kept = split(sel.shape, sel.pts, n);
    sel.list = kept.map((shape, i) => {
      const big = shape.slice().sort((a, b) => ringArea(b.out) - ringArea(a.out)).slice(0, 50), max = Math.floor(2300 / big.length), polys = big.map(p => simplify(p.out, Math.max(4, max)).map(([x, y]) => [+x.toFixed(5), +y.toFixed(5)]));
      const s = polys.map(out => ({ out, holes: [] }));
      return { ref: { t: 'poly', polys }, shape: s, km2: area(s), buildings: 0, label: `${sel.label}, ნაწილი ${i + 1}/${kept.length}` };
    });
    for (const p of sel.pts) { const i = sel.list.findIndex(l => inside(p[0], p[1], l.shape)); if (i >= 0) sel.list[i].buildings += p[3]; }
    const sum = sel.list.reduce((s, l) => s + l.buildings, 0) || 1; sel.list.forEach(l => { l.buildings = Math.round(l.buildings * sel.buildings / sum); });
    sel.part = 0;
  }
  map?.select(sel.shape, sel.list?.map(l => l.shape), sel.part); renderSel();
}
function pickPart(i) { sel.part = i; map?.select(sel.shape, sel.list.map(l => l.shape), i); renderSel(); }
const clash = shape => { const [a, b, c, d] = bbox(shape), near = claims.filter(q => q.bb[0] < c && q.bb[2] > a && q.bb[1] < d && q.bb[3] > b), hit = near.filter(q => covered(shape, [q.shape], 30) > 0 || inside(...q.at, shape)); const s = o => hit.filter(q => !!q.pinned === o).map(q => q.shape); return { hit, share: hit.length ? blocked(shape, s(false), s(true), 30) : 0 }; };

function renderSel() {
  const c = current(), e = estimate(c.km2, c.buildings), { hit, share } = clash(c.shape), taken = share > .25, regionUnits = sel.kind === 'region' || sel.kind === 'units' ? units.map((u, i) => i).filter(i => units[i].r === sel.region) : null;
  const keepName = $('fname')?.value ?? '', keepC = $('fcontact')?.value ?? '', y = panel.scrollTop, open = !panel.hidden;
  openPanel(`<h2>${esc(sel.label)}</h2>${sel.list ? `<p class="sub">ნაწილი ${sel.part + 1}, სულ ${sel.list.length}</p>` : ''}
    <div class="facts"><div><b>${km(c.km2)}</b><span>ფართობი</span></div><div><b>≈${num(c.buildings)}</b><span>შენობა</span></div></div>
    ${regionUnits && regionUnits.length > 1 ? `<h3>რომელი მუნიციპალიტეტები</h3><div class="checks">${regionUnits.map(i => `<label><input type="checkbox" data-u="${i}" ${sel.ref.t === 'region' || sel.ref.ids.includes(i) ? 'checked' : ''}>${esc(short(units[i].n))}</label>`).join('')}</div>` : ''}
    ${sel.kind === 'unit' || sel.kind === 'region' ? `<h3>ან აირჩიე ერთი ქალაქი თუ სოფელი</h3><select id="town" aria-label="ქალაქი ან სოფელი">${townList(sel.kind === 'unit' ? String(sel.ref.ids[0]) : sel.region ?? sel.ref.id, 'მთლიანად')}</select>` : ''}
    <h3>დაყოფა ნაწილებად</h3><div class="chips" id="cuts">${[1, 2, 3, 4, 6, 8].map(n => `<button data-n="${n}" aria-pressed="${n === sel.n}">${n === 1 ? 'მთლიანად' : n}</button>`).join('')}</div>
    ${sel.list ? `<p class="fine">ნაწილებში სამუშაო დაახლოებით თანაბარია. აირჩიე შენი:</p><div class="chips red" id="parts" style="margin-top:8px">${sel.list.map((l, i) => `<button data-i="${i}" aria-pressed="${i === sel.part}">${i + 1}</button>`).join('')}</div>` : ''}
    ${costHtml(e)}
    ${hit.length ? `<div class="note">${taken ? 'ეს ადგილი უკვე დაკავებულია:' : hit.some(q => q.pinned) ? 'აქ უკვე მუშაობენ, შენც შეგიძლია დაემატო:' : 'აქ უკვე მუშაობენ, მათი ნაწილი გამოტოვე:'}<br>${hit.slice(0, 6).map(q => `<b>${esc(q.label)}</b>, ${personLine(q)} (${pct(q)})`).join('<br>')}</div>` : ''}
    ${taken ? '<p class="fine">დაყავი ნაწილებად ან მოხაზე თავისუფალი ადგილი.</p>' : `<h3>გავაციფრულებ მე</h3><form id="claim"><label class="f">სახელი, რომელიც რუკაზე გამოჩნდება<input type="text" id="fname" maxlength="40" required autocomplete="name"></label>
      <label class="f">მეილი<input type="email" id="fcontact" maxlength="120" required autocomplete="email" placeholder="name@example.com"><small>ამ მეილით დაამატებ დასრულებული პროექტის ლინკს. მხოლოდ ორგანიზატორი ნახავს.</small></label>
      <input class="hp" id="fsite" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="go">დავჯავშნო და მივიღო პრომტი</button><p class="err" id="ferr" role="alert"></p></form>`}
    <div class="col"><button class="plain" data-a="prompt">ჯერ პრომტი ვნახო</button></div>`);
  if (open) panel.scrollTop = y; if ($('fname')) { $('fname').value = keepName || (localStorage.getItem('name') ?? ''); $('fcontact').value = keepC; }
}
body.addEventListener('click', e => {
  const b = e.target.closest('button,a'); if (!b) return;
  if (b.dataset.n) cutInto(+b.dataset.n); else if (b.dataset.i) pickPart(+b.dataset.i);
  else if (b.dataset.a === 'cost') { e.preventDefault(); how(true); } else if (b.dataset.a === 'prompt') showPrompt(current());
  else if (b.dataset.a === 'finish') finishForm(b.dataset.id); else if (b.dataset.a === 'join') join(claims.find(q => q.id === b.dataset.id));
  else if (b.dataset.c) openClaim(claims.find(q => q.id === b.dataset.c));
});
body.addEventListener('change', e => {
  if (e.target.id === 'town') { if (e.target.value) pickPlace(places[+e.target.value.slice(1)]); return; }
  if (e.target.dataset.u === undefined) return;
  const ids = [...body.querySelectorAll('[data-u]:checked')].map(x => +x.dataset.u), all = body.querySelectorAll('[data-u]').length, r = sel.region, sc = body.querySelector('.checks').scrollTop;
  if (!ids.length) { e.target.checked = true; return; }
  if (ids.length === all) choose({ t: 'region', id: r }, data.regions[r].n, { kind: 'region', fly: false }); else choose({ t: 'units', ids }, ids.length === 1 ? units[ids[0]].n : `${data.regions[r].n}: ` + (ids.length < 4 ? ids.map(i => short(units[i].n)).join(', ') : ids.length + ' მუნიციპალიტეტი'), { kind: 'units', fly: false });
  sel.region = r; renderSel(); body.querySelector('.checks').scrollTop = sc;
});
body.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, btn = f.querySelector('.go'), err = f.querySelector('.err'); err.textContent = ''; btn.disabled = true;
  try {
    if (f.id === 'claim') {
      const c = current(), name = $('fname').value.trim();
      const r = await post('claim', { name, contact: $('fcontact').value, site: $('fsite').value, ref: c.ref, label: c.label, buildings: c.buildings });
      localStorage.setItem('name', name); mine.push({ id: r.id, token: r.token }); saveMine(); await load(); await openMine(r.id, true); showPrompt(claims.find(q => q.id === r.id));
    } else if (f.id === 'finish') {
      const id = $('eid').value, r = await post('finish', { id, email: $('email').value, link: $('elink').value.trim() }); await load(); openClaim(claims.find(q => q.id === r.id));
    } else if (f.id === 'send') {
      await post('submit', { ...own(f.dataset.id), link: $('slink').value.trim(), code: $('scode').value, note: $('snote').value }); await load(); await openMine(f.dataset.id);
    }
  } catch (x) { err.textContent = say(x); btn.disabled = false; }
});

const guests = q => claims.filter(k => k !== q && !k.pinned && (inside(...k.at, q.shape) || covered(q.shape, [k.shape], 14) > .5));
const join = q => choose(q.ref, q.label, { kind: 'join', buildings: q.buildings });
function openClaim(q, fly = true) {
  sel = null; map?.select(q.shape); map?.raise([]); if (fly) map?.fit(q.shape);
  if (own(q.id)) return openMine(q.id);
  const e = estimate(q.km2, q.buildings), live = q.status === 'live', g = q.pinned ? guests(q) : [], within = live ? [] : claims.filter(k => k.status === 'live' && k.link && inside(...k.at, q.shape));
  openPanel(`<h2>${esc(q.label)}</h2><p class="sub">${live ? 'ააწყო' : 'აწყობს'} ${personLine(q)}${github(q)}</p>
    <div class="facts"><div><b>${km(q.km2)}</b><span>ფართობი</span></div><div><b>≈${num(q.buildings)}</b><span>შენობა</span></div></div>
    ${live ? (q.link ? `<div class="col"><a class="go" href="${esc(q.link)}" target="_blank" rel="noopener nofollow ugc">შესვლა 3D ვერსიაში</a></div>` : '') : `<h3>${q.status === 'review' ? 'ჩაბარდა და მოწმდება' : `მზადაა ${pct(q)}`}</h3><div class="meter"><i style="width:${q.progress}%;background:var(--red)"></i></div><p class="fine">${q.approx ? 'საორიენტაციო მაჩვენებელია, ზუსტად გაზომილი არ არის.' : 'პროგრესს თავად ავტორი აახლებს.'}</p>${q.pinned ? '' : `<div class="col"><button class="plain" data-a="finish" data-id="${esc(q.id)}">ჩემია და დავასრულე</button></div>`}`}
    ${live && !q.checked ? '<p class="fine">ლინკი ავტორმა დაამატა. საერთო პროცენტში შემოწმების მერე ჩაითვლება.</p>' : ''}
    ${within.length ? `<h3>აქ უკვე აწყობილია</h3><div class="col">${within.map(k => `<a class="go" href="${esc(k.link)}" target="_blank" rel="noopener nofollow ugc">${esc(k.label)}: შესვლა 3D ვერსიაში</a>`).join('')}</div>` : ''}
    ${q.id === 'tbilisi' ? `<p class="fine">თამაში ქალაქის ${num(q.km2, 1)} კმ²-ს ფარავს, თბილისის ადმინისტრაციული ფართობის დაახლოებით 80%-ს.</p>` : ''}
    ${q.pinned ? `<h3>აქ შენც შეგიძლია</h3><p class="fine">ეს ადგილი საერთოა. აიღე მთლიანად ან მხოლოდ ერთი ნაწილი.</p><div class="col"><button class="${live ? 'plain' : 'go'}" data-a="join" data-id="${esc(q.id)}">მეც დავემატები</button></div>` : ''}${g.length ? `<h3>უკვე დაემატნენ</h3><ul class="people">${g.map(row).join('')}</ul>` : ''}${costHtml(e)}`);
}
// put a finished project on the map with the email given at reservation
function finishForm(id) {
  sel = null; const c = claims.find(q => q.id === id), l = claims.filter(q => q.status !== 'live' && !q.pinned).sort((a, b) => a.label.localeCompare(b.label, 'ka')); map?.raise([]); map?.select(c?.shape ?? null);
  openPanel(`<h2>დაამატე დასრულებული პროექტი</h2><p class="sub">მიუთითე ის მეილი, რომლითაც ადგილი დაჯავშნე. ლინკი რუკასა და ბორდზე მაშინვე გამოჩნდება.</p>
    <form id="finish"><label class="f">შენი ადგილი<select id="eid" required><option value="">აირჩიე</option>${l.map(q => `<option value="${esc(q.id)}" ${q.id === id ? 'selected' : ''}>${esc(q.label)}, ${esc(q.name)}</option>`).join('')}</select></label>
    <label class="f">მეილი<input type="email" id="email" required maxlength="120" autocomplete="email" placeholder="name@example.com"></label>
    <label class="f">პროექტის ლინკი<input type="url" id="elink" required maxlength="600" placeholder="https://"></label><button class="go">ლინკის დამატება რუკაზე</button><p class="err" role="alert"></p></form>`);
}
async function openMine(id, fresh) {
  let c; try { c = (await post('mine', own(id))).claim; } catch (x) { if (x.code === 'token') { mine = mine.filter(m => m.id !== id); saveMine(); map?.setClaims(claims, new Set(mine.map(m => m.id))); } openPanel(`<h2>ვერ გავხსენი</h2><p class="note">${say(x)}</p>`); return; }
  const q = claims.find(k => k.id === id) ?? { ...c, shape: shapeOf(c.ref, units) }; sel = null; map?.select(q.shape); if (fresh !== true) map?.fit(q.shape);
  const link = `${location.origin}/#my=${id}.${own(id).token}`, live = c.status === 'live';
  openPanel(`<h2>${esc(c.label)}</h2><p class="sub">${fresh === true ? 'დაჯავშნილია შენს სახელზე' : 'შენი ადგილი'}: ${esc(c.name)}</p>
    <div class="facts"><div><b>${km(c.km2)}</b><span>ფართობი</span></div><div><b>≈${num(c.buildings)}</b><span>შენობა</span></div></div>
    <div class="col"><button class="go" id="mprompt">პრომტი და ინსტრუქცია</button><button class="plain" id="mlink">პირადი ლინკის კოპირება</button></div>
    <p class="fine">პირადი ლინკით სხვა მოწყობილობიდანაც განაახლებ პროგრესს. შეინახე და სხვას არ გაუგზავნო.</p>
    ${live ? '<div class="note">შენი ნაწილი რუკაზე უკვე ჩართულია. გმადლობთ!</div>' : `<h3>პროგრესი: <span id="pv">${c.progress}</span>%</h3><input type="range" id="pr" min="0" max="95" value="${Math.min(95, c.progress)}" aria-label="პროგრესი პროცენტებში" ${c.status === 'review' ? 'disabled' : ''}><p class="fine">თუ 21 დღე არაფერი განაახლე, ადგილი თავისით გათავისუფლდება.</p>
    <h3>${c.status === 'review' ? 'გამოგზავნილია და მოწმდება' : 'დასრულდა? დაამატე'}</h3><p class="fine">ლინკი რუკაზე მაშინვე გამოჩნდება. თუ მხოლოდ კოდი გაქვს, ჯერ შემოწმდება.</p><form id="send" data-id="${id}"><label class="f">ლინკი შენს 3D ვერსიაზე<input type="url" id="slink" placeholder="https://" value="${esc(c.sent_link)}"></label><label class="f">ან კოდი<textarea id="scode" maxlength="200000" placeholder="HTML ან რეპოზიტორიის აღწერა"></textarea></label><label class="f">შენიშვნა<input type="text" id="snote" maxlength="500" value="${esc(c.note)}"></label><button class="go">${c.status === 'review' ? 'თავიდან გაგზავნა' : 'დამატება'}</button><p class="err" role="alert"></p></form>
    <div class="col"><button class="plain" id="mfree">ადგილის გათავისუფლება</button></div>`}
    ${mine.length > 1 ? `<h3>ჩემი სხვა ადგილები</h3><ul class="people">${claims.filter(k => own(k.id) && k.id !== id).map(row).join('')}</ul>` : ''}`);
  $('mprompt').onclick = () => showPrompt({ ...q, id });
  $('mlink').onclick = e => copy(link, e.target);
  if ($('pr')) { $('pr').oninput = e => { $('pv').textContent = e.target.value; }; $('pr').onchange = async e => { try { await post('progress', { ...own(id), progress: +e.target.value }); await load(); } catch (x) { $('pv').textContent = `${e.target.value}% ვერ შევინახე: ${say(x)} `; } }; }
  if ($('mfree')) $('mfree').onclick = async e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'ნამდვილად გავათავისუფლო?'; return; } try { await post('release', own(id)); mine = mine.filter(m => m.id !== id); saveMine(); await load(); closePanel(); } catch (x) { b.textContent = say(x); } };
}
const row = q => `<li><button data-c="${esc(q.id)}" class="${q.status === 'live' ? 'live' : ''}"><em>${q.status === 'live' ? '100%' : q.status === 'review' ? '✓?' : (q.approx ? '≈' : '') + q.progress + '%'}</em><b>${esc(q.label)}</b><span>${personLine(q)} · ${km(q.km2)}</span></button></li>`;
function list() {
  sel = null; map?.select(null);
  const s = [...claims].sort((a, b) => (b.status === 'live') - (a.status === 'live') || b.progress - a.progress);
  openPanel(`<h2>ვინ რას აწყობს</h2><p class="sub">${claims.length} ადგილი. ნიშანი ≈ საორიენტაციო პროცენტს ნიშნავს.</p><ul class="people">${s.map(row).join('')}</ul>`);
}

// ---- dialog: prompt, instructions
const dlg = $('dlg'); dlg.querySelector('.x').onclick = () => dlg.close(); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
const show = (h, keep) => { const bar = keep && $('dbody').querySelector('.ptop'), y = dlg.scrollTop, stuck = bar && y > bar.offsetTop - 1; $('dbody').innerHTML = h; dlg.classList.toggle('wide', !!$('dbody').querySelector('.guide')); if (!dlg.open) dlg.showModal(); dlg.scrollTop = keep ? (stuck ? $('dbody').querySelector('.gmain,.prompt').offsetTop - 90 : y) : 0; };
async function copy(t, b) { const old = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'დაკოპირდა'; } catch { const a = document.createElement('textarea'); a.value = t; (dlg.open ? dlg : document.body).append(a); a.select(); b.textContent = document.execCommand('copy') ? 'დაკოპირდა' : 'ვერ დაკოპირდა'; a.remove(); } setTimeout(() => { b.textContent = old; }, 1800); }
let elev = null;
async function relief(shape) { // lowest and highest metre inside, from the relief mesh
  elev ??= await get('/data/mesh.bin?v=2').then(r => r.arrayBuffer()); const [a, b, c, d] = bbox(shape); let lo = 1e9, hi = -1e9;
  for (const u of units) { const q = u.bb ??= bbox(unitShape(u)); if (q[0] > c || q[2] < a || q[1] > d || q[3] < b) continue; const v = new Int16Array(elev, u.o, u.nv * 3); for (let i = 0; i < u.nv; i++) { const x = data.lon0 + v[i * 3] / 100 / data.kx, y = data.lat0 + v[i * 3 + 1] / 100 / data.ky; if (x >= a && x <= c && y >= b && y <= d && inside(x, y, shape)) { const h = v[i * 3 + 2]; if (h < lo) lo = h; if (h > hi) hi = h; } } }
  if (hi < lo) { const m = centre(shape); let best = 1e9; for (const u of units) { const v = new Int16Array(elev, u.o, u.nv * 3); for (let i = 0; i < u.nv; i++) { const e = Math.hypot(data.lon0 + v[i * 3] / 100 / data.kx - m[0], data.lat0 + v[i * 3 + 1] / 100 / data.ky - m[1]); if (e < best) { best = e; lo = hi = v[i * 3 + 2]; } } } }
  return [Math.max(0, Math.round(lo / 10) * 10), Math.round(hi / 10) * 10];
}
// the prompt before anything is chosen on the map: a place list sits on top of the same window
const draftOf = key => { if (key[0] === 'p') { const p = places[+key.slice(1)], shape = placeShape(p); return { label: p[0], shape, km2: area(shape), buildings: p[6] || Math.round(weights(shape).reduce((s, w) => s + w[3], 0)) }; } const u = units[key]; return u ? { label: u.n, shape: unitShape(u), km2: u.a, buildings: u.b } : { label: data.regions[key].n, shape: shapeOf({ t: 'region', id: key }, units), km2: units.reduce((t, v) => t + (v.r === key ? v.a : 0), 0), buildings: units.reduce((t, v) => t + (v.r === key ? v.b : 0), 0) }; };
const townList = (key, first) => { const u = units[key], l = places.map((p, i) => [p, i]).filter(([p]) => u ? p[2] === +key : p[5] >= 2 && units[p[2]]?.r === key).sort(([a], [b]) => (b[5] >= 2) - (a[5] >= 2) || a[0].localeCompare(b[0], 'ka')); return l.length ? `<option value="">${first}</option>` + l.map(([p, i]) => `<option value="p${i}">${esc(p[0])}</option>`).join('') : ''; };
const placeList = key => Object.entries(data.regions).filter(([id]) => id !== 'GE-TB').map(([id, g]) => `<optgroup label="${esc(g.n)}"><option value="${id}" ${id === key ? 'selected' : ''}>${esc(g.n)}, მთლიანად</option>${units.map((u, i) => u.r === id ? `<option value="${i}" ${String(i) === key ? 'selected' : ''}>${esc(u.n)}</option>` : '').join('')}</optgroup>`).join('');
const peek = (key = String(units.findIndex(u => u.e === 'Mestia')), lang, view) => showPrompt(draftOf(key), lang, view, key);
$('bPrompt').onclick = () => sel ? showPrompt(current()) : peek();
async function showPrompt(q, lang = 'ka', view = 'visual', key = null) {
  const top = key?.[0] === 'p' ? String(places[+key.slice(1)][2]) : key; // the municipality or region a chosen town belongs to
  const towns = places.filter(p => { const [a, b, c, d] = q.bb ??= bbox(q.shape); return p[3] >= a && p[3] <= c && p[4] >= b && p[4] <= d && inside(p[3], p[4], q.shape); }).map(p => ({ n: p[0], e: p[1], lon: p[3], lat: p[4], b: p[6] }));
  if (!towns.length) { const m = centre(q.shape), p = places.reduce((x, y) => Math.hypot(y[3] - m[0], y[4] - m[1]) < Math.hypot(x[3] - m[0], x[4] - m[1]) ? y : x); towns.push({ n: p[0], e: p[1], lon: m[0], lat: m[1], b: 0 }); }
  const id = q.id && q.id !== 'draft' ? q.id : null, facts = { lang, label: q.label, shape: q.shape, km2: q.km2, buildings: q.buildings, towns, relief: await relief(q.shape) }, text = makePrompt({ ...facts, geojson: id && `${location.origin}/api/area/${id}.geojson`, site: location.origin, id });
  const guide = view === 'visual' && makeGuide({ ...facts, data, counts, height: map?.height, reserved: !!id }), keep = dlg.open && dlg.dataset.q === q.label; dlg.dataset.q = q.label;
  show(`<h2>პრომტი: ${esc(q.label)}</h2>${key ? `<div class="peek"><label class="f">აირჩიე ადგილი და პრომტი მასზე მოერგება<select id="pplace">${placeList(top)}</select></label><label class="f">ქალაქი ან სოფელი<select id="ptown">${townList(top, units[top] ? 'მთელი მუნიციპალიტეტი' : 'მთელი რეგიონი')}</select></label><button class="plain" id="ptake">ამ ადგილის დაჯავშნა</button></div>` : ''}${id ? '<p>ადგილი შენია. ახლა სამი ნაბიჯია:</p>' : '<p>ეს წინასწარი ნახვაა. დაჯავშნის მერე პრომტს შენი ტერიტორიის ზუსტი კონტურის ლინკიც დაემატება.</p>'}
    <ol><li>გახსენი Claude Code (აპში, საიტზე ან ტერმინალში), აირჩიე Opus 5.6 და ახალი, ცარიელი საქაღალდე.</li><li>ჩასვი ეს პრომტი მთლიანად და გაუშვი.</li><li>როცა საჯარო ლინკი გექნება, დაბრუნდი აქ, „ჩემი ადგილის“ პანელში, და გამოგზავნე.</li></ol>
    <div class="ptop"><div class="seg" role="group" aria-label="როგორ ვნახო"><button data-v="visual" aria-pressed="${view === 'visual'}"><svg viewBox="0 0 20 20"><path d="M3 17V9h3.500v8zM8.300 17V3h3.500v14zM13.600 17v-6h3.500v6z"/></svg>ვიზუალურად</button><button data-v="text" aria-pressed="${view === 'text'}"><svg viewBox="0 0 20 20"><path d="M3 4h14v2H3zM3 9h14v2H3zM3 14h9v2H3z"/></svg>ტექსტად</button></div><div class="chips"><button data-l="ka" aria-pressed="${lang === 'ka'}">ქართულად</button><button data-l="en" aria-pressed="${lang === 'en'}">English</button></div><span class="sp"></span><button class="plain" id="pdl">ჩამოტვირთვა .md</button><button class="go" id="pcp">პრომტის კოპირება</button></div>
    ${guide ? guide.html : `<div class="prompt" tabindex="0">${esc(text)}</div>`}`, keep);
  if (key) { if (top !== key) $('ptown').value = key; $('ptown').onchange = e => peek(e.target.value || top, lang, view); $('pplace').onchange = e => peek(e.target.value, lang, view); $('ptake').onclick = () => { dlg.close(); stopDraw(); if (key[0] === 'p') pickPlace(places[+key.slice(1)]); else if (units[key]) pickUnit(+key); else pickRegion(key); }; }
  if (guide) guide.wire($('dbody'), copy, dlg);
  $('pcp').onclick = e => copy(text, e.target);
  $('pdl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown' })); a.download = 'prompt.md'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $('dbody').querySelectorAll('[data-l]').forEach(b => { b.onclick = () => showPrompt(q, b.dataset.l, view, key); });
  $('dbody').querySelectorAll('[data-v]').forEach(b => { b.onclick = () => showPrompt(q, lang, b.dataset.v, key); });
}
function how(cost) {
  const all = estimate(data.total, data.buildings), ex = (n, a, b) => { const e = estimate(a, b); return `<tr><td>${n}</td><td>${km(a)}</td><td>${num(b)}</td><td>${e.week < 100 ? (e.week < 1 ? '<1' : num(e.week)) + '%' : num(e.week / 100, 1) + ' კვირა'}</td><td>$${num(e.plan, e.plan < 10 ? 1 : 0)}</td><td>$${num(e.usd)}</td></tr>`; };
  const u = n => units.find(x => x.e === n), vil = places.find(p => p[5] === 1 && p[6] > 380 && p[6] < 460);
  show(`<h2>როგორ მუშაობს</h2>
  <ol><li>აირჩიე რეგიონი, მუნიციპალიტეტი, ქალაქი ან სოფელი, ან თავად მოხაზე ტერიტორია. დიდი ადგილი შეგიძლია ნაწილებად დაყო და ერთი აიღო. ავთანდილ მღებრიშვილის ქალაქები საერთოა და იქ ნებისმიერს შეუძლია დამატება.</li><li>ჩაწერე სახელი და დაჯავშნე. შენი სახელი და პროგრესი რუკაზე გამოჩნდება.</li><li>მიიღებ სრულ ინსტრუქციას და პრომტს ზუსტად შენი ტერიტორიისთვის: საზღვრები, დასახლებები, შენობების რაოდენობა, წყაროები, სამუშაოს რიგი.</li><li>ააწყვე, განაახლე პროცენტი და დასრულებისას იმავე მეილით დაამატე პროექტის ლინკი. რუკიდან პირდაპირ შენს ქალაქში გადავლენ.</li></ol>
  <h3 id="cost">რამდენი დაჯდა თბილისი და რამდენი დაჯდება სხვა</h3>
  <p>თბილისის ასაწყობად 2026 წლის 24 დეკემბრის დილამდე Opus 5.6-მა $${num(BASE.usd)}-ის სამუშაო შეასრულა API-ს ფასით. $200-იანი გამოწერის კვირის ლიმიტი დამოუკიდებელი გაზომვებით დაახლოებით $${num(BASE.week)}-ის სამუშაოს უდრის, ამიტომ თბილისმა ერთი კვირის ლიმიტის დაახლოებით ${num(BASE.usd / BASE.week * 100)}% წაიღო.</p>
  <table><tr><th>ადგილი</th><th>ფართობი</th><th>შენობა</th><th>კვირის ლიმიტი</th><th>გამოწერიდან</th><th>API</th></tr>${ex('თბილისი, აწყობილი ნაწილი', BASE.km2, BASE.buildings)}${ex('ბათუმი', u('Batumi').a, u('Batumi').b)}${ex('მესტიის მუნიციპალიტეტი', u('Mestia').a, u('Mestia').b)}${vil ? ex('სოფელი ' + vil[0], vil[7] || area(placeShape(vil)), vil[6]) : ''}${ex('მთელი საქართველო', data.total, data.buildings)}</table>
  <p>დაშვება ჩვენია: სამუშაოს 90% შენობების რაოდენობას მიჰყვება, 10% ფართობს, და ყველაზე პატარა ადგილიც მინიმუმ $15-ის სამუშაოა. ნამდვილი ხარჯი დამოკიდებულია ხარისხზე და შეიძლება რამდენჯერმე განსხვავდებოდეს. კვირის ლიმიტს Anthropic დოლარში არ აქვეყნებს; რიცხვი აღებულია <a href="https://wokey.ai/claude-max-limits" target="_blank" rel="noopener">Wokey-ს გაზომვიდან</a>, ფასები <a href="https://platform.claude.com/docs/en/about-claude/pricing" target="_blank" rel="noopener">Anthropic-ის გვერდიდან</a>.</p>
  <h3>რას ითვლის ქვედა ზოლი</h3><p>ავტორის დამატებული ლინკი რუკაზე მაშინვე ჩანს, პროცენტში კი შემოწმების მერე ითვლება. წითელი მხოლოდ დამტკიცებულ, გახსნილ ადგილებს ითვლის. თბილისიდან ჩათვლილია თამაშში აწყობილი ${num(data.tbilisi.km2, 1)} კმ² და არა ქალაქის მთელი ადმინისტრაციული ფართობი. დაჯავშნილი ადგილები ცალკე, ზოლებიანი ფერითაა.</p>
  <h3>წყაროები</h3><p>საზღვრები, დასახლებები და შენობები: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-ის მონაწილეები</a> და <a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noopener">Overture Maps Foundation</a> (ODbL). მიწის საფარი: ESA WorldCover, Overture-ს მეშვეობით (CC BY 4.0). რელიეფი: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain Tiles</a>. 3D: three.js (MIT). რელიეფი სიმაღლეში 4,5-ჯერ არის გაზრდილი, რომ მთები გამოჩნდეს.</p>
  <h3>შენი მონაცემები</h3><p>საჯაროა მხოლოდ სახელი, ადგილი და პროგრესი. კონტაქტს და გამოგზავნილ კოდს ორგანიზატორი ნახავს.</p>`);
  if (cost === true) $('cost').scrollIntoView();
}

// ---- search and modes
const q = $('q'), hits = $('hits'), norm = s => s.toLowerCase().replace(/[\s-]+/g, ' ').trim();
const index = [...Object.entries(data.regions).filter(([id]) => id !== 'GE-TB').map(([id, r]) => ({ n: r.n, e: r.e, s: 'რეგიონი', go: () => pickRegion(id) })), { n: 'თბილისი', e: 'Tbilisi', s: 'აწყობილია', go: () => openClaim(claims.find(c => c.id === 'tbilisi')) },
  ...units.map((u, i) => ({ n: u.n, e: u.e, s: data.regions[u.r]?.n, go: () => pickUnit(i), skip: u.x || u.e === 'Tbilisi' })).filter(u => !u.skip), ...places.map(p => ({ n: p[0], e: p[1], s: short(units[p[2]]?.n ?? ''), go: () => pickPlace(p) }))].map(o => ({ ...o, k: norm(o.n), l: norm(o.e ?? '') }));
let at = -1, found = [];
q.oninput = () => { const t = norm(q.value); at = -1; if (!t) { hits.hidden = true; return; } found = index.filter(o => o.k.startsWith(t) || o.l.startsWith(t)); const same = found.filter(o => o.k === t || o.l === t); found = [...same, ...found.filter(o => !same.includes(o))]; if (found.length < 8) found.push(...index.filter(o => !found.includes(o) && (o.k.includes(t) || o.l.includes(t)))); found = found.slice(0, 8); hits.innerHTML = found.length ? found.map((o, i) => `<li><button data-h="${i}"><span>${esc(o.n)}</span><small>${esc(o.s)}</small></button></li>`).join('') : '<li class="none">ასეთი ადგილი ვერ ვიპოვე. სცადე მოხაზვა.</li>'; hits.hidden = false; };
q.onkeydown = e => { if (e.key === 'Escape') { hits.hidden = true; } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % (found.length || 1); hits.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === at)); } else if (e.key === 'Enter' && found.length) take(Math.max(0, at)); };
function take(i) { hits.hidden = true; q.value = ''; q.blur(); stopDraw(); found[i].go(); }
hits.onclick = e => { const b = e.target.closest('button'); if (b) take(+b.dataset.h); };
addEventListener('pointerdown', e => { if (!e.target.closest('.find')) hits.hidden = true; });
const pickRegion = id => { choose({ t: 'region', id }, data.regions[id].n, { kind: 'region', buildings: units.filter(u => u.r === id).reduce((s, u) => s + u.b, 0) }); sel.region = id; renderSel(); };
const pickUnit = i => choose({ t: 'units', ids: [i] }, units[i].n, { kind: 'unit', buildings: units[i].b });
const pickPlace = p => { const c = claims.find(k => k.label === p[0] && inside(p[3], p[4], k.shape)); if (c) return openClaim(c); choose({ t: 'poly', polys: placeShape(p).map(s => s.out) }, p[0], { kind: 'place', buildings: p[6] || undefined }); };
function setMode(m) { document.querySelectorAll('.modes button').forEach(b => { b.setAttribute('aria-checked', b.dataset.m === m); }); if (m === 'draw') startDraw(); else { stopDraw(false); level = m; map?.setLevel(m); } }
document.querySelectorAll('.modes button').forEach(b => { b.onclick = () => setMode(b.dataset.m); });

// ---- drawing
function startDraw() { closePanel(); drawing = { pts: [], cur: null }; $('drawbar').hidden = false; map?.placing(true); map?.setDrawing(drawing); hint(); }
function stopDraw(reset = true) { if (!drawing) return; drawing = null; $('drawbar').hidden = true; map?.placing(false); map?.setDrawing(null); if (reset) setMode(level); }
function hint(t) { const n = drawing.pts.length; $('drawhint').textContent = t ?? (n < 3 ? 'მონიშნე კუთხეები რუკაზე' : `${n} კუთხე, ${km(ringArea(drawing.pts))}`); $('dDone').disabled = n < 3; $('dUndo').disabled = !n; }
const crosses = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
function endDraw() {
  const p = drawing.pts, n = p.length; if (n < 3) return;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1) && crosses(p[i], p[i + 1], p[j], p[(j + 1) % n])) return hint('ხაზები ერთმანეთს კვეთს. წაშალე ბოლო კუთხე.');
  const poly = p.map(([x, y]) => [+x.toFixed(5), +y.toFixed(5)]), shape = [{ out: poly, holes: [] }], c = centre(shape);
  const near = places.reduce((x, y) => { const d = Math.hypot((y[3] - c[0]) * .74, y[4] - c[1]) / (1 + y[5] * .6); return d < x[0] ? [d, y] : x; }, [1e9, null])[1]; stopDraw();
  choose({ t: 'poly', polys: [poly] }, `მოხაზული ტერიტორია, ${near[0]}`, { kind: 'draw' });
}
$('dDone').onclick = endDraw; $('dUndo').onclick = () => { drawing.pts.pop(); map.setDrawing(drawing); hint(); };

// ---- pointer
const canvas = $('map'), tip = $('tip'); let armed = null, down = null, over = 0, live = null;
// a finished place wins over the reservation around it, and a small one can be hit a little beside its outline
const claimAt = (h, x, y, r) => { if (!h) return null; const l = claims.filter(k => k.status === 'live').sort((a, b) => a.km2 - b.km2); return l.find(k => inside(...h.ll, k.shape)) ?? l.find(k => k.units.includes(h.unit)) ?? l.find(k => { const [a, b] = map.screenOf(...k.at); return Math.hypot(a - x, b - y) < r; }) ?? null; };
const enter = c => { if (c.link) window.open(c.link, '_blank', 'noopener'); else openClaim(c); };
const enterTip = (c, touch) => `<b>${esc(c.label)} უკვე აწყობილია</b>${touch ? 'შესასვლელად კიდევ ერთხელ შეეხე' : 'დააჭირე და შედი 3D ვერსიაში'}`;
const near = (ll, max) => { let best = null, bd = max; for (const p of places) { const d = Math.hypot((p[3] - ll[0]) * data.kx, (p[4] - ll[1]) * data.ky), k = d < .6 ? d * .2 : d / (1 + p[5] * .5); if (k < bd && (d < 2 || inside(...ll, placeShape(p)))) { bd = k; best = p; } } const own = best && Math.hypot((best[3] - ll[0]) * data.kx, (best[4] - ll[1]) * data.ky) < .6; return (own ? null : places.find(p => p[5] >= 2 && inside(...ll, placeShape(p)))) ?? best; };
function tipAt(x, y, html, red) { if (!html) { tip.style.visibility = 'hidden'; return; } tip.innerHTML = html; tip.className = red ? 'red' : ''; const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.transform = `translate(${Math.min(innerWidth - w - 8, x + 16)}px,${red ? y + 26 : Math.max(8, y - h - 14)}px)`; tip.style.visibility = 'visible'; }
function hover(x, y, touch) {
  const h = map.pick(x, y); map.hoverPlace(null);
  if (drawing) { if (drawing.pts.length) { drawing.cur = h?.ll ?? null; map.setDrawing(drawing); } tipAt(); return h; }
  const pin = map.pinAt(x, y); live = null;
  if (pin) { map.raise([]); map.hoverPlace(pin.shape); canvas.style.cursor = 'pointer'; if (pin.status === 'live') tipAt(x, y, touch ? '' : enterTip(pin), true); else tipAt(); return h; }
  live = claimAt(h, x, y, touch ? 26 : 18);
  if (live) { map.raise(live.units, true); if (!live.units.length) map.hoverPlace(live.shape); canvas.style.cursor = 'pointer'; tipAt(x, y, enterTip(live, touch), true); return h; }
  canvas.style.cursor = h ? 'pointer' : '';
  if (!h) { map.raise([]); tipAt(); return h; }
  if (level === 'place') { map.raise([]); const p = near(h.ll, 4); map.hoverPlace(p ? placeShape(p) : null); tipAt(x, y, p && !touch ? `<b>${esc(p[0])}</b>${esc(units[p[2]]?.n ?? '')}` : ''); return h; }
  const u = units[h.unit], ids = level === 'region' ? units.map((v, i) => i).filter(i => units[i].r === u.r) : [h.unit], here = claims.filter(k => k.status !== 'live' && (k.units.includes(h.unit) || inside(...h.ll, k.shape)));
  if (!touch) { map.raise(ids); tipAt(x, y, `<b>${esc(level === 'region' ? data.regions[u.r].n : u.n)}</b>${here.length ? here.slice(0, 2).map(k => `${esc(k.label)}: ${esc(k.name)}, ${pct(k)}`).join('<br>') : level === 'region' ? ids.length + ' მუნიციპალიტეტი' : esc(data.regions[u.r].n)}`); }
  return h;
}
function click(x, y, touch) {
  const h = hover(x, y, touch);
  if (drawing) { if (!h) return; const p = drawing.pts, f = p[0] && map.screenOf(...p[0]); if (p.length > 2 && Math.hypot(f[0] - x, f[1] - y) < 14) return endDraw(); if (p.length < 200) p.push(h.ll); drawing.cur = null; map.setDrawing(drawing); return hint(); }
  const pin = map.pinAt(x, y);
  if (pin) { armed = null; map.hoverPlace(null); tipAt(); return pin.status === 'live' ? enter(pin) : openClaim(pin); }
  if (live) { if (touch && armed !== live.id) { armed = live.id; return; } armed = null; return enter(live); }
  armed = null; if (!h) return; tipAt();
  if (sel?.list) { const i = sel.list.findIndex(l => inside(...h.ll, l.shape)); if (i >= 0) return pickPart(i); }
  if (level === 'region') pickRegion(units[h.unit].r);
  else if (level === 'unit') { const at = claims.filter(k => k.units.includes(h.unit)), c = at.find(k => own(k.id)) ?? at[0]; if (c) openClaim(c); else pickUnit(h.unit); }
  else { const p = near(h.ll, 6); if (p) pickPlace(p); }
}
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: e.timeStamp, n: (down?.n ?? 0) + 1 }; tipAt(); });
addEventListener('pointerup', e => { if (!down) return; const d = down; down = null; if (e.target === canvas && d.n === 1 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7 && e.timeStamp - d.t < 700) click(e.clientX, e.clientY, e.pointerType === 'touch'); });
addEventListener('pointercancel', () => { down = null; });
canvas.addEventListener('pointermove', e => { if (down || e.pointerType === 'touch' || !map) return; const x = e.clientX, y = e.clientY; cancelAnimationFrame(over); over = requestAnimationFrame(() => hover(x, y)); });
canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'touch') return; cancelAnimationFrame(over); tipAt(); map?.raise([]); map?.hoverPlace(null); });
addEventListener('keydown', e => { if (e.key !== 'Escape' || dlg.open) return; if (drawing) stopDraw(); else if (!viewEl.hidden) openView(false); else if (!panel.hidden) closePanel(); });

$('bList').onclick = list; $('bHow').onclick = () => how(); $('bMine').onclick = () => openMine(mine.at(-1).id);
$('zi').onclick = () => map?.zoom(.62); $('zo').onclick = () => map?.zoom(1.6); $('zh').onclick = () => map?.home();
$('zc').onclick = e => { const b = e.currentTarget, on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); map?.setScenery(on); };
// ---- tilt and heading
const viewEl = $('view'), SIDES = ['ჩრდ.', 'ჩრდ.-აღმ.', 'აღმ.', 'სამხ.-აღმ.', 'სამხ.', 'სამხ.-დას.', 'დას.', 'ჩრდ.-დას.'];
function syncView() {
  const { tilt, heading } = map.view(), h = Math.round(heading), side = SIDES[Math.round(((h + 360) % 360) / 45) % 8];
  $('needle').style.transform = `rotate(${-heading}deg)`; if (viewEl.hidden) return;
  if (Math.abs(+$('vt').value - tilt) > .6) $('vt').value = tilt; if (Math.abs(+$('vh').value - heading) > .6 && Math.abs(Math.abs(heading) - 180) > .6) $('vh').value = heading;
  $('vto').textContent = Math.round(tilt) + '°'; $('vho').textContent = h + '°'; $('vh').setAttribute('aria-valuetext', `${side} ${h}°`);
}
function openView(on) { viewEl.hidden = !on; $('zv').setAttribute('aria-expanded', on); if (on) { if (innerWidth <= 760) foldBoard(false); syncView(); } }
let turning = 0;
$('zv').onclick = () => openView(viewEl.hidden); viewEl.querySelector('.x').onclick = () => { openView(false); $('zv').focus(); };
$('vt').oninput = $('vh').oninput = () => { cancelAnimationFrame(turning); map?.setView(+$('vt').value, +$('vh').value); };
$('vn').onclick = () => { // swing back to north, keeping the tilt
  if (!map) return; cancelAnimationFrame(turning); const { tilt, heading } = map.view(), t0 = performance.now(), ms = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 450;
  const step = now => { const k = Math.max(0, Math.min(1, (now - t0) / ms)); map.setView(tilt, heading * (1 - k) ** 3); if (k < 1) turning = requestAnimationFrame(step); }; turning = requestAnimationFrame(step);
};
canvas.addEventListener('pointerdown', () => cancelAnimationFrame(turning));
$('zc').title = 'ფერადი რუკა'; addEventListener('resize', inset);

saveMine(); const opened = readHash();
addEventListener('hashchange', () => { const id = readHash(); if (id) openMine(id); });
try { map = await createMap({ canvas, ink: $('ink'), labels: $('labels'), data, places, counts }); inset(); map.onView(syncView); map.home(); }
catch (e) { console.error(e); $('wait').innerHTML = '<p>3D რუკა ამ ბრაუზერში ვერ ჩაირთო. ადგილი ძებნით მაინც შეგიძლია აირჩიო.</p>'; }
setMode('unit');
try { await load(); } catch (e) { console.error(e); $('pt').textContent = 'მონაცემები ვერ ჩაიტვირთა. განაახლე გვერდი.'; }
if (map) $('wait').remove();
if (opened) openMine(opened);
setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 60000);
window.__map = map; // for tests
