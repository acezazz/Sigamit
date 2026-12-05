import Link from "next/link";
import { SubmitButton } from "@/components/form-controls";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { signOut } from "./actions";
import { AccountResetForm, ProfileForm } from "./settings-forms";

export const metadata = { title: "Account settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { user } = await requireVerifiedUser("/settings");
  const { error } = await searchParams;

  const firstName = typeof user.user_metadata?.first_name === "string" ? user.user_metadata.first_name : "";
  const preferredName = typeof user.user_metadata?.preferred_name === "string" ? user.user_metadata.preferred_name : "";

  return (
    <main id="content" tabIndex={-1} className="workspace-page workspace-page-narrow">
      <div className="page-header">
        <div className="page-header-title">
          <p className="crumb">Account / Settings</p>
          <h1>Account settings</h1>
          <p className="page-subtitle">Manage your profile, workspace theme, password security, and session.</p>
        </div>
      </div>

      <div className="settings-stack">
        <section className="card stack-form">
          <h2>Profile &amp; identity</h2>
          <dl className="settings-dl">
            <div>
              <dt>Email address</dt>
              <dd>
                <span>{user.email ?? "Unavailable"}</span>
                <span className="badge badge-emerald">
                  <WorkspaceIcon name="check" size={12} />
                  <span>Verified</span>
                </span>
              </dd>
            </div>
          </dl>
          <ProfileForm initialFirstName={firstName} initialPreferredName={preferredName} />
        </section>

        <section className="card stack-form">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
            <div>
              <h2>Appearance</h2>
              <p className="page-subtitle" style={{ marginTop: "0.25rem" }}>
                Choose Dark, Light, or follow your device setting.
              </p>
            </div>
            <ThemeSwitcher />
          </div>
        </section>

        <section className="card stack-form">
          <h2>Password &amp; security</h2>
          {user.email ? (
            <AccountResetForm email={user.email} />
          ) : (
            <Link className="btn btn-secondary btn-sm" href="/forgot-password">
              Reset password
            </Link>
          )}
        </section>

        <section id="support" className="card stack-form">
          <h2>Support, privacy &amp; session</h2>
          <nav aria-label="Account help" style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            <Link className="btn btn-secondary btn-sm" href="/faq">
              FAQ
            </Link>
            <Link className="btn btn-secondary btn-sm" href="/contact">
              Contact &amp; Support
            </Link>
            <Link className="btn btn-secondary btn-sm" href="/privacy">
              Privacy notice
            </Link>
          </nav>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
              paddingTop: "var(--space-4)",
              borderTop: "1px solid var(--border-subtle)",
            }}
          >
            <p className="page-subtitle">Sign out of Sigamit on this browser.</p>
            <form action={signOut}>
              {error === "logout" && (
                <p className="field-error" role="alert" style={{ marginBottom: "0.5rem" }}>
                  Could not log out. Try again.
                </p>
              )}
              <SubmitButton busy="Logging out…" variant="danger" size="sm">
                Log out
              </SubmitButton>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
