"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, Share2 } from "lucide-react";
import { api } from "./platform";

type Portfolio = {
  id: string;
  title: string;
  explanation: string;
  files: Record<string, string>;
  receipt_hash: string;
};

export default function ProjectPortfolio({ notify }: { notify: (s: string) => void }) {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [files, setFiles] = useState<Record<string, string>>({});
  const [title, setTitle] = useState("CKB counter project");
  const [explanation, setExplanation] = useState("");
  const [showAlias, setShowAlias] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    Promise.all([api("portfolio/mine"), api("portfolio/source")])
      .then(([existing, source]) => {
        setPortfolio(existing);
        setFiles(source || {});
        if (existing) {
          setTitle(existing.title);
          setExplanation(existing.explanation);
          setShowAlias(Boolean(existing.alias));
        }
      })
      .catch((error) => notify(error.message));
  }, [notify]);
  async function publish() {
    setBusy(true);
    try {
      const result = await api("portfolio/publish", {
        title,
        explanation,
        showAlias,
      });
      setPortfolio(result);
      notify("Your project snapshot is public. You can withdraw it here.");
    } catch (error) {
      notify((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function withdraw() {
    setBusy(true);
    try {
      await api("portfolio/withdraw", {});
      setPortfolio(null);
      notify("Project page withdrawn.");
    } catch (error) {
      notify((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="portfolio-editor">
      <p className="eyebrow">YOUR BUILDER PORTFOLIO</p>
      <h3>Show what you built and why it works.</h3>
      <p>
        Publish a snapshot of your independently passed capstone checkpoint files, your explanation,
        and the committed local devnet receipt. You need an independent checkpoint
        pass and a committed counter increment first.
      </p>
      <p className="help">
        The receipt proves execution of CKBuilder’s reviewed counter contract on
        the local devnet. It does not prove that your submitted checkpoint code was
        deployed. Your checkpoint pass is verified separately by the code grader.
      </p>
      {portfolio && (
        <p>
          <a href={`/p/${portfolio.id}`} target="_blank" rel="noopener noreferrer">
            View public project <ArrowUpRight size={14} />
          </a>
        </p>
      )}
      <label>
        Project title
        <input value={title} maxLength={100} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label>
        Explain your design and one failure case
        <textarea
          value={explanation}
          minLength={80}
          maxLength={2000}
          rows={5}
          onChange={(event) => setExplanation(event.target.value)}
          placeholder="What changes between input and output cells? What must your script reject?"
        />
      </label>
      <div className="portfolio-file-preview">
        <strong>Files that will be public</strong>
        {Object.entries(files).length ? (
          Object.entries(files).map(([name, content]) => (
            <details key={name}>
              <summary>{name}</summary>
              <pre>{content}</pre>
            </details>
          ))
        ) : (
          <p>Pass the capstone checkpoint with the isolated grader to preview verified files here.</p>
        )}
      </div>
      <label className="portfolio-alias">
        <input type="checkbox" checked={showAlias} onChange={(event) => setShowAlias(event.target.checked)} />
        Show my current alias on the public page
      </label>
      <p className="help">Review the code above for personal information before publishing. Private tutor chats and wallet identity are never included.</p>
      <div className="portfolio-actions">
        <button className="button dark" disabled={busy || !Object.keys(files).length || explanation.trim().length < 80 || title.trim().length < 4} onClick={publish}>
          <Share2 size={15} /> {portfolio ? "Update public snapshot" : "Publish project snapshot"}
        </button>
        {portfolio && <button className="button outlined" disabled={busy} onClick={withdraw}>Withdraw public page</button>}
      </div>
      {portfolio && <p><a href="/?tab=Builder%20Labs">Keep building in this week’s lab →</a></p>}
    </section>
  );
}
