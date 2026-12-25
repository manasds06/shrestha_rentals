"use client";

import { deleteProperty } from "../actions";

export default function DeletePropertyButton({
  propertyId,
}: {
  propertyId: string;
}) {
  async function handleDelete() {
    if (!confirm("Delete this property and all its units? This cannot be undone.")) {
      return;
    }
    const result = await deleteProperty(propertyId);
    if (result?.error) alert(result.error);
  }

  return (
    <button
      onClick={handleDelete}
      className="btn"
      style={{ color: "var(--bad)", borderColor: "var(--bad)", padding: "4px 10px", fontSize: 12 }}
    >
      Delete
    </button>
  );
}
