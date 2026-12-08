"use client";

import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { Check, Minus, Plus, WhatsappLogo } from "@phosphor-icons/react";
import Image from "next/image";
import { useId, useState } from "react";
import type { prepareBookingQuote } from "@/lib/ai/knowledge";
import { useChat } from "../ChatContext";
import { cardState, chatId, saveCardState } from "../storage";
import { formatDay } from "@/lib/dates";
import { bookingRequestMessage, normalizeWhatsAppNumber, whatsAppLink } from "@/lib/whatsapp";

/** Their WhatsApp number is not on the site, so it is set per deployment; no number, no button. */
const WHATSAPP_NUMBER = normalizeWhatsAppNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);
import { DatePicker } from "./DatePicker";
import { HumanForm } from "./HumanCard";
import { ToolStatus } from "./ToolStatus";

type Result = ReturnType<typeof prepareBookingQuote>;
type Saved = { reference: string; phone?: string; summary: { option: string; date: string; people: number; unitPrice: string; total: string } };

const MAX_PEOPLE = 20;
/** "Tuesday 8 December" (year only when it is not this year's). */
const longDate = (d: string, minDate: string) => formatDay(d, minDate.slice(0, 4));
/** Display only. The server recomputes the price from site.json before saving. */
const totalLike = (display: string, amount: number, people: number) => display.replace(/[\d,.]+/, (amount * people).toLocaleString("en-US"));

/**
 * The booking card. The model fills in what it knows; the user chooses the rest and presses
 * Confirm. Only that button saves anything (POST /api/bookings).
 */
export const BookingCard: ToolCallMessagePartComponent<Record<string, unknown>, Result> = ({ result, status, toolCallId }) => {
  if (!result) return <ToolStatus status={status} label="Preparing your booking" />;
  if (!result.ok) return null; // the model explains
  return <BookingForm quote={result.quote} storageKey={toolCallId} />;
};

function BookingForm({ quote, storageKey }: { quote: Extract<Result, { ok: true }>["quote"]; storageKey: string }) {
  // After a reload a sent request comes back as "Request sent", never as a form to send again.
  const [restored] = useState(() => {
    const c = cardState(storageKey);
    return c?.kind === "booking" ? (c.saved as Saved) : undefined;
  });
  const { addBookingId } = useChat();
  const e = quote.experience;
  const ids = useId();
  const [optionId, setOptionId] = useState(quote.selectedOptionId);
  const [date, setDate] = useState(quote.date);
  const [people, setPeople] = useState(quote.people);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"edit" | "saving" | "done" | "cancelled">(restored ? "done" : "edit");
  const [error, setError] = useState<{ field?: string; message: string }>();
  const [saved, setSaved] = useState<Saved | undefined>(restored);
  const [needHuman, setNeedHuman] = useState(false);

  const option = e.options.find((o) => o.id === optionId);
  const ready = Boolean(option && date && name.trim() && phone.trim());

  async function confirm() {
    if (!option || !date) return;
    setState("saving");
    setError(undefined);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ experienceSlug: e.slug, optionId, date, people, name, phone, email, chatId: chatId() }),
      });
      const body = await res.json();
      if (!res.ok || !body.ok) {
        setError({ field: body.field, message: body.message ?? "We couldn't save your booking." });
        if (res.status >= 500 || res.status === 429) setNeedHuman(true);
        setState("edit");
        return;
      }
      const sent: Saved = { ...body, phone };
      setSaved(sent);
      saveCardState(storageKey, { kind: "booking", saved: sent });
      addBookingId(body.id);
      setState("done");
    } catch {
      setError({ message: "We couldn't reach the server. Nothing was saved." });
      setNeedHuman(true);
      setState("edit");
    }
  }

  const head = (
    <div className="gc-book-head">
      <div className="gc-book-thumb">{e.image && <Image src={e.image.url} alt="" fill sizes="56px" />}</div>
      <div>
        <p className="gc-label">{state === "done" ? "Request sent" : "Booking request"}</p>
        <h4>{e.title}</h4>
      </div>
    </div>
  );

  if (state === "done" && saved) {
    return (
      <section className="gc-card gc-book" aria-live="polite">
        <div className="gc-card-body">
          {head}
          <div className="gc-done">
            <span className="gc-tick" aria-hidden="true">
              <Check weight="bold" />
            </span>
            <p className="gc-label">Reference</p>
            <p className="gc-ref">{saved.reference}</p>
          </div>
          <div className="gc-sum">
            <div>
              <span>{saved.summary.option.split(": ").pop()}</span>
              <span>{saved.summary.unitPrice} per person</span>
            </div>
            <div>
              <span>{longDate(saved.summary.date, quote.minDate)}</span>
              <span>
                {saved.summary.people} {saved.summary.people === 1 ? "person" : "people"}
              </span>
            </div>
            <div className="gc-total">
              <span>Total</span>
              <span>{saved.summary.total}</span>
            </div>
          </div>
          <p className="gc-muted">
            This is a request, not a final booking. We will confirm your date and time on WhatsApp at {saved.phone ?? phone}. Nothing has been charged.
          </p>
          {WHATSAPP_NUMBER && (
            <a
              className="btn btn-dark gc-btn"
              href={whatsAppLink(
                WHATSAPP_NUMBER,
                bookingRequestMessage({
                  reference: saved.reference,
                  experience: e.title,
                  option: saved.summary.option.split(": ").pop() ?? saved.summary.option,
                  date: longDate(saved.summary.date, quote.minDate),
                  people: saved.summary.people,
                }),
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsappLogo weight="fill" aria-hidden="true" />
              Message us on WhatsApp
            </a>
          )}
        </div>
      </section>
    );
  }

  if (state === "cancelled") {
    return (
      <section className="gc-card gc-book">
        <div className="gc-card-body">
          {head}
          <p className="gc-muted">Booking cancelled. Nothing was saved.</p>
          <button type="button" className="btn btn-light gc-btn" onClick={() => setState("edit")}>
            Start again
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="gc-card gc-book" aria-label={`Book ${e.title}`}>
      <form
        className="gc-card-body"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (ready) void confirm();
        }}
      >
        {head}

        <fieldset className="gc-field">
          <legend className="gc-label">Package</legend>
          <div className="gc-choice">
            {e.options.map((o) => (
              <label key={o.id}>
                <input type="radio" name={`${ids}-opt`} value={o.id} checked={optionId === o.id} onChange={() => setOptionId(o.id)} />
                <span>
                  {o.name}
                  {o.badge && <span className="gc-badge">{o.badge}</span>}
                </span>
                <span className="gc-price">{o.price.display}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="gc-field">
          <span className="gc-label" id={`${ids}-date`}>
            Date {date && <span style={{ textTransform: "none", letterSpacing: 0, color: "var(--ink)" }}>· {longDate(date, quote.minDate)}</span>}
          </span>
          <DatePicker value={date} onChange={setDate} min={quote.minDate} max={quote.maxDate} label="Jump date" />
          <span className="gc-muted">Earliest: {longDate(quote.minDate, quote.minDate)} (dropzone time). Sooner? Ask for a call back.</span>
        </div>

        <div className="gc-field" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <span className="gc-label">People</span>
          <div className="gc-stepper">
            <button type="button" aria-label="Fewer people" disabled={people <= 1} onClick={() => setPeople((p) => p - 1)}>
              <Minus />
            </button>
            <output aria-live="polite">{people}</output>
            <button type="button" aria-label="More people" disabled={people >= MAX_PEOPLE} onClick={() => setPeople((p) => p + 1)}>
              <Plus />
            </button>
          </div>
        </div>

        <div className="gc-field">
          <label className="gc-label" htmlFor={`${ids}-name`}>Name</label>
          <input id={`${ids}-name`} className="gc-input-box" autoComplete="name" value={name} onChange={(ev) => setName(ev.target.value)} aria-invalid={error?.field === "name"} />
        </div>
        <div className="gc-field">
          <label className="gc-label" htmlFor={`${ids}-phone`}>WhatsApp number</label>
          <span className="gc-muted" id={`${ids}-phone-help`}>We confirm your booking on WhatsApp, so use the number you have it on.</span>
          <input
            id={`${ids}-phone`}
            className="gc-input-box"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+971 50 123 4567"
            value={phone}
            onChange={(ev) => setPhone(ev.target.value)}
            aria-invalid={error?.field === "phone"}
            aria-describedby={`${ids}-phone-help`}
            required
          />
        </div>
        <div className="gc-field">
          <label className="gc-label" htmlFor={`${ids}-email`}>Email (optional)</label>
          <input id={`${ids}-email`} className="gc-input-box" type="email" autoComplete="email" value={email} onChange={(ev) => setEmail(ev.target.value)} aria-invalid={error?.field === "email"} />
        </div>

        {option && (
          <div className="gc-sum">
            <div>
              <span>
                {option.name} x {people}
              </span>
              <span>{option.price.display} per person</span>
            </div>
            <div className="gc-total">
              <span>Total</span>
              <span>{totalLike(option.price.display, option.price.amount, people)}</span>
            </div>
          </div>
        )}

        <p className="gc-muted">
          <strong>This is a booking request, not a final booking.</strong> {quote.availabilityNote} Nothing is saved until you send it.
        </p>

        {error && (
          <p className="gc-error-text" role="alert">
            {error.message}
          </p>
        )}

        <button type="submit" className="btn btn-dark gc-btn" disabled={!ready || state === "saving"}>
          {state === "saving" ? "Sending…" : "Send booking request"}
        </button>
        <button type="button" className="btn btn-light gc-btn" onClick={() => setState("cancelled")} disabled={state === "saving"}>
          Cancel
        </button>
      </form>
      {needHuman && (
        <div style={{ padding: "0 12px 12px" }}>
          <HumanForm storageKey={`${storageKey}-human`} reason="model_error" topic={`Booking ${e.title}${date ? ` on ${date}` : ""} for ${people}`} experienceSlug={e.slug} />
        </div>
      )}
    </section>
  );
}
