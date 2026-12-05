# Sigamit workspace instructions

Use a single Codex assistant for Sigamit. Work inline without delegating to additional agents. Sigamit is a responsive personal vehicle log for maintenance, expenses, fuel, and documents. The repository is AutoLog and the project is in MVP implementation and verification.

Read this file, the [project context](.PROJECT_CONTEXT.md), and relevant documentation before project work. Select the applicable [project skills](docs/ai/skills-index.md), read their instructions, and inspect the affected code before editing.

For substantial tasks, define the intended behavior, affected areas, dependencies, regression risks, and verification steps. Make focused changes within the approved stack, architecture, and requirements. Routine low-risk corrections within an authorized task can proceed directly. Honor requests for read-only review or a proposal before editing.

Obtain approval before changing architecture, database structure, Storage policies, security boundaries, approved product requirements, or dependencies. Obtain authorization before destructive actions, hosted database or Storage changes, deployment, or Git publication.

Follow the [coding standards](docs/development/coding-standards.md) and [testing strategy](docs/development/testing-strategy.md). Verify behavior at its normal entry point, record exact results and limitations, and update the [MVP status](docs/development/mvp-status.md) when evidence or scope changes. A completed code change and a verified release have separate evidence.

Use the existing local main checkout as requested. Inspect Git status before editing, preserve unrelated work, and stage exact paths only when staging is authorized. Keep secrets, private records, generated output, and Supabase link metadata out of commits.
