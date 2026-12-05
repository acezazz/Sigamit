"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/form-controls";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { createScheduleAction, type ScheduleActionState } from "@/features/schedules/actions";

export function ScheduleForm({
  vehicles,
}: {
  vehicles: { id: string; name: string }[];
}) {
  const [state, dispatch] = useActionState<ScheduleActionState, FormData>(createScheduleAction, { attempt: 0 });

  return (
    <form action={dispatch} className="stack-form">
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
          <label className="field-label" htmlFor="sched-vehicle">
            Vehicle
          </label>
          <select id="sched-vehicle" name="vehicleId" required defaultValue={vehicles[0]?.id ?? ""}>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="sched-title">
            Service title
          </label>
          <input
            id="sched-title"
            name="title"
            type="text"
            maxLength={120}
            required
            placeholder="e.g., Engine oil & filter change"
          />
        </div>
      </div>

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="sched-km">
            Interval (km)
          </label>
          <input id="sched-km" name="intervalKm" type="number" min={1} step={1} placeholder="5000" />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="sched-months">
            Interval (months)
          </label>
          <input id="sched-months" name="intervalMonths" type="number" min={1} step={1} placeholder="6" />
        </div>
      </div>

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="sched-last-date">
            Last completed date
          </label>
          <input id="sched-last-date" name="lastCompletedDate" type="date" />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="sched-last-km">
            Last completed odometer (km)
          </label>
          <input id="sched-last-km" name="lastCompletedKm" type="number" min={0} step={1} placeholder="15000" />
        </div>
      </div>

      <div className="modal-actions">
        <SubmitButton busy="Saving schedule…">Add maintenance schedule</SubmitButton>
      </div>
    </form>
  );
}
