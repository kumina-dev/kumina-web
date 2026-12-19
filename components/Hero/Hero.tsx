import { ButtonLink } from "@/components/Button/Button";
import type { Dictionary } from "@/lib/i18n";
import styles from "./Hero.module.css";

type HeroProps = {
  dict: Dictionary["hero"];
  lead: string;
};

export function Hero({ dict, lead }: HeroProps) {
  return (
    <section id="alku" className={styles.hero} aria-labelledby="hero-title">
      <p className={styles.eyebrow}>{dict.eyebrow}</p>
      <h1 id="hero-title" className={styles.title}>
        {dict.title}
      </h1>
      <p className={styles.lead}>{lead}</p>
      <div className={styles.actions}>
        <ButtonLink href="#yhteys">{dict.contact}</ButtonLink>
      </div>
    </section>
  );
}
