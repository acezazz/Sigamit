"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/form-controls";
import { WorkspaceIcon, type WorkspaceIconName } from "@/components/workspace-icon";
import { createVehicleAction, updateVehicleAction, type VehicleActionState } from "@/features/vehicles/actions";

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
  const initialType = state.values?.type ?? vehicle?.type ?? "";
  const [selectedType, setSelectedType] = useState(initialType);

  const nameValue = state.values?.name ?? vehicle?.name ?? "";
  const makeValue = state.values?.make ?? vehicle?.make ?? "";
  const modelValue = state.values?.model ?? vehicle?.model ?? "";
  const yearValue = state.values?.year ?? (vehicle?.year != null ? String(vehicle.year) : "");
  const odometerValue = state.values?.odometer ?? (vehicle?.odometer_km != null ? String(vehicle.odometer_km) : "");

  const hasOptionalValues = Boolean(makeValue || modelValue || yearValue || odometerValue);

  return (
    <form action={dispatch} className="stack-form">
      {mode === "create" && createId && <input type="hidden" name="id" value={createId} />}
      {mode === "create" && additional && <input type="hidden" name="additional" value="yes" />}
      {mode === "edit" && vehicle && <input type="hidden" name="vehicleId" value={vehicle.id} />}
      <input type="hidden" name="type" value={selectedType} />

      {state.error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{state.error}</span>
          </div>
        </div>
      )}

      <div key={state.attempt} className="stack-form">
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
          </div>
        </details>
      </div>

      <div className="modal-actions" style={{ marginTop: "var(--space-2)" }}>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <SubmitButton busy={busyLabel ?? (mode === "edit" ? "Saving changes…" : "Saving vehicle…")}>
          {submitLabel ?? (mode === "edit" ? "Save vehicle details" : "Save vehicle")}
        </SubmitButton>
      </div>
    </form>
  );
}
