import { Destinations } from "@/components/site/Destinations";
import { ExperienceRow } from "@/components/site/ExperienceRow";
import { Finale } from "@/components/site/Finale";
import { Footer } from "@/components/site/Footer";
import { Hero } from "@/components/site/Hero";
import { Reels } from "@/components/site/Reels";
import { Stories } from "@/components/site/Stories";
import { WhyUs } from "@/components/site/WhyUs";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { site } from "@/lib/data/site";
import "./site.css";

/** A copy of greedyadventures.com's homepage, rendered from lib/data/site.json. */
export default function Home() {
  return (
    <>
      <a className="sr-only focus:not-sr-only" href="#main">
        Skip to content
      </a>
      <Hero />
      <main id="main">
        <Destinations />
        <WhyUs />
        <ExperienceRow
          label="Skydiving experiences"
          eyebrow="Experiences"
          title="Pick your first jump"
          slugs={site.home.firstJumpSlugs}
        />
        <ExperienceRow
          id="learn"
          label="Skydiving courses"
          eyebrow="Learn"
          title="Ready to jump on your own?"
          slugs={site.home.learnSlugs}
        />
        <Reels reels={site.home.reels} />
        <Stories />
        <Finale />
      </main>
      <Footer />
      <ChatWidget />
    </>
  );
}
