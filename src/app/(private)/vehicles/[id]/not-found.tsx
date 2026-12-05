import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";

export default function VehicleNotFound() {
  return (
    <main id="content" tabIndex={-1} className="workspace-page workspace-page-narrow">
      <section className="card empty-state">
        <span className="badge badge-neutral">
          <WorkspaceIcon name="garage" size={14} />
          <span>Unavailable</span>
        </span>
        <h1>Vehicle unavailable</h1>
        <p>This vehicle may have been removed or may be unavailable to your account.</p>
        <Link className="btn btn-primary" href="/garage">
          Back to My Garage
        </Link>
      </section>
    </main>
  );
}
