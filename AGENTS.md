# Morning Brief — agent notes

This is the public product repository for Morning Brief (logical project `bolt-daily-research-agent`).
The browser entrypoint is `index.html`, which loads `src/main.tsx` and mounts `App`.

Do not commit private transcripts, credentials, `.env` files, or `.chatexports` into this tree.

## Commands

Node >= 20. `package-lock.json` is committed; install with `npm ci`.

- `npm run typecheck`, `npm run lint`, `npm run build`
- `npm run test:config` — migration credential guard
- `npm run offline-replay` — recorded AI-agents digest through the shipped ranker, no paid providers
- `npm run test:journey` — replay test plus digest write/read in a second process (needs a local Postgres)

Do not run live or paid model calls, Supabase deploys, or a dev server unless the task asks for it.
