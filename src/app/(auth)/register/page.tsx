import { RegisterForm } from "../auth-forms";

export const metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <main id="content" tabIndex={-1} className="auth-card">
      <div>
        <h1>Create your account</h1>
        <p className="auth-lead">Verify your email to keep your vehicle records and documents private.</p>
      </div>
      <RegisterForm />
    </main>
  );
}
