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
  const [cards, setCards] = useState<Card[]>([]),
    [filter, setFilter] = useState(""),
    [error, setError] = useState(""),
    [showAll, setShowAll] = useState(false);
  useEffect(() => {
    api("knowledge/library")
      .then(setCards)
      .catch((e) => setError(e.message));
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
      <label>
        Find a concept{" "}
        <input
          type="search"
          value={filter}
          onChange={(event) => { setFilter(event.target.value); setShowAll(false); }}
          placeholder="Try cells, capacity, scripts…"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="knowledge-grid">
        {shown.length ? (
          (showAll ? shown : shown.slice(0, filter ? 6 : 3)).map((card) => (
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
          ))
        ) : (
          <div className="card empty">
            <h2>No reviewed explanations yet.</h2>
            <p>
              Finish an exercise, explain it in your own words, and submit it
              for review.
            </p>
          </div>
        )}
      </div>
      {shown.length > (filter ? 6 : 3) && <button className="text-button library-reveal" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>{showAll ? "Show fewer explanations" : `Explore all ${shown.length} explanations`}</button>}
    </section>
  );
}
