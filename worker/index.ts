import { GET, POST } from "../app/api/marketplace/route";
import { authRoute } from "./oauth";

export default {
  async fetch(request: Request, env: Cloudflare.Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/auth/")) return authRoute(request, env);
    if (pathname === "/api/marketplace") {
      if (request.method === "GET") return GET(request);
      if (request.method === "POST") return POST(request);
      return new Response("Method not allowed", {status:405, headers:{Allow:"GET, POST"}});
    }
    if (pathname.startsWith("/api/")) return new Response("Not found", {status:404});
    return env.ASSETS.fetch(request);
  }
} satisfies ExportedHandler<Cloudflare.Env>;
