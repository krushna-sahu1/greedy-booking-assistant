/**
 * The homepage and the chat widget are separate trees. Buttons on the page ("Ask us anything",
 * "Contact us") open the widget by dispatching this event; the widget listens for it.
 */
export const OPEN_CHAT_EVENT = "ga:open-chat";

export type OpenChatDetail = {
  /** Optional first message to send, e.g. "Tell me about the Palm Tandem Skydive". */
  message?: string;
};

export function openChat(detail: OpenChatDetail = {}): void {
  window.dispatchEvent(new CustomEvent<OpenChatDetail>(OPEN_CHAT_EVENT, { detail }));
}
