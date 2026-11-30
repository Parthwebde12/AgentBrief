import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCompilationMessages,
  buildPublicNotesInput,
  CompileAgentsError,
  parseCompilationResponse,
} from "./ai.js";
import { compiledAgentsSchema } from "./schemas.js";

function response(content, options = {}) {
  return {
    choices: [
      {
        finish_reason: options.finishReason || "stop",
        message: {
          content: JSON.stringify({ content }),
          refusal: options.refusal,
        },
      },
    ],
  };
}

test("buildPublicNotesInput includes only active public notes", () => {
  const publicNote = {
    title: "Use server actions",
    type: "convention",
    status: "active",
    tags: ["next"],
    private: false,
    content: "Keep mutations in server actions.",
  };
  const privateNote = {
    title: "Secret",
    type: "setup",
    status: "active",
    tags: [],
    private: true,
    content: "Do not send this.",
  };
  const draftNote = {
    ...publicNote,
    title: "Draft",
    private: false,
    status: "draft",
  };
  const supersededNote = {
    ...publicNote,
    title: "Superseded",
    private: false,
    status: "superseded",
  };

  const input = buildPublicNotesInput([
    publicNote,
    privateNote,
    draftNote,
    supersededNote,
  ]);

  assert.match(input, /Use server actions/);
  assert.doesNotMatch(input, /Secret|Do not send this|Draft|Superseded/);
});

test("buildCompilationMessages includes existing rules and active public notes", () => {
  const note = {
    title: "Use server actions",
    type: "convention",
    status: "active",
    tags: ["next"],
    private: false,
    content: "Keep mutations in server actions.",
  };
  const messages = buildCompilationMessages([note], "# Existing instructions\nDo not remove.\n");
  const input = JSON.parse(messages[1].content);

  assert.match(input.existingInstructions, /Do not remove/);
  assert.match(input.activePublicNotes, /Keep mutations in server actions/);
  assert.match(messages[0].content, /do not say that no engineering notes were provided/i);
  assert.match(messages[0].content, /detailed, well-organized coding guide/i);
  assert.match(messages[0].content, /Reconcile overlapping and duplicate instructions/i);
});

test("buildCompilationMessages rejects inputs without active public notes", () => {
  const note = {
    title: "Draft",
    type: "decision",
    status: "draft",
    tags: [],
    private: false,
    content: "Not ready.",
  };

  assert.throws(
    () => buildCompilationMessages([note], ""),
    CompileAgentsError,
  );
});

test("parseCompilationResponse rejects refusal, truncation, and generic answers", () => {
  assert.equal(parseCompilationResponse(response("- Keep mutations in server actions.")), "- Keep mutations in server actions.");
  assert.throws(
    () =>
      parseCompilationResponse({
        choices: [{ finish_reason: "stop", message: { content: "not JSON" } }],
      }),
    /invalid structured output/i,
  );
  assert.throws(
    () => parseCompilationResponse(response("- Some output.", { finishReason: "length" })),
    /truncated/i,
  );
  assert.throws(
    () => parseCompilationResponse(response("- Some output.", { refusal: "Refused" })),
    /could not compile/i,
  );
  assert.throws(
    () => parseCompilationResponse(response("No engineering notes provided.")),
    /generic no-notes response/i,
  );
});

test("compiledAgentsSchema rejects empty or oversized output", () => {
  assert.equal(compiledAgentsSchema.safeParse({ content: "" }).success, false);
  assert.equal(
    compiledAgentsSchema.safeParse({ content: "x".repeat(200001) }).success,
    false,
  );
  assert.equal(
    compiledAgentsSchema.safeParse({ content: "# AGENTS\n" }).success,
    true,
  );
});
