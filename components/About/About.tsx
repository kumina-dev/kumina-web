import type { About as AboutContent } from "@/lib/content";
import type { Dictionary } from "@/lib/i18n";
import styles from "./About.module.css";

type AboutProps = {
  dict: Dictionary["about"];
  about: AboutContent;
};

export function About({ dict, about }: AboutProps) {
  return (
    <section
      id="minusta"
      className={styles.section}
      aria-labelledby="about-heading"
    >
      <h2 id="about-heading" className={styles.heading}>
        {dict.heading}
      </h2>

      <div className={styles.card}>
        <div className={styles.text}>
          {about.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <div className={styles.skills}>
          <h3 className={styles.skillsHeading}>{dict.skillsHeading}</h3>
          <ul className={styles.list}>
            {about.skills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
