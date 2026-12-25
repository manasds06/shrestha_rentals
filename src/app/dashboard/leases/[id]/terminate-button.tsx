"use client";

import { useState } from "react";
import { terminateLease } from "../actions";

export default function TerminateLeaseButton({ leaseId }: { leaseId: string }) {
  const [error, setError] = useState("");

  async function handleTerminate() {
    if (!confirm("Terminate this lease? The unit will be set back to vacant and unpaid rent due after today will be removed. Rent already owed stays. This cannot be undone.")) return;
    const result = await terminateLease(leaseId);
    if (result?.error) setError(result.error);
  }

  return (
    <>
      <button onClick={handleTerminate} className="btn" style={{ color: "var(--bad)", borderColor: "var(--bad)" }}>
        Terminate
      </button>
      {error && <span role="alert" style={{ fontSize: 12, fontWeight: 500 }}>{error}</span>}
    </>
  );
}
