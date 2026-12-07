import { getExperience } from "@/lib/data/site";
import { ExperienceCard } from "./ExperienceCard";
import { ScrollRow } from "./ScrollRow";

type Props = { id?: string; label: string; eyebrow: string; title: string; slugs: string[] };

export function ExperienceRow({ id, label, eyebrow, title, slugs }: Props) {
  const experiences = slugs.map(getExperience).filter((e) => e !== undefined);
  return (
    <section className="wrap block" id={id}>
      <ScrollRow
        label={label}
        headClassName="block-head"
        rowClassName="courses"
        head={
          <div>
            <p className="label">{eyebrow}</p>
            <h2 className="h2">{title}</h2>
          </div>
        }
      >
        {experiences.map((e) => (
          <ExperienceCard key={e.slug} experience={e} />
        ))}
      </ScrollRow>
    </section>
  );
}
