// The static app remains a standalone browser application. Its data is never
// server-rendered, and the same index is available with or without identity.
import { handleOAuth } from "../api/oauth.mjs";
import { handleVault } from "../api/vault.mjs";
import index from "../dist/index.html?raw";

export default {
  async fetch(request: Request, env: Cloudflare.Env) {
    const {pathname} = new URL(request.url);
    if (pathname.startsWith("/api/oauth/")) return handleOAuth(request,env);
    if (pathname === "/api/backup-options" || pathname === "/api/me" || pathname === "/api/vault") return handleVault(request,env);
    if ((pathname === "/" || pathname === "/index.html") && ["GET","HEAD"].includes(request.method)) {
      return new Response(request.method === "HEAD" ? null : index,{
        headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"}
      });
    }
    return new Response("Not found", {status:404});
  }
};
