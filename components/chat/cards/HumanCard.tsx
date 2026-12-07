"use client";

import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { Check, Phone } from "@phosphor-icons/react";
import { useId, useState } from "react";
import { cardState, chatId, saveCardState } from "../storage";
import { ToolStatus } from "./ToolStatus";

type Reason = "user_request" | "unknown_answer" | "model_error";

/** "Leave your number and a real person calls you back", as on the site. Saves only on submit. */
export function HumanForm({
  reason,
  topic = "",
  experienceSlug,
  storageKey,
}: {
  reason: Reason;
  topic?: string;
  experienceSlug?: string;
  /** Remember "sent" across reloads under this key (the tool call id). */
  storageKey?: string;
}) {
  const [restored] = useState(() => {
    const c = storageKey ? cardState(storageKey) : undefined;
    return c?.kind === "callback" ? c : undefined;
  });
  const ids = useId();
  const [name, setName] = useState(restored?.name ?? "");
  const [phone, setPhone] = useState(restored?.phone ?? "");
  const [note, setNote] = useState(topic);
  const [state, setState] = useState<"edit" | "saving" | "done">(restored ? "done" : "edit");
  const [error, setError] = useState<{ field?: string; message: string }>();

  async function submit() {
    setState("saving");
    setError(undefined);
    try {
      const res = await fetch("/api/callbacks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, phone, topic: note, reason, experienceSlug, chatId: chatId() }),
      });
      const body = await res.json();
      if (!res.ok || !body.ok) {
        setError({ field: body.field, message: body.message ?? "We couldn't send your request." });
        setState("edit");
        return;
      }
      if (storageKey) saveCardState(storageKey, { kind: "callback", name, phone });
      setState("done");
    } catch {
      setError({ message: "We couldn't reach the server. Please try again." });
      setState("edit");
    }
  }

  if (state === "done") {
    return (
      <section className="gc-card" aria-live="polite">
        <div className="gc-card-body gc-done">
          <span className="gc-tick" aria-hidden="true">
            <Check weight="bold" />
          </span>
          <h4>Thanks, {name.split(" ")[0]}.</h4>
          <p className="gc-muted">A real person from our team will call you back on {phone}.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="gc-card" aria-label="Request a call back">
      <form
        className="gc-card-body gc-book"
        style={{ display: "flex", flexDirection: "column", gap: 12 }}
        onSubmit={(ev) => {
          ev.preventDefault();
          void submit();
        }}
      >
        <div className="gc-book-head">
          <span className="gc-tick" aria-hidden="true" style={{ background: "var(--mist)", color: "var(--ink)" }}>
            <Phone />
          </span>
          <div>
            <p className="gc-label">Talk to a person</p>
            <h4>Request a call back</h4>
          </div>
        </div>
        <div className="gc-field">
          <label className="gc-label" htmlFor={`${ids}-name`}>Name</label>
          <input id={`${ids}-name`} className="gc-input-box" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} aria-invalid={error?.field === "name"} />
        </div>
        <div className="gc-field">
          <label className="gc-label" htmlFor={`${ids}-phone`}>Phone (with country code)</label>
          <input id={`${ids}-phone`} className="gc-input-box" type="tel" inputMode="tel" autoComplete="tel" required placeholder="+971 50 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={error?.field === "phone"} />
        </div>
        <div className="gc-field">
          <label className="gc-label" htmlFor={`${ids}-topic`}>What should we call about?</label>
          <input id={`${ids}-topic`} className="gc-input-box" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
        </div>
        {error && (
          <p className="gc-error-text" role="alert">
            {error.message}
          </p>
        )}
        <button type="submit" className="btn btn-dark gc-btn" disabled={state === "saving" || !name.trim() || !phone.trim()}>
          {state === "saving" ? "Sending…" : "Call me back"}
        </button>
      </form>
    </section>
  );
}

type Args = { reason?: string; topic?: string };

export const HumanCard: ToolCallMessagePartComponent<Args, unknown> = ({ args, result, status, toolCallId }) => {
  if (!result) return <ToolStatus status={status} label="Getting a person" />;
  const reason: Reason = args.reason === "user_request" ? "user_request" : "unknown_answer";
  return <HumanForm storageKey={toolCallId} reason={reason} topic={args.topic ?? ""} />;
};
