import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { updateProperty } from "../../actions";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";

export default async function EditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: property } = await supabase
    .from("properties")
    .select("*")
    .eq("id", id)
    .single();

  if (!property) {
    notFound();
  }

  async function handleSubmit(_previous: FormResult, formData: FormData) {
    "use server";
    return await updateProperty(id, formData);
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href={`/dashboard/properties/${id}`} className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to property
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>Edit property</h1>
      </div>

      <ActionForm action={handleSubmit} className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="address">Address</label>
            <input id="address" name="address" type="text" required defaultValue={property.address} />
          </div>

          <div>
            <label htmlFor="city">City</label>
            <input id="city" name="city" type="text" required defaultValue={property.city} />
          </div>

          <div>
            <label htmlFor="province">Province</label>
            <input id="province" name="province" type="text" required defaultValue={property.province} />
          </div>

          <div>
            <label htmlFor="property_type">Property type</label>
            <select id="property_type" name="property_type" required defaultValue={property.property_type}>
              <option value="townhouse">Townhouse</option>
              <option value="detached">Detached</option>
              <option value="condo">Condo</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="purchase_date">Purchase date</label>
            <input id="purchase_date" name="purchase_date" type="date" required defaultValue={property.purchase_date} />
          </div>

          <div>
            <label htmlFor="purchase_price">Purchase price ($)</label>
            <input id="purchase_price" name="purchase_price" type="number" step="0.01" required defaultValue={property.purchase_price} />
          </div>

          <div>
            <label htmlFor="mortgage_amount">Mortgage amount ($)</label>
            <input id="mortgage_amount" name="mortgage_amount" type="number" step="0.01" required defaultValue={property.mortgage_amount} />
          </div>

          <div>
            <label htmlFor="mortgage_balance">Mortgage balance ($)</label>
            <input id="mortgage_balance" name="mortgage_balance" type="number" step="0.01" required defaultValue={property.mortgage_balance} />
          </div>

          <div>
            <label htmlFor="monthly_mortgage_payment">Monthly mortgage payment ($)</label>
            <input id="monthly_mortgage_payment" name="monthly_mortgage_payment" type="number" step="0.01" required defaultValue={property.monthly_mortgage_payment} />
          </div>

          <div>
            <label htmlFor="interest_rate">Interest rate (%)</label>
            <input id="interest_rate" name="interest_rate" type="number" step="0.01" required defaultValue={property.interest_rate} />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="notes">Notes</label>
            <textarea id="notes" name="notes" rows={3} defaultValue={property.notes || ""} />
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
