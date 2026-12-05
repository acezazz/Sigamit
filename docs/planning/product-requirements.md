# Sigamit Phase 3 — Product requirements

Approved by the owner. The [Phase 2 decisions](brainstorming.md) establish the product behavior. The [MVP implementation plan](../superpowers/plans/2026-12-02-sigamit-mvp.md) describes delivery and verification.

## Core requirements

| User story | Acceptance criteria |
| --- | --- |
| As a visitor, I want to understand Sigamit and find help before signing up. | Home shows an example timeline. Features, How It Works, About, FAQ, Contact & Support, and Privacy are reachable on a phone. Registration and login are easy to find. |
| As an owner, I want to create and recover my account. | Registration takes a first name, optional preferred name, email, and password. Unverified accounts cannot access private records. A valid confirmation or reset link leads to its intended screen. Expired links provide a way to recover. Settings shows email and verification status and provides password recovery and logout. |
| As a new owner, I want to save a vehicle with the details I have. | A recognizable name is enough. Type, make, model, year, and odometer are optional. The walkthrough guides the owner through adding a vehicle, saving a first record, and finding it in the timeline. Skipping keeps saved work and Dashboard offers the next action. |
| As a returning owner, I want to find my vehicle and log an event quickly. | Garage opens each vehicle’s timeline. Dashboard shows an actionable empty state or recent activity with vehicle labels. The record form makes the target vehicle visible before saving. |
| As an owner, I want to find and correct vehicle history. | The timeline shows maintenance, fuel, expense, and document records with the newest first. A maintenance cost appears under Maintenance and Expenses from one entry. An edit updates both views. Deleting a record requires confirmation. |
| As an owner, I want to keep a private copy of a vehicle document. | A title is required and the file is optional. If the file upload fails, the titled document remains and the owner can retry against the same record. A different account cannot retrieve the file by URL. |
| As an owner, I want to remove a vehicle from daily use while retaining its history. | Archiving removes the vehicle from active lists and preserves its history for the owner. Permanent deletion requires separate confirmation. Cancelling leaves the history available. |

## Proposed quality criteria

- Complete registration, vehicle creation, and record creation at 320 CSS pixels without horizontal scrolling.
- Reach all essential actions by keyboard. Use visible focus and text feedback for success and errors.
- Distinguish loading, empty, and failed requests. Preserve entered values after a recoverable form failure and avoid duplicate records on retry.
- Check private reads, writes, and downloads using two verified accounts and a signed-out session. Record results separately from the owner’s local walkthrough.

## Release decisions still open

The [implementation stage review](mvp-acceptance.md) records remaining work and verification. Requirements describe intended behavior even where the current implementation falls short.

- FAQ is the current support route. A contact form depends on choosing a support inbox and delivery method.
- Final privacy wording depends on the agreed account and file retention practices.
- Reminders, reporting, exports, and shared garages are candidates for the Phase 5 scope review.
