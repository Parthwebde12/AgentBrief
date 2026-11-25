import { Suspense } from "react";
import { connection } from "next/server";
import { listNotes } from "../core/memory.js";
import NoteManager from "./NoteManager";

async function MemoryManager() {
  await connection();
  const notes = await listNotes();
  return <NoteManager notes={notes} />;
}

export default function Home() {
  return (
    <Suspense fallback={<main className="p-6 text-sm">Loading notes...</main>}>
      <MemoryManager />
    </Suspense>
  );
}
