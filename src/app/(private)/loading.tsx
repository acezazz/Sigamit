export default function WorkspaceLoading() {
  return (
    <main id="content" tabIndex={-1} className="workspace-page" aria-busy="true">
      <p className="sr-only" role="status">
        Loading your workspace…
      </p>
      <div className="page-header">
        <div className="page-header-title">
          <div className="skeleton" style={{ width: "8rem", height: "0.9rem" }} />
          <div className="skeleton" style={{ width: "14rem", height: "2rem" }} />
        </div>
        <div className="skeleton" style={{ width: "8.5rem", height: "2.5rem" }} />
      </div>
      <div className="kpi-grid">
        <div className="card skeleton" style={{ height: "6.5rem" }} />
        <div className="card skeleton" style={{ height: "6.5rem" }} />
        <div className="card skeleton" style={{ height: "6.5rem" }} />
      </div>
      <div className="card skeleton" style={{ height: "16rem" }} />
    </main>
  );
}
