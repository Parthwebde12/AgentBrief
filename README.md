# AgentBrief

AgentBrief is a local-first notes manager for engineering decisions, conventions,
setup instructions, and gotchas. It compiles active, public notes into a managed
section of `AGENTS.md` with Groq. Existing instructions are preserved, and you
review the complete proposed diff before applying it.

## Requirements

- Node.js 20.9 or newer
- A Groq API key to use the compile feature

## Getting started

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Notes can be created,
edited, searched, filtered by type, and deleted without configuring an API key.

To compile notes, add your key to `.env.local`:

```dotenv
GROQ_API_KEY=your-groq-api-key
```

The key is read only by the server and must not be committed. Optional settings:

| Variable | Default | Description |
| --- | --- | --- |
| `GROQ_MODEL` | `openai/gpt-oss-20b` | Groq model used to compile notes |
| `MEMORY_DIR` | `memory` | Directory containing Markdown notes |
| `OUTPUT_PATH` | `AGENTS.md` | Destination for the reviewed compiled output |

Relative paths are resolved from the project directory.

## Notes and privacy

Notes are Markdown files with YAML front matter, stored under `memory/` by type:
`decisions/`, `conventions/`, `setup/`, and `gotchas/`. The note title generates
its ID; duplicate IDs are rejected. Notes support the types above, statuses
`active`, `superseded`, or `draft`, comma-separated tags, a date, and a private
flag.

Private notes, drafts, and superseded notes are excluded from requests to Groq.
When you choose **Compile AGENTS.md**, active public notes and the existing
`AGENTS.md` instructions are sent to Groq so it can avoid duplication. Do not put
secrets in public notes or in `AGENTS.md`. The app shows a preview and diff; the
output file is not changed until you choose **Apply**. AI output can be wrong,
so review the proposal before applying it.

## Build and run

```bash
npm run build
npm start
```

The development and production servers bind to `127.0.0.1`. AgentBrief has no
login or multi-user authorization; do not expose it directly to a network or the
public internet.

Notes and the generated `AGENTS.md` are stored on local disk. Back up the
`memory/` directory and the configured output file. Hosting on an ephemeral
serverless filesystem or multiple app instances is unsupported unless you first
provide shared persistent storage and suitable authentication.

Run the checks with:

```bash
npm test
npm run lint
```

The project uses Next.js App Router, React, Tailwind CSS, Zod validation, and
file-based Markdown storage. There is no database.
