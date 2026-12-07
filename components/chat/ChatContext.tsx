"use client";

import { createContext, useContext } from "react";

export type ChatContextValue = {
  /** Send a message as the user (suggestion chips, "Book this" buttons). */
  send: (text: string) => void;
  /** Remember a booking the user confirmed, so the server can tell the model about it. */
  addBookingId: (id: string) => void;
};

export const ChatContext = createContext<ChatContextValue | null>(null);

export function useChat(): ChatContextValue {
  const value = useContext(ChatContext);
  if (!value) throw new Error("useChat must be used inside the chat widget");
  return value;
}

/**
 * One chat per page view. Created on first use (a booking or call-back), never during render,
 * so the page can still be prerendered.
 */
let id: string | undefined;
export function chatId(): string {
  id ??= crypto.randomUUID();
  return id;
}
