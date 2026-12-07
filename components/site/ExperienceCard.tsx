import { Clock, MapPin, Mountains } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import { coverImage, getDestination } from "@/lib/data/site";
import type { Experience } from "@/lib/data/schema";

/** The site's experience card (.course): photo, duration tag, title, two facts, from price. */
export function ExperienceCard({ experience: e }: { experience: Experience }) {
  const cover = coverImage(e);
  const destination = getDestination(e.destinationSlug);
  const icons = [MapPin, Mountains, Clock];
  return (
    <a className="course" href={e.url}>
      <div className="course-img">
        {cover && <Image src={cover.url} alt={cover.alt} fill sizes="(max-width: 760px) 56vw, 204px" />}
        <span className="course-tag">{e.duration}</span>
      </div>
      <div className="course-body">
        <h3>{e.title}</h3>
        <div className="course-meta">
          {e.facts.slice(0, 2).map((fact, i) => {
            const Icon = icons[i];
            return (
              <span key={fact}>
                <Icon aria-hidden="true" />
                <span className="fit">{fact}</span>
              </span>
            );
          })}
        </div>
        <div className="course-foot">
          <p className="course-price">
            From
            <strong>{e.fromPrice.display}</strong>
          </p>
          {destination && (
            <span className="course-loc">
              {destination.flag && <Image className="flag" src={destination.flag} alt="" width={18} height={13} unoptimized />}
              <span className="fit">{destination.name}</span>
            </span>
          )}
        </div>
      </div>
    </a>
  );
}
