import type { Project } from "@/lib/content";
import type { Dictionary } from "@/lib/i18n";
import styles from "./ProjectStop.module.css";

type ProjectStopProps = {
  id: string;
  dict: Dictionary["projects"];
  project: Project;
  index: number;
  total: number;
  github?: string;
};

const linkKeys = ["live", "download", "repo"] as const;

export function ProjectStop({
  id,
  dict,
  project,
  index,
  total,
  github,
}: ProjectStopProps) {
  const headingId = `${id}-heading`;

  return (
    <section id={id} className={styles.section} aria-labelledby={headingId}>
      <span className={styles.number} aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </span>

      <p className={styles.eyebrow}>
        {dict.heading}
        <span className={styles.counter}>
          {index + 1} / {total}
        </span>
      </p>

      <article className={styles.card}>
        {project.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={project.image} alt="" className={styles.image} />
        )}

        <div className={styles.body}>
          <div className={styles.top}>
            <h2 id={headingId} className={styles.name}>
              {project.name}
            </h2>
            <span className={styles.status} data-status={project.status}>
              {dict.status[project.status]}
            </span>
          </div>

          <p className={styles.summary}>{project.summary}</p>

          <ul className={styles.stack} aria-label={dict.stackLabel}>
            {project.stack.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <div className={styles.links}>
            {linkKeys.map((key) => {
              const href = project.links[key];
              if (!href) return null;
              return (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {dict.links[key]} <span aria-hidden="true">↗</span>
                </a>
              );
            })}
          </div>
        </div>
      </article>

      {github && (
        <a
          href={github}
          className={styles.githubLink}
          target="_blank"
          rel="noopener noreferrer"
        >
          {dict.githubLink} <span aria-hidden="true">↗</span>
        </a>
      )}
    </section>
  );
}
