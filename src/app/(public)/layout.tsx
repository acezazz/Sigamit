import type { ReactNode } from "react";
import Link from "next/link";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { PublicNav } from "./public-nav";
import "./public.css";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="public-header">
        <div className="public-wrap navigation">
          <Link className="wordmark" href="/">
            <WorkspaceIcon name="garage" size={20} />
            <span>Sigamit</span>
          </Link>
          <PublicNav />
        </div>
      </header>
      {children}
      <footer className="public-footer">
        <div className="public-wrap footer-row">
          <Link className="wordmark" href="/">
            <WorkspaceIcon name="garage" size={20} />
            <span>Sigamit</span>
          </Link>
          <nav aria-label="Footer navigation" className="public-nav">
            <Link className="public-nav-link" href="/about">
              About
            </Link>
            <Link className="public-nav-link" href="/faq">
              FAQ
            </Link>
            <Link className="public-nav-link" href="/contact">
              Contact &amp; Support
            </Link>
            <Link className="public-nav-link" href="/privacy">
              Privacy
            </Link>
          </nav>
          <ThemeSwitcher compact />
        </div>
      </footer>
    </>
  );
}
