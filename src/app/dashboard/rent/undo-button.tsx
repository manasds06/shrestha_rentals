"use client";

import { useState } from "react";
import { undoPayment } from "./actions";

export default function UndoButton({ paymentId, before }: { paymentId: string; before: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleUndo() {
    if (!confirm(`Undo the last recorded payment? The amount received goes back to $${before.toFixed(2)}.`)) return;
    setBusy(true);
    setError("");
    const result = await undoPayment(paymentId);
    setBusy(false);
    if (result?.error) setError(result.error);
  }

  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, marginLeft: 8 }}>
      <button disabled={busy} className="btn btn-ghost" style={{ padding: "5px 14px", fontSize: 12 }} onClick={handleUndo}>Undo</button>
      {error && <span role="alert" style={{ fontSize: 12, fontWeight: 500 }}>{error}</span>}
    </span>
  );
}
