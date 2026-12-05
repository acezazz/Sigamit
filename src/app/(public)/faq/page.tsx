import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";

export const metadata = { title: "FAQ" };

const QUESTIONS = [
  {
    q: "Do I need my odometer reading to add a vehicle?",
    a: "No. Only a recognizable vehicle name is required. You can add make, model, year, and odometer readings later anytime.",
  },
  {
    q: "Why do I need to verify my email address?",
    a: "Email verification protects private vehicle timelines and uploaded documents so unverified accounts cannot create or retrieve private data.",
  },
  {
    q: "Can I save a document entry without uploading a file?",
    a: "Yes. Enter a title and optional notes (such as where you keep the physical paper copy). If a file upload fails, the record stays saved and you can retry or replace the file later.",
  },
  {
    q: "Do I have to enter a maintenance cost twice to see it in Expenses?",
    a: "No. Any maintenance, fuel, or expense entry with a PHP amount automatically appears under the Expenses timeline filter, and editing it updates both views.",
  },
  {
    q: "What happens when I archive a vehicle?",
    a: "Archived vehicles are hidden from your active Garage and cannot receive new entries, while all past records and uploaded attachments remain readable in Archived vehicles.",
  },
];

export default function FaqPage() {
  return (
    <main id="content" tabIndex={-1} className="editorial">
      <div>
        <p className="hero-eyebrow">Support</p>
        <h1>Frequently asked questions</h1>
        <p className="hero-intro">Clear answers on setup, records, costs, and private documents.</p>
      </div>

      <div className="faq-list">
        {QUESTIONS.map((item) => (
          <details key={item.q} className="faq-item">
            <summary>
              <span>{item.q}</span>
              <WorkspaceIcon name="chevronDown" size={18} />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>

      <div className="cta-banner" style={{ marginTop: "var(--space-2)" }}>
        <div>
          <h2>Still need help with access?</h2>
          <p>Resend a confirmation link or request a password reset from our support page.</p>
        </div>
        <Link className="btn btn-secondary" href="/contact">
          Contact &amp; Support
        </Link>
      </div>
    </main>
  );
}
