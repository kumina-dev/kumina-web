import { notFound } from "next/navigation";
import { About } from "@/components/About/About";
import { Contact } from "@/components/Contact/Contact";
import { Hero } from "@/components/Hero/Hero";
import { Projects } from "@/components/Projects/Projects";
import { getAbout, getContact, getProjects } from "@/lib/content";
import { getDictionary, isLocale } from "@/lib/i18n";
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

  return (
    <main className={styles.main}>
      <Hero dict={dict.hero} lead={about.lead} />
      <Projects
        dict={dict.projects}
        projects={projects}
        github={contact.github}
      />
      <About dict={dict.about} about={about} />
      <Contact dict={dict.contact} contact={contact} />
    </main>
  );
}
