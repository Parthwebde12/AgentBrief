import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  appendAgentBriefSection,
  AGENTBRIEF_SECTION_END,
  AGENTBRIEF_SECTION_START,
  readCompiledOutput,
  removeAgentBriefSection,
  validateAgentBriefPreview,
  writeCompiledOutput,
} from "./output.js";
import { compiledAgentsSchema } from "./schemas.js";

test("compiled section replacement preserves existing rules", () => {
  const existing = "# Project rules\nKeep this content unchanged.\n";
  const first = appendAgentBriefSection(existing, "## UI\n- Use a white background.");
  const replaced = appendAgentBriefSection(first, "## UI\n- Keep components simple.");

  assert.match(replaced, /Keep this content unchanged/);
  assert.match(replaced, /Keep components simple/);
  assert.doesNotMatch(replaced, /Use a white background/);
  assert.equal(
    replaced.split(AGENTBRIEF_SECTION_START).length - 1,
    1,
  );
  assert.equal(
    replaced.split(AGENTBRIEF_SECTION_END).length - 1,
    1,
  );
  assert.equal(removeAgentBriefSection(replaced), existing.trimEnd());
});

test("compiled section uses the existing line ending", () => {
  const existing = "# Project rules\r\nKeep this content unchanged.\r\n";
  const proposed = appendAgentBriefSection(existing, "- Add one rule.");

  assert.match(proposed, /Project rules\r\nKeep this content unchanged\.\r\n/);
  assert.doesNotMatch(proposed.replace(/\r\n/g, ""), /\n/);
});

test("malformed generated sections are rejected", () => {
  assert.throws(
    () => removeAgentBriefSection(`${AGENTBRIEF_SECTION_START}\npartial`),
    /invalid AgentBrief section/i,
  );
  assert.throws(
    () => removeAgentBriefSection(
      `${AGENTBRIEF_SECTION_START}\ncontent\n${AGENTBRIEF_SECTION_END}\nuser content`,
    ),
    /must be at the end/i,
  );
});

test("preview application cannot replace base instructions or apply stale output", () => {
  const current = "# Existing rules\nKeep this.\n";
  const proposed = appendAgentBriefSection(current, "- Add a UI rule.");
  const valid = validateAgentBriefPreview(current, proposed);
  const stale = validateAgentBriefPreview(
    current,
    appendAgentBriefSection("# Changed rules\n", "- Add a UI rule."),
  );
  const missingSection = validateAgentBriefPreview(current, "# Replaced rules\n");

  assert.equal(valid.success, true);
  assert.equal(valid.content, proposed);
  assert.equal(stale.success, false);
  assert.match(stale.error, /changed since this preview/i);
  assert.equal(missingSection.success, false);
});

test("compiled preview validation preserves its trailing newline", () => {
  const current = "# Existing rules\nKeep this.\n";
  const proposed = appendAgentBriefSection(current, "- Add a UI rule.");
  const parsed = compiledAgentsSchema.safeParse({ content: proposed });

  assert.equal(parsed.success, true);
  assert.equal(parsed.data.content, proposed);
  assert.deepEqual(
    validateAgentBriefPreview(current, parsed.data.content),
    { success: true, content: proposed },
  );
  assert.equal(compiledAgentsSchema.safeParse({ content: " \n " }).success, false);
});

test("writeCompiledOutput atomically replaces output without leaving temporary files", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "agentbrief-output-"));
  const outputPath = path.join(directory, "AGENTS.md");
  const originalOutputPath = process.env.OUTPUT_PATH;
  process.env.OUTPUT_PATH = outputPath;

  try {
    await writeCompiledOutput("Before.");
    await writeCompiledOutput("After.");

    assert.equal(await readCompiledOutput(), "After.");
    assert.deepEqual(await readdir(directory), ["AGENTS.md"]);
    assert.equal(await readFile(outputPath, "utf8"), "After.");
  } finally {
    if (originalOutputPath === undefined) {
      delete process.env.OUTPUT_PATH;
    } else {
      process.env.OUTPUT_PATH = originalOutputPath;
    }
    await rm(directory, { recursive: true, force: true });
  }
});
