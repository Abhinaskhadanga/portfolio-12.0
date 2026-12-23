// Standalone opt-in contact service, never bound to the portfolio DB.
import { z } from "zod";
const appointment = z
  .object({
    action: z.literal("appointment"),
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(200),
    slot: z.string().trim().min(2).max(100),
    note: z.string().trim().max(1000),
    consent: z.literal(true),
  })
  .strict();
export default {
  async fetch(req, env) {
    const origin = env.PORTFOLIO_ORIGIN;
    if (!origin || req.headers.get("origin") !== origin) return new Response(null, { status: 403 });
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
    };
    const json = (body, status = 200) => Response.json(body, { headers, status });
    if (req.method === "OPTIONS") return new Response(null, { headers, status: 204 });
    if (
      req.method !== "POST" ||
      req.headers.get("content-type") !== "application/json" ||
      Number(req.headers.get("content-length") || 99999) > 10000
    )
      return json({ error: "Invalid request." }, 400);
    const body = await req.json().catch(() => null);
    if (body?.action === "visit") {
      await env.INBOX.prepare(
        "INSERT INTO portfolio_settings(name,content) VALUES ('visits','1') ON CONFLICT(name) DO UPDATE SET content=content+1",
      ).run();
      return json({ saved: true });
    }
    const input = appointment.safeParse(body);
    if (!input.success) return json({ error: "Check your contact details and proposed time." }, 400);
    await env.INBOX.prepare("INSERT INTO appointments(id,details,created_at) VALUES (?,?,?)")
      .bind(crypto.randomUUID(), JSON.stringify(input.data), new Date().toISOString())
      .run();
    return json({ message: "Request sent for review. The time is pending confirmation." });
  },
};
