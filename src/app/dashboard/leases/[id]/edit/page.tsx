import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { updateLease } from "../../actions";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";

export default async function EditLeasePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: lease } = await supabase
    .from("leases")
    .select("*, users(full_name), units(unit_name, properties(address))")
    .eq("id", id)
    .single();

  if (!lease) {
    notFound();
  }

  const tenant = lease.users as unknown as { full_name: string } | null;
  const unit = lease.units as unknown as {
    unit_name: string;
    properties: { address: string } | null;
  } | null;

  async function handleSubmit(_previous: FormResult, formData: FormData) {
    "use server";
    return await updateLease(id, formData);
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href={`/dashboard/leases/${id}`} className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to lease
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>Edit lease</h1>
        <p className="page-sub">
          {tenant?.full_name || "Unknown"} — {unit?.unit_name} at{" "}
          {unit?.properties?.address}
        </p>
      </div>

      <ActionForm action={handleSubmit} className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div>
            <label htmlFor="end_date">End date</label>
            <input id="end_date" name="end_date" type="date" required defaultValue={lease.end_date} />
          </div>

          <div>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" required defaultValue={lease.status}>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="terminated">Terminated</option>
            </select>
          </div>

          <div>
            <label htmlFor="monthly_rent">Monthly rent ($)</label>
            <input id="monthly_rent" name="monthly_rent" type="number" step="0.01" required defaultValue={lease.monthly_rent} />
          </div>

          <div>
            <label htmlFor="deposit_amount">Deposit amount ($)</label>
            <input id="deposit_amount" name="deposit_amount" type="number" step="0.01" required defaultValue={lease.deposit_amount} />
          </div>
        </div>

        <p className="muted" style={{ fontSize: 12 }}>
          A new rent or end date also updates unpaid payments due after today.
          Ending the lease makes the unit vacant.
        </p>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button type="submit" className="btn btn-primary">Save changes</button>
          <Link href={`/dashboard/leases/${id}`} className="btn btn-ghost">Cancel</Link>
        </div>
      </ActionForm>
    </div>
  );
}
