"use client";

import { Play } from "@phosphor-icons/react";
import Image from "next/image";
import { useRef, useState } from "react";
import type { SiteData } from "@/lib/data/schema";
import { ScrollRow } from "./ScrollRow";

type Reel = SiteData["home"]["reels"][number];

function ReelCard({ reel }: { reel: Reel }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) void v.play().then(() => setPlaying(true));
    else {
      v.pause();
      setPlaying(false);
    }
  };
  return (
    <figure className="reel-card" onClick={toggle}>
      <video
        ref={video}
        src={reel.video.url}
        poster={reel.video.poster}
        aria-label={reel.video.alt}
        muted
        loop
        playsInline
        preload="none"
      />
      <span className="reel-loc">
        {reel.flag && <Image src={reel.flag} alt="" width={16} height={16} unoptimized />}
        {reel.country}
      </span>
      {!playing && (
        <button type="button" className="reel-play" aria-label={`Play: ${reel.title}`}>
          <Play weight="fill" />
        </button>
      )}
      <figcaption>
        <strong>{reel.title}</strong>
        <span>{reel.caption}</span>
      </figcaption>
    </figure>
  );
}

export function Reels({ reels }: { reels: Reel[] }) {
  return (
    <section className="wrap block" id="memories">
      <ScrollRow
        label="Reels from jumpers"
        headClassName="block-head"
        rowClassName="reels"
        head={
          <div>
            <p className="label">Memories</p>
            <h2 className="h2">From the plane door</h2>
          </div>
        }
      >
        {reels.map((r) => (
          <ReelCard key={r.video.url} reel={r} />
        ))}
      </ScrollRow>
    </section>
  );
}
