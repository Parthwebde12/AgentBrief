import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

test("memory operations", async (t) => {
  const memoryDir = await mkdtemp(path.join(os.tmpdir(), "agentbrief-"));
  await rm(memoryDir, { recursive: true, force: true });
  process.env.MEMORY_DIR = memoryDir;

  const { createNote, listNotes, readNote, updateNote } = await import("./memory.js");

  try {
    await t.test("listNotes creates a missing memory directory", async () => {
      assert.deepEqual(await listNotes(), []);
    });

    await t.test("createNote rejects duplicate IDs across note types", async () => {
      const baseNote = {
        title: "Shared title",
        status: "active",
        tags: [],
        date: "2026-11-28",
        private: false,
        content: "Shared content.",
      };

      await createNote({ ...baseNote, type: "decision" });
      await assert.rejects(
        createNote({ ...baseNote, type: "convention" }),
        /A note with the ID "shared-title" already exists/,
      );

      const notes = await listNotes();
      assert.equal(notes.length, 1);
      assert.equal(notes[0].id, "shared-title");
    });

    await t.test("updateNote replaces note content without leaving temp files", async () => {
      await createNote({
        title: "Atomic write",
        type: "decision",
        status: "active",
        tags: [],
        date: "2026-11-28",
        private: false,
        content: "Before.",
      });

      const updated = await updateNote("atomic-write", {
        content: "After.",
        status: "superseded",
      });
      const reloaded = await readNote("atomic-write");

      assert.equal(updated.content, "After.");
      assert.equal(updated.status, "superseded");
      assert.equal(reloaded.content, "After.");

      const entries = await readdir(path.join(memoryDir, "decisions"));
      assert.equal(entries.some((entry) => entry.endsWith(".tmp")), false);
    });
  } finally {
    delete process.env.MEMORY_DIR;
    await rm(memoryDir, { recursive: true, force: true });
  }
});
