import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";

export const metadata = { title: "Features" };

const CAPABILITIES = [
  {
    icon: "maintenance" as const,
    badge: "badge-maintenance",
    title: "Maintenance history",
    description:
      "Track oil changes, brake work, belt replacements, and periodic inspections alongside odometer readings.",
    sampleTitle: "Engine oil & filter change",
    sampleMeta: "12 March · 18,200 km",
    sampleAmount: "₱2,450.00",
  },
  {
    icon: "fuel" as const,
    badge: "badge-fuel",
    title: "Fast fuel tracking",
    description:
      "Log litres, total cost, or both at the pump with an optional station label so quick stops stay effortless.",
    sampleTitle: "Petron XCS fill-up",
    sampleMeta: "14 March · 8.50 L",
    sampleAmount: "₱540.00",
  },
  {
    icon: "expense" as const,
    badge: "badge-expense",
    title: "Single-entry expenses",
    description:
      "Enter a service or fuel cost once and review every cost entry — maintenance, fuel, and standalone bills — under Expenses.",
    sampleTitle: "Parking & toll pass",
    sampleMeta: "15 March · Shared cost view",
    sampleAmount: "₱120.00",
  },
  {
    icon: "document" as const,
    badge: "badge-document",
    title: "Private document vault",
    description:
      "Attach a private PDF, JPEG, or PNG up to 5 MB, or save a titled record with notes about where the paper copy is kept.",
    sampleTitle: "Vehicle registration (OR/CR)",
    sampleMeta: "PDF attachment · Owner-only",
    sampleAmount: "1.2 MB",
  },
];

export default function FeaturesPage() {
  return (
    <main id="content" tabIndex={-1} className="public-wrap interior">
      <div style={{ maxWidth: "44rem" }}>
        <p className="hero-eyebrow">Features</p>
        <h1>Built around how owners actually keep records.</h1>
        <p className="hero-intro">
          Every car or motorcycle gets its own dedicated timeline, smart filters, and private storage — without cluttered
          charts or forced fields.
        </p>
      </div>

      <section className="feature-showcase-grid" aria-label="Core capabilities">
        {CAPABILITIES.map((item) => (
          <article key={item.title} className="card feature-card">
            <div style={{ display: "grid", gap: "var(--space-3)" }}>
              <span className={`badge ${item.badge}`} style={{ width: "fit-content" }}>
                <WorkspaceIcon name={item.icon} size={15} />
                <span>{item.title}</span>
              </span>
              <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>{item.title}</h2>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "var(--text-sm)" }}>
                {item.description}
              </p>
            </div>

            <div className="feature-record-sample">
              <div>
                <strong style={{ display: "block", fontSize: "var(--text-sm)" }}>{item.sampleTitle}</strong>
                <span className="tabular" style={{ fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
                  {item.sampleMeta}
                </span>
              </div>
              <span className="tabular" style={{ fontWeight: 700, fontSize: "var(--text-sm)" }}>
                {item.sampleAmount}
              </span>
            </div>
          </article>
        ))}
      </section>

      <section className="cta-banner">
        <div>
          <h2>Start your vehicle history</h2>
          <p>Create your account in under a minute and add your first vehicle by name.</p>
        </div>
        <div className="page-actions" style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <Link className="btn btn-secondary" href="/how-it-works">
            How it works
          </Link>
          <Link className="btn btn-primary" href="/register">
            Create account
          </Link>
        </div>
      </section>
    </main>
  );
}
