"use client";

import { useAISDKChat, useChatRuntime } from "@assistant-ui/ai-sdk";
import { AssistantRuntimeProvider, WebSpeechDictationAdapter } from "@assistant-ui/react";
import { ChatCircleDots, X } from "@phosphor-icons/react";
import { DefaultChatTransport } from "ai";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { OPEN_CHAT_EVENT, type OpenChatDetail } from "@/lib/chat-events";
import { ChatContext, type ChatContextValue } from "./ChatContext";
import { addBookingId, clearChat, loadChat, saveChat } from "./storage";
import { Thread } from "./Thread";
import "./chat.css";

/** True only in the browser after hydration, so localStorage is never read during prerender. */
const noopSubscribe = () => () => {};
function useIsClient() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/**
 * The chat launcher and panel. One AI SDK chat (assistant-ui runtime) posting to /api/chat.
 * The conversation is kept in localStorage (see storage.ts) so a reload picks up where it was.
 */
export function ChatWidget() {
  const isClient = useIsClient();
  const [generation, setGeneration] = useState(0); // bumped by "New chat" to start a fresh runtime
  if (!isClient) {
    return (
      <button type="button" className="gc-fab" aria-haspopup="dialog" disabled>
        <ChatCircleDots />
        Ask us<span className="gc-fab-more"> anything</span>
      </button>
    );
  }
  return <Chat key={generation} onNewChat={() => setGeneration((g) => g + 1)} />;
}

function Chat({ onNewChat }: { onNewChat: () => void }) {
  const [stored] = useState(loadChat);
  const [open, setOpenState] = useState(stored.open);
  const launcher = useRef<HTMLButtonElement>(null);

  const setOpen = useCallback((value: boolean) => {
    setOpenState(value);
    saveChat({ open: value });
  }, []);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        // Read at send time: booking requests sent so far, and the user's timezone for "tomorrow".
        body: () => ({ bookingIds: loadChat().bookingIds, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      }),
    [],
  );
  // The mic button: browser speech recognition only (free). No adapter in Firefox, so no button.
  const [dictation] = useState(() => (WebSpeechDictationAdapter.isSupported() ? new WebSpeechDictationAdapter() : undefined));
  const runtime = useChatRuntime({ transport, messages: stored.messages, adapters: dictation ? { dictation } : undefined });

  const send = useCallback((text: string) => runtime.thread.append(text), [runtime]);
  const context = useMemo<ChatContextValue>(() => ({ send, addBookingId }), [send]);

  // "Ask us anything" / "Contact us" anywhere on the page opens the chat.
  useEffect(() => {
    const onOpen = (e: Event) => {
      setOpen(true);
      const message = (e as CustomEvent<OpenChatDetail>).detail?.message;
      if (message) send(message);
    };
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  }, [send, setOpen]);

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
  }, [open, setOpen]);

  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => launcher.current?.focus());
  };

  const newChat = () => {
    clearChat();
    saveChat({ open: true });
    onNewChat();
  };

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ChatContext.Provider value={context}>
        <PersistMessages />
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
            <div className="gc-head-actions">
              <NewChatButton onClick={newChat} />
              <button type="button" className="round-btn gc-close" aria-label="Close chat" onClick={close}>
                <X />
              </button>
            </div>
          </header>
          {open && <Thread />}
        </div>
      </ChatContext.Provider>
    </AssistantRuntimeProvider>
  );
}

/** Saves the conversation whenever a reply has finished (not on every streamed token). */
function PersistMessages() {
  const chat = useAISDKChat();
  const messages = chat?.messages;
  const status = chat?.status;
  useEffect(() => {
    if (messages && (status === "ready" || status === "error")) saveChat({ messages });
  }, [messages, status]);
  return null;
}

function NewChatButton({ onClick }: { onClick: () => void }) {
  const chat = useAISDKChat();
  if (!chat?.messages.length) return null;
  return (
    <button type="button" className="gc-chip gc-new" onClick={onClick}>
      New chat
    </button>
  );
}
