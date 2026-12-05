export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <main id="content" tabIndex={-1} className="editorial">
      <div>
        <p className="hero-eyebrow">Privacy</p>
        <h1>Privacy</h1>
        <p className="hero-intro">How Sigamit handles your account details, vehicle records, and private uploads.</p>
      </div>

      <div style={{ display: "grid", gap: "var(--space-4)" }}>
        <section className="card" style={{ display: "grid", gap: "0.5rem" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>Owner-scoped vehicle history</h2>
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "var(--text-sm)" }}>
            Vehicle entries and document attachments are isolated per verified account using server checks, database
            row-level security, and private Storage policies. Other accounts cannot view or download your files.
          </p>
        </section>

        <section className="card" style={{ display: "grid", gap: "0.5rem" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>Account information</h2>
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "var(--text-sm)" }}>
            Your email address and display names are used solely for authentication, email confirmation, password recovery,
            and greeting you inside your workspace.
          </p>
        </section>

        <section className="card" style={{ display: "grid", gap: "0.5rem" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>Archiving &amp; permanent deletion</h2>
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "var(--text-sm)" }}>
            Archiving retains your vehicle timeline safely. Permanently deleting an archived vehicle removes its records
            and attached files from private storage after explicit confirmation.
          </p>
        </section>
      </div>
    </main>
  );
}
