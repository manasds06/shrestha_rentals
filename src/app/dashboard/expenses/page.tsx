import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import DeleteExpenseButton from "./delete-expense-button";
import ViewFileButton from "@/components/ui/ViewFileButton";
import { getReceiptUrl } from "./actions";
import Pill from "@/components/ui/Pill";

const CATEGORY_LABEL: Record<string, string> = {
  repair: "Repair",
  insurance: "Insurance",
  property_tax: "Property tax",
  utility: "Utility",
  other: "Other",
};

const fmtFull = (v: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(v);

export default async function ExpensesPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: expenses } = await supabase
    .from("expenses")
    .select("*, properties(address), units(unit_name)")
    .order("expense_date", { ascending: false });

  return (
    <div className="page">
      <div className="page-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
        <div>
          <p className="page-eyebrow">{(expenses || []).length} records</p>
          <h1 className="page-title">Expense <em>tracker</em>.</h1>
        </div>
        <div className="page-head-actions">
          <Link href="/dashboard/expenses/new" className="btn btn-primary">Add expense</Link>
        </div>
      </div>

      {!expenses || expenses.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">No expenses recorded.</p>
        </div>
      ) : (
        <div className="tbl-wrap">
          <table className="tbl tbl-stack">
            <thead>
              <tr>
                <th>Date</th>
                <th>Property</th>
                <th>Unit</th>
                <th>Category</th>
                <th>Description</th>
                <th style={{ textAlign: "right" }}>Amount</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => {
                const propData = expense.properties as unknown as { address: string } | null;
                const unitData = expense.units as unknown as { unit_name: string } | null;

                return (
                  <tr key={expense.id}>
                    <td className="mono muted" style={{ fontSize: 12 }}>{expense.expense_date}</td>
                    <td className="muted">{propData?.address || "—"}</td>
                    <td className="muted">{unitData?.unit_name || "—"}</td>
                    <td><Pill>{CATEGORY_LABEL[expense.category] || expense.category}</Pill></td>
                    <td>{expense.description}</td>
                    <td className="mono" style={{ textAlign: "right", fontWeight: 500 }}>{fmtFull(Number(expense.amount))}</td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        {expense.receipt_url && <ViewFileButton label="Receipt" getUrl={getReceiptUrl.bind(null, expense.id)} />}
                        <Link href={`/dashboard/expenses/${expense.id}/edit`} className="btn btn-ghost" style={{ padding: "4px 10px", fontSize: 12 }}>Edit</Link>
                        <DeleteExpenseButton expenseId={expense.id} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
