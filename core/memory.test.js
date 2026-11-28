import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

test("createNote rejects duplicate IDs across note types", async () => {
  const memoryDir = await mkdtemp(path.join(os.tmpdir(), "agentbrief-"));
  process.env.MEMORY_DIR = memoryDir;

  const { createNote, listNotes } = await import("./memory.js");
  const baseNote = {
    title: "Shared title",
    status: "active",
    tags: [],
    date: "2026-11-28",
    private: false,
    content: "Shared content.",
  };

  try {
    await createNote({ ...baseNote, type: "decision" });

    await assert.rejects(
      createNote({ ...baseNote, type: "convention" }),
      /A note with the ID "shared-title" already exists/,
    );

    const notes = await listNotes();
    assert.equal(notes.length, 1);
    assert.equal(notes[0].id, "shared-title");
  } finally {
    delete process.env.MEMORY_DIR;
    await rm(memoryDir, { recursive: true, force: true });
  }
});
