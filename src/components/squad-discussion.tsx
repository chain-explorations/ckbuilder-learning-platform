"use client";
import { useCallback, useEffect, useState } from "react";
import type { PublicExercise } from "@/lib/types";
import { api } from "./platform";
type Post = {
  id: string;
  exercise_id: string;
  phase: "claim" | "challenge" | "synthesis";
  parent_id: string | null;
  body: string;
  created_at: string;
  alias: string;
  mine: boolean;
};
type Composer = { phase: Post["phase"]; parentId: string | null };
export default function SquadDiscussion({
  squadId,
  exercises,
  notify,
}: {
  squadId: string;
  exercises: PublicExercise[];
  notify: (s: string) => void;
}) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [exerciseId, setExerciseId] = useState("m1-1");
  const [composer, setComposer] = useState<Composer>({
    phase: "claim",
    parentId: null,
  });
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      api("squads/discussion?squadId=" + squadId)
        .then(setPosts)
        .catch((e) => notify(e.message)),
    [squadId, notify],
  );
  useEffect(() => {
    load();
  }, [load]);
  const filtered = posts.filter((p) => p.exercise_id === exerciseId);
  const claims = filtered.filter((p) => p.phase === "claim");
  const selected = exercises.find((e) => e.id === exerciseId);
  function reply(phase: Post["phase"], parentId: string) {
    setComposer({ phase, parentId });
    setBody("");
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await api("squads/discussion", {
        squadId,
        exerciseId,
        phase: composer.phase,
        parentId: composer.parentId,
        body,
      });
      setBody("");
      setComposer({ phase: "claim", parentId: null });
      await load();
      notify("Added to your squad's discussion.");
    } catch (error) {
      notify((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="squad-discussion">
      <p className="eyebrow">THIS WEEK'S CONCEPT DISCUSSION</p>
      <h3>Make a claim. Challenge it. Revise the model.</h3>
      <p className="help">
        Only squad members can read these posts. Code and tutor conversations
        are not shared. Discussion earns no XP.
      </p>
      <label>
        Choose an authored exercise
        <select
          value={exerciseId}
          onChange={(event) => {
            setExerciseId(event.target.value);
            setComposer({ phase: "claim", parentId: null });
          }}
        >
          {exercises.map((exercise) => (
            <option key={exercise.id} value={exercise.id}>
              {exercise.title}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <p className="help">
          {selected.prompt}{" "}
          <a href={selected.sources[0]?.url} target="_blank" rel="noreferrer">
            Source ↗
          </a>
        </p>
      )}
      <div className="discussion-threads">
        {claims.length === 0 && (
          <p className="help">
            No claim yet for this exercise. Start with an explanation someone
            can test.
          </p>
        )}
        {claims.map((claim) => (
          <article className="discussion-claim" key={claim.id}>
            <b>{claim.alias} · claim</b>
            <p>{claim.body}</p>
            {!claim.mine && (
              <button
                className="text-button"
                onClick={() => reply("challenge", claim.id)}
              >
                Challenge this claim
              </button>
            )}
            {filtered
              .filter(
                (p) => p.parent_id === claim.id && p.phase === "challenge",
              )
              .map((challenge) => (
                <div className="discussion-reply" key={challenge.id}>
                  <b>{challenge.alias} · challenge</b>
                  <p>{challenge.body}</p>
                  {claim.mine &&
                    !filtered.some(
                      (p) =>
                        p.parent_id === challenge.id && p.phase === "synthesis",
                    ) && (
                      <button
                        className="text-button"
                        onClick={() => reply("synthesis", challenge.id)}
                      >
                        Write a synthesis
                      </button>
                    )}
                  {filtered
                    .filter(
                      (p) =>
                        p.parent_id === challenge.id && p.phase === "synthesis",
                    )
                    .map((synthesis) => (
                      <div className="discussion-synthesis" key={synthesis.id}>
                        <b>{synthesis.alias} · synthesis</b>
                        <p>{synthesis.body}</p>
                      </div>
                    ))}
                </div>
              ))}
          </article>
        ))}
      </div>
      <form onSubmit={submit}>
        <label>
          {composer.phase === "claim"
            ? "Your claim"
            : composer.phase === "challenge"
              ? "Your counterexample or question"
              : "Your revised explanation"}
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            minLength={30}
            maxLength={1200}
            required
            placeholder={
              composer.phase === "claim"
                ? "Explain the mechanism and give one example…"
                : composer.phase === "challenge"
                  ? "What case might break this explanation?"
                  : "What changed in your understanding?"
            }
          />
        </label>
        <div className="knowledge-actions">
          <button
            className="button outlined"
            disabled={busy || body.trim().length < 30}
          >
            {composer.phase === "claim"
              ? "Post claim"
              : composer.phase === "challenge"
                ? "Post challenge"
                : "Post synthesis"}
          </button>
          {composer.phase !== "claim" && (
            <button
              type="button"
              className="text-button"
              onClick={() => setComposer({ phase: "claim", parentId: null })}
            >
              Cancel reply
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
