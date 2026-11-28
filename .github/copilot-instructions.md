# AgentBrief

AgentBrief is a local-first Next.js app for storing engineering notes as
Markdown and compiling selected notes into a reviewed section of `AGENTS.md`.

## Architecture

- The UI is in `app/`. Server actions in `app/actions.js` validate inputs and
  delegate persistence and compilation to `core/`.
- `core/memory.js` stores notes under `memory/`; note IDs are generated from
  titles and validated as lowercase slugs.
- `core/ai.js` is the only module that calls Groq. Include only active,
  non-private notes in the request.
- `core/output.js` owns the AgentBrief markers, preserves unmanaged
  `AGENTS.md` content, and validates previews before writes.
- The app uses JavaScript, Next.js App Router, Tailwind, Zod, and Markdown
  files. There is no database.

## Rules

- This app uses Server Actions, not API route handlers. Keep UI and request
  orchestration in `app/`; keep file, AI, and domain logic in `core/`.
- Validate form and server-action inputs, note data, and AI output with the
  existing Zod schemas.
- Treat note content and AI output as untrusted. Never bypass preview approval
  before writing compiled content to `AGENTS.md`.
- Do not send private, draft, or superseded notes to Groq. Existing unmanaged
  `AGENTS.md` content is sent as compilation context; do not put secrets there.
- Keep `GROQ_API_KEY` server-side in `.env.local`. Never log or commit it.
- The dev and production scripts bind to `127.0.0.1`. Do not expose the app
  directly to a network; it has no authentication.
- `memory/` is gitignored local data. Do not commit note files unless asked.
- Use `node:path` for filesystem paths.

## Workflow

- Add and edit notes in the app. Use **Compile AGENTS.md**, review the diff,
  then choose **Apply** to update the managed section.
- Run `npm test` and `npm run lint` after code changes. Use `npm run build` to
  verify a production build.