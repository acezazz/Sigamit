"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/form-controls";
import { WorkspaceIcon } from "@/components/workspace-icon";
import {
  createOwnershipEventAction,
  createPassportShareAction,
  type PassportActionState,
} from "@/features/passport/actions";

export function OwnershipEventForm({ vehicleId, defaultDate }: { vehicleId: string; defaultDate: string }) {
  const [state, dispatch] = useActionState<PassportActionState, FormData>(createOwnershipEventAction, { attempt: 0 });

  return (
    <form action={dispatch} className="stack-form">
      <input type="hidden" name="vehicleId" value={vehicleId} />
      {state.error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{state.error}</span>
          </div>
        </div>
      )}

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="own-type">
            Milestone type
          </label>
          <select id="own-type" name="eventType" defaultValue="acquired">
            <option value="acquired">Acquired / Purchased</option>
            <option value="transferred">Transferred</option>
            <option value="disposed">Sold / Disposed</option>
          </select>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="own-date">
            Date
          </label>
          <input id="own-date" name="eventDate" type="date" defaultValue={defaultDate} required />
        </div>
      </div>

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="own-km">
            Odometer (km)
          </label>
          <input id="own-km" name="odometerKm" type="number" min={0} step={1} placeholder="12000" />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="own-amount">
            Amount (PHP)
          </label>
          <input id="own-amount" name="amount" type="number" min={0} step="0.01" placeholder="Optional" />
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="own-notes">
          Notes
        </label>
        <input id="own-notes" name="notes" type="text" maxLength={1000} placeholder="Dealer, city, or transfer notes" />
      </div>

      <div className="modal-actions">
        <SubmitButton busy="Saving…">Add ownership event</SubmitButton>
      </div>
    </form>
  );
}

export function PassportShareForm({ vehicleId }: { vehicleId: string }) {
  const [state, dispatch] = useActionState<PassportActionState, FormData>(createPassportShareAction, { attempt: 0 });
  const [copied, setCopied] = useState(false);
  const fullShareUrl =
    state.shareUrl && typeof window !== "undefined"
      ? new URL(state.shareUrl, window.location.origin).toString()
      : state.shareUrl;

  async function handleCopy() {
    if (!fullShareUrl) return;
    try {
      await navigator.clipboard?.writeText(fullShareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <form action={dispatch} className="stack-form">
      <input type="hidden" name="vehicleId" value={vehicleId} />
      {state.error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{state.error}</span>
          </div>
        </div>
      )}

      {fullShareUrl && state.shareUrl && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner" style={{ alignItems: "center", flexWrap: "wrap" }}>
            <WorkspaceIcon name="check" size={16} />
            <span>
              Share link created (copy now — token is not shown again):{" "}
              <a href={state.shareUrl} target="_blank" rel="noreferrer">
                <code>{fullShareUrl}</code>
              </a>
            </span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopy}>
            {copied ? "Copied!" : "Copy link"}
          </button>
        </div>
      )}

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="share-label">
            Share label
          </label>
          <input id="share-label" name="label" type="text" maxLength={80} placeholder="e.g., Buyer inspection" />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="share-days">
            Expires in (days)
          </label>
          <input id="share-days" name="expiresDays" type="number" min={1} max={365} defaultValue={30} />
        </div>
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "var(--text-sm)" }}>
        <input type="checkbox" name="includeFinancials" value="yes" />
        <span>Include recorded PHP costs in shared passport (private documents are never shared)</span>
      </label>

      <div className="modal-actions">
        <SubmitButton busy="Creating link…">Create revocable share link</SubmitButton>
      </div>
    </form>
  );
}

export function BuyerSummaryCard({ vehicleId }: { vehicleId: string }) {
  const [summary, setSummary] = useState<string | null>(null);
  const [mode, setMode] = useState<"ai" | "deterministic" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function generate() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/buyer-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId }),
      });
      const data = (await res.json()) as { summary?: string; mode?: "ai" | "deterministic"; error?: string };
      if (!res.ok || !data.summary) {
        setError(data.error ?? "Could not generate buyer summary.");
        return;
      }
      setSummary(data.summary);
      setMode(data.mode ?? "deterministic");
    } catch {
      setError("Network error while generating summary.");
    } finally {
      setBusy(false);
    }
  }

  async function copySummary() {
    if (!summary) return;
    try {
      await navigator.clipboard?.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="stack-form">
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.75rem" }}>
        <p className="page-subtitle" style={{ margin: 0 }}>
          Generate a factual, resale-ready history summary from verified logs.
        </p>
        <button type="button" className="btn btn-secondary btn-sm" onClick={generate} disabled={busy}>
          {busy ? "Generating…" : "Generate buyer summary"}
        </button>
      </div>

      {error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{error}</span>
          </div>
        </div>
      )}

      {summary && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <div>
              <p style={{ margin: 0 }}>{summary}</p>
              {mode && (
                <p className="field-hint" style={{ marginTop: "0.25rem" }}>
                  {mode === "ai" ? "AI Pre-Sale Summary" : "Verified Deterministic Summary"}
                </p>
              )}
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copySummary}>
            {copied ? "Copied!" : "Copy summary"}
          </button>
        </div>
      )}
    </div>
  );
}
