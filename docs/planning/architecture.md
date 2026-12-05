# Sigamit MVP architecture proposal

The owner approved the supporting stack for architecture planning. This design implements the [Phase 2 decisions](brainstorming.md) using the [approved stack](stack-compatibility.md) and follows the [MVP task order](../superpowers/plans/2026-12-02-sigamit-mvp.md).

## Routes and responsibilities

| Proposed files | Responsibility |
| --- | --- |
| `src/app/(public)/` | Home, Features, How It Works, About, FAQ, Contact and Privacy. Public pages can render without a session. |
| `src/app/(auth)/` and `src/app/auth/confirm/route.ts` | Register, login, check inbox, password recovery and confirmation. Confirm email links using the Supabase token hash with an allowed link type and redirect to a fixed internal destination. |
| `src/proxy.ts` and `src/lib/supabase/server.ts` | Refresh auth cookies and create a request-scoped client. Pages and mutations verify identity at access time. Private and auth responses use private, no-store caching. |
| `src/app/(private)/` | Onboarding, Dashboard, Garage, vehicle details, record details and account settings. Shared vehicle and record forms serve onboarding and everyday use. |
| `src/features/vehicles/actions.ts` and `src/features/records/actions.ts` | Validate and save owner-scoped input. Return field errors or saved IDs. Reuse the same create ID when retrying a submission. |
| `src/app/documents/[id]/file/route.ts` | Verify document access and deliver its attachment with a private, no-store response. |
| `supabase/migrations/` | Version schema, constraints, row-level security (RLS) and private Storage policies. |

## Data model

- An Auth user owns many vehicles. Display names (`first_name`, optional `preferred_name`) and email stay in Supabase Auth (`auth.users.raw_user_meta_data`); onboarding completion is inferred dynamically from vehicle and record presence, with `public.user_preferences` planned for unit/locale defaults and notification/AI preferences.
- `vehicles` has a UUID, owner ID, required trimmed name, optional type, make, model, year and odometer, and nullable archive and deletion timestamps. Index owner and active status for Garage. A composite key on vehicle ID and owner ID lets the database reject mismatched record ownership.
- `records` has a UUID, vehicle and owner IDs, kind, event date, creation timestamp and optional notes and odometer. Validate fields by kind. Maintenance requires a service name, fuel requires litres or an amount, expenses require an amount, and documents require a title. A nonnegative integer amount stores centavos once. Expenses filters by cost, so maintenance and fuel costs can appear there without duplicate rows.
- Index records by owner, vehicle, event date and ID for stable, newest-first pagination. Add an owner and creation-time index for Dashboard activity. Use the same record ID when editing a timeline item through any filter.
- A document record can have one attachment. `document_attachments` stores record ID, owner ID, unique object key, validated media type, byte count and upload state. Use generated object keys scoped to the owner and record. The database enforces that the referenced record is an owned document.

## Request flows

1. **Timeline read.** Verify the session, load the requested vehicle through RLS, and fetch the first page of its records with a stable cursor. A missing vehicle and a vehicle owned by another account return the same unavailable response. An empty filter and a failed query have separate UI states.
2. **Document upload.** Save the document record before transferring its optional file. Validate the file at the server and reserve its attachment key before upload. Mark the attachment ready only after Storage succeeds. If the upload fails or the response is lost, retry against the same document and key. Keep the title and notes available and provide a way to continue without the attachment.
3. **Archive and delete.** Archive removes the vehicle from active lists and record creation. The owner can read its history and attachments in Archived Vehicles. Permanent deletion requires a separate confirmation. Mark deletion pending before deleting attachments, deny new writes during cleanup, and finalize database deletion only after Storage cleanup succeeds. Repeat cleanup safely if it stops partway.

## Access and privacy

| Actor | Vehicles and records | Attachments |
| --- | --- | --- |
| Anonymous or unverified account | Denied | Denied |
| Verified owner | Read own active and archived history. Write within the approved lifecycle rules. | Read own ready files. Upload to an owned active document. |
| Another verified account | Denied | Denied, even with an object key or document URL |

Apply the rules at server entry points, database RLS and Storage policies. Use the caller's session for routine operations and keep any privileged maintenance credential server-side. Redact tokens, file URLs, file names and private notes from logs. Validate file extension, MIME type and file signature, and enforce size limits before storing a file.

## Defaults for owner review

- Use PHP, kilometres and litres for the first release.
- Allow one PDF, JPEG or PNG per document, up to 5 MB. Confirm that the selected host supports the request size before relying on server uploads.
- Route Contact & Support to a designated support inbox. Confirm the address, mail delivery method and abuse controls before implementation.
- Keep archived records readable until the owner separately confirms permanent deletion. Define account deletion and backup retention with the eventual hosting and support setup before publishing Privacy.

## Migration and acceptance

- Create and check schema and RLS in an authorized non-production environment before enabling file flows. No backfill is planned for a new schema. If existing data is discovered, stop and inventory it before writing a migration. Preserve history and prepare a backup before any destructive rollback.
- Use two verified accounts and an unverified account to check reads, writes and downloads. Check session expiry, confirmation in another browser, date ties in pagination, create retries after a lost response, upload recovery, archive readability and interrupted deletion cleanup.
- During implementation, use `npm run dev` for local journeys, `npm run lint` and `npx tsc --noEmit` for static checks, and `npm run build` for the production build. Add scripts and lock dependencies during authorized setup. The MVP plan contains the remaining page and journey checks.
