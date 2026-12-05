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
          <p className="auth-brand-title">Your vehicle’s complete history, private and always within reach.</p>
          <ul className="auth-brand-list">
            <li>
              <WorkspaceIcon name="check" size={16} />
              <span>Maintenance and shared expense logs per vehicle</span>
            </li>
            <li>
              <WorkspaceIcon name="check" size={16} />
              <span>Fast fuel and odometer tracking on mobile</span>
            </li>
            <li>
              <WorkspaceIcon name="check" size={16} />
              <span>Private, verified-owner document vault</span>
            </li>
          </ul>
        </aside>
        {children}
      </div>
    </>
  );
}
