"use client";
import { useEffect, useRef, useState } from "react";
import Editor, { loader } from "@monaco-editor/react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Code2,
  Download,
  FileCode2,
  Lightbulb,
  Play,
  Plus,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Terminal,
  TestTube2,
  X,
} from "lucide-react";
import { zipSync, strToU8 } from "fflate";
import type { PublicExercise } from "@/lib/types";
import { api } from "./platform";
import ChainProject from "./chain-project";
import TransactionInspector from "./transaction-inspector";
import KnowledgeStudio from "./knowledge-studio";
import { capacityTrace } from "@/lib/capacity-trace";
import { guestWorkspaceKey, parseGuestWorkspace, starterFiles } from "@/lib/guest-workspace";
loader.config({ paths: { vs: "/monaco/vs" } });
const previewOrigin =
  process.env.NEXT_PUBLIC_PREVIEW_ORIGIN || "http://localhost:3027";
type Props = {
  exercise: PublicExercise;
  playground?: boolean;
  authenticated: boolean;
  onProgress: () => Promise<unknown>;
  onNotice: (s: string) => void;
  onNext: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onBrowseVideos: (topic?: string) => void;
};
export default function Workspace({
  exercise: e,
  playground = false,
  authenticated,
  onProgress,
  onNotice,
  onNext,
  onDirtyChange,
  onBrowseVideos,
}: Props) {
  const [language, setLanguage] = useState(e.language),
    [files, setFiles] = useState<Record<string, string>>({
      [e.language === "typescript" ? "main.ts" : "main.rs"]: e.starter,
    }),
    [selected, setSelected] = useState(
      e.language === "typescript" ? "main.ts" : "main.rs",
    ),
    [answer, setAnswer] = useState(""),
    [output, setOutput] = useState("Run your code to see what happens."),
    [result, setResult] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(false),
    [dirty, setDirty] = useState(false),
    [bottom, setBottom] = useState("Console"),
    [outputOpen, setOutputOpen] = useState(!playground),
    [focusMode, setFocusMode] = useState(false),
    [question, setQuestion] = useState(""),
    [messages, setMessages] = useState<{ role: string; text: string }[]>([]),
    [thinking, setThinking] = useState(false),
    [insight, setInsight] = useState<any>(null),
    [lessonNote, setLessonNote] = useState<{body:string;alias:string|null;source:{url:string;title:string}}|null>(null),
    [input, setInput] = useState(
      e.sampleInput ||
        '{"dataBytes": 0, "lockArgsBytes": 20, "typeArgsBytes": null}',
    ),
    [revision, setRevision] = useState(0);
  const [guestAvailable, setGuestAvailable] = useState(false);
  const [prediction, setPrediction] = useState("");
  const [predictionShown, setPredictionShown] = useState(false);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);
  const saving = useRef(false),
    latestFiles = useRef(files);
  latestFiles.current = files;
  const frame = useRef<HTMLIFrameElement>(null),
    poll = useRef<ReturnType<typeof setTimeout> | null>(null),
    runId = useRef(""),
    active = useRef(true);
  const workspaceId = playground ? "playground-" + e.id : e.id;
  const guestAnswerKey = `ckbuilder:guest-answer:${e.id}`;
  useEffect(() => {
    if (authenticated)
      api("tutor?exerciseId=" + e.id)
        .then(setMessages)
        .catch(() => {});
  }, [authenticated, e.id]);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      if (poll.current) clearTimeout(poll.current);
    };
  }, []);
  useEffect(() => {
    setLoaded(false);
    setDirty(false);
    setResult(null);
    setInsight(null);
    setAnswer("");
    setMessages([]);
    setLanguage(e.language);
    const entry = e.language === "typescript" ? "main.ts" : "main.rs";
    setSelected(entry);
    setFiles(starterFiles(e));
    setRevision(0);
    let valid = true;
    if (!playground && e.kind !== "code" && e.kind !== "checkpoint") {
      try { setAnswer((window.localStorage.getItem(guestAnswerKey) || "").slice(0, 10000)); } catch {}
    }
    let guestFiles: Record<string, string> | null = null;
    try { guestFiles = parseGuestWorkspace(window.localStorage.getItem(guestWorkspaceKey(workspaceId))); } catch {}
    setGuestAvailable(Boolean(guestFiles));
    if (authenticated)
      api("workspace?id=" + workspaceId)
        .then((w) => {
          if (!valid) return;
          if (w) {
            setFiles(w.files);
            setSelected(Object.keys(w.files)[0]);
            setRevision(w.revision);
          } else if (guestFiles) {
            setFiles(guestFiles);
            setSelected(Object.keys(guestFiles)[0]);
            setDirty(true);
          }
          setLoaded(true);
        })
        .catch((err) => {
          onNotice(err.message);
          if (valid) setLoaded(true);
        });
    else {
      if (guestFiles) {
        setFiles(guestFiles);
        setSelected(Object.keys(guestFiles)[0]);
      }
      setLoaded(true);
    }
    return () => {
      valid = false;
    };
  }, [e.id, e.starter, e.language, authenticated, workspaceId, onNotice]);
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (
        event.origin !== previewOrigin ||
        event.source !== frame.current?.contentWindow ||
        event.data?.id !== runId.current
      )
        return;
      if (event.data.type === "result") {
        setOutput(event.data.output);
        setBusy(false);
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);
  async function save(automatic = false) {
    if (saving.current) return;
    if (!authenticated) {
      try {
        window.localStorage.setItem(guestWorkspaceKey(workspaceId), JSON.stringify(files));
        setDirty(false);
        setGuestAvailable(true);
        if (!automatic) onNotice("Saved in this browser. Sign in to keep this work with your account.");
      } catch {
        onNotice("Browser storage is unavailable. Export your files to keep them.");
      }
      return;
    }
    saving.current = true;
    try {
      const r = await api("workspace", { id: workspaceId, files, revision });
      setRevision(r.revision);
      if (latestFiles.current === files) setDirty(false);
      if (guestAvailable) {
        try { window.localStorage.removeItem(guestWorkspaceKey(workspaceId)); } catch {}
        setGuestAvailable(false);
      }
      if (!automatic) onNotice("Workspace saved.");
    } catch (err) {
      onNotice((err as Error).message);
    } finally {
      saving.current = false;
    }
  }
  useEffect(() => {
    if (!loaded || !dirty) return;
    const timer = setTimeout(() => save(true), 1500);
    return () => clearTimeout(timer);
  }, [authenticated, loaded, dirty, files, revision]);
  function editFiles(next: Record<string, string>) {
    setFiles(next);
    setDirty(true);
    if (!authenticated) {
      try { window.localStorage.setItem(guestWorkspaceKey(workspaceId), JSON.stringify(next)); }
      catch { /* Export remains available when browser storage is blocked. */ }
    }
  }
  function rememberAnswer(value: string) {
    setAnswer(value);
    try { window.localStorage.setItem(guestAnswerKey, value); } catch {}
  }
  useEffect(() => {
    const before = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
      }
    };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty]);
  function update(value: string) {
    editFiles({ ...files, [selected]: value });
  }
  function importGuest() {
    let local: Record<string, string> | null = null;
    try { local = parseGuestWorkspace(window.localStorage.getItem(guestWorkspaceKey(workspaceId))); } catch {}
    if (!local) return onNotice("No local draft is available.");
    if (dirty && !window.confirm("Replace the current unsaved files with your browser draft?")) return;
    setFiles(local);
    setSelected(Object.keys(local)[0]);
    setDirty(true);
    onNotice("Browser draft loaded. Save to attach it to your account.");
  }
  function addFile() {
    const name = window.prompt(
      "Source file name (for example helpers.ts or notes.md):",
    );
    if (!name) return;
    if (
      !/^(?!.*\.\.)[\w/-]+\.(ts|rs|md|txt)$/.test(name) ||
      files[name] !== undefined
    ) {
      onNotice("Use a new .ts, .rs, .md or .txt source file name.");
      return;
    }
    editFiles({ ...files, [name]: "" });
    setSelected(name);
  }
  function reset() {
    if (
      !window.confirm(
        "Reset this workspace to the starter? Export or save any work you want to keep first.",
      )
    )
      return;
    const name = language === "typescript" ? "main.ts" : "main.rs";
    editFiles({ [name]: e.starter });
    setSelected(name);
    setResult(null);
  }
  function download() {
    const zip = zipSync(
      Object.fromEntries(
        Object.entries(files).map(([name, content]) => [
          name,
          strToU8(content),
        ]),
      ),
    );
    const url = URL.createObjectURL(
      new Blob([new Uint8Array(zip)], { type: "application/zip" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `ckbuilder-${workspaceId}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  }
  async function run() {
    setPredictionShown(true);
    setBottom("Console");
    setOutputOpen(true);
    setBusy(true);
    setResult(null);
    if (language !== "typescript") {
      await submit("run");
      return;
    }
    try {
      const value = JSON.parse(input);
      runId.current = crypto.randomUUID();
      frame.current?.contentWindow?.postMessage(
        { type: "run", id: runId.current, files, input: value },
        previewOrigin,
      );
      setOutput("Running in a separate-origin browser sandbox…");
      const id = runId.current;
      setTimeout(() => {
        if (active.current && runId.current === id) {
          setBusy(false);
          setOutput((v) =>
            v.startsWith("Running in")
              ? "Preview unavailable. Start the separate preview service on port 3027, then try again."
              : v,
          );
        }
      }, 15000);
    } catch (err) {
      setOutput("Check the sample input: " + (err as Error).message);
      setBusy(false);
    }
  }
  async function submit(kind = "submit") {
    if (!authenticated) {
      setBusy(false);
      onNotice(
        "Sign in to use authoritative grading and earn XP. Browser previews remain available.",
      );
      return;
    }
    setBusy(true);
    setBottom("Tests");
    setOutputOpen(true);
    try {
      const r = await api("submit", {
        exerciseId: e.id,
        files,
        requestKey: crypto.randomUUID(),
        kind,
      });
      setResult({ feedback: "Queued for isolated verification…" });
      const check = async () => {
        if (!active.current) return;
        try {
          const job = await api("job?id=" + r.id);
          if (["queued", "running"].includes(job.status)) {
            setResult({
              feedback:
                job.status === "queued"
                  ? "Waiting for a grader…"
                  : "Compiling and verifying…",
            });
            poll.current = setTimeout(check, 1200);
            return;
          }
          setResult(job.result);
          if (!job.result?.passed) loadInsight();
          setOutput(
            job.result?.diagnostics || job.result?.feedback || "Run finished",
          );
          setBusy(false);
          await onProgress();
        } catch (err) {
          setBusy(false);
          onNotice((err as Error).message);
        }
      };
      await check();
    } catch (err) {
      setBusy(false);
      setResult({ feedback: (err as Error).message });
    }
  }
  async function answerQuestion() {
    if (!authenticated) {
      if (e.kind === "explain") {
        setResult({ passed: false, feedback: "Your reflection stays on this page. Sign in to save it and get coaching." });
        return;
      }
      try {
        setResult(await api("practice-check", { exerciseId: e.id, answer }));
      } catch {
        setResult({ passed: false, feedback: "Choice recorded for practice. Sign in for a verified result and progress." });
      }
      return;
    }
    try {
      const r = await api("answer", {
        exerciseId: e.id,
        answer,
        requestKey: crypto.randomUUID(),
      });
      setResult(r);
      try { window.localStorage.removeItem(guestAnswerKey); } catch {}
      if (!r.passed && e.kind === "quiz") loadInsight();
      await onProgress();
    } catch (err) {
      onNotice((err as Error).message);
    }
  }
  async function hint(reveal = false) {
    try {
      if (!authenticated) {
        setMessages((v) => [...v, { role: "assistant", text: reveal
          ? "Solutions require sign-in so your next independent attempt can be tracked."
          : e.hints[0] || e.lesson }]);
        return;
      }
      if (
        reveal &&
        !window.confirm(
          "Reveal the solution? This attempt will be practice only. You will need a fresh independent exercise for mastery.",
        )
      )
        return;
      const r = await api("hint", { exerciseId: e.id, reveal });
      setMessages((v) => [...v, { role: "assistant", text: r.text }]);
    } catch (err) {
      onNotice((err as Error).message);
    }
  }
  async function loadInsight() {
    try {
      setInsight(await api("learning/insight?exerciseId=" + e.id));
    } catch {}
  }
  async function ask(prompt?: string) {
    const text = prompt || question;
    if (!text.trim() || thinking) return;
    setQuestion("");
    setThinking(true);
    setMessages((v) => [
      ...v,
      { role: "user", text },
      { role: "assistant", text: "" },
    ]);
    if (!authenticated) {
      setMessages((v) => v.map((m, i) => i === v.length - 1
        ? { role: "assistant", text: `Start with the lesson: ${e.lesson}\n\n${e.hints[0] || "Try one small input by hand."}\n\nSign in for a tutor grounded in your files and attempts.` }
        : m));
      setThinking(false);
      return;
    }
    let personalToken = "";
    try { personalToken = window.localStorage.getItem("ckbuilder:ckb-ai-token") || ""; } catch {}
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(personalToken
            ? { "X-CKB-AI-Token": personalToken }
            : {}),
        },
        body: JSON.stringify({
          exerciseId: e.id,
          message: text,
          files: e.kind === "explain" ? { "notes.md": answer } : files,
          lastResult: result?.feedback || output,
        }),
      });
      if (!response.ok) {
        const d = await response.json();
        throw new Error(d.error);
      }
      const reader = response.body!.getReader(),
        decoder = new TextDecoder();
      let textSoFar = "";
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        textSoFar += decoder.decode(part.value, { stream: true });
        const current = textSoFar;
        setMessages((v) =>
          v.map((m, i) =>
            i === v.length - 1 ? { role: "assistant", text: current } : m,
          ),
        );
      }
    } catch (err) {
      setMessages((v) =>
        v.map((m, i) =>
          i === v.length - 1
            ? { role: "assistant", text: (err as Error).message }
            : m,
        ),
      );
    } finally {
      setThinking(false);
    }
  }
  useEffect(() => {
    let active = true;
    setLessonNote(null);
    if (!playground) api("knowledge/lesson?exerciseId=" + e.id)
      .then((note) => { if (active) setLessonNote(note); })
      .catch(() => {});
    return () => { active = false; };
  }, [e.id, playground]);
  let sampleCapacity = null;
  try {
    sampleCapacity = capacityTrace(JSON.parse(input));
  } catch {}
  const coding = playground || e.kind === "code" || e.kind === "checkpoint";
  return (
    <div className={"learning-workspace" + (playground ? " playground-workspace" : "")}>
      {!playground && <div className="workspace-title">
        <div>
          <p className="eyebrow">
            {playground
              ? "YOUR IDEAS, ROOM TO GROW"
              : `MODULE ${e.moduleId.slice(1)} · ${e.kind === "checkpoint" ? "CHECKPOINT" : e.kind.toUpperCase()}`}
          </p>
          <h1>{playground ? "Make something click." : e.title}</h1>
        </div>
        <span className="pill">
          {language === "ckb"
            ? "Rust → CKB-VM"
            : language === "rust"
              ? "Rust · host practice"
              : "TypeScript"}
          {!playground && (
            <span>
              ·{" "}
              {e.kind === "checkpoint"
                ? 100
                : e.kind === "code"
                  ? 30
                  : e.kind === "quiz"
                    ? 10
                    : 0}{" "}
              XP
            </span>
          )}
        </span>
      </div>}
      <div className={"workbench " + (!coding ? "concept-workbench" : "") + (playground ? " playground-workbench" : "") + (playground && focusMode ? " is-focused" : "")}>
        <section className="lesson-panel">
          <div className="panel-label">
            <BookLabel /> THE CHALLENGE
          </div>
          <h2>{playground ? "A blank page is a beginning." : e.title}</h2>
          <p>
            {playground
              ? "Experiment with this starter, add source files, and export a ZIP. TypeScript previews run in your browser; Rust requires the isolated grader."
              : e.prompt}
          </p>
          <div className="lesson-note">
            <Lightbulb size={18} />
            <div>
              <b>Keep this in mind</b>
              <p>{e.lesson}</p>
            </div>
          </div>
          {lessonNote && <div className="lesson-note promoted-lesson">
            <BookLabel />
            <div><b>From the builder knowledge library</b><p>{lessonNote.body}</p>
              <small>{lessonNote.alias ? `By ${lessonNote.alias} · ` : ""}Reviewed and added to this lesson · <a href={lessonNote.source.url} target="_blank" rel="noreferrer">Check source ↗</a></small>
            </div>
          </div>}
          <h3>Connect the concepts</h3>
          <div className="concept-tags">
            {e.concepts.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
          <div className="related-video">
            <span className="related-video-icon">
              <Play size={13} fill="currentColor" />
            </span>
            <div>
              <b>Want to see it explained?</b>
              <span>Explore videos related to this topic.</span>
            </div>
            <button
              aria-label="Open related CKB videos"
              title="Open related videos"
              onClick={() =>
                onBrowseVideos(
                  e.concepts.some((concept) => /cell|capacity/i.test(concept))
                    ? "Cells & capacity"
                    : e.concepts.some((concept) =>
                          /transaction|fee|witness/i.test(concept),
                        )
                      ? "Transactions"
                      : e.concepts.some((concept) =>
                            /rust|script|ckb-vm/i.test(concept),
                          )
                        ? "Scripts"
                        : e.concepts.some((concept) =>
                              /ccc|typescript/i.test(concept),
                            )
                          ? "CCC"
                          : "All topics",
                )
              }
            >
              <ArrowRight size={15} />
            </button>
          </div>
          <h3>Go to the source</h3>
          {e.sources.map((s) => (
            <a
              className="source-link"
              key={s.url}
              href={s.url}
              target="_blank"
              rel="noreferrer"
            >
              {s.title} ↗
            </a>
          ))}
          <p className="help">
            {language === "ckb"
              ? "Submission compiles a real RISC-V binary and checks CKB transaction fixtures."
              : language === "rust"
                ? "This exercise runs native Rust. It does not claim CKB-VM execution."
                : "Preview is for exploration. Server verification awards XP."}
          </p>
          {playground && <div className="prediction-panel">
            <label htmlFor="prediction">Predict the result before you run</label>
            <textarea id="prediction" value={prediction} onChange={(event) => setPrediction(event.target.value)} placeholder="What will the output contain, and why?" />
            {predictionShown && <p><b>Your prediction:</b> {prediction || "No prediction recorded."} Compare it with the console and inspector, then edit one assumption.</p>}
          </div>}
          {e.id === "m1-2" && sampleCapacity && (
            <div className="lesson-note insight-panel">
              <Lightbulb size={18} />
              <div>
                <b>Trace your sample cell</b>
                <p>
                  {sampleCapacity.base} base + {sampleCapacity.lock} lock +{" "}
                  {sampleCapacity.data} data + {sampleCapacity.type} type ={" "}
                  <strong>{sampleCapacity.total} CKB minimum</strong>.
                </p>
                <small>
                  This explains the sample input; hidden grading cases stay
                  private.
                </small>
              </div>
            </div>
          )}
          {insight && (
            <div className="lesson-note insight-panel">
              <Lightbulb size={18} />
              <div>
                <b>A question to test your model</b>
                <p>{insight.observation}</p>
                <p>{insight.question}</p>
                <a href={insight.source.url} target="_blank" rel="noreferrer">
                  Check the source ↗
                </a>
              </div>
            </div>
          )}
          <button className="text-button" onClick={() => hint(false)}>
            <Lightbulb size={15} /> Give me a hint
          </button>
          <button className="text-button muted" onClick={() => hint(true)}>
            Reveal solution
          </button>
        </section>
        {coding ? (
          <section className={"editor-panel" + (playground && !outputOpen ? " output-collapsed" : "")}>
            <div className="editor-toolbar">
              <span>
                <Code2 size={16} /> {playground ? "Workspace" : "Your solution"}{" "}
                {dirty && <i className="unsaved" title="Unsaved changes" />}
              </span>
              <div>
                {authenticated && guestAvailable && <button className="focus-toggle" onClick={importGuest} title="Load your earlier browser draft">Load browser draft</button>}
                {playground && <button className="focus-toggle" onClick={() => setFocusMode((focused) => !focused)} aria-pressed={focusMode}>
                  {focusMode ? "Show guidance" : "Focus editor"}
                </button>}
                <button
                  title="Save workspace"
                  aria-label="Save workspace"
                  onClick={() => save()}
                >
                  <Save size={16} />
                </button>
                <button
                  title="Export ZIP"
                  aria-label="Export ZIP"
                  onClick={download}
                >
                  <Download size={16} />
                </button>
                <button
                  title="Reset starter"
                  aria-label="Reset starter"
                  onClick={reset}
                >
                  <RotateCcw size={16} />
                </button>
              </div>
            </div>
            <div className="file-tabs">
              {Object.keys(files).map((name) => (
                <button
                  key={name}
                  onClick={() => setSelected(name)}
                  className={selected === name ? "selected" : ""}
                >
                  <FileCode2 size={14} />
                  {name}
                </button>
              ))}
              <button aria-label="Add source file" onClick={addFile}>
                <Plus size={15} />
              </button>
            </div>
            <div className="monaco-wrap">
              <Editor
                height="100%"
                path={workspaceId + "/" + selected}
                language={
                  selected.endsWith(".rs")
                    ? "rust"
                    : selected.endsWith(".md")
                      ? "markdown"
                      : "typescript"
                }
                theme="vs"
                value={files[selected] || ""}
                onChange={(v) => update(v || "")}
                loading={
                  <textarea
                    className="code-fallback"
                    aria-label="Code editor"
                    value={files[selected] || ""}
                    onChange={(e) => update(e.target.value)}
                  />
                }
                options={{
                  fontSize: 13,
                  fontFamily: '"SFMono-Regular", Consolas, monospace',
                  minimap: { enabled: false },
                  padding: { top: 20 },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 2,
                  wordWrap: "on",
                }}
              />
            </div>
            <div className="run-bar">
              <span>
                {dirty
                  ? "Unsaved changes"
                  : loaded
                    ? "Workspace ready"
                    : "Loading…"}
              </span>
              <div>
                <button
                  className="button outlined compact"
                  disabled={busy}
                  onClick={run}
                >
                  <Play size={14} />
                  {busy ? "Running…" : language === "typescript" ? "Run browser simulation" : authenticated ? "Run isolated grader" : "Sign in to run Rust / CKB-VM"}
                </button>
                {!playground && (
                  <button
                    className="button dark compact"
                    disabled={busy}
                    onClick={() => submit()}
                  >
                    Submit <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
            <div className="console-tabs">
              {["Console", "Tests", "Input", "Inspector"].map((b) => (
                <button
                  key={b}
                  className={bottom === b ? "selected" : ""}
                  aria-expanded={playground ? outputOpen && bottom === b : undefined}
                  aria-controls={playground ? "playground-output" : undefined}
                  onClick={() => {
                    if (playground && bottom === b) setOutputOpen((open) => !open);
                    else { setBottom(b); setOutputOpen(true); }
                  }}
                >
                  {b === "Console" ? (
                    <Terminal size={14} />
                  ) : b === "Tests" ? (
                    <TestTube2 size={14} />
                  ) : (
                    <Code2 size={14} />
                  )}{" "}
                  {b}
                </button>
              ))}
            </div>
            <div id={playground ? "playground-output" : undefined} className="console-body" role="status" hidden={playground && !outputOpen}>
              {bottom === "Input" ? (
                <>
                  <label>
                    Sample input (JSON)
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      spellCheck={false}
                    />
                  </label>
                  <small>
                    This sample matches the task's input shape. Predict the
                    output, then run. Edits affect previews, not grading.
                  </small>
                </>
              ) : bottom === "Tests" ? (
                result ? (
                  <>
                    <p>{result.feedback}</p>
                    {result.mode && <span className="pill">{result.mode}</span>}
                    {result.checks?.map((c: any) => (
                      <div className="test-result" key={c.name}>
                        {c.passed ? <Check size={14} /> : <X size={14} />}{" "}
                        {c.name} · {c.passed ? "passed" : "failed"}
                      </div>
                    ))}
                    {result.awarded > 0 && (
                      <p className="success">+{result.awarded} XP earned</p>
                    )}
                    {result.passed && (
                      <button className="text-button" onClick={onNext}>
                        Next challenge <ArrowRight size={14} />
                      </button>
                    )}
                  </>
                ) : (
                  <p>Submit your solution for independent verification.</p>
                )
              ) : bottom === "Inspector" ? (
                <>
                  <TransactionInspector output={output} />
                </>
              ) : (
                <pre>{output}</pre>
              )}
            </div>
          </section>
        ) : (
          <section className="question-panel">
            <span className="tag">
              {e.kind === "explain"
                ? "PUT IT IN YOUR OWN WORDS"
                : "CHECK YOUR UNDERSTANDING"}
            </span>
            <h2>{e.prompt}</h2>
            {e.options ? (
              <div className="answer-options">
                {e.options.map((o, i) => (
                  <button
                    className={answer === o ? "selected" : ""}
                    key={o}
                    onClick={() => rememberAnswer(o)}
                  >
                    <span>{String.fromCharCode(65 + i)}</span>
                    {o}
                  </button>
                ))}
              </div>
            ) : (
              <textarea
                aria-label="Your explanation"
                placeholder="Try explaining it to another developer…"
                value={answer}
                onChange={(e) => rememberAnswer(e.target.value)}
              />
            )}
            <button
              className="button dark"
              disabled={!answer.trim()}
              onClick={answerQuestion}
            >
              {e.kind === "explain" ? authenticated ? "Save reflection" : "Keep reflection here" : "Check my answer"}
              <ArrowRight size={15} />
            </button>
            {result && (
              <div
                className={
                  "answer-feedback " + (result.passed ? "success" : "")
                }
              >
                <p>{result.feedback}</p>
                {result.awarded > 0 && <b>+{result.awarded} XP</b>}
                <button className="text-button" onClick={onNext}>
                  Continue <ArrowRight size={15} />
                </button>
              </div>
            )}
          </section>
        )}
        <aside className="tutor-panel">
          <div className="panel-label">
            <Sparkles size={17} /> YOUR LEARNING PARTNER
          </div>
          <div className="tutor-intro">
            <span className="tutor-avatar">
              <Sparkles size={22} />
            </span>
            <h3>A nudge in the right direction.</h3>
            <p>Bring your questions, code, and “wait, why?” moments.</p>
          </div>
          <div className="tutor-messages" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={"tutor-message " + m.role}>
                <small>{m.role === "user" ? "YOU" : "CKBUILDER TUTOR"}</small>
                <pre>{m.text || "Thinking…"}</pre>
              </div>
            ))}
          </div>
          <form
            className="tutor-input"
            onSubmit={(e) => {
              e.preventDefault();
              ask();
            }}
          >
            <textarea
              aria-label="Ask the tutor"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Help me understand…"
              maxLength={4000}
            />
            <button
              aria-label="Send question"
              disabled={thinking || !question.trim()}
            >
              <Send size={17} />
            </button>
          </form>
          <p className="help">
            Guidance helps you learn. Tests verify your code.
          </p>
        </aside>
      </div>
      {authenticated && !playground && e.kind !== "explain" && (
        <KnowledgeStudio
          exercise={e}
          notify={onNotice}
          coach={(explanation) =>
            ask(
              "Please challenge this explanation with a counterexample and one question; do not write a replacement explanation: " +
                explanation,
            )
          }
        />
      )}
      {e.moduleId === "m6" && (
        <ChainProject authenticated={authenticated} notify={onNotice} />
      )}
      <iframe
        ref={frame}
        src={previewOrigin}
        title="Isolated code preview runtime"
        className="preview-frame"
        sandbox="allow-scripts allow-same-origin"
      />
    </div>
  );
}
function BookLabel() {
  return <Code2 size={16} />;
}
