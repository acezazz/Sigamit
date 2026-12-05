import { WorkspaceIcon } from "@/components/workspace-icon";
import { formatAmount } from "@/features/records/types";
import type { FinanceRecordInput, FinanceVehicleInput } from "@/lib/finances";
import { computeFleetInsights } from "@/lib/insights";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { InsightsAssistant } from "./insights-client";

export const metadata = { title: "Insights" };
export const dynamic = "force-dynamic";

export default async function InsightsPage() {
  const { supabase, user } = await requireVerifiedUser("/insights");

  const [vehiclesRes, recordsRes, prefsRes] = await Promise.all([
    supabase.from("vehicles").select("id,name,type,archived_at").eq("owner_id", user.id),
    supabase
      .from("records")
      .select("id,vehicle_id,kind,event_date,title,amount_minor,fuel_litres,odometer_km")
      .eq("owner_id", user.id)
      .order("event_date", { ascending: false }),
    supabase.from("user_preferences").select("ai_assistant_enabled").eq("user_id", user.id).maybeSingle(),
  ]);

  if (vehiclesRes.error || recordsRes.error) {
    throw new Error("Could not load insights.");
  }

  const vehicles = (vehiclesRes.data ?? []) as FinanceVehicleInput[];
  const records = (recordsRes.data ?? []) as FinanceRecordInput[];
  const result = computeFleetInsights(vehicles, records);
  const aiEnabled = !prefsRes.error && Boolean(prefsRes.data?.ai_assistant_enabled);

  return (
    <main id="content" tabIndex={-1} className="workspace-page">
      <div className="page-header">
        <div className="page-header-title">
          <p className="crumb">Workspace / Insights</p>
          <h1>Analytical Insights</h1>
          <p className="page-subtitle">
            Deterministic trend analysis, anomaly detection, and consent-gated history Q&amp;A.
          </p>
        </div>
      </div>

      <section className="kpi-grid" aria-label="Ownership projections">
        <article className="card fleet-stat">
          <span className="kpi-label">Projected annual spend</span>
          <span className="kpi-value tabular">
            {result.projectedAnnualSpendMinor !== null ? formatAmount(result.projectedAnnualSpendMinor) : "—"}
          </span>
          <span className="kpi-sub">
            {result.activeMonthsCount >= 2
              ? `Based on ${result.activeMonthsCount} active months`
              : "Needs 2+ months of cost logs"}
          </span>
        </article>
        <article className="card fleet-stat">
          <span className="kpi-label">Tracked vehicles</span>
          <span className="kpi-value tabular">{vehicles.length}</span>
        </article>
        <article className="card fleet-stat">
          <span className="kpi-label">Total records analyzed</span>
          <span className="kpi-value tabular">{records.length}</span>
        </article>
      </section>

      <section className="card stack-form" aria-labelledby="findings-heading">
        <h2 id="findings-heading">Detected trends &amp; anomalies</h2>
        <div style={{ display: "grid", gap: "var(--space-3)" }}>
          {result.insights.map((item) => (
            <div
              key={item.id}
              className={`banner ${
                item.severity === "warning" ? "banner-warning" : "banner-status"
              }`}
            >
              <div className="banner-inner">
                <WorkspaceIcon name={item.severity === "warning" ? "alert" : "check"} size={16} />
                <div>
                  <strong>{item.title}:</strong> {item.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card stack-form" aria-labelledby="assistant-heading">
        <h2 id="assistant-heading">History Q&amp;A Assistant</h2>
        <InsightsAssistant enabled={aiEnabled} vehicles={vehicles} records={records} />
      </section>
    </main>
  );
}
