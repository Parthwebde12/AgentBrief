"use server";

import { revalidatePath } from "next/cache";
import {
  createNote,
  deleteNote,
  updateNote,
} from "../core/memory.js";

function toTags(value) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function noteFields(formData) {
  return {
    title: String(formData.get("title") || ""),
    type: String(formData.get("type") || ""),
    status: String(formData.get("status") || ""),
    tags: toTags(String(formData.get("tags") || "")),
    date: String(formData.get("date") || ""),
    private: formData.get("private") === "on",
    content: String(formData.get("content") || ""),
  };
}

export async function createNoteAction(formData) {
  await createNote(noteFields(formData));
  revalidatePath("/");
}

export async function updateNoteAction(formData) {
  const id = String(formData.get("id") || "");
  await updateNote(id, noteFields(formData));
  revalidatePath("/");
}

export async function deleteNoteAction(formData) {
  const id = String(formData.get("id") || "");
  await deleteNote(id);
  revalidatePath("/");
}
