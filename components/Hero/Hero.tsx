import { ButtonLink } from "@/components/Button/Button";
import { LiveClock } from "@/components/LiveClock/LiveClock";
import type { Dictionary, Locale } from "@/lib/i18n";
import styles from "./Hero.module.css";

type HeroProps = {
  dict: Dictionary["hero"];
  lead: string;
  locale: Locale;
  projectsHref: string;
};

export function Hero({ dict, lead, locale, projectsHref }: HeroProps) {
  return (
    <section id="alku" className={styles.hero} aria-labelledby="hero-title">
      <p className={styles.eyebrow}>
        <span>{dict.eyebrow}</span>
        <span className={styles.clock}>
          <LiveClock locale={locale} timeZone="Europe/Helsinki" />
        </span>
      </p>
      <h1 id="hero-title" className={styles.title}>
        {dict.title}
      </h1>
      <p className={styles.lead}>{lead}</p>
      <div className={styles.actions}>
        <ButtonLink href={projectsHref}>{dict.projects}</ButtonLink>
        <ButtonLink href="#yhteys" variant="secondary">
          {dict.contact}
        </ButtonLink>
      </div>
    </section>
  );
}
