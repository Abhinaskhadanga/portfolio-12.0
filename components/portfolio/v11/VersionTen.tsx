import { useFeed } from "../../Entries";
import { Button } from "@/components/portfolio/Button";
import { useEffect, useState, useRef } from "react";
import { lazy, Suspense } from "react";
import { QRCodeSVG } from "qrcode.react";

import { matchSkills } from "./match";

const LazyLab = lazy(() => import("./EngineeringLab"));
const EngineeringLab = () => (
  <Suspense fallback={<p>Loading lab…</p>}>
    <LazyLab />
  </Suspense>
);
const themes = ["Cinematic", "Light", "Cyberpunk", "Recruiter"];
export function Appearance({ less }: { less: boolean }) {
  const [theme, setTheme] = useState("Cinematic");
  useEffect(() => {
    const t = localStorage.getItem("portfolio-theme");
    if (t && themes.includes(t)) {
      setTheme(t);
      document.documentElement.dataset.theme = t.toLowerCase();
    }
  }, []);
  return (
    <div className="v10-theme">
      <label>
        Appearance{" "}
        <select
          value={theme}
          onChange={(e) => {
            const t = e.target.value;
            setTheme(t);
            localStorage.setItem("portfolio-theme", t);
            document.documentElement.dataset.theme = t.toLowerCase();
          }}
        >
          {themes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
const nodes: [string, string][] = [
  ["Java", "Backend"],
  ["React.js", "Frontend"],
  ["SAP ABAP", "Enterprise"],
  ["SAP Fiori", "Enterprise"],
  ["Python", "Data"],
  ["Docker", "Cloud"],
  ["Kubernetes", "Cloud"],
  ["SQL", "Data"],
];
export function SkillUniverse() {
  const {
    settings: { projects, profile },
  } = useFeed();
  const [active, setActive] = useState(0),
    [angle, setAngle] = useState(0),
    [auto, setAuto] = useState(false);
  useEffect(() => {
    if (!auto) return;
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset["less"] === "true"
    ) {
      setAuto(false);
      return;
    }
    const t = setInterval(() => {
      if (document.documentElement.dataset["less"] === "true") {
        setAuto(false);
        return;
      }
      if (!document.hidden) setAngle((a) => (a + 2) % 360);
    }, 100);
    return () => clearInterval(t);
  }, [auto]);
  const s = nodes[active]?.[0] ?? "Java";
  const projected = nodes.map((_, i) => {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / nodes.length),
      theta = i * Math.PI * (3 - Math.sqrt(5)),
      x = Math.sin(phi) * Math.cos(theta),
      y = Math.cos(phi),
      z = Math.sin(phi) * Math.sin(theta),
      a = (angle * Math.PI) / 180,
      rx = x * Math.cos(a) + z * Math.sin(a),
      rz = -x * Math.sin(a) + z * Math.cos(a),
      perspective = 3 / (3 - rz);
    return { x: 170 + rx * 108 * perspective, y: 115 + y * 77 * perspective, z: rz, perspective };
  });
  return (
    <div className="v10-card">
      <p className="label">Skill universe / 3D projection</p>
      <h3>Connected capabilities.</h3>
      <div className="v10-universe" aria-label="Interactive projected 3D skill graph">
        <svg viewBox="0 0 340 230" aria-hidden="true">
          {nodes.map((_, i) => {
            const p = projected[i];
            if (!p) return null;
            return (
              <line key={i} x1="170" y1="115" x2={p.x} y2={p.y} stroke="currentColor" opacity=".2" />
            );
          })}
          <circle cx="170" cy="115" r="24" stroke="currentColor" fill="none" />
          <text x="170" y="119" textAnchor="middle" fill="currentColor" fontSize="10">
            {profile.name
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")}
          </text>
        </svg>
        {nodes.map(([n], i) => {
          const p = projected[i];
          if (!p) return null;
          return (
            <Button
              variant="ghost"
              key={n}
              aria-pressed={active === i}
              style={{
                left: `${(p.x / 340) * 100}%`,
                top: `${(p.y / 230) * 100}%`,
                transform: `translate(-50%,-50%) scale(${Math.max(1, Math.min(1.15, p.perspective))})`,
                zIndex: Math.round((p.z + 1) * 10),
              }}
              onClick={() => setActive(i)}
            >
              {n}
            </Button>
          );
        })}
      </div>
      <label>
        Rotate view: {angle}°
        <input
          type="range"
          min="0"
          max="360"
          value={angle}
          onChange={(e) => {
            setAuto(false);
            setAngle(+e.target.value);
          }}
        />
      </label>
      <Button variant="ghost" className="pill" aria-pressed={auto} onClick={() => setAuto((a) => !a)}>
        {auto ? "Pause rotation" : "Rotate automatically"}
      </Button>
      <h4>
        {s} · {nodes[active]?.[1]}
      </h4>
      <p>
        {projects
          .filter((p) => p.tags.includes(s))
          .map((p) => p.title)
          .join(" · ") || "Explore the associated skill categories and credentials."}
      </p>
      <a className="link" href={s.startsWith("SAP") ? "#certifications" : "#skills"}>
        View supporting information
      </a>
      <div className="tags">
        {nodes.map(([n], i) => (
          <Button variant="ghost" key={n} aria-pressed={i === active} onClick={() => setActive(i)}>
            {n}
          </Button>
        ))}
      </div>
    </div>
  );
}
export function Terminal() {
  const {
    settings: { profile, skills, projects, experience, education, credentials },
  } = useFeed();
  const [input, setInput] = useState(""),
    [log, setLog] = useState([
      [
        "help",
        "about · skills · projects · experience · certifications · education · achievements · contact · resume · clear",
      ],
    ]);
  const { entries } = useFeed();
  function run(c: string) {
    c = c.trim().toLowerCase();
    if (!c) return;
    const commands: Record<string, string> = {
      help: "about · skills · projects · experience · certifications · education · achievements · contact · resume · clear",
      about: profile.bio,
      skills: skills.map((g) => g.category + ": " + g.items.join(", ")).join("\n"),
      projects: projects.map((p) => p.title).join("\n"),
      experience: experience.map((e) => e.company + " — " + e.role).join("\n"),
      certifications: credentials.map((c) => c.title).join("\n"),
      education: education.map((e) => e.degree + " — " + e.years + " · " + e.result).join("\n"),
      achievements: entries.map((e) => e.title).join("\n") || "No published updates yet.",
      contact: profile.email,
      resume: "Download the résumé using the link below.",
    };
    setLog((old) =>
      c === "clear"
        ? []
        : [
            ...old.slice(-19),
            [c, Object.hasOwn(commands, c) ? (commands[c] ?? "") : "Unknown command. Type help."],
          ],
    );
    setInput("");
  }
  return (
    <div className="v10-card v10-terminal">
      <p className="label">Developer terminal / safe command explorer</p>
      <h3>visitor@{profile.name.split(" ")[0].toLowerCase()}:~</h3>
      <div className="v10-terminal-log" aria-live="polite">
        {log.map(([c, o], i) => (
          <div key={i}>
            <strong>$ {c}</strong>
            <pre>{o}</pre>
          </div>
        ))}
      </div>
      <form
        className="v10-inline"
        onSubmit={(e) => {
          e.preventDefault();
          run(input);
        }}
      >
        <input
          aria-label="Portfolio command"
          placeholder="Type help"
          maxLength={80}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <Button variant="ghost" className="pill">
          Run
        </Button>
      </form>
      <div className="tags">
        {["skills", "projects", "education", "clear"].map((c) => (
          <Button variant="ghost" key={c} onClick={() => run(c)}>
            {c}
          </Button>
        ))}
      </div>
      <a className="link" href={profile.resume} download>
        Download résumé
      </a>
      <p>Portfolio commands only; no shell or arbitrary code execution.</p>
    </div>
  );
}
export function JobMatch() {
  const {
    settings: { skills, projects },
  } = useFeed();
  const [text, setText] = useState(""),
    [result, setResult] = useState<ReturnType<typeof matchSkills> | null>(null),
    [ai, setAI] = useState(""),
    [busy, setBusy] = useState(false),
    [consent, setConsent] = useState(false);
  async function analyze() {
    const desc = text.trim();
    if (!desc) return;
    setResult(matchSkills(desc, skills, projects));
    setAI("Compared with documented skills and project evidence.");
  }
  return (
    <div className="v10-card">
      <p className="label">Recruiter toolkit / evidence matching</p>
      <h3>Compare a job description.</h3>
      <textarea
        aria-label="Job description"
        rows={5}
        maxLength={8000}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste a public job description…"
      />
      <p>Your job description stays on this device.</p>
      <Button variant="ghost" className="pill primary" onClick={analyze} disabled={busy || !text.trim()}>
        {busy ? "Analyzing…" : "Compare requirements"}
      </Button>
      {result && (
        <div aria-live="polite">
          <h4>{result.matched.length} documented skill terms matched</h4>
          <div className="tags">
            {result.matched.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
          {!result.matched.length && <p>No direct keyword matches. This is not a hiring assessment.</p>}
          {result.evidence.map((e) => (
            <p key={e.title}>
              <strong>{e.title}</strong> · {e.skills.join(", ")}
            </p>
          ))}
          <p className="v10-pre">{ai}</p>
          <small>
            Not an ATS score or evidence of proficiency; unmatched requirements may still be known.
          </small>
        </div>
      )}
    </div>
  );
}
export function LabLauncher() {
  const [open, setOpen] = useState(false);
  return (
    <div className="v10-stack" id="engineering-lab">
      {open ? (
        <EngineeringLab />
      ) : (
        <div className="v10-card">
          <p className="label">Hands-on engineering</p>
          <h3>Open the interactive lab.</h3>
          <p>Explore regression, clustering, a RAP mock-up and project milestone workflows.</p>
          <Button variant="ghost" className="pill primary" onClick={() => setOpen(true)}>
            Launch lab
          </Button>
        </div>
      )}
    </div>
  );
}
export function GitHubActivity() {
  const {
    settings: { profile },
  } = useFeed();
  const [data, setData] = useState<{
      repositories: number;
      followers: number;
      recent: {
        name: string;
        url: string;
        language: string | null;
        stars: number;
        updated: string;
      }[];
    } | null>(null),
    [status, setStatus] = useState("Load live public data on demand."),
    [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true);
    setStatus("Loading…");
    try {
      const r = await fetch("/api/public/github");
      const d = await r.json<any>();
      if (!r.ok) throw Error(d.error);
      setData(d);
      setStatus("Public GitHub data · cached up to 10 minutes.");
    } catch {
      setStatus("GitHub unavailable. Visit the profile directly.");
    } finally {
      setBusy(false);
    }
  }
  if (!profile.github) return <p>No GitHub profile listed.</p>;
  return (
    <div className="v10-card">
      <p className="label">GitHub / live public data</p>
      <h3>Developer activity.</h3>
      <Button variant="ghost" className="pill" disabled={busy} onClick={load}>
        Load / refresh repositories ↻
      </Button>
      <p role="status">{status}</p>
      {data && (
        <>
          <p>
            <strong>{data.repositories}</strong> public repositories · <strong>{data.followers}</strong>{" "}
            followers
          </p>
          <div className="v10-repos">
            {data.recent.map((r) => (
              <a key={r.name} href={r.url} target="_blank" rel="noreferrer">
                <strong>{r.name}</strong>
                <small>
                  {r.language || "Language not specified"} · ★ {r.stars} · Updated{" "}
                  {r.updated?.slice(0, 10)}
                </small>
              </a>
            ))}
          </div>
        </>
      )}
      <a className="link" href={profile.github}>
        GitHub profile
      </a>
    </div>
  );
}
export function Timeline() {
  const ref = useRef<HTMLOListElement | null>(null);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.1 },
    );
    ref.current?.querySelectorAll("li").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div className="v10-card">
      <p className="label">Career timeline</p>
      <h3>Progress in chapters.</h3>
      <ol className="v10-timeline" ref={ref}>
        {[
          ["2022", "B.Tech journey begins"],
          ["2024", "IBM SkillBuild data analytics"],
          ["2025", "DRDO ITR computer vision internship"],
          ["2026", "Engineering graduation and SAP professional credentials"],
        ].map(([y, t]) => (
          <li key={y}>
            <strong>{y}</strong>
            <span>{t}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
export function Blog() {
  const data = { posts: useFeed().settings.posts };
  return (
    <div className="v10-card" id="technical-blog">
      <p className="label">Technical blog / learning notes</p>
      <h3>Ideas worth documenting.</h3>
      {data.posts.map((p) => (
        <details key={p.id}>
          <summary>{p.title}</summary>
          <p className="v10-pre">{p.body}</p>
        </details>
      ))}
    </div>
  );
}
export function BusinessCard() {
  const {
    settings: { profile },
  } = useFeed();
  const [status, setStatus] = useState("");
  // Generate the downloadable vCard and a compact scannable version. No external QR service.
  const escape = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
  const names = profile.name.split(/\s+/);
  const card =
    [
      "BEGIN:VCARD",
      "VERSION:3.0",
      "FN:" + escape(profile.name),
      "N:" + escape(names.slice(1).join(" ")) + ";" + escape(names[0]) + ";;;",
      "TITLE:" + escape(profile.role),
      "EMAIL:" + escape(profile.email),
      profile.phone && "TEL:" + escape(profile.phone),
      profile.github && "URL:" + escape(profile.github),
      profile.linkedin && "URL:" + escape(profile.linkedin),
      "END:VCARD",
      "",
    ]
      .filter(Boolean)
      .join("\r\n") + "\r\n";
  const compact = card
    .split("\r\n")
    .filter((line) => !line.startsWith("URL:") && !line.startsWith("TITLE:"))
    .join("\r\n");
  return (
    <div className="v10-card">
      <p className="label">Digital business card</p>
      <div className="v10-business">
        <QRCodeSVG
          value={compact}
          size={192}
          marginSize={4}
          title={"Scan to save " + profile.name + "’s contact details"}
        />
        <div>
          <h3>{profile.name}</h3>
          <p>{profile.role}</p>
          <a
            className="pill"
            href={"data:text/vcard;charset=utf-8," + encodeURIComponent(card)}
            download="contact.vcf"
          >
            Save contact
          </a>{" "}
          <Button
            variant="ghost"
            className="pill"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.origin);
                setStatus("Portfolio link copied.");
              } catch {
                setStatus("Clipboard unavailable.");
              }
            }}
          >
            Copy portfolio link
          </Button>
          <p role="status">{status}</p>
          <small>Scan to import public contact details.</small>
        </div>
      </div>
    </div>
  );
}
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}
export function PWA() {
  const [event, setEvent] = useState<InstallPromptEvent | null>(null),
    [status, setStatus] = useState("");
  useEffect(() => {
    if (import.meta.env.PROD && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => setStatus("Offline contact page available after setup."))
        .catch(() => setStatus("Offline setup unavailable."));
    const handler = (e: Event) => {
      if (!("prompt" in e) || typeof e.prompt !== "function") return;
      e.preventDefault();
      setEvent(e as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  return (
    <div className="v10-pwa">
      <Button
        variant="ghost"
        className="pill"
        onClick={async () => {
          if (event) {
            await event.prompt();
            setEvent(null);
          } else setStatus("Use your browser menu to install or add to home screen.");
        }}
      >
        Install portfolio
      </Button>
      <small role="status">{status}</small>
    </div>
  );
}
