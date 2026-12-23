import handler from "vinext/server/fetch-handler";
import { owner, portfolioAPI } from "./api.mjs";

interface Bindings {
  DB: D1Database;
  INBOX?: D1Database;
  PORTFOLIO_ADMIN?: string;
  PORTFOLIO_OWNER_EMAIL?: string;
}
export default {
  async fetch(request: Request, env: Bindings, ctx: ExecutionContext) {
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      if (path.startsWith("/api/")) return await portfolioAPI(request, env);
      // Protect the entire editor, including framework data requests.
      if (
        path.startsWith("/admin") &&
        !["/admin", "/admin/", "/admin.rsc"].includes(path) &&
        !(await owner(request, env))
      ) {
        return new Response(null, {
          status: 303,
          headers: { Location: "/admin", "Cache-Control": "private, no-store" },
        });
      }
      const page = await handler.fetch(request, env, ctx);
      const response = new Response(page.body, page);
      response.headers.set("X-Content-Type-Options", "nosniff");
      response.headers.set("Referrer-Policy", "no-referrer");
      response.headers.set("Cache-Control", "private, no-store");
      response.headers.set(
        "Content-Security-Policy",
        "frame-ancestors " +
          (path.startsWith("/admin") ? "'none'" : "'self'") +
          "; base-uri 'self'; object-src 'none'; form-action 'self' mailto:",
      );
      if (path.startsWith("/admin")) response.headers.set("X-Robots-Tag", "noindex, nofollow");
      return response;
    } catch {
      return Response.json(
        { error: "Unable to load this page. Check the database and try again." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
  },
};
