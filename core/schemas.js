import { z } from "zod";

export const noteTypeSchema = z.enum([
  "decision",
  "convention",
  "setup",
  "gotcha",
]);

export const noteStatusSchema = z.enum(["active", "superseded", "draft"]);

export const noteIdSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Note ID must be a lowercase slug");

export const noteMetadataSchema = z
  .object({
    title: z.string().trim().min(1),
    type: noteTypeSchema,
    status: noteStatusSchema,
    tags: z.array(z.string().trim().min(1)),
    date: z.iso.date(),
    private: z.boolean(),
  })
  .strict();

const noteContentSchema = noteMetadataSchema
  .extend({
    content: z.string(),
  })
  .strict();

export const createNoteSchema = noteContentSchema;

export const noteSchema = noteContentSchema
  .extend({
    id: noteIdSchema,
  })
  .strict();

export const updateNoteSchema = noteContentSchema
  .partial()
  .refine(
    (note) => Object.values(note).some((value) => value !== undefined),
    "At least one note field must be provided",
  );

export const compiledAgentsSchema = z
  .object({
    content: z
      .string()
      .min(1)
      .max(200000)
      .refine((content) => content.trim().length > 0, "Content must not be blank"),
  })
  .strict();
