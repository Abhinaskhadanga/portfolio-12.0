import { useFeed, type Settings } from "../Entries";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, Copy, Pause, Play, Search, X } from "lucide-react";
import { Button } from "@/components/portfolio/Button";
import { recruiterPaths } from "./catalog";

import { emailDraft, enquiryTopics, searchPortfolio, stepIndex } from "./enhancementRules";

function jumpTo(href: string) {
  window.dispatchEvent(new Event("portfolio:reset-filters"));
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const target = document.getElementById(href.slice(1));
      if (!target) return;
      if (target instanceof HTMLDetailsElement) target.open = true;
      target.scrollIntoView({ block: "start", behavior: "instant" });
      window.history.replaceState(null, "", href);
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }),
  );
}

export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const scroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const total = document.documentElement.scrollHeight - window.innerHeight;
        bar.current?.style.setProperty(
          "--progress",
          String(total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0),
        );
      });
    };
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    scroll();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
    };
  }, []);
  return <div className="v9-progress" ref={bar} aria-hidden="true" />;
}

export function PortfolioTools() {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState("");
  const { entries, settings } = useFeed();
  const results = useMemo(
    () => [
      ...searchPortfolio(query, settings),
      ...entries
        .filter((e) =>
          [e.title, e.organization, e.kind, e.detail, ...e.tags]
            .join(" ")
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        )
        .map((e) => ({ title: e.title, kind: "Achievement", href: "#achievement-" + e.id })),
    ],
    [entries, query, settings],
  );
  const open = () => {
    setQuery("");
    setCopied("");
    if (!dialog.current?.open) dialog.current?.showModal();
    field.current?.focus();
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const navigate = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    dialog.current?.close();
    if (href.startsWith("#")) {
      event.preventDefault();
      jumpTo(href);
    }
  };
  return (
    <>
      <Button
        variant="ghost"
        className="portfolio-control pill v9-search-launch"
        ref={trigger}
        onClick={open}
        aria-label="Search portfolio"
        title="Search portfolio (Ctrl + K)"
      >
        <Search aria-hidden size={19} />
      </Button>
      <dialog
        className="v9-dialog"
        ref={dialog}
        aria-labelledby="v9-search-title"
        onClose={() => trigger.current?.focus()}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        data-lenis-prevent
      >
        <div className="v9-dialog-inner">
          <div className="v9-topline">
            <h3 id="v9-search-title">Explore the portfolio</h3>
            <Button
              variant="ghost"
              className="portfolio-control v9-icon"
              onClick={() => dialog.current?.close()}
              aria-label="Close search"
              title="Close search"
            >
              <X />
            </Button>
          </div>
          <input
            ref={field}
            className="search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, SAP, Python, résumé…"
            aria-label="Search portfolio content"
          />
          <div className="v9-results" aria-label="Search results">
            {results.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => navigate(e, item.href)}
                {...(!item.href.startsWith("#") ? { target: "_blank", rel: "noreferrer" } : {})}
              >
                <span>
                  {item.title}
                  <small>{item.kind}</small>
                </span>
                <ArrowRight aria-hidden="true" />
              </a>
            ))}
            {!results.length && <p>No results. Try a technology or section name.</p>}
          </div>
          <div className="v9-topline">
            <span aria-live="polite">{copied}</span>
            <Button
              variant="ghost"
              className="portfolio-control link"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.origin);
                  setCopied("Site link copied.");
                } catch {
                  setCopied("Copy unavailable.");
                }
              }}
            >
              <Copy />
              Copy site link
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}

export function RecruiterOverview() {
  const [selected, setSelected] = useState(0);
  const {
    settings: { profile, projects, experience, education, credentials },
  } = useFeed();
  const certificationCount = credentials.filter((c) => c.kind === "Certification").length;
  const featured = projects.find((p) => p.id === "layout") ?? projects[0];
  const path =
    selected === 0
      ? {
          ...recruiterPaths[0],
          href: featured ? "#project-" + featured.id : "#skills",
          evidence:
            featured?.id === "layout" && featured.title.includes("OPMES")
              ? recruiterPaths[0].evidence
              : featured?.title || "Explore the toolkit.",
        }
      : recruiterPaths[selected];
  if (!path) return null;
  return (
    <aside className="v9-recruiter" aria-label="Recruiter overview">
      <div className="v9-topline">
        <p className="label">Recruiter briefing / 60 seconds</p>
        <a className="link" href={profile.resume} download>
          Résumé
        </a>
      </div>
      <h3>Find the relevant experience.</h3>
      <div className="tabs" aria-label="Hiring area">
        {recruiterPaths.map((p, index) => (
          <Button
            variant="ghost"
            className="portfolio-control"
            key={p.name}
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
          >
            {p.name}
          </Button>
        ))}
      </div>
      <div className="v9-evidence" key={path.name}>
        <div className="tags">
          {path.skills.map((skill) => (
            <span key={skill}>{skill}</span>
          ))}
        </div>
        <p>{path.evidence}</p>
        <a
          className="link"
          href={path.href}
          onClick={(e) => {
            e.preventDefault();
            jumpTo(path.href);
          }}
        >
          Explore evidence
        </a>
      </div>
      <div className="v9-quickfacts">
        <span>
          <strong>{projects.length}</strong>featured projects
        </span>
        <span>
          <strong>{certificationCount}</strong>SAP certifications
        </span>
        <span>
          <strong>{experience.length}</strong>internships
        </span>
        {education[0] && (
          <span>
            <strong>{education[0].result.replace("CGPA: ", "")}</strong>
            {education[0].resultLabel}
          </span>
        )}
      </div>
    </aside>
  );
}

export function ArchitectureWalkthrough({
  steps,
  title,
}: {
  steps: Settings["projects"][number]["steps"];
  title: string;
}) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing || !steps.length) return;
    const timer = window.setInterval(() => setStep((s) => stepIndex(s, 1, steps.length)), 1800);
    return () => window.clearInterval(timer);
  }, [playing, steps.length]);
  useEffect(() => setStep((s) => (s >= steps.length ? 0 : s)), [steps.length]);
  const current = steps[step];
  if (!current) return null;
  const move = (direction: number) => {
    setPlaying(false);
    setStep((s) => stepIndex(s, direction, steps.length));
  };
  return (
    <div className="v9-walkthrough" aria-label={`${title} architecture`}>
      <div className="v9-topline">
        <p className="label">Interactive architecture</p>
        <span className="v9-count">
          {step + 1} / {steps.length}
        </span>
      </div>
      <div className="v9-flow">
        {steps.map((item, index) => (
          <Button
            variant="ghost"
            key={item.title}
            aria-pressed={step === index}
            className={`portfolio-control v9-node${step === index ? " current" : ""}`}
            onClick={() => {
              setPlaying(false);
              setStep(index);
            }}
          >
            <small>0{index + 1}</small>
            {item.title}
          </Button>
        ))}
      </div>
      <p className="v9-step-detail" aria-live={playing ? "off" : "polite"}>
        {current.detail}
      </p>
      <div className="v9-controls">
        <Button
          variant="ghost"
          className="portfolio-control v9-icon"
          onClick={() => move(-1)}
          aria-label="Previous step"
          title="Previous step"
        >
          <ArrowLeft />
        </Button>
        <Button
          variant="ghost"
          className="portfolio-control v9-icon"
          aria-pressed={playing}
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
          title={playing ? "Pause walkthrough" : "Play walkthrough"}
        >
          {playing ? <Pause /> : <Play />}
        </Button>
        <Button
          variant="ghost"
          className="portfolio-control v9-icon"
          onClick={() => move(1)}
          aria-label="Next step"
          title="Next step"
        >
          <ArrowRight />
        </Button>
        <small>Conceptual architecture</small>
      </div>
    </div>
  );
}

export function ContactComposer() {
  const {
    settings: { profile },
  } = useFeed();
  const [name, setName] = useState("");
  const [topic, setTopic] = useState(enquiryTopics[0] ?? "Job opportunity");
  const [message, setMessage] = useState("");
  return (
    <form
      className="v9-composer"
      aria-label="Draft an enquiry"
      onSubmit={(e) => {
        e.preventDefault();
        window.location.href = emailDraft(name, topic, message, profile);
      }}
    >
      <p className="label">Draft an enquiry</p>
      <h3>Make the first move.</h3>
      <div className="v9-form-grid">
        <label>
          Your name
          <input
            required
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
          />
        </label>
        <label>
          Topic
          <select aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
            {enquiryTopics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Message
        <textarea
          required
          maxLength={1500}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell me what you have in mind…"
        />
      </label>
      <Button variant="ghost" className="portfolio-control pill primary" type="submit">
        Open email draft
      </Button>
      <small>Opens your email application; nothing is sent automatically.</small>
    </form>
  );
}
