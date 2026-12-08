"use client";

import { useAuiState } from "@assistant-ui/react";
import { useState } from "react";

/**
 * The line under the text box. While the mic is on it says so (with a pulsing dot), so nobody
 * wonders whether the page is listening. If the mic could not start (permission refused, no
 * microphone) it says that instead of failing silently.
 */
export function ComposerNote() {
  const listening = useAuiState((s) => s.composer.dictation != null);
  const lastEnd = useAuiState((s) => s.composer.lastDictationEnd);
  const messageCount = useAuiState((s) => s.thread.messages.length);

  // Show the mic error until the next message is sent (React's "adjust state on prop change").
  const [seenEnd, setSeenEnd] = useState(lastEnd);
  const [failedAt, setFailedAt] = useState<number | null>(null);
  if (lastEnd !== seenEnd) {
    setSeenEnd(lastEnd);
    setFailedAt(lastEnd?.reason === "error" ? messageCount : null);
  }
  const micFailed = failedAt === messageCount;

  if (listening) {
    return (
      <p className="gc-fine gc-listening" role="status">
        <span className="gc-rec" aria-hidden="true" />
        Listening. Tap stop when done, then press Send.
      </p>
    );
  }
  if (micFailed) {
    return (
      <p className="gc-fine gc-mic-error" role="status">
        {"Couldn’t use the microphone. Allow it for this site, or type instead."}
      </p>
    );
  }
  return <p className="gc-fine">Answers come from greedyadventures.com. Bookings are requests we confirm on WhatsApp.</p>;
}
