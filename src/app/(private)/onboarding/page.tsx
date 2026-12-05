import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { VehicleForm } from "@/components/vehicle-form";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";

export const metadata = { title: "Get started" };
export const dynamic = "force-dynamic";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ add?: string }>;
}) {
  const { supabase, user } = await requireVerifiedUser("/onboarding");
  const { data, error } = await supabase
    .from("vehicles")
    .select("id")
    .eq("owner_id", user.id)
    .is("archived_at", null)
    .limit(1);

  if (error) throw new Error("Could not load your garage.");
  const params = await searchParams;
  const additional = params.add === "1";

  if (data?.length) {
    if (additional) {
      redirect("/garage?new=1");
    }
    redirect(`/vehicles/${data[0].id}?setup=1&add=maintenance`);
  }

  return (
    <main id="content" tabIndex={-1} className="workspace-page onboarding-shell">
      <div className="card onboarding-card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
          <span className="badge badge-emerald tabular">Step 1 of 2 · Add vehicle</span>
          <Link className="btn btn-ghost btn-sm" href="/dashboard">
            Skip to Overview
          </Link>
        </div>

        <div className="progress-track" aria-label="Onboarding progress: step 1 of 2">
          <div className="progress-fill" style={{ width: "50%" }} />
        </div>

        <div>
          <h1 style={{ margin: 0, fontSize: "var(--text-h1)" }}>Add your first vehicle</h1>
          <p className="page-subtitle" style={{ marginTop: "0.35rem" }}>
            Start with a name you recognize. Add make, model, year, or mileage now or later anytime.
          </p>
        </div>

        <VehicleForm
          mode="create"
          createId={randomUUID()}
          additional={false}
          submitLabel="Save & continue to Step 2"
          busyLabel="Saving vehicle…"
        />
      </div>
    </main>
  );
}
