# Sigamit supporting stack review

Reviewed December 2, 2026. The owner approved the MVP plan's scope, order, and acceptance criteria. The supporting stack below is proposed for owner review.

| Capability | Candidate | Compatibility and tradeoff |
| --- | --- | --- |
| Runtime | Node.js 24 LTS | Meets the declared floors of Next.js (20.9) and Supabase JS (22). Use the latest patched 24.x release supported by the eventual host. [Node.js release schedule](https://nodejs.org/en/about/previous-releases) |
| Public and signed-in routes | Next.js 16.4.6 App Router, React and React DOM 19.3.1 | Next's published React peer range accepts the matching 19.3.1 pair. A Node server supplies the runtime for signed-in requests and auth callbacks. The hosting provider is open. [Next.js package metadata](https://registry.npmjs.org/next/16.4.6), [React DOM package metadata](https://registry.npmjs.org/react-dom/19.3.1), [Next.js deployment options](https://nextjs.org/docs/app/getting-started/deploying) |
| Type checking | TypeScript 5.9.3 proposed baseline | Next.js documents built-in TypeScript support and a minimum of 5.1. Pin a supported compiler and matching React type declarations during setup, then confirm the build and type check. [Next.js setup](https://nextjs.org/docs/app/getting-started/installation) |
| Auth, database access, and uploads | Supabase JS 2.120.0 and Supabase SSR 0.12.7 | SSR declares a peer range of ^2.114.0 for Supabase JS, which accepts 2.120.0. SSR provides cookie sessions for Next.js and is documented as beta, so pin it and verify verification, password reset, and session refresh when implementation is authorized. Use Supabase access policies and private Storage for owner files. [Supabase JS metadata](https://registry.npmjs.org/@supabase/supabase-js/2.120.0), [Supabase SSR metadata](https://registry.npmjs.org/@supabase/ssr/0.12.7), [Supabase SSR documentation](https://supabase.com/docs/guides/auth/server-side), [Private downloads](https://supabase.com/docs/guides/storage/serving/downloads) |
| UI and forms | Native controls and CSS Modules | Covers responsive layouts, form controls, and reduced-motion styling. Add a component, form, or animation dependency only if a specific reviewed screen needs it. [Next.js CSS guide](https://nextjs.org/docs/app/getting-started/css) |

## Alternatives

A browser-only app with Supabase JS reduces server code. It would move session handling to the browser and require an alternative for server-side support submission if that approach is selected. SvelteKit is another documented Supabase SSR option. Next.js fits the existing frontend direction and supports the public pages and private app in one project. [Supabase SSR framework quickstarts](https://supabase.com/docs/guides/auth/server-side)

## Evidence needed before implementation

The versions above are a documentation and registry compatibility check. Once authorized, verify installation and build on Node 24, then check email verification and reset across browsers, session refresh on protected routes, and private upload access with two accounts in a non-production environment. Select a hosting target with Node support and confirm its configuration and request limits before deployment. Decide support delivery before selecting a mail or support dependency.
