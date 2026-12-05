import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmitButton } from "@/components/form-controls";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { revokePassportShareAction } from "@/features/passport/actions";
import { formatAmount, formatDate } from "@/features/records/types";
import { computeVehicleTrustScore, type PassportRecord } from "@/lib/passport";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid, localDateIso } from "@/lib/validation";
import { BuyerSummaryCard, OwnershipEventForm, PassportShareForm } from "./passport-client";

export const metadata = { title: "Digital Vehicle Passport" };
export const dynamic = "force-dynamic";

export default async function VehiclePassportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; revoked?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { supabase, user } = await requireVerifiedUser(isUuid(id) ? `/vehicles/${id}/passport` : "/garage");
  if (!isUuid(id)) notFound();

  const [vehicleRes, eventsRes, sharesRes, recordsRes] = await Promise.all([
    supabase
      .from("vehicles")
      .select("id,name,type,make,model,year,odometer_km,archived_at")
      .eq("id", id)
      .eq("owner_id", user.id)
      .maybeSingle(),
    supabase
      .from("ownership_events")
      .select("id,event_type,event_date,odometer_km,amount_minor,notes")
      .eq("vehicle_id", id)
      .eq("owner_id", user.id)
      .order("event_date", { ascending: false }),
    supabase
      .from("passport_shares")
      .select("id,label,include_financials,expires_at,revoked_at,created_at")
      .eq("vehicle_id", id)
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("records")
      .select("kind,event_date,title,odometer_km,amount_minor")
      .eq("vehicle_id", id)
      .eq("owner_id", user.id)
      .order("event_date", { ascending: false }),
  ]);

  if (vehicleRes.error || !vehicleRes.data) notFound();
  const vehicle = vehicleRes.data;
  const events = eventsRes.error ? [] : eventsRes.data ?? [];
  const shares = sharesRes.error ? [] : sharesRes.data ?? [];
  const passportRecords = (recordsRes.data ?? []) as PassportRecord[];
  const trust = computeVehicleTrustScore(passportRecords, events.length);

  return (
    <main id="content" tabIndex={-1} className="workspace-page">
      <div className="page-header">
        <div className="page-header-title">
          <p className="crumb">
            <Link href={`/vehicles/${id}`}>{vehicle.name}</Link> / Digital Vehicle Passport
          </p>
          <h1>Digital Vehicle Passport</h1>
          <p className="page-subtitle">
            Ownership milestones and revocable read-only history sharing. Private documents stay strictly private.
          </p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-secondary" href={`/vehicles/${id}`}>
            Back to timeline
          </Link>
        </div>
      </div>

      {query.saved && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>Ownership milestone saved.</span>
          </div>
        </div>
      )}

      {query.revoked && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>Share link revoked.</span>
          </div>
        </div>
      )}

      {(eventsRes.error || sharesRes.error) && (
        <div className="banner banner-warning" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>
              Passport tables require applying migration <code>202612050005_phases3_to_5.sql</code> to Supabase.
            </span>
          </div>
        </div>
      )}

      <section className="kpi-grid" aria-label="Passport summary">
        <article className="card fleet-stat">
          <span className="kpi-label">Vehicle</span>
          <span className="kpi-value">{vehicle.name}</span>
          <span className="kpi-sub">
            {[vehicle.year, vehicle.make, vehicle.model, vehicle.type].filter(Boolean).join(" · ") || "Personal vehicle"}
          </span>
        </article>
        <article className="card fleet-stat">
          <span className="kpi-label">Odometer</span>
          <span className="kpi-value tabular">
            {vehicle.odometer_km !== null ? `${vehicle.odometer_km.toLocaleString("en-PH")} km` : "—"}
          </span>
        </article>
        <article className="card fleet-stat">
          <span className="kpi-label">Buyer Trust Score</span>
          <span className="kpi-value tabular">
            {trust.score} / 100 · {trust.label}
          </span>
          <span className="kpi-sub tabular">
            {trust.odometerCoveragePct}% odometer-backed · {passportRecords.length} logs
          </span>
        </article>
      </section>

      <section className="card stack-form">
        <h2>Pre-sale buyer summary</h2>
        <BuyerSummaryCard vehicleId={id} />
      </section>

      {trust.buildHighlights.length > 0 && (
        <section className="card stack-form">
          <h2>Build &amp; mod highlights</h2>
          <ol className="timeline-list">
            {trust.buildHighlights.map((b, idx) => (
              <li key={`${b.event_date}-${idx}`} className="timeline-row">
                <div className="timeline-main">
                  <div className="timeline-title-line">
                    <span className="timeline-title">{b.title.replace(/^\[MOD\]\s*/i, "")}</span>
                    <span className="badge badge-emerald">Build / Mod</span>
                  </div>
                  <div className="timeline-meta tabular">
                    <span>{formatDate(b.event_date)}</span>
                    {b.odometer_km !== null && <span>{b.odometer_km.toLocaleString("en-PH")} km</span>}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="card stack-form">
        <h2>Ownership history</h2>
        {events.length === 0 ? (
          <p className="page-subtitle">No ownership events recorded yet.</p>
        ) : (
          <ol className="timeline-list">
            {events.map((ev) => (
              <li key={ev.id} className="timeline-row">
                <div className="timeline-main">
                  <div className="timeline-title-line">
                    <span className="timeline-title" style={{ textTransform: "capitalize" }}>
                      {ev.event_type}
                    </span>
                    <span className="badge badge-neutral tabular">{formatDate(ev.event_date)}</span>
                  </div>
                  <div className="timeline-meta tabular">
                    {ev.odometer_km !== null && <span>{ev.odometer_km.toLocaleString("en-PH")} km</span>}
                    {ev.amount_minor !== null && <span>{formatAmount(ev.amount_minor)}</span>}
                  </div>
                  {ev.notes && <p className="timeline-notes">{ev.notes}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
        <OwnershipEventForm vehicleId={id} defaultDate={localDateIso()} />
      </section>

      <section className="card stack-form">
        <h2>Shareable read-only passport links</h2>
        <PassportShareForm vehicleId={id} />

        {shares.length > 0 && (
          <ol className="timeline-list">
            {shares.map((s) => (
              <li key={s.id} className="timeline-row">
                <div className="timeline-main">
                  <div className="timeline-title-line">
                    <span className="timeline-title">{s.label || "Shared passport"}</span>
                    <span className={`badge ${s.revoked_at ? "badge-danger" : "badge-emerald"}`}>
                      {s.revoked_at ? "Revoked" : "Active"}
                    </span>
                  </div>
                  <div className="timeline-meta tabular">
                    <span>{s.include_financials ? "Costs included" : "Costs hidden"}</span>
                    {s.expires_at && <span>Expires {formatDate(s.expires_at.slice(0, 10))}</span>}
                  </div>
                </div>
                {!s.revoked_at && (
                  <div className="timeline-side">
                    <form action={revokePassportShareAction}>
                      <input type="hidden" name="vehicleId" value={id} />
                      <input type="hidden" name="shareId" value={s.id} />
                      <SubmitButton busy="Revoking…" variant="danger" size="sm">
                        Revoke
                      </SubmitButton>
                    </form>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
