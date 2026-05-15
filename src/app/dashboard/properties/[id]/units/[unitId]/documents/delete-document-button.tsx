"use client";

import { useState } from "react";
import { deleteDocument } from "./actions";

export default function DeleteDocumentButton({
  propertyId,
  unitId,
  documentId,
}: {
  propertyId: string;
  unitId: string;
  documentId: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm("Delete this document? The file will be permanently removed."))
      return;
    setLoading(true);
    try {
      await deleteDocument(propertyId, unitId, documentId);
    } catch {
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
