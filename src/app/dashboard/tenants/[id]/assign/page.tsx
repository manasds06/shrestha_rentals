import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { assignTenantToUnit } from "../../actions";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";

export default async function AssignTenantPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: tenant } = await supabase
    .from("users")
    .select("*")
    .eq("id", id)
    .eq("role", "tenant")
    .single();

  if (!tenant) {
    notFound();
  }

  const { data: existingLease } = await supabase
    .from("leases")
    .select("id")
    .eq("tenant_id", id)
    .eq("status", "active")
    .single();

  if (existingLease) {
    return (
      <div className="page" style={{ maxWidth: 640 }}>
        <div className="page-head">
          <Link href={`/dashboard/tenants/${id}`} className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
            &larr; Back to tenant
          </Link>
        </div>
        <div className="card" style={{ padding: 32, textAlign: "center" }}>
          <p className="muted">
            This tenant already has an active lease. End or terminate the
            current lease before assigning a new one.
          </p>
        </div>
      </div>
    );
  }

  const { data: vacantUnits } = await supabase
    .from("units")
    .select("*, properties(address, city)")
    .eq("status", "vacant")
    .order("created_at", { ascending: true });

  async function handleAssign(_previous: FormResult, formData: FormData) {
    "use server";
    return await assignTenantToUnit(id, formData);
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href={`/dashboard/tenants/${id}`} className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to {tenant.full_name || "tenant"}
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>Assign to unit</h1>
        <p className="page-sub">
          Assigning {tenant.full_name || tenant.email} to a vacant unit. This
          creates an active lease.
        </p>
      </div>

      {!vacantUnits || vacantUnits.length === 0 ? (
        <div className="card" style={{ padding: 32, textAlign: "center" }}>
          <p className="muted">
            No vacant units available. Mark a unit as vacant before assigning a
            tenant.
          </p>
        </div>
      ) : (
        <ActionForm action={handleAssign} className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="unit_id">Unit</label>
              <select id="unit_id" name="unit_id" required>
                <option value="">Select a unit...</option>
                {vacantUnits.map((unit) => {
                  const property = unit.properties as unknown as {
                    address: string;
                    city: string;
                  } | null;
                  return (
                    <option key={unit.id} value={unit.id}>
                      {property?.address} — {unit.unit_name} ({unit.bedrooms}
                      BR, ${unit.monthly_rent}/mo)
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label htmlFor="start_date">Lease start date</label>
              <input id="start_date" name="start_date" type="date" required />
            </div>

            <div>
              <label htmlFor="end_date">Lease end date</label>
              <input id="end_date" name="end_date" type="date" required />
            </div>

            <div>
              <label htmlFor="monthly_rent">Monthly rent ($)</label>
              <input id="monthly_rent" name="monthly_rent" type="number" step="0.01" required placeholder="2000.00" />
            </div>

            <div>
              <label htmlFor="deposit_amount">Deposit amount ($)</label>
              <input id="deposit_amount" name="deposit_amount" type="number" step="0.01" required placeholder="2000.00" />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button type="submit" className="btn btn-primary">Create lease</button>
            <Link href={`/dashboard/tenants/${id}`} className="btn btn-ghost">Cancel</Link>
          </div>
        </ActionForm>
      )}
    </div>
  );
}
