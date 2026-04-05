# GetMyReferral

Career acceleration platform that automates the job referral process. Cloud dashboard + local browser agent.

## Architecture

- **Dashboard**: Next.js 15 + Supabase + shadcn/ui, deployed on Vercel
- **Agent**: Node.js CLI that controls your real Chrome via CDP (Chrome DevTools Protocol)
- **AI**: Resume tailoring via MiniMax/OpenAI/Anthropic with fallback chain

## Monorepo Structure

```
apps/
  web/          Next.js dashboard
  agent/        Local CLI agent
packages/
  shared/       Types, constants, qualification rules
  db/           Supabase client and database types
  ai/           LLM integration (MiniMax, OpenAI, Anthropic)
supabase/
  migrations/   Database schema
```

## What stays out of Git (`.gitignore`)

These paths are **not committed** so secrets and machine-local artifacts never reach GitHub:

| Pattern | Why |
| -------- | --- |
| `.env`, `.env.local`, `.env.*.local` | Supabase keys, encryption keys, and other secrets |
| `node_modules/` | Dependencies (reinstall with `pnpm install`) |
| `.next/` | Next.js build cache |
| `.turbo/`, `dist/`, `out/` | Build outputs |
| `.vercel`, `.supabase` | Host / CLI local config |
| `*.log`, `coverage/`, `*.tsbuildinfo` | Logs and tooling noise |

**You must create env files locally** after cloning (see [Environment setup](#environment-setup)). Only the **example** files are in the repo: `apps/web/.env.local.example`, `apps/agent/.env.example`.

## Supabase setup (Supabase MCP)

If you use the **Supabase MCP** in Cursor (or similar) against your project, you can mirror what we did for a fresh database:

1. **`apply_migration`** — Run the SQL from `supabase/migrations/` in order:
   - `00001_initial_schema.sql` — tables, indexes, RLS, triggers, `tasks` on Realtime publication
   - `00002_profile_agent_limits.sql` — `daily_connection_limit`, `daily_message_limit`, `agent_ramp_speed` on `profiles`
2. **`execute_sql`** — Optional extras applied the same way:
   - Storage bucket `resumes` (public PDFs, size limit, MIME allowlist)
   - RLS policies on `storage.objects` for `resumes` (per-user folders + public read for shareable links)
   - `ALTER PUBLICATION supabase_realtime ADD TABLE` for `agent_sessions` and `companies` (in addition to `tasks` from the first migration)
3. **`get_project_url`** / **`get_publishable_keys`** — Copy **Project URL** and **anon** (or publishable) key into your env files.
4. **`generate_typescript_types`** — Regenerate `packages/db/src/database.types.ts` if the live schema drifts from the repo (then adjust app code if needed).
5. **`list_tables`** / **`list_migrations`** — Verify tables and applied migrations.

**Without MCP:** use the [Supabase CLI](https://supabase.com/docs/guides/cli) (`supabase db push` / linked project) or paste migration SQL in the Dashboard SQL editor.

## Environment setup

### Web app (`apps/web`)

```bash
cp apps/web/.env.local.example apps/web/.env.local
```

Edit `apps/web/.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL` — from Supabase project settings
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon (or publishable) key
- `API_KEY_ENCRYPTION_KEY` — **64-character hex** (32 random bytes), e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`  
  Used server-side to encrypt stored LLM API keys; **do not commit** this value.

### Agent (`apps/agent`)

```bash
cp apps/agent/.env.example apps/agent/.env
```

Set `GMR_SUPABASE_URL` and `GMR_SUPABASE_ANON_KEY` to the same project (or export them in your shell).

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+
- A Supabase project (schema applied — see [Supabase setup](#supabase-setup-supabase-mcp))

### Install and run the dashboard

```bash
pnpm install
pnpm dev
```

On Windows, if a corporate proxy causes `SELF_SIGNED_CERT_IN_CHAIN` during auth, the web app’s dev script may set `NODE_TLS_REJECT_UNAUTHORIZED=0` for local use only; **do not use that in production.**

### Agent CLI

From the repo root (after `pnpm build` so `dist/` exists):

```bash
pnpm --filter getmyreferral exec gmr auth login
pnpm --filter getmyreferral exec gmr agent start
```

Or from `apps/agent` with env vars set: `pnpm exec gmr auth login` / `pnpm exec gmr agent start`.

## Key Features

- **Tracking Kanban**: Company-centric pipeline board
- **AI Resume Tailoring**: LaTeX-based, per-company customization
- **Smart Safety**: Rate limiting, gradual ramp-up, detection avoidance
- **Message Templates**: Customizable with auto-fill variables
- **Follow-up Automation**: Scheduled follow-ups with configurable delays
- **Analytics**: Funnel metrics, acceptance rates, activity tracking

## Tech Stack

- **Frontend**: Next.js 15, React 19, Tailwind CSS v4, shadcn/ui
- **Backend**: Supabase (PostgreSQL, Auth, Realtime, Storage)
- **Agent**: Playwright CDP client, real Chrome browser
- **AI**: MiniMax M2.7 via OpenAI SDK (with fallback chain)
- **LaTeX**: Tectonic compiler (with pdflatex fallback)
- **Monorepo**: Turborepo + pnpm
