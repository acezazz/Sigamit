import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { ResendVerificationBox } from "../auth-forms";

export const metadata = { title: "Check your email" };

export default async function CheckEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ flow?: string; email?: string }>;
}) {
  const { flow, email } = await searchParams;
  const isReset = flow === "reset";

  return (
    <main id="content" tabIndex={-1} className="auth-card">
      <div style={{ display: "grid", gap: "0.65rem" }}>
        <span className="badge badge-emerald" style={{ width: "fit-content" }}>
          <WorkspaceIcon name="mail" size={14} />
          <span>{isReset ? "Password recovery" : "Email confirmation"}</span>
        </span>
        <h1>{isReset ? "Check your inbox" : "Verify your email"}</h1>
        <p className="auth-lead">
          {isReset
            ? "If an account matches that address, we sent a password reset link."
            : "We sent a confirmation link to activate your private garage."}
        </p>
        {email && (
          <p style={{ margin: 0, fontSize: "var(--text-sm)", fontWeight: 600 }}>
            Sent to: <span style={{ color: "var(--accent-text)" }}>{email}</span>
          </p>
        )}
        <p className="field-hint" style={{ margin: 0 }}>
          Open the link from your inbox or spam folder to continue.
        </p>
      </div>

      {!isReset && (
        <ResendVerificationBox initialEmail={email ?? ""} title="Didn’t get the confirmation email?" />
      )}

      <nav aria-label="Recovery navigation" className="auth-links">
        <Link href="/login">Back to log in</Link>
        {isReset ? (
          <Link href="/forgot-password">Try another email</Link>
        ) : (
          <Link href="/register">Use a different email</Link>
        )}
      </nav>
    </main>
  );
}
