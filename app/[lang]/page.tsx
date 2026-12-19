import { notFound } from "next/navigation";
import { About } from "@/components/About/About";
import { Contact } from "@/components/Contact/Contact";
import {
  Drive,
  type DriveGroup,
  type DriveStop,
} from "@/components/Drive/Drive";
import { ForkStop } from "@/components/ForkStop/ForkStop";
import { Hero } from "@/components/Hero/Hero";
import { ProjectStop } from "@/components/ProjectStop/ProjectStop";
import { getAbout, getContact, getProjects } from "@/lib/content";
import { getDictionary, isLocale } from "@/lib/i18n";
import { servicesPath } from "@/lib/routes";
import styles from "./page.module.css";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const [dict, projects, about, contact] = await Promise.all([
    getDictionary(lang),
    getProjects(lang),
    getAbout(lang),
    getContact(),
  ]);

  const projectId = (slug: string) => `projekti-${slug}`;

  const stops: DriveStop[] = [
    { id: "alku", group: "alku" },
    ...projects.map((project) => ({
      id: projectId(project.slug),
      group: "projektit",
    })),
    { id: "minusta", group: "minusta" },
    { id: "risteys", group: "palvelut", fork: true },
    { id: "yhteys", group: "yhteys" },
  ];

  const groups: DriveGroup[] = (
    ["alku", "projektit", "minusta", "palvelut", "yhteys"] as const
  ).map((id) => ({ id, label: dict.drive.stops[id] }));

  return (
    <main className={styles.main}>
      <Drive
        stops={stops}
        groups={groups}
        labels={dict.drive}
        locale={lang}
      >
        <Hero
          dict={dict.hero}
          lead={about.lead}
          locale={lang}
          projectsHref={`#${projectId(projects[0].slug)}`}
        />
        {projects.map((project, index) => (
          <ProjectStop
            key={project.slug}
            id={projectId(project.slug)}
            dict={dict.projects}
            project={project}
            index={index}
            total={projects.length}
            github={index === projects.length - 1 ? contact.github : undefined}
          />
        ))}
        <About dict={dict.about} about={about} />
        <ForkStop dict={dict.fork} href={servicesPath(lang)} />
        <Contact dict={dict.contact} contact={contact} />
      </Drive>
    </main>
  );
}
