// Everything written on the screen: languages, menu, settings, finds, credits, plate, dial, messages.
import { FINDS } from './finds.js';
export const $ = id => document.getElementById(id);
export const touch = matchMedia('(pointer:coarse)').matches;
const el = (t, o = {}, ...kids) => { const e = Object.assign(document.createElement(t), o); e.append(...kids); return e; };

/* hooks: { save, keep(), act(name), change(key, value), hours:[{id,ka,en}], where(), goto(x,z), level() } */
export class UI {
  constructor(h) {
    this.h = h; this.save = h.save; this.L = (ka, en) => this.save.lang === 'en' ? en : ka; this.menuId = null;
    for (const [id, n, r0, r1] of [['spokes', 24, 41, 54], ['lspokes', 24, 14, 40]]) { const c = id === 'spokes' ? 60 : 50; $(id).innerHTML = Array.from({ length: n }, (_, i) => { const a = (id === 'spokes' ? -.75 * Math.PI - Math.PI / 2 + i / (n - 1) * 1.5 * Math.PI : i / n * 2 * Math.PI - Math.PI / 2), x = Math.cos(a), y = Math.sin(a); return `<line x1="${c + x * r0}" y1="${c + y * r0}" x2="${c + x * r1}" y2="${c + y * r1}"/>`; }).join('') + (id === 'lspokes' ? '<circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="9"/>' : ''); }
    this.spokes = [...$('spokes').children]; this.lspokes = [...$('lspokes').querySelectorAll('line')];
    for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => h.act(b.dataset.go));
    $('p-main').addEventListener('click', e => { if (e.target === $('p-main')) h.act('close'); });
    this.text();
  }
  progress(p, ka, en) { p = Math.min(1, p); $('pct').textContent = Math.floor(p * 100) + '%'; const n = Math.round(p * this.lspokes.length); this.lspokes.forEach((l, i) => l.classList.toggle('on', i < n)); if (ka) $('doing').textContent = this.L(ka, en); }
  ready() { $('load').hidden = true; $('start').hidden = false; $('b-ride').focus({ preventScroll: true }); }
  uncover() { if (document.body.classList.contains('ready')) return; document.body.classList.add('ready'); setTimeout(() => $('cover').remove(), 950); }
  note(ka, en) { $('note').textContent = this.L(ka, en); $('note').hidden = false; }
  toast(m, ms = 4600) { const t = $('toast'); t.textContent = m; t.className = 'on'; clearTimeout(this.tt); this.tt = setTimeout(() => t.className = '', ms); }
  found(f) { const c = $('card'); c.querySelector('b').textContent = this.L(f.ka, f.en); c.querySelector('span').textContent = `${this.save.found.length} / ${FINDS.length}`; c.className = 'on'; clearTimeout(this.ct); this.ct = setTimeout(() => c.className = '', 4600); this.finds(); }
  menu(m) {
    const was = this.menuId; this.menuId = m; document.body.dataset.menu = m || ''; for (const p of document.querySelectorAll('.page')) p.hidden = p.id !== 'p-' + m;
    if (m === 'main') { $('m-where').textContent = this.h.where(); $('fc').textContent = this.count(); } if (m === 'credits') this.credits(); if (m === 'settings') this.settings(); if (m === 'finds') this.finds();
    if (m) ($('p-' + m).querySelector(m === 'main' ? `[data-go="${was || 'ride'}"]` : m === 'map' ? 'canvas' : m === 'photo' ? '#p-snap' : '.x') || $('p-' + m).querySelector('button'))?.focus({ preventScroll: true }); else $('view').focus({ preventScroll: true });
  }
  count() { return this.L(`${FINDS.length}-დან ${this.save.found.length}`, `${this.save.found.length} of ${FINDS.length}`); }
  finds() {
    const S = this.save.found, L = this.L; $('fc').textContent = this.count(); $('fbar').firstElementChild.style.transform = `scaleX(${S.length / FINDS.length})`; $('fsum').textContent = S.length === FINDS.length ? L('ყველაფერი ნაპოვნია. ახლა ქალაქი შენია.', 'All found. The town is yours now.') : this.count() + L('. მინიშნება გეუბნება, სად ან როგორ.', '. The hint tells you where or how.');
    const li = f => { const ok = S.includes(f.id), d = el('div', {}, el('b', { textContent: ok ? L(f.ka, f.en) : L('ჯერ უცნობი', 'Not yet') }), el('span', { textContent: L(f.hka, f.hen) })); if (f.x !== undefined && !ok) d.append(el('button', { textContent: L('გეგმაზე ჩვენება', 'Show on the plan'), onclick: () => this.h.goto(f.x, f.z) })); return el('li', { className: ok ? 'ok' : '' }, d); };
    $('flist-place').replaceChildren(...FINDS.filter(f => f.x !== undefined).map(li)); $('flist-deed').replaceChildren(...FINDS.filter(f => f.x === undefined).map(li));
  }
  options(box, opts, cur, set) { box.replaceChildren(...opts.map(([v, t]) => { const b = el('button', { textContent: t, onclick: () => { for (const q of box.children) q.setAttribute('aria-pressed', q === b); set(v); } }); b.setAttribute('aria-pressed', v === cur); return b; })); }
  settings() {
    const L = this.L, S = this.save, rows = [], row = (k, name, opts, hint) => { const o = el('div', { className: 'opts' }), d = el('div', {}, o); if (hint) d.append(el('p', { textContent: hint, style: 'margin:8px 0 0;font-size:14px;color:var(--dim)' })); this.options(o, opts, S[k], v => { S[k] = v; this.h.keep(); this.h.change(k, v); if (k === 'quality') this.settings(); }); rows.push(el('section', {}, el('h3', { textContent: name }), d)); };
    const range = (k, name, a, b) => { const i = el('input', { type: 'range', min: 0, max: 100, value: Math.round((S[k] - a) / (b - a) * 100), oninput: () => { S[k] = a + (b - a) * i.value / 100; this.h.keep(); this.h.change(k, S[k]); } }); i.setAttribute('aria-label', name); rows.push(el('section', {}, el('h3', { textContent: name }), i)); };
    row('hour', L('დღის დრო', 'Time of day'), this.h.hours.map(h => [h.id, L(h.ka, h.en)]));
    row('view', L('საიდან უყურებ', 'Where you look from'), [[0, L('უნაგირიდან', 'The saddle')], [1, L('ზურგიდან', 'Behind the rider')]]);
    row('traffic', L('რამდენი ხალხია გარეთ', 'How busy the town is'), [[0, L('ყველას სძინავს', 'Fast asleep')], [.5, L('კვირა დილა', 'Sunday morning')], [1, L('ჩვეულებრივი დღე', 'An ordinary day')]]);
    const lv = { low: L('მსუბუქი', 'Light'), mid: L('საშუალო', 'Middle'), high: L('კარგი', 'Good'), max: L('საუკეთესო', 'Best') };
    row('quality', L('სურათის ხარისხი', 'Picture quality'), [['auto', L('თვითონ აარჩიოს', 'Choose for me')], ...Object.entries(lv)], S.quality === 'auto' ? L('ახლა: ', 'Now: ') + lv[this.h.level()] + L('. ვიწყებთ საშუალოდან და ვზომავთ, რამდენად სწრაფად ხატავს ეს მოწყობილობა. დონე იცვლება მხოლოდ მაშინ, როცა დგახარ ან მენიუ გახსნილია.', '. It starts in the middle and measures how fast this device draws. The level only changes while you stand still or have a page open.') : '');
    range('volume', L('ხმა', 'Sound'), 0, 1);
    row('radio', L('რადიო', 'Radio'), [[0, L('გამორთული', 'Off')], [1, L('ჩართული', 'On')]], L('სამი ჩუმი ჩანაწერი. როცა რადიო გამორთულია, მუსიკას მეიდანზე, სამებასთან და რუსთაველზე მოისმენ.', 'Three quiet recordings. With the radio off you can hear them in the street: at Meidan, by Sameba and on Rustaveli.')); range('radioVol', L('რადიოს ხმა', 'Radio volume'), 0, 1); range('look', L('მიმოხედვის სიჩქარე', 'Looking-around speed'), .3, 2);
    row('units', L('სიჩქარე', 'Speed in'), [['km', L('კილომეტრი', 'Kilometres')], ['mi', L('მილი', 'Miles')]]);
    row('lang', L('ენა', 'Language'), [['ka', 'ქართული'], ['en', 'English']]);
    const wipe = el('button', { textContent: L('აღმოჩენების თავიდან დაწყება', 'Start the finds again') }); wipe.onclick = () => { if (!wipe.sure) { wipe.sure = 1; wipe.textContent = L('დარწმუნებული ხარ? დააჭირე კიდევ ერთხელ', 'Sure? Press once more'); return; } this.h.change('wipe'); this.settings(); this.finds(); }; rows.push(el('section', {}, el('h3', { textContent: L('ჩანაწერი', 'Progress') }), el('div', { className: 'opts' }, wipe)));
    $('slist').replaceChildren(...rows);
  }
  controls() {
    const L = this.L, keys = (title, list) => el('section', {}, el('h3', { textContent: title }), el('div', { className: 'keys' }, ...list.flatMap(([k, t]) => [el('div', {}, ...k.map(q => el('kbd', { textContent: q }))), el('span', { textContent: t })]))), para = (title, ...t) => el('section', {}, el('h3', { textContent: title }), el('div', {}, ...t.map(x => el('p', { textContent: x }))));
    const list = [
      keys(L('გზაზე', 'On the road'), [[['W', '↑'], L('პედალი', 'Pedal')], [['S', '↓'], L('მუხრუჭი, გაჩერებულზე უკან', 'Brake; from standing, roll back')], [['A', 'D'], L('მოხვევა', 'Steer')], [['Shift'], L('ფეხზე ადექი და აუჩქარე', 'Stand up and push harder')], [['Space'], L('ახტომა', 'Hop')], [['Q'], L('წინა ბორბლის აწევა', 'Lift the front wheel')], [['B'], L('ზარი', 'Bell')], [['C'], L('უკან გახედვა', 'Look behind')], [['E'], L('ჩამოსვლა, შეჯდომა', 'Get off, get on')], [['V'], L('უნაგირიდან ან ზურგიდან', 'Saddle view or from behind')], [['T'], L('შემდეგი დრო', 'Next time of day')]]),
      keys(L('სხვა', 'Around it'), [[['F'], L('ქალაქის თავზე აფრენა', 'Up over the city')], [['M'], L('ქალაქის გეგმა', 'City plan')], [['P'], L('ფოტოკამერა', 'Camera')], [['H'], L('ეს გვერდი', 'This page')], [['Esc'], L('მენიუ', 'Menu')]]),
      para(L('ქალაქის თავზე', 'Over the city'), L('გადაათრიე გადასაადგილებლად, დაასქროლე მისაახლოებლად, მარჯვენა ღილაკით მოატრიალე. დააჭირე ქუჩას და დაეშვები.', 'Drag to glide, scroll to come closer, hold the right button to turn. Click a street and you drop down to it.')),
      para(L('კამერით', 'With the camera'), L('გადაათრიე მიმოსახედად, WASD-ით იფრინე, E და Q აწევა და ჩამოწევაა, Shift აჩქარებს.', 'Drag to look, fly with WASD, E and Q go up and down, Shift is faster.')),
      para(L('ტელეფონზე', 'On a phone'), L('დაადე ცერი და ველოსიპედი წავა. გაასრიალე გვერდზე, რომ მოუხვიო, ქვემოთ, რომ დაამუხრუჭო. მუხრუჭი ცალკე ღილაკიცაა. სწრაფი ასმა ახტუნებს.', 'Rest a thumb on the screen and the bike goes. Slide it sideways to steer, down to brake. There is a brake button too. A quick flick up hops.'), L('მეორე თითით მიმოიხედავ. ზემოდან ყურებისას ორი თითი აახლოებს და ატრიალებს.', 'A second finger looks round. From above, two fingers zoom and turn.')),
      para(L('ჯოისტიკით', 'With a gamepad'), L('მარჯვენა ჩახმახი პედალია, მარცხენა მუხრუჭი. მარცხენა ჯოისტიკი უხვევს, მარჯვენა მიმოიხედავს.', 'Right trigger pedals, left trigger brakes. Left stick steers, right stick looks.'), L('A ახტომა, X ზარი, Y აფრენა, B ჩამოსვლა, LB წინა ბორბალი, RB აჩქარება, Start მენიუ.', 'A hops, X rings, Y flies up, B gets off, LB lifts the wheel, RB pushes harder, Start opens the menu.'))];
    if (touch) list.unshift(...list.splice(4, 1)); $('clist').replaceChildren(...list);
  }
  async credits() {
    const L = this.L, box = $('crlist'); if (this.crl === this.save.lang) return; let C; try { C = await (await fetch('credits.json')).json(); } catch { box.textContent = L('წყაროების სია ვერ ჩაიტვირთა.', 'The list of sources could not be loaded.'); return; } this.crl = this.save.lang;
    const link = (t, u) => /^https?:/.test(u || '') ? el('a', { href: u, target: '_blank', rel: 'noopener', textContent: t }) : document.createTextNode(t), item = c => { const d = el('div', { className: 'cr' }, link(c.name, c.url)); if (c.by) d.append(', ' + c.by); d.append('. ', link(c.license, c.lurl)); const ch = this.save.lang === 'ka' && c.changed_ka || c.changed; if (ch) d.append(el('small', { textContent: ch })); return d; };
    const own = el('section', {}, el('h3', { textContent: L('საიდან დაიწყო', 'How it began') }), el('p', {}, L('აზრი, რომ მთელი ქალაქი ბრაუზერში ველოსიპედით შეიძლება შემოიარო, Anmol Tukrel-ის პროექტმა გაგვიჩინა: ', 'The thought that a whole city can be cycled in a browser came from Anmol Tukrel\'s '), link('Ride a bike through New York', 'https://bikenyc.netlify.app/'), L('. „ბორბალი“ დამოუკიდებელი თამაშია: კოდი, ქალაქი, ნახატები და ტექსტები თავიდან შევქმენით და იმ საიტიდან არაფერია აღებული.', '. Borbali is a separate game: its code, city, drawings and words were made from scratch, and nothing was taken from that site.')));
    box.replaceChildren(own, ...C.groups.map(g => el('section', {}, el('h3', { textContent: L(g.ka, g.en) }), el('div', {}, ...g.items.map(item)))), el('section', {}, el('h3', { textContent: L('იცოდე', 'Good to know') }), el('p', { textContent: L('ქუჩები ნამდვილია, მაგრამ გამარტივებული: გზის გასაგნებად ეს რუკა არ გამოდგება. მაღაზიების სახელები მოგონილია.', 'The streets are real but simplified, so do not navigate by this map. Shop names are invented.') })));
  }
  text() {
    const en = this.save.lang === 'en'; document.documentElement.lang = this.save.lang; document.title = en ? 'Borbali: Tbilisi by bike' : 'ბორბალი: თბილისი ველოსიპედით';
    for (const e of document.querySelectorAll('[data-en]')) { e.dataset.ka ??= e.textContent; e.textContent = en ? e.dataset.en : e.dataset.ka; } for (const e of document.querySelectorAll('[data-label-en]')) { e.dataset.labelKa ??= e.getAttribute('aria-label'); const t = en ? e.dataset.labelEn : e.dataset.labelKa; e.setAttribute('aria-label', t); e.title = t; }
    $('helptext').textContent = touch ? this.L('შეეხე ქუჩას და დაეშვები. ორი თითი აახლოებს და ატრიალებს.', 'Tap a street to drop down. Two fingers zoom and turn.') : this.L('დააჭირე ქუჩას და დაეშვები. სქროლი აახლოებს, მარჯვენა ღილაკი ატრიალებს.', 'Click a street to drop down. Scroll to come closer, right-drag to turn.');
    $('phint').textContent = touch ? this.L('ქალაქი გაჩერდა. თითით მიმოიხედე, ისრებით გადაადგილდი.', 'The town is holding still. Drag to look, use the arrows to move.') : this.L('ქალაქი გაჩერდა. გადაათრიე მიმოსახედად, იფრინე WASD-ით, E ზემოთ, Q ქვემოთ.', 'The town is holding still. Drag to look, fly with WASD, E up, Q down.');
    for (const id of ['m-lang', 'c-lang']) if ($(id)) this.options($(id), [['ka', 'ქართული'], ['en', 'English']], this.save.lang, v => { this.save.lang = v; this.h.keep(); this.h.change('lang', v); });
    this.controls(); this.finds(); if (this.menuId === 'settings') this.settings(); if (this.menuId === 'credits') this.credits(); if (this.menuId === 'main') $('m-where').textContent = this.h.where();
  }
  plate(a, b) { if (this.pa !== a) $('street').textContent = this.pa = a; if (this.pb !== b) $('near').textContent = this.pb = b; }
  speed(v) { const mi = this.save.units === 'mi', q = Math.round(Math.abs(v) * (mi ? 2.23694 : 3.6)); if (q === this.sp && mi === this.mi) return; this.sp = q; this.mi = mi; $('kmh').textContent = q; $('dial').querySelector('i').textContent = mi ? this.L('მილი/სთ', 'mph') : this.L('კმ/სთ', 'km/h'); const n = Math.round(Math.min(1, Math.abs(v) / 16) * this.spokes.length); this.spokes.forEach((l, i) => l.classList.toggle('on', i < n)); }
}
