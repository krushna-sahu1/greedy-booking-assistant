import Image from "next/image";
import { site } from "@/lib/data/site";
import { SITE } from "./links";
import { OpenChatButton } from "./OpenChatButton";

export function Footer() {
  return (
    <footer className="wrap footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <p className="brand-dark">
            <Image className="logo-invert" src={site.home.logo} alt="Greedy Adventures" width={82} height={38} />
          </p>
        </div>
        <div>
          <h4>Destinations</h4>
          {site.destinations.map((d) => (
            <a key={d.slug} href={d.url}>
              {d.name}
            </a>
          ))}
        </div>
        <div>
          <h4>Company</h4>
          <a href="#memories">Memories</a>
          <OpenChatButton>Contact us</OpenChatButton>
        </div>
        <div>
          <h4>Help</h4>
          <a href={`${SITE}/cancellations`}>Cancellations</a>
          <a href={`${SITE}/bookings`}>My bookings</a>
          <a href={`${SITE}/account`}>My account</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Greedy Adventures</span>
        <nav aria-label="Legal">
          <a href={`${SITE}/privacy`}>Privacy</a>
          <a href={`${SITE}/terms`}>Terms</a>
        </nav>
        <span>By Greedy Adventures</span>
      </div>
    </footer>
  );
}
