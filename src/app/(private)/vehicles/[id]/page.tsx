import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WorkspaceIcon } from "@/components/workspace-icon";
import {
  formatAmount,
  isRecordKind,
  recordKinds,
  type AttachmentInfo,
  type DocumentMetadataInfo,
  type VehicleRecord,
} from "@/features/records/types";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid, localDateIso, vehicleIconName } from "@/lib/validation";
import { EmptyAddRecordButton, TimelineRows, VehicleActionTriggers } from "./vehicle-workspace";

export const metadata = { title: "Vehicle timeline" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "maintenance", label: "Maintenance" },
  { key: "fuel", label: "Fuel" },
  { key: "expenses", label: "Expenses" },
  { key: "document", label: "Documents" },
] as const;

const ERROR_MESSAGES: Record<string, string> = {
  delete: "Could not delete the record. Try again.",
  file: "Your record was saved, but the file was rejected. Choose a valid PDF, JPEG, or PNG up to 5 MB.",
  upload: "Your document record was saved, but the file upload did not finish. Use Retry / replace file on that entry.",
  metaerror: "Your document record was saved, but category/expiration metadata could not be saved until migration 0005 is applied.",
  invalid: "Check the record details and try again.",
  save: "Could not save the record. Try again.",
};

export default async function VehiclePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    type?: string;
    add?: string;
    edit?: string;
    editVehicle?: string;
    error?: string;
    saved?: string;
    deleted?: string;
    vehicleSaved?: string;
    setup?: string;
    beforeDate?: string;
    beforeId?: string;
  }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { supabase, user } = await requireVerifiedUser(isUuid(id) ? `/vehicles/${id}` : "/garage");
  if (!isUuid(id)) notFound();
  let vehicleRes = await supabase
    .from("vehicles")
    .select("id,name,type,make,model,year,odometer_km,plate_number,vin,fuel_type,color,acquired_at,archived_at,deletion_pending_at")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (vehicleRes.error) {
    const fallback = await supabase
      .from("vehicles")
      .select("id,name,type,make,model,year,odometer_km,archived_at,deletion_pending_at")
      .eq("id", id)
      .eq("owner_id", user.id)
      .maybeSingle();
    vehicleRes = {
      ...fallback,
      data: fallback.data
        ? { ...fallback.data, plate_number: null, vin: null, fuel_type: null, color: null, acquired_at: null }
        : null,
    } as typeof vehicleRes;
  }

  const { data: vehicle, error: vehicleError } = vehicleRes;

  if (vehicleError) throw new Error("Could not load this vehicle.");
  if (!vehicle) notFound();

  const active = !vehicle.archived_at && !vehicle.deletion_pending_at;
  const activeFilter =
    query.type && (query.type === "expenses" || isRecordKind(query.type)) ? query.type : "all";

  let request = supabase
    .from("records")
    .select("id,kind,event_date,title,notes,odometer_km,amount_minor,fuel_litres")
    .eq("vehicle_id", id)
    .eq("owner_id", user.id)
    .order("event_date", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE + 1);

  if (activeFilter === "expenses") {
    request = request.not("amount_minor", "is", null);
  } else if (recordKinds.includes(activeFilter as (typeof recordKinds)[number])) {
    request = request.eq("kind", activeFilter);
  }

  if (
    query.beforeDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(query.beforeDate) &&
    query.beforeId &&
    isUuid(query.beforeId)
  ) {
    request = request.or(
      `event_date.lt.${query.beforeDate},and(event_date.eq.${query.beforeDate},id.lt.${query.beforeId})`
    );
  }

  const result = await request;
  const recordError = Boolean(result.error);
  const fetchedRows = (result.data ?? []) as VehicleRecord[];
  const hasMore = fetchedRows.length > PAGE_SIZE;
  const records = hasMore ? fetchedRows.slice(0, PAGE_SIZE) : fetchedRows;
  const lastRecord = records[records.length - 1];

  const docIds = records.filter((item) => item.kind === "document").map((item) => item.id);
  const attachmentsMap: Record<string, AttachmentInfo> = {};
  const docMetadataMap: Record<string, DocumentMetadataInfo> = {};

  if (docIds.length > 0) {
    const [attachmentsRes, metadataRes] = await Promise.all([
      supabase
        .from("document_attachments")
        .select("record_id,object_key,mime_type,byte_count,upload_state")
        .eq("owner_id", user.id)
        .in("record_id", docIds),
      supabase
        .from("document_metadata")
        .select("record_id,doc_category,expires_at")
        .eq("owner_id", user.id)
        .in("record_id", docIds),
    ]);

    for (const row of attachmentsRes.data ?? []) {
      attachmentsMap[row.record_id] = row as AttachmentInfo;
    }
    if (!metadataRes.error && metadataRes.data) {
      for (const row of metadataRes.data) {
        docMetadataMap[row.record_id] = row as DocumentMetadataInfo;
      }
    }
  }

  const pageCostMinor = records.reduce((sum, item) => sum + (item.amount_minor ?? 0), 0);
  const subtitleParts = [
    vehicle.year,
    vehicle.make,
    vehicle.model,
    vehicle.type,
    vehicle.fuel_type,
    vehicle.color,
    vehicle.plate_number,
  ].filter(Boolean);
  const initialAddKind = query.add && isRecordKind(query.add) ? query.add : undefined;
  const initialEditVehicle = query.editVehicle === "1" || query.edit === "1";
  const defaultDate = localDateIso();
  const createId = randomUUID();

  const olderParams = new URLSearchParams();
  if (activeFilter !== "all") olderParams.set("type", activeFilter);
  if (lastRecord) {
    olderParams.set("beforeDate", lastRecord.event_date);
    olderParams.set("beforeId", lastRecord.id);
  }

  return (
    <main id="content" tabIndex={-1} className="workspace-page">
      <div className="page-header">
        <div className="page-header-title">
          <p className="crumb">
            <Link href={active ? "/garage" : "/garage/archived"}>
              {active ? "My Garage" : "Archived vehicles"}
            </Link>{" "}
            / {vehicle.name}
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <div className="vehicle-icon-box" style={{ width: "2.5rem", height: "2.5rem" }}>
              <WorkspaceIcon name={vehicleIconName(vehicle.type)} size={20} />
            </div>
            <h1>{vehicle.name}</h1>
            {!active && <span className="badge badge-neutral">Archived · Read-only</span>}
          </div>
          <p className="vehicle-meta-line">
            {subtitleParts.length > 0 && <span>{subtitleParts.join(" · ")}</span>}
            {vehicle.odometer_km != null && (
              <span className="tabular">{vehicle.odometer_km.toLocaleString("en-PH")} km recorded</span>
            )}
          </p>
        </div>

        <div className="page-actions" style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
          <Link className="btn btn-ghost btn-sm" href={`/vehicles/${id}/passport`}>
            Passport
          </Link>
          <VehicleActionTriggers
            key={createId}
            vehicle={vehicle}
            active={active}
            createId={createId}
            defaultDate={defaultDate}
            initialAddKind={initialAddKind}
            initialEditVehicle={initialEditVehicle}
          />
        </div>
      </div>

      {query.setup === "1" && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>
              <strong>Step 2 of 2:</strong> Vehicle saved. Log your first record now or skip to Overview anytime.
            </span>
          </div>
          <Link className="btn btn-secondary btn-sm" href="/dashboard">
            Skip to Overview
          </Link>
        </div>
      )}

      {query.saved && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>Record saved to timeline.</span>
          </div>
        </div>
      )}

      {query.deleted && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>Record permanently deleted.</span>
          </div>
        </div>
      )}

      {query.vehicleSaved && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>Vehicle details updated.</span>
          </div>
        </div>
      )}

      {query.error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{ERROR_MESSAGES[query.error] ?? "Could not complete that request. Try again."}</span>
          </div>
        </div>
      )}

      <section aria-labelledby="timeline-heading" style={{ display: "grid", gap: "var(--space-4)" }}>
        <h2 id="timeline-heading" className="sr-only">
          Vehicle timeline
        </h2>

        <div className="filter-bar">
          <nav aria-label="Filter timeline" className="filter-pills">
            {FILTER_TABS.map((tab) => {
              const href = tab.key === "all" ? `/vehicles/${id}` : `/vehicles/${id}?type=${tab.key}`;
              return (
                <Link
                  key={tab.key}
                  href={href}
                  className="filter-pill"
                  aria-current={activeFilter === tab.key ? "page" : undefined}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          {!recordError && records.length > 0 && (
            <p className="page-subtitle tabular">
              Showing {records.length} {records.length === 1 ? "entry" : "entries"}
              {pageCostMinor > 0 ? ` · ${formatAmount(pageCostMinor)}` : ""}
            </p>
          )}
        </div>

        {activeFilter === "expenses" && (
          <p className="field-hint" style={{ margin: 0 }}>
            Expenses includes maintenance, fuel, and standalone expense entries that have a recorded PHP cost.
          </p>
        )}

        {recordError ? (
          <div className="card empty-state">
            <p role="alert">Could not load records for this vehicle.</p>
            <Link className="btn btn-secondary btn-sm" href={`/vehicles/${id}`}>
              Try again
            </Link>
          </div>
        ) : records.length > 0 ? (
          <>
            <TimelineRows
              key={createId}
              vehicleId={id}
              active={active}
              records={records}
              attachments={attachmentsMap}
              docMetadata={docMetadataMap}
              defaultDate={defaultDate}
            />

            {hasMore && lastRecord && (
              <div style={{ display: "flex", justifyContent: "center" }}>
                <Link className="btn btn-secondary" href={`/vehicles/${id}?${olderParams.toString()}`}>
                  Load older records
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="card empty-state">
            <div className="vehicle-icon-box">
              <WorkspaceIcon name={activeFilter === "all" ? "maintenance" : activeFilter === "expenses" ? "expense" : activeFilter} size={22} />
            </div>
            <h3>
              {activeFilter !== "all"
                ? `No ${activeFilter === "expenses" ? "cost" : activeFilter} entries yet`
                : "No records logged yet"}
            </h3>
            <p>
              {activeFilter === "expenses"
                ? "Maintenance, fuel, and expense entries with a recorded PHP cost appear here."
                : activeFilter !== "all"
                  ? "Log a record of this type or view all entries in the timeline."
                  : active
                    ? "Use Add record above to save your first service, fill-up, expense, or document."
                    : "This archived vehicle has no saved records."}
            </p>
            <div className="page-actions">
              {activeFilter !== "all" && (
                <Link className="btn btn-secondary btn-sm" href={`/vehicles/${id}`}>
                  Show all entries
                </Link>
              )}
              {active && (
                <EmptyAddRecordButton
                  kind={activeFilter === "expenses" ? "expense" : activeFilter === "all" ? "maintenance" : activeFilter}
                  label={`Add ${activeFilter === "all" ? "first record" : activeFilter === "expenses" ? "expense" : activeFilter}`}
                />
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
