import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { updateMortgage } from "../../../actions";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";

export default async function EditMortgagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: property } = await supabase
    .from("properties")
    .select("id, address, mortgage_amount, mortgage_balance, monthly_mortgage_payment, interest_rate")
    .eq("id", id)
    .single();

  if (!property) {
    notFound();
  }

  async function handleSubmit(_previous: FormResult, formData: FormData) {
    "use server";
    return await updateMortgage(id, formData);
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href={`/dashboard/properties/${id}`} className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to {property.address}
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>Edit mortgage</h1>
      </div>

      <ActionForm action={handleSubmit} className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div>
            <label htmlFor="mortgage_amount">Original mortgage amount ($)</label>
            <input id="mortgage_amount" name="mortgage_amount" type="number" step="0.01" required defaultValue={property.mortgage_amount} />
          </div>

          <div>
            <label htmlFor="mortgage_balance">Current balance ($)</label>
            <input id="mortgage_balance" name="mortgage_balance" type="number" step="0.01" required defaultValue={property.mortgage_balance} />
          </div>

          <div>
            <label htmlFor="monthly_mortgage_payment">Monthly payment ($)</label>
            <input id="monthly_mortgage_payment" name="monthly_mortgage_payment" type="number" step="0.01" required defaultValue={property.monthly_mortgage_payment} />
          </div>

          <div>
            <label htmlFor="interest_rate">Interest rate (%)</label>
            <input id="interest_rate" name="interest_rate" type="number" step="0.01" required defaultValue={property.interest_rate} />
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
