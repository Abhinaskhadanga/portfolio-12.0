import { useFeed } from "../../Entries";
import {
  SkillUniverse,
  Terminal,
  LabLauncher,
  JobMatch,
  GitHubActivity,
  Timeline,
  Blog,
} from "./VersionTen";
import { Button } from "@/components/portfolio/Button";
import { useEffect, useState, useRef } from "react";
import type { ComponentType } from "react";
import type { EvidenceRecord } from "./twin";
type TwinAnswer = { mode: string; answer: string; sources: EvidenceRecord[] };
type AppointmentForm = {
  name: string;
  email: string;
  slot: string;
  note: string;
  consent: boolean;
};
import { JourneyGlobe } from "./JourneyGlobe";
import { BrowserCodeLab } from "./BrowserCodeLab";

import { evidence } from "./evidence";
import { retrieve, resumeText, gradientFit, pca2, svm, forest } from "./twin";
import { samplePoints } from "./labMath";
import { matchSkills } from "./match";
const download = (name: string, text: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
function Twin() {
  const [q, setQ] = useState(""),
    [answer, setAnswer] = useState<TwinAnswer | null>(null),
    [busy, setBusy] = useState(false),
    [ai, setAi] = useState(false);
  const { entries, settings } = useFeed();
  async function run() {
    const sources = retrieve(q, [
      ...evidence(settings),
      ...entries.map((e) => ({
        id: e.id,
        title: e.title,
        text: [e.kind, e.organization, e.when, e.detail, ...e.tags].join(" "),
        url: "#achievement-" + e.id,
      })),
    ]);
    const local = {
      mode: "Local evidence lookup",
      answer: sources.length
        ? sources.map((s, i) => `[${i + 1}] ${s.title}: ${s.text}`).join("\n\n")
        : "No matching evidence found.",
      sources,
    };
    setAnswer(local);
  }
  return (
    <>
      <h3>Ask the evidence-based digital twin.</h3>
      <p>
        Ask a question to find matching passages from the portfolio, with links to the original evidence.
      </p>
      <textarea
        aria-label="Ask a professional question"
        value={q}
        maxLength={3000}
        rows={3}
        onChange={(e) => setQ(e.target.value)}
        placeholder="What experience does he have with SAP RAP?"
      />
      <Button variant="ghost" className="pill primary" disabled={busy || !q.trim()} onClick={run}>
        {busy ? "Generating…" : "Find evidence"}
      </Button>
      {answer && (
        <div aria-live="polite">
          <p className="label">{answer.mode}</p>
          <pre>{answer.answer}</pre>
          <h4>Retrieved sources</h4>
          {answer.sources.map((s, i) => (
            <p key={s.id}>
              <a href={s.url}>
                [{i + 1}] {s.title}
              </a>
              {s.issuer && (
                <>
                  {" "}
                  ·{" "}
                  <a href={s.issuer} target="_blank" rel="noreferrer">
                    Issuer record
                  </a>
                </>
              )}
            </p>
          ))}
          <small>Matches are based on keywords in the portfolio.</small>
        </div>
      )}
    </>
  );
}
function MathLab() {
  const [mode, setMode] = useState("Gradient descent"),
    [steps, setSteps] = useState(50),
    [rate, setRate] = useState(0.01);
  const result =
    mode === "Gradient descent"
      ? { kind: "gradient" as const, ...gradientFit(samplePoints, rate, steps) }
      : mode === "PCA"
        ? { kind: "pca" as const, ...pca2(samplePoints) }
        : mode === "Linear SVM"
          ? { kind: "svm" as const, ...svm(samplePoints, steps) }
          : { kind: "forest" as const, ...forest(samplePoints, Math.max(3, Math.min(21, steps))) };
  return (
    <>
      <h3>Advanced numerical experiments</h3>
      <p>
        Real calculations with small synthetic datasets; training-set metrics are not generalization
        estimates.
      </p>
      <div className="tags">
        {["Gradient descent", "PCA", "Linear SVM", "Bagged stumps"].map((x) => (
          <Button variant="ghost" key={x} aria-pressed={mode === x} onClick={() => setMode(x)}>
            {x}
          </Button>
        ))}
      </div>
      <label>
        Iterations / ensemble size: {steps}
        <input
          type="range"
          min="3"
          max="100"
          value={steps}
          onChange={(e) => setSteps(+e.target.value)}
        />
      </label>
      {result.kind === "gradient" ? (
        <>
          <label>
            Learning rate: {rate}
            <input
              type="range"
              min=".001"
              max=".025"
              step=".001"
              value={rate}
              onChange={(e) => setRate(+e.target.value)}
            />
          </label>
          <svg viewBox="0 0 330 160" role="img" aria-label="Training loss curve">
            <path d="M20 10V145H320" fill="none" stroke="currentColor" />
            <polyline
              points={result.loss
                .map(
                  (v, i) =>
                    `${20 + (300 * i) / Math.max(1, result.loss.length - 1)},${145 - (130 * v) / Math.max(...result.loss, 1)}`,
                )
                .join(" ")}
              fill="none"
              stroke="var(--p-accent)"
              strokeWidth="2"
            />
          </svg>
          <p>
            Weight {result.w.toFixed(3)} · Bias {result.b.toFixed(3)} · Last loss{" "}
            {(result.loss.at(-1) ?? 0).toFixed(4)}
          </p>
        </>
      ) : result.kind === "pca" ? (
        <>
          <p>
            First component: [{result.v.map((v) => v.toFixed(3)).join(", ")}] · Explained variance{" "}
            {(result.ratio * 100).toFixed(1)}%
          </p>
          <svg viewBox="0 0 330 150" role="img" aria-label="PCA projection">
            <line x1="20" y1="75" x2="310" y2="75" stroke="currentColor" />
            {result.projection.map((x, i) => (
              <circle key={i} cx={165 + x * 18} cy="75" r="5" fill="var(--p-accent)" />
            ))}
          </svg>
        </>
      ) : (
        <p>
          Training accuracy {(result.accuracy * 100).toFixed(1)}% ·{" "}
          {result.kind === "forest"
            ? `${result.trees.length} bootstrapped one-split trees (educational simplified forest)`
            : "Linear hinge-loss classifier; labels derived from sample y values."}
        </p>
      )}
    </>
  );
}
function Vision() {
  const canvas = useRef<HTMLCanvasElement | null>(null),
    original = useRef<ImageData | null>(null),
    [status, setStatus] = useState("Load a local image; it stays in your browser.");
  function load(file: File | undefined) {
    if (!file || !file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) {
      setStatus("Select an image under 8 MB.");
      return;
    }
    const u = URL.createObjectURL(file),
      im = new Image();
    im.onload = () => {
      const c = canvas.current;
      if (!c) {
        URL.revokeObjectURL(u);
        return;
      }
      const scale = Math.min(1, 600 / im.width, 450 / im.height);
      c.width = Math.max(1, Math.round(im.width * scale));
      c.height = Math.max(1, Math.round(im.height * scale));
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(im, 0, 0, c.width, c.height);
      original.current = ctx.getImageData(0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      setStatus("Image ready.");
    };
    im.onerror = () => {
      URL.revokeObjectURL(u);
      setStatus("Unable to decode image.");
    };
    im.src = u;
  }
  function apply(mode: string) {
    const src = original.current;
    if (!src) return;
    const c = canvas.current,
      ctx = c?.getContext("2d");
    if (!ctx) return;
    const data = ctx.createImageData(src.width, src.height);
    data.data.set(src.data);
    const gray = (x: number, y: number) => {
      const i = 4 * (y * src.width + x);
      return (
        0.299 * (src.data[i] ?? 0) + 0.587 * (src.data[i + 1] ?? 0) + 0.114 * (src.data[i + 2] ?? 0)
      );
    };
    for (let y = 0; y < src.height; y++)
      for (let x = 0; x < src.width; x++) {
        const i = 4 * (y * src.width + x),
          g = gray(x, y);
        if (mode === "Original") continue;
        const v =
          mode === "Grayscale"
            ? g
            : mode === "Threshold"
              ? g >= 128
                ? 255
                : 0
              : Math.min(
                  255,
                  Math.hypot(
                    gray(Math.min(x + 1, src.width - 1), y) - g,
                    gray(x, Math.min(y + 1, src.height - 1)) - g,
                  ) * 3,
                );
        data.data[i] = data.data[i + 1] = data.data[i + 2] = v;
      }
    ctx.putImageData(data, 0, 0);
    setStatus(mode + " applied locally.");
  }
  return (
    <>
      <h3>Computer vision image laboratory</h3>
      <input
        type="file"
        accept="image/*"
        aria-label="Local image"
        onChange={(e) => load(e.target.files?.[0])}
      />
      <div className="tags">
        {["Original", "Grayscale", "Threshold", "Edges"].map((m) => (
          <Button variant="ghost" key={m} onClick={() => apply(m)}>
            {m}
          </Button>
        ))}
      </div>
      <canvas ref={canvas} width="300" height="180" aria-label="Processed image" />
      <p role="status">{status}</p>
      <small>Actual pixel transformations; no YOLO inference.</small>
    </>
  );
}
const pipeline = [
  "Commit",
  "Unit tests",
  "Container build",
  "Registry",
  "Deploy to Kubernetes",
  "Health check",
];
function DevOps() {
  const [n, setN] = useState(0),
    [fail, setFail] = useState(false);
  return (
    <>
      <h3>CI/CD workflow simulator</h3>
      <p>Simulated delivery stages, not real infrastructure changes.</p>
      <ol className="v11-pipeline">
        {pipeline.map((s, i) => (
          <li key={s} data-active={i === n}>
            {i < n ? "✓ " : i === n && fail ? "× " : ""}
            {s}
          </li>
        ))}
      </ol>
      <Button
        variant="ghost"
        className="pill"
        disabled={n === pipeline.length - 1 || fail}
        onClick={() => setN(n + 1)}
      >
        Next stage
      </Button>{" "}
      <Button variant="ghost" className="pill" onClick={() => setFail(!fail)}>
        {fail ? "Resolve simulated failure" : "Inject failure"}
      </Button>{" "}
      <Button
        variant="ghost"
        className="pill"
        onClick={() => {
          setN(0);
          setFail(false);
        }}
      >
        Reset
      </Button>
      <p role="status">
        {fail
          ? "Pipeline stopped; inspect logs and correct configuration."
          : n === 5
            ? "All earlier stages passed; run health checks."
            : "Current stage: " + pipeline[n]}
      </p>
    </>
  );
}
function SAP() {
  const [rows, setRows] = useState([
      { id: 1, agency: "A100", status: "Open", fee: 1200 },
      { id: 2, agency: "A200", status: "Open", fee: 900 },
    ]),
    [agency, setAgency] = useState("");
  return (
    <>
      <h3>SAP RAP travel business object</h3>
      <p>This Fiori simulation runs on your device. Travel records are temporary.</p>
      <form
        className="v10-inline"
        onSubmit={(e) => {
          e.preventDefault();
          if (agency.trim() && rows.length < 30) {
            setRows([...rows, { id: Date.now(), agency: agency.trim(), status: "Open", fee: 1000 }]);
            setAgency("");
          }
        }}
      >
        <input
          aria-label="Simulated agency ID"
          maxLength={20}
          required
          value={agency}
          onChange={(e) => setAgency(e.target.value)}
          placeholder="Agency ID"
        />
        <Button variant="ghost" className="pill">
          Simulate a trip
        </Button>
      </form>
      <div className="v11-table">
        <table>
          <thead>
            <tr>
              <th>Agency</th>
              <th>Fee (demo)</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.agency}</td>
                <td>{r.fee}</td>
                <td>{r.status}</td>
                <td>
                  <Button
                    variant="ghost"
                    className="pill"
                    disabled={r.status === "Accepted"}
                    onClick={() =>
                      setRows(rows.map((x) => (x.id === r.id ? { ...x, status: "Accepted" } : x)))
                    }
                  >
                    Accept
                  </Button>{" "}
                  <Button
                    variant="ghost"
                    className="pill"
                    onClick={() => setRows(rows.filter((x) => x.id !== r.id))}
                  >
                    End trial
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <pre>
        {
          "define behavior for ZI_Travel {\n  create; update; delete;\n  action acceptTravel result [1] $self;\n}"
        }
      </pre>
      <small>Illustrative ABAP behavior definition, not compiled.</small>
    </>
  );
}
const questions: [string, string][] = [
  [
    "What does JWT authentication do?",
    "A signed token carries claims; the server verifies signature, expiry and authorization before granting access.",
  ],
  [
    "Explain RAP in SAP.",
    "RAP models business objects through CDS, behavior definitions, implementations and service bindings.",
  ],
  [
    "What is K-means inertia?",
    "Sum of squared distances between points and their assigned cluster centers.",
  ],
  [
    "What is a Kubernetes Deployment?",
    "A controller for desired replica count and rolling updates of Pods.",
  ],
  ["How does a SQL JOIN work?", "It combines rows from tables based on a join condition."],
];
function Interview() {
  const [i, setI] = useState(0),
    [answer, setAnswer] = useState(""),
    [reveal, setReveal] = useState(false);
  return (
    <>
      <h3>Technical interview practice</h3>
      <p>
        Question {i + 1} of {questions.length}
      </p>
      <h4>{questions[i]?.[0]}</h4>
      <textarea
        rows={4}
        aria-label="Practice answer"
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
      />
      <Button variant="ghost" className="pill" onClick={() => setReveal(true)}>
        Reveal reference answer
      </Button>
      {reveal && <p>{questions[i]?.[1]}</p>}
      <Button
        variant="ghost"
        className="pill"
        onClick={() => {
          setI((i + 1) % questions.length);
          setAnswer("");
          setReveal(false);
        }}
      >
        Next question
      </Button>
      <small>Self-assessment only, not automated hiring evaluation.</small>
    </>
  );
}
function Recruit() {
  const {
    settings: { profile, education, experience, projects, skills },
  } = useFeed();
  const [jd, setJd] = useState(""),
    [ai, setAi] = useState(""),
    [busy, setBusy] = useState(false);
  const result = matchSkills(jd, skills, projects);
  const report = `Candidate evidence report\n${profile.name}\nMatched documented terms: ${result.matched.join(", ") || "None"}\n${result.evidence.map((e) => e.title + ": " + e.skills.join(", ")).join("\n")}\nNot an ATS score.\n${ai}`;
  return (
    <>
      <h3>Résumé and recruiter evidence studio</h3>
      <textarea
        aria-label="Public job description"
        rows={4}
        maxLength={8000}
        value={jd}
        onChange={(e) => {
          setJd(e.target.value);
          setAi("");
        }}
        placeholder="Paste public requirements for local matching"
      />
      <p>{result.matched.length} documented terms matched</p>
      <div className="tags">
        {result.matched.map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
      <Button
        variant="ghost"
        className="pill"
        onClick={() => download("candidate-evidence.txt", report)}
      >
        Download evidence report
      </Button>{" "}
      <Button
        variant="ghost"
        className="pill"
        onClick={() =>
          download(
            "abhinas-tailored-resume.txt",
            resumeText(
              profile,
              education,
              experience,
              [...projects].sort(
                (a, b) =>
                  b.tags.filter((t) => result.matched.includes(t)).length -
                  a.tags.filter((t) => result.matched.includes(t)).length,
              ),
              skills,
            ) + (ai ? "\nROLE ALIGNMENT (review)\n" + ai : ""),
          )
        }
      >
        Download tailored résumé text
      </Button>
      <Button
        variant="ghost"
        className="pill"
        disabled={busy || !jd.trim()}
        onClick={() =>
          setAi(
            result.matched.length
              ? "Documented skills include " +
                  result.matched.join(", ") +
                  ". " +
                  result.evidence
                    .map((e) => e.title + " demonstrates " + e.skills.join(", ") + ".")
                    .join(" ")
              : "No direct matches. Try specifying concrete technologies.",
          )
        }
      >
        Summarize role alignment
      </Button>
      <pre>{ai}</pre>
      <a href={profile.resume}>Original résumé PDF</a>
      <p>Comparison runs locally. Review the summary against the original résumé.</p>
    </>
  );
}
function Verify() {
  const {
    settings: { credentials },
  } = useFeed();
  const [q, setQ] = useState("");
  return (
    <>
      <h3>Credential evidence explorer</h3>
      <input
        aria-label="Credential search"
        placeholder="Search title or credential ID"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {credentials
        .filter((c) => (c.title + " " + c.id).toLowerCase().includes(q.toLowerCase()))
        .map((c) => (
          <div className="v11-record" key={c.id}>
            <strong>{c.title}</strong>
            <p>
              Recorded issue: {c.issued} {c.expires ? " · Recorded expiry: " + c.expires : ""}
            </p>
            <a href={c.pdf}>Certificate PDF</a> ·{" "}
            {c.url && (
              <a href={c.url} target="_blank" rel="noreferrer">
                Check issuer record
              </a>
            )}
          </div>
        ))}
      <small>Issuer links and dates from the original portfolio; not independently verified live.</small>
    </>
  );
}
function Appointment() {
  const {
    intake,
    settings: { profile },
  } = useFeed();
  const [form, setForm] = useState<AppointmentForm>({
      name: "",
      email: "",
      slot: "",
      note: "",
      consent: false,
    }),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <>
      <h3>Request an interview</h3>
      <p>
        Propose a time with time zone; requests are not confirmed bookings.{" "}
        {intake
          ? "Contact details are saved privately for review. Requests older than 30 days are removed when the inbox opens."
          : "Review the request in your email app before sending. This website saves no contact details."}
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!intake) {
            const text = [form.name, form.email, form.slot, form.note].join("\n");
            window.location.href =
              "mailto:" +
              profile.email +
              "?subject=Interview%20request&body=" +
              encodeURIComponent(text);
            setStatus("Complete the request in your email app.");
            return;
          }
          setBusy(true);
          try {
            const r = await fetch(intake, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...form, action: "appointment" }),
            });
            const d = await r.json<any>();
            setStatus(r.ok ? d.message : d.error);
            if (r.ok) setForm({ name: "", email: "", slot: "", note: "", consent: false });
          } catch {
            setStatus("Unable to save request. Use the email link below.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {(
          [
            ["name", "Name", "text", 100],
            ["email", "Email", "email", 200],
            ["slot", "Proposed date, time and time zone", "text", 100],
            ["note", "Message (optional)", "text", 1000],
          ] satisfies [Exclude<keyof AppointmentForm, "consent">, string, string, number][]
        ).map(([k, label, type, max]) => (
          <label key={k}>
            {label}
            <input
              required={k !== "note"}
              type={type}
              maxLength={max}
              value={form[k]}
              onChange={(e) => setForm({ ...form, [k]: e.target.value })}
            />
          </label>
        ))}
        <label className="v11-check">
          <input
            type="checkbox"
            required
            checked={form.consent}
            onChange={(e) => setForm({ ...form, consent: e.target.checked })}
          />{" "}
          I consent to sharing these details for a response.
        </label>
        <Button variant="ghost" className="pill primary" disabled={busy}>
          {intake ? "Submit request" : "Open interview email"}
        </Button>
      </form>
      <p role="status">{status}</p>
      <a href={"mailto:" + profile.email + "?subject=Interview%20request"}>Contact by email instead</a>
    </>
  );
}
const apps: [string, ComponentType][] = [
  ["Digital twin", Twin],
  ["Skill universe", SkillUniverse],
  ["Terminal", Terminal],
  ["Engineering lab", LabLauncher],
  ["Journey globe", JourneyGlobe],
  ["ML experiments", MathLab],
  ["Python IDE", () => <BrowserCodeLab mode="Python" />],
  ["SQL lab", () => <BrowserCodeLab mode="SQL" />],
  ["Vision lab", Vision],
  ["DevOps lab", DevOps],
  ["SAP lab", SAP],
  ["Recruiter studio", Recruit],
  ["Interview practice", Interview],
  ["Credentials", Verify],
  ["Appointments", Appointment],
  ["Job match", JobMatch],
  ["GitHub", GitHubActivity],
  ["Timeline", Timeline],
  ["Blog", Blog],
];
export default function VersionEleven() {
  const [open, setOpen] = useState(false),
    [app, setApp] = useState("Digital twin"),
    [os, setOs] = useState(false);
  const Component = apps.find((x) => x[0] === app)?.[1] || Twin;
  return (
    <div className="v11-studio v10-card" id="digital-twin">
      <p className="label">11.1 / Intelligent Digital Twin</p>
      <h3>Engineering, explored.</h3>
      <p>
        Ask the digital twin about my work, try a technical lab, or compare a role with my experience.
      </p>
      <Button
        variant="ghost"
        className="pill primary"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Close workspace" : "Open workspace"}
      </Button>
      <PublicContent />
      {open && (
        <>
          <Button variant="ghost" className="pill" aria-pressed={os} onClick={() => setOs(!os)}>
            {os ? "Standard layout" : "Portfolio OS mode"}
          </Button>
          <div className={os ? "v11-os" : "v11-workspace"}>
            <div className="v11-apps" aria-label="Workspace applications">
              {apps.map(([n]) => (
                <Button variant="ghost" key={n} aria-pressed={app === n} onClick={() => setApp(n)}>
                  {n}
                </Button>
              ))}
            </div>
            <div className="v11-window">
              <div className="v11-title">
                <span>● ● ●</span>
                <strong>{app}</strong>
                <Button variant="ghost" className="pill" onClick={() => setOpen(false)}>
                  Close
                </Button>
              </div>
              <Component key={app} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
export function PublicContent() {
  const { intake } = useFeed();
  const [opt, setOpt] = useState(false),
    [status, setStatus] = useState("");
  useEffect(() => {
    try {
      setOpt(localStorage.getItem("v11-analytics") === "yes");
    } catch {}
  }, []);
  async function consent() {
    try {
      localStorage.setItem("v11-analytics", "yes");
      setOpt(true);
      if (!sessionStorage.getItem("v11-visit")) {
        if (!intake) {
          const count = Number(localStorage.getItem("local-visit-count") || 0) + 1;
          localStorage.setItem("local-visit-count", String(count));
          sessionStorage.setItem("v11-visit", "1");
          setStatus("Recorded on this device only. Visits here · " + count);
          return;
        }
        const r = await fetch(intake, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "visit" }),
        });
        if (r.ok) {
          sessionStorage.setItem("v11-visit", "1");
          setStatus("Anonymous visit count recorded.");
        } else setStatus("Analytics storage unavailable.");
      }
    } catch {
      setStatus("Analytics unavailable.");
    }
  }
  return (
    <details className="v11-content">
      <summary>Visitor privacy</summary>
      <p>
        <small>
          {intake
            ? "Optional anonymous visit count. No tracking cookies."
            : "Optional visit count on this device only. No analytics are sent to the server."}
        </small>
      </p>
      {opt ? (
        <>
          <Button variant="ghost" className="pill" onClick={consent}>
            Record anonymous visit
          </Button>{" "}
          <Button
            variant="ghost"
            className="pill"
            onClick={() => {
              try {
                localStorage.removeItem("v11-analytics");
                localStorage.removeItem("local-visit-count");
                sessionStorage.removeItem("v11-visit");
                setStatus("");
              } catch {}
              setOpt(false);
            }}
          >
            Opt out
          </Button>
        </>
      ) : (
        <Button variant="ghost" className="pill" onClick={consent}>
          Allow anonymous visit count
        </Button>
      )}
      <small role="status">{status}</small>
    </details>
  );
}
