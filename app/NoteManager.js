"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import {
  createNoteAction,
  deleteNoteAction,
  updateNoteAction,
  compileAgentsAction,
  applyAgentsAction,
} from "./actions";

const TYPES = ["decision", "convention", "setup", "gotcha"];
const STATUSES = ["active", "superseded", "draft"];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function NoteForm({ note }) {
  const [open, setOpen] = useState(true);
  const action = note ? updateNoteAction : createNoteAction;
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <div className="border-t border-[#E5E5E5]">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold"
        aria-expanded={open}
      >
        <span>{note ? "Edit note" : "New note"}</span>
        {open ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
      </button>

      {open ? (
        <form
          action={formAction}
          className="px-5 pb-5"
        >
          {note ? <input type="hidden" name="id" value={note.id} /> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
              Title
              <input
                name="title"
                required
                defaultValue={note?.title || ""}
                className="h-10 rounded-md border border-[#E5E5E5] px-3 font-normal outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="grid gap-1.5 text-sm font-medium">
              Type
              <select
                name="type"
                defaultValue={note?.type || "decision"}
                className="h-10 rounded-md border border-[#E5E5E5] bg-white px-3 font-normal"
              >
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1.5 text-sm font-medium">
              Status
              <select
                name="status"
                defaultValue={note?.status || "active"}
                className="h-10 rounded-md border border-[#E5E5E5] bg-white px-3 font-normal"
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1.5 text-sm font-medium">
              Date
              <input
                name="date"
                type="date"
                required
                defaultValue={note?.date || today()}
                className="h-10 rounded-md border border-[#E5E5E5] px-3 font-normal"
              />
            </label>

            <label className="grid gap-1.5 text-sm font-medium">
              Tags
              <input
                name="tags"
                defaultValue={note?.tags?.join(", ") || ""}
                placeholder="api, backend"
                className="h-10 rounded-md border border-[#E5E5E5] px-3 font-normal"
              />
            </label>

            <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
              Content
              <textarea
                name="content"
                required
                rows={10}
                defaultValue={note?.content || ""}
                className="resize-y rounded-md border border-[#E5E5E5] px-3 py-2 font-mono text-sm font-normal outline-none focus:border-[#2563EB]"
              />
            </label>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="private"
                defaultChecked={note?.private || false}
                className="h-4 w-4 accent-[#2563EB]"
              />
              Private
            </label>

            <div className="flex items-center gap-2">
              {note ? (
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="h-9 rounded-md border border-[#E5E5E5] px-3 text-sm"
                >
                  Cancel
                </button>
              ) : null}
              {state?.error ? (
                <p role="alert" className="text-sm text-[#DC2626]">
                  {state.error}
                </p>
              ) : state?.saved ? (
                <p role="status" className="text-sm text-[#166534]">
                  Note saved.
                </p>
              ) : null}
              <button
                type="submit"
                disabled={pending}
                className="h-9 rounded-md bg-[#2563EB] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending ? "Saving..." : note ? "Save changes" : "Create note"}
              </button>
            </div>
          </div>
        </form>
      ) : null}
    </div>
  );
}

function DeleteNoteForm({ note }) {
  const [state, formAction, pending] = useActionState(deleteNoteAction, null);

  return (
    <div className="flex flex-col items-end gap-2">
      <form
        action={formAction}
        onSubmit={(event) => {
          if (!window.confirm(`Delete "${note.title}"?`)) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="id" value={note.id} />
        <button
          type="submit"
          title="Delete note"
          aria-label="Delete note"
          disabled={pending}
          className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E5E5] text-[#777777] hover:border-[#DC2626] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 size={16} />
        </button>
      </form>
      {state?.error ? (
        <p role="alert" className="max-w-56 text-right text-xs text-[#DC2626]">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}

export default function NoteManager({ notes }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [selectedId, setSelectedId] = useState(notes[0]?.id || null);
  const [creating, setCreating] = useState(false);
  const [preview, setPreview] = useState(null);
  const [compileError, setCompileError] = useState("");
  const [compiling, setCompiling] = useState(false);
  const [applying, setApplying] = useState(false);
  const previousNoteCount = useRef(notes.length);

  useEffect(() => {
    if (notes.length > previousNoteCount.current) {
      setCreating(false);
      setSelectedId(notes[0]?.id || null);
    }
    previousNoteCount.current = notes.length;
  }, [notes]);

  const isFiltering = query.trim().length > 0 || type !== "all";

  const filtered = notes.filter((note) => {
    const matchesType = type === "all" || note.type === type;
    const haystack = `${note.title} ${note.content} ${note.tags.join(" ")}`.toLowerCase();
    return matchesType && haystack.includes(query.toLowerCase());
  });

  const selected = notes.find((note) => note.id === selectedId) || null;

  async function handleCompile() {
    setCompiling(true);
    setCompileError("");
    setPreview(null);

    try {
      const result = await compileAgentsAction();
      if (result.error) {
        setCompileError(result.error);
      } else {
        setPreview(result);
      }
    } catch (error) {
      setCompileError(error instanceof Error ? error.message : "Could not compile AGENTS.md");
    } finally {
      setCompiling(false);
    }
  }

  async function handleApply() {
    if (!preview) return;

    setApplying(true);
    setCompileError("");

    try {
      const result = await applyAgentsAction(preview.proposed);
      if (result.error) {
        setCompileError(result.error);
      } else {
        setPreview({ ...preview, current: preview.proposed, diff: "" });
      }
    } catch (error) {
      setCompileError(error instanceof Error ? error.message : "Could not apply AGENTS.md");
    } finally {
      setApplying(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-280 px-4 py-5 sm:px-6">
      <header className="mb-5 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">AgentBrief</h1>
          <p className="mt-1 text-sm text-[#666666]" aria-live="polite">
            {notes.length} {notes.length === 1 ? "local note" : "local notes"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleCompile}
            disabled={compiling}
            className="h-9 rounded-md border border-[#E5E5E5] px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {compiling ? "Compiling..." : "Compile AGENTS.md"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedId(null);
              setCreating(true);
            }}
            className="flex h-9 items-center gap-2 rounded-md bg-[#2563EB] px-3 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <Plus size={16} />
            New note
          </button>
        </div>
      </header>

      {compileError ? (
        <div
          role="alert"
          className="mb-5 rounded-md border border-[#DC2626] px-4 py-3 text-sm text-[#DC2626]"
        >
          {compileError}
        </div>
      ) : null}

      {preview ? (
        <section
          className="mb-5 overflow-hidden rounded-lg border border-[#E5E5E5]"
          aria-label="AGENTS.md preview"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[#E5E5E5] px-4 py-3">
            <div>
              <h2 className="font-semibold">AGENTS.md preview</h2>
              <p className="mt-1 text-sm text-[#777777]">
                Existing instructions stay unchanged. Review the AI-generated
                section before applying it.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="h-9 rounded-md border border-[#E5E5E5] px-3 text-sm"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={applying || preview.current === preview.proposed}
                className="h-9 rounded-md bg-[#2563EB] px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {applying ? "Applying..." : preview.current === preview.proposed ? "Already applied" : "Apply"}
              </button>
            </div>
          </div>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap px-4 py-4 font-mono text-xs leading-6">
            {preview.diff || preview.proposed}
          </pre>
        </section>
      ) : null}

      <div className="grid min-h-140 overflow-hidden rounded-lg border border-[#E5E5E5] md:min-h-170 md:grid-cols-[260px_minmax(0,1fr)]">
        <aside
          className="border-b border-[#E5E5E5] md:border-b-0 md:border-r"
          aria-label="Notes"
        >
          <div className="border-b border-[#E5E5E5] p-3">
            <label className="relative block">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#777777]"
                aria-hidden="true"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search notes"
                aria-label="Search notes"
                className="h-9 w-full rounded-md border border-[#E5E5E5] pl-9 pr-3 text-sm outline-none focus:border-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              />
            </label>
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              aria-label="Filter notes by type"
              className="mt-2 h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm focus:border-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <option value="all">All types</option>
              {TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-65 overflow-y-auto md:max-h-170">
            {filtered.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => {
                  setSelectedId(note.id);
                  setCreating(false);
                }}
                aria-current={selectedId === note.id ? "true" : undefined}
                className={`block w-full border-b border-[#E5E5E5] px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2563EB] ${
                  selectedId === note.id ? "bg-[#F7F7F7]" : "bg-white hover:bg-[#FAFAFA]"
                }`}
              >
                <span className="block truncate text-sm font-semibold">{note.title}</span>
                <span className="mt-1 block text-xs text-[#777777]">
                  {note.type} · {note.status}
                </span>
              </button>
            ))}
            {filtered.length === 0 ? (
              <div className="px-4 py-6 text-sm text-[#777777]" aria-live="polite">
                {isFiltering ? "No notes match this search." : "No notes yet."}
              </div>
            ) : null}
          </div>
        </aside>

        <section className="min-w-0 bg-white" aria-label="Note details">
          {creating ? (
            <NoteForm note={null} />
          ) : selected ? (
            <>
              <div className="border-b border-[#E5E5E5] px-5 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold">{selected.title}</h2>
                    <p className="mt-1 text-sm text-[#777777]">
                      {selected.type} · {selected.status} · {selected.date}
                      {selected.private ? " · private" : ""}
                    </p>
                    {selected.tags.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {selected.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded border border-[#E5E5E5] px-2 py-1 text-xs"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <DeleteNoteForm key={selected.id} note={selected} />
                </div>
              </div>
              <article className="note-content px-5 py-5 text-sm leading-7">
                <ReactMarkdown>{selected.content}</ReactMarkdown>
              </article>
              <NoteForm key={selected.id} note={selected} />
            </>
          ) : (
            <div className="flex min-h-90 flex-col items-center justify-center px-5 text-center text-sm text-[#777777] md:min-h-170">
              {notes.length === 0 ? (
                <>
                  <p className="font-medium text-[#222222]">Your first note starts here.</p>
                  <p className="mt-1">Capture a decision, convention, setup, or gotcha.</p>
                  <button
                    type="button"
                    onClick={() => setCreating(true)}
                    className="mt-4 h-9 rounded-md bg-[#2563EB] px-4 text-sm font-semibold text-white"
                  >
                    Create a note
                  </button>
                </>
              ) : (
                <p>Select a note to view it.</p>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
