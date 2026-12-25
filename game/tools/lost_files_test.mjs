// a bad line: every 7th file fails once with a cut connection, others with 503
import { open } from './lib.mjs';
const o=await open('credits.json',1000,640),p=o.p; const seen=new Set(); let i=0,cut=0; await p.route('**/*',r=>{ const u=r.request().url().split('?')[0]; if(u.endsWith('/')||seen.has(u)) return r.continue(); seen.add(u); if(++i%4===1||/city-/.test(u)){ cut++; return i%8===1?r.fulfill({status:503,body:''}):r.abort('connectionreset'); } r.continue(); });
if(process.argv[2]==='nods') await p.addInitScript(()=>{ delete globalThis.DecompressionStream; });
const t=Date.now(); await p.goto(new URL('/?q=low',p.url()).href); await p.waitForFunction(()=>window.game&&document.body.dataset.mode==='fly'||!document.getElementById('note').hidden,null,{timeout:100000}).catch(()=>console.log('TIMEOUT')); console.log('cut',cut,'of',seen.size,Date.now()-t,await p.evaluate(()=>[document.body.dataset.mode,document.getElementById('note').textContent])); process.exit(0);
