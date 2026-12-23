import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/portfolio/Button";
import { credentialKinds, type CredentialKind } from "./catalog";
import { useFeed, type Settings } from "../Entries";

export function CredentialGallery() {
  const [filter, setFilter] = useState<CredentialKind>("All");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const reset = () => {
      setFilter("All");
      setQuery("");
    };
    window.addEventListener("portfolio:reset-filters", reset);
    return () => window.removeEventListener("portfolio:reset-filters", reset);
  }, []);
  const {
    settings: { credentials },
  } = useFeed();
  const visible = credentials.filter(
    (c) =>
      (filter === "All" || c.kind === filter) &&
      [c.title, c.desc, c.kind].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  const count = credentials.filter((c) => c.kind === "Certification").length;
  return (
    <section className="chapter" id="certifications">
      <p className="label">06 / Professional credentials</p>
      <h2>
        Learning, <i>made tangible.</i>
      </h2>
      <p>
        {count} professional certifications and {credentials.length - count} learning credentials.
        Explore the original awards and issuer links.
      </p>
      <div className="tabs">
        {credentialKinds.map((kind) => (
          <Button
            variant="ghost"
            className="portfolio-control"
            key={kind}
            aria-pressed={filter === kind}
            onClick={() => setFilter(kind)}
          >
            {kind}
          </Button>
        ))}
      </div>
      <input
        className="search v9-credential-search"
        type="search"
        placeholder="Search credentials"
        aria-label="Search certificates"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p aria-live="polite">
        {visible.length} of {credentials.length} credentials
      </p>
      <div className="credential-grid">
        {visible.map((credential) => (
          <article id={`credential-${credential.id}`} key={credential.id} className="certificate-card">
            <a
              className="certificate-preview"
              href={credential.pdf}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${credential.title} PDF`}
            >
              <img src={credential.image} alt={`${credential.title} certificate`} loading="lazy" />
            </a>
            <div className="certificate-body">
              <p className="label">
                {credential.title.includes("SAP") ? "SAP / " : ""}
                {credential.kind}
              </p>
              <h3>{credential.title}</h3>
              <p>{credential.desc}</p>
              <p className="credential-date">
                Issued {credential.issued}
                {credential.expires ? ` · Expires ${credential.expires}` : ""}
              </p>
              <div className="actions">
                {credential.url && (
                  <Button asChild variant="ghost" className="portfolio-control pill primary">
                    <a href={credential.url} target="_blank" rel="noreferrer">
                      View credential
                    </a>
                  </Button>
                )}
                <Button asChild variant="ghost" className="portfolio-control pill">
                  <a href={credential.pdf} target="_blank" rel="noreferrer">
                    View PDF
                  </a>
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {!visible.length && <p>No matching credentials. Try a different search.</p>}
      <h3>Additional training</h3>
      <p>
        IBM SkillBuild — Data Analytics · Infosys Springboard 6.0 — Data Visualization · CTTC Bhubaneswar
        — AI &amp; ML · CodSoft — Web Development.
      </p>
    </section>
  );
}

export function ContactOptions({ profile }: { profile: Settings["profile"] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const email = encodeURIComponent(profile.email);
  const subject = encodeURIComponent("Portfolio enquiry");
  const channels = [
    ["Gmail", `https://mail.google.com/mail/?view=cm&fs=1&to=${email}&su=${subject}`],
    ["Outlook Web", `https://outlook.live.com/mail/0/deeplink/compose?to=${email}&subject=${subject}`],
    ["Yahoo Mail", `https://compose.mail.yahoo.com/?to=${email}&subject=${subject}`],
    ["Default email app", `mailto:${profile.email}?subject=${subject}`],
    ["LinkedIn", profile.linkedin],
    ["GitHub", profile.github],
  ];
  return (
    <>
      <Button
        variant="ghost"
        className="portfolio-control pill primary"
        onClick={() => {
          setCopied(false);
          setCopyError(false);
          dialog.current?.showModal();
        }}
      >
        Let's connect
      </Button>
      <p>
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
      </p>
      {profile.phone && (
        <p>
          <a href={"tel:" + profile.phone.replace(/[^+0-9]/g, "")}>{profile.phone}</a>
        </p>
      )}
      <dialog
        className="contact-dialog"
        aria-labelledby="contact-title"
        ref={dialog}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="contact-inner">
          <Button
            variant="ghost"
            className="portfolio-control link close-contact"
            onClick={() => dialog.current?.close()}
          >
            Close ×
          </Button>
          <p className="label">Choose your channel</p>
          <h3 id="contact-title">Start a conversation.</h3>
          <div className="contact-grid">
            {channels.map(
              ([name, url]) =>
                url && (
                  <Button asChild variant="ghost" className="portfolio-control pill" key={name}>
                    <a
                      href={url}
                      {...(url.startsWith("https:") ? { target: "_blank", rel: "noreferrer" } : {})}
                    >
                      {name}
                    </a>
                  </Button>
                ),
            )}
          </div>
          <Button
            variant="ghost"
            className="portfolio-control pill primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(profile.email);
                setCopied(true);
                setCopyError(false);
              } catch {
                setCopied(false);
                setCopyError(true);
              }
            }}
          >
            {copied ? "Copied ✓" : "Copy email address"}
          </Button>
          <p aria-live="polite">
            {copied
              ? "Email copied to clipboard."
              : copyError
                ? `Could not copy. ${profile.email}`
                : profile.email}
          </p>
        </div>
      </dialog>
    </>
  );
}
