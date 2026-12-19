import { z } from "zod";

function localized<T extends z.ZodType>(shape: T) {
  return z.object({ fi: shape, en: shape });
}

export const projectStatuses = ["active", "paused", "done"] as const;

export const projectSchema = z
  .object({
    order: z.number().int(),
    status: z.enum(projectStatuses),
    stack: z.array(z.string().min(1)).min(1),
    links: z
      .object({
        repo: z.url().optional(),
        live: z.url().optional(),
        download: z.url().optional(),
      })
      .strict(),
    image: z.string().startsWith("/").nullable(),
  })
  .extend(
    localized(
      z.object({
        name: z.string().min(1),
        summary: z.string().min(1),
      }),
    ).shape,
  )
  .strict();

export const aboutSchema = z
  .object({
    skills: z.array(z.string().min(1)),
  })
  .extend(
    localized(
      z.object({
        lead: z.string().min(1),
        paragraphs: z.array(z.string().min(1)).min(1),
      }),
    ).shape,
  )
  .strict();

export const contactSchema = z
  .object({
    email: z.email(),
    github: z.url(),
    linkedin: z.url().nullable(),
  })
  .strict();

export type ProjectFile = z.infer<typeof projectSchema>;
export type ProjectStatus = ProjectFile["status"];
export type AboutFile = z.infer<typeof aboutSchema>;
export type Contact = z.infer<typeof contactSchema>;
