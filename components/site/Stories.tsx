import Image from "next/image";
import { site } from "@/lib/data/site";
import { OffsiteLink } from "./OffsiteLink";

export function Stories() {
  const articles = site.home.articleSlugs
    .map((slug) => site.articles.find((a) => a.slug === slug))
    .filter((a) => a !== undefined);
  return (
    <section className="wrap block">
      <div className="block-head">
        <div>
          <p className="label">From the blog</p>
          <h2 className="h2">Read before you jump</h2>
        </div>
      </div>
      <ul className="stories">
        {articles.map((a) => (
          <li key={a.slug} className="story">
            <OffsiteLink className="story-link">
              <div className="story-img">
                {a.image && <Image src={a.image.url} alt={a.image.alt} width={400} height={250} sizes="(max-width: 600px) 72vw, 33vw" />}
              </div>
              <h3>{a.title}</h3>
            </OffsiteLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
