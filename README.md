# Sigamit

A responsive personal vehicle log and automotive ownership platform for tracking maintenance, fuel, ownership expenses, private documents, schedules, finances, vehicle photos, and verifiable digital vehicle passports.

## Stack

- **Framework:** Next.js `16.4.6` (App Router) & React `19.3.1`
- **Language:** TypeScript `5.9.3`
- **Runtime:** Node.js `24.x`
- **Backend:** Supabase (`@supabase/supabase-js` `2.120.0`, `@supabase/ssr` `0.12.7`) — Auth, PostgreSQL with Row-Level Security (RLS), and private Storage

## Route Structure

- `src/app/(public)/` — Public marketing, support, and shared passport routes (`/`, `/features`, `/how-it-works`, `/about`, `/faq`, `/contact`, `/privacy`, `/passport/[token]`)
- `src/app/(auth)/` — Authentication, confirmation, and recovery (`/login`, `/register`, `/check-email`, `/forgot-password`, `/reset-password`) and `src/app/auth/confirm/route.ts`
- `src/app/(private)/` — Verified-owner workspace (`/dashboard`, `/onboarding`, `/garage`, `/garage/archived`, `/finances`, `/reminders`, `/documents`, `/insights`, `/vehicles/[id]`, `/vehicles/[id]/passport`, `/settings`)
- `src/app/api/` — Authenticated AI & vehicle media endpoints (`/api/ai/scan-receipt`, `/api/ai/ask`, `/api/ai/buyer-summary`, `/api/media/vehicle-lookup`, `/api/media/pixabay`)
- `src/app/documents/[id]/file/route.ts` & `src/app/vehicles/[id]/photo/route.ts` — Authenticated private attachment and vehicle photo streams

## Environment Variables

Copy `.env.example` to `.env.local` and supply your Supabase project values:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Optional AI & vehicle photo lookup keys
GEMINI_API_KEY=
PIXABAY_API_KEY=
GOOGLE_CSE_API_KEY=
GOOGLE_CSE_CX=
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
