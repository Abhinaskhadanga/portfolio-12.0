"use client";
import { useState, useEffect } from "react";
import { ChevronDown, Plus, Save, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { api } from "./adminApi";
import { notify, type Settings } from "./Entries";

type Mail = { id: string; name: string; email: string; slot: string; note: string };
type Page = { settings: Settings; revision: number; requests: Mail[]; visits: number };
type Collection = "projects" | "experience" | "education" | "skills" | "credentials" | "posts";
type Section = Collection | "profile" | "updates" | "training" | "requests";
const sections: Record<Section, string> = {
  profile: "Profile",
  projects: "Projects",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  credentials: "Credentials",
  training: "DevOps training",
  posts: "Blog posts",
  updates: "Announcements",
  requests: "Requests & visits",
};
const singular: Record<Collection, string> = {
  projects: "project",
  experience: "role",
  education: "qualification",
  skills: "skill group",
  credentials: "credential",
  posts: "post",
};
const labels: Record<string, string> = {
  name: "Name",
  role: "Role",
  tagline: "Tagline",
  avatar: "Avatar / image URL",
  location: "Location",
  email: "Contact email",
  phone: "Phone (optional)",
  linkedin: "LinkedIn URL",
  github: "GitHub URL",
  resume: "Résumé URL",
  bio: "Bio",
  about: "About paragraphs",
  contact: "Contact invitation",
  title: "Title",
  type: "Category",
  description: "Description",
  tags: "Technologies",
  demo: "Demo URL",
  goal: "Purpose",
  focus: "Engineering focus",
  architecture: "Architecture",
  features: "Implemented capabilities",
  steps: "Walkthrough steps",
  company: "Company",
  date: "Dates",
  level: "Study level",
  degree: "Degree or programme",
  school: "School",
  years: "Years",
  resultLabel: "Result label",
  result: "Result",
  category: "Category",
  items: "Skills",
  issued: "Issue date",
  expires: "Expiry date",
  url: "Issuer URL",
  kind: "Credential type",
  desc: "Description",
  pdf: "PDF URL",
  image: "Image URL",
  label: "Label",
  body: "Post content",
  announcement: "Announcement",
  availability: "Availability",
};
const longFields = new Set([
  "tagline",
  "bio",
  "about",
  "contact",
  "description",
  "architecture",
  "focus",
  "goal",
  "features",
  "steps",
  "desc",
  "body",
  "announcement",
]);
const limits: Record<string, number> = {
  name: 90,
  email: 200,
  phone: 30,
  tagline: 400,
  location: 160,
  bio: 3000,
  about: 6000,
  contact: 600,
  description: 3000,
  body: 5000,
  announcement: 350,
  availability: 180,
};
const lists = ["tags", "items", "features", "steps"];
type Item = Record<string, string | string[] | { title: string; detail: string }[]>;
function createItem(k: Collection): Item {
  const id = crypto.randomUUID();
  switch (k) {
    case "projects":
      return {
        id,
        title: "",
        type: "",
        description: "",
        tags: [],
        demo: "",
        github: "",
        goal: "",
        focus: "",
        architecture: "",
        features: [],
        steps: [],
      };
    case "experience":
      return { role: "", company: "", date: "", description: "" };
    case "education":
      return { level: "", degree: "", school: "", years: "", resultLabel: "", result: "" };
    case "skills":
      return { category: "", items: [] };
    case "credentials":
      return {
        id,
        title: "",
        kind: "Certification",
        desc: "",
        issued: "",
        expires: "",
        image: "",
        pdf: "",
        url: "",
      };
    case "posts":
      return { id, title: "", body: "" };
  }
}
function display(value: Item[string], key: string) {
  if (typeof value === "string") return value;
  return value
    .map((v) => (typeof v === "string" ? v : v.detail ? v.title + " | " + v.detail : v.title))
    .join(key === "tags" || key === "items" ? ", " : "\n");
}
// Keep unfinished delimiters in the form while typing. Normalize arrays once on publish.
function normalize(data: Settings): Settings {
  const split = (items: string[]) => Array.from(new Set(items.map((s) => s.trim()).filter(Boolean)));
  return {
    ...data,
    projects: data.projects.map((p) => ({
      ...p,
      tags: split(p.tags),
      features: split(p.features),
      steps: p.steps.filter((s) => s.title || s.detail),
    })),
    skills: data.skills.map((g) => ({ ...g, items: split(g.items) })),
  };
}
function Fields({ item, onChange }: { item: Item; onChange: (item: Item) => void }) {
  return (
    <div className="fields">
      {Object.entries(item)
        .filter(([key]) => key !== "id")
        .map(([key, value]) => {
          const isList = lists.includes(key),
            large = longFields.has(key);
          const change = (v: string) => {
            const next =
              key === "steps"
                ? v.split("\n").map((line) => {
                    const sep = line.indexOf(" | ");
                    return sep < 0 || sep === line.length - 3
                      ? { title: line, detail: "" }
                      : { title: line.slice(0, sep), detail: line.slice(sep + 3) };
                  })
                : isList
                  ? v.split(key === "features" ? "\n" : ",")
                  : v;
            onChange({ ...item, [key]: next });
          };
          const props = {
            "aria-label": labels[key] || key,
            value: display(value, key),
            maxLength: limits[key] ?? (isList ? 10000 : large ? 2000 : 800),
            onChange: (
              e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
            ) => change(e.target.value),
          };
          return (
            <label className={large || isList ? "wide" : ""} key={key}>
              {labels[key] || key}
              {key === "kind" ? (
                <select {...props}>
                  {["Certification", "Course completion", "Participation"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              ) : large ? (
                <textarea
                  {...props}
                  rows={["body", "about", "description", "bio"].includes(key) ? 5 : 3}
                />
              ) : (
                <input {...props} type={key === "email" ? "email" : key === "phone" ? "tel" : "text"} />
              )}
              {isList && (
                <small>
                  {key === "steps"
                    ? "One per line. Use Title | Detail, with spaces around the bar."
                    : key === "features"
                      ? "One capability per line."
                      : "Separate with commas."}
                </small>
              )}
            </label>
          );
        })}
    </div>
  );
}
export default function PortfolioEditor() {
  const [page, setPage] = useState<Page>(),
    [section, select] = useState<Section>("profile");
  const [dirty, mark] = useState(false),
    [busy, setBusy] = useState(false),
    [message, say] = useState(""),
    [error, fail] = useState("");
  const [expanded, expand] = useState(-1);
  useEffect(() => {
    api("portfolio")
      .then(setPage)
      .catch((e) => fail(e.message));
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  if (!page) return <p role="status">{error || "Loading portfolio…"}</p>;
  const { settings, revision, visits, requests } = page;
  const k = section as Collection;
  const items: Item[] = Array.isArray(settings[k]) ? settings[k] : [];
  function edit(patch: Partial<Settings>) {
    mark(true);
    say("");
    fail("");
    setPage({ ...page!, settings: { ...settings, ...patch } });
  }
  function reorder(index: number, change: number) {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(index + change, 0, item);
    edit({ [k]: next });
    expand(index + change);
  }
  async function save(id?: string) {
    if (busy || !page) return;
    if (id && !confirm("Remove this interview request permanently?")) return;
    setBusy(true);
    fail("");
    say("");
    try {
      if (id) {
        await api("portfolio", { action: "dismiss", id });
        setPage({ ...page, requests: requests.filter((r) => r.id !== id) });
        say("Request removed.");
      } else {
        const saved = await api("portfolio", { settings: normalize(settings), revision });
        setPage({ ...page, settings: saved.settings, revision: saved.revision });
        mark(false);
        notify();
        say("Portfolio published. Preview Public View shows the saved version.");
      }
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="desk-grid">
      <aside className="catalog section-picker">
        <h2>Portfolio</h2>
        {(Object.keys(sections) as Section[]).map((t) => (
          <button
            key={t}
            aria-pressed={section === t}
            onClick={() => {
              select(t);
              expand(-1);
              say("");
            }}
          >
            {sections[t]}
            <span>
              {Array.isArray(settings[t as Collection])
                ? settings[t as Collection].length
                : t === "requests"
                  ? requests.length
                  : ""}
            </span>
          </button>
        ))}
      </aside>
      <div className="editor">
        <div className="edit-heading">
          <h2>{sections[section]}</h2>
          <button className="gold" disabled={!dirty || busy} onClick={() => save()}>
            <Save />
            {busy ? "Saving…" : "Save & publish"}
          </button>
        </div>
        <p className="help">
          Changes across all portfolio sections publish together. Use HTTPS links or keep the bundled
          file paths.
        </p>
        {(error || message) && <p role={error ? "alert" : "status"}>{error || message}</p>}
        <fieldset disabled={busy}>
          {section === "profile" && (
            <Fields
              item={settings.profile}
              onChange={(profile) => edit({ profile: profile as Settings["profile"] })}
            />
          )}
          {section === "training" && (
            <Fields
              item={settings.training}
              onChange={(training) => edit({ training: training as Settings["training"] })}
            />
          )}
          {section === "updates" && (
            <Fields
              item={{ announcement: settings.announcement, availability: settings.availability }}
              onChange={(item) =>
                edit({
                  announcement: String(item.announcement),
                  availability: String(item.availability),
                })
              }
            />
          )}
          {section === "requests" && (
            <>
              <p>
                Opt-in visits · <strong>{visits}</strong>
              </p>
              {!requests.length && <p>No pending interview requests.</p>}
              {requests.map((r) => (
                <article key={r.id} className="request">
                  <strong>{r.name}</strong>
                  <p>{r.email}</p>
                  <p>{r.slot}</p>
                  <p>{r.note}</p>
                  <button onClick={() => save(r.id)}>Remove request</button>
                </article>
              ))}
            </>
          )}
          {Array.isArray(settings[k]) && (
            <>
              <button
                disabled={items.length >= (k === "posts" ? 30 : 60)}
                onClick={() => {
                  edit({ [k]: [createItem(k), ...items] });
                  expand(0);
                }}
              >
                <Plus />
                Add {singular[k]}
              </button>
              {items.map((item, i) => {
                const name = String(
                  item.title || item.role || item.degree || item.category || "New " + singular[k],
                );
                return (
                  <div className="portfolio-row" key={String(item.id || i)}>
                    <button
                      className="row-heading"
                      aria-expanded={expanded === i}
                      onClick={() => expand(expanded === i ? -1 : i)}
                    >
                      <span>{name}</span>
                      <ChevronDown />
                    </button>
                    {expanded === i && (
                      <>
                        <Fields
                          item={item}
                          onChange={(updated) =>
                            edit({ [k]: items.map((old, j) => (i === j ? updated : old)) })
                          }
                        />
                        <div className="extra-actions">
                          <button aria-label="Move up" disabled={!i} onClick={() => reorder(i, -1)}>
                            <ArrowUp />
                          </button>
                          <button
                            aria-label="Move down"
                            disabled={i === items.length - 1}
                            onClick={() => reorder(i, 1)}
                          >
                            <ArrowDown />
                          </button>
                          <button
                            className="danger"
                            onClick={() => {
                              if (confirm("Remove “" + name + "” from the next publication?")) {
                                edit({ [k]: items.filter((_, j) => i !== j) });
                                expand(-1);
                              }
                            }}
                          >
                            <Trash2 />
                            Delete {singular[k]}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </fieldset>
        {dirty && (
          <div className="edit-cta">
            <button
              onClick={() => {
                if (confirm("Discard all unpublished portfolio changes?")) {
                  setPage(undefined);
                  mark(false);
                  fail("");
                  api("portfolio")
                    .then(setPage)
                    .catch((e) => fail(e.message));
                }
              }}
              disabled={busy}
            >
              Discard changes
            </button>
            <button className="gold" disabled={busy} onClick={() => save()}>
              <Save />
              Publish all changes
            </button>
          </div>
        )}
        {error && dirty && <p role="alert">{error}</p>}
      </div>
    </div>
  );
}
