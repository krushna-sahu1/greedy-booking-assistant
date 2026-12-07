"use client";

import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import Image from "next/image";
import { useState } from "react";
import type { experienceMedia, MediaItem } from "@/lib/ai/knowledge";
import { ToolStatus } from "./ToolStatus";

type Result = ReturnType<typeof experienceMedia>;

function Item({ m }: { m: MediaItem }) {
  const [started, setStarted] = useState(false);
  const caption = m.caption ?? m.alt;
  if (m.kind === "image") {
    return (
      <figure>
        <Image src={m.url} alt={m.alt} fill sizes="260px" />
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  }
  return (
    <figure className={started ? "has-controls" : undefined}>
      <video
        src={m.url}
        poster={m.poster}
        aria-label={m.alt}
        controls
        muted
        playsInline
        preload="metadata"
        onPlay={() => setStarted(true)}
      />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export const MediaGallery: ToolCallMessagePartComponent<Record<string, unknown>, Result> = ({ result, status }) => {
  if (!result) return <ToolStatus status={status} label="Getting photos and videos" />;
  if (!result.found || result.items.length === 0) return null;
  return (
    <div className="gc-media" aria-label={`Photos and videos of ${result.experience}`}>
      {result.items.map((m) => (
        <Item key={m.url} m={m} />
      ))}
    </div>
  );
};
