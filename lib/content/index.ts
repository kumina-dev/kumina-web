import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { z } from "zod";
import type { Locale } from "@/lib/i18n-config";
import {
  aboutSchema,
  contactSchema,
  projectSchema,
  type ProjectFile,
} from "./schema";

const contentDir = path.join(process.cwd(), "content");

async function readJson<T extends z.ZodType>(
  file: string,
  schema: T,
): Promise<z.infer<T>> {
  const raw = await readFile(path.join(contentDir, file), "utf8");
  const result = schema.safeParse(JSON.parse(raw));
  if (!result.success) {
    throw new Error(
      `content/${file} is invalid:\n${result.error.issues
        .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
        .join("\n")}`,
    );
  }
  return result.data;
}

export type Project = Omit<ProjectFile, "fi" | "en"> &
  ProjectFile[Locale] & { slug: string };

export async function getProjects(locale: Locale): Promise<Project[]> {
  const files = (await readdir(path.join(contentDir, "projects"))).filter(
    (file) => file.endsWith(".json"),
  );

  const projects = await Promise.all(
    files.map(async (file) => {
      const { fi, en, ...shared } = await readJson(
        `projects/${file}`,
        projectSchema,
      );
      const text = locale === "fi" ? fi : en;
      return { slug: file.replace(/\.json$/, ""), ...shared, ...text };
    }),
  );

  return projects.sort((a, b) => a.order - b.order);
}

export async function getAbout(locale: Locale) {
  const { skills, ...text } = await readJson("about.json", aboutSchema);
  return { skills, ...text[locale] };
}

export type About = Awaited<ReturnType<typeof getAbout>>;

export function getContact() {
  return readJson("contact.json", contactSchema);
}
