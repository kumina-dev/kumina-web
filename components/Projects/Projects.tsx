import type { Project } from "@/lib/content";
import type { Dictionary } from "@/lib/i18n";
import styles from "./Projects.module.css";

type ProjectsProps = {
  dict: Dictionary["projects"];
  projects: Project[];
  github: string;
};

const linkKeys = ["live", "download", "repo"] as const;

export function Projects({ dict, projects, github }: ProjectsProps) {
  return (
    <section
      id="projektit"
      className={styles.section}
      aria-labelledby="projects-heading"
    >
      <h2 id="projects-heading" className={styles.heading}>
        {dict.heading}
      </h2>

      <ul className={styles.grid}>
        {projects.map((project) => (
          <li key={project.slug} className={styles.card}>
            <article className={styles.article}>
              <div className={styles.top}>
                <h3>{project.name}</h3>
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
            </article>
          </li>
        ))}
      </ul>

      <a
        href={github}
        className={styles.githubLink}
        target="_blank"
        rel="noopener noreferrer"
      >
        {dict.githubLink} <span aria-hidden="true">↗</span>
      </a>
    </section>
  );
}
