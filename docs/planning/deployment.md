# Sigamit deployment checklist

The owner reported passing the local MVP walkthrough. The production build also passed locally. The current support route is the FAQ.

1. Choose a host that runs Next.js with the Node.js 24 runtime. Use `npm ci` to install dependencies and `npm run build` to build the app. For a Node server, use `npm run start`.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL` in the host environment. Use the final HTTPS origin for the site URL.
3. Configure the hosted origin and confirmation and recovery redirects in Supabase Auth. Run an email confirmation and password reset from the hosted site and verify that each link returns to the expected page on that origin.
4. Confirm the deployed app loads Dashboard, saves a vehicle and record, and restricts private document access to the owner. Verify that the host accepts multipart requests large enough for an allowed 5 MB file before advertising that upload limit.

Select the host and production URL before configuring the hosted environment. Git publication and deployment are tracked separately in the project context.
