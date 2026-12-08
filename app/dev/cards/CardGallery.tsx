"use client";

import type { ToolCallMessagePartProps } from "@assistant-ui/react";
import { type ComponentType, useSyncExternalStore } from "react";
import { BookingCard } from "@/components/chat/cards/BookingCard";
import { HumanCard } from "@/components/chat/cards/HumanCard";
import { MediaGallery } from "@/components/chat/cards/MediaGallery";
import { PackageCards } from "@/components/chat/cards/PackageCards";
import { ChatContext } from "@/components/chat/ChatContext";
import "@/components/chat/chat.css";

/** Minimal tool-part props so a card renders outside a running chat. */
function render<R>(id: string, Card: ComponentType<ToolCallMessagePartProps<Record<string, unknown>, R>>, result: R, args: Record<string, unknown> = {}) {
  const props = { toolCallId: `dev-${id}`, result, args, status: { type: "complete" } } as unknown as ToolCallMessagePartProps<Record<string, unknown>, R>;
  return <Card {...props} />;
}

const noopSubscribe = () => () => {};

export function CardGallery({ packages, media, booking }: { packages: unknown; media: unknown; booking: unknown }) {
  // Cards read saved state from localStorage, so like the real chat they render only in the
  // browser; server-rendering them caused a hydration mismatch on this page.
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const noop = { send: (t: string) => console.log("send:", t), addBookingId: (id: string) => console.log("booking:", id) };
  if (!isClient) return null;
  return (
    <ChatContext.Provider value={noop}>
      <main style={{ maxWidth: 420, margin: "0 auto", padding: 18, display: "grid", gap: 22 }} className="gc-assistant">
        <p className="gc-label">Package cards (showExperiences: Pattaya)</p>
        {render("packages", PackageCards as never, packages)}
        <p className="gc-label">Media (showMedia: Dubai)</p>
        {render("media", MediaGallery as never, media)}
        <p className="gc-label">Booking card (proposeBooking: Pokhara VIP, 2 people)</p>
        {render("booking", BookingCard as never, booking)}
        <p className="gc-label">Call back (requestHuman)</p>
        {render("human", HumanCard as never, { shown: true }, { reason: "unknown_answer", topic: "Pregnancy and tandem jumps" })}
      </main>
    </ChatContext.Provider>
  );
}
