"use client";
import { useEffect, useState } from "react";
import { api } from "./platform";
type Card = {
  id: string;
  title: string;
  concept: string;
  body: string;
  alias: string | null;
  source: { title: string; url: string };
  updatedAt: string;
};
export default function KnowledgeLibrary() {
  const [cards, setCards] = useState<Card[]>([]);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => {
    api("knowledge/library")
      .then(setCards)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  const shown = cards.filter((card) =>
    `${card.concept} ${card.title} ${card.body}`
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );
  return (
    <section className="page knowledge-library">
      <p className="eyebrow">EXPLANATIONS FROM BUILDERS</p>
      <h1>Knowledge grows when it is shared.</h1>
      <p className="subtitle">
        Learner-written explanations, checked by a human reviewer and linked to
        the source. Private work stays with its author.
      </p>
      {cards.length > 0 && (
        <label>
          Find a concept{" "}
          <input
            type="search"
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
              setShowAll(false);
            }}
            placeholder="Try cells, capacity, scripts…"
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p className="help">Loading reviewed explanations…</p>
      ) : cards.length === 0 && !error ? (
        <section
          className="card knowledge-sample"
          aria-labelledby="knowledge-sample-title"
        >
          <span className="tag">ILLUSTRATIVE SAMPLE · CELL MODEL</span>
          <h2 id="knowledge-sample-title">
            What happens when a counter changes?
          </h2>
          <p className="knowledge-body">
            A CKB transaction consumes the old live cell, making it dead, and
            creates an output cell with the counter’s next value. The old cell
            remains in chain history but cannot be spent again. The new output
            is the live state a later transaction can use.
          </p>
          <a
            href="https://docs.nervos.org/docs/basics/concepts/cell-model"
            target="_blank"
            rel="noreferrer"
          >
            Read the official Cell Model source ↗
          </a>
          <details className="knowledge-sample-steps">
            <summary>See how a shared explanation gets stronger</summary>
            <div>
              <b>Tutor question</b>
              <p>
                If the old cell is immutable, where does the next counter value
                live?
              </p>
            </div>
            <div>
              <b>Peer challenge</b>
              <p>
                Does “dead” mean the previous value disappears, or only that the
                cell cannot be spent again?
              </p>
            </div>
            <div>
              <b>Revised synthesis</b>
              <p>
                The spent cell stays in history as the old version. It is no
                longer a spendable input; the new output carries the current
                value.
              </p>
            </div>
            <p className="help">
              This example is authored for the interface. Real learner
              explanations stay private until independently completed,
              submitted, and reviewed by a human.
            </p>
          </details>
        </section>
      ) : shown.length ? (
        <>
          <div className="knowledge-grid">
            {(showAll ? shown : shown.slice(0, filter ? 6 : 3)).map((card) => (
              <article className="card knowledge-card" key={card.id}>
                <span className="tag">{card.concept}</span>
                <h2>{card.title}</h2>
                <p className="knowledge-body">{card.body}</p>
                <p className="help">
                  {card.alias ? `By ${card.alias} · ` : ""}Reviewed explanation
                </p>
                <a href={card.source.url} target="_blank" rel="noreferrer">
                  Check the CKB source ↗
                </a>
              </article>
            ))}
          </div>
          {shown.length > (filter ? 6 : 3) && (
            <button
              className="text-button library-reveal"
              aria-expanded={showAll}
              onClick={() => setShowAll(!showAll)}
            >
              {showAll
                ? "Show fewer explanations"
                : `Explore all ${shown.length} explanations`}
            </button>
          )}
        </>
      ) : (
        <div className="card empty">
          <h2>No matching explanations.</h2>
          <p>Try another concept or exercise title.</p>
        </div>
      )}
    </section>
  );
}
