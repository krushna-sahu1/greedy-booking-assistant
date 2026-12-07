"use client";

import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import Image from "next/image";
import type { experienceMedia, MediaItem } from "@/lib/ai/knowledge";
import { ToolStatus } from "./ToolStatus";

type Result = ReturnType<typeof experienceMedia>;

/**
 * One photo or video. Only the site's own short highlight captions are shown, under the media.
 * The longer descriptions (alt text, e.g. the hero video's) stay as accessible labels only.
 */
function Item({ m }: { m: MediaItem }) {
  return (
    <figure>
      <div className="gc-media-frame">
        {m.kind === "image" ? (
          <Image src={m.url} alt={m.alt} fill sizes="260px" />
        ) : (
          <video src={m.url} poster={m.poster} aria-label={m.alt} controls muted playsInline preload="metadata" />
        )}
      </div>
      {m.caption && <figcaption>{m.caption}</figcaption>}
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
