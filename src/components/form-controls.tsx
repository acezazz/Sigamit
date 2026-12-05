"use client";

import { useId, useState } from "react";
import { useFormStatus } from "react-dom";
import { WorkspaceIcon } from "./workspace-icon";

export function PasswordField({
  creating = false,
  label = "Password",
  name = "password",
  autoComplete,
  error,
}: {
  creating?: boolean;
  label?: string;
  name?: string;
  autoComplete?: string;
  error?: string;
}) {
  const [visible, setVisible] = useState(false);
  const inputId = useId();
  const helpId = useId();
  const resolvedAutoComplete = autoComplete ?? (creating ? "new-password" : "current-password");
  const describedBy = [creating ? helpId : undefined, error ? `${inputId}-err` : undefined]
    .filter(Boolean)
    .join(" ") || undefined;

  return (
    <div className="field">
      <div className="field-header">
        <label className="field-label" htmlFor={inputId}>
          {label}
        </label>
      </div>
      <div className="input-wrap">
        <input
          id={inputId}
          name={name}
          type={visible ? "text" : "password"}
          required
          autoComplete={resolvedAutoComplete}
          minLength={creating ? 8 : undefined}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
        />
        <button
          type="button"
          className="input-toggle"
          aria-controls={inputId}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onClick={() => setVisible((prev) => !prev)}
        >
          <WorkspaceIcon name={visible ? "eyeOff" : "eye"} size={15} />
          <span>{visible ? "Hide" : "Show"}</span>
        </button>
      </div>
      {creating && (
        <small id={helpId} className="field-hint">
          Use at least 8 characters.
        </small>
      )}
      {error && (
        <p id={`${inputId}-err`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function SubmitButton({
  children,
  busy,
  variant = "primary",
  size = "md",
  className = "",
  name,
  value,
  disabled = false,
}: {
  children: React.ReactNode;
  busy: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
  name?: string;
  value?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  const isDisabled = pending || disabled;
  const classes = ["btn", `btn-${variant}`, size !== "md" ? `btn-${size}` : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      className={classes}
      type="submit"
      disabled={isDisabled}
      aria-busy={pending}
      name={name}
      value={value}
    >
      {pending && <span className="spinner" aria-hidden="true" />}
      <span>{pending ? busy : children}</span>
    </button>
  );
}
