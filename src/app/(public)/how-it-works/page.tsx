import Link from "next/link";

export const metadata = { title: "How it works" };

const STEPS = [
  {
    step: "1",
    title: "Create and verify your account",
    body: "Sign up with your name, email, and password. Confirming your email keeps your private garage and document uploads accessible only to you.",
  },
  {
    step: "2",
    title: "Add a vehicle with what you know",
    body: "Only a recognizable vehicle name is required to begin. Add vehicle type, make, model, year, or current odometer whenever convenient.",
  },
  {
    step: "3",
    title: "Log and filter your timeline",
    body: "Save oil changes, fuel fill-ups, expenses, or private PDF/image documents. Skip setup anytime and resume from your Overview.",
  },
];

export default function HowItWorksPage() {
  return (
    <main id="content" tabIndex={-1} className="editorial">
      <div>
        <p className="hero-eyebrow">Workflow</p>
        <h1>How it works</h1>
        <p className="hero-intro">Start with the details you already know and build history over time.</p>
      </div>

      <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "var(--space-4)" }}>
        {STEPS.map((item) => (
          <li key={item.step} className="card" style={{ display: "grid", gap: "0.5rem" }}>
            <span className="step-num">{item.step}</span>
            <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>{item.title}</h2>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>{item.body}</p>
          </li>
        ))}
      </ol>

      <div className="cta-banner" style={{ marginTop: "var(--space-4)" }}>
        <div>
          <h2>Ready to set up your garage?</h2>
          <p>It takes less than a minute to log your first vehicle.</p>
        </div>
        <Link className="btn btn-primary" href="/register">
          Create account
        </Link>
      </div>
    </main>
  );
}
