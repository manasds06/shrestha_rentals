"use client";

import { useState } from "react";
import { resolveMaintenanceRequest } from "../actions";

export default function ResolveButton({ requestId }: { requestId: string }) {
  const [loading, setLoading] = useState(false);

  async function handleResolve() {
    if (!confirm("Mark this request as resolved?")) return;
    setLoading(true);
    try {
      await resolveMaintenanceRequest(requestId);
    } catch {
      setLoading(false);
    }
  }

  return (
    <button onClick={handleResolve} disabled={loading} className="btn btn-primary">
      {loading ? "Resolving..." : "Mark resolved"}
    </button>
  );
}
