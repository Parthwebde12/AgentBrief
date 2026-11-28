# AgentBrief

AgentBrief is a local-first notes manager for engineering decisions, conventions,
setup instructions, and gotchas. It can compile public notes into an `AGENTS.md`
file with Groq. Review the proposed changes before applying them.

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

Private notes remain local and are excluded from requests to Groq. Public notes
are sent to Groq only when you choose **Compile AGENTS.md**. The app shows a
preview and diff; the output file is not changed until you choose **Apply**.

## Development

```bash
npm test
npm run lint
npm run build
```

The project uses Next.js App Router, React, Tailwind CSS, Zod validation, and
file-based Markdown storage. There is no database.
