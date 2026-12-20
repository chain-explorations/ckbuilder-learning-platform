"use client";

import { useEffect, useState, type FormEvent } from "react";

const storageKey = "ckbuilder:ckb-ai-token";

export default function CkbAiTokenSettings({
  notify,
}: {
  notify: (message: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sync = () => {
      try {
        setSaved(Boolean(window.localStorage.getItem(storageKey)));
      } catch {
        setSaved(false);
        notify("Browser storage is unavailable. The token cannot be saved here.");
      }
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [notify]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = draft.trim();
    if (!token) return;
    try {
      window.localStorage.setItem(storageKey, token);
      setDraft("");
      setSaved(true);
      notify("CKB AI token saved in this browser.");
    } catch {
      notify("Browser storage is unavailable. The token was not saved.");
    }
  }

  function remove() {
    try {
      window.localStorage.removeItem(storageKey);
      setDraft("");
      setSaved(false);
      notify("CKB AI token removed from this browser.");
    } catch {
      notify("Browser storage is unavailable. The token could not be removed.");
    }
  }

  return (
    <section className="card ckb-ai-settings" aria-labelledby="ckb-ai-settings-title">
      <p className="eyebrow">PERSONAL AI ACCESS</p>
      <h2 id="ckb-ai-settings-title">CKB AI token</h2>
      <p>Use your personal token for AI tutoring in this browser. CKBuilder sends it through its tutor endpoint to the configured AI provider for each question.</p>
      <p className="ckb-ai-token-status" role="status">
        <span className={saved ? "green-dot" : ""} />
        {saved ? "Token saved in this browser" : "No token saved"}
      </p>
      <form onSubmit={save}>
        <label htmlFor="ckb-ai-token-input">{saved ? "Replace token" : "Add token"}</label>
        <input
          id="ckb-ai-token-input"
          type="password"
          autoComplete="off"
          spellCheck={false}
          maxLength={4096}
          placeholder="Paste your CKB AI token"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <div className="ckb-ai-token-actions">
          <button className="button dark" type="submit" disabled={!draft.trim()}>
            {saved ? "Save replacement" : "Save token"}
          </button>
          {saved && (
            <button className="button outlined" type="button" onClick={remove}>
              Remove token
            </button>
          )}
        </div>
      </form>
      <p className="help">
        Stored only in this browser profile, separate from your wallet and CKBuilder
        database. The token is used when you ask the tutor and a compatible AI endpoint and model are configured;
        it is not included in saved messages. Avoid saving it on a shared computer.
      </p>
    </section>
  );
}
