"use client";

import { terminateLease } from "../actions";

export default function TerminateLeaseButton({ leaseId }: { leaseId: string }) {
  async function handleTerminate() {
    if (!confirm("Terminate this lease? The unit will be set back to vacant. This cannot be undone.")) return;
    await terminateLease(leaseId);
  }

  return (
    <button onClick={handleTerminate} className="btn" style={{ color: "var(--bad)", borderColor: "var(--bad)" }}>
      Terminate
    </button>
  );
}
