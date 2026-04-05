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

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+
- A Supabase project

### Setup

```bash
# Install dependencies
pnpm install

# Copy env files
cp apps/web/.env.local.example apps/web/.env.local
# Edit .env.local with your Supabase credentials

# Run database migrations
# (via Supabase CLI or dashboard)

# Start development
pnpm dev
```

### Agent Setup

```bash
# Set environment variables
export GMR_SUPABASE_URL=https://your-project.supabase.co
export GMR_SUPABASE_ANON_KEY=your-anon-key

# Login
npx getmyreferral auth login

# Start agent (launches Chrome with persistent profile)
npx getmyreferral agent start
```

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
