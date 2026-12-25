// loads the real world as the game has it, after landmarks cleared their houses
import fs from 'fs'; import zlib from 'zlib'; import path from 'path';
const root = process.env.SITE || '/home/user/biketbilisi/site', J = f => path.join(root, f);
globalThis.location ||= { search: '', pathname: '/', href: 'http://x/' }; globalThis.window ||= globalThis; globalThis.addEventListener ||= () => {}; globalThis.matchMedia ||= () => ({ matches: false });
globalThis.document ||= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), addColorStop() {} }) }), style: {} }), createElementNS: () => ({ style: {}, addEventListener() {} }), body: { dataset: {} }, getElementById: () => null, addEventListener() {} };
globalThis.fetch = async u => { u = String(u).replace(/^http:\/\/x\//, ''); if (process.env.HUNT === '0' && /hunt\.json/.test(u)) return new Response('', { status: 404 }); return u.endsWith('.z.json') ? new Response(JSON.stringify(zlib.deflateSync(fs.readFileSync(J(u.slice(0, -7)))).toString('base64'))) : u.endsWith('.bin.json') ? new Response(JSON.stringify(fs.readFileSync(J(u.slice(0, -5))).toString('base64'))) : new Response(fs.readFileSync(J(u))); };
export const World = await import(J('js/world.js')); export const { W } = World;
await World.load(() => { }); World.index();
export let mods = 0; if (process.env.MODS !== '0') try { const { prepare } = await import(J('js/landmarks.js')); await prepare(); mods = 1; } catch (e) { console.error('landmarks', e.message); }
