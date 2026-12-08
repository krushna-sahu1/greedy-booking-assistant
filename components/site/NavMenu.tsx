"use client";

import { List, X } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { openChat } from "@/lib/chat-events";
import { OffsiteLink } from "./OffsiteLink";

/** The small-screen menu (the desktop links are hidden below 960px, as on the site). */
export function NavMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="nav-menu" ref={root}>
      <button
        type="button"
        className="btn btn-white btn-nav nav-menu-btn"
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X /> : <List />}
      </button>
      {open && (
        <div className="nav-menu-panel">
          <a href="#destinations" onClick={() => setOpen(false)}>Destinations</a>
          <a href="#learn" onClick={() => setOpen(false)}>Learn</a>
          <OffsiteLink>Blog</OffsiteLink>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              openChat();
            }}
          >
            Contact us
          </button>
        </div>
      )}
    </div>
  );
}
