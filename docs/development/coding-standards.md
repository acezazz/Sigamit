# Sigamit coding standards

- Preserve the approved Next.js App Router, React, TypeScript, and Supabase architecture. Follow the existing public, auth, and private route groups and use shared forms where they represent the same user action.
- Prefer focused changes and existing platform APIs. Keep validation at server entry points and errors actionable. Handle loading, empty, failure, and success states where users need feedback.
- Use the caller’s Supabase session for routine work. Verify identity and ownership at sensitive entry points. Maintain database RLS and private Storage policies. Keep privileged credentials server-side and exclude secrets and private record contents from logs and examples.
- Preserve saved data and related files on partial failures. Reuse identifiers for retryable creates and confirm permanent deletion. Follow approval checkpoints for schema, Storage, security, and approved product behavior.
- Use semantic controls, visible focus, accessible labels, and text feedback. Check narrow layouts and respect reduced motion. Refer to the approved design direction before changing shared UI.
- Preserve unrelated Git changes and use exact paths when authorized to stage. See the [workspace instructions](../../AGENTS.md) and [approved architecture](../planning/architecture.md).
