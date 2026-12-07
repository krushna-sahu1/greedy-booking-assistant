import Image from "next/image";
import { site } from "@/lib/data/site";
import { OpenChatButton } from "./OpenChatButton";

export function Finale() {
  const image = site.home.finaleImage;
  return (
    <section className="finale" id="contact">
      {image && <Image className="finale-bg" src={image.url} alt="" width={900} height={600} sizes="60vw" />}
      <div className="wrap finale-cta">
        <h2>
          Nervous? Good.
          <br />
          Ask away.
        </h2>
        <p>The questions first-timers ask most. Anything else, leave your number and a real person calls you back.</p>
        <OpenChatButton className="btn btn-dark btn-wa">Ask us anything</OpenChatButton>
      </div>
    </section>
  );
}
