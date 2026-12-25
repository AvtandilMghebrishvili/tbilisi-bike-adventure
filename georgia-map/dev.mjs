// local stand-in for the Worker: same api code over node:sqlite
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function load(u,c,n){ if(u.endsWith('.json')){const fs=await import('node:fs');return{format:'module',shortCircuit:true,source:'export default '+fs.readFileSync(new URL(u),'utf8')}} return n(u,c)}`));
const S=import.meta.dirname; const { api } = await import(S + '/src/lib/claims.ts');
const d = new DatabaseSync(':memory:'); for (const m of ['0002_claims', '0003_finish']) d.exec(fs.readFileSync(`${S}/migrations/${m}.sql`, 'utf8'));
const db = { prepare: q => { let a = []; const s = d.prepare(q); const o = { bind: (...v) => (a = v, o), all: async () => ({ results: s.all(...a).map(r => ({ ...r })) }), first: async () => { const r = s.get(...a); return r ? { ...r } : null; }, run: async () => s.run(...a) }; return o; } };
const T = { js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', bin: 'application/octet-stream', svg: 'image/svg+xml', html: 'text/html' };
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://localhost:8123');
  if (u.pathname.startsWith('/api/')) { const b = []; for await (const c of q) b.push(c); const h = { ...q.headers }; const x = await api(new Request(u, { method: q.method, headers: h, body: q.method === 'POST' ? Buffer.concat(b) : undefined }), db); r.writeHead(x.status, Object.fromEntries(x.headers)); return r.end(await x.text()); }
  const f = u.pathname === '/' ? S + '/src/page.html' : u.pathname === '/admin' ? S + '/src/admin.html' : S + '/public' + path.normalize(u.pathname);
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (f.endsWith('page.html')) b = b.toString().replaceAll('{{origin}}', u.origin);
  r.writeHead(200, { 'content-type': (T[f.split('.').pop()] || 'text/plain') + '; charset=utf-8' }); r.end(b);
}).listen(8123);
