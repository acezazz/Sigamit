"use client";

import Link from "next/link";
import { useActionState } from "react";
import { PasswordField, SubmitButton } from "@/components/form-controls";
import { WorkspaceIcon } from "@/components/workspace-icon";
import {
  requestPasswordResetAction,
  resendVerificationAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
  type AuthFormState,
} from "./actions";

export function ResendVerificationBox({
  initialEmail = "",
  title = "Need a fresh confirmation link?",
}: {
  initialEmail?: string;
  title?: string;
}) {
  const [state, dispatch] = useActionState<AuthFormState, FormData>(resendVerificationAction, { attempt: 0 });
  const emailVal = state.values?.email ?? initialEmail;

  return (
    <div className="auth-resend-box">
      <p style={{ margin: 0, fontSize: "var(--text-sm)", fontWeight: 600 }}>{title}</p>
      {state.error && (
        <p className="field-error" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>{state.success}</span>
          </div>
        </div>
      )}
      <form action={dispatch} className="stack-form" style={{ gap: "0.65rem" }}>
        <div key={state.attempt} className="field">
          <label className="field-label" htmlFor="resend-email">
            Account email
          </label>
          <input
            id="resend-email"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={emailVal}
            placeholder="you@example.com"
            required
          />
        </div>
        <SubmitButton busy="Sending link…" variant="secondary" size="sm">
          Resend confirmation email
        </SubmitButton>
      </form>
    </div>
  );
}

export function LoginForm({
  initialEmail = "",
  initialReturnTo = "",
  initialError,
  initialStatus,
  showResendInitially = false,
}: {
  initialEmail?: string;
  initialReturnTo?: string;
  initialError?: string;
  initialStatus?: string;
  showResendInitially?: boolean;
}) {
  const [state, dispatch] = useActionState<AuthFormState, FormData>(signInAction, { attempt: 0 });
  const activeError = state.error ?? initialError;
  const emailVal = state.values?.email ?? initialEmail;
  const showResend = state.code === "verify" || showResendInitially;

  return (
    <div className="stack-form">
      {initialStatus && !activeError && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>{initialStatus}</span>
          </div>
        </div>
      )}

      {activeError && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{activeError}</span>
          </div>
        </div>
      )}

      <form action={dispatch} className="stack-form">
        <input type="hidden" name="returnTo" value={state.values?.returnTo ?? initialReturnTo} />
        <div key={state.attempt} className="stack-form">
          <div className="field">
            <label className="field-label" htmlFor="login-email">
              Email address
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={emailVal}
              required
            />
          </div>
          <PasswordField />
        </div>
        <SubmitButton busy="Logging in…" size="lg" className="btn-block">
          Log in
        </SubmitButton>
      </form>

      {showResend && <ResendVerificationBox initialEmail={emailVal} />}

      <nav aria-label="Authentication options" className="auth-links">
        <Link href="/forgot-password">Forgot password?</Link>
        <Link href="/register">Create account</Link>
      </nav>
    </div>
  );
}

export function RegisterForm() {
  const [state, dispatch] = useActionState<AuthFormState, FormData>(signUpAction, { attempt: 0 });

  return (
    <div className="stack-form">
      {state.error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{state.error}</span>
          </div>
        </div>
      )}

      <form action={dispatch} className="stack-form">
        <div key={state.attempt} className="stack-form">
          <div className="field">
            <label className="field-label" htmlFor="reg-first-name">
              First name
            </label>
            <input
              id="reg-first-name"
              name="firstName"
              type="text"
              autoComplete="given-name"
              maxLength={80}
              defaultValue={state.values?.firstName ?? ""}
              required
            />
          </div>

          <div className="field">
            <div className="field-header">
              <label className="field-label" htmlFor="reg-preferred-name">
                Preferred name
              </label>
              <span className="field-optional">Optional</span>
            </div>
            <input
              id="reg-preferred-name"
              name="preferredName"
              type="text"
              autoComplete="nickname"
              maxLength={80}
              defaultValue={state.values?.preferredName ?? ""}
              placeholder="What should we call you?"
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="reg-email">
              Email address
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={state.values?.email ?? ""}
              required
            />
          </div>

          <PasswordField creating />
        </div>

        <SubmitButton busy="Creating account…" size="lg" className="btn-block">
          Create account
        </SubmitButton>
      </form>

      <p className="field-hint" style={{ margin: 0 }}>
        By creating an account, you agree to the <Link href="/privacy">Privacy notice</Link>.
      </p>

      <nav aria-label="Authentication options" className="auth-links">
        <span>Already have an account?</span>
        <Link href="/login">Log in</Link>
      </nav>
    </div>
  );
}

export function ForgotPasswordForm({ initialError }: { initialError?: string }) {
  const [state, dispatch] = useActionState<AuthFormState, FormData>(requestPasswordResetAction, { attempt: 0 });
  const activeError = state.error ?? initialError;

  return (
    <div className="stack-form">
      {activeError && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{activeError}</span>
          </div>
        </div>
      )}

      <form action={dispatch} className="stack-form">
        <div key={state.attempt} className="field">
          <label className="field-label" htmlFor="forgot-email">
            Account email
          </label>
          <input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={state.values?.email ?? ""}
            required
          />
        </div>
        <SubmitButton busy="Requesting link…" size="lg" className="btn-block">
          Send reset link
        </SubmitButton>
      </form>

      <nav aria-label="Authentication options" className="auth-links">
        <Link href="/login">Back to log in</Link>
        <Link href="/register">Create account</Link>
      </nav>
    </div>
  );
}

export function ResetPasswordForm({ initialError }: { initialError?: string }) {
  const [state, dispatch] = useActionState<AuthFormState, FormData>(updatePasswordAction, { attempt: 0 });
  const activeError = state.error ?? initialError;

  return (
    <div className="stack-form">
      {activeError && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>{activeError}</span>
          </div>
        </div>
      )}

      <form action={dispatch} className="stack-form">
        <PasswordField creating label="New password" name="password" />
        <PasswordField creating={false} label="Confirm new password" name="confirmPassword" autoComplete="new-password" />
        <SubmitButton busy="Saving password…" size="lg" className="btn-block">
          Save new password
        </SubmitButton>
      </form>

      <nav aria-label="Authentication options" className="auth-links">
        <Link href="/forgot-password">Request a new link</Link>
        <Link href="/login">Back to log in</Link>
      </nav>
    </div>
  );
}
