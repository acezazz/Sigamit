# Sigamit

A responsive personal vehicle log for tracking maintenance, fuel, ownership expenses, and private documents per vehicle.

## Stack

- **Framework:** Next.js `16.4.6` (App Router) & React `19.3.1`
- **Language:** TypeScript `5.9.3`
- **Runtime:** Node.js `24.x`
- **Backend:** Supabase (`@supabase/supabase-js` `2.120.0`, `@supabase/ssr` `0.12.7`) — Auth, PostgreSQL with Row-Level Security (RLS), and private Storage

## Route Structure

- `src/app/(public)/` — Public marketing and support routes (`/`, `/features`, `/how-it-works`, `/about`, `/faq`, `/contact`, `/privacy`)
- `src/app/(auth)/` — Authentication, confirmation, and recovery (`/login`, `/register`, `/check-email`, `/forgot-password`, `/reset-password`) and `src/app/auth/confirm/route.ts`
- `src/app/(private)/` — Verified-owner workspace (`/dashboard`, `/onboarding`, `/garage`, `/garage/archived`, `/vehicles/[id]`, `/settings`)
- `src/app/documents/[id]/file/route.ts` — Authenticated private attachment downloads

## Environment Variables

Copy `.env.example` to `.env.local` and supply your Supabase project values:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Never commit `.env.local` or `supabase/.temp/` link metadata.

## Local Scripts

```bash
npm run dev       # Start local Next.js development server
npm run lint      # Run ESLint across application source
npm run typecheck # Run TypeScript compiler checks
npm run build     # Build production Next.js bundle
node --test tests/domain.test.mts # Run pure domain unit tests on Node 24
```

## Documentation

- [Workspace instructions](AGENTS.md)
- [Project context](.PROJECT_CONTEXT.md)
- [MVP status & verification log](docs/development/mvp-status.md)
