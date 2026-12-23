"use client";
import { useState, useEffect, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { session, post } from "./adminApi";

export default function Login() {
  const [salt, setSalt] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [visible, show] = useState(false);
  useEffect(() => {
    session()
      .then((data) => {
        if (data.owner) {
          location.replace("/admin/achievements");
          return;
        }
        if (!data.salt) setError("Owner sign-in is not configured on this server.");
        else setSalt(data.salt);
      })
      .catch(() => setError("Could not reach the server. Please reload."));
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!salt || busy) return;
    setBusy(true);
    setError("");
    const field = e.currentTarget.elements.namedItem("password") as HTMLInputElement;
    const password = field.value;
    field.value = "";
    try {
      if (!window.isSecureContext) throw Error("Open this page over HTTPS or on localhost.");
      // Stretch on-device to stay within the Worker CPU budget. Treat the
      // result as a password. Send once over TLS, never cache or log it.
      const encoder = new TextEncoder();
      const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
        "deriveBits",
      ]);
      const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: 600000 },
        key,
        256,
      );
      const proof = Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
      await post("/api/session/login", { proof });
      location.replace("/admin/achievements");
    } catch (err) {
      setBusy(false);
      setError((err as Error).message);
    }
  }
  return (
    <main className="studio login">
      <form className="editor" method="post" onSubmit={submit}>
        <span className="medal">
          <LockKeyhole size={22} />
        </span>
        <p className="eyebrow">Portfolio studio</p>
        <h1>Owner sign-in</h1>
        <label htmlFor="password">Admin password</label>
        <div className="password-field">
          <input
            name="password"
            id="password"
            type={visible ? "text" : "password"}
            required
            maxLength={128}
            autoComplete="current-password"
            disabled={!salt || busy}
          />
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => show(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="gold" disabled={!salt || busy}>
          {busy ? "Signing in…" : "Sign in"} <ArrowRight />
        </button>
        <a href="/">
          <ArrowLeft size={16} />
          Back to portfolio
        </a>
      </form>
    </main>
  );
}
