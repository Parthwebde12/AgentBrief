import test from "node:test";
import assert from "node:assert/strict";
import { buildPublicNotesInput } from "./ai.js";
import { compiledAgentsSchema } from "./schemas.js";

test("buildPublicNotesInput excludes private notes", () => {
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

  const input = buildPublicNotesInput([publicNote, privateNote]);

  assert.match(input, /Use server actions/);
  assert.doesNotMatch(input, /Secret|Do not send this/);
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
