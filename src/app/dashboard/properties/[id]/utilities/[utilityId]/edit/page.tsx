import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { updateUtility } from "../../actions";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";

export default async function EditUtilityPage({
  params,
}: {
  params: Promise<{ id: string; utilityId: string }>;
}) {
  await requireAdmin();
  const { id, utilityId } = await params;
  const supabase = await createClient();

  const { data: utility } = await supabase
    .from("utilities")
    .select("*")
    .eq("id", utilityId)
    .eq("property_id", id)
    .single();

  if (!utility) {
    notFound();
  }

  const { data: units } = await supabase
    .from("units")
    .select("id, unit_name")
    .eq("property_id", id)
    .order("created_at", { ascending: true });

  async function handleSubmit(_previous: FormResult, formData: FormData) {
    "use server";
    return await updateUtility(id, utilityId, formData);
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href={`/dashboard/properties/${id}`} className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to property
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>Edit utility</h1>
      </div>

      <ActionForm action={handleSubmit} className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div>
            <label htmlFor="utility_type">Utility type</label>
            <select id="utility_type" name="utility_type" required defaultValue={utility.utility_type}>
              <option value="hydro">Hydro</option>
              <option value="gas">Gas</option>
              <option value="water">Water</option>
              <option value="internet">Internet</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="provider">Provider</label>
            <input id="provider" name="provider" type="text" required defaultValue={utility.provider} />
          </div>

          <div>
            <label htmlFor="monthly_amount">Monthly amount ($)</label>
            <input id="monthly_amount" name="monthly_amount" type="number" step="0.01" required defaultValue={utility.monthly_amount} />
          </div>

          <div>
            <label htmlFor="paid_by">Paid by</label>
            <select id="paid_by" name="paid_by" required defaultValue={utility.paid_by}>
              <option value="landlord">Landlord</option>
              <option value="tenant">Tenant</option>
            </select>
          </div>

          <div>
            <label htmlFor="due_day_of_month">Due day of month</label>
            <input id="due_day_of_month" name="due_day_of_month" type="number" min="1" max="31" required defaultValue={utility.due_day_of_month} />
          </div>

          <div>
            <label htmlFor="unit_id">Unit (optional)</label>
            <select id="unit_id" name="unit_id" defaultValue={utility.unit_id || ""}>
              <option value="">Property-wide</option>
              {(units || []).map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.unit_name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="notes">Notes</label>
            <textarea id="notes" name="notes" rows={2} defaultValue={utility.notes || ""} />
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button type="submit" className="btn btn-primary">Save changes</button>
          <Link href={`/dashboard/properties/${id}`} className="btn btn-ghost">Cancel</Link>
        </div>
      </ActionForm>
    </div>
  );
}
