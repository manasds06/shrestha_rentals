"use client";

import { useState } from "react";
import { getSignedUrl } from "@/app/dashboard/properties/[id]/units/[unitId]/documents/actions";

export default function ViewDocumentButton({
  documentId,
}: {
  documentId: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleView() {
    setLoading(true);
    try {
      const url = await getSignedUrl(documentId);
      window.open(url, "_blank");
    } catch {
      alert("Could not open document");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleView}
      disabled={loading}
      className="btn btn-ghost"
      style={{ padding: "4px 10px", fontSize: 12 }}
    >
      {loading ? "Opening..." : "View"}
    </button>
  );
}
