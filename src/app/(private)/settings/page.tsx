import Link from "next/link";
import { SubmitButton } from "@/components/form-controls";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { signOut, toggleAiConsentAction, updatePreferencesAction } from "./actions";
import { AccountResetForm, ProfileForm } from "./settings-forms";

export const metadata = { title: "Account settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; prefsSaved?: string }>;
}) {
  const { supabase, user } = await requireVerifiedUser("/settings");
  const { error, prefsSaved } = await searchParams;
  const { data: prefs } = await supabase
    .from("user_preferences")
    .select("currency_code,distance_unit,volume_unit,timezone,ai_assistant_enabled")
    .eq("user_id", user.id)
    .maybeSingle();
  const aiEnabled = Boolean(prefs?.ai_assistant_enabled);
  const currencyCode = prefs?.currency_code ?? "PHP";
  const distanceUnit = prefs?.distance_unit ?? "km";
  const volumeUnit = prefs?.volume_unit ?? "L";
  const timezone = prefs?.timezone ?? "Asia/Manila";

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

        <section className="card stack-form">
          <h2>Units &amp; locale</h2>
          {error === "prefs" && (
            <div className="banner banner-error" role="alert">
              <div className="banner-inner">
                <WorkspaceIcon name="alert" size={16} />
                <span>
                  Could not save preferences. Ensure migrations <code>0004</code> and <code>0005</code> are pushed to
                  Supabase.
                </span>
              </div>
            </div>
          )}
          {prefsSaved && (
            <div className="banner banner-status" role="status">
              <div className="banner-inner">
                <WorkspaceIcon name="check" size={16} />
                <span>Preferences saved.</span>
              </div>
            </div>
          )}
          <form action={updatePreferencesAction} className="stack-form">
            <div className="form-row-2">
              <div className="field">
                <label className="field-label" htmlFor="pref-currency">
                  Currency
                </label>
                <select id="pref-currency" name="currencyCode" defaultValue={currencyCode}>
                  <option value="PHP">PHP (₱)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="SGD">SGD (S$)</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="pref-timezone">
                  Timezone
                </label>
                <input id="pref-timezone" name="timezone" type="text" maxLength={64} defaultValue={timezone} />
              </div>
            </div>
            <div className="form-row-2">
              <div className="field">
                <label className="field-label" htmlFor="pref-distance">
                  Distance unit
                </label>
                <select id="pref-distance" name="distanceUnit" defaultValue={distanceUnit}>
                  <option value="km">Kilometres (km)</option>
                  <option value="mi">Miles (mi)</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="pref-volume">
                  Fuel volume unit
                </label>
                <select id="pref-volume" name="volumeUnit" defaultValue={volumeUnit}>
                  <option value="L">Litres (L)</option>
                  <option value="gal">Gallons (gal)</option>
                </select>
              </div>
            </div>
            <div className="modal-actions" style={{ justifyContent: "flex-start" }}>
              <SubmitButton busy="Saving…" variant="secondary" size="sm">
                Save preferences
              </SubmitButton>
            </div>
          </form>
        </section>

        <section className="card stack-form">
          <h2>Intelligence &amp; privacy</h2>
          <p className="page-subtitle">
            Control whether the optional History Q&amp;A Assistant on Insights is enabled. Private documents and PII are
            never included.
          </p>
          <form action={toggleAiConsentAction} className="modal-actions" style={{ justifyContent: "flex-start" }}>
            <input type="hidden" name="aiEnabled" value={aiEnabled ? "no" : "yes"} />
            <SubmitButton busy="Updating…" variant={aiEnabled ? "secondary" : "primary"} size="sm">
              {aiEnabled ? "Disable History Assistant" : "Enable History Assistant"}
            </SubmitButton>
          </form>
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
