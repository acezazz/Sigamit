import { LoginForm } from "../auth-forms";

export const metadata = { title: "Log in" };

const ERRORS: Record<string, string> = {
  invalid: "Enter your email address and password.",
  signin: "We couldn’t sign you in with those details.",
  verify: "Verify your email first. Check your inbox or request a new confirmation link below.",
  link: "That link could not be used. Request a fresh link below.",
  expired: "That link has expired. Request a new confirmation link below.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; changed?: string; returnTo?: string; email?: string }>;
}) {
  const params = await searchParams;
  const initialError = params.error ? ERRORS[params.error] ?? "Please try again." : undefined;
  const initialStatus = params.changed ? "Your password has been updated. Log in with your new password." : undefined;
  const showResendInitially = params.error === "verify" || params.error === "expired" || params.error === "link";

  return (
    <main id="content" tabIndex={-1} className="auth-card">
      <div>
        <h1>Welcome back</h1>
        <p className="auth-lead">Log in to access your garage and vehicle timelines.</p>
      </div>
      <LoginForm
        initialEmail={params.email ?? ""}
        initialReturnTo={params.returnTo ?? ""}
        initialError={initialError}
        initialStatus={initialStatus}
        showResendInitially={showResendInitially}
      />
    </main>
  );
}
