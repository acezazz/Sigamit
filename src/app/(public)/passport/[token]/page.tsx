import { notFound } from "next/navigation";
import { formatAmount, formatDate, recordTitle } from "@/features/records/types";
import { computeVehicleTrustScore, hashPassportToken, type PassportPayload } from "@/lib/passport";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Digital Vehicle Passport",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function PublicPassportPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!token || token.length < 16) notFound();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_public_passport_by_token", {
    p_token_hash: hashPassportToken(token),
  });

  if (error || !data) notFound();
  const passport = data as PassportPayload;
  const trust = computeVehicleTrustScore(passport.records, passport.ownershipEvents.length);
  const subtitle = [
    passport.vehicle.year,
    passport.vehicle.make,
    passport.vehicle.model,
    passport.vehicle.type,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <main id="content" tabIndex={-1} className="editorial">
      <div>
        <p className="hero-eyebrow">Digital Vehicle Passport</p>
        <h1>{passport.vehicle.name}</h1>
        <p className="hero-intro">
          {subtitle || "Verified vehicle history"}
          {passport.vehicle.odometer_km !== null
            ? ` · ${passport.vehicle.odometer_km.toLocaleString("en-PH")} km`
            : ""}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.5rem" }}>
          <span className="badge badge-emerald tabular">
            Trust Score: {trust.score}/100 ({trust.label})
          </span>
          <span className="badge badge-neutral tabular">
            {trust.odometerCoveragePct}% odometer-verified
          </span>
        </div>
      </div>

      {passport.ownershipEvents.length > 0 && (
        <section className="card" style={{ display: "grid", gap: "0.75rem" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>Ownership milestones</h2>
          <ol style={{ margin: 0, paddingInlineStart: "1.25rem", display: "grid", gap: "0.35rem" }}>
            {passport.ownershipEvents.map((ev, idx) => (
              <li key={`${ev.event_date}-${idx}`} className="tabular">
                <strong style={{ textTransform: "capitalize" }}>{ev.event_type}</strong> on{" "}
                {formatDate(ev.event_date)}
                {ev.odometer_km !== null ? ` at ${ev.odometer_km.toLocaleString("en-PH")} km` : ""}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="card" style={{ display: "grid", gap: "0.75rem" }}>
        <h2 style={{ margin: 0, fontSize: "var(--text-h2)" }}>Service &amp; activity log</h2>
        {passport.records.length === 0 ? (
          <p style={{ margin: 0, color: "var(--text-secondary)" }}>No public service records available.</p>
        ) : (
          <ol className="preview-rows">
            {passport.records.map((rec, idx) => (
              <li key={`${rec.event_date}-${idx}`} className="preview-row">
                <div className="preview-row-main">
                  <strong>{recordTitle({ kind: rec.kind, title: rec.title })}</strong>
                  <span className="preview-row-meta tabular">
                    {formatDate(rec.event_date)}
                    {rec.odometer_km !== null ? ` · ${rec.odometer_km.toLocaleString("en-PH")} km` : ""}
                  </span>
                </div>
                {passport.includeFinancials && rec.amount_minor !== null && (
                  <span className="tabular" style={{ fontWeight: 650 }}>
                    {formatAmount(rec.amount_minor)}
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
