"use client";

import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";

export default function PrivateError({ reset }: { reset: () => void }) {
  return (
    <main id="content" tabIndex={-1} className="workspace-page workspace-page-narrow">
      <section className="card empty-state">
        <span className="badge badge-warning">
          <WorkspaceIcon name="alert" size={14} />
          <span>Request error</span>
        </span>
        <h1>This page couldn’t load</h1>
        <p role="alert">Try loading the page again or return to your overview.</p>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={reset}>
            Try again
          </button>
          <Link className="btn btn-secondary" href="/dashboard">
            Go to Overview
          </Link>
        </div>
      </section>
    </main>
  );
}
