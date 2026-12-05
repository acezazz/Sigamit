"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/form-controls";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { sendAccountResetAction, updateProfileAction, type SettingsActionState } from "./actions";

export function ProfileForm({
  initialFirstName,
  initialPreferredName,
}: {
  initialFirstName: string;
  initialPreferredName: string;
}) {
  const [state, dispatch] = useActionState<SettingsActionState, FormData>(updateProfileAction, { attempt: 0 });
  const firstVal = state.values?.firstName ?? initialFirstName;
  const prefVal = state.values?.preferredName ?? initialPreferredName;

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

      {state.success && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>{state.success}</span>
          </div>
        </div>
      )}

      <div key={state.attempt} className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="settings-first-name">
            First name
          </label>
          <input
            id="settings-first-name"
            name="firstName"
            type="text"
            maxLength={80}
            defaultValue={firstVal}
            required
          />
        </div>
        <div className="field">
          <div className="field-header">
            <label className="field-label" htmlFor="settings-preferred-name">
              Preferred name
            </label>
            <span className="field-optional">Optional</span>
          </div>
          <input
            id="settings-preferred-name"
            name="preferredName"
            type="text"
            maxLength={80}
            defaultValue={prefVal}
            placeholder="Used for greetings"
          />
        </div>
      </div>

      <div>
        <SubmitButton busy="Saving profile…" variant="secondary" size="sm">
          Save profile
        </SubmitButton>
      </div>
    </form>
  );
}

export function AccountResetForm({ email }: { email: string }) {
  const [state, dispatch] = useActionState<SettingsActionState, FormData>(sendAccountResetAction, { attempt: 0 });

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

      {state.success && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>{state.success}</span>
          </div>
        </div>
      )}

      <p className="page-subtitle">
        Send a secure password reset link to <strong>{email}</strong> to update your password.
      </p>

      <div>
        <SubmitButton busy="Sending reset link…" variant="secondary" size="sm">
          Send password reset link
        </SubmitButton>
      </div>
    </form>
  );
}
