"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { AGENT_EXPORT_TARGETS, createAgentExport } from "../core/agent-exports.js";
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
        className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-[#FAFBFD] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2563EB]"
        aria-expanded={open}
      >
        <span>
          <span className="block text-sm font-semibold text-[#222222]">
            {note ? "Edit note" : "New note"}
          </span>
          <span className="mt-0.5 block text-xs font-normal text-[#777777]">
            {note ? "Update this note's details." : "Add a decision, convention, setup, or gotcha."}
          </span>
        </span>
        {open ? (
          <ChevronDown size={18} className="text-[#777777]" />
        ) : (
          <ChevronRight size={18} className="text-[#777777]" />
        )}
      </button>

      {open ? (
        <form
          action={formAction}
          className="border-t border-[#E5E5E5] bg-[#FCFCFD] px-5 py-5"
        >
          {note ? <input type="hidden" name="id" value={note.id} /> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium sm:col-span-2">
              <span>Title</span>
              <input
                name="title"
                required
                defaultValue={note?.title || ""}
                placeholder="e.g. Keep API routes thin"
                className="h-11 rounded-lg border border-[#E5E5E5] bg-white px-3.5 font-normal outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              <span>Type</span>
              <select
                name="type"
                defaultValue={note?.type || "decision"}
                className="h-11 rounded-lg border border-[#E5E5E5] bg-white px-3.5 font-normal outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              >
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-2 text-sm font-medium">
              <span>Status</span>
              <select
                name="status"
                defaultValue={note?.status || "active"}
                className="h-11 rounded-lg border border-[#E5E5E5] bg-white px-3.5 font-normal outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-2 text-sm font-medium">
              <span>Date</span>
              <input
                name="date"
                type="date"
                required
                defaultValue={note?.date || today()}
                className="h-11 rounded-lg border border-[#E5E5E5] bg-white px-3.5 font-normal outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              <span>Tags</span>
              <input
                name="tags"
                defaultValue={note?.tags?.join(", ") || ""}
                placeholder="api, backend"
                className="h-11 rounded-lg border border-[#E5E5E5] bg-white px-3.5 font-normal outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium sm:col-span-2">
              <span>Content</span>
              <textarea
                name="content"
                required
                rows={10}
                defaultValue={note?.content || ""}
                placeholder="Write the rule, why it exists, and any useful examples..."
                className="min-h-48 resize-y rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-3 font-mono text-sm font-normal leading-6 outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E5E5] pt-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="private"
                defaultChecked={note?.private || false}
                className="h-4 w-4 accent-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              />
              <span>Keep this note private from Groq</span>
            </label>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {note ? (
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="h-10 rounded-lg border border-[#E5E5E5] bg-white px-4 text-sm font-medium transition-colors hover:bg-[#F7F8FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  Cancel
                </button>
              ) : null}
              {state?.error ? (
                <p role="alert" className="max-w-xs text-sm text-[#DC2626]">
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
                className="h-10 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50"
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
  const [exportTarget, setExportTarget] = useState(AGENT_EXPORT_TARGETS[0].id);
  const [exportMessage, setExportMessage] = useState("");
  const [exportFailed, setExportFailed] = useState(false);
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
    setExportMessage("");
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

  function handleExport() {
    if (!preview) return;

    try {
      const exported = createAgentExport(exportTarget, preview.proposed);
      const url = URL.createObjectURL(
        new Blob([exported.content], { type: "text/markdown;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = exported.fileName;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportFailed(false);
      setExportMessage(`Downloaded. Place the file at ${exported.filePath}.`);
    } catch (error) {
      setExportFailed(true);
      setExportMessage(
        error instanceof Error ? error.message : "Could not export the instructions.",
      );
    }
  }

  const selectedExportTarget = AGENT_EXPORT_TARGETS.find(
    (target) => target.id === exportTarget,
  );

  return (
    <main className="mx-auto min-h-screen w-full max-w-280 px-4 py-6 sm:px-6 sm:py-8">
      <header className="mb-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#E5E5E5] bg-white text-[#2563EB]">
            <BookOpen size={21} strokeWidth={1.8} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2563EB]">
              Engineering memory
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-[#222222]">
                AgentBrief
              </h1>
              <span className="rounded-full border border-[#E5E5E5] px-2 py-0.5 text-[11px] font-medium text-[#666666]">
                Local-first
              </span>
            </div>
            <p className="mt-0.5 text-sm text-[#666666]" aria-live="polite">
              {notes.length} {notes.length === 1 ? "note" : "notes"} saved locally
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <button
            type="button"
            onClick={handleCompile}
            disabled={compiling}
            className="flex h-10 items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-3.5 text-sm font-semibold transition-colors hover:bg-[#F7F8FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles size={16} className="text-[#2563EB]" aria-hidden="true" />
            {compiling ? "Compiling..." : "Compile AGENTS.md"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedId(null);
              setCreating(true);
            }}
            className="flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <Plus size={16} />
            New note
          </button>
        </div>
      </header>

      {compileError ? (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
        >
          {compileError}
        </div>
      ) : null}

      {preview ? (
        <section
          className="mb-5 overflow-hidden rounded-xl border border-[#E5E5E5] bg-white"
          aria-label="AGENTS.md preview"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-[#E5E5E5] px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold text-[#222222]">AGENTS.md preview</h2>
              <p className="mt-1 text-sm text-[#777777]">
                Existing instructions stay unchanged. Review the AI-generated
                section before applying it.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="h-10 rounded-lg border border-[#E5E5E5] bg-white px-4 text-sm font-medium transition-colors hover:bg-[#F7F8FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={applying || preview.current === preview.proposed}
                className="h-10 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {applying
                  ? "Applying..."
                  : preview.current === preview.proposed
                    ? "Already applied"
                    : "Apply"}
              </button>
            </div>
          </div>
          <div className="border-b border-[#E5E5E5] bg-[#FCFCFD] px-5 py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <label className="grid gap-1.5 text-sm font-medium">
                <span>Export for</span>
                <select
                  value={exportTarget}
                  onChange={(event) => {
                    setExportTarget(event.target.value);
                    setExportMessage("");
                  }}
                  className="h-10 min-w-52 rounded-lg border border-[#E5E5E5] bg-white px-3 text-sm font-normal outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                >
                  {AGENT_EXPORT_TARGETS.map((target) => (
                    <option key={target.id} value={target.id}>
                      {target.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-col gap-2 sm:items-end">
                {selectedExportTarget ? (
                  <p className="text-xs text-[#666666]">
                    Save as <code className="font-mono">{selectedExportTarget.filePath}</code>
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={handleExport}
                  className="flex h-10 items-center justify-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-3.5 text-sm font-semibold transition-colors hover:bg-[#F7F8FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  <Download size={16} aria-hidden="true" />
                  Download file
                </button>
              </div>
            </div>
            {exportMessage ? (
              <p
                role={exportFailed ? "alert" : "status"}
                className={`mt-2 text-xs ${exportFailed ? "text-[#B91C1C]" : "text-[#166534]"}`}
              >
                {exportMessage}
              </p>
            ) : null}
          </div>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap bg-[#FCFCFD] px-5 py-4 font-mono text-xs leading-6">
            {preview.diff || preview.proposed}
          </pre>
        </section>
      ) : null}

      <div className="grid min-h-[520px] overflow-hidden rounded-xl border border-[#E5E5E5] bg-white md:grid-cols-[272px_minmax(0,1fr)]">
        <aside
          className="flex min-h-0 flex-col border-b border-[#E5E5E5] md:border-b-0 md:border-r"
          aria-label="Notes"
        >
          <div className="border-b border-[#E5E5E5] p-4">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#222222]">Your notes</h2>
                <p className="mt-0.5 text-xs text-[#777777]">Decisions and team context</p>
              </div>
              <span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 text-xs font-semibold text-[#555555]">
                {notes.length}
              </span>
            </div>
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
                className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white pl-9 pr-3 text-sm outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </label>
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              aria-label="Filter notes by type"
              className="mt-2 h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-sm outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
            >
              <option value="all">All types</option>
              {TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-64 overflow-y-auto md:max-h-[620px]">
            {filtered.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => {
                  setSelectedId(note.id);
                  setCreating(false);
                }}
                aria-current={selectedId === note.id ? "true" : undefined}
                className={`block w-full border-b border-[#E5E5E5] border-l-2 px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2563EB] ${
                  selectedId === note.id
                    ? "border-l-[#2563EB] bg-[#F5F8FF]"
                    : "border-l-transparent bg-white hover:bg-[#FAFBFD]"
                }`}
              >
                <span className="block truncate text-sm font-semibold text-[#222222]">
                  {note.title}
                </span>
                <span className="mt-1.5 flex items-center gap-1.5 text-xs text-[#777777]">
                  <span className="capitalize">{note.type}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{note.status}</span>
                </span>
              </button>
            ))}
            {filtered.length === 0 ? (
              <div
                className="flex flex-col items-center px-5 py-10 text-center"
                aria-live="polite"
              >
                <div className="mb-3 flex size-10 items-center justify-center rounded-full border border-[#E5E5E5] text-[#777777]">
                  <Search size={17} aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-[#333333]">
                  {isFiltering ? "No matches found" : "No notes yet"}
                </p>
                <p className="mt-1 max-w-48 text-xs leading-5 text-[#777777]">
                  {isFiltering
                    ? "Try another search or choose a different type."
                    : "Create a note to start building your project memory."}
                </p>
              </div>
            ) : null}
          </div>
        </aside>

        <section
          className="min-h-[520px] min-w-0 bg-white"
          aria-label="Note details"
        >
          {creating ? (
            <NoteForm note={null} />
          ) : selected ? (
            <>
              <div className="border-b border-[#E5E5E5] px-5 py-5 sm:px-7">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
                      Note details
                    </p>
                    <h2 className="mt-1.5 break-words text-xl font-semibold tracking-tight text-[#222222] sm:text-2xl">
                      {selected.title}
                    </h2>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 font-medium capitalize text-[#1D4ED8]">
                        {selected.type}
                      </span>
                      <span className="rounded-full border border-[#E5E5E5] px-2.5 py-1 font-medium capitalize text-[#555555]">
                        {selected.status}
                      </span>
                      <span className="text-[#777777]">{selected.date}</span>
                      {selected.private ? (
                        <span className="rounded-full border border-[#E5E5E5] px-2.5 py-1 font-medium text-[#555555]">
                          Private
                        </span>
                      ) : null}
                    </div>
                    {selected.tags.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {selected.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-[#F3F4F6] px-2.5 py-1 text-xs text-[#555555]"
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
              <article className="note-content min-h-40 px-5 py-6 text-sm leading-7 sm:px-7">
                <ReactMarkdown>{selected.content}</ReactMarkdown>
              </article>
              <NoteForm key={selected.id} note={selected} />
            </>
          ) : (
            <div className="flex min-h-[520px] flex-col items-center justify-center px-5 py-10 text-center">
              {notes.length === 0 ? (
                <>
                  <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB]">
                    <FileText size={23} strokeWidth={1.8} aria-hidden="true" />
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#2563EB]">
                    Start your project memory
                  </p>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#222222] sm:text-2xl">
                    Keep important context close.
                  </h2>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-[#666666]">
                    Capture a decision, convention, setup, or gotcha so your
                    project knowledge is easy to find later.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(null);
                      setCreating(true);
                    }}
                    className="mt-6 flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                  >
                    <Plus size={16} aria-hidden="true" />
                    Create your first note
                  </button>
                  <p className="mt-4 text-xs text-[#777777]">
                    Your notes stay on this device.
                  </p>
                </>
              ) : (
                <>
                  <div className="mb-4 flex size-12 items-center justify-center rounded-full border border-[#E5E5E5] text-[#777777]">
                    <BookOpen size={20} aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium text-[#333333]">
                    Select a note to view its details.
                  </p>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
