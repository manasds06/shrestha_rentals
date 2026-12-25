"use client";

import { useState } from "react";
import { generateNextCycle } from "./actions";

export default function GenerateCycleButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleGenerate() {
    setLoading(true);
    setMessage("");
    const result = await generateNextCycle();
    setLoading(false);
    if (result?.error) setMessage(result.error);
    else if (result && "count" in result) setMessage(`Generated ${result.count} payment records.`);
  }

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <button onClick={handleGenerate} disabled={loading} className="btn btn-primary">
        {loading ? "Generating..." : "Generate next cycle"}
      </button>
      {message && <span className="muted" style={{ fontSize: 12 }}>{message}</span>}
    </div>
  );
}
