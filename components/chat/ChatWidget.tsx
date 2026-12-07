"use client";

import { useChatRuntime } from "@assistant-ui/ai-sdk";
import { AssistantRuntimeProvider } from "@assistant-ui/react";
import { ChatCircleDots, X } from "@phosphor-icons/react";
import { DefaultChatTransport } from "ai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OPEN_CHAT_EVENT, type OpenChatDetail } from "@/lib/chat-events";
import { ChatContext, type ChatContextValue } from "./ChatContext";
import { Thread } from "./Thread";
import "./chat.css";

/** Booking ids confirmed in this chat. Outside React state: only read when a request is sent. */
const confirmedBookingIds: string[] = [];

/**
 * The chat launcher and panel. One AI SDK chat (assistant-ui runtime) posting to /api/chat.
 * Confirmed booking ids ride along with each request so the server can tell the model, after
 * checking the database, which bookings really exist.
 */
export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat", body: () => ({ bookingIds: confirmedBookingIds }) }),
    [],
  );
  const runtime = useChatRuntime({ transport });

  const send = useCallback((text: string) => runtime.thread.append(text), [runtime]);
  const context = useMemo<ChatContextValue>(
    () => ({ send, addBookingId: (id) => void confirmedBookingIds.push(id) }),
    [send],
  );

  // "Ask us anything" / "Contact us" anywhere on the page opens the chat.
  useEffect(() => {
    const onOpen = (e: Event) => {
      setOpen(true);
      const message = (e as CustomEvent<OpenChatDetail>).detail?.message;
      if (message) send(message);
    };
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  }, [send]);

  // Escape closes; focus returns to the launcher. On phones the page behind must not scroll.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const small = window.matchMedia("(max-width: 639px)").matches;
    const prev = document.documentElement.style.overflow;
    if (small) document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prev;
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => launcher.current?.focus());
  };

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ChatContext.Provider value={context}>
        {!open && (
          <button ref={launcher} type="button" className="gc-fab" onClick={() => setOpen(true)} aria-haspopup="dialog">
            <ChatCircleDots />
            Ask us<span className="gc-fab-more"> anything</span>
          </button>
        )}
        {/* Kept mounted while closed so the conversation survives closing the panel. */}
        <div className="gc-panel" role="dialog" aria-label="Chat with Greedy Adventures" hidden={!open}>
          <header className="gc-head">
            <div>
              <h2>Ask us anything</h2>
              <p>First jump questions, packages and booking</p>
            </div>
            <button type="button" className="round-btn gc-close" aria-label="Close chat" onClick={close}>
              <X />
            </button>
          </header>
          {open && <Thread />}
        </div>
      </ChatContext.Provider>
    </AssistantRuntimeProvider>
  );
}
