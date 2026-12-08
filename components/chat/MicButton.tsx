"use client";

import { ComposerPrimitive, useAuiState } from "@assistant-ui/react";
import { Microphone, Stop } from "@phosphor-icons/react";

/**
 * Speak instead of typing. Uses the browser's own speech recognition (Web Speech API), so it
 * costs nothing. What the user says goes into the text box; they still press Send themselves.
 * Renders nothing when the browser has no speech recognition (Firefox), because ChatWidget then
 * gives the runtime no dictation adapter.
 */
export function MicButton() {
  const supported = useAuiState((s) => s.thread.capabilities.dictation);
  const listening = useAuiState((s) => s.composer.dictation != null);
  if (!supported) return null;
  return listening ? (
    <ComposerPrimitive.StopDictation className="gc-mic is-listening" aria-label="Stop listening">
      <Stop weight="fill" />
    </ComposerPrimitive.StopDictation>
  ) : (
    <ComposerPrimitive.Dictate className="gc-mic" aria-label="Speak your message">
      <Microphone />
    </ComposerPrimitive.Dictate>
  );
}
