import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { updateUnit } from "../../actions";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";

export default async function EditUnitPage({
  params,
}: {
  params: Promise<{ id: string; unitId: string }>;
}) {
  await requireAdmin();
  const { id, unitId } = await params;
  const supabase = await createClient();

  const { data: unit } = await supabase
    .from("units")
    .select("*")
    .eq("id", unitId)
    .eq("property_id", id)
    .single();

  if (!unit) {
    notFound();
  }

  async function handleSubmit(_previous: FormResult, formData: FormData) {
    "use server";
    return await updateUnit(id, unitId, formData);
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href={`/dashboard/properties/${id}`} className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to property
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>Edit unit</h1>
      </div>

      <ActionForm action={handleSubmit} className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="unit_name">Unit name</label>
            <input id="unit_name" name="unit_name" type="text" required defaultValue={unit.unit_name} />
          </div>

          <div>
            <label htmlFor="bedrooms">Bedrooms</label>
            <input id="bedrooms" name="bedrooms" type="number" min="0" required defaultValue={unit.bedrooms} />
          </div>

          <div>
            <label htmlFor="bathrooms">Bathrooms</label>
            <input id="bathrooms" name="bathrooms" type="number" min="0" step="0.5" required defaultValue={unit.bathrooms} />
          </div>

          <div>
            <label htmlFor="monthly_rent">Monthly rent ($)</label>
            <input id="monthly_rent" name="monthly_rent" type="number" step="0.01" required defaultValue={unit.monthly_rent} />
          </div>

          <div>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" required defaultValue={unit.status}>
              <option value="vacant">Vacant</option>
              <option value="occupied">Occupied</option>
              <option value="maintenance">Maintenance</option>
            </select>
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
