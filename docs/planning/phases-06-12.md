# Sigamit roadmap review — Phases 6 through 12

The owner approved all seven phases in this review. [Phase 3 requirements](product-requirements.md), [Phase 4 research](competitor-research.md), and Phase 5 MVP Definition are also approved. The [MVP implementation plan](../superpowers/plans/2026-12-02-sigamit-mvp.md) provides the approved scope. The [implementation review](mvp-acceptance.md) tracks delivery evidence.

## Phase 6 — Technology stack

Carry forward the approved Node.js 24 LTS, Next.js App Router, React, TypeScript, and Supabase stack. Use native form controls and CSS for the first release. Use the existing pinned stack and lockfile. The host must support a Node runtime, Supabase Auth callbacks, and multipart requests large enough for a 5 MB file plus form overhead. Confirm the runtime and request size on the selected host before release. [Stack compatibility review](stack-compatibility.md)

## Phase 7 — Database design

An Auth user owns multiple vehicles, each vehicle has multiple records, and a document record can have one private attachment. Keep a single cost in centavos per record and derive the Expenses view from records with costs. Archive retains history and stops new entries. Permanent deletion requires explicit confirmation and retryable file cleanup before the history is removed.

Require verified identity and ownership in database and Storage access checks. Before release, verify an owner can retrieve an archived vehicle and its attachment, a different account cannot read or write them, and an interrupted delete can resume without exposing or orphaning files. Compare the hosted migration history to the local SQL and review any drift before applying new changes. [Schema and lifecycle design](architecture.md)

## Phase 8 — Software architecture

Carry forward the approved public, auth, and private route groups. Supabase handles authentication and persistence. Request-scoped clients use the caller's session. Verify identity before private reads and mutations, restrict confirmation and recovery destinations to known internal paths, and keep private responses out of shared caches.

Use shared record forms from onboarding and the timeline. Show a useful retry when Garage or Dashboard cannot load. Preserve a saved document when its upload fails and retry against the same record. Review the existing upload, archive, and deletion paths against these behaviors before release. [Route and request flows](architecture.md)

## Phase 9 — UI/UX and motion design

Retain the Sigamit wordmark and use the owner-approved charcoal-and-emerald dark default with a calibrated light theme option (`System / Dark / Light`), shared tokens for typography, spacing, color, focus, and feedback, and accessible drawers/dialogs. On phones, keep primary log actions immediately reachable and prevent horizontal overflow at `320px`.

| Screen | Proposed layout |
| --- | --- |
| Home | Value statement, create-account action, and sample vehicle timeline. |
| Account and onboarding | One column with visible labels and a clear next action. The walkthrough offers Skip to Dashboard at every step. |
| Dashboard and Garage | Lead with the next action or recent activity. Show vehicle names and separate active and archived views. |
| Timeline and record form | Show the vehicle first, then filters and entries. Keep add and edit actions close to the relevant record and confirm permanent deletion. |
| Settings | Group email and verification, password recovery, support, and logout. |

Proposed motion uses CSS. When a save succeeds or fails, announce it immediately and use an optional 150 ms ease-out fade on the status message. A new state replaces the previous effect without delaying input. On narrow screens, feedback stays beside the triggering control. Reduced-motion mode displays the same message immediately. Keep interactive controls visible during transitions.

## Phase 10 — Integrations and AI tools

The MVP uses Supabase Auth, PostgreSQL, and private Storage. Confirm the production email delivery settings for verification and password reset during hosting setup. The FAQ is the current support route. Add inbox delivery only after the owner selects an address and delivery service. No user-facing AI or new MCP integration is required by the approved owner journeys. The existing workspace skills support development and review. [Workspace skills index](../ai/skills-index.md)

## Phase 11 — Development workflow

Continue inline in the existing local main checkout as requested. Use AGENTS.md and the relevant workspace skills. Inspect the working tree before editing, preserve unrelated changes, and record a focused verification result for each slice. Sequence the outstanding work around vehicle editing and recent activity, attachment retry and deletion recovery, then acceptance and release preparation.

When commits are authorized, stage exact files, inspect the staged changes, and keep local commits and Git publication as separate decisions. Review migration files and exclude local environment files, Supabase link metadata, and build output from publication. [Seven-stage implementation review](mvp-acceptance.md)

## Phase 12 — Testing and deployment

| Check | Acceptance evidence |
| --- | --- |
| Build and accounts | Production build and lint pass. Verify registration, expired links, password reset, and session recovery on the hosted origin. |
| Vehicle and record journeys | Save a vehicle with only a name, complete or skip setup, log fuel, and edit a maintenance cost once. Verify the edit appears in both filters. |
| Privacy and recovery | Use two controlled accounts in a test environment. Verify access denials and test a failed upload, retry on the same record, archive, and interrupted cleanup. |
| Accessibility | Test keyboard focus, status messages, and the core forms at 320 CSS pixels. |
| Deploy and recover | Select the host and HTTPS origin, configure Supabase Auth redirects and host variables, and smoke-test after deployment. Monitor auth, dashboard, and upload errors with private fields excluded from logs. Keep the prior working release available and document how to restore it. Review database changes separately before rolling back an app release. |

The owner reported passing a local walkthrough. The [deployment checklist](deployment.md) lists host setup. A deployment decision still needs the host and production URL, the outstanding checks above, and explicit authorization for publication and deployment.
