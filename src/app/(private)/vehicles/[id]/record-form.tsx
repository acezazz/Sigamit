"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/form-controls";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { saveRecordAction, type RecordActionState } from "@/features/records/actions";
import {
  formatBytes,
  type AttachmentInfo,
  type DocumentMetadataInfo,
  type RecordKind,
  type VehicleRecord,
} from "@/features/records/types";

const KIND_OPTIONS: readonly { value: RecordKind; label: string; icon: RecordKind }[] = [
  { value: "maintenance", label: "Maintenance", icon: "maintenance" },
  { value: "fuel", label: "Fuel", icon: "fuel" },
  { value: "expense", label: "Expense", icon: "expense" },
  { value: "document", label: "Document", icon: "document" },
];

const TITLE_CONFIG: Record<RecordKind, { label: string; placeholder: string; optional: boolean }> = {
  maintenance: { label: "Service performed", placeholder: "e.g., Engine oil & filter change", optional: false },
  fuel: { label: "Station or label", placeholder: "Fuel fill-up", optional: true },
  expense: { label: "Expense description", placeholder: "e.g., Parking, toll, or insurance", optional: false },
  document: { label: "Document title", placeholder: "e.g., LTO OR/CR Renewal 2026", optional: false },
};

export function RecordForm({
  vehicleId,
  record,
  createId,
  initialKind,
  defaultDate,
  attachment,
  docMetadata,
  onCancel,
}: {
  vehicleId: string;
  record?: VehicleRecord;
  createId?: string;
  initialKind?: RecordKind;
  defaultDate: string;
  attachment?: AttachmentInfo;
  docMetadata?: DocumentMetadataInfo;
  onCancel?: () => void;
}) {
  const [state, dispatch] = useActionState<RecordActionState, FormData>(saveRecordAction, { attempt: 0 });
  const initialSelectedKind = (state.values?.kind as RecordKind | undefined) ?? record?.kind ?? initialKind ?? "maintenance";
  const [kind, setKind] = useState<RecordKind>(initialSelectedKind);
  const [fileError, setFileError] = useState<string | null>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanStatus, setScanStatus] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanAttempt, setScanAttempt] = useState(0);
  const [scannedValues, setScannedValues] = useState<{
    title?: string;
    eventDate?: string;
    amount?: string;
    fuelLitres?: string;
    odometerKm?: string;
    notes?: string;
  } | null>(null);

  const titleMeta = TITLE_CONFIG[kind];
  const titleVal = state.values?.title ?? scannedValues?.title ?? record?.title ?? "";
  const dateVal = state.values?.eventDate ?? scannedValues?.eventDate ?? record?.event_date ?? defaultDate;
  const amountVal =
    state.values?.amount ?? scannedValues?.amount ?? (record?.amount_minor != null ? String(record.amount_minor / 100) : "");
  const litresVal =
    state.values?.fuelLitres ?? scannedValues?.fuelLitres ?? (record?.fuel_litres != null ? String(record.fuel_litres) : "");
  const odometerVal =
    state.values?.odometerKm ?? scannedValues?.odometerKm ?? (record?.odometer_km != null ? String(record.odometer_km) : "");
  const notesVal = state.values?.notes ?? scannedValues?.notes ?? record?.notes ?? "";
  const docCategoryVal = state.values?.docCategory ?? docMetadata?.doc_category ?? "other";
  const expiresAtVal = state.values?.expiresAt ?? docMetadata?.expires_at ?? "";

  async function handleReceiptScan(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setScanBusy(true);
    setScanError(null);
    setScanStatus(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/ai/scan-receipt", { method: "POST", body });
      const data = (await res.json()) as {
        error?: string;
        kind?: RecordKind;
        title?: string;
        eventDate?: string | null;
        amountPhp?: string | null;
        fuelLitres?: string | null;
        odometerKm?: string | null;
        notes?: string | null;
      };
      if (!res.ok) {
        setScanError(data.error ?? "Could not scan receipt.");
        return;
      }
      if (data.kind) setKind(data.kind);
      setScannedValues({
        title: data.title ?? "",
        eventDate: data.eventDate ?? undefined,
        amount: data.amountPhp ?? "",
        fuelLitres: data.fuelLitres ?? "",
        odometerKm: data.odometerKm ?? "",
        notes: data.notes ?? "",
      });
      setScanAttempt((n) => n + 1);
      setScanStatus("Receipt scanned — review extracted fields below and save.");
    } catch {
      setScanError("Network error while scanning receipt.");
    } finally {
      setScanBusy(false);
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setFileError(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError(`Selected file is ${formatBytes(file.size)}. Maximum allowed size is 5 MB.`);
      return;
    }
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
      setFileError("Choose a PDF, JPEG, or PNG file.");
      return;
    }
    setFileError(null);
  }

  return (
    <form action={dispatch} className="stack-form">
      <input type="hidden" name="vehicleId" value={vehicleId} />
      {record ? (
        <input type="hidden" name="editId" value={record.id} />
      ) : (
        createId && <input type="hidden" name="recordId" value={createId} />
      )}
      <input type="hidden" name="kind" value={kind} />

      {state.error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{state.error}</span>
          </div>
        </div>
      )}

      {!record && (
        <div
          className="card"
          style={{
            background: "var(--bg-raised)",
            padding: "var(--space-3) var(--space-4)",
            display: "grid",
            gap: "0.45rem",
          }}
        >
          <div className="field-header">
            <label className="field-label" htmlFor="ai-receipt-scan">
              Quick scan receipt or odometer (AI)
            </label>
            <span className="field-optional">{scanBusy ? "Scanning…" : "Optional"}</span>
          </div>
          <input
            id="ai-receipt-scan"
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            disabled={scanBusy}
            onChange={handleReceiptScan}
          />
          {scanStatus && (
            <p className="field-hint" role="status" style={{ color: "var(--accent-text)" }}>
              {scanStatus}
            </p>
          )}
          {scanError && (
            <p className="field-error" role="alert">
              {scanError}
            </p>
          )}
        </div>
      )}

      {!record && (
        <div className="field">
          <span className="field-label">Record type</span>
          <div className="segmented segmented-full" role="group" aria-label="Record type">
            {KIND_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="segmented-btn"
                aria-pressed={kind === option.value}
                onClick={() => {
                  setKind(option.value);
                  setFileError(null);
                }}
              >
                <WorkspaceIcon name={option.icon} size={14} />
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div key={`${state.attempt}-${scanAttempt}`} className="stack-form">
        <div className="field">
          <div className="field-header">
            <label className="field-label" htmlFor="record-title">
              {titleMeta.label}
            </label>
            {titleMeta.optional && <span className="field-optional">Optional</span>}
          </div>
          <input
            id="record-title"
            name="title"
            type="text"
            defaultValue={titleVal}
            maxLength={120}
            placeholder={titleMeta.placeholder}
            required={!titleMeta.optional}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="record-date">
            Date
          </label>
          <input id="record-date" name="eventDate" type="date" defaultValue={dateVal} required />
        </div>

        {kind === "fuel" && (
          <div className="form-row-2">
            <div className="field">
              <label className="field-label" htmlFor="record-litres">
                Fuel volume
              </label>
              <div className="input-wrap">
                <input
                  id="record-litres"
                  name="fuelLitres"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={litresVal}
                  placeholder="8.50"
                />
                <span className="input-suffix">L</span>
              </div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="record-amount">
                Total cost
              </label>
              <div className="input-wrap">
                <input
                  id="record-amount"
                  name="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={amountVal}
                  placeholder="520.00"
                />
                <span className="input-suffix">PHP</span>
              </div>
            </div>
          </div>
        )}

        {kind === "fuel" && (
          <p className="field-hint" style={{ marginTop: "-0.5rem" }}>
            Enter fuel in litres, cost in PHP, or both.
          </p>
        )}

        {(kind === "maintenance" || kind === "expense") && (
          <div className="form-row-2">
            <div className="field">
              <div className="field-header">
                <label className="field-label" htmlFor="record-amount">
                  Cost
                </label>
                {kind === "maintenance" && <span className="field-optional">Optional</span>}
              </div>
              <div className="input-wrap">
                <input
                  id="record-amount"
                  name="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={amountVal}
                  required={kind === "expense"}
                  placeholder="0.00"
                />
                <span className="input-suffix">PHP</span>
              </div>
            </div>
            <div className="field">
              <div className="field-header">
                <label className="field-label" htmlFor="record-odometer">
                  Odometer
                </label>
                <span className="field-optional">Optional</span>
              </div>
              <div className="input-wrap">
                <input
                  id="record-odometer"
                  name="odometerKm"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={odometerVal}
                  placeholder="18400"
                />
                <span className="input-suffix">km</span>
              </div>
            </div>
          </div>
        )}

        {kind === "fuel" && (
          <div className="field">
            <div className="field-header">
              <label className="field-label" htmlFor="record-odometer">
                Odometer
              </label>
              <span className="field-optional">Optional</span>
            </div>
            <div className="input-wrap">
              <input
                id="record-odometer"
                name="odometerKm"
                type="number"
                min="0"
                step="1"
                defaultValue={odometerVal}
                placeholder="18400"
              />
              <span className="input-suffix">km</span>
            </div>
          </div>
        )}

        <div className="field">
          <div className="field-header">
            <label className="field-label" htmlFor="record-notes">
              Notes
            </label>
            <span className="field-optional">Optional</span>
          </div>
          <textarea
            id="record-notes"
            name="notes"
            rows={3}
            maxLength={2000}
            defaultValue={notesVal}
            placeholder={
              kind === "document"
                ? "e.g., Original paper kept in glovebox"
                : "Shop name, parts used, or helpful reminders"
            }
          />
        </div>

        {kind === "document" && (
          <div className="form-row-2">
            <div className="field">
              <div className="field-header">
                <label className="field-label" htmlFor="record-doc-category">
                  Category
                </label>
                <span className="field-optional">Optional</span>
              </div>
              <select id="record-doc-category" name="docCategory" defaultValue={docCategoryVal}>
                <option value="other">Other</option>
                <option value="registration">OR/CR &amp; Registration</option>
                <option value="insurance">Insurance</option>
                <option value="warranty">Warranty</option>
                <option value="receipt">Receipt</option>
              </select>
            </div>
            <div className="field">
              <div className="field-header">
                <label className="field-label" htmlFor="record-doc-expires">
                  Expiration date
                </label>
                <span className="field-optional">Optional</span>
              </div>
              <input id="record-doc-expires" name="expiresAt" type="date" defaultValue={expiresAtVal} />
            </div>
          </div>
        )}

        {kind === "document" && (
          <div className="field">
            {attachment?.upload_state === "ready" ? (
              <div className="banner banner-status">
                <div className="banner-inner">
                  <WorkspaceIcon name="paperclip" size={16} />
                  <span>
                    Private file attached ({formatBytes(attachment.byte_count)}). Download it from the timeline.
                  </span>
                </div>
              </div>
            ) : (
              <>
                <div className="field-header">
                  <label className="field-label" htmlFor="record-file">
                    {attachment?.upload_state === "pending" ? "Retry or replace file" : "Attachment file"}
                  </label>
                  <span className="field-optional">PDF, JPG, PNG · Max 5 MB</span>
                </div>
                {attachment?.upload_state === "pending" && (
                  <div className="banner banner-warning" role="status">
                    <div className="banner-inner">
                      <WorkspaceIcon name="alert" size={16} />
                      <span>
                        An earlier upload did not finish ({formatBytes(attachment.byte_count)}). Choose the file again or
                        pick a new file to complete the upload.
                      </span>
                    </div>
                  </div>
                )}
                <input
                  id="record-file"
                  name="file"
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  onChange={handleFileChange}
                />
                {fileError && <p className="field-error">{fileError}</p>}
              </>
            )}
          </div>
        )}
      </div>

      <div className="modal-actions">
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <SubmitButton
          busy={kind === "document" ? "Saving…" : record ? "Saving changes…" : "Saving record…"}
          disabled={kind === "document" && Boolean(fileError)}
        >
          {record ? "Save changes" : "Save record"}
        </SubmitButton>
      </div>
    </form>
  );
}
