import Image from "next/image";
import { site } from "@/lib/data/site";
import { OffsiteLink } from "./OffsiteLink";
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
            <OffsiteLink key={d.slug}>{d.name}</OffsiteLink>
          ))}
        </div>
        <div>
          <h4>Company</h4>
          <a href="#memories">Memories</a>
          <OpenChatButton>Contact us</OpenChatButton>
        </div>
        <div>
          <h4>Help</h4>
          <OffsiteLink>Cancellations</OffsiteLink>
          <OffsiteLink>My bookings</OffsiteLink>
          <OffsiteLink>My account</OffsiteLink>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Greedy Adventures</span>
        <nav aria-label="Legal">
          <OffsiteLink>Privacy</OffsiteLink>
          <OffsiteLink>Terms</OffsiteLink>
        </nav>
        <span>By Greedy Adventures</span>
      </div>
    </footer>
  );
}
