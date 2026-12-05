import { ResetPasswordForm } from "../auth-forms";

export const metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const initialError =
    error === "expired"
      ? "Your reset link expired. Request a new link."
      : error
        ? "Use at least 8 characters and confirm your new password."
        : undefined;

  return (
    <main id="content" tabIndex={-1} className="auth-card">
      <div>
        <h1>Choose a new password</h1>
        <p className="auth-lead">Enter and confirm a new password of at least 8 characters.</p>
      </div>
      <ResetPasswordForm initialError={initialError} />
    </main>
  );
}
