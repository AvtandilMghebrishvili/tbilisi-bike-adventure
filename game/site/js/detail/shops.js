// Shopfronts: real frames, glass, signs, awnings and pavement goods, with furnished rooms seen in depth through the windows.
// Everything of a tile goes into three meshes: fronts, small things (hidden from afar), and glass with light pools.
import * as T from '../../lib/three.module.js';
import { W, TS, nearest, along, tileOf } from '../world.js';
import { shared } from '../sky.js';
import { grid, STYLES } from '../grid.js';
import { OWN, SCALE } from '../textures.js';
import { bareDoor } from './grand.js';
export const name = 'shops';

// ---------- names: all invented or plain words for the trade ----------
const ROOM = ['restaurant', 'wine', 'cafe', 'salon', 'clothes', 'office', 'hardware', 'grocery', 'flowers', 'books', 'electronics', 'pharmacy', 'bakery'], RI = Object.fromEntries(ROOM.map((n, i) => [n, i]));
// room, window goods (cells 0–11, 'fig' = dressed figures, 'tone', 'plant'), hanging icon, pavement things, names
const KIND = {
  rest: ['restaurant', ['plant', 9], 1, 'menu table', ['ხინკლის სახლი', 'დუქანი №7', 'ბებოს სამზარეულო', 'ცხელი კეცი', 'აჯაფსანდალი', 'მწვადი და ლიმონათი', 'ძველი სუფრა', 'სახინკლე „ქუდი“', 'ეზოს სამზარეულო', 'სამი ქოთანი', 'თბილი კერა', 'KHINKALI HOUSE']],
  wine: ['wine', [0], 1, 'wmenu table', ['ღვინის სარდაფი', 'ქვევრი', 'ბარი „კიბე“', 'მეცხრე ჭიქა', 'ღვინის სახლი', 'მარანი №5', 'ვაზი და ქვა', 'ყანწი', 'ბარი „სხვენი“', 'WINE CELLAR']],
  cafe: ['cafe', [2, 1], 0, 'cmenu table', ['კაფე', 'ყავა ეზოში', 'ყავა და წიგნი', 'დილის ყავა', 'ვარდისფერი ფინჯანი', 'კაფე „ალუბალი“', 'ჩაის სახლი', 'ტკბილი კუთხე', 'კაფე „აივანი“', 'COFFEE YARD']],
  salon: ['salon', [10], 3, 'plant', ['სილამაზის სალონი', 'დალაქი გურამი', 'მაკრატელი', 'სტილი +', 'სალონი „ლალი“', 'თმის სახელოსნო', 'სარკე', 'ვარცხნილობა', 'BARBER ROOM']],
  clothes: ['clothes', ['fig'], 5, 'plant', ['ტანსაცმელი', 'ბუტიკი „ნინო“', 'ახალი კოლექცია', 'ნაქსოვი', 'საბავშვო ტანსაცმელი', 'კაბების სახლი', 'პალტო და ქუდი', 'ატელიე', 'LINEN & WOOL']],
  shoes: ['clothes', [4, 11], 5, 'plant', ['ფეხსაცმელი', 'ფეხსაცმლის სახლი', 'ნაბიჯი', 'ჩექმა', 'ტყავის სახელოსნო', 'ჩანთები']],
  hotel: ['office', ['plant'], 7, 'plant', ['სასტუმრო', 'სასტუმრო „აივანი“', 'ჰოსტელი „ეზო“', 'სასტუმრო „ძველი ხიდი“', 'GUEST HOUSE']],
  home: ['hardware', [8], 7, 'buckets', ['სამშენებლო', 'სამეურნეო', 'საღებავები', 'ჭანჭიკი', 'ხელსაწყოები', 'განათება', 'კარი და ფანჯარა', 'ყველაფერი სახლისთვის', 'ავეჯი', 'ხალიჩები']],
  grocery: ['grocery', [6], 2, 'fruit freezer', ['სუპერმარკეტი', 'მარკეტი', 'პროდუქტები 24', 'ყველი და თაფლი', 'სასურსათო', 'უბნის მაღაზია', 'კუთხის მარკეტი', 'MINI MARKET']],
  fruit: ['grocery', [6], 2, 'fruit fruit', ['ხილი და ბოსტნეული', 'ხილის ბაღი', 'მწვანე დახლი']],
  clinic: ['office', ['plant', 7], 4, 'plant', ['სტომატოლოგია', 'კლინიკა', 'კბილის ექიმი', 'ოპტიკა', 'ლაბორატორია', 'ოჯახის ექიმი']],
  flower: ['flowers', ['plant', 9], 6, 'flowers', ['ყვავილები', 'ია და ვარდი', 'ვარდების სახლი', 'თაიგული', 'მინდვრის ყვავილები', 'FLOWERS']],
  gifts: ['flowers', [9], 6, 'plant', ['საჩუქრები', 'სუვენირები', 'ძველი ნივთები', 'კერამიკა', 'თიხა და ცეცხლი']],
  books: ['books', [3], 5, 'bookbox', ['წიგნები', 'წიგნის სახლი', 'ბუკინისტი', 'მეცხრე თარო', 'ფურცელი', 'წიგნის კუთხე', 'BOOKS']],
  tech: ['electronics', [5], 7, '', ['ტექნიკა', 'ტელეფონები', 'მობილურების შეკეთება', 'კომპიუტერები', 'აქსესუარები', 'PHONE FIX']],
  money: ['office', ['rates'], 7, 'atm', ['ვალუტის გაცვლა', 'ბანკი', 'გადამცვლელი', 'CURRENCY EXCHANGE']],
  pawn: ['electronics', [9, 5], 7, '', ['ლომბარდი', 'ლომბარდი 24', 'სანოტარო ბიურო', 'ნოტარიუსი']],
  pharm: ['pharmacy', [7], 4, '', ['აფთიაქი', 'აფთიაქი 24 საათი', 'აფთიაქი „მწვანე ჯვარი“', 'PHARMACY']],
  bread: ['bakery', ['tone', 1], 2, 'breadmenu', ['პურის სახლი', 'თონე', 'შოთის პური', 'საცხობი', 'ცხელი პური', 'თონის პური', 'ხაჭაპური', 'სახაჭაპურე', 'BAKERY']],
  sweet: ['bakery', [2], 2, 'cmenu table', ['საკონდიტრო', 'ფუნთუშა', 'ნამცხვრები']],
  auto: ['hardware', [8], 7, 'buckets', ['ავტონაწილები', 'ვულკანიზაცია', 'ავტოსერვისი', 'საბურავები', 'ზეთი და ფილტრი']],
};
const BY_TRADE = { 1: ['rest'], 2: ['wine'], 3: ['cafe', 'cafe', 'sweet'], 4: ['salon'], 5: ['clothes', 'clothes', 'shoes'], 6: ['hotel'], 7: ['home'], 8: ['grocery', 'grocery', 'fruit'], 9: ['clinic'], 10: ['flower', 'gifts', 'books'], 11: ['tech'], 12: ['money', 'money', 'pawn'], 13: ['pharm'], 14: ['bread'], 15: ['auto'] };
const NAMES = []; for (const k in KIND) KIND[k][5] = KIND[k][4].map(n => NAMES.push(n) - 1);
const SUBS = ['თბილისი · TBILISI', 'KHINKALI · KHACHAPURI', 'COFFEE · CAKES', 'WINE · CHACHA', 'BREAD FROM THE CLAY OVEN', 'FRUIT · VEGETABLES', 'OPEN · ღიაა', 'CLOTHES · SHOES'], SUB0 = NAMES.length; NAMES.push(...SUBS); const BLANK = NAMES.push(' ') - 1; // a board without a name
export const signCount = SUB0;
const COLS = 4, ROWS = 36, MW = 4096, MH = 4096, CH = 112, EXT = new Float32Array(NAMES.length).fill(.7);

// ---------- pictures ----------
const loadImg = u => new T.TextureLoader().loadAsync(u);
const sleep = () => new Promise(r => setTimeout(r));
// One channel of sharp lettering; the shader firms up its edges, so it holds at arm's length
function maskAtlas(t) {
  const c = document.createElement('canvas'); c.width = MW; c.height = CH * 4; const g = c.getContext('2d', { willReadFrequently: true }), out = t.image.data; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  for (let r0 = 0; r0 < ROWS; r0 += 4) {
    g.fillStyle = '#000'; g.fillRect(0, 0, MW, c.height); g.fillStyle = '#fff'; let any = 0;
    for (let i = r0 * COLS; i < Math.min(NAMES.length, (r0 + 4) * COLS); i++) {
      any = 1; let n = NAMES[i]; if (i % 5 === 1 || i % 5 === 3) n = n.replace(/[ა-ჰ]/g, a => String.fromCharCode(a.charCodeAt(0) + 0xbc0));   // the capital letters of shop signs
      const f = i % 3 === 0 ? 'ShopSerif' : 'ShopSans'; let s = 84; do g.font = `700 ${s--}px ${f}, "Noto Sans Georgian", "Noto Serif Georgian", Sylfaen, "DejaVu Sans", sans-serif`; while (g.measureText(n).width > 960);
      const m = g.measureText(n), x = (i % COLS + .5) * 1024, y = ((i / COLS | 0) - r0) * CH; EXT[i] = Math.max(.12, m.width / 1024); g.fillText(n, x, y + CH / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    }
    if (!any) break; const d = g.getImageData(0, 0, MW, c.height).data, o = r0 * CH * MW; for (let i = 0; i < MW * c.height; i++) out[o + i] = d[i * 4];
  }
  t.needsUpdate = true;
}
const TW = 2048, TH = 1024, cell = (x, y, w, h) => [x / TW, y / TH, w / TW, h / TH];
const TXT = { rest: cell(0, 0, 256, 384), cafe: cell(256, 0, 256, 384), wine: cell(512, 0, 256, 384), fruit: cell(768, 0, 256, 384), rates: cell(1024, 0, 256, 384), p0: cell(1280, 0, 256, 384), p1: cell(1536, 0, 256, 384), p2: cell(1792, 0, 256, 384), hours: cell(0, 640, 256, 256), hours2: cell(256, 640, 256, 256), atm: cell(512, 640, 256, 256), ice: cell(768, 640, 512, 256), sale: cell(1280, 640, 256, 256), open: cell(1536, 640, 256, 128), open2: cell(1536, 768, 256, 128), cross: cell(1792, 640, 256, 256), bread: cell(0, 896, 512, 128), nosmoke: cell(512, 896, 256, 128) }, NUMS = ['7', '12', '18', '23', '31', '37', '42', '56', '64', '85'], NUM = i => cell(768 + i * 128, 896, 128, 128);
const icon = i => cell((i % 8) * 256, 384, 256, 256);
function textAtlas(c) {
  const g = c.getContext('2d'), F = (s, w = 700, f = 'ShopSans') => g.font = `${w} ${s}px ${f}, "Noto Sans Georgian", "DejaVu Sans", sans-serif`, box = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); }, txt = (s, x, y, f, al = 'left') => { g.fillStyle = f; g.textAlign = al; g.fillText(s, x, y); };
  g.textBaseline = 'middle'; let sd = 7; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const chalk = (x, title, L, foot) => { box(x, 0, 256, 384, '#20262a'); g.globalAlpha = .07; for (let i = 0; i < 40; i++) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + 128 + (R() - .5) * 190, 190 + (R() - .5) * 320, 46 * R() + 8, 12, R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; F(31, 700, 'ShopSerif'); txt(title, x + 128, 40, '#f2e3b8', 'center'); box(x + 40, 64, 176, 3, '#cdbb8a'); L.forEach(([a, b], i) => { F(18.5); txt(a, x + 18, 96 + i * 34, '#eef0ec'); txt(b, x + 240, 96 + i * 34, '#f0c25a', 'right'); }); F(20); txt(foot, x + 128, 354, '#9fd0b8', 'center'); };
  chalk(0, 'მენიუ', [['ხინკალი (5)', '9 ₾'], ['მწვადი', '18 ₾'], ['ლობიო ქოთანში', '11 ₾'], ['ბადრიჯანი', '13 ₾'], ['ხარჩო', '15 ₾'], ['მჭადი ყველით', '8 ₾'], ['კომპოტი', '4 ₾']], 'გემრიელად მიირთვით!');
  chalk(256, 'ყავა', [['ესპრესო', '5 ₾'], ['კაპუჩინო', '8 ₾'], ['თურქული', '4 ₾'], ['პიტნის ჩაი', '5 ₾'], ['ლიმონათი', '6 ₾'], ['ვაშლის ღვეზელი', '9 ₾'], ['ფუნთუშა', '3 ₾']], 'COFFEE TO GO');
  chalk(512, 'ღვინო', [['საფერავი', '10 ₾'], ['ქისი', '12 ₾'], ['მწვანე', '11 ₾'], ['ქარვისფერი', '14 ₾'], ['ჩურჩხელა', '6 ₾'], ['ყველი', '15 ₾'], ['ჭაჭა', '7 ₾']], 'დღეს: დეგუსტაცია 19:00');
  chalk(768, 'დღის ფასი', [['პომიდორი', '4.80'], ['კიტრი', '3.50'], ['ვაშლი', '2.90'], ['ბროწეული', '6.40'], ['მანდარინი', '3.20'], ['ნიგოზი', '24.0'], ['მწვანილი', '1.00']], '₾ / კგ');
  box(1024, 0, 256, 384, '#101418'); box(1024, 0, 256, 52, '#0d5a86'); F(23); txt('ვალუტის კურსი', 1152, 28, '#fff', 'center'); F(15); txt('ყიდვა', 1160, 70, '#aab', 'center'); txt('გაყიდვა', 1232, 70, '#aab', 'center'); [['USD', '2.694', '2.722'], ['EUR', '3.105', '3.148'], ['GBP', '3.560', '3.624'], ['TRY', '0.061', '0.070'], ['AMD', '6.90', '7.15']].forEach((r, i) => { const y = 108 + i * 52; box(1032, y - 22, 240, 44, i % 2 ? '#171d22' : '#1d252b'); F(23); txt(r[0], 1042, y, '#fff'); F(21); txt(r[1], 1160, y, '#ff5a3a', 'center'); txt(r[2], 1232, y, '#ff5a3a', 'center'); });
  // posters
  box(1280, 0, 256, 384, '#d8c49a'); g.fillStyle = '#8c2f24'; g.beginPath(); g.arc(1408, 150, 84, 0, 7); g.fill(); g.fillStyle = '#1f2a33'; g.beginPath(); g.moveTo(1310, 262); g.lineTo(1372, 120); g.lineTo(1410, 190); g.lineTo(1446, 96); g.lineTo(1508, 262); g.fill(); F(30, 700, 'ShopSerif'); txt('თოჯინების', 1408, 296, '#1f2a33', 'center'); txt('თეატრი', 1408, 328, '#1f2a33', 'center'); F(15); txt('ყოველ შაბათს 17:00', 1408, 362, '#8c2f24', 'center');
  box(1536, 0, 256, 384, '#17324a'); for (let i = 0; i < 9; i++) { g.strokeStyle = ['#e8b04a', '#e06a4a', '#7ac0b0'][i % 3]; g.lineWidth = 7; g.beginPath(); g.arc(1664, 210, 24 + i * 17, 3.5 + i * .05, 5.9 - i * .05); g.stroke(); } F(36, 700, 'ShopSerif'); txt('ჯაზი ეზოში', 1664, 270, '#f4ead2', 'center'); F(18); txt('14 · 15 · 16 ივნისი', 1664, 312, '#e8b04a', 'center'); txt('შესვლა თავისუფალია', 1664, 342, '#f4ead2', 'center');
  box(1792, 0, 256, 384, '#f3efe4'); box(1792, 0, 256, 96, '#c8402e'); F(33); txt('ქირავდება', 1920, 50, '#fff', 'center'); F(22); txt('ფართი 64 მ²', 1920, 140, '#222', 'center'); txt('პირველი სართული', 1920, 176, '#222', 'center'); for (let i = 0; i < 8; i++) { box(1796 + i * 31.5, 290, 29, 90, i % 3 === 1 ? 'rgba(0,0,0,0)' : '#fffdf6'); if (i % 3 !== 1) { g.save(); g.translate(1811 + i * 31.5, 334); g.rotate(1.57); F(13); txt('ფართი', 0, 0, '#444', 'center'); g.restore(); } } F(20); txt('FOR RENT', 1920, 226, '#c8402e', 'center');
  // round trade marks: cup, glass, loaf, scissors, cross, hanger, flower, key
  const bg = ['#2f4a42', '#5b1f28', '#7a4a22', '#23282c', '#0e7a4b', '#2b3650', '#6b2f52', '#2f3f4c'];
  for (let i = 0; i < 8; i++) {
    const x = i * 256 + 128, y = 512; g.fillStyle = bg[i]; g.fillRect(x - 128, y - 128, 256, 256); g.strokeStyle = g.fillStyle = '#f3e6c8'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 6; g.strokeRect(x - 112, y - 112, 224, 224); g.lineWidth = 11; g.beginPath();
    if (i === 0) { g.moveTo(x - 58, y - 20); g.lineTo(x + 38, y - 20); g.quadraticCurveTo(x + 36, y + 58, x - 10, y + 60); g.quadraticCurveTo(x - 56, y + 58, x - 58, y - 20); g.fill(); g.beginPath(); g.arc(x + 44, y + 8, 22, -1.6, 1.8); for (const k of [-34, -8, 18]) { g.moveTo(x + k, y - 42); g.bezierCurveTo(x + k + 14, y - 56, x + k - 14, y - 66, x + k, y - 82); } g.stroke(); }
    if (i === 1) { g.moveTo(x - 44, y - 74); g.lineTo(x + 44, y - 74); g.quadraticCurveTo(x + 48, y + 14, x, y + 16); g.quadraticCurveTo(x - 48, y + 14, x - 44, y - 74); g.fill(); g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x, y + 74); g.moveTo(x - 34, y + 76); g.lineTo(x + 34, y + 76); g.stroke(); }
    if (i === 2) { g.save(); g.translate(x, y); g.rotate(-.5); g.ellipse(0, 0, 86, 40, 0, 0, 7); g.fill(); g.strokeStyle = bg[2]; g.lineWidth = 9; g.beginPath(); for (const k of [-44, -10, 24]) { g.moveTo(k, -24); g.lineTo(k + 24, 14); } g.stroke(); g.restore(); }
    if (i === 3) { g.arc(x - 38, y + 52, 24, 0, 7); g.moveTo(x + 62, y + 52); g.arc(x + 38, y + 52, 24, 0, 7); g.moveTo(x - 26, y + 32); g.lineTo(x + 40, y - 78); g.moveTo(x + 26, y + 32); g.lineTo(x - 40, y - 78); g.stroke(); }
    if (i === 4) { g.fillRect(x - 24, y - 80, 48, 160); g.fillRect(x - 80, y - 24, 160, 48); }
    if (i === 5) { g.arc(x, y - 56, 18, 2.6, 7.2); g.quadraticCurveTo(x + 14, y - 34, x, y - 24); g.lineTo(x + 84, y + 40); g.lineTo(x - 84, y + 40); g.lineTo(x, y - 24); g.stroke(); }
    if (i === 6) { for (let k = 0; k < 6; k++) { g.save(); g.translate(x, y - 20); g.rotate(k * 1.047); g.beginPath(); g.ellipse(0, -34, 17, 30, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x, y + 92); g.stroke(); g.fillStyle = bg[6]; g.beginPath(); g.arc(x, y - 20, 14, 0, 7); g.fill(); }
    if (i === 7) { g.arc(x, y - 44, 32, 0, 7); g.moveTo(x, y - 12); g.lineTo(x, y + 80); g.moveTo(x, y + 76); g.lineTo(x + 32, y + 76); g.moveTo(x, y + 46); g.lineTo(x + 24, y + 46); g.stroke(); }
  }
  const hrs = (x, a, b, bgc, fc) => { box(x + 30, 640, 196, 256, bgc); g.strokeStyle = fc; g.lineWidth = 4; g.strokeRect(x + 38, 648, 180, 240); F(27); txt(a, x + 128, 684, fc, 'center'); F(15); txt('ორშ – პარ', x + 128, 724, fc, 'center'); F(25); txt(b, x + 128, 752, fc, 'center'); F(15); txt('შაბ – კვი', x + 128, 794, fc, 'center'); F(25); txt('11:00–18:00', x + 128, 822, fc, 'center'); F(13); txt('WELCOME', x + 128, 862, fc, 'center'); };
  hrs(0, 'ღიაა', '10:00–20:00', '#f5f1e6', '#23282c'); hrs(256, 'სამუშაო დრო', '09:00–21:00', '#23282c', '#f2e6c8'); 
  box(512, 640, 256, 256, '#0f4c81'); box(524, 652, 232, 40, '#1d6fb0'); F(20); txt('ბანკომატი · ATM', 640, 673, '#fff', 'center'); for (let i = 0; i < 6; i++) { box(i % 2 ? 648 : 528, 708 + (i >> 1) * 56, 104, 42, '#e9f2f8'); F(16); txt(['50 ₾', '100 ₾', '200 ₾', 'ბალანსი', 'ENGLISH', 'სხვა'][i], (i % 2 ? 700 : 580), 730 + (i >> 1) * 56, '#0f3a5f', 'center'); }
  const gr = g.createLinearGradient(768, 640, 1280, 896); gr.addColorStop(0, '#2a8fd0'); gr.addColorStop(1, '#7fd0ee'); g.fillStyle = gr; g.fillRect(768, 640, 512, 256); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(768, 896); g.bezierCurveTo(900, 790, 1020, 900, 1280, 800); g.lineTo(1280, 896); g.fill(); F(76); txt('ნაყინი', 985, 740, '#fff', 'center'); [['#f2b0c0', 1190], ['#f7e6b0', 1232]].forEach(([c1, x], i) => { g.fillStyle = '#c98a4a'; g.beginPath(); g.moveTo(x - 24, 770 - i * 20); g.lineTo(x + 24, 770 - i * 20); g.lineTo(x, 860 - i * 20); g.fill(); g.fillStyle = c1; g.beginPath(); g.arc(x, 750 - i * 20, 28, 0, 7); g.fill(); });
  g.fillStyle = '#c8342a'; g.beginPath(); for (let i = 0; i < 32; i++) { const r = i % 2 ? 104 : 124, a = i / 32 * 6.2832; g.lineTo(1408 + Math.cos(a) * r, 768 + Math.sin(a) * r); } g.fill(); F(58); txt('−30%', 1408, 760, '#fff', 'center'); F(22); txt('ფასდაკლება', 1408, 806, '#ffe6b0', 'center');
  for (const [y, s, c1] of [[640, 'ღიაა', '#ff5a4a'], [768, 'OPEN', '#ff4a6a']]) { g.save(); g.shadowColor = c1; g.shadowBlur = 16; g.strokeStyle = c1; g.lineWidth = 6; g.beginPath(); g.roundRect(1552, y + 14, 224, 100, 40); g.stroke(); F(58); g.textAlign = 'center'; g.fillStyle = '#ffd2c4'; g.fillText(s, 1664, y + 67); g.restore(); }
  box(1792, 640, 256, 256, '#04140c'); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const a = Math.abs(i - 7.5), b = Math.abs(j - 7.5), on = (a < 2.6 || b < 2.6), rim = on && (a > 6.6 || b > 6.6 || (a > 1.6 && b > 1.6)); g.fillStyle = rim ? '#d8ffe8' : on ? '#22e07a' : '#0a2a1a'; g.beginPath(); g.arc(1800 + i * 16, 648 + j * 16, 5.6, 0, 7); g.fill(); }
  box(0, 896, 512, 128, '#7a4a22'); g.strokeStyle = '#f0dcae'; g.lineWidth = 5; g.strokeRect(10, 906, 492, 108); F(44, 700, 'ShopSerif'); txt('ცხელი შოთი 1.50 ₾', 256, 962, '#f6e6c0', 'center');
  g.globalAlpha = 1; F(74, 700, 'ShopSerif'); NUMS.forEach((n, i) => { const x = 832 + i * 128; txt(n, x + 2, 964, '#3a2a10', 'center'); txt(n, x, 961, '#e6bd62', 'center'); });
}
// Goods picture: where each thing lies, in pixels of 2048
const GD = i => [i % 4 * 512, (i >> 2) * 256, 512, 256], GF = i => [i * 256, 768, 256, 512], GX = { rail: [1024, 768, 512, 512], tree: [1536, 768, 256, 512], tree2: [1792, 768, 256, 512], church: [1024, 1280, 256, 384], tone: [1280, 1280, 512, 384], bagrail: [1792, 1280, 256, 384] }, GB = i => [i * 256, 1280, 256, 222], GH = i => [(i & 7) * 256 + 4, 1664 + (i >> 3) * 192 + 4, 248, 184];

// ---------- materials ----------
const U = { uNight: shared.uNight, uTime: shared.uTime, uRoom: { value: null }, uMat: { value: null }, uGoods: { value: null }, uText: { value: null }, uMask: { value: null }, uRoomsOn: { value: 0 }, uWall: { value: null } };
const VERT = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM,aL; attribute vec4 aC; attribute vec2 aU; varying vec2 vU; flat varying vec4 vM,vL; varying vec4 vC; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=aU; vM=aM; vL=aL; vC=aC; vW=(modelMatrix*vec4(position,1.)).xyz;'); };
const HEAD = `precision highp sampler2DArray; varying vec2 vU; flat varying vec4 vM,vL; varying vec4 vC; varying vec3 vW; uniform float uNight,uTime,uRoomsOn; vec3 gE; float gR,gMt,gH; vec3 lin(vec3 c){ return c*c*(c*.305+.682)+c*.0125; }`;
function solidMat() {
  const m = new T.MeshStandardMaterial({ roughness: .7 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); VERT(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${HEAD} uniform sampler2DArray uRoom,uMat,uWall; const float WS[16]=float[16](${SCALE.map(v => v.toFixed(3)).join(',')}); uniform sampler2D uGoods,uText,uMask;
      float hs(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
      float vn(vec2 p){ vec2 i=floor(p),f=p-i; f*=f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y); }
      float letter(vec2 q,float id,float e){ if(q.x<.004||q.x>.996||q.y<.01||q.y>.99) return 0.; vec2 c=vec2(mod(id,4.),floor(id/4.)); return smoothstep(.5-e,.5+e,texture(uMask,vec2((c.x+q.x)/4.,(c.y+1.-q.y)*${CH}./${MH}.)).r); }
      float glowL(vec2 q,float id,float l){ if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 0.; vec2 c=vec2(mod(id,4.),floor(id/4.)); return textureLod(uMask,vec2((c.x+q.x)/4.,(c.y+1.-q.y)*${CH}./${MH}.),l).r; }
      vec4 rm(vec4 c,vec2 q,float layer,float lod){ vec2 e=vec2(1.5+exp2(lod)*.5), p=clamp(c.xy+vec2(q.x,1.-q.y)*c.zw,c.xy+e,c.xy+c.zw-e)/vec2(1280.,960.); return textureLod(uRoom,vec3(p,layer),lod); }
      vec3 room(vec2 p,vec3 d,float w,float h,float seed,float layer,float px){ // p in metres on the pane, d into the room
        float n=w>6.4?2.:1., rw=w/n; if(mod(seed,2.)>.5){ p.x=w-p.x; d.x=-d.x; } const float D=4.;
        vec3 t=vec3(((d.x>0.?w:0.)-p.x)/(abs(d.x)<1e-4?1e-4:d.x),((d.y>0.?h:0.)-p.y)/(abs(d.y)<1e-4?1e-4:d.y),D/d.z); float k=min(t.x,min(t.y,t.z)); vec3 q=vec3(p,0.)+d*k; float lod=clamp(log2(px*128.*(1.+k*.15)),0.,3.5); vec3 c;
        if(t.z<=k) c=rm(vec4(0,0,640,384),vec2(fract(q.x/rw),q.y/h),layer,lod).rgb;
        else if(t.x<=k) c=d.x<0.?rm(vec4(640,384,320,384),vec2(q.z/D,q.y/h),layer,lod).rgb:rm(vec4(960,384,320,384),vec2(1.-q.z/D,q.y/h),layer,lod).rgb;
        else c=d.y<0.?rm(vec4(0,768,640,192),vec2(fract(q.x/rw),q.z/D),layer,lod).rgb:rm(vec4(640,768,640,192),vec2(fract(q.x/rw),1.-q.z/D),layer,lod).rgb;
        float tm=2.6/d.z, tn=1.3/d.z; if(tm<k){ vec2 a=p+d.xy*tm; vec4 s=rm(vec4(0,384,640,384),vec2(fract(a.x/rw),a.y/h),layer,lod); c=c*(1.-s.a)+s.rgb*min(s.a*1.2,1.); }
        if(tn<k){ vec2 a=p+d.xy*tn; vec4 s=rm(vec4(640,0,640,384),vec2(fract(a.x/rw),a.y/h),layer,lod); c=c*(1.-s.a)+s.rgb*min(s.a*1.2,1.); } return c; }`)
      .replace('#include <map_fragment>', `
      float md=floor(vM.x+.5), id=floor(vM.w+.5); vec3 base=lin(vC.rgb), sec=lin(vL.rgb/255.); gE=vec3(0.); gR=vM.z/255.; gMt=0.; gH=0.; float em=vM.y/255.; diffuseColor.rgb=base;
      vec3 V0=normalize(vViewPosition), Nw=normalize(vNormal), Uw=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), Tw=normalize(cross(Uw,Nw)+vec3(1e-5)); float px=length(fwidth(vU));
      if(md<3.5){ // painted wood, cloth, timber, metal
        vec2 q=vU; float sc=md<.5?.9:md<1.5?2.2:md<2.5?.7:.8; if(md>.5&&md<1.5&&vL.a>0.){ float sw=vL.a/100., a=abs(fract(q.x/sw)-.5)*2., f=clamp(fwidth(q.x/sw)*2.,.02,1.); base=mix(base,sec,mix(smoothstep(.5-f,.5+f,a),.5,smoothstep(.5,1.,f))); }
        float t=texture(uMat,vec3(q*sc,md)).r, u=texture(uMat,vec3(q*.17+.3,md>.5&&md<1.5?2.:3.)).r; float l=t/.31; gH=(t-.3)*(md<1.5?.5:md>2.5?.12:1.); diffuseColor.rgb=base*mix(1.,l,md>2.5?.10:md>1.5?1.:.55);
        if(md<.5){ float w=smoothstep(.40,.52,u+(t-.3)*.5)*mix(.25,1.,step(90.,vM.z)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(base*.55,vec3(.22,.17,.12),.35),w*.6); gR=mix(gR,.85,w); }
        else if(md<1.5) diffuseColor.rgb*=.78+.35*smoothstep(.2,.42,u); else if(md>2.5){ gMt=.55; gR=clamp(gR+(t-.3)*.3,.2,.95); diffuseColor.rgb*=.85; }
        diffuseColor.rgb*=vC.a; gE=base*em*smoothstep(.05,.6,uNight)*.4;
      } else if(md<4.5){ // lettering on a board: 0 painted, 1 standing letters, 2 light box, 3 neon
        float st=floor(vM.z+.5), tpx=length(fwidth(vU*vec2(1024.,${CH}.))), e=clamp(tpx*.4,.09,.5), cw=vL.a/20.; vec2 m=vec2(1./cw,1024./${CH}./cw); gR=.55;
        float t=texture(uMat,vec3(vU/m*.9,st<.5?0.:3.)).r; vec3 bd=base*(st>1.5?1.:mix(1.,t/.31,st<.5?.4:.08)); float a; 
        if(st>.5&&st<1.5){ vec3 vv=vec3(dot(V0,Tw),dot(V0,Uw),max(dot(V0,Nw),.2)); vec2 o=vv.xy/vv.z*.035*m; a=letter(vU+o,id,e); float side=0.; for(int i=1;i<5;i++) side=max(side,letter(vU+o*(1.-float(i)/5.),id,e)); float sh=letter(vU+vec2(-.03,.035)*m,id,.5); vec3 c=bd*(1.-.55*sh); c=mix(c,sec*.38,side); diffuseColor.rgb=mix(c,sec,a); gE=sec*glowL(vU,id,4.5)*uNight*.5*em+sec*a*uNight*.35*em; gR=mix(.6,.35,a); }
        else if(st<.5){ a=letter(vU,id,e); float wear=smoothstep(.30,.42,texture(uMat,vec3(vU/m*.5,3.)).r); diffuseColor.rgb=mix(bd,sec*(.8+.6*t),a*(1.-.45*wear)); gE=diffuseColor.rgb*em*uNight*.5; }
        else if(st<2.5){ a=letter(vU,id,e); vec3 c=mix(base,sec,a); vec2 b=vU/m; float hot=.82+.18*sin(vU.x/m.x*9.); diffuseColor.rgb=c*.75; gR=.25; gE=c*hot*(mix(.10,1.25,smoothstep(.05,.6,uNight))); }
        else { a=letter(vU,id,e); float g=glowL(vU,id,3.)*.5+glowL(vU,id,5.)*.7; diffuseColor.rgb=bd*.5+sec*a*.4; gE=(mix(sec,vec3(1.),.35)*a*1.7+sec*g*.7)*mix(.35,1.5,uNight); }
      } else if(md<5.5){ vec4 g=texture(uGoods,vU); if(g.a<.45) discard; g.rgb/=max(g.a,.3); diffuseColor.rgb=g.rgb*g.rgb*0.+g.rgb*mix(vec3(1.),base,.0)*vC.a*1.05; gR=.62; gE=diffuseColor.rgb*em*mix(.10,.85,uNight);
      } else if(md<6.5){ vec4 g=texture(uText,vU); if(g.a<.4) discard; g.rgb/=max(g.a,.3); diffuseColor.rgb=g.rgb*(em>.6?.4:.92); gR=.5; gE=g.rgb*em*mix(.45,1.7,uNight);
      } else if(md<7.5){ float w=vL.x/20., h=vL.y/40.; vec3 d=vec3(-dot(V0,Tw),-dot(V0,Uw),max(dot(V0,Nw),.03)); float dist=length(vViewPosition); vec3 c=uRoomsOn>.5?room(vU,d/d.z,w,h,vL.z,vL.a,px):vec3(.12,.09,.06);
        float on=mix(1.,step(.16,fract(vL.z*.0618)),smoothstep(.5,.8,uNight)); diffuseColor.rgb=vec3(0.); gR=1.; gE=c*mix(.42,.8,smoothstep(.05,.7,uNight))*mix(.07,1.,on);
      } else if(md<8.5){ diffuseColor.rgb=base*.6; gE=base*mix(.5+em*.4,3.2*em+.4,smoothstep(.05,.6,uNight)); gR=.4;
      } else if(md>10.5){ // clipped leaves (and blossoms in the second colour)
        vec2 q=vU*vec2(16.,20.); vec2 i=floor(q), f=fract(q)-.5; float n=hs(i), d=length(f+vec2(n-.5,fract(n*17.)-.5)*.5), fa=smoothstep(.12,.03,px); float lf=mix(.75,smoothstep(.62,.18,d)*(.45+.8*fract(n*7.3)),fa); vec3 c=base*lf*1.25; if(vL.a>1.) c=mix(c,sec*(.55+.7*fract(n*5.1))*mix(.8,smoothstep(.6,.2,d)*1.15,fa),step(1.-vL.a/255.,fract(n*3.7))); diffuseColor.rgb=c*(.25+.75*vC.a); gR=.85;
      } else if(md>9.5){ // the wall's own plaster, stone or brick
        float ly=id; vec3 t=texture(uWall,vec3(vU*WS[int(ly)],ly)).rgb*2.5; float n1=vn(vW.xz*.6+vW.y*.6), n2=vn(vec2(vW.x+vW.z,vW.y)*vec2(6.,2.5)); diffuseColor.rgb=base*mix(vec3(1.),t,ly<.5?.7:.85)*(.86+.18*n1+.10*n2); diffuseColor.rgb*=.45+.55*vC.a; gR=.9; gH=(t.g-1.)*.5;
      } else { float k=vU.y*13., s=sin(k*6.2832), f=clamp(px*13.,0.,1.); float t=texture(uMat,vec3(vU*.6,3.)).r; diffuseColor.rgb=base*(1.+.35*s*(1.-f))*mix(.7,1.3,t/.6); gR=.5; gMt=.5; gH=s*.35*(1.-f); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMt;')
      .replace('#include <normal_fragment_maps>', `if(md<3.5||md>8.5&&md<10.5){ vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition); vec3 r1=cross(dy,normal),r2=cross(normal,dx); float dt=dot(dx,r1); float f=smoothstep(14.,3.,length(vViewPosition)); vec3 gr=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2)*.012*f; normal=normalize(abs(dt)*normal+gr); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;');
  };
  return m;
}
// Glass adds its reflection to what lies behind it; the same mesh carries the warm light on the pavement at night.
function glassMat() {
  const m = new T.MeshStandardMaterial({ color: 0, roughness: .04, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); VERT(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD + 'float hg(float p){ return fract(sin(p*127.1)*43758.5); }')
      .replace('#include <map_fragment>', 'if(vM.x<.5) diffuseColor=vec4(0.,0.,0.,.07);')
      .replace('#include <opaque_fragment>', `if(vM.x>.5){ vec2 q=vU; float f=vM.x<1.5?smoothstep(1.,.0,abs(q.x))*pow(max(1.-q.y,0.),1.6):pow(max(1.-length(q),0.),2.2); outgoingLight=lin(vC.rgb)*f*vC.a*smoothstep(.15,.75,uNight)*(vM.x<1.5?.22:1.1); diffuseColor.a=0.; if(uNight<.1) discard; }
        else { vec3 Vv=normalize(vViewPosition), r=inverseTransformDirection(reflect(-Vv,normal),viewMatrix); float an=atan(r.z,r.x)*7.+vL.x, i=floor(an); float sky=smoothstep(-.03,.05,r.y-(.30+.38*hg(i)+.02*sin(vW.x*.7+vW.z*.9))), fr=.05+.95*pow(1.-max(dot(normal,Vv),0.),5.);
          vec3 wall=mix(vec3(.30,.26,.21),vec3(.42,.36,.28),hg(i+3.))*(1.-.5*step(.6,fract(r.y*9.))*step(.45,fract(an*3.)))*fr*mix(.8,.06,uNight); outgoingLight=mix(wall,min(outgoingLight,vec3(1.6))*1.15,sky)+vec3(.004,.006,.006); diffuseColor.a=.07+fr*.55; }
        #include <opaque_fragment>`);
  };
  return m;
}

// ---------- writing geometry fast ----------
class Buf {
  constructor(n) { this.cap = n; this.P = new Float32Array(n * 3); this.N = new Int8Array(n * 4); this.U = new Float32Array(n * 2); this.C = new Uint8Array(n * 4); this.M = new Uint8Array(n * 4); this.L = new Uint8Array(n * 4); this.I = new Uint32Array(n * 2); this.reset(); }
  reset() { this.n = 0; this.i = 0; this.frame(0, 0, 0, 1, 0); this.k = [255, 255, 255, 255]; this.m = [0, 0, 170, 0]; this.l = [0, 0, 0, 0]; return this; }
  // Local axes: x to the right along the front, y up, z out to the street
  frame(ox, oy, oz, nx, nz) { this.ox = ox; this.oy = oy; this.oz = oz; this.c = nz; this.s = nx; if (nx === 1 && nz === 0 && !ox && !oz) { this.c = 1; this.s = 0; } return this; }
  room4(v, i) { if (this.n + v <= this.cap && this.i + i <= this.I.length) return; const g = (a, k) => { const b = new a.constructor(a.length * 2); b.set(a); this[k] = b; }; this.cap *= 2; for (const k of 'PNUCMLI') g(this[k], k); if (this.i + i > this.I.length || this.n + v > this.cap) this.room4(v, i); }
  col(h, a = 255) { this.k = [h >> 16 & 255, h >> 8 & 255, h & 255, a]; return this; }
  mode(m, e = 0, r = 170, id = 0) { this.m = [m, e, r, id]; return this; }
  second(h, a = 0) { this.l = [h >> 16 & 255, h >> 8 & 255, h & 255, a]; return this; }
  v(x, y, z, nx, ny, nz, u, w) {
    const n = this.n++, a = n * 3, b = n * 4, { c, s, k, m, l } = this; this.P[a] = this.ox + c * x + s * z; this.P[a + 1] = this.oy + y; this.P[a + 2] = this.oz - s * x + c * z;
    this.N[b] = (c * nx + s * nz) * 127; this.N[b + 1] = ny * 127; this.N[b + 2] = (-s * nx + c * nz) * 127; this.U[n * 2] = u; this.U[n * 2 + 1] = w;
    this.C[b] = k[0]; this.C[b + 1] = k[1]; this.C[b + 2] = k[2]; this.C[b + 3] = k[3]; this.M[b] = m[0]; this.M[b + 1] = m[1]; this.M[b + 2] = m[2]; this.M[b + 3] = m[3]; this.L[b] = l[0]; this.L[b + 1] = l[1]; this.L[b + 2] = l[2]; this.L[b + 3] = l[3];
  }
  q4(n) { const I = this.I, i = this.i; I[i] = n; I[i + 1] = n + 1; I[i + 2] = n + 2; I[i + 3] = n; I[i + 4] = n + 2; I[i + 5] = n + 3; this.i += 6; }
  // Four corners, counter-clockwise from the lower left; uv rectangle
  quad(a, b, c, d, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    this.room4(4, 6); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const n = this.n;
    this.v(a[0], a[1], a[2], x, y, z, u0, v0); this.v(b[0], b[1], b[2], x, y, z, u1, v0); this.v(c[0], c[1], c[2], x, y, z, u1, v1); this.v(d[0], d[1], d[2], x, y, z, u0, v1); this.q4(n); return this;
  }
  flat(x0, x1, y0, y1, z, u0 = x0, v0 = y0, u1 = x1, v1 = y1) { return this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], u0, v0, u1, v1); }
  // faces: bits front 1, back 2, left 4, right 8, top 16, bottom 32
  box(x0, x1, y0, y1, z0, z1, f = 61) {
    this.room4(24, 36); const q = (n, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, u0, v0, u1, v1) => { this.v(ax, ay, az, nx, ny, nz, u0, v0); this.v(bx, by, bz, nx, ny, nz, u1, v0); this.v(cx, cy, cz, nx, ny, nz, u1, v1); this.v(dx, dy, dz, nx, ny, nz, u0, v1); this.q4(n); };
    if (f & 1) q(this.n, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1, x0, y0, x1, y1); if (f & 2) q(this.n, x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0, 0, -1, x0, y0, x1, y1);
    if (f & 4) q(this.n, x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0, z0, y0, z1, y1); if (f & 8) q(this.n, x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 1, 0, 0, z1, y0, z0, y1);
    if (f & 16) q(this.n, x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, 0, 1, 0, x0, z1, x1, z0); if (f & 32) q(this.n, x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, 0, -1, 0, x0, z0, x1, z1); return this;
  }
  tri(a, b, c) { this.room4(4, 6); const n = this.n; this.quad(a, b, c, c, 0, 0, .5, .5); this.i -= 3; return this; }
  // Round things: profile [[r,y],…] turned about the upright at x,z
  turn(x, z, P, s = 8, cap = false) {
    this.room4((s + 1) * P.length + s + 2, s * 6 * P.length); const b = this.n; for (let j = 0; j < P.length; j++) { const p = P[Math.max(0, j - 1)], q = P[Math.min(P.length - 1, j + 1)], dr = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dr, dy) || 1; for (let i = 0; i <= s; i++) { const a = i / s * 6.28319, X = Math.sin(a), Z = Math.cos(a); this.v(x + X * P[j][0], P[j][1], z + Z * P[j][0], X * dy / l, -dr / l, Z * dy / l, i / s * P[j][0] * 6, P[j][1]); } }
    const I = this.I; for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < s; i++) { const k = b + j * (s + 1) + i; let o = this.i; I[o] = k; I[o + 1] = k + 1; I[o + 2] = k + s + 2; I[o + 3] = k; I[o + 4] = k + s + 2; I[o + 5] = k + s + 1; this.i += 6; }
    if (cap) { const y = P.at(-1)[1], r = P.at(-1)[0], c = this.n; this.v(x, y, z, 0, 1, 0, 0, 0); for (let i = 0; i <= s; i++) { const a = i / s * 6.28319; this.v(x + Math.sin(a) * r, y, z + Math.cos(a) * r, 0, 1, 0, Math.sin(a) * r, Math.cos(a) * r); if (i < s) { I[this.i++] = c; I[this.i++] = c + 1 + i; I[this.i++] = c + 2 + i; } } }
    return this;
  }
  tube(P, r, s = 4) {
    const L = P.length; this.room4((s + 1) * L, s * 6 * L); const b = this.n; for (let j = 0; j < L; j++) { const p = P[Math.max(0, j - 1)], q = P[Math.min(L - 1, j + 1)], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, h = Math.abs(d[1]) / l > .9 ? [1, 0, 0] : [0, 1, 0]; let a = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]]; const la = Math.hypot(...a); a = a.map(v => v / la); const e = [(d[1] * a[2] - d[2] * a[1]) / l, (d[2] * a[0] - d[0] * a[2]) / l, (d[0] * a[1] - d[1] * a[0]) / l]; for (let i = 0; i <= s; i++) { const t = i / s * 6.28319, c = Math.cos(t), n = Math.sin(t), N = [a[0] * c + e[0] * n, a[1] * c + e[1] * n, a[2] * c + e[2] * n]; this.v(P[j][0] + N[0] * r, P[j][1] + N[1] * r, P[j][2] + N[2] * r, ...N, i / s * .1, j * .1); } }
    const I = this.I; for (let j = 0; j < L - 1; j++) for (let i = 0; i < s; i++) { const k = b + j * (s + 1) + i, o = this.i; I[o] = k; I[o + 1] = k + 1; I[o + 2] = k + s + 2; I[o + 3] = k; I[o + 4] = k + s + 2; I[o + 5] = k + s + 1; this.i += 6; } return this;
  }
  pic(x0, x1, y0, y1, z, r, S = 2048, H = S) { return this.flat(x0, x1, y0, y1, z, r[0] / S, 1 - (r[1] + r[3]) / H, (r[0] + r[2]) / S, 1 - r[1] / H); }
  txt(x0, x1, y0, y1, z, r) { return this.flat(x0, x1, y0, y1, z, r[0], 1 - r[1] - r[3], r[0] + r[2], 1 - r[1]); }
  // Finished pieces are kept once and copied with a turn and a shift
  keep() { const o = {}, n = this.n; for (const [k, w] of [['P', 3], ['N', 4], ['U', 2], ['C', 4], ['M', 4], ['L', 4]]) o[k] = this[k].slice(0, n * w); o.I = this.I.slice(0, this.i); o.n = n; this.reset(); return o; }
  stamp(o, x = 0, y = 0, z = 0, ry = 0, sc = 1) {
    this.room4(o.n, o.I.length); const n0 = this.n, c0 = Math.cos(ry), s0 = Math.sin(ry), C = this.c * c0 - this.s * s0, S = this.s * c0 + this.c * s0, X = this.ox + this.c * x + this.s * z, Y = this.oy + y, Z = this.oz - this.s * x + this.c * z, P = this.P, N = this.N, p = o.P, q = o.N;
    for (let i = 0, a = n0 * 3, b = n0 * 4, j = 0, k = 0; i < o.n; i++, a += 3, b += 4, j += 3, k += 4) { const px = p[j] * sc, pz = p[j + 2] * sc; P[a] = X + C * px + S * pz; P[a + 1] = Y + p[j + 1] * sc; P[a + 2] = Z - S * px + C * pz; N[b] = C * q[k] + S * q[k + 2]; N[b + 1] = q[k + 1]; N[b + 2] = -S * q[k] + C * q[k + 2]; }
    this.U.set(o.U, n0 * 2); this.C.set(o.C, n0 * 4); this.M.set(o.M, n0 * 4); this.L.set(o.L, n0 * 4); for (let i = 0, I = this.I, t = this.i; i < o.I.length; i++) I[t + i] = o.I[i] + n0; this.i += o.I.length; this.n += o.n; return this;
  }
  geo() {
    const g = new T.BufferGeometry(), n = this.n; g.setAttribute('position', new T.BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(this.N.slice(0, n * 4), 4, true)); g.setAttribute('aU', new T.BufferAttribute(this.U.slice(0, n * 2), 2)); g.setAttribute('aC', new T.BufferAttribute(this.C.slice(0, n * 4), 4, true)); g.setAttribute('aM', new T.BufferAttribute(this.M.slice(0, n * 4), 4)); g.setAttribute('aL', new T.BufferAttribute(this.L.slice(0, n * 4), 4)); g.setIndex(new T.BufferAttribute(n < 65536 ? Uint16Array.from(this.I.subarray(0, this.i)) : this.I.slice(0, this.i), 1)); return g;
  }
}
const STEEL = 0x2b2e30;
let A, B, G, PF, mSolid, mGlass, mDepth; // fronts, small things, glass
function prefabs() {
  const b = new Buf(6000), P = {}, k = (n, f) => { b.reset(); f(b); P[n] = b.keep(); };
  k('lamp', b => { b.col(0x1f2324).mode(3, 0, 110); b.tube([[0, 0, 0], [0, .22, .05], [0, .36, .22], [0, .34, .44], [0, .22, .54]], .012, 4); b.turn(0, .55, [[.15, .06], [.1, .15], [.035, .2], [.02, .26]], 9).turn(0, .55, [[.09, .155], [.145, .062]].reverse().map(p => [p[0], p[1]]), 9); b.col(0xffdca8).mode(8, 255); b.turn(0, .55, [[.0, .055], [.045, .08], [.03, .13]], 6); });
  k('handle', b => { b.col(0xc9ccce).mode(3, 0, 70).tube([[0, 0, 0], [0, 0, .06], [0, .55, .06], [0, .55, 0]], .013, 4); });
  k('knob', b => { b.col(0xb58b4a).mode(3, 0, 80).box(-.025, .025, -.09, .09, 0, .012).tube([[0, .02, .012], [0, .02, .055], [-.1, .02, .055]], .01, 4); });
  k('chair', b => { b.col(0x7a5234).mode(2, 0, 150).box(-.2, .2, .44, .47, -.2, .2, 63); for (const y of [.62, .74, .86]) b.box(-.2, .2, y, y + .07, -.225, -.205, 63); b.col(STEEL).mode(3, 0, 110); for (const x of [-.19, .19]) { b.tube([[x, 0, .2], [x, .45, .16]], .011, 4); b.tube([[x, 0, -.22], [x, .45, -.17], [x, .95, -.23]], .011, 4); b.tube([[x, .2, .18], [x, .2, -.2]], .008, 3); } });
  k('mono', b => { b.col(0xe9e6dc).mode(0, 0, 110).box(-.22, .22, .42, .45, -.2, .24, 63); for (const x of [-.18, -.06, .06, .18]) b.box(x - .035, x + .035, .5, .84, -.25, -.22, 63); b.box(-.23, .23, .82, .9, -.25, -.22, 63); for (const x of [-.22, .2]) { b.box(x, x + .03, 0, .42, .18, .23, 63).box(x, x + .03, 0, .82, -.25, -.2, 63).box(x, x + .03, .62, .65, -.22, .2, 63); } });
  k('table', b => { b.col(0x8a5f3c).mode(2, 0, 140).turn(0, 0, [[.0, .72], [.35, .72], [.36, .735], [.35, .75]], 16, true).col(STEEL).mode(3, 0, 110).turn(0, 0, [[.22, 0], [.2, .025], [.03, .05], [.028, .72]], 8); b.col(0xf2efe8).mode(0, 0, 60).turn(.12, .08, [[.025, .752], [.038, .81]], 7).turn(.12, .08, [[.06, .752], [.065, .758]], 8, true).turn(-.13, -.06, [[.025, .752], [.038, .81]], 7).col(0x8a4a30).mode(0, 0, 90).turn(-.02, .02, [[.03, .752], [.04, .8], [.02, .85]], 7); });
  for (const [i, c, d] of [[0, 0xe8dfc8, 0], [1, 0x8f2f27, 0], [2, 0x2d5a45, 0], [3, 0xe8dfc8, 0x2d5a45]]) k('umb' + i, b => { b.col(0x6d4a2d).mode(2, 0, 150).turn(0, 0, [[.025, .05], [.022, 2.5]], 6); b.col(0x55585a).mode(3).turn(0, 0, [[.27, 0], [.27, .06], [.05, .08]], 10); const N = 8, r = 1.35; for (let i = 0; i < N; i++) { b.col(d && i % 2 ? d : c).mode(1, 40, 230); const a = i / N * 6.2832, e = (i + 1) / N * 6.2832, p = (t, q, y) => [Math.sin(t) * q, y, Math.cos(t) * q], m = (a + e) / 2; const x = [p(a, r, 2.12), p(e, r, 2.12), p(e, r * .5, 2.42), p(a, r * .5, 2.42)]; b.quad(x[0], x[1], x[2], x[3], 0, 0, 1, .7); b.quad(x[1], x[0], x[3], x[2], 0, 0, 1, .7); b.tri(x[3], x[2], [0, 2.56, 0]).tri(x[2], x[3], [0, 2.56, 0]); const l = [p(a, r, 1.96), p(e, r, 1.96)]; b.quad(l[0], l[1], x[1], x[0], 0, 0, 1, .16).quad(l[1], l[0], x[0], x[1], 0, 0, 1, .16); } });
  k('stand', b => { b.col(0x7d5a3a).mode(2, 0, 190); for (const x of [-.62, .57]) b.box(x, x + .05, 0, .62, -.3, -.25, 63).box(x, x + .05, 0, .36, .3, .35, 63).box(x, x + .05, .28, .33, -.28, .32, 63); });
  k('pail', b => { b.col(0x8c9498).mode(3, 0, 110).turn(0, 0, [[.12, 0], [.155, .32], [.165, .33]], 10); b.col(0x24301c).mode(0, 0, 230).turn(0, 0, [[.15, .29], [.0, .3]], 8); });
  k('planter', b => { b.col(0x3a4238).mode(0, 0, 190).box(-.24, .24, 0, .46, -.24, .24, 61).box(-.27, .27, .42, .5, -.27, .27, 61).col(0x2a2018).box(-.23, .23, .47, .505, -.23, .23, 16); });
  k('freezer', b => { b.col(0xeef3f5).mode(0, 0, 90).box(-.65, .65, .08, .86, -.32, .32, 61).col(0x3a4044).box(-.6, .6, 0, .08, -.28, .28, 13); b.col(0xc9d2d6).mode(3, 0, 80).box(-.66, .66, .84, .9, -.33, .33, 29).col(0x1c2a33).mode(0, 0, 20).box(-.6, .6, .9, .905, -.27, .27, 16); b.mode(6, 40).txt(-.6, .6, .16, .78, .323, TXT.ice); });
  k('atm', b => { b.col(0x174a7a).mode(0, 0, 110).box(-.4, .4, 0, 2.05, 0, .34, 61).col(0xd9dee2).box(-.33, .33, .75, 1.75, .34, .37, 61); b.mode(6, 200).txt(-.22, .22, 1.18, 1.62, .372, TXT.atm); b.col(0x8f979c).mode(3, 0, 90); b.box(-.26, .26, .86, .92, .34, .52, 61); b.col(0x33383c); for (let i = 0; i < 12; i++) b.box(-.09 + (i % 3) * .07, -.04 + (i % 3) * .07, .92, .928, .39 + (i / 3 | 0) * .03, .41 + (i / 3 | 0) * .03, 17); b.col(0x14181a).box(-.18, .1, 1.04, 1.07, .365, .374, 1).box(.16, .26, 1.04, 1.07, .365, .374, 1); b.col(0x9fd4ff).mode(8, 220).box(-.36, .36, 1.9, 1.99, .33, .345, 1); });
  // beside a front door: brass lantern, clipped box in a trough, a mound of flowers in a clay pot
  k('lantern', b => { b.col(0xa9833e).mode(3, 0, 80).box(-.045, .045, -.13, .13, 0, .018, 29).tube([[0, -.06, .01], [0, -.1, .09], [0, -.02, .15], [0, .06, .15]], .009, 4); b.col(0x23211d).turn(0, .15, [[.0, .27], [.03, .25], [.085, .2], [.085, .185]].reverse(), 6).turn(0, .15, [[.05, -.035], [.056, -.02]], 6, true); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785, c = Math.sin(a), d = Math.cos(a); b.tube([[c * .055, -.02, .15 + d * .055], [c * .082, .19, .15 + d * .082]], .006, 3); } b.col(0xffdcA0).mode(8, 255).turn(0, .15, [[.045, -.018], [.07, .185]], 6); });
  const mound = (b, y, r0, sq, c, c2, sd) => { const N = 13, M = 7, b0 = b.n; b.room4((N + 1) * (M + 1), N * M * 6); b.col(c).second(c2, c2 ? 150 : 0).mode(11); for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const t = -1.1 + (j / M) * 2.65, a = (i % N) / N * 6.2832 + (j % 2) * .24, h = hsh(sd + (i % N) * 7, j), q = r0 * (.90 + .17 * h), C = Math.cos(t), S = Math.sin(t), v = .55 + .45 * j / M; b.k[3] = 90 + 165 * v | 0; b.v(Math.sin(a) * C * q, y + S * q * sq, Math.cos(a) * C * q, Math.sin(a + (h - .5) * 1.5) * C, S * .9 + (h - .5) * .7, Math.cos(a + (h - .5) * 1.5) * C, i * .4, j * .4); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const k = b0 + j * (N + 1) + i, o = b.i; b.I.set([k, k + 1, k + N + 2, k, k + N + 2, k + N + 1], o); b.i += 6; } };
  k('box', b => { b.stamp(P.planter, 0, 0, 0, 0, .95); mound(b, .74, .29, 1, 0x5d7f38, 0, 5); });
  [[0x64803a, 0xf0b71e], [0x5d7a36, 0xd2405c], [0x64803a, 0xf4ecdc]].forEach(([c, c2], i) => k('mum' + i, b => { b.col(0xa35a38).mode(0, 0, 220).turn(0, 0, [[.12, 0], [.17, .26], [.185, .26], [.185, .32]], 10); mound(b, .42, .25, .85, c, c2, 40 + i); }));
  k('ac', b => { b.col(0xd9d8d0).mode(0, 0, 150).box(-.4, .4, 0, .55, .05, .33, 61).col(0x30363a).turn(0, 0, [[0, 0]], 3); const n = 10; b.col(0x3a4044); for (let i = 0; i < 7; i++) b.box(-.32, .12, .08 + i * .06, .1 + i * .06, .33, .335, 1); });
  return P;
}

// ---------- one shop ----------
const FRAME = [[0x2c3b4a, 0xe9dcc0], [0x5a1f24, 0xf0dfb8], [0x23382f, 0xe6cf98], [0x1d2022, 0xf4efe2], [0xe6e0d2, 0x4a2a20], [0x3b3a36, 0xe8c37a], [0x55402c, 0xf2e4c4], [0x6f8078, 0xfaf4e4], [0x7a3b22, 0xf6e6c6], [0x2a4a58, 0xf4e9cf]];
const LIGHTBOX = [[0xd8d9d4, 0xb5231f], [0x0f5c9c, 0xffffff], [0xb8281f, 0xfff1d8], [0xe8a51c, 0x23201c], [0x1d7a4a, 0xffffff], [0xc92a62, 0xffffff], [0xf0efe9, 0x1d3a5c], [0xe06a1c, 0xffffff], [0x222528, 0xf6d38a]];
const CLOTH = [[0x2a5040, 0xe9e0c8], [0x86302a, 0xefe4cc], [0x2f456a, 0xe8e4d8], [0xc2ab7c, 0x7a5a3a], [0x9a5228, 0xf0e2c4], [0x3a3c3b, 0xd8d2c2], [0x7a2438, 0xf0dfe0]];
const NEON = [0xff4a6a, 0x4ad0ff, 0xffb040, 0x8aff9a, 0xff7ad8], hsh = (s, k) => { let x = Math.imul(s ^ k * 0x9e3779b1, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
const SPARE = [3, 5, 5, 8, 10, 10, 11, 4, 12, 14, 7, 9, 6, 2, 1, 5, 10], HT = { 0: 3.12, 1: 3.5, 2: 4.1, 3: 3.12, 4: 3.6, 7: 3.7 };

// Lettering on a flat board that fills x0..x1, y0..y1 at z
function sign(b, id, x0, x1, y0, y1, z, bg, fg, style, em = 255, fill = .74) {
  const w = x1 - x0, h = y1 - y0, cw = Math.min(h * fill / (62 / 1024), w * .9 / EXT[id], 12.7), ch = cw * CH / 1024; b.col(bg).second(fg, Math.round(cw * 20)).mode(4, em, style, id); return b.flat(x0, x1, y0, y1, z, .5 - w / 2 / cw, .5 - h / 2 / ch, .5 + w / 2 / cw, .5 + h / 2 / ch);
}
/* s: {w,H,t,s}; frames are set by the caller, y=0 is the shop floor, dn = how far the pavement drops below it, av = free pavement depth */
function shop(s, dn, av, posts, pool) {
  const { w, H } = s, r = k => hsh(s.s + 17, k), pick = (a, k) => a[r(k) * a.length | 0], kn = pick(BY_TRADE[s.t] || BY_TRADE[5], 1), K = KIND[kn], nm = s.br !== undefined ? BLANK : pick(K[5], 2) /* its real name hangs over it (avenues.js) */, hw = w / 2, modern = ['grocery', 'tech', 'money', 'pharm', 'clinic', 'pawn', 'auto'].includes(kn) ? r(3) < .8 : kn === 'books' || kn === 'wine' || kn === 'flower' ? r(3) < .12 : r(3) < .38;
  const [fc, lc] = kn === 'pharm' ? [0x0f5a3c, 0xffffff] : pick(FRAME, 4), metal = modern ? 3 : 0, zf = .32, zg = .25, fH = modern ? .62 + r(5) * .2 : .5 + r(5) * .12, top = H, fy = top - fH - (modern ? 0 : .14), riser = K[1][0] === 'fig' ? .22 : modern ? .16 + r(6) * .3 : .5 + r(6) * .14, pw = modern ? .1 : .24, fr = modern ? .05 : .075;
  const frame = (h = fc, rg = modern ? 110 : 150) => A.col(h).mode(metal, 0, rg), op = fy, room = RI[K[0]];
  // the room, seen through the opening
  if (!s.c) { A.col(0xffffff).second(0).mode(7); A.l = [Math.min(255, (w - .1) * 20), Math.min(255, op * 40), s.s & 255, room]; A.flat(-hw + .05, hw - .05, 0, op, .04, 0, 0, w - .1, op); }
  // side piers, step, head
  frame(); for (const e of [-1, 1]) { const x0 = e < 0 ? -hw : hw - pw, x1 = x0 + pw; A.box(x0, x1, -dn - .1, top - .02, 0, zf, 13); if (!modern) { A.box(x0 - .03, x1 + .03, -dn - .1, .34, 0, zf + .035, 29); A.box(x0 - .03, x1 + .03, fy - .12, fy + .02, 0, zf + .045, 61); A.box(x0 + .055, x1 - .055, .5, fy - .26, zf, zf + .014, 29); } }
  A.col(0x9d968a).mode(10, 0, 0, 3).box(-hw, hw, -dn - .15, .02, 0, zf + .06, 29);
  // the door and the windows
  const dw = 1.0, nW = w - pw * 2, side = nW < 2.6 ? -1 : pick([-1, 1, 0], 7), dx = side ? side * (nW / 2 - dw / 2) : 0, tr = Math.min(2.2, op - .1), secs = side ? [side < 0 ? [dx + dw / 2, nW / 2] : [-nW / 2, dx - dw / 2]] : [[-nW / 2, -dw / 2], [dw / 2, nW / 2]];
  const glass = (x0, x1, y0, y1, z = zg) => { G.col(0).mode(0); G.l = [s.s & 255, 0, 0, 0]; G.flat(x0, x1, y0, y1, z); };
  if (s.c) { // shut today: a roller shutter in the frame of an ordinary shop, or folding timber boards
    const n = Math.max(1, Math.round(nW / (modern ? 2.9 : .62)));
    if (modern) { const c = pick([0xb9bcb8, 0xa5adb0, 0xc7c0b0, 0x8f9a94], 50); for (let i = 0; i < n; i++) { const a = -nW / 2 + i * nW / n, b = a + nW / n; A.col(c).mode(9).flat(a + .04, b - .04, .04, op - .24, zg - .05); A.col(0x7d8283).mode(3, 0, 120).box(a, a + .05, 0, op - .24, zg - .06, zg, 13).box(b - .05, b, 0, op - .24, zg - .06, zg, 13).box(a + .04, b - .04, .01, .07, zg - .05, zg - .01, 49).box((a + b) / 2 - .12, (a + b) / 2 + .12, .1, .13, zg - .05, zg - .02, 61); } frame().box(-nW / 2, nW / 2, op - .26, op, .04, zf - .03, 33); }
    else { const c = r(51) < .5 ? fc : pick([0x7a5234, 0x5f7f78, 0x8a3a2c, 0x55402c], 52); for (let i = 0; i < n; i++) { const a = -nW / 2 + i * nW / n + .012, b = a + nW / n - .024; A.col(c).mode(r(53) < .5 ? 0 : 2, 0, 170).box(a, b, .03, op - .06, zg - .06, zg - .01, 13); for (const [p, q] of [[.12, .36], [.42, .92]]) A.box(a + .09, b - .09, .03 + (op - .09) * p, .03 + (op - .09) * q, zg - .01, zg + .012, 61); } frame().box(-nW / 2, nW / 2, op - .06, op, .04, zf - .03, 33); A.col(0x33312d).mode(3, 0, 140).box(-nW / 2, nW / 2, op * .4, op * .4 + .05, zg + .01, zg + .03, 49); }
  }
  if (!s.c) for (const [x0, x1] of secs) {
    const L = x1 - x0; if (L < .35) { frame().box(x0, x1, 0, op, 0, zf - .02, 1); continue; } const n = Math.max(1, Math.round(L / (modern ? 1.75 : 1.35)));
    frame().box(x0, x1, 0, riser, .04, zf - .03, 17).box(x0 - .01, x1 + .01, riser, riser + .05, zg - .03, zf + .03, 61); if (!modern) for (let i = 0; i < n; i++) A.box(x0 + (i + .09) * L / n, x0 + (i + .91) * L / n, .1, riser - .08, zf - .03, zf - .012, 29);
    A.box(x0, x1, op - fr, op, zg - .03, zf - .01, 49); if (op > 2.75) A.box(x0, x1, tr, tr + fr, zg - .02, zf - .02, 49);
    for (let i = 0; i <= n; i++) { const x = x0 + i * L / n; A.box(Math.max(x0, x - fr / 2), Math.min(x1, x + fr / 2), riser, op, zg - .03, zf - .015, 13); }
    if (!modern && op > 2.75 && r(8) < .6) for (let i = 0; i < n * 3; i++) if (i % 3) { const x = x0 + i * L / n / 3; A.box(x - .012, x + .012, tr, op, zg - .01, zg + .02, 13); }
    glass(x0, x1, riser, op);
    // goods on the window board, between glass and room
    const g = pick(K[1], 9), y = riser + .05; A.col(0xffffff).mode(5, 255);
    if (g === 'fig') { for (let i = 0, m = Math.max(1, Math.floor(L / 1.05)); i < m; i++) { const x = x0 + (i + .5) * L / m, k = (s.s + i * 3) % 5; k < 4 ? A.pic(x - .46, x + .46, y, y + 1.84, .10 + (i % 2) * .07, GF(k)) : A.pic(x - .6, x + .6, y, y + 1.2, .13, GX.rail); } }
    else if (g === 'tone') A.pic(x0 + .06, Math.min(x1 - .06, x0 + 1.5), y, y + 1.05, .13, GX.tone);
    else if (g === 'plant') { A.pic(x0 + .05, x0 + .75, y, y + 1.4, .12, GX.tree2); if (L > 2.2) A.pic(x1 - .75, x1 - .05, y, y + 1.4, .14, GX.tree); }
    else if (g === 'rates') { A.mode(6, 235).txt(x0 + .12, x0 + .12 + Math.min(.95, L - .2), 1.0, 1.0 + Math.min(.95, L - .2) * 1.5, zg - .03, TXT.rates); }
    else { const m = Math.max(1, Math.round(L / 1.45)), gw = L / m - .06, gh = Math.min(.8, gw * .56); for (let i = 0; i < m; i++) { const c = i && K[1].length > 1 && typeof K[1][1] === 'number' && r(20 + i) < .5 ? K[1][1] : g; A.pic(x0 + i * L / m + .03, x0 + i * L / m + .03 + gw, y, y + gh, .1 + (i % 2) * .05, GD(c)); } }
    if ((kn === 'grocery' || kn === 'wine' || kn === 'fruit') && L > 1.4) A.col(0xffffff).mode(5, 200).pic(x1 - .62, x1 - .1, op - .95, op - .17, .19, GX.church);
    // papers behind the glass
    const pz = zg - .012; if (g !== 'rates' && g !== 'fig' && r(10) < .35 && L > 1.2) { A.mode(6, 60); const px = x0 + .12 + r(11) * .1; A.txt(px, px + .42, y + .85, y + 1.48, pz, TXT['p' + (r(12) * 3 | 0)]); } if (r(13) < .28 && ['clothes', 'shoes', 'tech', 'home'].includes(kn)) A.mode(6, 80).txt(x1 - .68, x1 - .14, y + .95, y + 1.49, pz, TXT.sale);
    if (r(14) < .5 && L > .9) A.mode(6, 255).txt(x1 - .72, x1 - .16, op - (op > 2.75 ? 1.0 : .55), op - (op > 2.75 ? .72 : .27), pz - .01, r(15) < .6 ? TXT.open : TXT.open2);
  }
  if (!s.c) { const x0 = dx - dw / 2, x1 = dx + dw / 2, dh = Math.min(2.12, op - .08), st = modern ? .055 : .11; frame().box(x0 - .02, x0 + .05, 0, op, zg - .06, zf, 13).box(x1 - .05, x1 + .02, 0, op, zg - .06, zf, 13).box(x0, x1, dh, dh + .08, zg - .06, zf, 49); const dc = !modern && r(16) < .4 ? pick([0x7a2a22, 0x2f5a48, 0x8a5f3c, 0x274b57], 17) : fc; if (!modern && r(16) < .7) A.col(dc).mode(2, 0, 130); else frame(dc);
    const y1 = dh, kh = modern ? .2 : .62, z0 = zg - .05, z1 = zg + .02; A.box(x0 + .05, x0 + .05 + st, .03, y1, z0, z1, 13).box(x1 - .05 - st, x1 - .05, .03, y1, z0, z1, 13).box(x0 + .05, x1 - .05, .03, kh, z0, z1, 17).box(x0 + .05, x1 - .05, y1 - st, y1, z0, z1, 33); if (!modern) A.box(x0 + .22, x1 - .22, .14, kh - .1, z1, z1 + .014, 29); else A.col(0x9a9fa2).mode(3, 0, 80).box(x0 + .06, x1 - .06, .04, .18, z1, z1 + .004, 1);
    glass(x0 + .05, x1 - .05, kh, y1, zg - .015); if (op - dh > .2) glass(x0, x1, dh + .08, op, zg); A.stamp(modern ? PF.handle : PF.knob, (side || 1) > 0 ? x0 + .1 : x1 - .1, modern ? .85 : 1.02, z1); A.mode(6, 40).txt(dx - .15, dx + .15, 1.38, 1.68, zg - .012, r(18) < .5 ? TXT.hours : TXT.hours2); }
  // head: fascia with the name
  const cloth = pick(CLOTH, 21), awn = s.br !== undefined && r(22) < .8 ? false : !modern && r(22) < .62 || modern && r(22) < .22 || ['fruit', 'cafe'].includes(kn), style = kn === 'pharm' ? 2 : modern ? (r(23) < .68 ? 2 : 1) : r(23) < .5 ? 1 : 0;
  if (modern) { const [bg, fg] = kn === 'pharm' ? [0x0d8a50, 0xffffff] : style === 2 ? pick(LIGHTBOX, 24) : [fc, lc], z = zf + .12; A.col(style === 2 ? 0xb9bcbd : fc).mode(3, 0, 110).box(-hw - .04, hw + .04, fy - .02, top + .02, 0, z, 60); sign(A, nm, -hw, hw, fy + .02, top - .02, z + .002, bg, fg, style, 255, .5); A.col(style === 2 ? 0xc4c7c8 : fc).mode(3, 0, 100); A.box(-hw - .04, hw + .04, fy - .02, fy + .02, z - .02, z + .02, 49).box(-hw - .04, hw + .04, top - .02, top + .02, z - .02, z + .02, 49).box(-hw - .04, -hw, fy + .02, top - .02, z - .02, z + .02, 13).box(hw, hw + .04, fy + .02, top - .02, z - .02, z + .02, 13); }
  else {
    frame().box(-hw - .02, hw + .02, fy, top - .14, 0, zf + .02, 60); const bx = r(25) < .3 && w > 4 ? hw * .62 : hw - .02, neon = r(28) < .14, [bg, fg] = neon ? [0x181a1d, pick(NEON, 46)] : r(26) < .25 ? pick(FRAME, 27) : [fc, lc]; sign(A, nm, -bx, bx, fy + .05, top - .19, zf + .024, bg, fg, neon ? 3 : style, 255, .6); frame(); if (bx < hw - .1) A.flat(-hw, -bx, fy + .05, top - .19, zf + .022).flat(bx, hw, fy + .05, top - .19, zf + .022);
    A.box(-hw - .02, hw + .02, fy, fy + .05, zf, zf + .045, 49).box(-hw - .06, hw + .06, top - .19, top - .13, 0, zf + .09, 61).box(-hw - .1, hw + .1, top - .13, top - .06, 0, zf + .16, 61).col(0x6f7470).mode(3, 0, 150).quad([-hw - .12, top - .06, zf + .19], [hw + .12, top - .06, zf + .19], [hw + .12, top + .04, 0], [-hw - .12, top + .04, 0], 0, 0, w, .4);
    if (!awn && r(29) < .75) for (let i = 0, n = Math.max(2, Math.round(w / 1.7)); i < n; i++) { const x = -hw + (i + .5) * w / n; B.stamp(PF.lamp, x, top - .12, zf + .14); pool.push([x, fy - .1, zf + .5]); }
  }
  if (awn && !s.c) { // canvas on a folding frame
    const ya = fy + (modern ? -.03 : .02), za = zf + (modern ? .12 : .05), out = Math.min(1.35, Math.max(.7, av - .5)), dr = .3 + out * .28, x0 = -hw + .05, x1 = hw - .05, n = Math.max(3, Math.round((x1 - x0) / .32)), sc = r(30) < .5, z1 = za + out, y1 = ya - dr; const stripe = r(31) < .55; A.col(cloth[0]).second(cloth[1], stripe ? 32 : 0).mode(1, 45, 235);
    const m = 3; for (let j = 0; j < m; j++) { const a = j / m, b = (j + 1) / m, sg = t => ya - dr * t - .05 * Math.sin(t * 3.14), z = t => za + out * t; A.quad([x0, sg(b), z(b)], [x1, sg(b), z(b)], [x1, sg(a), z(a)], [x0, sg(a), z(a)], x0, -b * 1.4, x1, -a * 1.4); A.k[3] = 140; A.quad([x1, sg(b) - .012, z(b)], [x0, sg(b) - .012, z(b)], [x0, sg(a) - .012, z(a)], [x1, sg(a) - .012, z(a)], x1, -b * 1.4, x0, -a * 1.4); A.k[3] = 255; }
    if (sc) for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, c = (a + b) / 2, d = (b - a) / 2; A.flat(a, b, y1 - .12, y1, z1); A.quad([a + d * .35, y1 - .19, z1], [b - d * .35, y1 - .19, z1], [b, y1 - .12, z1], [a, y1 - .12, z1], a, -.19, b, -.12); }
    else { sign(A, r(32) < .5 && s.br === undefined ? SUB0 : nm, x0, x1, y1 - .24, y1, z1, cloth[0], cloth[1], 0, 60, .5); }
    A.col(cloth[0], 130).second(0).mode(1, 30, 235); A.quad([x1, y1 - .19, z1 - .004], [x0, y1 - .19, z1 - .004], [x0, y1, z1 - .004], [x1, y1, z1 - .004], 0, 0, w, .2); A.k[3] = 230; for (const x of [x0, x1]) { const a = [x, y1, z1], b = [x, ya, za], c = [x, y1 - .1, za]; A.tri(a, c, b).tri(c, a, b); }
    B.col(0x9a9fa2).mode(3, 0, 110); for (const x of [x0 + .04, x1 - .04]) B.tube([[x, ya - .55, zf], [x, y1 + .02, z1 - .03]], .013, 4);
  }
  // signs that stand out over the pavement
  const ex = r(33) < .5 ? -1 : 1, py = Math.min(top - .1, 3.1);
  if (kn === 'pharm') { const x = ex * (hw - .25), z = zf + .62, y = Math.max(2.55, top - .75), a = .2, l = .5; B.col(STEEL).mode(3, 0, 110).box(x - .02, x + .02, y - .03, y + .03, 0, z - .2, 61); B.col(0x0c6a3e).mode(3, 0, 120).box(x - .06, x + .06, y - l, y + l, z - a, z + a, 63).box(x - .06, x + .06, y - a, y + a, z - l, z + l, 63); const c = TXT.cross; for (const e of [-1, 1]) for (const [Y, Z] of [[l, a], [a, l]]) { const q = v => c[0] + c[2] * (.5 + v / 1.04), t = v => 1 - c[1] - c[3] * (.5 - v / 1.04), X = x + e * .064; B.mode(6, 255); B.quad([X, y - Y, z + e * Z], [X, y - Y, z - e * Z], [X, y + Y, z - e * Z], [X, y + Y, z + e * Z], q(-Z), t(-Y), q(Z), t(Y)); } pool.push([x, y, z, 0x30ff90]); }
  else if (r(34) < .3 && s.br === undefined) { // tall light box with the name running down
    const [bg, fg] = pick(LIGHTBOX, 35), h = 2.3, bw = .52, y0 = Math.max(2.7, top - .1), x = ex * (hw - .16), z = zf + .28; B.col(0x54585a).mode(3, 0, 110).box(x - .08, x + .08, y0 - .02, y0 + h + .02, z - .02, z + bw + .02, 63).box(x - .02, x + .02, y0 + .25, y0 + .3, 0, z, 61).box(x - .02, x + .02, y0 + h - .3, y0 + h - .25, 0, z, 61);
    const cw = Math.min(h * .92 / EXT[nm], bw * .5 / (62 / 1024)), ch = cw * CH / 1024; B.col(bg).second(fg, 40).mode(4, 255, 2, nm); for (const e of [-1, 1]) { const X = x + e * .083, n = B.n; B.quad([X, y0, z + (e < 0 ? 0 : bw)], [X, y0, z + (e < 0 ? bw : 0)], [X, y0 + h, z + (e < 0 ? bw : 0)], [X, y0 + h, z + (e < 0 ? 0 : bw)]); const u0 = .5 - h / 2 / cw, u1 = .5 + h / 2 / cw, v0 = .5 - bw / 2 / ch, v1 = .5 + bw / 2 / ch; B.U.set([u1, v0, u1, v1, u0, v1, u0, v0], n * 2); }
  } else if (r(34) < .72) { const x = ex * (hw - .14), z = zf + .2, y = Math.max(2.5, fy - .05), d = .56, c = icon(K[2]); B.col(0x1d2022).mode(3, 0, 110).tube([[x, y + d + .1, 0], [x, y + d + .1, z + d]], .012, 4).tube([[x, y + d + .42, 0], [x, y + d + .3, z * .6], [x, y + d + .1, z + d * .6]], .009, 4).box(x - .025, x + .025, y - .01, y + d + .01, z - .01, z + d + .01, 63).box(x - .006, x + .006, y + d, y + d + .1, z + .06, z + .08, 13).box(x - .006, x + .006, y + d, y + d + .1, z + d - .08, z + d - .06, 13); B.mode(6, 70); for (const e of [-1, 1]) { const X = x + e * .027, a = e < 0 ? z : z + d, b = e < 0 ? z + d : z; B.quad([X, y, a], [X, y, b], [X, y + d, b], [X, y + d, a], c[0], 1 - c[1] - c[3], c[0] + c[2], 1 - c[1]); } }
  if (s.c) return;
  // light from the window on the pavement
  G.col([0xffc488, 0xffd8a8, 0xeef2ff][['salon', 'pharm', 'grocery', 'tech', 'clinic'].includes(kn) ? 2 : r(36) * 2 | 0], (s.s & 255) * .0618 % 1 < .16 ? 25 : 235).mode(1); { const gy = -dn * .5 + .035, X = hw + .5, Z = 3.1; for (let i = 0; i < 4; i++) { const a = -1 + i * .5, b = a + .5; G.quad([a * X, s.gl(a) + .03, zf + .05 + Z], [b * X, s.gl(b) + .03, zf + .05 + Z], [b * X, s.gl(b) + .03, zf + .05], [a * X, s.gl(a) + .03, zf + .05], a, 1, b, 0); } }
  // ---- things on the pavement ----
  const free = []; for (const [x0, x1] of secs) if (x1 - x0 > .7) free.push([x0, x1]); if (!free.length || av < .95) return; const gy = x => s.gl(x / (hw + .5)), z0 = zf + .1, at = (x, z, r) => posts.push([x, z, r]);
  let [fx, fe] = free[r(37) * free.length | 0]; const crate = (x, y, z, c, tilt) => { const hx = .29, d = .4, q = (u, v, h) => [x + u, y + v * Math.sin(tilt) + h * Math.cos(tilt), z - v * Math.cos(tilt) + h * Math.sin(tilt)]; B.col(pick([0x9a7448, 0x8a6238, 0x3f6f9a, 0xa8b0aa], 40 + c)).mode(2, 0, 200); const e = (a, b, h0, h1) => { B.quad(q(...a, h0), q(...b, h0), q(...b, h1), q(...a, h1), 0, 0, .6, .15); B.quad(q(...b, h0), q(...a, h0), q(...a, h1), q(...b, h1), 0, 0, .6, .15); }; e([-hx, 0], [hx, 0], 0, .15); e([hx, d], [-hx, d], 0, .17); e([-hx, d], [-hx, 0], 0, .15); e([hx, 0], [hx, d], 0, .15);
    const g = GH(c), N = 5, M = 4, b0 = B.n; B.room4((N + 1) * (M + 1), N * M * 6); B.col(0xffffff).mode(5, 30); const h = (i, j) => .12 + .09 * Math.sin(i / N * 3.14) * Math.sin(j / M * 3.14) + (i && j && i < N && j < M ? (hsh(s.s + c, i * 9 + j) - .5) * .05 : 0); for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const p = q(-hx + .01 + i / N * (hx * 2 - .02), .01 + j / M * (d - .02), h(i, j)), sx = (h(Math.max(0, i - 1), j) - h(Math.min(N, i + 1), j)) * 4, sy = (h(i, Math.max(0, j - 1)) - h(i, Math.min(M, j + 1))) * 4, ny = Math.cos(tilt) + Math.sin(tilt) * sy, nz = Math.sin(tilt) - Math.cos(tilt) * sy, l = Math.hypot(sx, ny, nz); B.v(p[0], p[1], p[2], sx / l, ny / l, nz / l, (g[0] + i / N * g[2]) / 2048, 1 - (g[1] + (1 - j / M) * g[3]) / 2048); if (i < N && j < M) B.q4(b0 + j * (N + 1) + i), B.I.set([b0 + j * (N + 1) + i, b0 + j * (N + 1) + i + 1, b0 + (j + 1) * (N + 1) + i + 1, b0 + j * (N + 1) + i, b0 + (j + 1) * (N + 1) + i + 1, b0 + (j + 1) * (N + 1) + i], B.i - 6); } };
  const tree = (x, z, sc = 1) => { const y = gy(x); B.stamp(PF.planter, x, y, z, 0, sc); B.col(0xffffff).mode(5, 20); const g = [1536, 768, 256, 330]; for (const a of [.4, 1.97]) { const c = Math.cos(a) * .4 * sc, d = Math.sin(a) * .4 * sc, y0 = y + .47 * sc, y1 = y0 + 1.0 * sc, u = [g[0] / 2048, 1 - (g[1] + g[3]) / 2048, (g[0] + g[2]) / 2048, 1 - g[1] / 2048]; B.quad([x - c, y0, z - d], [x + c, y0, z + d], [x + c, y1, z + d], [x - c, y1, z - d], ...u).quad([x + c, y0, z + d], [x - c, y0, z - d], [x - c, y1, z - d], [x + c, y1, z + d], ...u); } at(x, z, .3); };
  for (const thing of K[3].split(' ')) {
    if (thing === 'fruit') { const n = Math.min(3, Math.floor((fe - fx) / 1.3)); for (let i = 0; i < n; i++) { const x = fx + .66 + i * 1.3, y = gy(x), z = z0 + .32; if (x + .6 > fe) break; B.stamp(PF.stand, x, y, z); for (let j = 0; j < 4; j++) crate(x + (j % 2 ? .3 : -.3), y + (j < 2 ? .37 : .64), z + (j < 2 ? .32 : -.06), (s.s * 3 + i * 5 + j * 7) % 16, .42); at(x, z, .7); } if (n > 0) { B.col(STEEL).mode(3).box(fx + .25, fx + .27, gy(fx), gy(fx) + 1.3, z0 - .05, z0 - .03, 61); B.col(0xffffff).mode(6, 30).txt(fx + .1, fx + .42, gy(fx) + 1.25, gy(fx) + 1.73, z0 - .02, TXT.fruit); fx += n * 1.3 + .1; } }
    else if (thing === 'freezer' && fe - fx > 1.4) { B.stamp(PF.freezer, fx + .72, gy(fx + .7), z0 + .34); at(fx + .72, z0 + .34, .6); }
    else if (thing === 'flowers') for (const [a, b] of free) for (let x = a + .22, i = 0; x < b - .15; x += .36, i++) for (let j = 0; j < 2; j++) { if (j && av < 1.5) continue; const X = x + j * .16, z = z0 + .55 - j * .32 + j * 0, y = gy(X) + (j ? .28 : 0), g = GB((s.s + i + j * 2) % 4); if (j) B.col(0x7d5a3a).mode(2, 0, 190).box(X - .18, X + .18, gy(X), y, z - .17, z + .17, 29); B.stamp(PF.pail, X, y, z, i); B.col(0xffffff).mode(5, 40); for (const t of [.3, 1.35, 2.4]) { const c = Math.cos(t) * .3, d = Math.sin(t) * .3, u = [g[0] / 2048, 1 - (g[1] + g[3]) / 2048, (g[0] + g[2]) / 2048, 1 - g[1] / 2048], y0 = y + .27, y1 = y0 + .54; B.quad([X - c, y0, z - d], [X + c, y0, z + d], [X + c, y1, z + d], [X - c, y1, z - d], ...u).quad([X + c, y0, z + d], [X - c, y0, z - d], [X - c, y1, z - d], [X + c, y1, z + d], ...u); } if (!j) at(X, z, .18); }
    else if (thing === 'table' && av > 2.3) { const z = z0 + .95, two = nW > 3.4, um = av > 3.3 && !awn, ch = r(41) < .75 ? PF.chair : PF.mono; for (const x of two ? [-nW / 4 - .1, nW / 4 + .1] : [(fx + fe) / 2]) { const y = gy(x), a = r(42) * .5 - .25; B.stamp(PF.table, x, y, z); B.stamp(ch, x - .66, y, z + .05, 1.5708 + a).stamp(ch, x + .66, y, z - .05, -1.5708 + a); s.sit?.(x, z, [[x - .66, z + .05, 1.5708 + a], [x + .66, z - .05, -1.5708 + a]]); if (um) B.stamp(PF['umb' + (r(43) * 4 | 0)], x, y, z + .42); at(x, z, .75); } }
    else if (/menu$/.test(thing) && av > 1.4) { const x = dx + (side || 1) * -.78, z = z0 + .55, y = gy(x), c = { menu: TXT.rest, wmenu: TXT.wine, cmenu: TXT.cafe, breadmenu: TXT.bread }[thing], h = thing === 'breadmenu' ? .3 : .84, a = .13; B.col(0x6d4a2d).mode(2, 0, 170); for (const e of [-1, 1]) { const Z = t => z + e * (.24 - a * 1.6 * t); const q = (x0, x1, t0, t1, o) => { const p = [[x + x0 * e, y + t0, Z(t0) + e * o], [x + x1 * e, y + t0, Z(t0) + e * o], [x + x1 * e, y + t1, Z(t1) + e * o], [x + x0 * e, y + t1, Z(t1) + e * o]]; return p; }; B.mode(2, 0, 170).quad(...q(-.31, .31, 0, 1.02, 0), 0, 0, .6, 1); B.quad(...q(.31, -.31, 0, 1.02, -.02), 0, 0, .6, 1); B.mode(6, 25).quad(...q(-.27, .27, .96 - h, .96, .004), c[0], 1 - c[1] - c[3], c[0] + c[2], 1 - c[1]); } at(x, z, .35); }
    else if (thing === 'bookbox' && fe - fx > 1.1) { const x = (fx + fe) / 2, y = gy(x), z = z0 + .3; B.col(0x7a5236).mode(2, 0, 170).box(x - .7, x + .7, y + .55, y + .62, z - .25, z + .25, 63).box(x - .7, x + .7, y + .62, y + .78, z + .23, z + .25, 63); for (const e of [-.66, .6]) B.box(x + e, x + e + .06, y, y + .55, z - .22, z + .22, 61); const g = GD(3); B.col(0xffffff).mode(5, 40).pic(x - .68, x + .68, y + .6, y + 1.02, z, [g[0], g[1] + 90, 512, 166]); at(x, z, .7); }
    else if (thing === 'atm' && fe - fx > 1) { const x = fe - .5; A.stamp(PF.atm, x, 0, zf - .06); }
    else if (thing === 'plant' && av > 1.3 && r(44) < .8) { const o = dw / 2 + .32; for (const e of [-1, 1]) if (Math.abs(dx + e * o) < nW / 2) tree(dx + e * o, z0 + .3, .9); }
    else if (thing === 'buckets' && av > 1.3) { B.stamp(PF.pail, fx + .3, gy(fx), z0 + .2).stamp(PF.pail, fx + .68, gy(fx), z0 + .24); }
  }
}
// ---------- front doors ----------
const LEAF = [0xa3182a, 0x24344d, 0x1d4a38, 0x7a2230, 0x2f6a72, 0x1f2224, 0xa3182a, 0x6b4227, 0x7d5232, 0x35543f, 0x3f5f86, 0x8a5a2c], BRASS = 0xc79a48, SASHC = [0xf1ede2, 0x5a3520, 0xe4dcc8, 0x2c3a35];
/* A panelled door in its surround. x middle, y sill of the opening, w × h the opening, z the wall's face. o: gl ground at x (metres), av pavement depth, trim colour, rich */
function entry(x, y, w, h, z, sd, o, posts, pool) {
  const r = k => hsh(sd + 91, k), pick = (a, k) => a[r(k) * a.length | 0], hw = w / 2, c = pick(LEAF, 1), wood = c === 0x6b4227 || c === 0x7d5232 || c === 0x8a5a2c ? 2 : 0, st = o.rich ? 2 : r(2) < .5 ? 2 : r(3) < .6 ? 1 : 0, tr = o.trim, g = o.gl, top = y + h;
  const up = o.av > 2.1 && y - g < .1 && h > 2.3 && r(4) < .42 ? .31 : 0; y += up; const H = top - y, lh = Math.min(2.2, H - (H > 2.3 ? .34 : .0)), two = w > 1.12, zl = z + .02;
  // leaves with raised panels
  const leaf = (a, b, hx) => { A.col(c).mode(wood, 0, wood ? 115 : 75).box(a + .004, b - .004, y + .02, y + lh, z, zl + .012, 1); const m = Math.min(.1, (b - a) * .17), P = [[.05, .27], [.32, .60], [.65, .955]]; for (const [p, q] of P) { const y0 = y + .02 + lh * p, y1 = y + .02 + (lh - .02) * q, n = b - a > .75 ? 2 : 1, s = (b - a - m) / n; for (let i = 0; i < n; i++) { const u = a + m + i * s, v = u + s - m; A.k[3] = 105; A.flat(u, v, y0, y1, zl + .0135); A.k[3] = 255; A.box(u + .03, v - .03, y0 + .03, y1 - .03, zl + .013, zl + .032, 61); } } if (two && a > x - .01) A.box(a - .025, a + .025, y + .02, y + lh, zl, zl + .034, 13);
    B.col(BRASS).mode(3, 0, 60).box(a + .05, b - .05, y + .035, y + .035 + lh * .055, zl + .012, zl + .02, 17).box(hx - .024, hx + .024, y + .93, y + 1.13, zl + .012, zl + .026, 61).tube([[hx, y + 1.03, zl + .02], [hx, y + 1.03, zl + .08], [hx + (hx > (a + b) / 2 ? -.11 : .11), y + 1.03, zl + .08]], .011, 4); };
  if (two) { leaf(x - hw + .05, x, x - .08); leaf(x, x + hw - .05, x + .08); } else leaf(x - hw + .05, x + hw - .05, x + hw - .13);
  B.col(BRASS).mode(3, 0, 60); if (r(5) < .6) { const kx = two ? x - hw / 2 : x, L = []; for (let i = 0; i <= 8; i++) L.push([kx + Math.sin(i * .785) * .05, y + lh * .73 + Math.cos(i * .785) * .05, zl + .042]); B.tube(L, .008, 4).box(kx - .02, kx + .02, y + lh * .73 + .03, y + lh * .73 + .08, zl + .02, zl + .05, 61); } B.box((two ? x + hw / 2 : x) - .13, (two ? x + hw / 2 : x) + .13, y + lh * .605, y + lh * .605 + .05, zl + .01, zl + .034, 61);
  // frame, light above with the number in gold
  const fc = wood || r(6) < .5 ? c : 0xe9e3d4; A.col(fc).mode(wood, 0, 120).box(x - hw, x - hw + .055, y, top, z, z + .075, 13).box(x + hw - .055, x + hw, y, top, z, z + .075, 13).box(x - hw, x + hw, top - .05, top, z, z + .075, 33); const ni = r(7) * 10 | 0;
  if (H - lh > .2) { A.box(x - hw, x + hw, y + lh, y + lh + .055, z, z + .085, 49); A.col(0x1a1f22).mode(0, 0, 60).flat(x - hw + .05, x + hw - .05, y + lh + .05, top - .05, z + .012); G.col(0).mode(0); G.l = [sd & 255, 0, 0, 0]; G.flat(x - hw + .05, x + hw - .05, y + lh + .05, top - .05, z + .03); const n = Math.min(.26, H - lh - .1); A.col(0xffffff).mode(6, 25).txt(x - n / 2, x + n / 2, (y + lh + top) / 2 - n / 2, (y + lh + top) / 2 + n / 2, z + .036, NUM(ni)); }
  // surround
  const s = A.col(tr).mode(10), b0 = Math.min(g, y) - .1; if (st === 0) s.box(x - hw - .11, x - hw, b0, top + .11, z, z + .06, 13).box(x + hw, x + hw + .11, b0, top + .11, z, z + .06, 13).box(x - hw, x + hw, top, top + .11, z, z + .06, 49);
  else { const pw = st > 1 ? .22 : .16, d = st > 1 ? .13 : .09; for (const e of [-1, 1]) { const a = e < 0 ? x - hw - pw : x + hw, b = a + pw; s.box(a, b, b0, top + .04, z, z + d, 13).box(a - .025, b + .025, b0, y + .24, z, z + d + .03, 29).box(a - .025, b + .025, top - .06, top + .04, z, z + d + .03, 61); if (st > 1) s.box(a + .05, b - .05, y + .36, top - .18, z + d, z + d + .015, 61); }
    const a = x - hw - pw, b = x + hw + pw, e = st > 1 ? .24 : .15; s.box(a, b, top + .04, top + .04 + e, z, z + d + .01, 13).box(a - .05, b + .05, top + .04 + e, top + .10 + e, z, z + d + .07, 61).box(a - .12, b + .12, top + .10 + e, top + .18 + e, z, z + d + .16, 61); A.k[3] = 120; A.flat(a, b, top + .0, top + .04, z + d + .002); A.k[3] = 255; A.col(0x7a756a).mode(3, 0, 160).quad([a - .13, top + .18 + e, z + d + .17], [b + .13, top + .18 + e, z + d + .17], [b + .13, top + .24 + e, z], [a - .13, top + .24 + e, z], 0, 0, w, .3); }
  // steps down to the pavement
  const drop = y - g, n = Math.max(1, Math.round(drop / .16)), sw = hw + (st > 1 ? .3 : .22); A.col(0xb4ad9e).mode(10, 0, 0, 3); for (let i = 0; i < n; i++) A.box(x - sw - i * .06, x + sw + i * .06, g - .3, y - drop * i / n + .004, z, z + .36 + i * .29, 29); const out = z + .36 + (n - 1) * .29;
  if (n > 1) { B.col(0x1f2324).mode(3, 0, 110); for (const e of [-1, 1]) { const X = x + e * (sw - .04), Y = q => y - drop * (q - .1) / (out - z) ; B.tube([[X, y + .9, z + .02], [X, y + .9, z + .22], [X, y - drop + 1.02, out - .06], [X, y - drop + .96, out + .02]], .02, 5); const m = n * 2 + 1; for (let i = 0; i <= m; i++) { const q = z + .1 + (out - z - .16) * i / m, k = Math.max(0, Math.min(1, (q - z - .22) / (out - z - .28))); B.box(X - .008, X + .008, Math.max(g, y - drop * Math.max(0, Math.ceil((q - z - .36) / .29)) / n), y + .9 + (1.02 - .9 - drop) * k, q - .008, q + .008, i === m ? 13 : 13); } } }
  // lamp, bell, plants
  const L = r(8), sd2 = st > 1 ? .42 : .34; if (L < .8) for (const e of L < .35 ? [-1, 1] : [r(9) < .5 ? -1 : 1]) { B.stamp(PF.lantern, x + e * (hw + sd2), y + 1.95, z); pool.push([x + e * (hw + sd2), y + 2.02, z + .2]); }
  const e = r(10) < .5 ? -1 : 1; B.col(BRASS).mode(3, 0, 70).box(x + e * (hw + sd2) - .05, x + e * (hw + sd2) + .05, y + 1.18, y + 1.36, z, z + .012, 29); if (r(11) < .45) B.box(x - e * (hw + sd2) - .13, x - e * (hw + sd2) + .13, y + 1.45, y + 1.63, z, z + .012, 29);
  if (o.av > 1.5 && r(12) < .62) { const nm = r(13) < .45 ? 'box' : 'mum' + (r(14) * 3 | 0), nm2 = r(15) < .6 ? nm : 'box'; for (const q of [-1, 1]) { if (q > 0 && r(16) < .3) continue; const X = x + q * (sw + (n - 1) * .06 + .32); B.stamp(PF[q > 0 ? nm : nm2], X, g, z + .34, r(17) * 6); posts.push([X, z + .34, .28]); } }
  if (n > 2) posts.push([x, z + .5, sw]);
}
// Ground floor of a dwelling between shops: a wall with the way in and real windows
function dwelling(b, H, dn, av, gl, posts, pool) {
  const { w, s: sd } = b, r = k => hsh(sd + 7, k), hw = w / 2, D = .14, wall = b.col, rust = !b.lay && (b.hk === 2 || b.hk === 7 || r(1) < .3), top = Math.min(H, 3.5), O = [], tr = mixHex(wall, 0xe6dcc8, .62), sash = SASHC[r(2) * 4 | 0], dw = w > 3 ? 1.3 : 1.05, dx = w > 5 ? (r(3) < .5 ? -1 : 1) * (hw - dw / 2 - .55) : 0, dh = Math.min(2.55, top - .45); O.push([dx - dw / 2, dx + dw / 2, 0, dh, 1]);
  for (const [a, c] of [[-hw + .3, dx - dw / 2 - .45], [dx + dw / 2 + .45, hw - .3]]) { const n = Math.floor((c - a) / 1.55); for (let i = 0; i < n; i++) { const m = a + (i + .5) * (c - a) / n; O.push([m - .5, m + .5, .95, Math.min(top - .45, 2.55), 0]); } } O.sort((a, c) => a[0] - c[0]);
  const pan = (x0, x1, y0, y1, f) => { if (x1 - x0 < .01 || y1 - y0 < .01) return; A.col(wall).mode(10, 0, 0, b.lay || 0); if (!rust) return A.box(x0, x1, y0, y1, 0, D, f); A.k[3] = 150; A.box(x0, x1, y0, y1, 0, D - .025, f & 13); A.k[3] = 255; for (let k = Math.floor((y0 + .02) / .43); k * .43 < y1 - .06; k++) { const p = Math.max(y0, k * .43 + .012), q = Math.min(y1, k * .43 + .418); if (q - p > .05) A.box(x0, x1, p, q, D - .03, D, 49 | (f & 12)); } };
  let x = -hw - .12; for (const o of [...O, [hw + .12, 0, 0, 0, 2]]) { pan(x, o[0], -dn - .15, top, 13); if (o[4] === 2) break; pan(o[0], o[1], o[3], top, 33); if (!o[4]) pan(o[0], o[1], -dn - .15, o[2], 17); x = o[1]; }
  A.col(0x9a9384).mode(10, 0, 0, 3); let q = -hw - .12; for (const o of O.filter(o => o[4])) { A.box(q, o[0] - .25, -dn - .15, .5, D, D + .05, 29); q = o[1] + .25; } A.box(q, hw + .12, -dn - .15, .5, D, D + .05, 29); A.col(tr).mode(10).box(-hw - .12, hw + .12, top - .2, top - .06, 0, D + .06, 61).box(-hw - .12, hw + .12, top - .06, top, 0, D + .11, 61);
  const bars = r(4) < .4, ped = r(5) < .5, cur = [0xded6c4, 0xb98d5a, 0xe9e6de, 0x8fa39a][r(6) * 4 | 0];
  for (const [x0, x1, y0, y1, d] of O) { const m = (x0 + x1) / 2; if (d) { A.col(0x2a2620).mode(0, 0, 200).flat(x0, x1, y0, y1, .005); entry(m, y0, dw, dh, D - .1, sd, { gl: gl(m), av, trim: tr }, posts, pool); continue; }
    A.col(0x23211e).mode(0, 0, 200).flat(x0, x1, y0, y1, .004); A.col(cur).mode(1, 22, 235).second(0); A.flat(x0, x0 + .26, y0, y1, .012).flat(x1 - .26, x1, y0, y1, .012).flat(x0, x1, y1 - .2, y1, .014); G.col(0).mode(0); G.l = [sd & 255, 0, 0, 0]; G.flat(x0, x1, y0, y1, .035);
    A.col(sash).mode(0, 0, 120); const f = .055, ty = y0 + (y1 - y0) * .7; A.box(x0, x0 + f, y0, y1, .01, .07, 13).box(x1 - f, x1, y0, y1, .01, .07, 13).box(x0, x1, y0, y0 + f, .01, .07, 17).box(x0, x1, y1 - f, y1, .01, .07, 33).box(m - .03, m + .03, y0, y1, .01, .075, 13).box(x0, x1, ty - .03, ty + .03, .01, .07, 49);
    A.col(tr).mode(10); const t = .13, Z = D + .045; A.box(x0 - t, x0, y0 - .02, y1 + t, D - .01, Z, 13).box(x1, x1 + t, y0 - .02, y1 + t, D - .01, Z, 13).box(x0, x1, y1, y1 + t, D - .01, Z, 49).box(x0 - t - .05, x1 + t + .05, y0 - .1, y0 - .02, D - .1, D + .12, 61); if (ped) A.box(x0 - t - .06, x1 + t + .06, y1 + t, y1 + t + .07, D, D + .12, 61);
    if (bars) { B.col(0x24282a).mode(3, 0, 120); for (let i = 1; i < 8; i++) { const X = x0 + (x1 - x0) * i / 8; B.box(X - .007, X + .007, y0, y1, D - .06, D - .046, 13); } for (const Y of [.12, .5, .88]) B.box(x0, x1, y0 + (y1 - y0) * Y - .008, y0 + (y1 - y0) * Y + .008, D - .064, D - .042, 49); } }
}
const mixHex = (a, b, t) => { let o = 0; for (const s of [16, 8, 0]) o |= Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s; return o; };
// The wall's paint and stuff, as the walls' shader mixes them
const skin = h => { const S = STYLES[h.st], l = S[8] === 6 || S[8] > 12 ? 0 : S[8], c = h.wc.clone(), o = OWN[l], t = l ? S[9] * .9 : 0; c.setRGB(c.r + (o[0] - c.r) * t, c.g + (o[1] - c.g) * t, c.b + (o[2] - c.b) * t); return [c.getHex(), l]; };
// Which houses get a door from here; old.js and grand.js leave those doors out
export const ownDoor = h => h.k === 1 ? hsh(h.seed, 71) < .6 : h.k === 0 ? hsh(h.seed, 71) < .5 : (h.k === 2 || h.k === 7) && bareDoor(h);

// ---------- module ----------
export let ready = null;
export function init(tex) {
  if (tex?.wall) U.uWall.value = tex.wall; if (ready) return; const px = (n, f, w, h) => { const t = new T.DataTexture(new Uint8Array(w * h * (f === T.RedFormat ? 1 : 4)), w, h, f); return t; };
  mSolid = solidMat(); mGlass = glassMat(); mDepth = new T.MeshDepthMaterial({ depthPacking: T.BasicDepthPacking }); mDepth.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(aM.x>4.5&&aM.x<6.5) transformed=vec3(0.,-1e5,0.);'); };
  A = new Buf(60000); B = new Buf(60000); G = new Buf(8000); PF = prefabs();
  const mask = U.uMask.value = px(0, T.RedFormat, MW, MH); mask.minFilter = T.LinearMipmapLinearFilter; mask.magFilter = T.LinearFilter; mask.generateMipmaps = true; mask.anisotropy = 8; mask.needsUpdate = true;
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const tt = U.uText.value = new T.CanvasTexture(cv); tt.colorSpace = T.SRGBColorSpace; tt.anisotropy = 8; tt.premultiplyAlpha = true;
  const blank = (w, h, d) => { const t = new T.DataArrayTexture(new Uint8Array(w * h * d * 4), w, h, d); t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t; }; U.uMat.value = blank(4, 4, 4); U.uWall.value ||= blank(4, 4, 16); U.uRoom.value = blank(4, 4, ROOM.length); U.uGoods.value = px(0, T.RGBAFormat, 4, 4); U.uGoods.value.needsUpdate = true;
  const arr = (d, w, h, n, srgb) => { const t = new T.DataArrayTexture(d, w, h, n); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = srgb ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = srgb ? 1 : 8; t.needsUpdate = true; return t; };
  const bmp = async u => createImageBitmap(await (await fetch(u)).blob());
  const fonts = async () => { await Promise.all([['ShopSans', 'shop-sans'], ['ShopSerif', 'shop-serif']].map(async ([n, f]) => { try { const x = new FontFace(n, `url(tex/${f}.woff2)`); await x.load(); document.fonts.add(x); } catch (e) { console.warn('font', f, e.message); } })); maskAtlas(mask); await sleep(); textAtlas(cv); tt.needsUpdate = true; };
  const goods = loadImg('tex/shop-goods.webp').then(t => { t.colorSpace = T.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 8; t.needsUpdate = true; U.uGoods.value = t; });
  const mats = bmp('tex/shop-mat.jpg').then(b => { const c = document.createElement('canvas'); c.width = 512; c.height = 2048; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); U.uMat.value = arr(new Uint8Array(g.getImageData(0, 0, 512, 2048).data.buffer), 512, 512, 4, true); U.uMat.value.wrapS = U.uMat.value.wrapT = T.RepeatWrapping; U.uMat.value.anisotropy = 8; });
  // Rooms come in one by one after the start, at half size on small devices
  const rooms = (async () => { const k = (navigator.deviceMemory || 8) <= 4 || matchMedia('(pointer:coarse)').matches ? .5 : 1, w = 1280 * k, h = 960 * k, d = new Uint8Array(w * h * 4 * ROOM.length), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); for (let i = 0; i < ROOM.length; i++) { let b; try { b = await bmp(`tex/shop-room-${ROOM[i]}.webp`); } catch { console.warn('no room', ROOM[i]); continue; } g.clearRect(0, 0, w, h); g.drawImage(b, 0, 0, w, h); b.close(); d.set(g.getImageData(0, 0, w, h).data, i * w * h * 4); await sleep(); } U.uRoom.value = arr(d, w, h, ROOM.length, true); U.uRoom.value.onUpdate = t => { t.image.data = null; }; U.uRoomsOn.value = 1; })();
  ready = Promise.all([fonts(), goods, mats, rooms]).catch(e => console.error('shops', e));
}
// The walking part of Aghmashenebeli Avenue: restaurant terraces between the walls and the way in the middle, strings of bulbs from house to house
// and, closer together and hugging the walls, the café lanes of the old town: Shardeni, Bambis Rigi, Erekle II, the wide parts of Sioni and Shavteli
const LANES = /^(Jean Chardin Street|Bambis Rigi|Rkinis Rigi|Erekle Meori |Sioni Street|Ioan Shavteli Street)/;
let ped = null, lanes = null;
function terraces(id, out, bays) {
  if (!W.names) return; ped ||= W.edges.filter(e => e.c === 9 && e.n && /Aghmashenebeli Avenue/.test(W.names[e.n - 1][1]) && e.L > 12); const o = [0, 0, 0, 0];
  const wall = (x, z, rx, rz) => { let d = 99; for (const h of out.houses) for (const e of h.E) { const ex = e.b[0] - e.a[0], ez = e.b[1] - e.a[1], q = rx * ez - rz * ex; if (Math.abs(q) < 1e-6) continue; const t = ((e.a[0] - x) * ez - (e.a[1] - z) * ex) / q, u = ((e.a[0] - x) * rz - (e.a[1] - z) * rx) / q; if (t > 0 && t < d && u >= 0 && u <= 1) d = t; } return d; };
  for (const e of ped) for (let s = 7, k = 0; s < e.L - 5; s += 10.5, k++) {
    along(e, s, o); const [x, z, dx, dz] = o; if (tileOf(x, z) !== id || nearest(x, z, 9, q => q.c < 9 && !q.tu)) continue; const far = [1, -1].map(q => Math.min(...[-3, 0, 3].map(u => wall(x + dx * u, z + dz * u, -dz * q, dx * q))));
    if (k % 2 && far[0] < 14 && far[1] < 14) bays.push({ terr: 1, x, z, y: W.h(x, z), nx: dz, nz: -dx, rope: far, s: e.i + k });
    for (const q of [0, 1]) { const m = [1, -1][q], d = Math.min(far[q], 9), w = d - 1.75 - 2.0; if (w < 1.9) continue; const c = 2.0 + Math.min(w, 2.9) / 2, X = x - dz * m * c, Z = z + dx * m * c; bays.push({ terr: 1, x: X, z: Z, y: W.h(X, Z), nx: dz * m, nz: -dx * m, w: Math.min(w, 2.9), s: e.i * 7 + k * 3 + q, lamps: (out.posts || []).filter(p => p.st && Math.hypot(p[0] - X, p[1] - Z) < 7) }); }
  }
  lanes ||= W.edges.filter(e => e.c === 9 && e.n && LANES.test(W.names[e.n - 1][1]) && e.L > 9);
  for (const e of lanes) { const dense = /Chardin|Bambis|Erekle/.test(W.names[e.n - 1][1]), st = dense ? 8.2 : 13; for (let s = 5, k = 0; s < e.L - 3; s += st, k++) {
    along(e, s, o); const [x, z, dx, dz] = o; if (tileOf(x, z) !== id || nearest(x, z, 5.5, q => q.c < 9 && !q.tu)) continue; const far = [1, -1].map(q => Math.min(...[-2.6, 0, 2.6].map(u => wall(x + dx * u, z + dz * u, -dz * q, dx * q))));
    if (far[0] < 13 && far[1] < 13 && far[0] + far[1] > 3) bays.push({ terr: 1, x, z, y: W.h(x, z), nx: dz, nz: -dx, rope: [far[1] + .1, far[0] + .1], s: e.i + k, lean: (k % 2 ? 1 : -1) * 2.2 });
    for (const q of [0, 1]) { const m = [1, -1][q], d = far[q]; if (d > 13 || !dense && (k + q) % 2) continue; const w = Math.min(d - .75 - 1.55, 2.7); if (w < 1.05) continue; const c = 1.55 + w / 2 + Math.max(0, Math.min(d - .75 - 1.55 - w, 1.2)), X = x - dz * m * c, Z = z + dx * m * c; if (W.solid && !W.solid.free(X, Z, 1.6)) continue; bays.push({ terr: 1, tight: 1, x: X, z: Z, y: W.h(X, Z), nx: dz * m, nz: -dx * m, w, s: e.i * 7 + k * 3 + q, lamps: (out.posts || []).filter(p => p.st && Math.hypot(p[0] - X, p[1] - Z) < 7) }); }
  } }
}
// Where guests may sit, for people.js: [x, z, looking] round each table of this tile
let cafe = null; const chairs = (b, u, d, L) => { const X = (u, d) => b.x + b.nz * u + b.nx * d, Z = (u, d) => b.z - b.nx * u + b.nz * d; cafe?.push({ x: X(u, d), z: Z(u, d), y: W.h(X(u, d), Z(u, d)), n: 0, c: L.map(([p, q, a]) => { const s = Math.sin(a), c = Math.cos(a); return [X(p, q), Z(p, q), Math.atan2(b.nz * s + b.nx * c, -b.nx * s + b.nz * c)]; }) }); };
function terrace(b, cx, cy, cz, hgt, posts) { // x along the street, z towards its middle
  const tx = b.nz, tz = -b.nx, r = k => hsh(b.s, k), gy = (u, d) => hgt(b.x + tx * u + b.nx * d, b.z + tz * u + b.nz * d) - b.y; for (const q of [A, B, G]) q.frame(b.x - cx, b.y - cy, b.z - cz, b.nx, b.nz);
  if (b.rope) { const [p, q] = b.rope, H = 5.1, L = [], lean = b.lean || 0, X = t => lean * (t - .5), y = t => H - 1.0 * 4 * t * (1 - t); for (let i = 0; i <= 12; i++) L.push([X(i / 12), y(i / 12), -p + (p + q) * i / 12]); B.col(0x1a1b1c).mode(0, 0, 200).tube(L, .009, 3); for (let i = 1; i < 16; i++) { const t = i / 16, Y = y(t) - .09, Z = -p + (p + q) * t, u = X(t); B.col(0xffdf9e).mode(0, 255, 90).box(u - .028, u + .028, Y - .035, Y + .035, Z - .028, Z + .028, 63); G.col(0xffc070, 120).mode(2); G.quad([u - .17, Y - .17, Z], [u + .17, Y - .17, Z], [u + .17, Y + .17, Z], [u - .17, Y + .17, Z], -1, -1, 1, 1); } return; }
  const um = 'umb' + (r(1) * 4 | 0), ch = r(2) < .7 ? PF.chair : PF.mono, hw = b.w / 2, at = (u, d, k) => posts.push([b.x + tx * u + b.nx * d, b.z + tz * u + b.nz * d, k]), pl = r(3) < .5 ? 'box' : 'mum' + (r(4) * 3 | 0), own = posts.length, near = (p, u, d) => Math.hypot(p[0] - b.x - tx * u - b.nx * d, p[1] - b.z - tz * u - b.nz * d), free = (u, d, k) => !b.lamps.some(p => near(p, u, d) < k) && !(b.tight && posts.some((p, i) => i < own && near(p, u, d) < p[2] + k * .6));
  for (const u of [-2.6, 0, 2.6]) { const j = u * 3 + 20, d = (r(j) - .5) * .3, a = r(j + 1) * .6 - .3, y = gy(u, d); if (!free(u, d, 1.1)) continue; B.stamp(PF.table, u, y, d, 0, 1.08); const n = b.w > 2.3 ? 4 : 2, sit = []; for (let i = 0; i < n; i++) { const t = a + i * 6.2832 / n + 1.5708, R = .66 + .16 * r(j + i + 3), cu = u + Math.sin(t) * R, cd = d + Math.cos(t) * R, ca = t + 3.1416 + (r(j + i + 9) - .5) * .5; B.stamp(ch, cu, y, cd, ca); sit.push([cu, cd, ca]); } chairs(b, u, d, sit); at(u, d, .8); if ((u || r(5) < .5) && free(u + .42, d - .1, 1.6)) B.stamp(PF[um], u + .42, y, d - .1, r(j + 2), 1.02); }
  for (const u of [-4.1, 4.1]) for (const d of [-hw + .3, hw - .3]) { if (b.tight && (u > 0) === (d > 0) || !free(u, d, .5)) continue; B.stamp(PF[pl], u, gy(u, d), d, r(u + d + 30) * 6); at(u, d, .28); }
}
/* bays: [{x,z,y,nx,nz,w,t,s,H0}] with y = house floor; hgt = ground height; clear(x,z) = free pavement in front */
// Works in steps of six shops; tile() runs them all, steps() lets the caller spread them over frames
function* build(bays, group, cx, cy, cz, hgt, clear) {
  A.reset(); B.reset(); G.reset(); const posts = [], mine = []; let n = 0;
  for (const b of bays) { if (n++ % 6 === 5) yield; cafe = mine; if (b.terr) { terrace(b, cx, cy, cz, hgt, posts); continue; }
    const tx = b.nz, tz = -b.nx, hw = b.w / 2, gh = (u, d = .5) => hgt(b.x + tx * u + b.nx * d, b.z + tz * u + b.nz * d), g = [-1, -.5, 0, .5, 1].map(a => gh(a * (hw + .5), 1)), lo = Math.min(...g), hi = Math.max(...g), fl = Math.min(hi + .05, lo + .8), dn = fl - lo; let H = b.y + b.H0 - fl; H = H < 2.75 ? 2.75 : H > 4.3 ? 4.3 : H; b.fl = fl; b.HH = H;
    for (const q of [A, B, G]) q.frame(b.x - cx, fl - cy, b.z - cz, b.nx, b.nz); const P = [], pool = [], gm = x => gh(x, .5) - fl;
    for (const [u, k] of b.pier || []) A.col(b.col).mode(10, 0, 0, b.lay || 0).box(u - k / 2, u + k / 2, -dn - .3, H, 0, .2, 29);
    if (b.door) { for (const q of [A, B, G]) q.oy = b.y + b.door.y0 - cy; entry(0, 0, b.door.w, b.door.h, .02, b.s, { gl: gh(0, .5) - b.y - b.door.y0, av: clear(b), trim: mixHex(b.col, 0xe6dcc8, .6) }, P, pool); }
    else if (b.t === 0) dwelling(b, H, dn, clear(b), gm, P, pool);
    else shop({ sit: (u, d, L) => chairs(b, u, d, L), w: b.w, H, t: b.t, s: b.s, c: b.c, br: b.br, gl: a => { const i = (a + 1) * 2, j = Math.max(0, Math.min(3, i | 0)); return g[j] + (g[j + 1] - g[j]) * (i - j) - fl; } }, dn, clear(b), P, pool);
    for (const [u, d, r] of P) posts.push([b.x + tx * u + b.nx * d, b.z + tz * u + b.nz * d, r]);
    for (const [x, y, z, c = 0xffc070] of pool) { G.col(c, 150).mode(2); const s = c === 0xffc070 ? .34 : .95; for (const [ax, az] of c === 0xffc070 ? [[1, 0]] : [[0, 1], [0, -1]]) G.quad([x - ax * s, y - s, z - az * s], [x + ax * s, y - s, z + az * s], [x + ax * s, y + s, z + az * s], [x - ax * s, y + s, z - az * s], -1, -1, 1, 1); }
  }
  posts.cafe = mine; if (!A.n && !B.n) return posts; const put = (b, mat, par) => { if (!b.n) return; const m = new T.Mesh(b.geo(), mat); if (mat === mSolid) { m.castShadow = m.receiveShadow = true; m.customDepthMaterial = mDepth; } else { m.renderOrder = 3; } par.add(m); return m; };
  const lod = new T.LOD(); lod.position.set(cx, cy, cz); lod.name = 'shops'; const near = new T.Group(); put(A, mSolid, near); put(B, mSolid, near); put(G, mGlass, near); const far = new T.Group(); near.children.forEach(m => { if (m.geometry !== near.children[1]?.geometry || !B.n) far.add(new T.Mesh(m.geometry, m.material)); }); far.children.forEach(m => { m.receiveShadow = m.material === mSolid; m.renderOrder = m.material === mSolid ? 0 : 3; });
  lod.addLevel(near, 0).addLevel(far, 235, .05); group.add(lod); return posts;
}
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
export const tile = (id, group, out) => run(steps(id, group, out));
export function* steps(id, group, out) {
  if (!PF) return; const x0 = W.X0 + id % W.TX * TS + TS / 2, z0 = W.Z0 + Math.floor(id / W.TX) * TS + TS / 2, bays = [], used = new Set();
  let doors = 0; for (const h of out.houses) for (const e of h.E) {
    const [col, lay] = skin(h); if (!e.shop) { if (e.door < 0 || !ownDoor(h) || h.mh > .5 || doors >= 44) continue; const g = grid(h, e); for (let i = 0; i < g.n; i++) { const d = g.door(i); if (!d) continue; const t = d.u / e.l, x = e.a[0] + (e.b[0] - e.a[0]) * t, z = e.a[1] + (e.b[1] - e.a[1]) * t; doors++; bays.push({ x, z, y: h.y, nx: e.nx, nz: e.nz, w: d.w, t: 0, s: h.seed + i, H0: 3, col, lay, door: { y0: d.y - d.h / 2, w: d.w + .04, h: d.h } }); } continue; }
    // the whole front is shared out: shops with a name, a few that are shut, and one way in for those who live above
    const n = Math.max(1, Math.floor(e.l / 6.5)), W1 = e.l / n, H0 = (HT[h.k] || 3.2) - .1, row = []; for (let j = 0; j < n; j++) { const t = (j + .5) / n, x = e.a[0] + (e.b[0] - e.a[0]) * t, z = e.a[1] + (e.b[1] - e.a[1]) * t, s = out.signs.find(s => !used.has(s) && Math.abs(s.x - x) < .05 && Math.abs(s.z - z) < .05 && s.nx === e.nx); if (s) used.add(s); row.push({ x, z, s }); }
    const open = row.map((q, j) => q.s ? -1 : j).filter(j => j >= 0), home = open.length && n > 1 ? open[hsh(h.seed + e.j, 81) * open.length | 0] : -1;
    row.forEach((q, j) => { const sd = h.seed + e.j * 31 + j * 7, r = k => hsh(sd, k), b = { x: q.x, z: q.z, y: h.y, nx: e.nx, nz: e.nz, w: W1 - .24, s: q.s ? q.s.s : sd, H0: Math.min(H0, h.H - .1), col, lay, hk: h.k, pier: [[-W1 / 2 + .05, .24]].concat(j === n - 1 ? [[W1 / 2 - .05, .24]] : []) }; if (q.s) { b.t = q.s.t; b.c = r(82) < .04; } else if (j === home || r(83) < .16) { b.t = 0; b.pier = null; } else { b.t = SPARE[r(84) * SPARE.length | 0]; b.c = r(85) < .16; } bays.push(b); });
  }
  for (const s of out.signs) if (!used.has(s)) bays.push({ ...s, y: s.y - 3.05, H0: 3.1, col: 0xcbbfa8 });
  W.brand?.(id, bays); terraces(id, out, bays);
  if (!bays.length) return; let cy = 0; for (const b of bays) cy += b.y / bays.length;
  const posts = yield* build(bays, group, x0, cy, z0, W.h, b => { const r = nearest(b.x + b.nx * 1.5, b.z + b.nz * 1.5, 14, e => !e.tu && !e.br && e.c < 12); return r ? Math.max(0, r.d + 1.5 - r.e.w / 2 - .25) : 4; });
  W.brandPut?.(group, bays); (W.cafe ||= new Map()).set(id, posts.cafe); if (!out.shopPosts) { out.shopPosts = 1; (out.posts ||= []).push(...posts); }
}

export async function lab({ scene, p, tex }) {
  init(tex); await ready; const g = new T.Group(), L = p.row || [[14, 5.2, 3], [10, 5.4, 4], [8, 6.2, 9], [5, 5.6, 21], [13, 4.8, 5], [3, 5.6, 12]]; let x = -L.reduce((a, b) => a + b[1] + .5, 0) / 2; const bays = L.map(([t, w, s]) => { const b = { x: x + w / 2, z: 0, y: 0, nx: 0, nz: 1, w, t: Math.max(0, t), s, H0: p.H || 3.6, col: 0xe2cfa8, hk: s % 2 ? 1 : 2, c: s > 900, door: t < 0 && { y0: 0, w: 1.28, h: 2.5 } }; x += w + .5; return b; });
  if (p.bench) for (let i = 0; i < 6; i++) { const many = Array.from({ length: 40 }, (_, k) => ({ ...bays[k % bays.length], t: k % 15 + 1, s: k * 97 + i })), q = new T.Group(), a = performance.now(); run(build(many, q, 0, 0, 0, () => 0, () => 3.6)); console.warn('40 shops ms', (performance.now() - a).toFixed(1), 'tris', (A.i + B.i + G.i) / 3 | 0); }
  const t0 = performance.now(); run(build(bays, g, 0, 0, 0, () => 0, () => p.av || 3.6)); console.warn('build ms', (performance.now() - t0).toFixed(1), 'verts', A.n, B.n, G.n, 'tris', A.i / 3 | 0, B.i / 3 | 0, G.i / 3 | 0, 'names', signCount); scene.add(g);
  const wall = new T.Mesh(new T.BoxGeometry(60, 10, .5).translate(0, 5, -.25), new T.MeshStandardMaterial({ color: 0xc4a888, roughness: .9 })); wall.receiveShadow = true; scene.add(wall);
}
