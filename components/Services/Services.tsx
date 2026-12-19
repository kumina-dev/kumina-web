import Link from "next/link";
import type { Dictionary } from "@/lib/i18n";
import styles from "./Services.module.css";

type ServicesProps = {
  dict: Dictionary["services"];
  email: string;
  backHref: string;
};

export function Services({ dict, email, backHref }: ServicesProps) {
  const mailto = `mailto:${email}?subject=${encodeURIComponent(dict.emailSubject)}`;

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <p className={styles.eyebrow}>{dict.eyebrow}</p>
        <h1 className={styles.heading}>{dict.heading}</h1>
        <p className={styles.lead}>{dict.lead}</p>
      </header>

      <ul className={styles.grid}>
        {dict.items.map((item) => (
          <li key={item.title} className={styles.card}>
            <h2 className={styles.title}>{item.title}</h2>
            <p className={styles.description}>{item.description}</p>
            <p className={styles.price}>{item.price}</p>
          </li>
        ))}
      </ul>

      <section className={styles.cta} aria-label={dict.ctaButton}>
        <p>{dict.ctaText}</p>
        <a href={mailto} className={styles.ctaButton}>
          {dict.ctaButton}
        </a>
      </section>

      <Link href={backHref} className={styles.back}>
        <span aria-hidden="true">←</span> {dict.back}
      </Link>
    </div>
  );
}
