import Image from "next/image";
import { site } from "@/lib/data/site";
import { OpenChatButton } from "./OpenChatButton";
import { RollText } from "./RollText";

export function Finale() {
  const image = site.home.finaleImage;
  return (
    <section className="finale" id="contact">
      <div className="wrap finale-cta">
        <div>
          <h2>
            Nervous? Good.
            <br />
            Ask away.
          </h2>
          <p>The questions first-timers ask most. Anything else, leave your number and a real person calls you back.</p>
          <OpenChatButton className="btn btn-dark btn-wa">
            <RollText>Ask us anything</RollText>
          </OpenChatButton>
        </div>
        {image && (
          <div className="finale-photo">
            <Image src={image.url} alt="A tandem pair in freefall above the clouds, thumbs up" fill sizes="(max-width: 960px) 100vw, 600px" />
          </div>
        )}
      </div>
    </section>
  );
}
