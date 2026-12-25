import type { FormResult } from "@/components/ui/ActionForm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { updateExpense } from "../../actions";
import ExpenseForm from "../../expense-form";

export default async function EditExpensePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: expense } = await supabase
    .from("expenses")
    .select("*")
    .eq("id", id)
    .single();

  if (!expense) {
    notFound();
  }

  const { data: properties } = await supabase
    .from("properties")
    .select("id, address")
    .order("address");

  const { data: units } = await supabase
    .from("units")
    .select("id, unit_name, property_id")
    .order("unit_name");

  async function handleSubmit(_previous: FormResult, formData: FormData) {
    "use server";
    return await updateExpense(id, formData);
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href="/dashboard/expenses" className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to expenses
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>Edit expense</h1>
      </div>

      <ExpenseForm
        action={handleSubmit}
        properties={properties || []}
        units={units || []}
        defaultValues={{
          property_id: expense.property_id,
          unit_id: expense.unit_id,
          category: expense.category,
          amount: expense.amount,
          expense_date: expense.expense_date,
          description: expense.description,
          receipt_url: expense.receipt_url,
        }}
      />
    </div>
  );
}
