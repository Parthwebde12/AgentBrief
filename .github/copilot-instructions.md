# AgentBrief

Local-first tool: Markdown notes (decisions, conventions, setup, gotchas)
compiled by Groq into an AGENTS.md for coding agents.

## Stack
Next.js (App Router), plain JavaScript (no TypeScript), Tailwind,
Zod, gray-matter, groq-sdk, diff, react-markdown. No database.

## Rules
- Route handlers are thin: validate with Zod, call core/.
- All logic lives in core/. Only core/ai.js talks to Groq.
- Notes are files in memory/. Note IDs are generated slugs; reject ".." or slashes.
- Send only active, public notes to Groq; never send notes with private: true.
- Preserve existing AGENTS.md content outside the AgentBrief-managed section.
- Validate every API input and every AI response with Zod.
- AI output is untrusted: validate it and require user approval in the preview
  before writing AGENTS.md.
- GROQ_API_KEY stays server-side in .env.local. Never log or commit it.
- Runs on localhost only. Windows: use node:path.

## Workflow
Small commits, one working change each. Run the app before committing.