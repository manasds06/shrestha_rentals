import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { submitMaintenanceRequest } from "../actions";

export default async function NewMaintenanceRequestPage() {
  const { user, profile } = await requireAuth();
  if (profile?.role === "admin") redirect("/dashboard/maintenance");

  const supabase = await createClient();
  const { data: lease } = await supabase
    .from("leases")
    .select("units(unit_name, properties(address))")
    .eq("tenant_id", user.id)
    .eq("status", "active")
    .single();

  if (!lease) {
    return (
      <div className="page">
        <h1 className="page-title">New maintenance request</h1>
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">You don&apos;t have an active lease. Contact your landlord for assistance.</p>
        </div>
      </div>
    );
  }

  const unitData = lease.units as unknown as { unit_name: string; properties: { address: string } | null } | null;

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href="/dashboard/maintenance" className="muted" style={{ fontSize: 13, textDecoration: "none" }}>← Back to requests</Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>New maintenance request</h1>
        <p className="page-sub">
          For {unitData?.unit_name || "your unit"}{unitData?.properties && ` — ${unitData.properties.address}`}
        </p>
      </div>

      <form action={async (formData: FormData) => { "use server"; await submitMaintenanceRequest(formData); }} className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <label htmlFor="title">Title</label>
          <input id="title" name="title" type="text" required placeholder="e.g. Leaking faucet in kitchen" />
        </div>
        <div>
          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" required rows={5} placeholder="Describe the issue in detail..." />
        </div>
        <div>
          <label htmlFor="priority">Priority</label>
          <select id="priority" name="priority" required defaultValue="medium">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary" style={{ alignSelf: "start" }}>Submit request</button>
      </form>
    </div>
  );
}
