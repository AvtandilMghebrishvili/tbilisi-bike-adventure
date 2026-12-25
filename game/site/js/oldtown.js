// The old town's floor: squares and lanes the open map leaves as bare earth are paved from wall to wall, and the lanes that keep their cobbles have them.
// oldtown() runs once, after the streets are read and before the land is drawn; paths, lawns and carriageways lie on top of it.
import { W, TS } from './world.js';
import { look } from './ground.js';
const COBBLED = /^(Botanikuri Street|Samghebro Street|Abano Street|Betlemi Street|Erekle Meori|Kvemo Gomi|Gomi Street|Metekhi ascent|Iveria Street|Irgvlivi Lane|Mirza Shapi Street)/;
const PAVED = [
  [736, 500, 812, 497, 822, 535, 812, 572, 783, 572, 783, 606, 756, 606, 738, 575], // the square of the baths
  [505, 285, 600, 270, 640, 345, 610, 372, 560, 345, 500, 312],                     // Shardeni and Bambis Rigi
  [420, 25, 480, 25, 482, 175, 420, 175],                                           // Erekle II
  [430, 150, 520, 170, 530, 342, 480, 300, 452, 235],                               // round Sioni
  [590, 375, 665, 372, 720, 425, 746, 480, 700, 490, 640, 440, 595, 410]];          // Meidan
export function oldtown() {
  if (!W.tileGround || W.oldtown) return; W.oldtown = true;
  for (const r of PAVED) {
    const X = r.filter((_, i) => i % 2 === 0), Z = r.filter((_, i) => i % 2), g = { k: 3, r: [Float32Array.from(r)], box: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)] }, [a, b, c, d] = g.box;
    for (let j = Math.floor((b - W.Z0) / TS); j <= Math.floor((d - W.Z0) / TS); j++) for (let i = Math.floor((a - W.X0) / TS); i <= Math.floor((c - W.X0) / TS); i++) W.tileGround[j * W.TX + i]?.unshift(g);
  }
  const names = new Set(W.names.flatMap((n, i) => COBBLED.test(n[1]) ? [i + 1] : []));
  for (const e of W.edges) if (names.has(e.n) && e.c > 4 && e.c < 9 && !e.br && !e.tu) { const k = look(e); if (!k.cob) { k.cob = true; k.kind = k.kerb ? 3 : 1; } }
}
