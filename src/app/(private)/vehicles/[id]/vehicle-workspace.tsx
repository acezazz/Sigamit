"use client";

import { useEffect, useState } from "react";
import { ConfirmDialog, Drawer } from "@/components/drawer";
import { SubmitButton } from "@/components/form-controls";
import { VehicleForm, type EditableVehicle } from "@/components/vehicle-form";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { deleteRecord } from "@/features/records/actions";
import {
  formatAmount,
  formatBytes,
  formatDate,
  recordTitle,
  type AttachmentInfo,
  type DocumentMetadataInfo,
  type RecordKind,
  type VehicleRecord,
} from "@/features/records/types";
import { archiveVehicle } from "@/features/vehicles/lifecycle-actions";
import { RecordForm } from "./record-form";

const KIND_BADGES: Record<RecordKind, { label: string; badgeClass: string }> = {
  maintenance: { label: "Maintenance", badgeClass: "badge badge-maintenance" },
  fuel: { label: "Fuel", badgeClass: "badge badge-fuel" },
  expense: { label: "Expense", badgeClass: "badge badge-expense" },
  document: { label: "Document", badgeClass: "badge badge-document" },
};

export function VehicleActionTriggers({
  vehicle,
  active,
  createId,
  defaultDate,
  initialAddKind,
  initialEditVehicle,
}: {
  vehicle: EditableVehicle;
  active: boolean;
  createId: string;
  defaultDate: string;
  initialAddKind?: RecordKind;
  initialEditVehicle?: boolean;
}) {
  const [addOpen, setAddOpen] = useState(Boolean(active && initialAddKind));
  const [activeKind, setActiveKind] = useState<RecordKind>(initialAddKind ?? "maintenance");
  const [activeCreateId, setActiveCreateId] = useState(createId);
  const [editVehicleOpen, setEditVehicleOpen] = useState(Boolean(active && initialEditVehicle));
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);

  function openAddDrawer(kind: RecordKind = "maintenance") {
    const freshId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : createId;
    setActiveCreateId(freshId);
    setActiveKind(kind);
    setAddOpen(true);
  }

  useEffect(() => {
    if (!active) return;
    function handleOpenEvent(event: Event) {
      event.preventDefault();
      const detail = (event as CustomEvent<{ kind?: RecordKind }>).detail;
      const freshId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : createId;
      setActiveCreateId(freshId);
      setActiveKind(detail?.kind ?? "maintenance");
      setAddOpen(true);
    }
    window.addEventListener("sigamit:open-add-record", handleOpenEvent);
    return () => window.removeEventListener("sigamit:open-add-record", handleOpenEvent);
  }, [active, createId]);

  function clearUrlParams() {
    if (typeof window !== "undefined" && window.location.search) {
      const next = new URL(window.location.href);
      next.searchParams.delete("add");
      next.searchParams.delete("edit");
      next.searchParams.delete("editVehicle");
      window.history.replaceState(null, "", `${next.pathname}${next.search}`);
    }
  }

  if (!active) return null;

  return (
    <>
      <div className="page-actions">
        <button type="button" className="btn btn-secondary" onClick={() => setEditVehicleOpen(true)}>
          <WorkspaceIcon name="edit" size={15} />
          <span>Edit vehicle</span>
        </button>
        <button type="button" className="btn btn-primary" onClick={() => openAddDrawer("maintenance")}>
          <WorkspaceIcon name="plus" size={16} />
          <span>Add record</span>
        </button>
      </div>

      <Drawer
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          clearUrlParams();
        }}
        title="Add record"
        subtitle={`Target vehicle: ${vehicle.name}`}
      >
        <RecordForm
          key={`${activeCreateId}-${activeKind}`}
          vehicleId={vehicle.id}
          createId={activeCreateId}
          initialKind={activeKind}
          defaultDate={defaultDate}
          onCancel={() => {
            setAddOpen(false);
            clearUrlParams();
          }}
        />
      </Drawer>

      <Drawer
        open={editVehicleOpen}
        onClose={() => {
          setEditVehicleOpen(false);
          clearUrlParams();
        }}
        title="Vehicle settings"
        subtitle={vehicle.name}
      >
        <div className="stack-form" style={{ gap: "var(--space-6)" }}>
          <VehicleForm
            mode="edit"
            vehicle={vehicle}
            expandOptionalByDefault={true}
            onCancel={() => {
              setEditVehicleOpen(false);
              clearUrlParams();
            }}
          />

          <div
            className="card"
            style={{
              background: "var(--bg-raised)",
              display: "grid",
              gap: "var(--space-3)",
              padding: "var(--space-4)",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "var(--text-h3)" }}>Archive this vehicle</h3>
            <p className="page-subtitle">
              Hide {vehicle.name} from active lists and stop new records. Past history and documents stay readable in
              Archived vehicles.
            </p>
            <div>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  setEditVehicleOpen(false);
                  setArchiveConfirmOpen(true);
                }}
              >
                <WorkspaceIcon name="archive" size={14} />
                <span>Archive vehicle</span>
              </button>
            </div>
          </div>
        </div>
      </Drawer>

      <ConfirmDialog
        open={archiveConfirmOpen}
        onClose={() => setArchiveConfirmOpen(false)}
        title={`Archive ${vehicle.name}?`}
        description="You can restore this vehicle anytime from Archived vehicles."
      >
        <form action={archiveVehicle} className="modal-actions">
          <input type="hidden" name="vehicleId" value={vehicle.id} />
          <button type="button" className="btn btn-secondary" onClick={() => setArchiveConfirmOpen(false)}>
            Cancel
          </button>
          <SubmitButton busy="Archiving…" variant="danger">
            Archive vehicle
          </SubmitButton>
        </form>
      </ConfirmDialog>
    </>
  );
}

export function EmptyAddRecordButton({
  kind = "maintenance",
  label,
}: {
  kind?: RecordKind;
  label: string;
}) {
  return (
    <button
      type="button"
      className="btn btn-primary btn-sm"
      onClick={() => window.dispatchEvent(new CustomEvent("sigamit:open-add-record", { detail: { kind } }))}
    >
      <WorkspaceIcon name="plus" size={15} />
      <span>{label}</span>
    </button>
  );
}

export function TimelineRows({
  vehicleId,
  active,
  records,
  attachments,
  docMetadata,
  defaultDate,
}: {
  vehicleId: string;
  active: boolean;
  records: VehicleRecord[];
  attachments: Record<string, AttachmentInfo>;
  docMetadata: Record<string, DocumentMetadataInfo>;
  defaultDate: string;
}) {
  const [editingRecord, setEditingRecord] = useState<VehicleRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<VehicleRecord | null>(null);

  return (
    <>
      <div className="card timeline-card">
        <ol className="timeline-list">
          {records.map((record) => {
            const badge = KIND_BADGES[record.kind];
            const attachment = attachments[record.id];
            const meta = docMetadata[record.id];
            return (
              <li key={record.id} id={`record-${record.id}`} className="timeline-row">
                <div
                  className="timeline-icon"
                  style={{ background: "var(--bg-raised)", color: "var(--accent-text)" }}
                >
                  <WorkspaceIcon name={record.kind} size={17} />
                </div>

                <div className="timeline-main">
                  <div className="timeline-title-line">
                    <span className="timeline-title">{recordTitle(record)}</span>
                    <span className={badge.badgeClass}>{badge.label}</span>
                    {meta && meta.doc_category !== "other" && (
                      <span className="badge badge-neutral" style={{ textTransform: "capitalize" }}>
                        {meta.doc_category === "registration" ? "OR/CR" : meta.doc_category}
                      </span>
                    )}
                  </div>

                  <div className="timeline-meta tabular">
                    <time dateTime={record.event_date}>{formatDate(record.event_date)}</time>
                    {record.odometer_km !== null && <span>{record.odometer_km.toLocaleString("en-PH")} km</span>}
                    {record.fuel_litres !== null && <span>{record.fuel_litres} L</span>}
                    {meta?.expires_at && <span>Expires {formatDate(meta.expires_at)}</span>}
                  </div>

                  {record.notes && <p className="timeline-notes">{record.notes}</p>}

                  {attachment?.upload_state === "ready" && (
                    <a className="attachment-link" href={`/documents/${record.id}/file`}>
                      <WorkspaceIcon name="download" size={14} />
                      <span>Download file ({formatBytes(attachment.byte_count)})</span>
                    </a>
                  )}

                  {attachment?.upload_state === "pending" && (
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem" }}>
                      <span className="badge badge-warning">
                        <WorkspaceIcon name="alert" size={13} />
                        <span>Upload incomplete</span>
                      </span>
                      {active && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingRecord(record)}
                        >
                          Retry / replace file
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="timeline-side">
                  {record.amount_minor !== null && (
                    <span className="timeline-amount tabular">{formatAmount(record.amount_minor)}</span>
                  )}
                  {active && (
                    <div className="timeline-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label={`Edit ${recordTitle(record)}`}
                        onClick={() => setEditingRecord(record)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: "var(--status-danger)" }}
                        aria-label={`Delete ${recordTitle(record)}`}
                        onClick={() => setDeletingRecord(record)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <Drawer
        open={Boolean(editingRecord)}
        onClose={() => setEditingRecord(null)}
        title="Edit record"
        subtitle={editingRecord ? `${KIND_BADGES[editingRecord.kind].label} · ${formatDate(editingRecord.event_date)}` : undefined}
      >
        {editingRecord && (
          <RecordForm
            key={editingRecord.id}
            vehicleId={vehicleId}
            record={editingRecord}
            defaultDate={defaultDate}
            attachment={attachments[editingRecord.id]}
            docMetadata={docMetadata[editingRecord.id]}
            onCancel={() => setEditingRecord(null)}
          />
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deletingRecord)}
        onClose={() => setDeletingRecord(null)}
        title="Delete this record?"
        description={
          deletingRecord
            ? `Permanently delete "${recordTitle(deletingRecord)}" (${formatDate(deletingRecord.event_date)}) and any attached file?`
            : ""
        }
      >
        {deletingRecord && (
          <form action={deleteRecord.bind(null, vehicleId, deletingRecord.id)} className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setDeletingRecord(null)}>
              Cancel
            </button>
            <SubmitButton busy="Deleting…" variant="danger" name="confirm" value="yes">
              Delete permanently
            </SubmitButton>
          </form>
        )}
      </ConfirmDialog>
    </>
  );
}
