import Link from "next/link";

export const metadata = { title: "About Sigamit" };

export default function AboutPage() {
  return (
    <main id="content" tabIndex={-1} className="editorial">
      <div>
        <p className="hero-eyebrow">About</p>
        <h1>About Sigamit</h1>
        <p className="hero-intro">
          Sigamit is a personal vehicle log for car and motorcycle owners who want maintenance, fuel, expenses, and
          paperwork together without spreadsheet clutter.
        </p>
      </div>

      <section className="card" style={{ display: "grid", gap: "0.65rem" }}>
        <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>Built around each vehicle</h2>
        <p style={{ margin: 0, color: "var(--text-secondary)" }}>
          Every vehicle gets its own chronological timeline, optional odometer and cost fields, and private document
          storage — so whether you own one daily scooter or multiple family cars, finding a past receipt takes seconds.
        </p>
      </section>

      <section className="card" style={{ display: "grid", gap: "0.65rem" }}>
        <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>Preserve history when vehicles change</h2>
        <p style={{ margin: 0, color: "var(--text-secondary)" }}>
          Retiring or selling a vehicle archives it out of daily view while keeping its complete maintenance and receipt
          history readable whenever you need to look back.
        </p>
      </section>

      <div className="cta-banner" style={{ marginTop: "var(--space-2)" }}>
        <div>
          <h2>See Sigamit in action</h2>
          <p>Explore core features or create your personal vehicle log.</p>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <Link className="btn btn-secondary" href="/features">
            View features
          </Link>
          <Link className="btn btn-primary" href="/register">
            Create account
          </Link>
        </div>
      </div>
    </main>
  );
}
