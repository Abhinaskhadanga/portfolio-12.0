import { z } from "zod";
import defaults from "../content/defaults.json" with { type: "json" };

const required = (max) => z.string().trim().min(1).max(max);
const text = (max) => z.string().trim().max(max);
const id = required(64).regex(/^[\w-]+$/);
export const https = text(800).refine((value) => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return (
      /^https:\/\//i.test(value) &&
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !/[\s\\]/.test(value)
    );
  } catch {
    return false;
  }
}, "Use an HTTPS link without credentials.");
const asset = z.union([
  https.refine(Boolean),
  z.string().regex(/^\/(?:credentials\/)?[\w-]+\.(?:pdf|webp|png|jpg|jpeg|avif)$/i),
]);
const list = (item, max = 60) => z.array(item).max(max);
const unique = (items) => new Set(items.map((item) => item.id)).size === items.length;
const strings = (size, limit) => list(required(size), limit);
const profile = z
  .object({
    name: required(90),
    role: required(200),
    tagline: required(400),
    location: required(160),
    bio: required(3000),
    about: text(6000),
    contact: text(600),
    email: required(200)
      .email()
      .regex(/^[^?&#%]+$/),
    phone: text(30).regex(/^[+0-9() .-]*$/),
    github: https,
    linkedin: https,
    avatar: asset,
    resume: asset,
  })
  .strict();
const project = z
  .object({
    id,
    title: required(180),
    type: required(90),
    description: required(3000),
    tags: strings(60, 24),
    github: https,
    demo: https,
    goal: text(1000),
    focus: text(1000),
    architecture: text(2000),
    features: strings(500, 20),
    steps: list(z.object({ title: required(80), detail: required(600) }).strict(), 12),
  })
  .strict();
export const settingsSchema = z
  .object({
    profile,
    projects: list(project).refine(unique),
    experience: list(
      z
        .object({
          role: required(160),
          company: required(200),
          date: required(90),
          description: required(3000),
        })
        .strict(),
    ),
    education: list(
      z
        .object({
          level: required(100),
          degree: required(180),
          school: required(240),
          years: required(90),
          resultLabel: required(100),
          result: required(120),
        })
        .strict(),
    ),
    skills: list(z.object({ category: required(100), items: strings(80, 80).min(1) }).strict()),
    credentials: list(
      z
        .object({
          id,
          title: required(200),
          issued: required(60),
          expires: text(60),
          url: https,
          kind: z.enum(["Certification", "Course completion", "Participation"]),
          desc: required(1000),
          pdf: asset,
          image: asset,
        })
        .strict(),
    ).refine(unique),
    training: z
      .object({ label: required(100), title: required(200), description: required(2000) })
      .strict(),
    announcement: text(350),
    availability: text(180),
    posts: list(
      z.object({ id: required(60), title: required(160), body: required(5000) }).strict(),
      30,
    ).refine(unique),
  })
  .strict();

// Old installations only have announcement, availability and posts.
// Read them without a destructive backfill. Empty lists are intentional.
export async function loadPage(db) {
  const row = await db.prepare("SELECT content FROM portfolio_settings WHERE name='page'").first();
  const { revision = 0, ...stored } = row ? JSON.parse(row.content) : {};
  return { revision, settings: settingsSchema.parse({ ...defaults, ...stored }) };
}
export async function published(db) {
  const { results } = await db
    .prepare(
      "SELECT id,published FROM achievements WHERE published IS NOT NULL ORDER BY updated_at DESC",
    )
    .all();
  const entries = results
    .map((r) => ({ id: r.id, ...JSON.parse(r.published) }))
    .sort((a, b) => b.when.localeCompare(a.when));
  return { entries, settings: (await loadPage(db)).settings };
}
export async function savePage(db, revision, settings) {
  // Compare and update in one statement so an older editor tab cannot win.
  const content = JSON.stringify({ ...settings, revision: revision + 1 });
  const result =
    revision === 0
      ? await db
          .prepare(
            `INSERT INTO portfolio_settings(name,content) VALUES ('page',?)
    ON CONFLICT(name) DO UPDATE SET content=excluded.content
    WHERE COALESCE(json_extract(content,'$.revision'),0)=0 RETURNING name`,
          )
          .bind(content)
          .first()
      : await db
          .prepare(
            `UPDATE portfolio_settings SET content=? WHERE name='page'
    AND json_extract(content,'$.revision')=? RETURNING name`,
          )
          .bind(content, revision)
          .first();
  return Boolean(result);
}
