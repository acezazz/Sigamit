"use client";

import { useActionState, useRef, useState } from "react";
import { SubmitButton } from "@/components/form-controls";
import { WorkspaceIcon, type WorkspaceIconName } from "@/components/workspace-icon";
import { createVehicleAction, updateVehicleAction, type VehicleActionState } from "@/features/vehicles/actions";
import type { ParsedVehicleSpecs, VehicleStockPhoto } from "@/lib/vehicle-media";

const VEHICLE_TYPES: readonly { value: string; label: string; icon: WorkspaceIconName }[] = [
  { value: "Car", label: "Car", icon: "car" },
  { value: "Motorcycle", label: "Motorcycle", icon: "motorcycle" },
  { value: "SUV / Van", label: "SUV / Van", icon: "truck" },
  { value: "Truck", label: "Truck", icon: "truck" },
];

export type EditableVehicle = {
  id: string;
  name: string;
  type: string | null;
  make: string | null;
  model: string | null;
  year: number | null;
  odometer_km: number | null;
  plate_number?: string | null;
  vin?: string | null;
  fuel_type?: string | null;
  color?: string | null;
  acquired_at?: string | null;
  stock_photo_url?: string | null;
};

export function VehicleForm({
  mode,
  createId,
  additional = false,
  vehicle,
  onCancel,
  submitLabel,
  busyLabel,
  expandOptionalByDefault = false,
}: {
  mode: "create" | "edit";
  createId?: string;
  additional?: boolean;
  vehicle?: EditableVehicle;
  onCancel?: () => void;
  submitLabel?: string;
  busyLabel?: string;
  expandOptionalByDefault?: boolean;
}) {
  const action = mode === "edit" ? updateVehicleAction : createVehicleAction;
  const [state, dispatch] = useActionState<VehicleActionState, FormData>(action, { attempt: 0 });
  const formRef = useRef<HTMLFormElement>(null);
  const initialType = state.values?.type ?? vehicle?.type ?? "";
  const [selectedType, setSelectedType] = useState(initialType);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [stockPhotoUrl, setStockPhotoUrl] = useState(vehicle?.stock_photo_url ?? "");
  const [stockResults, setStockResults] = useState<VehicleStockPhoto[]>([]);
  const [stockBusy, setStockBusy] = useState(false);
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupStatus, setLookupStatus] = useState<string | null>(null);
  const [autoFillAttempt, setAutoFillAttempt] = useState(0);
  const [autoSpecs, setAutoSpecs] = useState<ParsedVehicleSpecs | null>(null);
  const [detailsExpanded, setDetailsExpanded] = useState(false);

  async function runVehicleLookup(query: string, autoFillFields: boolean) {
    const trimmed = query.trim();
    if (!trimmed) return;
    if (autoFillFields) setLookupBusy(true);
    else setStockBusy(true);
    setLookupStatus(null);
    try {
      const res = await fetch(`/api/media/vehicle-lookup?q=${encodeURIComponent(trimmed)}`);
      const data = (await res.json()) as {
        specs?: ParsedVehicleSpecs;
        photos?: VehicleStockPhoto[];
      };
      const photos = data.photos ?? [];
      setStockResults(photos);

      if (autoFillFields && data.specs) {
        const currentForm = formRef.current;
        const currentName = currentForm ? String(new FormData(currentForm).get("name") ?? "").trim() : "";
        setAutoSpecs({
          ...data.specs,
          name: currentName || data.specs.name,
        });
        if (data.specs.type) setSelectedType(data.specs.type);
        setDetailsExpanded(true);
        setAutoFillAttempt((n) => n + 1);
        if (photos[0]) {
          setStockPhotoUrl(photos[0].fullUrl);
        }
        setLookupStatus(
          photos.length > 0
            ? `Auto-filled vehicle details and found ${photos.length} matching ${photos[0].source === "wikimedia" ? "model" : "stock"} photos.`
            : "Auto-filled vehicle details from your search."
        );
      } else if (photos[0] && !stockPhotoUrl) {
        setStockPhotoUrl(photos[0].fullUrl);
      }
    } catch {
      setStockResults([]);
      if (autoFillFields) setLookupStatus("Could not look up that vehicle right now.");
    } finally {
      setLookupBusy(false);
      setStockBusy(false);
    }
  }

  async function handleStockSearch() {
    const formData = formRef.current ? new FormData(formRef.current) : null;
    const liveYear = String(formData?.get("year") ?? "").trim();
    const liveMake = String(formData?.get("make") ?? "").trim();
    const liveModel = String(formData?.get("model") ?? "").trim();
    const liveName = String(formData?.get("name") ?? "").trim();
    const query = [liveYear, liveMake, liveModel].filter(Boolean).join(" ").trim() || liveName || selectedType || "car";
    await runVehicleLookup(query, false);
  }

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setPhotoError(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("Photo must be 5 MB or smaller.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    setPhotoError(null);
  }

  const nameValue = state.values?.name ?? autoSpecs?.name ?? vehicle?.name ?? "";
  const makeValue = state.values?.make ?? autoSpecs?.make ?? vehicle?.make ?? "";
  const modelValue = state.values?.model ?? autoSpecs?.model ?? vehicle?.model ?? "";
  const yearValue = state.values?.year ?? autoSpecs?.year ?? (vehicle?.year != null ? String(vehicle.year) : "");
  const odometerValue = state.values?.odometer ?? (vehicle?.odometer_km != null ? String(vehicle.odometer_km) : "");
  const plateValue = state.values?.plateNumber ?? vehicle?.plate_number ?? "";
  const vinValue = state.values?.vin ?? autoSpecs?.vin ?? vehicle?.vin ?? "";
  const fuelTypeValue = state.values?.fuelType ?? autoSpecs?.fuelType ?? vehicle?.fuel_type ?? "";
  const colorValue = state.values?.color ?? vehicle?.color ?? "";
  const acquiredAtValue = state.values?.acquiredAt ?? vehicle?.acquired_at ?? "";

  const hasOptionalValues = Boolean(
    detailsExpanded ||
      makeValue ||
      modelValue ||
      yearValue ||
      odometerValue ||
      plateValue ||
      vinValue ||
      fuelTypeValue ||
      colorValue ||
      acquiredAtValue
  );

  return (
    <form ref={formRef} action={dispatch} className="stack-form">
      {mode === "create" && createId && <input type="hidden" name="id" value={createId} />}
      {mode === "create" && additional && <input type="hidden" name="additional" value="yes" />}
      {mode === "edit" && vehicle && <input type="hidden" name="vehicleId" value={vehicle.id} />}
      <input type="hidden" name="type" value={selectedType} />
      <input type="hidden" name="stockPhotoUrl" value={stockPhotoUrl} />

      <div
        className="card"
        style={{
          background: "var(--bg-raised)",
          padding: "var(--space-3) var(--space-4)",
          display: "grid",
          gap: "0.5rem",
        }}
      >
        <div className="field-header">
          <label className="field-label" htmlFor="vehicle-quick-search">
            Search model or VIN to auto-fill
          </label>
          <span className="field-optional">Auto-fills specs &amp; photo</span>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <input
            id="vehicle-quick-search"
            type="text"
            value={lookupQuery}
            onChange={(e) => setLookupQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void runVehicleLookup(lookupQuery, true);
              }
            }}
            placeholder="e.g., 2019 Toyota Vios or Honda Click 125i"
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: "2.4rem",
              padding: "0.45rem 0.7rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-strong)",
              background: "var(--bg-surface)",
              color: "var(--text-primary)",
            }}
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={lookupBusy || !lookupQuery.trim()}
            onClick={() => runVehicleLookup(lookupQuery, true)}
          >
            {lookupBusy ? "Searching…" : "Auto-fill"}
          </button>
        </div>
        {lookupStatus && (
          <p className="field-hint" role="status" style={{ color: "var(--accent-text)" }}>
            {lookupStatus}
          </p>
        )}
      </div>

      {state.error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{state.error}</span>
          </div>
        </div>
      )}

      <div key={`${state.attempt}-${autoFillAttempt}`} className="stack-form">
        <div className="field">
          <div className="field-header">
            <span className="field-label">Vehicle type</span>
            <span className="field-optional">Optional</span>
          </div>
          <div className="segmented segmented-full" role="group" aria-label="Vehicle type">
            {VEHICLE_TYPES.map((option) => (
              <button
                key={option.value}
                type="button"
                className="segmented-btn"
                aria-pressed={selectedType.toLowerCase() === option.value.toLowerCase()}
                onClick={() =>
                  setSelectedType((current) =>
                    current.toLowerCase() === option.value.toLowerCase() ? "" : option.value
                  )
                }
              >
                <WorkspaceIcon name={option.icon} size={14} />
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <div className="field-header">
            <label className="field-label" htmlFor="vehicle-name">
              Vehicle name
            </label>
          </div>
          <input
            id="vehicle-name"
            name="name"
            type="text"
            defaultValue={nameValue}
            maxLength={80}
            placeholder="e.g., Daily Scooter or Family Vios"
            required
          />
          <small className="field-hint">Use any name you will recognize quickly.</small>
        </div>

        <details open={expandOptionalByDefault || hasOptionalValues || mode === "edit" ? true : undefined}>
          <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: "var(--text-sm)", color: "var(--text-secondary)" }}>
            Make, model, year &amp; odometer (optional)
          </summary>
          <div className="stack-form" style={{ marginTop: "var(--space-4)" }}>
            <div className="form-row-2">
              <div className="field">
                <label className="field-label" htmlFor="vehicle-make">
                  Make
                </label>
                <input
                  id="vehicle-make"
                  name="make"
                  type="text"
                  defaultValue={makeValue}
                  maxLength={80}
                  placeholder="Honda, Toyota"
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="vehicle-model">
                  Model
                </label>
                <input
                  id="vehicle-model"
                  name="model"
                  type="text"
                  defaultValue={modelValue}
                  maxLength={80}
                  placeholder="Click 125i, Vios"
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label className="field-label" htmlFor="vehicle-year">
                  Year
                </label>
                <input
                  id="vehicle-year"
                  name="year"
                  type="number"
                  min={1886}
                  max={2200}
                  defaultValue={yearValue}
                  placeholder="2023"
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="vehicle-odometer">
                  Current odometer
                </label>
                <div className="input-wrap">
                  <input
                    id="vehicle-odometer"
                    name="odometer"
                    type="number"
                    min={0}
                    max={2147483647}
                    defaultValue={odometerValue}
                    placeholder="14500"
                  />
                  <span className="input-suffix">km</span>
                </div>
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label className="field-label" htmlFor="vehicle-plate">
                  Plate number
                </label>
                <input
                  id="vehicle-plate"
                  name="plateNumber"
                  type="text"
                  defaultValue={plateValue}
                  maxLength={32}
                  placeholder="ABC 1234"
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="vehicle-fuel-type">
                  Fuel type
                </label>
                <input
                  id="vehicle-fuel-type"
                  name="fuelType"
                  type="text"
                  defaultValue={fuelTypeValue}
                  maxLength={32}
                  placeholder="Gasoline, Diesel, Hybrid"
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label className="field-label" htmlFor="vehicle-color">
                  Color
                </label>
                <input
                  id="vehicle-color"
                  name="color"
                  type="text"
                  defaultValue={colorValue}
                  maxLength={40}
                  placeholder="Silver, Pearl White"
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="vehicle-vin">
                  VIN / Chassis no.
                </label>
                <input
                  id="vehicle-vin"
                  name="vin"
                  type="text"
                  defaultValue={vinValue}
                  maxLength={32}
                  placeholder="Optional"
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="vehicle-acquired-at">
                Acquired date
              </label>
              <input
                id="vehicle-acquired-at"
                name="acquiredAt"
                type="date"
                defaultValue={acquiredAtValue}
              />
            </div>

            <div className="field">
              <div className="field-header">
                <label className="field-label" htmlFor="vehicle-photo">
                  Vehicle photo
                </label>
                <span className="field-optional">JPG, PNG, WebP · Max 5 MB</span>
              </div>
              <input
                id="vehicle-photo"
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
              />
              {photoError && <p className="field-error">{photoError}</p>}
            </div>

            <div className="field">
              <div className="field-header">
                <span className="field-label">Or pick an exact vehicle photo</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleStockSearch} disabled={stockBusy}>
                  {stockBusy ? "Searching…" : "Find vehicle photo"}
                </button>
              </div>
              {stockPhotoUrl && (
                <p className="field-hint" style={{ color: "var(--accent-text)" }}>
                  Stock photo selected ({stockResults.find((r) => r.fullUrl === stockPhotoUrl)?.source ?? "saved"}).
                </p>
              )}
              {stockResults.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.45rem" }}>
                  {stockResults.map((p) => {
                    const active = stockPhotoUrl === p.fullUrl;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setStockPhotoUrl(active ? "" : p.fullUrl)}
                        aria-pressed={active}
                        title={`${p.label} (${p.source})`}
                        style={{
                          padding: 0,
                          borderRadius: "var(--radius-md)",
                          overflow: "hidden",
                          border: active ? "2px solid var(--accent-primary)" : "1px solid var(--border-subtle)",
                          background: "var(--bg-raised)",
                          cursor: "pointer",
                          aspectRatio: "16 / 10",
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.previewUrl}
                          alt={p.label}
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </details>
      </div>

      <div className="modal-actions" style={{ marginTop: "var(--space-2)" }}>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <SubmitButton
          busy={busyLabel ?? (mode === "edit" ? "Saving changes…" : "Saving vehicle…")}
          disabled={Boolean(photoError)}
        >
          {submitLabel ?? (mode === "edit" ? "Save vehicle details" : "Save vehicle")}
        </SubmitButton>
      </div>
    </form>
  );
}
