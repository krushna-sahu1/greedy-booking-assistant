import { CalendarCheck, CloudSun, ShieldCheck, Tag } from "@phosphor-icons/react/ssr";
import { site } from "@/lib/data/site";

// The site colours these four tiles sky, orange, mint and violet. Orange and violet are banned by
// the brief, so the tiles alternate between their sky and mint accents.
const ART = [
  { Icon: ShieldCheck, tone: "c-sky" },
  { Icon: CalendarCheck, tone: "c-mint" },
  { Icon: Tag, tone: "c-sky" },
  { Icon: CloudSun, tone: "c-mint" },
];

export function WhyUs() {
  return (
    <section className="wrap why-block">
      <h2 className="h2">Why Greedy Adventures</h2>
      <ul className="why-grid">
        {site.home.why.map((w, i) => {
          const { Icon, tone } = ART[i % ART.length];
          return (
            <li key={w.title} className={`why-card ${tone}`}>
              <div className="why-art" aria-hidden="true">
                <Icon weight="fill" />
              </div>
              <h3>{w.title}</h3>
              <p>{w.text}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
