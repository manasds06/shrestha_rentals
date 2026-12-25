"use client";

import { useState } from "react";
import { deleteExpense } from "./actions";

export default function DeleteExpenseButton({
  expenseId,
}: {
  expenseId: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm("Delete this expense?")) return;
    setLoading(true);
    try {
      await deleteExpense(expenseId);
    } catch {
      alert("Could not delete this expense. Please try again.");
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="btn"
      style={{ color: "var(--bad)", borderColor: "var(--bad)", padding: "4px 10px", fontSize: 12 }}
    >
      {loading ? "Deleting..." : "Delete"}
    </button>
  );
}
