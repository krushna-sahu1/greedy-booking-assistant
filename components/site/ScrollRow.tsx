"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

type Props = {
  /** Accessible name of the row, e.g. "Destinations". */
  label: string;
  /** The section heading, rendered next to the arrows. */
  head: ReactNode;
  headClassName: string;
  rowClassName: string;
  children: ReactNode;
};

/** A horizontal snap-scrolling row with previous / next arrows, as on the site. */
export function ScrollRow({ label, head, headClassName, rowClassName, children }: Props) {
  const row = useRef<HTMLElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const update = useCallback(() => {
    const el = row.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 2);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    update();
    const el = row.current;
    el?.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const scroll = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8 });

  return (
    <>
      <div className={headClassName}>
        {head}
        <div className="reel-nav">
          <button type="button" className="round-btn" aria-label={`Previous: ${label}`} disabled={atStart} onClick={() => scroll(-1)}>
            <CaretLeft />
          </button>
          <button type="button" className="round-btn" aria-label={`More: ${label}`} disabled={atEnd} onClick={() => scroll(1)}>
            <CaretRight />
          </button>
        </div>
      </div>
      <section ref={row} className={`scroll-row ${rowClassName}`} aria-label={label} tabIndex={0}>
        {children}
      </section>
    </>
  );
}
