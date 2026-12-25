import type { FormResult } from "@/components/ui/ActionForm";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createExpense } from "../actions";
import ExpenseForm from "../expense-form";

export default async function NewExpensePage() {
  await requireAdmin();

  async function handleCreate(_previous: FormResult, formData: FormData) {
    "use server";
    return await createExpense(formData);
  }
  const supabase = await createClient();

  const { data: properties } = await supabase
    .from("properties")
    .select("id, address")
    .order("address");

  const { data: units } = await supabase
    .from("units")
    .select("id, unit_name, property_id")
    .order("unit_name");

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href="/dashboard/expenses" className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          &larr; Back to expenses
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>Add expense</h1>
      </div>

      <ExpenseForm
        action={handleCreate}
        properties={properties || []}
        units={units || []}
      />
    </div>
  );
}
