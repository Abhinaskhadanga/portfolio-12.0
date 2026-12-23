"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  Award,
  BookOpen,
  BriefcaseBusiness,
  GraduationCap,
  Medal,
  FolderCode,
  Newspaper,
  Trophy,
  Link2,
} from "lucide-react";
import { dateLabel } from "./parse.mjs";
const icons = {
  Award: Trophy,
  Certification: Award,
  Course: BookOpen,
  Project: FolderCode,
  Experience: BriefcaseBusiness,
  Education: GraduationCap,
  Publication: Newspaper,
  Other: Medal,
};
export const kinds = Object.keys(icons);
export type Entry = {
  title: string;
  organization: string;
  when: string;
  kind: string;
  detail: string;
  tags: string[];
  link: string;
};
export type Item = Entry & { id: string };
export type Settings = typeof import("../content/defaults.json");
export type Snapshot = { entries: Item[]; settings: Settings };
const Feed = createContext<(Snapshot & { intake: string }) | null>(null);
export const useFeed = () => {
  const state = useContext(Feed);
  if (!state) throw Error("Published content is missing.");
  return state;
};
export function Published({
  children,
  initial,
  intake,
}: {
  children: ReactNode;
  initial: Snapshot;
  intake: string;
}) {
  const [data, setData] = useState(initial);
  useEffect(() => {
    let current: AbortController | undefined;
    async function refresh() {
      if (document.hidden) return;
      current?.abort();
      current = new AbortController();
      try {
        const r = await fetch("/api/public/achievements", { cache: "no-store", signal: current.signal });
        if (r.ok) {
          const snapshot = await r.json<Snapshot>();
          if (snapshot.settings) setData(snapshot);
        }
      } catch {}
    }
    const ch = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("portfolio-reload") : null;
    if (ch) ch.onmessage = refresh;
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    refresh();
    return () => {
      current?.abort();
      ch?.close();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  useEffect(() => {
    const { profile, projects, experience } = data.settings;
    try {
      localStorage.setItem(
        "portfolio-offline",
        JSON.stringify({
          profile: { name: profile.name, email: profile.email, bio: profile.bio },
          projects: projects.map((p) => p.title),
          experience: experience.map((e) => e.company + " · " + e.role),
        }),
      );
    } catch {}
  }, [data.settings]);
  return <Feed.Provider value={{ ...data, intake }}>{children}</Feed.Provider>;
}
export function notify() {
  if (typeof BroadcastChannel !== "undefined") {
    const ch = new BroadcastChannel("portfolio-reload");
    ch.postMessage("refresh");
    ch.close();
  }
}
export function AchievementCard({ entry: e }: { entry: Entry }) {
  const Icon = icons[e.kind as keyof typeof icons] || Medal;
  return (
    <article className="achievement">
      <span className="medal">
        <Icon aria-hidden size={24} strokeWidth={1.5} />
      </span>
      <div>
        <div className="ach-meta">
          {e.kind}
          {e.when && (
            <>
              {" "}
              <span>·</span> <time dateTime={e.when}>{dateLabel(e.when)}</time>
            </>
          )}
        </div>
        <h3>{e.title || "Untitled achievement"}</h3>
        {e.organization && <strong>{e.organization}</strong>}
        {e.detail && <p>{e.detail}</p>}
        {!!e.tags.length && (
          <div className="tags">
            {e.tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        )}
        {/^https:\/\//i.test(e.link) && (
          <a className="evidence" href={e.link} target="_blank" rel="noopener noreferrer">
            <Link2 size={16} />
            View evidence
          </a>
        )}
      </div>
    </article>
  );
}
export function Achievements() {
  const { entries, settings } = useFeed();
  const [filter, setFilter] = useState("All");
  const seen = ["All", ...new Set(entries.map((e) => e.kind))];
  const active = seen.includes(filter) ? filter : "All";
  useEffect(() => {
    const reset = () => setFilter("All");
    window.addEventListener("portfolio:reset-filters", reset);
    return () => window.removeEventListener("portfolio:reset-filters", reset);
  }, []);
  useEffect(() => {
    if (entries.length && /^#achievement(s|-[\w-]+)$/.test(location.hash))
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [!!entries.length]);
  return (
    <div id="achievements">
      {settings?.announcement && <p className="announced">{settings.announcement}</p>}
      <section className="updates" aria-labelledby="ach-title">
        <p className="label">
          {entries.length
            ? "Recent highlights · " + String(entries.length).padStart(2, "0")
            : "Professional milestones"}
        </p>
        <h2 id="ach-title">
          Achievements<i>.</i>
        </h2>
        {seen.length > 2 && (
          <div className="tabs">
            {seen.map((k) => (
              <button key={k} aria-pressed={active === k} onClick={() => setFilter(k)}>
                {k}
              </button>
            ))}
          </div>
        )}
        <div className="ach-list">
          {entries
            .filter((e) => active === "All" || active === e.kind)
            .map((e) => (
              <div key={e.id} id={"achievement-" + e.id}>
                <AchievementCard entry={e} />
              </div>
            ))}
        </div>
        {!entries.length && (
          <div className="milestones">
            {[
              ["certifications", settings.credentials.length, "Credentials"],
              ["projects", settings.projects.length, "Selected projects"],
              ["experience", settings.experience.length, "Work experiences"],
            ].map(([target, count, label]) => (
              <a key={target} href={"#" + target}>
                <strong>{String(count).padStart(2, "0")}</strong>
                {label}
                <span aria-hidden>↗</span>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
export function Availability() {
  const note = useFeed().settings?.availability;
  return note ? <p>{note}</p> : null;
}
