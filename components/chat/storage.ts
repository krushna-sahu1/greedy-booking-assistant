"use client";

import type { UIMessage } from "ai";

/**
 * The chat survives a page reload: messages, the booking requests sent from it, and what each
 * card ended up as (so a sent booking card shows "Request sent" again, never a form that could be
 * sent twice). Kept in localStorage for a day, on this device only. Read only in the browser.
 */
const KEY = "ga-chat-v1";
const TTL_MS = 24 * 60 * 60 * 1000;

export type CardState = { kind: "booking"; saved: unknown } | { kind: "callback"; name: string; phone: string };

export type StoredChat = {
  savedAt: number;
  chatId: string;
  open: boolean;
  messages: UIMessage[];
  bookingIds: string[];
  cards: Record<string, CardState>;
};

function empty(): StoredChat {
  return { savedAt: Date.now(), chatId: crypto.randomUUID(), open: false, messages: [], bookingIds: [], cards: {} };
}

let cache: StoredChat | undefined;

export function loadChat(): StoredChat {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as StoredChat) : undefined;
    cache = parsed && Date.now() - parsed.savedAt < TTL_MS && Array.isArray(parsed.messages) ? parsed : empty();
  } catch {
    cache = empty(); // private mode or corrupt data: start fresh
  }
  return cache;
}

export function saveChat(patch: Partial<Omit<StoredChat, "savedAt" | "chatId">>): void {
  cache = { ...loadChat(), ...patch, savedAt: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // storage full or blocked: the chat still works, it just won't survive a reload
  }
}

export function clearChat(): void {
  cache = empty();
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

export const chatId = () => loadChat().chatId;
export const cardState = (key: string) => loadChat().cards[key];
export const saveCardState = (key: string, state: CardState) => saveChat({ cards: { ...loadChat().cards, [key]: state } });
export const addBookingId = (id: string) => saveChat({ bookingIds: [...loadChat().bookingIds, id] });
