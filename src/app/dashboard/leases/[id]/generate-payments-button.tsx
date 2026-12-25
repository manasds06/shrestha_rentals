"use client";

import { useState } from "react";
import { generatePaymentSchedule } from "@/app/dashboard/rent/actions";

export default function GeneratePaymentsButton({ leaseId }: { leaseId: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [includePast, setIncludePast] = useState(false);

  async function handleGenerate() {
    setLoading(true);
    setMessage("");
    const result = await generatePaymentSchedule(leaseId, includePast);
    setLoading(false);
    if (result?.error) setMessage(result.error);
    else if (result && "count" in result) setMessage(`Generated ${result.count} payment records.`);
  }

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <label style={{ display: "inline-flex", alignItems: "center", gap: 6, margin: 0, fontSize: 12 }}>
        <input type="checkbox" style={{ width: "auto" }} checked={includePast} onChange={(e) => setIncludePast(e.target.checked)} />
        Include past months
      </label>
      <button onClick={handleGenerate} disabled={loading} className="btn btn-primary">
        {loading ? "Generating..." : "Add missing payments"}
      </button>
      {message && <span className="muted" style={{ fontSize: 12 }}>{message}</span>}
    </div>
  );
}
