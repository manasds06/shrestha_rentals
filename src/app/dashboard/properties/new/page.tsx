import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createProperty } from "../actions";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";

export default async function NewPropertyPage() {
  await requireAdmin();

  async function handleCreate(_previous: FormResult, formData: FormData) {
    "use server";
    return await createProperty(formData);
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href="/dashboard/properties" className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to properties
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>Add property</h1>
      </div>

      <ActionForm action={handleCreate} className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="address">Address</label>
            <input id="address" name="address" type="text" required placeholder="123 Main Street" />
          </div>

          <div>
            <label htmlFor="city">City</label>
            <input id="city" name="city" type="text" required placeholder="Brampton" />
          </div>

          <div>
            <label htmlFor="province">Province</label>
            <input id="province" name="province" type="text" required placeholder="ON" />
          </div>

          <div>
            <label htmlFor="property_type">Property type</label>
            <select id="property_type" name="property_type" required>
              <option value="townhouse">Townhouse</option>
              <option value="detached">Detached</option>
              <option value="condo">Condo</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="purchase_date">Purchase date</label>
            <input id="purchase_date" name="purchase_date" type="date" required />
          </div>

          <div>
            <label htmlFor="purchase_price">Purchase price ($)</label>
            <input id="purchase_price" name="purchase_price" type="number" step="0.01" required placeholder="0.00" />
          </div>

          <div>
            <label htmlFor="mortgage_amount">Mortgage amount ($)</label>
            <input id="mortgage_amount" name="mortgage_amount" type="number" step="0.01" required placeholder="0.00" />
          </div>

          <div>
            <label htmlFor="mortgage_balance">Mortgage balance ($)</label>
            <input id="mortgage_balance" name="mortgage_balance" type="number" step="0.01" required placeholder="0.00" />
          </div>

          <div>
            <label htmlFor="monthly_mortgage_payment">Monthly mortgage payment ($)</label>
            <input id="monthly_mortgage_payment" name="monthly_mortgage_payment" type="number" step="0.01" required placeholder="0.00" />
          </div>

          <div>
            <label htmlFor="interest_rate">Interest rate (%)</label>
            <input id="interest_rate" name="interest_rate" type="number" step="0.01" required placeholder="5.25" />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="notes">Notes</label>
            <textarea id="notes" name="notes" rows={3} placeholder="Optional notes about this property" />
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button type="submit" className="btn btn-primary">Create property</button>
          <Link href="/dashboard/properties" className="btn btn-ghost">Cancel</Link>
        </div>
      </ActionForm>
    </div>
  );
}
