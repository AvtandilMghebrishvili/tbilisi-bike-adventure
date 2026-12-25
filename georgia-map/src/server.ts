import { applySecurityHeaders } from "./lib/security-headers.server";
import { api } from "./lib/claims";
import page from "./page.html?raw";
import admin from "./admin.html?raw";

const html = (body: string, status = 200) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });

// Static files (public/) are served before the Worker; it answers the page itself and /api.
export default {
  async fetch(request: Request, env: any) {
    const { pathname, origin } = new URL(request.url);
    let r: Response;
    if (pathname.startsWith("/api/")) r = await api(request, env.DB);
    else if (pathname === "/") r = html(page.replaceAll("{{origin}}", origin));
    else if (pathname === "/admin") r = html(admin);
    else if (pathname === "/robots.txt") r = new Response("User-agent: *\nAllow: /\nDisallow: /admin\n");
    else r = html(page.replaceAll("{{origin}}", origin), 404);
    return applySecurityHeaders(r);
  },
};
