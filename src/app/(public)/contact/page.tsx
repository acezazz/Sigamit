import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Contact & Support" };

export default async function ContactPage() {
  let signedIn = false;
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    signedIn = Boolean(data.user?.email_confirmed_at);
  } catch {
    signedIn = false;
  }

  return (
    <main id="content" tabIndex={-1} className="editorial">
      <div>
        <p className="hero-eyebrow">Help</p>
        <h1>Contact &amp; Support</h1>
        <p className="hero-intro">Self-service recovery tools and answers for account access, vehicles, and uploads.</p>
      </div>

      <div style={{ display: "grid", gap: "var(--space-4)" }}>
        <section className="card" style={{ display: "grid", gap: "0.75rem" }}>
          {signedIn ? (
            <>
              <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>Workspace &amp; security</h2>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "var(--text-sm)" }}>
                You are signed in with a verified account. Manage your profile, units, password reset, or return to your
                garage:
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
                <Link className="btn btn-primary btn-sm" href="/dashboard">
                  Back to Overview
                </Link>
                <Link className="btn btn-secondary btn-sm" href="/settings">
                  Account settings
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>Account access &amp; verification</h2>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "var(--text-sm)" }}>
                If your confirmation link expired or you forgot your password, you can request a fresh link directly:
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
                <Link className="btn btn-secondary btn-sm" href="/check-email">
                  <WorkspaceIcon name="mail" size={15} />
                  <span>Resend verification link</span>
                </Link>
                <Link className="btn btn-secondary btn-sm" href="/forgot-password">
                  Reset password
                </Link>
              </div>
            </>
          )}
        </section>

        <section className="card" style={{ display: "grid", gap: "0.75rem" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>Common questions</h2>
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "var(--text-sm)" }}>
            Review answers about odometer setup, shared maintenance and expense costs, file uploads, and archiving.
          </p>
          <div>
            <Link className="btn btn-secondary btn-sm" href="/faq">
              Read the FAQ
            </Link>
          </div>
        </section>

        <section className="card" style={{ display: "grid", gap: "0.5rem" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>Direct messaging</h2>
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "var(--text-sm)" }}>
            Direct support messaging will be enabled here once the designated support inbox is configured for production
            hosting.
          </p>
        </section>
      </div>
    </main>
  );
}
