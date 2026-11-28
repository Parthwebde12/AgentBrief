import { createNoteSchema, noteIdSchema } from "./schemas.js";

function formString(formData, name) {
  if (!formData || typeof formData.get !== "function") {
    return "";
  }

  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function toTags(value) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function parseNoteForm(formData) {
  return createNoteSchema.safeParse({
    title: formString(formData, "title"),
    type: formString(formData, "type"),
    status: formString(formData, "status"),
    tags: toTags(formString(formData, "tags")),
    date: formString(formData, "date"),
    private: formString(formData, "private") === "on",
    content: formString(formData, "content"),
  });
}

export function parseNoteId(formData) {
  return noteIdSchema.safeParse(formString(formData, "id"));
}
