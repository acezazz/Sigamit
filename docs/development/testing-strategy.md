# Sigamit testing strategy

Match the check to the behavior that changed. Record the command or walkthrough, environment, code version if available, outcome, and unverified cases in [MVP status](mvp-status.md).

| Area | Evidence to capture |
| --- | --- |
| Static checks | Run applicable `npm run lint`, `npm run typecheck`, and `npm run build`. Record results as automated checks. |
| Accounts | Verify registration, email confirmation, expired links, login, recovery, logout, and return after session expiry. |
| Vehicles and timeline | Verify first vehicle and first record, skipped setup, editing, recent activity, and a maintenance cost appearing consistently in both views. |
| Documents and lifecycle | Verify upload, download, retry on the same document, archive and restore, cancelled deletion, and recovery after interrupted cleanup. |
| Privacy | Use two controlled verified accounts and a signed-out session in an authorized test environment. Verify another account cannot read, change, or download private records. Use synthetic data. |
| Accessibility | Verify phone-width layouts, keyboard focus and operation, status feedback, and reduced motion where applicable. |
| Hosted release | Verify real email redirects and core journeys on the deployed origin. Confirm host limits for the supported attachment size. |

Use isolated fixtures for write and deletion checks. Record blocked and untested cases. The current repository provides lint, type checking, and build scripts. A dedicated automated behavioral test suite was not found in the reviewed workspace.
