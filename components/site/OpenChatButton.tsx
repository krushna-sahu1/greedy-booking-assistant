"use client";

import type { ReactNode } from "react";
import { openChat } from "@/lib/chat-events";

type Props = { className?: string; message?: string; children: ReactNode };

/** A button anywhere on the page that opens the chat widget. */
export function OpenChatButton({ className, message, children }: Props) {
  return (
    <button type="button" className={className} onClick={() => openChat({ message })}>
      {children}
    </button>
  );
}
