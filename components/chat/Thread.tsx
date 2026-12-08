"use client";

import { useAISDKError } from "@assistant-ui/ai-sdk";
import { ComposerPrimitive, MessagePrimitive, ThreadPrimitive, useAuiState } from "@assistant-ui/react";
import { ArrowUp } from "@phosphor-icons/react";
import type { ComponentProps } from "react";
import { BookingCard } from "./cards/BookingCard";
import { HumanCard, HumanForm } from "./cards/HumanCard";
import { MediaGallery } from "./cards/MediaGallery";
import { PackageCards } from "./cards/PackageCards";
import { Sources } from "./cards/Sources";
import { ToolStatus } from "./cards/ToolStatus";
import { promisesPerson, withoutContactClaims } from "@/lib/handoff";
import { useChat } from "./ChatContext";
import { ComposerNote } from "./ComposerNote";
import { MicButton } from "./MicButton";
import { errorCode, friendlyError } from "./errors";
import { Markdown } from "./Markdown";

const SUGGESTIONS = [
  "What's a good first jump?",
  "Show me the jumps in Dubai",
  "What if the weather is bad?",
  "I'd like to talk to a person",
];

type PartsComponents = NonNullable<ComponentProps<typeof MessagePrimitive.Parts>["components"]>;

const assistantParts: PartsComponents = {
  // Never show "I'm calling / I've contacted someone": nothing is sent until the form is.
  Text: ({ text }) => <Markdown text={withoutContactClaims(text)} />,
  tools: {
    by_name: {
      showExperiences: PackageCards,
      showMedia: MediaGallery,
      proposeBooking: BookingCard,
      requestHuman: HumanCard,
      getPolicy: Sources,
    },
    // listDestinations, getExperienceDetails: lookups with nothing to show beyond the answer.
    Fallback: ({ status }) => <ToolStatus status={status} label="Looking that up" />,
  },
};

function UserMessage() {
  return (
    <MessagePrimitive.Root className="gc-user">
      <MessagePrimitive.Parts components={{ Text: ({ text }) => <>{text}</> }} />
    </MessagePrimitive.Root>
  );
}

function AssistantMessage() {
  const empty = useAuiState((s) => s.message.parts.length === 0);
  const running = useAuiState((s) => s.thread.isRunning && s.message.isLast);
  const messageId = useAuiState((s) => s.message.id);
  // The reply talks about a person or a call back but the model never called requestHuman, so
  // there is no form. Show it anyway once the reply is finished.
  const missingForm = useAuiState((s) => {
    const parts = s.message.parts;
    const text = parts.map((p) => (p.type === "text" ? p.text : "")).join(" ");
    const hasForm = parts.some((p) => p.type === "tool-call" && p.toolName === "requestHuman");
    return !hasForm && promisesPerson(text);
  });
  return (
    <MessagePrimitive.Root className="gc-assistant">
      {empty && running && (
        <span className="gc-status" role="status">
          <span className="gc-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Thinking
        </span>
      )}
      <MessagePrimitive.Parts components={assistantParts} />
      {missingForm && !running && <HumanForm reason="unknown_answer" storageKey={`fallback-${messageId}`} />}
    </MessagePrimitive.Root>
  );
}

function Empty() {
  const { send } = useChat();
  return (
    <div className="gc-empty">
      <h3>
        Nervous? Good.
        <br />
        Ask away.
      </h3>
      <p>{"I can help you pick a first jump, show you photos and videos, and send a booking request. If I don’t know something, I’ll get a real person to call you."}</p>
      <div className="gc-suggestions">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" className="gc-chip" onClick={() => send(s)}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Model failed or hit a limit: say so kindly and offer the call-back right there. */
function ErrorNotice() {
  const error = useAISDKError();
  const code = errorCode(error);
  if (!code) return null;
  return (
    <div className="gc-assistant gc-notice" role="alert">
      <p>{friendlyError(code)}</p>
      <HumanForm reason="model_error" topic="" />
    </div>
  );
}

export function Thread() {
  return (
    <ThreadPrimitive.Root className="contents">
      <ThreadPrimitive.Viewport className="gc-viewport">
        <ThreadPrimitive.Empty>
          <Empty />
        </ThreadPrimitive.Empty>
        <div className="gc-messages">
          <ThreadPrimitive.Messages>
            {({ message }) => (message.role === "user" ? <UserMessage /> : <AssistantMessage />)}
          </ThreadPrimitive.Messages>
          <ErrorNotice />
        </div>
      </ThreadPrimitive.Viewport>
      <ComposerPrimitive.Root className="gc-composer">
        <div className="gc-composer-row">
          <ComposerPrimitive.Input className="gc-input" placeholder="Ask about jumps, prices, dates…" rows={1} autoFocus aria-label="Message" />
          <MicButton />
          <ComposerPrimitive.Send className="gc-send" aria-label="Send">
            <ArrowUp weight="bold" />
          </ComposerPrimitive.Send>
        </div>
        <ComposerNote />
      </ComposerPrimitive.Root>
    </ThreadPrimitive.Root>
  );
}
