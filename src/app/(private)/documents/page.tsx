import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { formatBytes, formatDate, type AttachmentInfo } from "@/features/records/types";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid } from "@/lib/validation";

export const metadata = { title: "Documents" };
export const dynamic = "force-dynamic";

const DOC_CATEGORIES = [
  { key: "all", label: "All categories" },
  { key: "registration", label: "OR/CR & Registration" },
  { key: "insurance", label: "Insurance" },
  { key: "warranty", label: "Warranty" },
  { key: "receipt", label: "Receipt" },
  { key: "other", label: "Other" },
] as const;

export default async function DocumentsVaultPage({
  searchParams,
}: {
  searchParams: Promise<{ vehicle?: string; category?: string }>;
}) {
  const { supabase, user } = await requireVerifiedUser("/documents");
  const query = await searchParams;
  const selectedVehicle = query.vehicle && isUuid(query.vehicle) ? query.vehicle : null;
  const selectedCategory = query.category ?? "all";

  const [vehiclesRes, recordsRes, attachmentsRes, metadataRes] = await Promise.all([
    supabase.from("vehicles").select("id,name,archived_at").eq("owner_id", user.id).order("created_at"),
    (() => {
      let q = supabase
        .from("records")
        .select("id,vehicle_id,event_date,title,notes")
        .eq("owner_id", user.id)
        .eq("kind", "document")
        .order("event_date", { ascending: false })
        .order("id", { ascending: false });
      if (selectedVehicle) q = q.eq("vehicle_id", selectedVehicle);
      return q;
    })(),
    supabase
      .from("document_attachments")
      .select("record_id,object_key,mime_type,byte_count,upload_state")
      .eq("owner_id", user.id),
    supabase.from("document_metadata").select("record_id,doc_category,expires_at").eq("owner_id", user.id),
  ]);

  if (vehiclesRes.error || recordsRes.error) {
    throw new Error("Could not load documents.");
  }

  const vehicles = vehiclesRes.data ?? [];
  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const attachmentMap = new Map(
    (attachmentsRes.data ?? []).map((a) => [a.record_id, a as AttachmentInfo])
  );
  const metaMap = new Map(
    (!metadataRes.error && metadataRes.data ? metadataRes.data : []).map((m) => [
      m.record_id,
      { doc_category: m.doc_category as string, expires_at: m.expires_at as string | null },
    ])
  );

  const docs = (recordsRes.data ?? []).filter((r) => {
    if (selectedCategory === "all") return true;
    const cat = metaMap.get(r.id)?.doc_category ?? "other";
    return cat === selectedCategory;
  });

  const buildHref = (vId: string | null, cat: string) => {
    const p = new URLSearchParams();
    if (vId) p.set("vehicle", vId);
    if (cat !== "all") p.set("category", cat);
    const qs = p.toString();
    return qs ? `/documents?${qs}` : "/documents";
  };

  return (
    <main id="content" tabIndex={-1} className="workspace-page">
      <div className="page-header">
        <div className="page-header-title">
          <p className="crumb">Workspace / Documents</p>
          <h1>Document Vault</h1>
          <p className="page-subtitle">
            Private OR/CR, insurance policies, warranties, and receipts across your entire garage.
          </p>
        </div>
      </div>

      <div className="filter-bar">
        <nav aria-label="Filter documents by vehicle" className="filter-pills">
          <Link href={buildHref(null, selectedCategory)} className="filter-pill" aria-current={!selectedVehicle ? "page" : undefined}>
            All vehicles
          </Link>
          {vehicles.map((v) => (
            <Link
              key={v.id}
              href={buildHref(v.id, selectedCategory)}
              className="filter-pill"
              aria-current={selectedVehicle === v.id ? "page" : undefined}
            >
              {v.name}
            </Link>
          ))}
        </nav>

        <nav aria-label="Filter documents by category" className="filter-pills">
          {DOC_CATEGORIES.map((c) => (
            <Link
              key={c.key}
              href={buildHref(selectedVehicle, c.key)}
              className="filter-pill"
              aria-current={selectedCategory === c.key ? "page" : undefined}
            >
              {c.label}
            </Link>
          ))}
        </nav>
      </div>

      {docs.length === 0 ? (
        <section className="card empty-state">
          <div className="vehicle-icon-box">
            <WorkspaceIcon name="document" size={22} />
          </div>
          <h2>No documents found</h2>
          <p>Add a document record from any vehicle timeline to store private PDFs, photos, or paper-copy notes.</p>
          <Link className="btn btn-secondary" href="/garage">
            Open My Garage
          </Link>
        </section>
      ) : (
        <section className="card timeline-card">
          <ol className="timeline-list">
            {docs.map((doc) => {
              const vehicle = vehicleMap.get(doc.vehicle_id);
              const attachment = attachmentMap.get(doc.id);
              const meta = metaMap.get(doc.id);
              return (
                <li key={doc.id} className="timeline-row">
                  <div className="timeline-icon" style={{ background: "var(--bg-raised)", color: "var(--badge-doc)" }}>
                    <WorkspaceIcon name="document" size={17} />
                  </div>
                  <div className="timeline-main">
                    <div className="timeline-title-line">
                      <Link href={`/vehicles/${doc.vehicle_id}#record-${doc.id}`} className="timeline-title" style={{ textDecoration: "none" }}>
                        {doc.title}
                      </Link>
                      <span className="badge badge-neutral">{vehicle?.name ?? "Vehicle"}</span>
                      {meta?.doc_category && meta.doc_category !== "other" && (
                        <span className="badge badge-document">{meta.doc_category}</span>
                      )}
                    </div>
                    <div className="timeline-meta tabular">
                      <time dateTime={doc.event_date}>{formatDate(doc.event_date)}</time>
                      {meta?.expires_at && <span>Expires {formatDate(meta.expires_at)}</span>}
                    </div>
                    {doc.notes && <p className="timeline-notes">{doc.notes}</p>}
                  </div>
                  <div className="timeline-side">
                    {attachment?.upload_state === "ready" ? (
                      <a className="attachment-link" href={`/documents/${doc.id}/file`}>
                        <WorkspaceIcon name="download" size={14} />
                        <span>Download ({formatBytes(attachment.byte_count)})</span>
                      </a>
                    ) : attachment?.upload_state === "pending" ? (
                      <Link className="btn btn-secondary btn-sm" href={`/vehicles/${doc.vehicle_id}#record-${doc.id}`}>
                        Retry upload
                      </Link>
                    ) : (
                      <span className="field-optional">Note only</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </main>
  );
}
