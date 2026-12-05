import type { ReactNode } from "react";
import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";
import "./auth.css";

export const metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="auth-header">
        <div className="auth-header-inner">
          <Link className="wordmark" href="/">
            <WorkspaceIcon name="garage" size={20} />
            <span>Sigamit</span>
          </Link>
          <nav aria-label="Account navigation" className="auth-header-links">
            <Link href="/features" style={{ textDecoration: "none" }}>
              Features
            </Link>
            <Link href="/faq" style={{ textDecoration: "none" }}>
              FAQ
            </Link>
          </nav>
        </div>
      </header>

      <div className="auth-shell">
        <aside className="auth-brand-panel" aria-label="About Sigamit">
          <div className="auth-brand-preview" aria-hidden="true">
            <div className="auth-brand-preview-row">
              <span className="badge badge-emerald">Buyer Trust · 92/100</span>
              <span className="tabular">18,420 km</span>
            </div>
            <div className="auth-brand-preview-row">
              <strong style={{ color: "var(--text-primary)", fontSize: "var(--text-sm)" }}>
                2019 Toyota Vios
              </strong>
              <span>14.2 km/L avg</span>
            </div>
            <div className="auth-brand-preview-row">
              <span>AI Receipt Scan · OR/CR Vault · Reminders</span>
            </div>
          </div>

          <div>
            <p className="auth-brand-title">Your vehicle’s complete history, private and always within reach.</p>
            <ul className="auth-brand-list">
              <li>
                <WorkspaceIcon name="check" size={16} />
                <span>AI receipt &amp; odometer scan for 3-second logging</span>
              </li>
              <li>
                <WorkspaceIcon name="check" size={16} />
                <span>Fuel economy (km/L), cost/km &amp; smart reminders</span>
              </li>
              <li>
                <WorkspaceIcon name="check" size={16} />
                <span>Verifiable Digital Vehicle Passport &amp; private vault</span>
              </li>
            </ul>
          </div>
        </aside>
        {children}
      </div>
    </>
  );
}
