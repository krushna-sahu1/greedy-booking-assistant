"use client";

import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { Check, Clock, MapPin, Mountains } from "@phosphor-icons/react";
import Image from "next/image";
import type { ExperienceCardData, findExperiences } from "@/lib/ai/knowledge";
import { useChat } from "../ChatContext";
import { ToolStatus } from "./ToolStatus";

type Result = ReturnType<typeof findExperiences>;

function PackageCard({ e }: { e: ExperienceCardData }) {
  const { send } = useChat();
  const factIcons = [MapPin, Mountains];
  return (
    <article className="gc-card gc-package">
      <div className="gc-package-img">
        {e.image && <Image src={e.image.url} alt={e.image.alt} fill sizes="340px" />}
        <span className="gc-tag">{e.duration}</span>
      </div>
      <div className="gc-card-body">
        <div>
          <h4>{e.title}</h4>
          <div className="gc-meta" style={{ marginTop: 6 }}>
            <span>
              <Clock aria-hidden="true" />
              {e.duration}
            </span>
            {e.facts.slice(0, 2).map((f, i) => {
              const Icon = factIcons[i];
              return (
                <span key={f}>
                  <Icon aria-hidden="true" />
                  {f}
                </span>
              );
            })}
          </div>
        </div>
        <ul className="gc-options" aria-label={`Packages for ${e.title}`}>
          {e.options.map((o) => (
            <li key={o.id}>
              <div className="gc-option-head">
                <span className="gc-option-name">
                  {o.name}
                  {o.badge && <span className="gc-badge">{o.badge}</span>}
                </span>
                <span className="gc-price">
                  {o.price.display} <small>per person</small>
                </span>
              </div>
              <ul className="gc-incl">
                {o.inclusions.map((inc) => (
                  <li key={inc}>
                    <Check weight="bold" aria-hidden="true" />
                    {inc}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <div className="gc-package-actions">
          <button type="button" className="btn btn-dark" onClick={() => send(`I'd like to book the ${e.title}.`)}>
            Book this
          </button>
          <button type="button" className="btn btn-light" onClick={() => send(`Show me photos and videos of the ${e.title}.`)}>
            See it
          </button>
        </div>
      </div>
    </article>
  );
}

export const PackageCards: ToolCallMessagePartComponent<Record<string, unknown>, Result> = ({ result, status }) => {
  if (!result) return <ToolStatus status={status} label="Finding packages" />;
  if (!result.experiences.length) return null; // the model explains the note in words
  return (
    <div className={`gc-packages${result.experiences.length === 1 ? " is-single" : ""}`}>
      {result.experiences.map((e) => (
        <PackageCard key={e.slug} e={e} />
      ))}
    </div>
  );
};
