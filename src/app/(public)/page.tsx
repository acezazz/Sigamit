import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";

const PILLARS = [
  {
    icon: "maintenance" as const,
    title: "Maintenance",
    copy: "Log oil changes, repairs, shop notes, and exact odometer mileage as your vehicle ages.",
  },
  {
    icon: "fuel" as const,
    title: "Fuel & mileage",
    copy: "Record litres filled, pump totals, or both in seconds whenever you stop for fuel.",
  },
  {
    icon: "expense" as const,
    title: "Unified expenses",
    copy: "Enter a maintenance or fuel cost once and review it automatically in your Expenses filter.",
  },
  {
    icon: "document" as const,
    title: "Private documents",
    copy: "Attach OR/CR, insurance PDFs, or service receipts — or save a titled note to locate paper copies.",
  },
];

const SAMPLE_TIMELINE = [
  {
    icon: "maintenance" as const,
    badge: "badge-maintenance",
    kind: "Maintenance",
    title: "Engine oil & filter change",
    meta: "Dec 01 · 18,400 km",
    value: "₱2,850.00",
  },
  {
    icon: "fuel" as const,
    badge: "badge-fuel",
    kind: "Fuel",
    title: "Shell V-Power",
    meta: "Nov 26 · 32.40 L · 18,110 km",
    value: "₱2,140.00",
  },
  {
    icon: "document" as const,
    badge: "badge-document",
    kind: "Document",
    title: "LTO OR/CR Renewal 2026",
    meta: "Nov 12 · Original in glovebox",
    value: "PDF · 1.2 MB",
  },
];

export default function Home() {
  return (
    <main id="content" tabIndex={-1}>
      <section className="landing-hero">
        <div className="public-wrap hero-grid">
          <div>
            <p className="hero-eyebrow">Your vehicle, remembered</p>
            <h1 className="hero-title">A clearer history for every mile.</h1>
            <p className="hero-intro">
              Keep maintenance, fuel, expenses, and important papers together in one private log for your car or motorcycle.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-lg" href="/register">
                Create free account
              </Link>
              <Link className="btn btn-secondary btn-lg" href="/how-it-works">
                Explore the workflow
              </Link>
            </div>
            <p className="hero-trust">
              <span>Private to you</span>
              <span>·</span>
              <span>Car &amp; motorcycle ready</span>
              <span>·</span>
              <span>Built for phone &amp; desktop</span>
            </p>
          </div>

          <aside className="preview-frame" aria-label="Example vehicle timeline preview">
            <div className="preview-caption">A history that stays with the vehicle</div>
            <div className="preview-header">
              <div className="preview-vehicle">
                <WorkspaceIcon name="car" size={18} />
                <span>2019 Toyota Vios</span>
              </div>
              <span className="badge badge-neutral tabular">18,420 km</span>
            </div>
            <div className="preview-pills" aria-hidden="true">
              <span className="preview-pill preview-pill-active">All</span>
              <span className="preview-pill">Maintenance</span>
              <span className="preview-pill">Fuel</span>
              <span className="preview-pill">Expenses</span>
              <span className="preview-pill">Documents</span>
            </div>
            <ol className="preview-rows">
              {SAMPLE_TIMELINE.map((item) => (
                <li key={item.title} className="preview-row">
                  <div className="preview-row-main">
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                      <strong>{item.title}</strong>
                      <span className={`badge ${item.badge}`}>{item.kind}</span>
                    </div>
                    <span className="preview-row-meta tabular">{item.meta}</span>
                  </div>
                  <span className="tabular" style={{ fontWeight: 650, fontSize: "var(--text-sm)", whiteSpace: "nowrap" }}>
                    {item.value}
                  </span>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>

      <div className="public-wrap">
        <section className="public-section" aria-labelledby="pillars-heading">
          <h2 id="pillars-heading" className="section-title">
            Everything stays in one vehicle timeline
          </h2>
          <p className="section-sub">
            No scattered spreadsheets or buried chat photos. Filter any vehicle’s history by record type in one tap.
          </p>
          <div className="pillar-grid">
            {PILLARS.map((item) => (
              <article key={item.title} className="card pillar-card">
                <div className="badge badge-emerald" style={{ width: "fit-content" }}>
                  <WorkspaceIcon name={item.icon} size={16} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="public-section" aria-labelledby="steps-heading">
          <h2 id="steps-heading" className="section-title">
            How it works
          </h2>
          <p className="section-sub">Start with the details you already have on hand.</p>
          <ol className="steps-grid">
            <li className="card pillar-card">
              <span className="step-num">1</span>
              <h3>Verify your account</h3>
              <p>Create an account and confirm your email so only you can access your records and private files.</p>
            </li>
            <li className="card pillar-card">
              <span className="step-num">2</span>
              <h3>Name your vehicle</h3>
              <p>Add your car or motorcycle with just a name. Fill in make, model, year, and odometer later if needed.</p>
            </li>
            <li className="card pillar-card">
              <span className="step-num">3</span>
              <h3>Log &amp; retrieve anytime</h3>
              <p>Record fuel stops, service bills, and registration copies from your phone and find them quickly later.</p>
            </li>
          </ol>
        </section>

        <section className="cta-banner">
          <div>
            <h2>Take control of your vehicle ownership.</h2>
            <p>Keep the service dates, expenses, and paperwork you will need later in one private log.</p>
          </div>
          <Link className="btn btn-primary btn-lg" href="/register">
            Create free account
          </Link>
        </section>
      </div>
    </main>
  );
}
