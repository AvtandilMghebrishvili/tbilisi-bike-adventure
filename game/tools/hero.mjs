// Takes the cover pictures from the running game: node tools/hero.mjs outDir [wide|tall] [name …]. Each view: place of the bike, where the camera stands (metres right and ahead of the bike), hour.
import { open } from './lib.mjs'; import fs from 'fs';
const V = { // lon, lat, heading or null, [right, ahead, up], look height, fov, hour
  square: { at: [101.5, -604.5], cam: [-3.4, 6.2, 1.25], aim: [1.2, -4, 1.9], fov: 48, hour: 'late' }, square2: { at: [101.5, -604.5], cam: [-3.4, 6.2, 1.25], aim: [1.2, -4, 1.9], fov: 48, hour: 'afternoon' },
  sololaki: { ll: [44.8003, 41.6903], cam: [2.6, 6.4, 1.3], aim: [-.6, -5, 2.2], fov: 50, hour: 'late' }, betlemi: { ll: [44.8045, 41.6898], cam: [2.4, 6, 1.3], aim: [-.6, -5, 2.4], fov: 50, hour: 'afternoon' },
  agma2: { ll: [44.7985, 41.7083], cam: [1.2, 5.6, 1.25], aim: [-.1, -6, 2.4], tallAim: [-1.5, -6, -1.6], fov: 50, hour: 'afternoon' }, agma3: { ll: [44.7985, 41.7083], cam: [1.2, 6.2, 1.25], aim: [-1.1, -6, 2.5], fov: 50, hour: 'late' },
  agma4: { ll: [44.7985, 41.7083], cam: [1.2, 6.2, 1.25], aim: [-1.1, -6, 2.5], fov: 50, hour: 'morning' }, kote: { ll: [44.8052, 41.6917], cam: [2.6, 6.4, 1.3], aim: [-.6, -5, 2.2], fov: 50, hour: 'late' }, agma: { ll: [44.7985, 41.7083], cam: [2.8, 6.4, 1.3], aim: [-.6, -5, 2.4], fov: 50, hour: 'late' },
};
Object.assign(V, { // over the river and the old town
  peace: { ll: [44.8085, 41.6924], cam: [-3, 7, 1.5], aim: [.8, -5, 2.4], fov: 52, hour: 'afternoon' }, metekhi: { ll: [44.8103, 41.6903], a: 1.2, cam: [-3.2, 6.5, 1.7], aim: [1.2, -6, 2.6], fov: 54, hour: 'afternoon' }, metekhi2: { ll: [44.8103, 41.6903], a: 1.2, cam: [3.2, 6.5, 1.7], aim: [-1.2, -6, 2.6], fov: 54, hour: 'morning' },
  baths: { ll: [44.8108, 41.6884], cam: [2.8, 6.4, 1.5], aim: [-.8, -5, 2.6], fov: 52, hour: 'afternoon' }, // from the air: where to look, distance, turn, pitch
  air1: { ll: [44.8098, 41.6900], fly: { d: 330, yaw: 2.1, pitch: .24 }, hour: 'morning' }, air2: { ll: [44.8092, 41.6926], fly: { d: 340, yaw: -.8, pitch: .3 }, hour: 'late' },
  air3: { ll: [44.8092, 41.6926], fly: { d: 340, yaw: -.8, pitch: .3 }, hour: 'afternoon' }, air4: { ll: [44.8083, 41.6930], fly: { d: 280, yaw: 1.75, pitch: .2 }, hour: 'morning' },
  baths2: { ll: [44.8108, 41.6884], cam: [2.8, 6.4, 1.5], aim: [-.8, -5, 2.6], fov: 52, hour: 'morning' }, embank: { ll: [44.8068, 41.6935], cam: [3.2, 6.8, 1.6], aim: [-1, -5, 2.2], fov: 52, hour: 'afternoon' },
});
const [, , out, shape = 'wide', ...only] = process.argv; fs.mkdirSync(out, { recursive: true });
const o = await open('?still&q=' + (process.env.Q || 'high'), ...(shape === 'tall' ? [900, 1600] : [1600, 900])), p = o.p; await p.waitForFunction(() => window.game, null, { timeout: 280000 });
await p.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas#view)){visibility:hidden!important}' });
for (const n of only.length ? only : Object.keys(V)) { const v = V[n]; await p.evaluate(async ([v, tall]) => {
  const g = window.game, nap = t => new Promise(r => setTimeout(r, t)); g.act('main'); g.menu(null); if (v.fly) { g.hour(v.hour); g.st.mode = 'fly'; document.body.dataset.mode = 'fly'; const [x, z] = g.ll(...v.ll); Object.assign(g.fly, { vx: 0, vz: 0, vyaw: 0, vpitch: 0, ax: null, to: null, y: undefined }, v.fly, { x, z, gd: v.fly.d }); for (let i = 0; i < 6; i++) { g.frame(.03); g.settle(); await nap(200); } return; } g.st.dry = 1; const [x, z] = v.at || g.ll(...v.ll); g.hour(v.hour); g.land(x, z, true); if (v.a !== undefined) g.bike.a = v.a; g.frame(.03); g.settle(); for (let i = 0; i < 40; i++) { g.frame(.1); if (i % 8 === 0) { g.settle(); await nap(20); } }
  const b = g.bike, s = Math.sin(b.a), c = Math.cos(b.a), to = ([r, f, u]) => [b.x - c * r + s * f, b.y + u, b.z + s * r + c * f]; g.act('photo'); const q = to(v.cam), a = to(tall && v.tallAim || v.aim), h = g.ph; h.x = q[0]; h.z = q[2]; h.y = Math.max(q[1], g.floor(q[0], q[2], b.y + 2).h + .9); h.yaw = Math.atan2(h.x - a[0], h.z - a[2]); h.pitch = Math.atan2(a[1] - h.y, Math.hypot(a[0] - h.x, a[2] - h.z)); h.fov = tall ? v.fov + 14 : v.fov; g.settle(); g.st.dry = 0; for (let i = 0; i < 3; i++) { g.frame(.03); await nap(60); } }, [v, shape === 'tall']);
  await p.screenshot({ path: `${out}/${shape}-${n}.jpg`, type: 'jpeg', quality: 92 }); console.log('shot', n); }
await o.close();
