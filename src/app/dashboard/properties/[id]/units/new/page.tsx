import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { createUnit } from "../actions";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";

export default async function NewUnitPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: property } = await supabase
    .from("properties")
    .select("id, address")
    .eq("id", id)
    .single();

  if (!property) {
    notFound();
  }

  async function handleCreate(_previous: FormResult, formData: FormData) {
    "use server";
    return await createUnit(id, formData);
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href={`/dashboard/properties/${id}`} className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to {property.address}
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>Add unit</h1>
      </div>

      <ActionForm action={handleCreate} className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="unit_name">Unit name</label>
            <input id="unit_name" name="unit_name" type="text" required placeholder="e.g. Upper Floor, Basement 2BR" />
          </div>

          <div>
            <label htmlFor="bedrooms">Bedrooms</label>
            <input id="bedrooms" name="bedrooms" type="number" min="0" required placeholder="3" />
          </div>

          <div>
            <label htmlFor="bathrooms">Bathrooms</label>
            <input id="bathrooms" name="bathrooms" type="number" min="0" step="0.5" required placeholder="1.5" />
          </div>

          <div>
            <label htmlFor="monthly_rent">Monthly rent ($)</label>
            <input id="monthly_rent" name="monthly_rent" type="number" step="0.01" required placeholder="2000.00" />
          </div>

          <div>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" required>
              <option value="vacant">Vacant</option>
              <option value="occupied">Occupied</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button type="submit" className="btn btn-primary">Create unit</button>
          <Link href={`/dashboard/properties/${id}`} className="btn btn-ghost">Cancel</Link>
        </div>
      </ActionForm>
    </div>
  );
}
