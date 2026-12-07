"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { useMemo, useState } from "react";

const DOW = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (y: number, m: number, day: number) => new Date(Date.UTC(y, m, day));

type Props = {
  value?: string;
  onChange: (date: string) => void;
  /** First selectable day (YYYY-MM-DD); defaults to today. */
  min?: string;
  /** Last selectable day; defaults to a year from min (the server enforces the same window). */
  max?: string;
  label: string;
};

/** Month calendar with touch-sized days. Dates are YYYY-MM-DD in UTC, matching the server. */
export function DatePicker({ value, onChange, min = iso(new Date()), max, label }: Props) {
  const maxDate = useMemo(() => {
    if (max) return max;
    const d = new Date(`${min}T00:00:00Z`);
    d.setUTCFullYear(d.getUTCFullYear() + 1);
    return iso(d);
  }, [min, max]);

  const start = value ?? min;
  const [month, setMonth] = useState(() => ({ y: Number(start.slice(0, 4)), m: Number(start.slice(5, 7)) - 1 }));

  const first = utc(month.y, month.m, 1);
  const daysInMonth = utc(month.y, month.m + 1, 0).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const title = first.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const prevDisabled = iso(utc(month.y, month.m, 0)) < min;
  const nextDisabled = iso(utc(month.y, month.m + 1, 1)) > maxDate;
  const shift = (n: number) => setMonth(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }));

  return (
    <div className="gc-cal" role="group" aria-label={label}>
      <div className="gc-cal-head">
        <button type="button" aria-label="Previous month" disabled={prevDisabled} onClick={() => shift(-1)}>
          <CaretLeft />
        </button>
        <strong aria-live="polite">{title}</strong>
        <button type="button" aria-label="Next month" disabled={nextDisabled} onClick={() => shift(1)}>
          <CaretRight />
        </button>
      </div>
      <div className="gc-cal-grid">
        {DOW.map((d) => (
          <span key={d} className="gc-dow" aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`lead-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = iso(utc(month.y, month.m, i + 1));
          const disabled = day < min || day > maxDate;
          const long = utc(month.y, month.m, i + 1).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
          return (
            <button
              key={day}
              type="button"
              className={`gc-day${day === min ? " is-today" : ""}`}
              aria-pressed={value === day}
              aria-label={long}
              disabled={disabled}
              onClick={() => onChange(day)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
