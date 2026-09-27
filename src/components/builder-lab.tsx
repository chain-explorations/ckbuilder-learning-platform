"use client";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { PublicExercise } from "@/lib/types";
import { api } from "./platform";

type Challenge = {
  id: string;
  title: string;
  prompt: string;
  exerciseId: string;
  deliverable: string;
  weekStart: string;
};
type Entry = { challenge_id: string; week_start: string; artifact_url: string | null; reflection: string };

export default function BuilderLab({
  authenticated,
  exercises,
  start,
  squads,
  notify,
}: {
  authenticated: boolean;
  exercises: PublicExercise[];
  start: (exercise: PublicExercise) => void;
  squads: () => void;
  notify: (message: string) => void;
}) {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [reflection, setReflection] = useState("");
  const [artifactUrl, setArtifactUrl] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api("builder-challenge/current")
      .then((current: Challenge) => {
        setChallenge(current);
        if (authenticated) {
          api("builder-challenge/mine").then((mine: Entry[]) => {
            setEntries(mine);
            const existing = mine.find((entry) => entry.week_start.slice(0, 10) === current.weekStart);
            if (existing) {
              setReflection(existing.reflection);
              setArtifactUrl(existing.artifact_url || "");
            }
          }).catch((error) => notify(error.message));
        }
      })
      .catch((error) => notify(error.message));
  }, [authenticated, notify]);
  async function submit() {
    if (!challenge) return;
    setBusy(true);
    try {
      const entry = await api("builder-challenge/submit", {
        challengeId: challenge.id,
        reflection,
        artifactUrl,
      });
      setEntries((old) => [entry, ...old.filter((item) => item.week_start.slice(0, 10) !== challenge.weekStart)]);
      notify("Builder lab entry saved. It is private and does not award XP.");
    } catch (error) {
      notify((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const related = exercises.find((exercise) => exercise.id === challenge?.exerciseId);
  return (
    <section className="page builder-lab">
      <p className="eyebrow">KEEP BUILDING AFTER THE COURSE</p>
      <h1>One real problem each week.</h1>
      <p className="subtitle">Improve the same CKB project over time. These builder labs are practice prompts, not independently graded credentials.</p>
      {challenge && <section className="card builder-lab-focus">
        <span className="eyebrow">WEEK OF {challenge.weekStart} · BUILDER LAB</span>
        <h2>{challenge.title}</h2>
        <p>{challenge.prompt}</p>
        <p><strong>Deliverable:</strong> {challenge.deliverable}</p>
        <div className="builder-lab-actions">
          {related && <button className="button dark" onClick={() => start(related)}>Revisit the related exercise <ArrowRight size={15} /></button>}
          <button className="button outlined" onClick={squads}>Ask your squad to challenge your approach</button>
        </div>
      </section>}
      {authenticated ? <section className="card builder-lab-entry">
        <h2>Record your iteration</h2>
        <p>Describe what changed, the failure case you checked, and what you would improve next. An optional HTTPS link can point to your own repository or write-up.</p>
        <label>Artifact link (optional)<input type="url" value={artifactUrl} placeholder="https://…" onChange={(event) => setArtifactUrl(event.target.value)} /></label>
        <label>What did you change and learn?<textarea value={reflection} minLength={80} maxLength={2000} rows={6} onChange={(event) => setReflection(event.target.value)} /></label>
        <p className="help">This entry is private to your account. Links and reflections are self-reported, receive no XP, and are not presented as verified project evidence.</p>
        <button className="button dark" disabled={busy || reflection.trim().length < 80} onClick={submit}>Save this week’s iteration</button>
      </section> : <section className="card"><h2>Explore before signing in</h2><p>Connect your wallet in the learning space when you want to save a builder lab entry.</p></section>}
      {entries.length > 0 && <section className="builder-lab-history"><h2>Your recent iterations</h2>{entries.map((entry) => <article className="card" key={entry.week_start}><span className="eyebrow">WEEK OF {entry.week_start.slice(0, 10)}</span><p>{entry.reflection}</p>{entry.artifact_url && <a href={entry.artifact_url} target="_blank" rel="noopener noreferrer">Open your artifact <ArrowUpRight size={14} /></a>}</article>)}</section>}
      <section className="builder-next-steps">
        <p className="eyebrow">TAKE YOUR WORK INTO THE ECOSYSTEM</p>
        <h2>Find a useful next contribution.</h2>
        <p className="help">These links open live community sources. Check each issue or discussion for its current status and contribution rules before volunteering.</p>
        <div className="builder-next-grid">
          <a className="card" href="https://github.com/nervosnetwork/ckb/issues" target="_blank" rel="noopener noreferrer"><strong>Explore CKB issues</strong><span>Find a documented bug or improvement that matches your skills. ↗</span></a>
          <a className="card" href="https://github.com/nervosnetwork/ckb/discussions" target="_blank" rel="noopener noreferrer"><strong>Read developer discussions</strong><span>Understand current design questions before proposing a change. ↗</span></a>
          <a className="card" href="https://talk.nervos.org/" target="_blank" rel="noopener noreferrer"><strong>Join the Nervos forum</strong><span>Share your project and ask for technical feedback. ↗</span></a>
        </div>
      </section>
    </section>
  );
}
