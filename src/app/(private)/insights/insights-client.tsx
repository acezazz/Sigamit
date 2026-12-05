"use client";

import Link from "next/link";
import { useState } from "react";
import { WorkspaceIcon } from "@/components/workspace-icon";
import type { FinanceRecordInput, FinanceVehicleInput } from "@/lib/finances";

export function InsightsAssistant({
  enabled,
}: {
  enabled: boolean;
  vehicles?: FinanceVehicleInput[];
  records?: FinanceRecordInput[];
}) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [mode, setMode] = useState<"ai" | "deterministic" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!enabled) {
    return (
      <div className="banner banner-status" role="status">
        <div className="banner-inner">
          <WorkspaceIcon name="alert" size={16} />
          <span>
            Assistant Q&amp;A is currently disabled. Enable it in <Link href="/settings">Account settings</Link> when you
            want to query your sanitized vehicle history.
          </span>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = (await res.json()) as { answer?: string; mode?: "ai" | "deterministic"; error?: string };
      if (!res.ok || !data.answer) {
        setError(data.error ?? "Could not answer right now.");
        return;
      }
      setAnswer(data.answer);
      setMode(data.mode ?? "deterministic");
    } catch {
      setError("Network error while contacting Garage Copilot.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-form">
      <form onSubmit={handleSubmit} className="stack-form">
        <div className="field">
          <label className="field-label" htmlFor="insight-question">
            Ask Garage Copilot about your recorded history
          </label>
          <input
            id="insight-question"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., What is my average fuel economy? or When was my last oil change?"
          />
        </div>
        <div className="modal-actions">
          <button type="submit" className="btn btn-primary btn-sm" disabled={!question.trim() || busy}>
            {busy ? "Thinking…" : "Ask copilot"}
          </button>
        </div>
      </form>

      {error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{error}</span>
          </div>
        </div>
      )}

      {answer && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <div>
              <span>{answer}</span>
              {mode && (
                <p className="field-hint" style={{ marginTop: "0.25rem" }}>
                  Source: {mode === "ai" ? "AI Garage Copilot (grounded in your logs)" : "Deterministic history lookup"}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
