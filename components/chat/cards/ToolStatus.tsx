"use client";

import type { ToolCallMessagePartProps } from "@assistant-ui/react";

/** Shown while a tool runs. Quiet on purpose: no spinners, sparkles or "thinking" theatrics. */
export function ToolStatus({ status, label }: { status: ToolCallMessagePartProps["status"]; label: string }) {
  if (status.type !== "running" && status.type !== "requires-action") return null;
  return (
    <span className="gc-status" role="status">
      <span className="gc-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {label}
    </span>
  );
}
