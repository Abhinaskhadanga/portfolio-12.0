"use client";
import { useEffect, useRef, useState } from "react";
import {
  Award,
  Check,
  Eye,
  ExternalLink,
  FilePenLine,
  LayoutGrid,
  LockKeyhole,
  PenLine,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { AchievementCard, kinds, notify, type Entry } from "./Entries";
import { parseNote, blank, dateLabel } from "./parse.mjs";

import { api } from "./adminApi";
import PortfolioEditor from "./PortfolioEditor";

type Row = { id: string; revision: number; draft: Entry; published: Entry | null; updated: string };
type Action = "publish" | "delete" | "revert" | "unpublish" | "save";
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const changed = (r: Row) => !!r.published && !eq(r.published, r.draft);
const status = (r?: Row) => (!r?.published ? "Draft" : changed(r) ? "Unpublished edits" : "Published");
const tagList = (value: string) =>
  Array.from(
    new Set(
      value
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  );
const example = "I won first place at CodeFest in May 2026 using React and Python.";
const titles = {
  publish: "Review before publishing",
  delete: "Delete this draft?",
  revert: "Discard draft changes?",
  unpublish: "Unpublish this achievement?",
  save: "Visitor preview",
};
const actions = {
  publish: "Publish achievement",
  delete: "Delete draft",
  revert: "Restore published version",
  unpublish: "Unpublish",
  save: "Back to editor",
};
const hints = {
  publish: "This will be visible to everyone under About on this site.",
  delete: "This draft will be permanently deleted.",
  revert: "The last published version will replace your draft.",
  unpublish: "The entry will disappear from the portfolio. Your draft will stay here.",
  save: "This is how your achievement will look under About.",
};
export default function Studio() {
  const [records, setRecords] = useState<Row[]>([]),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState("");
  const [id, setId] = useState(""),
    [note, setNote] = useState(""),
    [value, setValue] = useState<Entry>(blank),
    [tags, setTags] = useState("");
  const [filter, setFilter] = useState("All"),
    [query, setQuery] = useState(""),
    [tab, setTab] = useState("Achievements");
  const [message, setMessage] = useState(""),
    [err, setErr] = useState(""),
    [pending, setPending] = useState(false);
  const [review, setReview] = useState<Action>("save");
  const dialog = useRef<HTMLDialogElement>(null),
    form = useRef<HTMLFormElement>(null),
    title = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => setMessage(""), 5500);
      return () => clearTimeout(t);
    }
  }, [message]);
  const current = records.find((r) => r.id === id),
    entry = { ...value, tags: tagList(tags) };
  const dirty = !eq(entry, current?.draft || blank());
  const published = records.filter((r) => r.published).length;
  useEffect(() => {
    api("achievements")
      .then((d) => {
        setRecords(d.records);
        setReady(true);
      })
      .catch((e) => setFailed(e.message));
  }, []);
  useEffect(() => {
    if (!dirty && !note) return;
    const leave = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty, note]);
  const allowLeave = () => !(dirty || note) || confirm("Discard unsaved changes and start again?");
  function load(r?: Row, scroll = true) {
    setId(r?.id || "");
    setValue(r?.draft || blank());
    setNote("");
    setTags(r?.draft.tags.join(", ") || "");
    setErr("");
    setMessage("");
    if (scroll)
      requestAnimationFrame(() => {
        form.current?.scrollIntoView({ block: "start" });
        (r ? title.current : form.current?.querySelector("textarea"))?.focus({ preventScroll: true });
      });
  }
  function update(k: string, v: string) {
    setValue({ ...value, [k]: v });
    setMessage("");
    setErr("");
  }
  function fill() {
    if (!note.trim()) return;
    if ((dirty || current) && !confirm("Replace the fields below with details from this description?"))
      return;
    const result = parseNote(note);
    setValue(result);
    setTags(result.tags.join(", "));
    setNote("");
    setErr("");
    setMessage("Fields filled. Check the details before publishing.");
    title.current?.focus();
  }
  const validate = () => {
    if (note.trim()) {
      form.current?.querySelector("textarea")?.focus();
      setErr("Use Fill details or clear your description before continuing.");
      return false;
    }
    if (!form.current?.reportValidity()) return false;
    if (entry.link) {
      try {
        const url = new URL(entry.link);
        if (url.username || url.password || url.protocol !== "https:") throw Error();
      } catch {
        setErr("Use an HTTPS evidence link without embedded credentials.");
        return false;
      }
    }
    if (!entry.title.trim()) {
      setErr("Enter an achievement title.");
      return false;
    }
    if (entry.tags.length > 8 || entry.tags.some((t) => t.length > 32)) {
      setErr("Use up to 8 tags of 32 characters each.");
      return false;
    }
    if (
      entry.when.length === 10 &&
      (isNaN(Date.parse(entry.when)) || new Date(entry.when).toISOString().slice(0, 10) !== entry.when)
    ) {
      setErr("Use a valid calendar date.");
      return false;
    }
    setErr("");
    return true;
  };
  function preview(a: Action) {
    if ((a === "publish" || a === "save") && !validate()) return;
    setReview(a);
    dialog.current?.showModal();
  }
  async function commit(a: Action) {
    if (pending) return;
    if (a === "save" && !validate()) return;
    setPending(true);
    setMessage("");
    setErr("");
    try {
      const data = await api("achievements", {
        action: a,
        ...(current ? { id, revision: current.revision } : {}),
        ...(["save", "publish"].includes(a) ? { entry } : {}),
      });
      const r = data.record;
      setRecords((old) => [...(r ? [r] : []), ...old.filter((row) => row.id !== id)]);
      load(r, false);
      setQuery("");
      setFilter("All");
      setMessage(
        {
          publish: "Published to your portfolio.",
          save: current?.published
            ? "Changes saved privately. The published version is unchanged."
            : "Draft saved privately.",
          delete: "Draft deleted.",
          unpublish: "Unpublished and kept as a draft.",
          revert: "Published version restored.",
        }[a],
      );
      if (a === "publish" || a === "unpublish") notify();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setPending(false);
      dialog.current?.close();
    }
  }
  const visible = records.filter(
    (r) =>
      (filter === "All" || (filter === "Published" ? r.published : !r.published || changed(r))) &&
      [r.draft.title, r.draft.organization, r.draft.detail, r.draft.kind, ...r.draft.tags]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <div>
      <main className="desk">
        <p className="eyebrow">Owner only · Edit mode</p>
        <div className="studio-title">
          <h1>
            Portfolio <i>studio.</i>
          </h1>
          {ready && tab === "Achievements" && (
            <button
              className="gold"
              disabled={pending}
              onClick={() => {
                if (!allowLeave()) return;
                setTab("Achievements");
                load();
              }}
            >
              <Plus />
              New achievement
            </button>
          )}
        </div>
        {failed ? (
          <p role="alert">
            {failed} <a href="/">Return to portfolio</a>
          </p>
        ) : !ready ? (
          <p role="status">Opening your studio…</p>
        ) : (
          <>
            <div className="studio-tabs">
              {["Achievements", "Profile & portfolio"].map((t, i) => (
                <button
                  key={t}
                  aria-pressed={tab === t}
                  disabled={pending}
                  onClick={() => {
                    if (tab !== t) setTab(t);
                  }}
                >
                  {i ? <LayoutGrid /> : <Award />}
                  {t}
                </button>
              ))}
            </div>
            <div hidden={tab === "Achievements"}>
              <PortfolioEditor />
            </div>
            <div hidden={tab !== "Achievements"}>
              <div className="desk-grid">
                <aside className={records.length ? "catalog" : "catalog empty"}>
                  <div className="cat-heading">
                    <h2>Your entries</h2>
                    <span>{records.length}</span>
                  </div>
                  <label className="search-row">
                    <Search size={18} />
                    <input
                      type="search"
                      aria-label="Search entries"
                      placeholder="Search entries"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  <div className="filter-row">
                    {["All", "Drafts", "Published"].map((f, i) => (
                      <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                        {f}{" "}
                        {
                          [
                            records.length,
                            records.filter((r) => !r.published || changed(r)).length,
                            published,
                          ][i]
                        }
                      </button>
                    ))}
                  </div>
                  <div className="record-list">
                    {visible.map((r) => (
                      <button
                        key={r.id}
                        className="record"
                        aria-current={id === r.id}
                        disabled={pending}
                        onClick={() => {
                          if (r.id !== id && allowLeave()) load(r);
                        }}
                      >
                        <span className="rec-top">
                          <span data-state={status(r)}>{status(r)}</span>
                          <span>{dateLabel(r.draft.when)}</span>
                        </span>
                        <strong>{r.draft.title}</strong>
                        <small>{[r.draft.organization, r.draft.kind].filter(Boolean).join(" · ")}</small>
                      </button>
                    ))}
                    {!visible.length && (
                      <div className="no-entries">
                        <FilePenLine size={32} strokeWidth={1.3} />
                        <strong>
                          {records.length ? "No matching entries" : "Your first achievement"}
                        </strong>
                        <p>
                          {records.length
                            ? "Try another search or filter."
                            : "Save a draft to start your collection."}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="private-info">
                    <LockKeyhole size={17} />
                    <span>Only published entries appear in the portfolio. Drafts stay private.</span>
                  </div>
                </aside>
                <form
                  ref={form}
                  className="editor"
                  autoComplete="off"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void commit("save");
                  }}
                >
                  <div className="edit-heading">
                    <h2>{current ? "Edit achievement" : "New achievement"}</h2>
                    <span className="status-chip" data-state={dirty ? "Unsaved" : status(current)}>
                      {dirty ? "Unsaved" : status(current)}
                    </span>
                  </div>
                  <fieldset disabled={pending}>
                    <div className="prompt-panel">
                      <label htmlFor="quick">
                        <Sparkles />
                        Describe your achievement
                      </label>
                      <textarea
                        id="quick"
                        maxLength={1000}
                        rows={3}
                        value={note}
                        placeholder={"For example, “" + example + "”"}
                        onChange={(e) => {
                          setNote(e.target.value);
                          setMessage("");
                          setErr("");
                        }}
                      />
                      <div className="prompt-footer">
                        <small>English text is processed on this device.</small>
                        <button type="button" className="fill" disabled={!note.trim()} onClick={fill}>
                          <Sparkles />
                          Fill details
                        </button>
                      </div>
                    </div>
                    <div className="details-heading">
                      <PenLine size={16} />
                      Entry details
                    </div>
                    <div className="fields">
                      <label className="wide">
                        Title <span>Required</span>
                        <input
                          ref={title}
                          required
                          maxLength={140}
                          value={value.title}
                          onChange={(e) => update("title", e.target.value)}
                          placeholder="Achievement title"
                        />
                      </label>
                      <label>
                        Category
                        <select value={value.kind} onChange={(e) => update("kind", e.target.value)}>
                          {kinds.map((k) => (
                            <option key={k}>{k}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Date
                        <input
                          type="text"
                          value={value.when}
                          onChange={(e) => update("when", e.target.value)}
                          pattern="[0-9]{4}(-((0[1-9])|(1[0-2]))(-[0-9]{2})?)?"
                          title="Enter YYYY, YYYY-MM or YYYY-MM-DD"
                          placeholder="YYYY, YYYY-MM or YYYY-MM-DD"
                          maxLength={10}
                        />
                      </label>
                      <label className="wide">
                        Organization or event
                        <input
                          value={value.organization}
                          maxLength={120}
                          placeholder="Issuer, company or organizer"
                          onChange={(e) => update("organization", e.target.value)}
                        />
                      </label>
                      <label className="wide">
                        Description <span>{value.detail.length}/1000</span>
                        <textarea
                          rows={4}
                          value={value.detail}
                          maxLength={1000}
                          placeholder="What did you accomplish?"
                          onChange={(e) => update("detail", e.target.value)}
                        />
                      </label>
                      <label>
                        Evidence link
                        <input
                          type="url"
                          pattern="https://.+"
                          title="Use a secure https:// link"
                          maxLength={800}
                          placeholder="https://"
                          value={value.link}
                          onChange={(e) => update("link", e.target.value)}
                        />
                      </label>
                      <label>
                        Tags
                        <input
                          placeholder="React, Python, AWS"
                          maxLength={280}
                          value={tags}
                          onChange={(e) => {
                            setTags(e.target.value);
                            setMessage("");
                          }}
                        />
                      </label>
                    </div>
                    {current?.published && (
                      <details className="saved-preview">
                        <summary>Currently published</summary>
                        <AchievementCard entry={current.published} />
                        <a
                          className="viewsite"
                          href={"/#achievement-" + current.id}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View in portfolio <ExternalLink />
                        </a>
                      </details>
                    )}
                    <div className="edit-cta">
                      <button type="button" onClick={() => preview("save")}>
                        <Eye />
                        Preview
                      </button>
                      <button type="submit">
                        <Save />
                        Save draft
                      </button>
                      <button type="button" className="gold" onClick={() => preview("publish")}>
                        <Send />
                        {current?.published ? "Publish changes" : "Publish"}
                      </button>
                    </div>
                    {current && (
                      <div className="extra-actions">
                        {current.published ? (
                          <>
                            <button
                              type="button"
                              disabled={dirty || !!note}
                              onClick={() => preview("unpublish")}
                            >
                              <Undo2 />
                              Unpublish
                            </button>
                            {(changed(current) || dirty) && (
                              <button type="button" onClick={() => preview("revert")}>
                                <RotateCcw />
                                Restore published
                              </button>
                            )}
                          </>
                        ) : (
                          <button type="button" className="danger" onClick={() => preview("delete")}>
                            <Trash2 />
                            Delete draft
                          </button>
                        )}
                      </div>
                    )}
                  </fieldset>
                  {(message || err) && (
                    <div className={"toast " + (err ? "error" : "")} role={err ? "alert" : "status"}>
                      {!err && <Check />}
                      {err || message}
                      <button
                        type="button"
                        aria-label="Dismiss message"
                        onClick={() => {
                          setMessage("");
                          setErr("");
                        }}
                      >
                        <X />
                      </button>
                    </div>
                  )}
                </form>
              </div>
            </div>
          </>
        )}
      </main>
      <dialog
        ref={dialog}
        className="studio-dialog"
        aria-labelledby="review-title"
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
      >
        <div className="edit-heading">
          <h2 id="review-title">{titles[review]}</h2>
          <button
            type="button"
            aria-label="Close preview"
            disabled={pending}
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>{hints[review]}</p>
        <AchievementCard entry={review === "revert" && current?.published ? current.published : entry} />
        <div className="edit-cta">
          <button type="button" disabled={pending} onClick={() => dialog.current?.close()}>
            {review === "save" ? "Back to editor" : "Cancel"}
          </button>
          {review === "save" ? (
            <button className="gold" onClick={() => setReview("publish")}>
              Review &amp; publish
            </button>
          ) : (
            <button
              type="button"
              className={review === "delete" ? "danger" : "gold"}
              disabled={pending}
              onClick={() => commit(review)}
            >
              {pending ? "Saving…" : actions[review]}
            </button>
          )}
        </div>
      </dialog>
    </div>
  );
}
