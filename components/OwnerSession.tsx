"use client";
import { useState, useRef, useEffect, type ReactNode } from "react";
import { Download, Eye, LogOut, PenLine } from "lucide-react";
import { session, post, api } from "./adminApi";

export default function OwnerSession({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<"checking" | "open" | "locked" | "retry">("checking");
  const [preview, setPreview] = useState(false),
    [message, setMessage] = useState("");
  const closing = useRef(false);
  // No editor is rendered until the Worker has confirmed the cookie.
  useEffect(() => {
    let gone = false,
      timeout = 0,
      request = 0;
    const lock = () => {
      if (gone || closing.current) return;
      closing.current = true;
      setScreen("locked");
      window.setTimeout(() => location.replace("/admin"), 50);
    };
    const check = async () => {
      if (closing.current) return;
      const id = ++request;
      try {
        const data = await session();
        if (gone || id !== request || closing.current) return;
        if (!data.owner) return lock();
        window.clearTimeout(timeout);
        timeout = window.setTimeout(lock, Math.max(0, data.expires - Date.now()));
        setScreen("open");
      } catch {
        if (id === request) lock();
      }
    };
    const channel =
      typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("studio-session") : null;
    if (channel) channel.onmessage = lock;
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setScreen("checking");
        void check();
      }
    };
    window.addEventListener("studio:locked", lock);
    window.addEventListener("pageshow", restored);
    window.addEventListener("focus", check);
    const timer = setInterval(check, 60000);
    void check();
    return () => {
      gone = true;
      channel?.close();
      window.clearTimeout(timeout);
      clearInterval(timer);
      window.removeEventListener("studio:locked", lock);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", restored);
    };
  }, []);
  async function leave() {
    closing.current = true;
    setScreen("locked");
    try {
      await post("/api/session/logout", { logout: true });
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("studio-session");
        channel.postMessage("locked");
        channel.close();
      }
      location.replace("/");
    } catch {
      setScreen("retry");
    }
  }
  async function download() {
    try {
      const data = await api("export");
      const file = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.href = file;
      link.download = "portfolio-published.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(file), 2000);
      setMessage("Exported the published version. Drafts and requests stay private.");
    } catch (e) {
      setMessage((e as Error).message);
    }
  }
  if (screen !== "open")
    return (
      <main className="studio login">
        {screen === "retry" ? (
          <div role="alert">
            Editor locked. Reconnect to revoke this session.{" "}
            <button onClick={leave}>Retry log out</button>
          </div>
        ) : (
          <p role="status">{screen === "checking" ? "Checking session…" : "Locking studio…"}</p>
        )}
      </main>
    );
  return (
    <div className={"studio" + (preview ? " previewing" : "")}>
      <header className="studio-bar">
        <a
          href="/"
          className="brand"
          title="Open portfolio in a new tab"
          target="_blank"
          rel="noreferrer"
        >
          AK<span>.</span>dev
        </a>
        <button
          onClick={() => {
            setPreview(!preview);
            setMessage("");
          }}
        >
          {preview ? <PenLine /> : <Eye />}
          {preview ? "Edit Mode" : "Preview Public View"}
        </button>
        {!preview && (
          <button onClick={download}>
            <Download />
            Export JSON
          </button>
        )}
        <button onClick={leave}>
          <LogOut />
          Log Out
        </button>
      </header>
      {message && (
        <div className="export-status" role="status">
          {message}
          <button onClick={() => setMessage("")}>Dismiss</button>
        </div>
      )}
      {preview && <iframe src="/" title="Published portfolio" className="public-preview" />}
      <div hidden={preview}>{children}</div>
    </div>
  );
}
