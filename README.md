# AgentBrief

AgentBrief is a local-first workspace for capturing engineering decisions and
turning useful project knowledge into reviewed instructions for coding agents.

Record conventions, setup steps, decisions, and gotchas as Markdown notes. When
you compile, AgentBrief asks Groq to organize eligible notes into concise
engineering instructions. Review the proposed diff before applying it to the
configured output file, or download a format for another coding agent.

## What it does

- Create, edit, search, filter, and delete notes from a simple web interface.
- Organize notes by type: `decision`, `convention`, `setup`, or `gotcha`.
- Track note status, date, tags, and whether a note is private.
- Compile active, public notes into an AgentBrief-managed section in a
  configurable output file (defaults to `AGENTS.md`).
- Review the generated content and diff before choosing to apply it.
- Export generated instructions for GitHub Copilot, Cursor, or Claude Code.
- Keep notes and generated instructions as local files—no database required.

## Quick start

### Requirements

- Node.js 20.9 or newer
- A Groq API key to use the compile feature

### Install and run

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). You can create and manage
notes without a Groq API key; the key is only needed to compile them into the
configured instruction file.

### Configure Groq

Copy `.env.example` to `.env.local` and add your Groq API key:

```dotenv
GROQ_API_KEY=your-groq-api-key
```

The example file is safe to commit; `.env.local` is ignored by Git. Restart the
development server after changing environment variables.

| Variable | Default | Description |
| --- | --- | --- |
| `GROQ_API_KEY` | — | API key required for compilation |
| `GROQ_MODEL` | `openai/gpt-oss-20b` | Groq model used to compile notes |
| `MEMORY_DIR` | `memory` | Directory where Markdown notes are stored |
| `OUTPUT_PATH` | `for example: C:\Users\HP\Desktop\Projects\OtherProject\AGENTS.md` | File where reviewed instructions are written |

Relative `MEMORY_DIR` and `OUTPUT_PATH` values are resolved from the AgentBrief
project directory. `OUTPUT_PATH` can also be an absolute path outside this
project; for example, set it to the `AGENTS.md` in another repository. AgentBrief
creates the parent directory if it does not exist. Update `.env.local` and
restart the development server for the change to take effect.

`MEMORY_DIR` is independent of `OUTPUT_PATH`: changing the output location does
not move your notes.

## Working with notes

Notes are Markdown files with YAML front matter, stored by type:

```text
memory/
├── decisions/
├── conventions/
├── setup/
└── gotchas/
```

Each note has a title, type, status (`active`, `superseded`, or `draft`), date,
tags, a private flag, and Markdown content. AgentBrief derives a URL- and
file-safe ID from the title; duplicate IDs are not allowed.

The `memory/` directory is created automatically. User-created Markdown notes
inside it are ignored by Git; the empty `.gitkeep` files preserve the category
folders in a clone. Back up or move the `memory/` directory separately when
changing machines.

Only **active, public notes** are included when compiling. Draft, superseded,
and private notes stay out of the Groq request.

## Compile and apply instructions

1. Add or update the project notes you want reflected in your instructions.
2. Select **Compile AGENTS.md**. AgentBrief sends eligible notes and the
   existing unmanaged instructions from the configured output file to Groq as
   context.
3. Review the generated section and diff.
4. Choose **Apply** only when the proposal looks right.

AgentBrief adds or replaces only the section marked with its managed-section
markers. It does not automatically apply AI output, and it preserves the rest
of the configured output file. Review generated instructions carefully before
applying them.

To direct **Apply** to another repository, set `OUTPUT_PATH` in `.env.local` to
that repository's `AGENTS.md` path. AgentBrief reads the current file, includes
its unmanaged instructions as Groq context, and preserves them when applying
the reviewed section.

### Export for other coding agents

After compiling, choose an agent in the preview and download its instruction
file. Exports include only the generated AgentBrief instructions; they do not
overwrite files in your project. Move the downloaded file to the displayed
project path:

| Agent | Project path |
| --- | --- |
| GitHub Copilot | `.github/copilot-instructions.md` |
| Cursor | `.cursor/rules/agentbrief.mdc` |
| Claude Code | `CLAUDE.md` |

The Cursor export is configured as a project-wide rule. Keep any existing
agent-specific instructions when combining or replacing files.

## Privacy and deployment

- Notes and the output file are stored on the machine running AgentBrief.
- When compiling, active public notes and the existing unmanaged content from
  the configured output file are sent to Groq. Do not include secrets or
  sensitive information in those notes or instructions.
- The Groq API key is read on the server and should never be committed.
- The development and production servers bind to `127.0.0.1`.
- AgentBrief has no login or multi-user authorization. Do not expose it directly
  to a network or the public internet.
- Back up the `memory/` directory and generated output. Hosting on an
  ephemeral serverless filesystem or across multiple app instances is
  unsupported without persistent shared storage and suitable authentication.

## Build and checks

Run the test suite and linter:

```bash
npm test
npm run lint
```

Create and start a production build locally:

```bash
npm run build
npm start
```

## Built with

Next.js App Router, React, Tailwind CSS, Zod, Markdown files on disk, and the
Groq API. There is no database.

## License

AgentBrief is released under the [MIT License](./LICENSE).
