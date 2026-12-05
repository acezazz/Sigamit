import { ForgotPasswordForm } from "../auth-forms";

export const metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const initialError =
    error === "expired"
      ? "That reset link expired. Request a new link below."
      : error
        ? "Could not request a reset link. Check your email and try again."
        : undefined;

  return (
    <main id="content" tabIndex={-1} className="auth-card">
      <div>
        <h1>Reset your password</h1>
        <p className="auth-lead">Enter your account email and we’ll send a reset link if it matches an account.</p>
      </div>
      <ForgotPasswordForm initialError={initialError} />
    </main>
  );
}
