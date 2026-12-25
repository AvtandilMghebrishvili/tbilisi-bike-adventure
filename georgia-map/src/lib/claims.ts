// Public API of the map: who takes which area, how far they are, what they delivered.
// @ts-ignore plain JS module shared with the page
import * as geo from "./geo.js";
import data from "./units.json";

type DB = { prepare(sql: string): any };
type Ref = { t: "region"; id: string } | { t: "units"; ids: number[] } | { t: "poly"; polys: [number, number][][] };
const units = data.units as any[], regions = data.regions as Record<string, unknown>;
const DAY = 86400, IDLE = 21 * DAY; // an untouched reservation frees itself after 21 days
const ADMIN = "5092a2db8602d910ad4535bdd0c50b95c364f8eff2f0d4598e1b3bca33573081"; // sha-256 of a random 192-bit key
const now = () => Math.floor(Date.now() / 1000);
const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store" } });
const bad = (code: string, status = 400) => json({ error: code }, status);
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const rnd = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)));
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
function httpsLink(v: unknown): string | null {
  try { const u = new URL(String(v).trim()); return u.protocol === "https:" && u.hostname.includes(".") && !u.username && u.href.length < 600 ? u.href : null; } catch { return null; }
}
function readRef(v: any): Ref | null {
  if (v?.t === "region" && typeof v.id === "string" && Object.hasOwn(regions, v.id)) return { t: "region", id: v.id };
  if (v?.t === "units" && Array.isArray(v.ids) && v.ids.length && v.ids.length <= 40 && v.ids.every((i: unknown) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < units.length)) return { t: "units", ids: [...new Set<number>(v.ids)] };
  if (v?.t === "poly" && Array.isArray(v.polys) && v.polys.length && v.polys.length <= 60) {
    let n = 0; const polys: [number, number][][] = [];
    for (const r of v.polys) {
      if (!Array.isArray(r) || r.length < 3 || (n += r.length) > 2500) return null;
      const o: [number, number][] = [];
      for (const p of r) { if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || p[0] < 39.8 || p[0] > 46.9 || p[1] < 41 || p[1] > 43.7) return null; o.push([+p[0].toFixed(5), +p[1].toFixed(5)]); }
      polys.push(o);
    }
    return { t: "poly", polys };
  }
  return null;
}
const PUBLIC = "id,name,team,label,ref,km2,buildings,status,progress,approx,link,pinned,checked,created,updated";
const active = (db: DB, cols = PUBLIC) => db.prepare(`SELECT ${cols} FROM claims WHERE pinned=1 OR status!='work' OR updated>? ORDER BY created`).bind(now() - IDLE).all().then((r: any) => r.results as any[]);
const show = (c: any) => ({ ...c, ref: JSON.parse(c.ref) });

async function create(db: DB, b: any, ip: string) {
  if (b.site) return bad("spam"); // hidden field people never see
  const name = text(b.name, 40), ref = readRef(b.ref);
  if (name.length < 2) return bad("name");
  if (!ref) return bad("area");
  const shape = geo.shapeOf(ref, units), km2 = geo.area(shape);
  if (!(km2 >= 0.05 && km2 <= 12500)) return bad("size");
  const [x0, y0, x1, y1] = geo.bbox(shape), all = units.flatMap((u) => geo.unitShape(u));
  if (ref.t === "poly" && geo.covered(shape, [all], 14) < 0.5) return bad("outside");
  const rows = await active(db, "ref,pinned");
  const near = rows.map((c: any) => ({ open: c.pinned === 1, s: geo.shapeOf(JSON.parse(c.ref), units) })).filter(({ s }: any) => { const [a, d, e, f] = geo.bbox(s); return a < x1 && e > x0 && d < y1 && f > y0; });
  const held = near.filter((c: any) => !c.open).map((c: any) => c.s), open = near.filter((c: any) => c.open).map((c: any) => c.s);
  if (held.length && geo.blocked(shape, held, open, 30) > 0.25) return bad("taken", 409);
  const n = await db.prepare("SELECT count(*) n, sum(ip=?1) mine FROM claims WHERE created>?2").bind(ip, now() - DAY).first();
  if (n.mine >= 5 || n.n >= 400) return bad("limit", 429);
  // building count comes from the page's 1 km grid; it only feeds the estimate
  const buildings = Math.min(Math.max(0, Math.round(Number(b.buildings) || 0)), Math.round(km2 * 3000) + 50);
  const id = rnd(5), token = rnd(16), t = now();
  await db.prepare("INSERT INTO claims (id,name,team,contact,label,ref,km2,buildings,token,ip,created,updated) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(id, name, text(b.team, 40) || null, text(b.contact, 120) || null, text(b.label, 120) || "ტერიტორია", JSON.stringify(ref), Math.round(km2 * 100) / 100, buildings, await sha(token), ip, t, t).run();
  return json({ id, token });
}
async function own(db: DB, b: any) {
  if (typeof b.id !== "string" || typeof b.token !== "string") return null;
  return db.prepare("SELECT * FROM claims WHERE id=? AND token=?").bind(b.id, await sha(b.token)).first();
}
const emailOf = (v: unknown) => (typeof v === "string" ? v.toLowerCase().match(/[^\s@<>,;:"'()]+@[^\s@<>,;:"'()]+\.[^\s@<>,;:"'().]{2,}/)?.[0] ?? null : null);
// the author's link goes on the map at once; it joins the finished total when the organiser approves it
const publish = (db: DB, id: string, link: string, note: string | null) =>
  db.prepare("UPDATE claims SET checked=CASE WHEN status='live' AND link=?1 THEN checked ELSE 0 END,status='live',progress=100,approx=0,link=?1,sent_link=?1,note=coalesce(?2,note),tries=0,updated=?3 WHERE id=?4").bind(link, note, now(), id).run();
// finishing without the personal link: the email must be the one given with the reservation
async function finish(db: DB, b: any) {
  const link = httpsLink(b.link), email = emailOf(b.email);
  if (!link) return bad("link");
  if (!email) return bad("email");
  const c = await db.prepare("SELECT id,contact,tries,tried FROM claims WHERE id=?").bind(String(b.id ?? "")).first();
  if (!c) return bad("missing", 404);
  const recent = c.tried > now() - 3600;
  if (recent && c.tries >= 8) return bad("tries", 429);
  if (emailOf(c.contact) !== email) {
    await db.prepare("UPDATE claims SET tries=?,tried=? WHERE id=?").bind(recent ? c.tries + 1 : 1, now(), c.id).run();
    return bad("email", 403);
  }
  await publish(db, c.id, link, null);
  return json({ ok: true, id: c.id });
}
async function admin(db: DB, b: any) {
  if (typeof b.key !== "string" || (await sha(b.key)) !== ADMIN) return bad("key", 403);
  const id = String(b.id ?? "");
  if (b.do === "approve") {
    const c = await db.prepare("SELECT sent_link,link FROM claims WHERE id=?").bind(id).first(), link = b.link ? httpsLink(b.link) : c?.sent_link ?? c?.link ?? null;
    if (b.link && !link) return bad("link");
    await db.prepare("UPDATE claims SET status='live',progress=100,approx=0,checked=1,link=?,updated=? WHERE id=?").bind(link, now(), id).run();
  } else if (b.do === "reject") await db.prepare("UPDATE claims SET status='work',checked=0,progress=min(progress,95),updated=? WHERE id=?").bind(now(), id).run();
  else if (b.do === "delete") await db.prepare("DELETE FROM claims WHERE id=?").bind(id).run();
  else if (b.do === "progress") await db.prepare("UPDATE claims SET progress=?,approx=?,updated=? WHERE id=?").bind(Math.min(100, Math.max(0, Math.round(Number(b.progress) || 0))), b.approx ? 1 : 0, now(), id).run();
  else if (b.do !== "list") return bad("do");
  const r = await db.prepare(`SELECT ${PUBLIC},contact,sent_link,sent_code,note FROM claims ORDER BY (status='review' OR (status='live' AND checked=0)) DESC, updated DESC`).all();
  return json({ claims: r.results.map(show) });
}

export async function api(request: Request, db: DB | undefined): Promise<Response> {
  const url = new URL(request.url), path = url.pathname.slice(5);
  if (!db) return bad("no-db", 503);
  try {
    if (request.method === "GET") {
      if (path === "state") return json({ claims: (await active(db)).map(show) });
      const m = path.match(/^area\/([\w-]{1,20})\.geojson$/);
      if (m) {
        const c = await db.prepare("SELECT label,ref FROM claims WHERE id=?").bind(m[1]).first();
        if (!c) return bad("missing", 404);
        const close = (r: any[]) => [...r, r[0]];
        return json({ type: "Feature", properties: { name: c.label }, geometry: { type: "MultiPolygon", coordinates: geo.shapeOf(JSON.parse(c.ref), units).map((p: any) => [close(p.out), ...p.holes.map(close)]) } });
      }
      return bad("missing", 404);
    }
    if (request.method !== "POST") return bad("method", 405);
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== url.host) return bad("origin", 403);
    const raw = await request.text();
    if (raw.length > 260_000) return bad("big", 413);
    const b = JSON.parse(raw);
    if (!b || typeof b !== "object") return bad("body");
    const ip = (await sha("ge3d:" + (request.headers.get("cf-connecting-ip") ?? "local"))).slice(0, 24); // only a hash is stored
    if (path === "claim") return await create(db, b, ip);
    if (path === "admin") return await admin(db, b);
    if (path === "finish") return await finish(db, b);
    const c = await own(db, b);
    if (!c) return bad("token", 403);
    if (path === "mine") return json({ claim: show(Object.fromEntries([...PUBLIC.split(","), "sent_link", "note"].map((k) => [k, c[k]]))) });
    if (path === "progress") {
      if (c.status !== "work") return bad("status", 409);
      await db.prepare("UPDATE claims SET progress=?,updated=? WHERE id=?").bind(Math.min(95, Math.max(0, Math.round(Number(b.progress) || 0))), now(), c.id).run();
      return json({ ok: true });
    }
    if (path === "submit") {
      if (c.status === "live") return bad("status", 409);
      const link = b.link ? httpsLink(b.link) : null, code = typeof b.code === "string" ? b.code.slice(0, 200_000) : "";
      if (b.link && !link) return bad("link");
      if (!link && code.trim().length < 20) return bad("empty");
      if (link) { await publish(db, c.id, link, text(b.note, 500) || null); return json({ ok: true, live: true }); }
      await db.prepare("UPDATE claims SET status='review',sent_link=?,sent_code=?,note=?,updated=? WHERE id=?").bind(link, code || null, text(b.note, 500) || null, now(), c.id).run();
      return json({ ok: true });
    }
    if (path === "release") {
      if (c.status === "live") return bad("status", 409);
      await db.prepare("DELETE FROM claims WHERE id=?").bind(c.id).run();
      return json({ ok: true });
    }
    return bad("missing", 404);
  } catch (e) {
    if (e instanceof SyntaxError) return bad("body");
    console.error("api", path, e instanceof Error ? e.message : "error");
    return bad("server", 500);
  }
}
