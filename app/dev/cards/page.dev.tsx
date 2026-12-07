import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { experienceMedia, findExperiences, prepareBookingQuote, todayISO } from "@/lib/ai/knowledge";
import { CardGallery } from "./CardGallery";

/**
 * Dev-only: every chat card rendered with real data from site.json, no model needed.
 * Used by /design-check and to review the cards on mobile. Returns 404 in production.
 */
export default function CardsPreview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={null}>
      <Cards />
    </Suspense>
  );
}

async function Cards() {
  await io(); // "today" must be read per request, not baked into the prerender
  const today = todayISO();
  return (
    <CardGallery
      packages={findExperiences({ destination: "Pattaya" })}
      media={experienceMedia("palm-tandem-skydive-dubai", "all")}
      booking={prepareBookingQuote({ experienceSlug: "tandem-skydive-pokhara-nepal", optionId: "vip", people: 2 }, today)}
    />
  );
}
