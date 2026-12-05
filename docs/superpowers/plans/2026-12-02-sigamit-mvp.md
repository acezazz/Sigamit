# Sigamit MVP Implementation Plan

> For execution, use Superpowers Executing Plans inline with Caveman Lean Build and the relevant workspace skills. Work in the existing local main checkout, as requested. Check the branch and working tree first and preserve unrelated changes.

**Goal** — Let a first-time vehicle owner create a verified account, add a vehicle, and keep and retrieve maintenance, fuel, expense, and document records on a phone.

**Spec** — [Approved Phase 2 decisions](../../planning/brainstorming.md) and the approved sitemap and journeys from the product discovery conversation.

**Stack and architecture** — Supabase is the approved backend direction. Supporting framework, versions, packages, file paths within the app, and implementation interfaces follow the compatibility review and architecture approval. The route names below are proposed for review.

## 1. Compatibility and architecture

- [ ] Use the workspace technology-research skill to review the proposed supporting stack. Record supported runtime and package versions, compatibility with Supabase and the deployment target, alternatives, and which dependencies each feature actually needs. Present the recommendation for owner review.
- [ ] After the stack review, use software-architecture, database-design, and security-review to define route and file ownership, auth callbacks, record and attachment contracts, and the owner access matrix. Resolve archive visibility, permanent deletion and attachment cleanup, accepted file types and limits, currency and distance defaults, and support delivery. Add exact repository paths and verification commands to the plan once the stack is approved.
- [ ] After implementation authorization, establish the local app foundation and environment configuration. Verify that the app starts locally and that secrets stay outside tracked files. Obtain separate authorization for changes to any Supabase database or Storage environment and for installation if approval does not explicitly include it.

## 2. Public site and support

- [ ] Build Home, Features, How It Works, About, FAQ, Contact & Support, and Privacy. Home shows an example vehicle timeline. Features explains the four record types. How It Works shows verification, the walkthrough, and the first saved record. Publish only confirmed About and Privacy content.
- [ ] Provide registration, login, and support links in public navigation. Make support reachable from the signed-in app as well. Implement the agreed support delivery path with confirmation on success and retained input on failure.
- [ ] Accept when a phone user can understand the product, find FAQ and support, and reach registration. Verify that sample content is readable if illustrative assets fail.

## 3. Registration, verification, and recovery

- [ ] Build Create Account, Log In, Check Your Email, Forgot Password, and Reset Password. Include resend, email correction, expired-link recovery, and a generic reset-request response.
- [ ] Require verified ownership before creating private vehicle records. Enforce the restriction where records are written, including requests that bypass the UI. After verification, send a new user to the walkthrough. Return existing users to the requested private page when permitted, otherwise Dashboard.
- [ ] Accept when an unverified account cannot write a private record, a valid link opened in a different browser offers a path through login, an expired link offers recovery, and a password reset works from the request through successful login.

## 4. Garage, walkthrough, and dashboard

- [ ] Build My Garage and the shared Add/Edit Vehicle form. Require a recognizable name. Make type, make, model, year, and odometer optional. Show separate states for loading, an empty garage, and a failed request.
- [ ] Build Dashboard with recent activity labelled by vehicle and a direct Add Record action. With no vehicle, offer Add Your First Vehicle. With a vehicle and no records, offer Add Your First Record. Preselect a sole vehicle and require an explicit visible selection when multiple vehicles are available.
- [ ] Connect the walkthrough to the shared Add Vehicle and Add Record forms and the vehicle timeline. Offer Skip to Dashboard at every step. Preserve saved work and show the next useful Dashboard action when the owner skips.
- [ ] Accept when a verified owner can start with just a vehicle name, complete the walkthrough and see the entry in the timeline, or skip after saving the vehicle and discover that same vehicle in Garage. Simulate a retry after a save response is lost and verify that it does not duplicate the vehicle or record.

## 5. Timeline and everyday records

- [ ] Build Vehicle Details with a newest-first timeline and All, Maintenance, Fuel, Expenses, and Documents filters. Add clear actions for an empty timeline, an empty filter result, and a failed load.
- [ ] Build Add Record and Record Details with edit and confirmed deletion. Display the selected vehicle and editable date. Use a service name for maintenance, an amount for expenses, litres or an amount for fuel, and a title for documents. Keep optional values optional. Preserve input on a recoverable save failure.
- [ ] Store maintenance cost once and show the same record under Maintenance and Expenses when it has a cost. Editing or removing that cost updates both views.
- [ ] Accept when an owner can log fuel from Dashboard, find a service cost under both filters, edit it once, and see the corrected value in both views. Verify that an empty filter can be cleared and a missing record offers a route back to the timeline.

## 6. Private documents and vehicle lifecycle

- [ ] Let owners save a titled document with optional notes and optional private file. If uploading fails, retain the saved document and offer retry or continue without the file. Retry attaches the file to the existing document.
- [ ] Implement ownership checks for records and downloads. Use the approved archive and deletion policies. Archiving retains history. Permanent deletion is a distinct, explicitly confirmed action.
- [ ] Accept when a document can be saved without a file, when a failed upload can be retried without a duplicate record, and when a different account cannot retrieve the document or attachment by URL. Verify that archived history remains available according to the approved access rules and cancelled deletion preserves it.

## 7. Account settings, accessibility, and acceptance

- [ ] Add Account Settings with email and verification status, password controls, logout, privacy, and support. Provide recovery for unavailable pages and expired sessions.
- [ ] Use the workspace accessibility-review skill to check phone and keyboard flows, labelled inputs, visible focus, readable validation, and status feedback that does not rely on color. Keep primary actions usable while the phone keyboard is open.
- [ ] Use the workspace testing-strategy skill to turn the checks in each section into repeatable acceptance scenarios. Run the full visitor-to-first-record journey, returning fuel entry, expense lookup, document retry, login recovery, and two-account privacy checks in an authorized non-production environment. Record passes, failures, and checks that could not run.

## Owner review

This draft requests approval of scope, task order, and acceptance criteria. Compatibility review comes before architecture. Execution follows the owner's review of this plan and the project's separate authorization for initialization, dependencies, and implementation. Git publication requires its own authorization.
