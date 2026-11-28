"use server";

import { revalidatePath } from "next/cache";
import {
  createNote,
  deleteNote,
  updateNote,
} from "../core/memory.js";
import { CompileAgentsError, compileAgents } from "../core/ai.js";
import {
  readCompiledOutput,
  validateAgentBriefPreview,
  writeCompiledOutput,
} from "../core/output.js";
import { parseNoteForm, parseNoteId } from "../core/form-data.js";
import { compiledAgentsSchema } from "../core/schemas.js";

function firstIssueMessage(result) {
  return result.error.issues[0]?.message || "Check the note fields and try again.";
}

export async function createNoteAction(previousState, formData) {
  const fields = parseNoteForm(formData);
  if (!fields.success) {
    return { error: firstIssueMessage(fields) };
  }

  try {
    await createNote(fields.data);
    revalidatePath("/");
    return { saved: true };
  } catch (error) {
    console.error("Could not create note", error);
    return { error: "Could not create note. Check that the title is unique and try again." };
  }
}

export async function updateNoteAction(previousState, formData) {
  const id = parseNoteId(formData);
  if (!id.success) {
    return { error: "Invalid note ID." };
  }

  const fields = parseNoteForm(formData);
  if (!fields.success) {
    return { error: firstIssueMessage(fields) };
  }

  try {
    await updateNote(id.data, fields.data);
    revalidatePath("/");
    return { saved: true };
  } catch (error) {
    console.error("Could not update note", error);
    return { error: "Could not update note. Check that the note still exists and try again." };
  }
}

export async function deleteNoteAction(previousState, formData) {
  const id = parseNoteId(formData);
  if (!id.success) {
    return { error: "Invalid note ID." };
  }

  try {
    await deleteNote(id.data);
    revalidatePath("/");
    return { deleted: true };
  } catch (error) {
    console.error("Could not delete note", error);
    return { error: "Could not delete note. Check that the note still exists and try again." };
  }
}

export async function compileAgentsAction() {
  try {
    return await compileAgents();
  } catch (error) {
    console.error("Could not compile AGENTS.md", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: error && typeof error === "object" ? error.code : undefined,
    });
    return {
      error:
        error instanceof CompileAgentsError
          ? error.message
          : "Could not compile AGENTS.md. Check the notes and server logs.",
    };
  }
}

export async function applyAgentsAction(content) {
  const result = compiledAgentsSchema.safeParse({ content });
  if (!result.success) {
    return { error: "Invalid AGENTS.md content" };
  }

  try {
    const current = await readCompiledOutput();
    const preview = validateAgentBriefPreview(current, result.data.content);
    if (!preview.success) {
      return { error: preview.error };
    }

    await writeCompiledOutput(preview.content);
    revalidatePath("/");
    return { applied: true };
  } catch (error) {
    console.error("Could not apply AGENTS.md", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: error && typeof error === "object" ? error.code : undefined,
    });
    return { error: "Could not apply AGENTS.md. Check server logs." };
  }
}
