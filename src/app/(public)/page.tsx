import Image from "next/image";
import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { searchPixabayVideos } from "@/lib/pixabay";

const PILLARS = [
  {
    icon: "maintenance" as const,
    title: "AI Receipt & Odometer Scan",
    copy: "Snap a gas receipt or shop invoice and auto-fill cost, litres, date, and mileage in seconds.",
  },
  {
    icon: "fuel" as const,
    title: "Fuel Economy & Cost/km",
    copy: "Track real km/L efficiency, monthly spend trends, and multi-vehicle comparisons automatically.",
  },
  {
    icon: "expense" as const,
    title: "Garage Copilot & Reminders",
    copy: "Ask questions about your service history and get deterministic due-date and mileage alerts.",
  },
  {
    icon: "document" as const,
    title: "Digital Vehicle Passport",
    copy: "Store private OR/CR and insurance files, and share a revocable Trust Score link when selling.",
  },
];

const SAMPLE_TIMELINE = [
  {
    icon: "maintenance" as const,
    badge: "badge-maintenance",
    kind: "Maintenance",
    title: "40,000 km PMS & Oil Change",
    meta: "Dec 01 · 18,400 km",
    value: "₱2,850.00",
  },
  {
    icon: "fuel" as const,
    badge: "badge-fuel",
    kind: "Fuel",
    title: "Shell V-Power · 14.4 km/L",
    meta: "Nov 26 · 32.40 L · 18,110 km",
    value: "₱2,140.00",
  },
  {
    icon: "document" as const,
    badge: "badge-document",
    kind: "Document",
    title: "LTO OR/CR Renewal 2026",
    meta: "Nov 12 · Private vault",
    value: "PDF · 1.2 MB",
  },
];

export default async function Home() {
  const videos = await searchPixabayVideos("sports car garage", 1);
  const heroVideo = videos[0] ?? null;

  return (
    <main id="content" tabIndex={-1}>
      <section className="landing-hero">
        <div className="public-wrap hero-grid">
          <div>
            <p className="hero-eyebrow">Smart automotive ownership platform</p>
            <h1 className="hero-title">Every mile, receipt, and service — verified.</h1>
            <p className="hero-intro">
              Scan receipts with AI, track real km/L and cost per kilometre, stay ahead of maintenance, and build a
              shareable Digital Vehicle Passport.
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
              <span>AI Receipt Scan</span>
              <span>·</span>
              <span>Buyer Trust Score</span>
              <span>·</span>
              <span>Private Document Vault</span>
            </p>
          </div>

          <aside className="preview-frame" aria-label="Example vehicle timeline preview">
            <div className="preview-caption" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>Verified Digital Vehicle Passport</span>
              <span className="badge badge-emerald tabular">Trust 92/100</span>
            </div>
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

        <section className="public-section" aria-labelledby="garage-media-heading">
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ position: "relative", height: "clamp(13rem, 28vw, 20rem)", background: "var(--bg-shell)" }}>
              {heroVideo ? (
                <video
                  src={heroVideo.videoUrl}
                  poster={heroVideo.thumbnailUrl || "/media/coupe.webp"}
                  autoPlay
                  muted
                  loop
                  playsInline
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              ) : (
                <Image
                  src="/media/coupe.webp"
                  alt="Personal vehicle in garage bay"
                  fill
                  style={{ objectFit: "cover" }}
                />
              )}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "linear-gradient(180deg, rgba(11,13,15,0.12) 0%, rgba(11,13,15,0.82) 100%)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  padding: "var(--space-6)",
                }}
              >
                <h2 id="garage-media-heading" style={{ margin: 0, color: "#f1f5f4" }}>
                  Built for daily commuters and weekend builds alike
                </h2>
                <p style={{ margin: "0.35rem 0 0", color: "#cbd5d9", fontSize: "var(--text-sm)", maxWidth: "52ch" }}>
                  Upload your own garage photos, scan receipts in seconds, and share a verified ownership story whenever
                  you sell.
                </p>
              </div>
            </div>
          </div>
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
