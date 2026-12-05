# Sigamit Phase 2 product and UX decisions

The owner selected `1A, 2D, 3A` and then approved the revised onboarding flow and the Phase 2 sitemap and user journeys in the product discovery conversation.

1. **1A — Email verification.** Owners verify their email before they can create private vehicle records.
2. **2D — Guided onboarding.** After verification, owners can add a vehicle, save a first record, and see it in the vehicle timeline. The walkthrough uses the regular vehicle and record forms. Owners can skip to Dashboard at any point and keep anything already saved. Dashboard offers the next action when a vehicle or record is missing. This supersedes the proposed single-form setup.
3. **3A — Private document uploads.** Owners can save a titled document record with optional notes and an optional private file. They can find it later in their vehicle timeline.

These decisions cover product and UX planning. See the [project context](../../.PROJECT_CONTEXT.md) for phase and implementation approvals.

## Additional Phase 2 decisions

The owner approved the following proposed defaults by selecting `1A, 2A, 3A, 4A, 5A, 6A`.

1. **1A — Skippable onboarding.** Owners may skip any walkthrough step and go to Dashboard. Dashboard shows the next action needed to add a vehicle or first record. Work already saved remains available.
2. **2A — Minimal vehicle setup.** A recognizable vehicle name is required. Vehicle type, make, model, year, and odometer are optional.
3. **3A — Initial record types.** The first release covers maintenance, fuel, expenses, and documents.
4. **4A — Shared cost visibility.** A maintenance record with a cost appears in both Maintenance and Expenses views. Owners enter the cost once.
5. **5A — Vehicle archive and deletion.** Archiving retains the vehicle and its records. Permanent deletion has a separate confirmation flow. Retention and access details remain to be specified in requirements and security planning.
6. **6A — Recoverable upload failure.** If a document upload fails, retain the document record and let the owner retry or continue without the file.

These selections approve product behavior for Phase 2 planning. They do not authorize phase advancement, application implementation, or changes to the database or file storage.
