import type { ReactNode } from "react";
import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { MobileLogAction, WorkspaceMobileNav, WorkspaceSidebarNav } from "./workspace-nav";
import "./workspace.css";

export const metadata = { robots: { index: false, follow: false } };

export default function PrivateLayout({ children }: { children: ReactNode }) {
  return (
    <div className="workspace">
      <a className="skip" href="#content">
        Skip to content
      </a>

      <aside className="workspace-sidebar">
        <div className="sidebar-brand">
          <Link className="wordmark" href="/dashboard">
            <WorkspaceIcon name="garage" size={20} />
            <span>Sigamit</span>
          </Link>
        </div>
        <WorkspaceSidebarNav />
      </aside>

      <div className="workspace-main">
        <header className="workspace-mobile-header">
          <Link className="wordmark" href="/dashboard">
            <WorkspaceIcon name="garage" size={20} />
            <span>Sigamit</span>
          </Link>
          <div className="mobile-header-actions">
            <MobileLogAction className="btn btn-primary btn-sm" iconSize={16} label="Log" />
            <Link className="btn btn-ghost btn-sm" href="/settings" aria-label="Account settings">
              <WorkspaceIcon name="settings" size={18} />
            </Link>
          </div>
        </header>

        <div className="workspace-body">{children}</div>
      </div>

      <WorkspaceMobileNav />
    </div>
  );
}
