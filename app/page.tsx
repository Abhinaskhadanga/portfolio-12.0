import { env } from "cloudflare:workers";
import { Portfolio } from "@/components/portfolio/Portfolio";
import { published } from "@/worker/content.mjs";
import type { Snapshot } from "@/components/Entries";

export const dynamic = "force-dynamic";
type PublicBindings = { DB: D1Database; INTAKE_URL?: string };
export default async function Page() {
  const { DB, INTAKE_URL } = env as unknown as PublicBindings;
  // Render persisted content on the first paint. Do not embed drafts or owner data.
  const initial: Snapshot | null = await published(DB).catch(() => null);
  if (!initial)
    return (
      <main className="chapter">
        <h1>Portfolio temporarily unavailable</h1>
        <p>Please try again shortly.</p>
        <a className="pill" href="/">
          Reload portfolio
        </a>
      </main>
    );
  const intake = INTAKE_URL?.startsWith("https://") ? INTAKE_URL : "";
  return <Portfolio initial={initial} intake={intake} />;
}
