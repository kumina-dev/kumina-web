import type { Contact as ContactInfo } from "@/lib/content/schema";
import type { Dictionary } from "@/lib/i18n";
import styles from "./Contact.module.css";

type ContactProps = {
  dict: Dictionary["contact"];
  contact: ContactInfo;
};

export function Contact({ dict, contact }: ContactProps) {
  const { email, github, linkedin } = contact;
  const mailto = `mailto:${email}?subject=${encodeURIComponent(dict.emailSubject)}`;

  return (
    <section
      id="yhteys"
      className={styles.section}
      aria-labelledby="contact-heading"
    >
      <p className={styles.eyebrow}>{dict.eyebrow}</p>
      <h2 id="contact-heading" className={styles.heading}>
        {dict.heading}
      </h2>
      <p className={styles.text}>{dict.text}</p>

      <dl className={styles.list}>
        <div className={styles.row}>
          <dt>{dict.emailLabel}</dt>
          <dd>
            <a href={mailto} className={styles.email}>
              {email}
            </a>
          </dd>
        </div>
        <div className={styles.row}>
          <dt>{dict.githubLabel}</dt>
          <dd>
            <a href={github} target="_blank" rel="noopener noreferrer">
              kumina-dev <span aria-hidden="true">↗</span>
            </a>
          </dd>
        </div>
        {linkedin && (
          <div className={styles.row}>
            <dt>LinkedIn</dt>
            <dd>
              <a href={linkedin} target="_blank" rel="noopener noreferrer">
                ville-syrjala <span aria-hidden="true">↗</span>
              </a>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
