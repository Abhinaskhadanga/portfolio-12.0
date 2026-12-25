"use client";

import { Button } from "@/components/portfolio/Button";
import { useEffect, useState } from "react";
import { lazy, Suspense } from "react";

import PointerEffects from "./PointerEffects";
import { CredentialGallery, ContactOptions } from "./Extras";
import Chatbot from "./Chatbot";
import {
  PortfolioTools,
  ScrollProgress,
  RecruiterOverview,
  ArchitectureWalkthrough,
  ContactComposer,
} from "./Enhancements";

import { Achievements, Published, useFeed, type Snapshot, Availability } from "../Entries";
import { PanelsTopLeft, Mail, MapPin, Mouse, Menu, X } from "lucide-react";
import { Appearance, BusinessCard, PWA } from "./v11/VersionTen";
import { useRef } from "react";
const Twin = lazy(() => import("./v11/VersionEleven"));
import { skillDetails, categoryDetails } from "./skillDetails";
const LazyParticles = lazy(() => import("./Particles"));
function Particles(props: { hero?: boolean; less: boolean; mode?: number }) {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m ? (
    <Suspense fallback={<div className="particles static" aria-hidden="true" />}>
      <LazyParticles {...props} />
    </Suspense>
  ) : (
    <div className="particles static" aria-hidden="true" />
  );
}
const navigation = [
  ["home", "Home"],
  ["about", "About"],
  ["skills", "Skills"],
  ["projects", "Projects"],
  ["experience", "Experience"],
  ["certifications", "Certifications"],
  ["contact", "Contact"],
];
const pillars = [
  ["Build", "Full-stack systems with secure APIs and thoughtful interfaces."],
  ["Automate", "Repeatable delivery through cloud, containers and CI/CD."],
  ["Understand", "Data analysis, computer vision and enterprise business processes."],
];
const disciplines: [string, string[]][] = [
  ["Engineering", ["Understand requirements", "Design and implement", "Test and refine"]],
  ["DevOps", ["Define infrastructure", "Automate delivery", "Monitor and improve"]],
  ["Data & SAP", ["Model the problem", "Develop the solution", "Validate results"]],
];
function Label({ children }: { children: React.ReactNode }) {
  return <p className="label">{children}</p>;
}
export function Portfolio({ initial, intake }: { initial: Snapshot; intake: string }) {
  return (
    <Published initial={initial} intake={intake}>
      <PublicView />
    </Published>
  );
}
function PublicView() {
  const {
    settings: {
      profile,
      projects,
      experience,
      education,
      skills,
      training: devopsTraining,
      credentials,
    },
  } = useFeed();
  const names = profile.name.split(/\s+/);
  const initials = names
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const certificationCount = credentials.filter((c) => c.kind === "Certification").length;
  const cgpa = education[0]?.result.match(/(\d+(?:\.\d+)?)\s*\/\s*10/)?.[1];
  useEffect(() => {
    document.title = profile.name + " — Engineering with purpose";
  }, [profile.name]);

  const [less, setLess] = useState(false),
    [pillar, setPillar] = useState(0),
    [discipline, setDiscipline] = useState(0),
    [filter, setFilter] = useState("All work"),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState<Record<string, string | null>>({}),
    [project, setProject] = useState<(typeof projects)[number] | null>(null),
    [menu, setMenu] = useState(false),
    [active, setActive] = useState("home");
  useEffect(() => {
    const reset = () => {
      setFilter("All work");
      setQuery("");
    };
    window.addEventListener("portfolio:reset-filters", reset);
    return () => window.removeEventListener("portfolio:reset-filters", reset);
  }, []);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const offset = (document.querySelector<HTMLElement>(".site-bar")?.offsetHeight || 70) + 40;
        let current = "home";
        for (const [id] of navigation) {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top <= offset) current = id;
        }
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8)
          current = "contact";
        setActive(current);
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menu) {
        setMenu(false);
        document.querySelector<HTMLButtonElement>(".site-bar .mobile")?.focus();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);
  useEffect(() => {
    setLess(
      localStorage.getItem("lessMotion") === "true" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, []);
  useEffect(() => {
    document.documentElement.dataset.less = String(less);
    if (less || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("entered");
            io.unobserve(e.target);
          }
      },
      { rootMargin: "0px 0px 40px" },
    );
    document.querySelectorAll(".reveal,.chapter>h2,.credential-grid").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [less, filter, projects]);
  useEffect(() => {
    if (filter !== "All work" && !projects.some((p) => p.type === filter)) setFilter("All work");
    if (project) setProject(projects.find((p) => p.id === project.id) ?? null);
  }, [projects, filter, project]);
  const story = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (project && !story.current?.open) story.current?.showModal();
    else if (!project) story.current?.close();
  }, [project]);
  return (
    <>
      <PointerEffects less={less} />

      <ScrollProgress />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Chatbot />
      <header
        className="site-bar"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
        }}
      >
        <a className="brand" href="#home" onClick={() => setMenu(false)}>
          {initials}
          <span>.</span>dev
        </a>
        <Button
          variant="ghost"
          className="portfolio-control mobile"
          onClick={() => setMenu(!menu)}
          aria-expanded={menu}
          aria-controls="primary-nav"
          aria-label={menu ? "Close menu" : "Open menu"}
        >
          {menu ? <X /> : <Menu />}
        </Button>
        <nav id="primary-nav" aria-label="Main navigation" className={menu ? "open" : ""}>
          {navigation.map(([id, name]) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={active === id ? "location" : undefined}
              onClick={() => {
                setActive(id);
                setMenu(false);
              }}
            >
              {name}
            </a>
          ))}
        </nav>
        <PortfolioTools />
      </header>
      <main id="main">
        <section className="hero" id="home">
          <Label>01 / Presence</Label>
          <div className="hero-art">
            <div className="portrait">
              <img
                src={profile.avatar}
                onError={(e) => {
                  if (e.currentTarget.getAttribute("src") !== "/portrait.webp")
                    e.currentTarget.src = "/portrait.webp";
                }}
                width="720"
                height="930"
                alt={"Portrait of " + profile.name}
                fetchPriority="high"
              />
            </div>
            <div className="hero-particles">
              <Particles less={less} hero />
            </div>
          </div>
          <div className="hero-copy">
            <h1>
              {names[0]}
              {names.length > 1 ? (
                <>
                  {" "}
                  <i>
                    {names.slice(1).join(" ")}
                    <span>.</span>
                  </i>
                </>
              ) : (
                <span>.</span>
              )}
            </h1>
            <p>{profile.tagline}</p>
            <div className="actions">
              <a className="pill primary" href="#projects">
                <PanelsTopLeft size={17} aria-hidden /> Explore my work
              </a>
              <a className="pill" href="#contact">
                <Mail size={17} aria-hidden /> Start a conversation
              </a>
            </div>
          </div>
          <div className="hero-meta">
            <Label>
              <MapPin size={15} />
              Based in {profile.location}
            </Label>
            <a className="discover" href="#about">
              <Mouse size={19} strokeWidth={1.5} /> Scroll to discover
            </a>
          </div>
        </section>
        <div className="metrics">
          {[
            cgpa ? [cgpa, "B.Tech CGPA / 10"] : [String(projects.length).padStart(2, "0"), "Projects"],
            [
              String(certificationCount).padStart(2, "0"),
              credentials.filter((c) => c.kind === "Certification").every((c) => c.title.includes("SAP"))
                ? "SAP certifications"
                : "Certifications",
            ],
            [
              String(experience.length).padStart(2, "0"),
              experience.every((e) => /intern/i.test(e.role)) ? "Internships" : "Roles",
            ],
          ].map(([n, l]) => (
            <div key={l}>
              <strong>{n}</strong>
              <Label>{l}</Label>
            </div>
          ))}
        </div>
        <section id="about" className="chapter">
          <Label>02 / The person behind the work</Label>
          <div className="split">
            <div>
              <div className="sphere">
                <Particles mode={pillar} less={less} />
              </div>
              <div className="tabs">
                {pillars.map(([n], i) => (
                  <Button
                    variant="ghost"
                    className="portfolio-control"
                    key={n}
                    aria-pressed={pillar === i}
                    onClick={() => setPillar(i)}
                  >
                    {n}
                  </Button>
                ))}
              </div>
              <p className="panel-pop" key={pillar}>
                {pillars[pillar][1]}
              </p>
              <a href="#skills">Explore capabilities</a>
            </div>
            <div className="reveal">
              <h2>
                Technology is the starting point. <i>People are the point.</i>
              </h2>
              <p>{profile.bio}</p>
              {profile.about
                .split(/\n\n+/)
                .filter(Boolean)
                .map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              <a className="pill" href={profile.resume} download>
                Download résumé
              </a>
            </div>
          </div>
          <Achievements />
          {education.length > 0 && (
            <div className="about-education">
              <Label>Academic journey</Label>
              <h3>Education</h3>
              <div className="bento">
                {education.map((e) => (
                  <article key={e.degree + e.years}>
                    <h3>{e.degree}</h3>
                    <p>{e.school}</p>
                    <strong>
                      {e.years} · {e.result}
                    </strong>
                  </article>
                ))}
              </div>
            </div>
          )}
          <RecruiterOverview />
        </section>
        <section id="skills" className="chapter">
          <Label>03 / How I work & think</Label>
          <h2>
            Explore my <i>toolkit.</i>
          </h2>
          <div className="split discipline">
            <div>
              <div className="tabs">
                {disciplines.map(([n], i) => (
                  <Button
                    variant="ghost"
                    className="portfolio-control"
                    key={n}
                    aria-pressed={discipline === i}
                    onClick={() => setDiscipline(i)}
                  >
                    {n}
                  </Button>
                ))}
              </div>
              {disciplines[discipline][1].map((s, i) => (
                <p className="step" key={s}>
                  <span>0{i + 1}</span>
                  {s}
                </p>
              ))}
            </div>
            <div>
              <input
                className="search"
                type="search"
                placeholder="Search technologies"
                aria-label="Search technologies"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {skills.map((g, i) => {
                const items = g.items.filter((t) =>
                  (g.category + " " + t).toLowerCase().includes(query.toLowerCase()),
                );
                return (
                  items.length > 0 && (
                    <details
                      id={`skill-group-${i}`}
                      key={g.category + i}
                      open={query ? true : undefined}
                    >
                      <summary>
                        <span className="label">0{i + 1}</span>
                        {g.category}
                      </summary>
                      <p>
                        {Object.hasOwn(categoryDetails, g.category) ? categoryDetails[g.category] : ""}
                      </p>
                      <div className="tags">
                        {items.map((t) => (
                          <Button
                            variant="ghost"
                            className="portfolio-control"
                            key={t}
                            aria-pressed={selected[g.category] === t}
                            onClick={() =>
                              setSelected((o) => ({
                                ...o,
                                [g.category]: o[g.category] === t ? null : t,
                              }))
                            }
                          >
                            {t}
                          </Button>
                        ))}
                      </div>
                      <>
                        {selected[g.category] && (
                          <div className="skill-info" key={selected[g.category]}>
                            <strong>{selected[g.category]}</strong>
                            <p>
                              {Object.hasOwn(skillDetails, selected[g.category]!)
                                ? skillDetails[selected[g.category]!]
                                : g.category}
                            </p>
                          </div>
                        )}
                      </>
                    </details>
                  )
                );
              })}
            </div>
          </div>
          <div className="twin-placeholder">
            <Suspense fallback={<p>Loading workspace…</p>}>
              <Twin />
            </Suspense>
          </div>
        </section>
        <section id="projects" className="chapter">
          <Label>04 / Selected work</Label>
          <h2 className="reveal">
            Ideas are a start.
            <br />
            <i>This is the work.</i>
          </h2>
          <div className="tabs">
            {[...new Set(["All work", ...projects.map((p) => p.type)])].map((f) => (
              <Button
                variant="ghost"
                className="portfolio-control"
                key={f}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f}
              </Button>
            ))}
          </div>
          <div className="work-grid">
            {projects
              .filter((p) => filter === "All work" || p.type === filter)
              .map((p, i) => (
                <article id={`project-${p.id}`} className="work-card reveal" key={p.id}>
                  <ArchitectureWalkthrough steps={p.steps} title={p.title} />
                  <Label>{p.type}</Label>
                  <h3>{p.title}</h3>
                  <p>{p.description}</p>
                  {p.github && (
                    <a
                      className="link"
                      href={p.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View ${p.title} on GitHub`}
                    >
                      View on GitHub
                    </a>
                  )}
                  {p.demo && (
                    <a className="link" href={p.demo} target="_blank" rel="noopener noreferrer">
                      Open demo
                    </a>
                  )}
                  {(p.goal || p.focus) && (
                    <div className="project-facts">
                      <div>
                        <Label>Purpose</Label>
                        <p>{p.goal || p.description}</p>
                      </div>
                      <div>
                        <Label>Engineering focus</Label>
                        <p>{p.focus || p.tags.join(" · ")}</p>
                      </div>
                    </div>
                  )}
                  <div className="tags">
                    {p.tags.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                  <Button
                    variant="ghost"
                    className="portfolio-control link"
                    onClick={() => setProject(p)}
                  >
                    Explore the story
                  </Button>
                </article>
              ))}
          </div>
        </section>
        <section className="chapter" id="experience">
          <Label>05 / Experience</Label>
          <h2>
            Learning through <i>real work.</i>
          </h2>
          <div className="bento">
            {experience.map((e) => (
              <article key={e.company + e.role}>
                <Label>{e.date}</Label>
                <h3>{e.role}</h3>
                <p>{e.company}</p>
                <p>{e.description}</p>
              </article>
            ))}
            <article>
              <Label>{devopsTraining.label}</Label>
              <h3>{devopsTraining.title}</h3>
              <p>{devopsTraining.description}</p>
            </article>
          </div>
        </section>
        <CredentialGallery />
        <section id="contact" className="chapter closing">
          <Label>07 / From ideas to people</Label>
          <h2>
            Something great starts with <i>a hello.</i>
          </h2>
          <p>{profile.contact}</p>
          <Availability />
          <ContactOptions profile={profile} />
          <ContactComposer />
          <div className="contact-more">
            <BusinessCard />
          </div>
        </section>
      </main>
      <div className="preferences">
        <Appearance less={less} />
        <PWA />
      </div>
      <footer>
        <Button
          variant="ghost"
          className="portfolio-control motion-toggle"
          aria-pressed={less}
          onClick={() => {
            localStorage.setItem("lessMotion", String(!less));
            setLess(!less);
          }}
        >
          {less ? "Enable motion" : "Less motion"}
        </Button>
        <span>
          © {new Date().getFullYear()} {profile.name}
        </span>
        <div>
          {profile.linkedin && <a href={profile.linkedin}>LinkedIn</a>}
          {profile.github && <a href={profile.github}>GitHub</a>}
          <a href="#achievements">Achievements</a>
          <a href="#home">Back to top</a>
        </div>
      </footer>
      <dialog
        ref={story}
        className="project-popup"
        onClose={() => setProject(null)}
        onClick={(e) => {
          if (e.target === story.current) setProject(null);
        }}
        aria-label={project?.title}
      >
        {project && (
          <div>
            <Button
              variant="ghost"
              autoFocus
              className="portfolio-control link"
              onClick={() => setProject(null)}
            >
              Close ×
            </Button>
            <Label>{project.type}</Label>
            <h3>{project.title}</h3>
            <p>{project.description}</p>
            {project.architecture && <Label>Architecture / conceptual</Label>}
            <p>{project.architecture}</p>
            {!!project.features.length && <Label>Implemented capabilities</Label>}
            <ul className="case-list">
              {project.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            {project.focus && <Label>Engineering focus</Label>}
            <p>{project.focus}</p>
            {!!project.tags.length && <Label>Technology stack</Label>}
            <div className="tags">
              {project.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            {project.demo && (
              <p>
                <a className="link" href={project.demo} target="_blank" rel="noreferrer">
                  Open demo
                </a>
              </p>
            )}
            {project.github ? (
              <p>
                <a className="link" href={project.github} target="_blank" rel="noreferrer">
                  View source on GitHub
                </a>
              </p>
            ) : (
              <p>Repository coming soon.</p>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
