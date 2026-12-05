# Sigamit project skills

[AGENTS.md](../../AGENTS.md) sets persistent workspace instructions. [.PROJECT_CONTEXT.md](../../.PROJECT_CONTEXT.md) records current knowledge and approvals. Each linked SKILL.md provides a reusable task workflow. MCP connects Codex to external tools or services and grants no project approval.

## Project references and stage

Both linked project documents apply to every entry. The [brainstorming decisions](../planning/brainstorming.md) record approved behavior and the [MVP status](../development/mvp-status.md) records delivery evidence. Keep open decisions identified as proposals.

Sigamit is in MVP implementation and verification. Discovery, research, and design workflows inform decisions. The same Codex assistant uses implementation, review, and testing guidance for authorized work. The references below identify relevant prior findings. See the [AI workflow guide](README.md) for how responsibilities map to these skills.

## UI implementation workflow

Use Superpowers Brainstorming for new design decisions and Writing Plans for substantial, approved UI work. Apply the project UI/UX Design skill to screen hierarchy and states, Motion Design to feedback and reduced motion, and Accessibility Review to keyboard use, focus, contrast, and narrow layouts. Use Frontend Skill when composition or visual direction is central.

Execute approved plans inline as a single Codex assistant. Use Superpowers Verification Before Completion to check affected desktop and mobile screens, keyboard flows, and the normal user journeys. Record which signed-in checks actually ran. Start from the [approved modernization plan](../superpowers/plans/2026-12-02-sigamit-modernization.md).

## Skill catalog

| Skill and purpose | Responsibilities and output | Prior findings | Example invocation |
|---|---|---|---|
| [product-discovery](../../.agents/skills/product-discovery/SKILL.md) — Use when deciding whose vehicle-record problem merits product scope. | Opportunity brief with evidence, smallest useful outcome and one question that could invalidate it. | None | `$product-discovery Assess whether fuel reminders solve a recurring problem.` |
| [user-experience-planning](../../.agents/skills/user-experience-planning/SKILL.md) — Use when mapping a first visit or a returning owner's task. | Journey map with friction, a simpler path and unresolved decisions. | product-discovery | `$user-experience-planning Map recording a repair from a receipt.` |
| [requirements-analysis](../../.agents/skills/requirements-analysis/SKILL.md) — Use when translating owner needs into reviewable MVP requirements. | Prioritized requirements with acceptance criteria and proposed quality targets. | product-discovery | `$requirements-analysis Draft acceptance criteria for correcting an expense.` |
| [competitor-research](../../.agents/skills/competitor-research/SKILL.md) — Use when comparing vehicle log products or investigating a possible market gap. | Sourced comparison of features, usability and candidate opportunities. | None | `$competitor-research Compare how owners retrieve a service receipt.` |
| [technology-research](../../.agents/skills/technology-research/SKILL.md) — Use before recommending a framework, npm package or development tool. | Dated compatibility matrix and a recommendation for owner review before architecture planning. | None | `$technology-research Evaluate Motion for React against the proposed Next.js stack.` |
| [database-design](../../.agents/skills/database-design/SKILL.md) — Use when modeling vehicle history, private uploads or changes to the proposed Supabase schema. | Entity model, access matrix and migration proposal with history-preservation checks. | requirements-analysis | `$database-design Model an archived vehicle whose service records remain readable to its owner.` |
| [software-architecture](../../.agents/skills/software-architecture/SKILL.md) — Use when mapping application responsibilities or data flow after the supporting stack review. | Responsibility map, request flows and open performance or error-handling decisions. | technology-research | `$software-architecture Trace an owner's authenticated timeline request.` |
| [ui-ux-design](../../.agents/skills/ui-ux-design/SKILL.md) — Use when defining a sitemap, screen hierarchy or reusable visual patterns. | Sitemap, annotated screen outlines and a small set of reusable design rules. | user-experience-planning | `$ui-ux-design Outline the mobile vehicle timeline and its empty state.` |
| [motion-design](../../.agents/skills/motion-design/SKILL.md) — Use when specifying interaction feedback or transitions in proposed screens. | Motion specification with default and reduced-motion behavior for each interaction. | ui-ux-design | `$motion-design Specify feedback after saving a fuel entry.` |
| [accessibility-review](../../.agents/skills/accessibility-review/SKILL.md) — Use when reviewing proposed pages, forms or interactions for accessibility. | Prioritized findings with affected task, proposed correction and verification method. | ui-ux-design | `$accessibility-review Review keyboard recovery after an invalid odometer entry.` |
| [security-review](../../.agents/skills/security-review/SKILL.md) — Use when assessing who can access vehicle records, receipts or sensitive settings. | Access matrix with expected denials, privacy risks and proposed controls. | None | `$security-review Review access to a receipt belonging to a different owner.` |
| [testing-strategy](../../.agents/skills/testing-strategy/SKILL.md) — Use when identifying evidence needed to accept a vehicle-record feature. | Coverage matrix listing scenario, layer, fixture, expected result and what remains unverified. | requirements-analysis | `$testing-strategy Plan coverage for retrieving maintenance history after archiving a vehicle.` |
| [development-workflow](../../.agents/skills/development-workflow/SKILL.md) — Use when planning how a reviewed feature could move through Git and code review. | Proposed branch and commit sequence, review criteria and approval checkpoints. | None | `$development-workflow Outline a future change for correcting a maintenance entry.` |
| [documentation-management](../../.agents/skills/documentation-management/SKILL.md) — Use when reconciling plans, recording decisions or reporting phase status. | Decision delta with source, affected documents, outstanding conflicts and current phase. | None | `$documentation-management Reconcile the Sigamit name with the AutoLog context heading.` |
