import { useFeed } from "../Entries";
import { useEffect, useRef, useState } from "react";
import { Mic, ArrowUp, Check, Copy, RotateCcw, Sparkles, Square, X } from "lucide-react";
import { Button } from "@/components/portfolio/Button";

import { chatLimits, type ChatMessage } from "./chatRules";
import { offlineAnswer } from "./offlineAnswers";
import styles from "./Chatbot.module.css";

const suggestions = [
  "Tell me about Abhinas",
  "Explain his OPMES project",
  "What are his SAP certifications?",
  "Why should we consider him for a role?",
];
type ConversationMessage = ChatMessage & { offline?: boolean };

function Answer({ text }: { text: string }) {
  const {
    settings: { profile, projects, credentials },
  } = useFeed();
  const assistantLinks = new Set(
    [
      profile.github,
      profile.linkedin,
      profile.resume,
      ...projects.flatMap((p) => [p.github, p.demo]),
      ...credentials.flatMap((c) => [c.url, c.pdf]),
    ].filter(Boolean),
  );
  return text
    .split(/(https?:\/\/[^\s<>]+|\/Abhinas_Resume\.pdf|\/credentials\/[\w-]+\.pdf)/g)
    .map((part, index) => {
      const clean = part.replace(/[.,)\]]+$/, "");
      return assistantLinks.has(clean) ? (
        <a key={index} href={clean} target="_blank" rel="noopener noreferrer">
          {clean}
          {part.slice(clean.length)}
        </a>
      ) : (
        <span key={index}>{part}</span>
      );
    });
}

export default function Chatbot() {
  const { entries, settings } = useFeed();
  const { profile } = settings;
  const first = profile.name.split(" ")[0];
  const botName = "Ask " + first + " AI";
  const [voice, setVoice] = useState(false),
    [listening, setListening] = useState(false);
  const speech = useRef<any>(null);
  useEffect(() => {
    setVoice(!!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition));
    return () => speech.current?.abort();
  }, []);
  function dictate() {
    if (listening) {
      speech.current?.stop();
      return;
    }
    const input = new ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)();
    speech.current = input;
    input.lang = "en-IN";
    input.onresult = (e: any) => setInput(e.results[0][0].transcript);
    input.onend = () => setListening(false);
    input.onerror = () => {
      setListening(false);
      setError("Voice input unavailable. Type a question instead.");
    };
    try {
      input.start();
      setListening(true);
    } catch {
      setError("Could not start voice input.");
    }
  }
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(-1);
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController | null>(null);
  const running = useRef(false);

  const close = () => {
    speech.current?.abort();
    setOpen(false);
    launcher.current?.focus();
  };
  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);
  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, open, busy]);
  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);

  function reset() {
    request.current?.abort();
    request.current = null;
    running.current = false;
    setMessages([]);
    setInput("");
    setBusy(false);
    setError("");
    setCopied(-1);
    field.current?.focus();
  }

  async function send(question: string) {
    const q = question.trim().slice(0, chatLimits.inputCharacters);
    if (!q || running.current) return;
    running.current = true;
    setInput("");
    setError("");
    setBusy(true);
    setCopied(-1);
    const history: ConversationMessage[] = [
      ...messages.filter((m) => m.content),
      { role: "user", content: q },
    ];
    let answer = offlineAnswer(q, settings);
    const matches = entries.filter(
      (e) =>
        /achievement|latest|recent|milestone|award/i.test(q) ||
        [e.title, e.organization].some((t) => t && q.toLowerCase().includes(t.toLowerCase())),
    );
    if (matches.length)
      answer = matches
        .slice(0, 6)
        .map((e) => [e.title, e.organization, e.when, e.detail].filter(Boolean).join(" · "))
        .join("\n\n");
    else if (/achievement|milestone|award/i.test(q)) answer = offlineAnswer("certifications", settings);
    else if (answer.startsWith("The offline")) {
      const [{ retrieve }, { evidence }] = await Promise.all([
        import("./v11/twin"),
        import("./v11/evidence"),
      ]);
      const result = retrieve(q, evidence(settings), 3);
      if (result.length) answer = result.map((e) => e.title + " · " + e.text).join("\n\n");
    }
    setMessages([...history, { role: "assistant", content: answer, offline: true }]);
    running.current = false;
    setBusy(false);
  }

  return (
    <div className={styles["root"]}>
      <Button
        ref={launcher}
        variant="ghost"
        className={styles["launcher"]}
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
        aria-expanded={open}
        aria-controls="portfolio-chat"
        onClick={() => (open ? close() : setOpen(true))}
      >
        {open ? <X /> : <Sparkles />}
        <span>{open ? "Close" : botName}</span>
      </Button>
      {open && (
        <section
          id="portfolio-chat"
          className={styles["panel"]}
          role="region"
          aria-label={botName}
          data-lenis-prevent
        >
          <header className={styles["header"]}>
            <div>
              <strong>{botName}</strong>
              <small>
                {messages.at(-1)?.offline ? "Offline portfolio lookup" : "Local portfolio assistant"}
              </small>
            </div>
            <Button
              variant="ghost"
              className={styles["icon"]}
              onClick={reset}
              aria-label="New conversation"
              title="New conversation"
            >
              <RotateCcw />
            </Button>
            <Button
              variant="ghost"
              className={styles["icon"]}
              onClick={close}
              aria-label="Close chat"
              title="Close chat"
            >
              <X />
            </Button>
          </header>
          <div className={styles["history"]} aria-live="polite">
            <p className={styles["bot"]}>
              Hello! Ask me about {first}’s projects, skills, education and credentials.
            </p>
            {!messages.length && (
              <div className={styles["suggestions"]}>
                {suggestions
                  .map((q) =>
                    q
                      .replace("Abhinas", first)
                      .replace(
                        "his OPMES project",
                        settings.projects.some((p) => p.id === "layout")
                          ? "his OPMES project"
                          : "his projects",
                      ),
                  )
                  .map((q) => (
                    <Button
                      variant="ghost"
                      className={styles["suggestion"]}
                      key={q}
                      onClick={() => void send(q)}
                    >
                      {q}
                    </Button>
                  ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={m.role === "user" ? styles["user"] : styles["bot"]}
                aria-label={m.role === "assistant" ? "Assistant answer" : "Your message"}
              >
                {m.offline && <small className={styles["offline"]}>Portfolio evidence</small>}
                {m.content ? (
                  <Answer text={m.content} />
                ) : (
                  <span className={styles["typing"]} role="status">
                    Thinking…
                  </span>
                )}
                {m.role === "assistant" && m.content && (!busy || i < messages.length - 1) && (
                  <Button
                    variant="ghost"
                    className={styles["copy"]}
                    aria-label={copied === i ? "Answer copied" : "Copy answer"}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(m.content);
                        setCopied(i);
                      } catch {
                        setError("Copy unavailable in this browser.");
                      }
                    }}
                  >
                    {copied === i ? <Check /> : <Copy />}
                    {copied === i ? "Copied" : "Copy"}
                  </Button>
                )}
              </div>
            ))}
            {error && (
              <p role="alert" className={styles["error"]}>
                {error}
              </p>
            )}
            <div ref={end} />
          </div>
          <div className={styles["shortcuts"]}>
            <a href={profile.resume} target="_blank" rel="noreferrer">
              Résumé
            </a>
            <a href="#certifications" onClick={close}>
              Credentials
            </a>
            <a href="#contact" onClick={close}>
              Contact
            </a>
          </div>
          <form
            className={styles["form"]}
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <input
              ref={field}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={chatLimits.inputCharacters}
              placeholder={"Ask about " + first + "…"}
              aria-label="Your question"
            />
            {voice && (
              <Button
                type="button"
                className={styles["icon"]}
                onClick={dictate}
                aria-label="Voice input"
                aria-pressed={listening}
              >
                <Mic size={19} />
              </Button>
            )}
            {busy ? (
              <Button
                variant="ghost"
                className={styles["submit"]}
                type="button"
                onClick={() => request.current?.abort()}
                aria-label="Stop response"
                title="Stop response"
              >
                <Square />
              </Button>
            ) : (
              <Button
                variant="ghost"
                className={styles["submit"]}
                disabled={!input.trim()}
                type="submit"
                aria-label="Send question"
                title="Send question"
              >
                <ArrowUp />
              </Button>
            )}
          </form>
          <small className={styles["notice"]}>
            Answers use local portfolio records. Voice input, where available, uses your browser’s speech
            service.
          </small>
        </section>
      )}
    </div>
  );
}
