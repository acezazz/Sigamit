"use client";

import { useEffect, useState } from "react";
import { ConfirmDialog, Drawer } from "@/components/drawer";
import { SubmitButton } from "@/components/form-controls";
import { VehicleForm } from "@/components/vehicle-form";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { archiveVehicle, permanentlyDeleteVehicle, restoreVehicle } from "@/features/vehicles/lifecycle-actions";

export function AddVehicleButton({
  createId,
  initialOpen = false,
  label = "Add vehicle",
}: {
  createId: string;
  initialOpen?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(initialOpen);
  const [activeCreateId, setActiveCreateId] = useState(createId);

  function openDrawer() {
    const freshId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : createId;
    setActiveCreateId(freshId);
    setOpen(true);
  }

  useEffect(() => {
    function handleOpenEvent() {
      const freshId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : createId;
      setActiveCreateId(freshId);
      setOpen(true);
    }
    window.addEventListener("sigamit:open-add-vehicle", handleOpenEvent);
    return () => window.removeEventListener("sigamit:open-add-vehicle", handleOpenEvent);
  }, [createId]);

  function closeDrawer() {
    setOpen(false);
    if (typeof window !== "undefined" && window.location.search.includes("new=1")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={openDrawer}>
        <WorkspaceIcon name="plus" size={16} />
        <span>{label}</span>
      </button>

      <Drawer
        open={open}
        onClose={closeDrawer}
        title="Add a vehicle"
        subtitle="Start with a recognizable name. Other details are optional."
      >
        <VehicleForm
          key={activeCreateId}
          mode="create"
          createId={activeCreateId}
          additional={true}
          onCancel={closeDrawer}
          submitLabel="Add vehicle"
          busyLabel="Adding vehicle…"
        />
      </Drawer>
    </>
  );
}

export function EmptyGarageAddButton({ label = "Add a vehicle" }: { label?: string }) {
  return (
    <button
      type="button"
      className="btn btn-primary"
      onClick={() => window.dispatchEvent(new CustomEvent("sigamit:open-add-vehicle"))}
    >
      <WorkspaceIcon name="plus" size={16} />
      <span>{label}</span>
    </button>
  );
}

export function ArchiveVehicleTrigger({ vehicleId, vehicleName }: { vehicleId: string; vehicleName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
        <WorkspaceIcon name="archive" size={15} />
        <span>Archive</span>
      </button>

      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Archive ${vehicleName}?`}
        description="Archiving removes this vehicle from active lists and stops new record creation. All past records and private files remain readable in Archived vehicles."
      >
        <form action={archiveVehicle} className="modal-actions">
          <input type="hidden" name="vehicleId" value={vehicleId} />
          <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
            Cancel
          </button>
          <SubmitButton busy="Archiving…" variant="danger">
            Archive vehicle
          </SubmitButton>
        </form>
      </ConfirmDialog>
    </>
  );
}

export function ArchivedVehicleActions({ vehicleId, vehicleName }: { vehicleId: string; vehicleName: string }) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="vehicle-card-actions">
      <form action={restoreVehicle}>
        <input type="hidden" name="vehicleId" value={vehicleId} />
        <SubmitButton busy="Restoring…" variant="primary" size="sm">
          <WorkspaceIcon name="restore" size={14} />
          <span>Restore</span>
        </SubmitButton>
      </form>

      <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteOpen(true)}>
        <WorkspaceIcon name="trash" size={14} />
        <span>Delete permanently</span>
      </button>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={`Delete ${vehicleName} permanently?`}
        description="This permanently deletes the vehicle, every maintenance, fuel, expense, and document record, and all uploaded files. This action cannot be undone."
      >
        <form action={permanentlyDeleteVehicle} className="stack-form">
          <input type="hidden" name="vehicleId" value={vehicleId} />
          <div className="field">
            <label className="field-label" htmlFor={`confirm-del-${vehicleId}`}>
              Type DELETE to confirm
            </label>
            <input
              id={`confirm-del-${vehicleId}`}
              name="confirm"
              type="text"
              required
              pattern="DELETE"
              autoComplete="off"
              placeholder="DELETE"
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </button>
            <SubmitButton busy="Deleting…" variant="danger">
              Delete permanently
            </SubmitButton>
          </div>
        </form>
      </ConfirmDialog>
    </div>
  );
}
