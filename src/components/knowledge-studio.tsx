"use client";
import { useEffect, useState } from "react";
import type { PublicExercise } from "@/lib/types";
import { api } from "./platform";

type Card = {
  id: string;
  body: string;
  show_alias: boolean;
  status: string;
  reviewer_note?: string | null;
} | null;
export default function KnowledgeStudio({
  exercise,
  coach,
  notify,
}: {
  exercise: PublicExercise;
  coach: (explanation: string) => void;
  notify: (message: string) => void;
}) {
  const [card, setCard] = useState<Card>(null);
  const [body, setBody] = useState("");
  const [showAlias, setShowAlias] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    api("knowledge/mine?exerciseId=" + exercise.id)
      .then((v: Card) => {
        if (active) {
          setCard(v);
          setBody(v?.body || "");
          setShowAlias(v?.show_alias || false);
        }
      })
      .catch((error) => {
        if (active) notify(error.message);
      });
    return () => {
      active = false;
    };
  }, [exercise.id, notify]);
  async function save() {
    setBusy(true);
    try {
      const result = await api("knowledge/draft", {
        exerciseId: exercise.id,
        body,
        showAlias,
      });
      setCard({
        id: result.id,
        status: result.status,
        body,
        show_alias: showAlias,
      });
      notify(
        "Explanation saved privately. Submit it only when ready for review.",
      );
    } catch (error) {
      notify((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    setBusy(true);
    try {
      const result = await api("knowledge/submit", { exerciseId: exercise.id });
      setCard((previous) =>
        previous ? { ...previous, status: result.status } : previous,
      );
      notify("Submitted for human review. It is not public yet.");
    } catch (error) {
      notify((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function withdraw() {
    if (
      !window.confirm(
        "Withdraw this explanation from review or the public library?",
      )
    )
      return;
    setBusy(true);
    try {
      const result = await api("knowledge/withdraw", {
        exerciseId: exercise.id,
      });
      setCard((previous) =>
        previous
          ? {
              ...previous,
              status: result.status,
              reviewer_note: "Withdrawn by author",
            }
          : previous,
      );
      notify("Explanation withdrawn. You can revise it privately.");
    } catch (error) {
      notify((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const locked = card?.status === "pending" || card?.status === "published";
  return (
    <section
      className="card knowledge-studio"
      aria-labelledby="knowledge-studio-heading"
    >
      <p className="eyebrow">TEACH IT BACK</p>
      <h2 id="knowledge-studio-heading">What finally made this click?</h2>
      <p>
        Explain this concept to another builder in your own words. The tutor can
        challenge your reasoning. Sharing is a separate choice after an
        independent pass.
      </p>
      <label>
        Your explanation
        <textarea
          aria-label="Knowledge explanation"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          minLength={80}
          maxLength={2000}
          disabled={locked}
          placeholder="Describe the idea, why it works, and one concrete example…"
        />
      </label>
      <p className="help">
        Source for this exercise:{" "}
        <a href={exercise.sources[0]?.url} target="_blank" rel="noreferrer">
          {exercise.sources[0]?.title}
        </a>
        . Avoid including private code, wallet details, or personal information.
      </p>
      {!locked && (
        <label className="check-label">
          <input
            type="checkbox"
            checked={showAlias}
            onChange={(event) => setShowAlias(event.target.checked)}
          />{" "}
          Show my alias if this is published
        </label>
      )}
      <div className="knowledge-actions">
        <button
          className="button outlined"
          disabled={body.trim().length < 30 || busy}
          onClick={() => coach(body)}
        >
          Ask tutor to challenge this
        </button>
        {!locked && (
          <button
            className="button outlined"
            disabled={body.trim().length < 80 || busy}
            onClick={save}
          >
            Save private draft
          </button>
        )}
        {locked && (
          <button
            className="button outlined"
            disabled={busy}
            onClick={withdraw}
          >
            Withdraw explanation
          </button>
        )}
        {card?.status === "draft" && (
          <button
            className="button dark"
            disabled={
              busy || body !== card.body || showAlias !== card.show_alias
            }
            onClick={submit}
          >
            Submit for review
          </button>
        )}
      </div>
      {card?.status && (
        <p role="status">
          Status: {card.status}
          {card.reviewer_note ? ` · Reviewer: ${card.reviewer_note}` : ""}
        </p>
      )}
      {card?.status === "draft" && (
        <p className="help">
          Submitting requires a verified, unassisted pass on this exercise. A
          reviewer checks technical claims before publication.
        </p>
      )}
    </section>
  );
}
