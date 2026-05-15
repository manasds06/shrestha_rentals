"use client";

import { useState } from "react";
import { generatePaymentSchedule } from "@/app/dashboard/rent/actions";

export default function GeneratePaymentsButton({ leaseId }: { leaseId: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleGenerate() {
    setLoading(true);
    setMessage("");
    const result = await generatePaymentSchedule(leaseId);
    setLoading(false);
    if (result?.error) setMessage(result.error);
    else if (result?.success) setMessage(`Generated ${result.count} payment records.`);
  }

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <button onClick={handleGenerate} disabled={loading} className="btn btn-primary">
        {loading ? "Generating..." : "Generate payment schedule"}
      </button>
      {message && <span className="muted" style={{ fontSize: 12 }}>{message}</span>}
    </div>
  );
}
