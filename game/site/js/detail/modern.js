/* Towers, larger private houses with their yards, sheds and garages. The kit and the planning are in soviet.js, whose tile() runs first;
   this module adds its walls to the same bags and puts the finished tile together. */
import { yards, M, hx, hxs, plan, lab as yard, ac, dish, grille, awning, washing, stairs, plant, vine } from './soviet.js';
export const name = 'modern';
export function init(tex) {}

const ALU = hxs([0x2b2f33, 0x8e9599, 0x4b4f52, 0xb9bdbf, 0x3a3531]), EDGE = hxs([0xe6e4de, 0xcfcac0, 0xb8b4ab, 0x8c8a86]), STONE = hxs([0xc9b48e, 0xd3c6ab, 0x9a938a, 0x6f6b68, 0xb79c7a]), ACC = hxs([0x75604e, 0x3c4044, 0x7d5145, 0x9a8463, 0x5d675f, 0x6b5a4c]), CLEAR = hxs([0x9fc0bd, 0xa9bcc6, 0x5d6b70]), DARK = hx(0x1f2224), STEEL = hx(0x9a9fa2), WHITE = hx(0xe9e8e3), SOOT = hx(0x2a241c), LAMP = hx(0xffe2b8), CON = hxs([0x9a958b, 0xa8a297, 0x8d8a83]),
  IRON = hxs([0x23272a, 0x3f5b4c, 0x5a4a3e, 0x6e7475, 0x2c4a63, 0x6b2b25]), TIN = hxs([0x7f878a, 0x8a4434, 0x4f6f5f, 0x5d6b78]), GAR = hxs([0x5f7d6b, 0x6d8496, 0x8a4f3c, 0x7a7d7c, 0x4d6480, 0x9c8a5e]), WOOD = hxs([0x6a5140, 0x8a6240, 0x4c3324]), PLATE = hx(0x9fa3a3), BRICK = hx(0x8c5f4c), BLK = hx(0x9b9a95), CREAM = hx(0xb9ae98), ASH = hx(0x77736c);

// ---------- glass office: posts, spandrels, sun blades, stone foot ----------
function curtain(k, w) {
  const { h, e, g, lv } = w, L = e.l, H = h.H, top = H + h.par, gb = Math.min(e.g0, e.g1), gt = Math.max(e.g0, e.g1), acc = k.seed(h.seed, 2, 8).of(ACC), v = k.r(), c = k.of(ALU), foot = gt + g.fh, blade = v < .3 ? .42 : .14, st = k.of(STONE), step = lv ? 1 : 2;
  k.on(L / 2, top - .1, L + .2, .5, .16, c, M.plain, .4, .5); for (const u of [0, L]) k.put(1, u, (foot + top) / 2, 0, .22, top - foot, .22, c, M.plain, .4, .5);
  for (let i = step; i < g.n; i += step) k.on(i * g.b, (foot + top) / 2, v < .3 ? .07 : .06, top - foot, blade, v < .3 ? acc : c, M.plain, .4, .5);
  for (let f = Math.max(1, Math.ceil(foot / g.fh)); f <= g.floors; f++) { const y = f * g.fh; k.on(L / 2, y - .06, L, .34, .05, c, M.plain, .45, .4); if (lv && v > .3 && v < .62) k.half(L / 2, y - .25, .28, L, .045, .56, c, M.plain, .45, .5); if (lv > 1 && f < 5) k.on(L / 2, y + g.fh * .36, L, .05, .07, c, M.plain, .4, .5); }
  if (H > 14 && v > .5) k.on(L / 2, H - g.fh * .5, L * .96, g.fh * .7, .2, c, M.louvre, .16);
  if (gt - gb > 1.2) k.on(L / 2, (gb + gt) / 2, L, gt - gb, .14, ASH, M.clad, 0, .8); if (!e.shop) { const n = Math.max(1, Math.round(L / 4.5)); for (let i = 0; i <= n; i++) k.on(.35 + (L - .7) * i / n, (gb + foot) / 2, .75, foot - gb, .28, st, M.clad, 0, .3); for (let i = 0; i < n; i++) k.on(.35 + (L - .7) * (i + .5) / n, gt + (g.fh - .25) / 2, (L - .7) / n - .8, g.fh - .4, .07, DARK, M.glaze, 3, 2, 1); }
  k.on(L / 2, foot, L + .1, .55, .32, st, M.clad, 0, .35); k.on(L / 2, (gb + gt) / 2 + .1, L, gt - gb + .5, .1, ASH, M.granite, 0, .5);
}
// ---------- the way into a tower: glass porch, canopy on rods, planters ----------
function porch(k, w, d) {
  const u = d.u, g0 = d.y - d.h / 2, D = Math.min(2.4, w.clr - .8, w.free - .4), W2 = 3.6, c = DARK; if (D < .9) { k.on(u, d.y, d.w + .1, d.h, .08, c, M.glaze, 2, 1, 1); return; }
  const v = k.r(), y = g0 + 2.75; if (v < .6) { k.half(u, g0 + 1.35, D * .3, W2 * .8, 2.7, D * .6, c, M.glaze, 4, 2, 1); k.half(u, g0 + 1.12, D * .6 + .03, 1.7, 2.24, .06, STEEL, M.glaze, 2, 1, 1); } else k.on(u, g0 + 1.2, 1.9, 2.4, .1, c, M.glaze, 2, 1, 1);
  k.box(u, y + .1, D / 2, W2 + .4, .2, D, v < .4 ? k.of(ACC) : k.of(ALU), v < .4 ? M.planks : M.plain, .4, .4); for (const s of [-1, 1]) { k.beam(1, u + s * 1.5, y + .2, D * .85, u + s * 1.5, y + 1.6, .05, .035, STEEL, M.plain, .3, .8); k.half(u + s * 1.1, y - .02, D * .7, .22, .04, .22, LAMP, M.lamp); }
  stairs(k, u, g0 - .15, W2, D + .5, 2, ASH, M.granite); for (const s of [-1, 1]) { const x = u + s * (W2 / 2 + .75); k.box(x, k.ground(x, 1) + .32, .75, 1.1, .75, .6, ASH, M.granite); for (let i = 0; i < 4; i++) k.hang(12, x - .35 + i * .23, k.ground(x, 1) + .95, .75, .7, .75, WHITE, .04, i * .9); }
}
// ---------- one balcony of a new building ----------
function terrace(k, u, y, b, D, fh, v, lv, edge, open, acc) {
  const w = b * .97, gl = k.of(CLEAR); k.half(u, y - .04, D / 2, w, .24, D, edge, M.plaster, 0, .55); if (lv) k.half(u, y - .17, D / 2, w * .8, .02, D * .6, WHITE, M.plain, .8);
  const q = k.r();
  if (!open && q < .6) { const c = q < .25 ? WHITE : DARK; k.half(u, y + .08 + (fh - .36) / 2, D / 2 - .03, w - .05, fh - .36, D - .08, c, M.glaze, Math.max(2, Math.round(w / .85)), 2, q < .3 ? 0 : 1); if (lv > 1) k.half(u, y + 1.02, D / 2, w, .06, D, c, M.plain, .5, .3); }
  else if (v === 0) { k.glass(u, y + .6, D - .05, w - .06, 1, gl); k.glass(u - w / 2 + .03, y + .6, D / 2, D - .1, 1, gl, Math.PI / 2); k.glass(u + w / 2 - .03, y + .6, D / 2, D - .1, 1, gl, Math.PI / 2); k.box(u, y + 1.12, D - .05, w, .05, .06, STEEL, M.plain, .3, .85); if (lv > 1) for (let i = 0; i < 4; i++) k.box(u - w / 2 + .05 + (w - .1) * i / 3, y + .6, D - .07, .045, 1.04, .035, STEEL, M.plain, .3, .85); }
  else if (v === 1) { const c = DARK; k.card(0, u, y + .6, D - .05, w, 1, c, Math.round(w * 1.3)).card(0, u - w / 2 + .03, y + .6, D / 2, D, 1, c, 2, 1, Math.PI / 2).card(0, u + w / 2 - .03, y + .6, D / 2, D, 1, c, 2, 1, Math.PI / 2); k.box(u, y + 1.12, D - .05, w, .05, .06, c, M.plain, .4, .5); }
  else { k.box(u, y + .55, D - .06, w, .95, .1, edge, M.plaster, 0, .5); if (lv) k.box(u, y + 1.12, D - .06, w, .06, .05, STEEL, M.plain, .3, .8); k.box(u - w / 2 + .05, y + .55, D / 2, .08, .95, D, edge, M.plaster, 0, .5).box(u + w / 2 - .05, y + .55, D / 2, .08, .95, D, edge, M.plaster, 0, .5); }
  if (!lv) return; const r = k.r(); if (r < .2) k.half(u + w / 2 - .45, y + fh / 2, D - .08, .8, fh - .3, .08, acc, M.louvre, .11); else if (r < .34) ac(k, u - w * .25, y + .5, .1, 1);
  if (lv > 1) { if (r > .8) { plant(k, u - w * .3, y + .1, D - .35, .75); plant(k, u + w * .2, y + .1, D - .35, .6); } else if (r > .62) washing(k, u - w * .3, u + w * .3, y + 1.75, D * .5, 4); else if (r > .5) { k.box(u, y + .5, D * .5, .7, .05, .5, k.of(WOOD), M.planks).box(u, y + .27, D * .5, .06, .45, .06, DARK, M.plain, .5).box(u + .6, y + .35, D * .5, .4, .5, .42, WHITE, M.plain, .6); } if (r < .12) k.stain(13, u + w * .3, y - 1, .6, 1.4, SOOT, .35); }
}
function tower(k, w) {
  const { h, e, g, lv } = w, L = e.l, H = h.H, top = H + h.par, gb = Math.min(e.g0, e.g1), gt = Math.max(e.g0, e.g1); k.wall(h, e).seed(h.seed, 3, 9); const v = k.r() * 3 | 0, edge = k.of(EDGE), acc = k.of(ACC), am = k.of([M.planks, M.plain, M.siding, M.clad]), st = k.of(STONE), sm = k.of([M.clad, M.granite, M.clad]), deep = 1.15 + k.r() * .5, band = k.r() < .45, cut = k.r(); k.seed(h.seed, e.j, 5);
  if (g.bars > 3.5) { curtain(k, w); for (let i = 0; i < g.n; i++) { const d = g.door(i); if (d) porch(k, w, d); } return; }
  k.on(L / 2, top + .03, L + .2, .1, .32, k.of(ALU), M.plain, .45, .4);
  if (!e.shop && gt - gb < 2) { const y1 = gt + (H > 20 ? g.fh : .9); k.on(L / 2, gt + .3, L, gt - gb + 1, .12, ASH, M.granite, 0, .5); if (H > 20) { for (let i = 0; i <= g.n; i++) { const x = Math.min(L - .3, Math.max(.3, i * g.b)); k.on(x, (gb + y1) / 2, Math.min(.9, g.b * .26), y1 - gb, .1, st, sm, 0, .35); } } } if (H > 12) k.on(L / 2, g.fh - .12, L + .06, .3, .2, edge, M.plaster, 0, .6);
  if (e.gab) { if (lv && am !== M.plain) for (let i = 0; i < 2; i++) k.on(L * (.3 + .4 * i), (g.fh + H) / 2, .5, H - g.fh, .08, acc, am); return; }
  if (band && lv) for (let f = 2; f < g.floors; f++) k.on(L / 2, f * g.fh - .1, L, .16, .07, edge, M.plaster, 0, .5);
  for (let i = 0; i < g.n; i++) {
    const u = (i + .5) * g.b, d = g.door(i), a = g.floors > 1 ? g.win(i, 1).kind : '', b2 = g.floors > 2 ? g.win(i, 2).kind : '', col = /logg|glaz/.test(a + b2); k.seed(h.seed, e.j * 64 + i, 70); const fin = k.r();
    if (d) porch(k, w, d);
    if (!col && fin < .3 && H > 10) k.on(i * g.b + .2, (g.fh + H) / 2, .42, H - g.fh - .3, .1, acc, am, 0, .4);
    if (col && fin < .4 && w.free > 2) { const D = Math.min(deep, w.clr - .3) + .1; if (D > .6) for (const s of [-1, 1]) k.half(u + s * g.b * .485, (g.fh + H) / 2, D / 2, .14, H - g.fh, D, fin < .2 ? acc : edge, fin < .2 && am !== M.clad ? am : M.plaster, 0, .4); }
    for (let f = Math.max(0, g.f0); f < g.floors; f++) { const o = g.win(i, f), z = f > 6 && lv > 1 ? 1 : lv; if (o.blank) continue; k.seed(h.seed, e.j * 64 + i, f + 200);
      if (f && (o.kind === 'loggia' || o.kind === 'glazed')) { const D = Math.min(deep, w.clr - .3, w.free - .1); if (D > .5) terrace(k, u, f * g.fh, g.b, D, g.fh, v, z, edge, o.kind === 'loggia', acc); continue; }
      if (!z || o.kind !== 'window') continue; const q = k.r(), t = .07;
      if (cut < .4 && q < .45) { const pc = q < .15 ? acc : edge, dd = .2, m = M.plain; k.on(o.u - o.w / 2 - t / 2, o.y, t, o.h + 2 * t, dd, pc, m, .6).on(o.u + o.w / 2 + t / 2, o.y, t, o.h + 2 * t, dd, pc, m, .6).on(o.u, o.y + o.h / 2 + t / 2, o.w, t, dd, pc, m, .6).on(o.u, o.y - o.h / 2 - t / 2, o.w, t, dd, pc, m, .6); } else k.on(o.u, o.y - o.h / 2 - .03, o.w + .1, .04, .13, STEEL, M.plain, .4, .5);
      if (f && o.y - o.h / 2 < f * g.fh + .6 && z > 1) { k.glass(o.u, f * g.fh + .72, .13, o.w, .85, CLEAR[0]); k.on(o.u, f * g.fh + 1.16, o.w + .04, .04, .15, STEEL, M.plain, .3, .8); }
      if (q > .84 && f) { k.on(o.u + o.w / 2 + .42, o.y - o.h * .2, .72, .75, .42, edge, M.louvre, .08); } else if (q > .78 && z > 1 && f) ac(k, o.u, o.y - o.h / 2 - .45, 0, z); }
  }
}
// ---------- private house: stairs outside, sheds over windows, yard wall with stone posts and an iron gate, vine on a pergola ----------
function house(k, w) {
  const { h, e, g, lv } = w, L = e.l, H = h.H, gt = Math.max(e.g0, e.g1), gb = Math.min(e.g0, e.g1); k.wall(h, e).seed(h.seed, e.j, 5); const iron = k.of(IRON), tin = k.of(TIN), con = k.of(CON);
  k.on(L / 2, (gt + gb) / 2 + .15, L + .04, gt - gb + .8, .07, k.r() < .5 ? CREAM : ASH, k.of([M.rubble, M.concrete, M.granite]), 0, .7); if (!lv) return;
  k.pipe(.15, H - .4, .1, .15, gb, .1, .1, tin); const ge = h.pitched ? .52 : .1; k.pipe(-ge, H - .17, ge, L + ge, H - .17, ge, .12, tin); k.pipe(.15, H - .4, .1, .15, H - .2, ge, .09, tin); for (let u = 2; u < L; u += 5) k.stain(14, u, gb + .7, 5, 2, SOOT, .4);
  const road = w.clr < 25, room = Math.min(w.free, w.clr); let up = -1; k.seed(h.seed, e.j, 31); const a = k.r(), b = k.r();
  for (let i = 0; i < g.n; i++) { const d = g.door(i); if (d && room > 1) { k.on(d.u, d.y, d.w + .08, d.h, .08, iron, M.door, a < .5 ? 2 : 1, 0); awning(k, d.u, d.y + d.h / 2 + .4, d.w + 1, Math.min(1.3, room - .3), tin); stairs(k, d.u, d.y - d.h / 2 - .3, d.w + .6, .7, 2, con); k.on(d.u + d.w / 2 + .3, d.y + .5, .14, .22, .14, LAMP, M.lamp); }
    for (let f = Math.max(0, g.f0); f < g.floors; f++) { const o = g.win(i, f); if (o.blank) continue; k.seed(h.seed, e.j * 64 + i, f); const q = k.r(); k.on(o.u, o.y - o.h / 2 - .04, o.w + .2, .06, .16, con, M.concrete); for (const s of [-1, 1]) k.on(o.u + s * (o.w / 2 + .06), o.y, .12, o.h + .1, .04, CREAM, M.plaster, 0, .4); k.on(o.u, o.y + o.h / 2 + .08, o.w + .3, .16, .06, CREAM, M.plaster, 0, .4); if (f === 0 && q < .75) grille(k, o.u, o.y, o.w, o.h, iron, q < .35 ? .3 : 0); if (f && q > .75 && o.y + o.h / 2 < H - 1) awning(k, o.u, o.y + o.h / 2 + .35, o.w + .4, .65, tin); else if (f && q > .55 && q < .66) ac(k, o.u + .2, o.y - o.h / 2 - .5); else if (q > .7 && q < .75) dish(k, o.u + 1, o.y, .02); else if (f && q < .16) { plant(k, o.u - .25, o.y - o.h / 2, .17, .45); plant(k, o.u + .25, o.y - o.h / 2, .17, .5); }
      if (f && q > .3 && q < .5 && room > 1.5) { const y = f * g.fh, D = 1.05, bw = Math.min(g.b * .9, 2.6); k.half(o.u, y - .08, D / 2, bw, .16, D, con, M.concrete, 0, .8); for (const s of [-1, 1]) k.beam(1, o.u + s * bw * .36, y - .8, .02, o.u + s * bw * .36, y - .15, D * .8, .09, con, M.concrete); k.card(2, o.u, y + .5, D - .04, bw, 1, iron, Math.round(bw)).card(2, o.u - bw / 2, y + .5, D / 2, D, 1, iron, 1, 1, Math.PI / 2).card(2, o.u + bw / 2, y + .5, D / 2, D, 1, iron, 1, 1, Math.PI / 2); k.box(o.u, y + 1.02, D - .04, bw + .05, .04, .07, iron, M.plain, .5, .4); if (q > .4) { plant(k, o.u - bw * .3, y + 1, D); plant(k, o.u, y + 1, D, .6); } } } }
  // stairs up the outside
  if (g.floors > 1 && L > 7 && room > 2.4 && a > .45) { const n = Math.round((g.fh - gt) / .18), run = n * .27, u0 = e.door === 0 ? L - .4 : .4, s = e.door === 0 ? -1 : 1; if (run + 1.6 < L) { up = 1; const W2 = 1.1, y1 = g.fh; for (let i = 0; i < n; i++) k.half(u0 + s * (i + .5) * .27, gt + (i + .5) * .18 - .06, W2 / 2, .3, .12, W2, con, M.concrete, 0, .8);
      const ue = u0 + s * run; k.beam(1, u0, gt - .1, W2 - .04, ue, y1 - .2, W2 - .04, .16, con, M.concrete); k.beam(1, u0, gt + .95, W2 - .04, ue, y1 + .95, W2 - .04, .05, iron, M.plain, .5, .4); for (let i = 0; i < n; i += 2) k.pipe(u0 + s * (i + .5) * .27, gt + i * .18 + .05, W2 - .04, u0 + s * (i + .5) * .27, gt + i * .18 + 1.0, W2 - .04, .025, iron);
      const um = ue + s * .75; k.half(um, y1 - .09, W2 / 2, 1.6, .18, W2, con, M.concrete, 0, .8); k.box(um + s * .7, (gb + y1) / 2 - .1, W2 - .1, .2, y1 - gb - .2, .2, con, M.concrete, 0, .7); k.card(2, um, y1 + .5, W2 - .04, 1.6, 1, iron, 2).card(2, um + s * .8, y1 + .5, W2 / 2, W2, 1, iron, 1, 1, Math.PI / 2); k.on(um, y1 + 1.05, .95, 2.1, .09, k.of(WOOD), M.door, 1, 0); awning(k, um, y1 + 2.5, 1.9, 1.3, tin); } }
  // yard wall towards the street, or a pergola where there is only a yard
  k.seed(h.seed, e.j, 33); const dep = Math.min(w.clr - 1.9, w.free - .3, 5.5);
  if (road && dep > 1.9 && w.clr > 3.8 && L > 5) {
    const n = Math.max(2, Math.round(L / 2.7)), s = L / n, gi = Math.min(n - 1, 1 + (k.r() * (n - 1) | 0)), pm = k.of([M.rubble, M.brick, M.concrete, M.whitebrick]), pc = pm === M.brick ? BRICK : CREAM, sheet = k.r() < .4, col = k.of(IRON);
    for (let i = 0; i <= n; i++) { const u = i * s, y = k.ground(u, dep), t = i === gi || i === gi + 1 ? 2.5 : 1.95; k.box(u, y + t / 2 - .2, dep, .42, t + .4, .42, pc, pm, 0, .7).box(u, y + t + .04, dep, .54, .09, .54, con, M.concrete, 0, .8); }
    for (let i = 0; i < n; i++) { const u = (i + .5) * s, y = k.ground(u, dep), ww = s - .42; if (i === gi) { k.box(u, y + 1.15, dep, ww, 2.15, .06, col, M.door, 2, 1); k.box(u, y + 2.62, dep, s + .7, .04, 1, tin, M.corr, 0, .6, 0, .16); k.card(2, u, y + 2.36, dep + .05, ww, .3, col, 3); } else { k.box(u, y + .2, dep, ww, .85, .28, pc, pm, 0, .8).box(u, y + .65, dep, ww, .06, .34, con, M.concrete); if (sheet) k.box(u, y + 1.2, dep, ww, 1.05, .03, col, M.corr, 0, .6); else k.card(6, u, y + 1.28, dep, ww, 1.2, col, Math.max(1, Math.round(ww / 1.2))); if (lv > 1 && k.r() < .4) vine(k, u, y + 1.5, dep + .05, ww, .8, 9); } }
    k.stop(0, dep, L, dep, .2); for (const u of [0, L]) { k.stop(u, .3, u, dep, .15); const y = k.ground(u, dep / 2); k.box(u, y + .8, dep / 2, .2, 2, dep, pc, pm === M.rubble ? M.rubble : M.concrete, 0, .8); }
  }
  const px = b * (L - 5) + 2.5, pd = Math.min(3, dep > 1.9 ? dep - .5 : room - .4); if (L > 6 && pd > 1.7 && b > .3 && up < 0) { const y = 2.55 + gt, c = k.of(IRON); for (const s of [-1, 0, 1]) { k.pipe(px + s * 2.2, k.ground(px, pd), pd, px + s * 2.2, y, pd, .06, c); k.beam(1, px + s * 2.2, y + .1, .02, px + s * 2.2, y, pd + .3, .05, c, M.plain, .6, .4); } for (let i = 0; i < 5; i++) k.pipe(px - 2.5, y + .08, .3 + i * pd / 4.4, px + 2.5, y + .08, .3 + i * pd / 4.4, .03, c); for (let i = 0; i < (lv > 1 ? 60 : 18); i++) { const s = .5 + k.r() * .4; k.hang(11, px + (k.r() - .5) * 4.8, y + .12 + k.r() * .18, k.r() * pd, s, s, WHITE, .04, k.r() * 6.28, -1.2 + k.r() * .5); } vine(k, px - 2.2, y - .4, pd, .7, 1.2, lv > 1 ? 12 : 4); if (lv > 1) { k.box(px, .74 + gt, pd / 2, 1.5, .05, .8, k.of(WOOD), M.planks); for (const s of [-1, 1]) k.box(px + s * .6, .36 + gt, pd / 2, .07, .72, .6, k.of(WOOD), M.planks).box(px + s * 1.15, .45 + gt, pd / 2, .42, .05, .42, WHITE, M.plain, .6).box(px + s * 1.35, .7 + gt, pd / 2, .04, .5, .42, WHITE, M.plain, .6); } }
}
// ---------- garages and sheds ----------
function shed(k, w) {
  const { h, e, g, lv } = w, L = e.l, H = h.H, gb = Math.min(e.g0, e.g1), gt = Math.max(e.g0, e.g1); k.wall(h, e).seed(h.seed, e.j, 5); const c = k.of(CON), roof = k.of(TIN), rm = k.r(); let long = 0; for (const q of h.E) long = Math.max(long, q.l);
  if (!h.pitched) k.box(L / 2, H + .06, .14, L + .3, .05, .5, rm < .5 ? ASH : roof, rm < .5 ? M.concrete : M.corr, 0, .7, 0, .1); k.on(L / 2, H - .1, L, .24, .1, c, M.concrete, 0, .8); k.on(L / 2, (gb + gt) / 2, L, gt - gb + .4, .05, c, M.concrete, 0, 1); for (let u = 2.5; u < L; u += 5) k.stain(14, u, gb + .8, 6, 2.3, SOOT, .55);
  const front = e.shop || e.door >= 0 || L > long * .92 && L > 6 && w.clr < 22 && k.r() < .75; if (!front || e.shop) { if (lv && k.r() < .5) { const u = L * (.25 + k.r() * .5), pw = Math.min(L * .4, 1.8); k.on(u, gb + H * .45, pw, Math.min(1.6, H * .5), .04, k.of(GAR), k.of([M.corr, M.flaked, M.planks]), 0, .6); if (H > 3.4) k.on(u + 1.4, H - .8, .5, .4, .06, c, M.louvre, .08); if (k.r() < .4) vine(k, L * .7, gb + H * .6, .12, Math.min(3, L * .5), H * .8, lv > 1 ? 26 : 9); } return; }
  const n = Math.max(1, Math.round(L / 3.7)), b = L / n, dh = Math.min(2.25, H - .45);
  for (let i = 0; i < n; i++) { const u = (i + .5) * b, y = k.ground(u, .3), gw = Math.min(2.75, b - .7); k.seed(h.seed, e.j * 64 + i, 8); const col = k.of(GAR), q = k.r();
    if (i) k.on(i * b, (gb + H) / 2, .3, H - gb, .12, c, k.of([M.block, M.concrete, M.oldbrick]), 0, .8); if (gw < 1.2) continue;
    if (q < .82) { k.on(u, y + dh / 2 + .03, gw, dh, .1, col, M.door, 2, 1); k.on(u, y + dh + .1, gw + .3, .16, .16, PLATE, M.rust, 0, .5); for (const s of [-1, 1]) k.on(u + s * (gw / 2 + .06), y + dh / 2, .12, dh, .14, PLATE, M.flaked, 0, .6); if (lv) { k.on(u, y + dh * .5, .5, .07, .16, DARK, M.rust); k.on(u + .02, y + dh * .5 - .1, .08, .1, .17, STEEL, M.plain, .35, .8); for (const s of [-1, 1]) for (const t of [.18, .82]) k.on(u + s * (gw / 2 - .05), y + dh * t, .1, .16, .15, DARK, M.rust); k.half(u, y + .02, .6, gw + .2, .1, 1.2, c, M.concrete, 0, 1); } }
    else if (q < .93) { k.on(u, y + dh / 2, gw, dh, .08, PLATE, M.louvre, .085); k.on(u, y + dh + .12, gw + .2, .26, .24, PLATE, M.flaked, 0, .6); } else k.on(u, y + dh / 2, gw, dh, .05, q < .97 ? BLK : BRICK, q < .97 ? M.block : M.oldbrick, 0, .8);
    if (lv && k.r() < .3) k.on(u + gw / 2 + .3, y + dh * .9, .16, .16, .2, LAMP, M.lamp); if (lv > 1 && k.r() < .25) for (let j = 0; j < 3; j++) k.box(u - gw / 2 - .25, y + .1 + j * .2, .35, .4, .19, .2, BLK, M.block, 0, .7); if (lv > 1 && k.r() < .3) k.stain(13, u + gw * .3, y + dh * .5, 1, dh * .9, hx(0x5a2c14), .6, .115); }
  if (lv) { k.pipe(0, H - .35, .14, L, H - .35, .14, .03, DARK); if (k.r() < .4) vine(k, L * k.r(), gb + H * .7, .14, 2.4, H * .6, lv > 1 ? 22 : 8); }
}
export function tile(id, group, out) {
  const k = out.blocks || (out.blocks = plan(id, out)); for (const w of k.walls) { const h = w.h; if (!h.wcA) h.wcA = [h.wc.r, h.wc.g, h.wc.b]; if (h.k === 3) continue; const t = k.tri; h.k === 4 ? tower(k, w) : h.k === 0 ? house(k, w) : shed(k, w); w.t = k.tri - t; }
  yards(k, id, out); if (group) k.into(group);
}
export const lab = yard;
