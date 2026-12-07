import Image from "next/image";
import { destinationCard, site } from "@/lib/data/site";
import { SITE } from "./links";
import { ScrollRow } from "./ScrollRow";

export function Destinations() {
  return (
    <section className="wrap places-block" id="destinations">
      <ScrollRow
        label="Destinations"
        headClassName="places-head"
        rowClassName="places"
        head={<h2>Where to next?</h2>}
      >
        {site.destinations.map((d) => {
          const card = destinationCard(d);
          const photo = d.cardImage ?? d.image;
          return (
            <a key={d.slug} className="place" href={`${SITE}/destinations/${d.slug}`}>
              {photo && <Image className="place-img" src={photo.url} alt={photo.alt} fill sizes="(max-width: 600px) 44vw, 200px" />}
              <div className="place-body">
                {d.flag && <Image className="place-flag" src={d.flag} alt="" width={20} height={20} unoptimized />}
                <h3 className="place-name">{d.name}</h3>
                <dl className="place-spec">
                  {card.altitude && (
                    <div>
                      <dt>Altitude</dt>
                      <dd>{card.altitude}</dd>
                    </div>
                  )}
                  {card.from && (
                    <div>
                      <dt>From</dt>
                      <dd>{card.from}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </a>
          );
        })}
      </ScrollRow>
    </section>
  );
}
