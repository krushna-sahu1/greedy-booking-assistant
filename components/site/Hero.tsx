import { ArrowDown, User } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/data/site";
import { NavMenu } from "./NavMenu";
import { SITE } from "./links";

export function Hero() {
  const { hero, logo } = site.home;
  return (
    <section className="hero">
      <Image className="hero-bg" src={hero.image.url} alt={hero.image.alt} fill priority sizes="100vw" />
      <div className="hero-shade" />
      <header className="nav">
        <Link className="brand" href="/">
          <Image className="logo-invert" src={logo} alt="Greedy Adventures" width={82} height={38} priority />
        </Link>
        <nav className="nav-links" aria-label="Primary">
          <a href="#destinations">Destinations</a>
          <a href="#learn">Learn</a>
          <a href={`${SITE}/blog`}>Blog</a>
        </nav>
        <div className="nav-end">
          <a className="btn btn-white btn-nav" href={`${SITE}/sign-in`}>
            <User weight="bold" />
            Sign in
          </a>
          <NavMenu />
        </div>
      </header>
      <div className="hero-content">
        <h1>{hero.title}</h1>
        <p className="hero-sub">{hero.subtitle}</p>
        <div className="hero-btns">
          <a className="btn btn-white" href="#destinations">Destinations</a>
          <a className="btn btn-dark" href="#learn">Learn</a>
        </div>
      </div>
      <a className="hero-scroll" href="#destinations" aria-label="Scroll to destinations">
        <ArrowDown />
      </a>
    </section>
  );
}
