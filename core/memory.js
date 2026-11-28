import { randomUUID } from "node:crypto";
import {
  lstat,
  mkdir,
  readdir,
  readFile,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import {
  createNoteSchema,
  noteIdSchema,
  noteMetadataSchema,
  noteSchema,
  updateNoteSchema,
} from "./schemas.js";

export const MEMORY_ROOT = process.env.MEMORY_DIR
  ? path.resolve(process.env.MEMORY_DIR)
  : path.resolve(process.cwd(), "memory");
const TYPE_DIRECTORIES = {
  decision: "decisions",
  convention: "conventions",
  setup: "setup",
  gotcha: "gotchas",
};

function isMissingError(error) {
  return error && typeof error === "object" && error.code === "ENOENT";
}

function resolveMemoryPath(...segments) {
  const resolvedPath = path.resolve(MEMORY_ROOT, ...segments);
  const relativePath = path.relative(MEMORY_ROOT, resolvedPath);

  if (
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error("Note path must stay inside the memory directory");
  }

  return resolvedPath;
}

async function assertDirectory(directory, create = false) {
  if (create) {
    await mkdir(directory, { recursive: true });
  }

  const stats = await lstat(directory);
  if (stats.isSymbolicLink() || !stats.isDirectory()) {
    throw new Error(`Expected a real directory at ${directory}`);
  }
}

function getCategoryDirectory(type) {
  return resolveMemoryPath(TYPE_DIRECTORIES[type]);
}

function getNotePath(type, id) {
  return resolveMemoryPath(TYPE_DIRECTORIES[type], `${id}.md`);
}

function slugifyTitle(title) {
  const id = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");

  return noteIdSchema.parse(id);
}

function serializeNote(note) {
  const parsedNote = noteSchema.parse(note);
  const metadata = noteMetadataSchema.strip().parse(parsedNote);
  const serialized = matter.stringify(parsedNote.content, metadata);
  return parsedNote.content.endsWith("\n")
    ? serialized
    : serialized.replace(/\r?\n$/, "");
}

async function atomicWriteFile(filePath, content) {
  const tempPath = path.join(
    path.dirname(filePath),
    `.${path.basename(filePath)}.${randomUUID()}.tmp`,
  );

  try {
    await writeFile(tempPath, content, { encoding: "utf8", flag: "wx" });
    await rename(tempPath, filePath);
  } catch (error) {
    try {
      await unlink(tempPath);
    } catch (cleanupError) {
      if (!isMissingError(cleanupError)) {
        throw new AggregateError(
          [error, cleanupError],
          `Could not write ${filePath} and could not remove ${tempPath}`,
        );
      }
    }
    throw error;
  }
}

async function readNoteFile(filePath, id) {
  const stats = await lstat(filePath);
  if (stats.isSymbolicLink() || !stats.isFile()) {
    throw new Error(`Expected a regular note file at ${filePath}`);
  }

  const source = await readFile(filePath, "utf8");
  const parsed = matter(source);
  const metadata = { ...parsed.data };

  if (metadata.date instanceof Date && !Number.isNaN(metadata.date.valueOf())) {
    metadata.date = metadata.date.toISOString().slice(0, 10);
  }

  const result = noteSchema.safeParse({
    ...metadata,
    id,
    content: parsed.content.replace(/^\r?\n/, ""),
  });

  if (!result.success) {
    throw new Error(`Invalid note at ${filePath}: ${result.error.message}`);
  }

  return result.data;
}

async function findNotePaths(id) {
  const safeId = noteIdSchema.parse(id);
  await assertDirectory(MEMORY_ROOT);
  const matches = [];

  for (const type of Object.keys(TYPE_DIRECTORIES)) {
    const categoryDirectory = getCategoryDirectory(type);

    try {
      await assertDirectory(categoryDirectory);
    } catch (error) {
      if (isMissingError(error)) {
        continue;
      }
      throw error;
    }

    const filePath = getNotePath(type, safeId);
    try {
      const stats = await lstat(filePath);
      if (stats.isSymbolicLink()) {
        throw new Error(`Note files cannot be symbolic links: ${filePath}`);
      }
      if (stats.isFile()) {
        matches.push(filePath);
      }
    } catch (error) {
      if (!isMissingError(error)) {
        throw error;
      }
    }
  }

  return matches;
}

function assertUniqueNotePath(paths, id) {
  if (paths.length > 1) {
    throw new Error(`Multiple notes use the ID "${id}"`);
  }
  if (paths.length === 0) {
    throw new Error(`Note not found: ${id}`);
  }
  return paths[0];
}

export async function listNotes() {
  await assertDirectory(MEMORY_ROOT, true);
  const notes = [];
  const seenIds = new Set();

  for (const type of Object.keys(TYPE_DIRECTORIES)) {
    const categoryDirectory = getCategoryDirectory(type);
    let entries;

    try {
      await assertDirectory(categoryDirectory);
      entries = await readdir(categoryDirectory, { withFileTypes: true });
    } catch (error) {
      if (isMissingError(error)) {
        continue;
      }
      throw error;
    }

    for (const entry of entries) {
      if (!entry.name.endsWith(".md")) {
        continue;
      }
      if (entry.isSymbolicLink()) {
        throw new Error(`Note files cannot be symbolic links: ${entry.name}`);
      }
      if (!entry.isFile()) {
        continue;
      }

      const id = noteIdSchema.parse(entry.name.slice(0, -3));
      if (seenIds.has(id)) {
        throw new Error(`Multiple notes use the ID "${id}"`);
      }
      seenIds.add(id);
      notes.push(await readNoteFile(getNotePath(type, id), id));
    }
  }

  return notes.sort((a, b) => a.id.localeCompare(b.id));
}

export async function readNote(id) {
  const safeId = noteIdSchema.parse(id);
  const filePath = assertUniqueNotePath(await findNotePaths(safeId), safeId);
  return readNoteFile(filePath, safeId);
}

export async function createNote(input) {
  const note = createNoteSchema.parse(input);
  const id = slugifyTitle(note.title);
  const filePath = getNotePath(note.type, id);

  await assertDirectory(MEMORY_ROOT);
  const existingPaths = await findNotePaths(id);
  if (existingPaths.length > 0) {
    throw new Error(`A note with the ID "${id}" already exists`);
  }

  await assertDirectory(getCategoryDirectory(note.type), true);
  await writeFile(filePath, serializeNote({ ...note, id }), {
    encoding: "utf8",
    flag: "wx",
  });

  return { ...note, id };
}

export async function updateNote(id, input) {
  const safeId = noteIdSchema.parse(id);
  const updates = updateNoteSchema.parse(input);
  const currentPath = assertUniqueNotePath(
    await findNotePaths(safeId),
    safeId,
  );
  const currentNote = await readNoteFile(currentPath, safeId);
  const updatedNote = noteSchema.parse({ ...currentNote, ...updates });
  const updatedPath = getNotePath(updatedNote.type, safeId);

  if (updatedPath === currentPath) {
    await atomicWriteFile(currentPath, serializeNote(updatedNote));
  } else {
    await assertDirectory(getCategoryDirectory(updatedNote.type), true);
    await atomicWriteFile(updatedPath, serializeNote(updatedNote));

    try {
      await unlink(currentPath);
    } catch (error) {
      try {
        await unlink(updatedPath);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          `Could not move note "${safeId}" and could not remove the new copy`,
        );
      }
      throw error;
    }
  }

  return updatedNote;
}

export async function deleteNote(id) {
  const safeId = noteIdSchema.parse(id);
  const filePath = assertUniqueNotePath(await findNotePaths(safeId), safeId);
  await unlink(filePath);
  return { id: safeId };
}
