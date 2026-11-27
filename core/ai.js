import Groq from "groq-sdk";
import { listNotes } from "./memory.js";
import { createTextDiff, readCompiledOutput } from "./output.js";
import { compiledAgentsSchema } from "./schemas.js";

export function buildPublicNotesInput(notes) {
  return notes
    .filter((note) => !note.private)
    .map((note) =>
      [
        `## ${note.title}`,
        `Type: ${note.type}`,
        `Status: ${note.status}`,
        `Tags: ${note.tags.join(", ") || "none"}`,
        "",
        note.content,
      ].join("\n"),
    )
    .join("\n\n---\n\n");
}

export async function compileAgents() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  const notes = await listNotes();
  const publicNotes = buildPublicNotesInput(notes);
  if (!publicNotes) {
    throw new Error("There are no public notes to compile");
  }

  const client = new Groq({
    apiKey,
    timeout: 30 * 1000,
    maxRetries: 1,
  });

  const response = await client.chat.completions.create({
    model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
    temperature: 0,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "agents_markdown",
        strict: true,
        schema: {
          type: "object",
          properties: {
            content: { type: "string", minLength: 1, maxLength: 200000 },
          },
          required: ["content"],
          additionalProperties: false,
        },
      },
    },
    messages: [
      {
        role: "system",
        content:
          "Compile the provided private-safe engineering notes into a concise AGENTS.md. Preserve important repository rules. Remove duplication. Use clear Markdown headings and bullet points. Never invent rules that are not supported by the notes.",
      },
      {
        role: "user",
        content: publicNotes,
      },
    ],
  });

  const message = response.choices?.[0]?.message?.content;
  if (!message) {
    throw new Error("Groq returned an empty response");
  }

  let parsed;
  try {
    parsed = JSON.parse(message);
  } catch {
    throw new Error("Groq returned invalid JSON");
  }

  const result = compiledAgentsSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error("Groq returned an invalid AGENTS.md response");
  }

  const current = await readCompiledOutput();
  return {
    current,
    proposed: result.data.content,
    diff: createTextDiff(current, result.data.content),
  };
}
