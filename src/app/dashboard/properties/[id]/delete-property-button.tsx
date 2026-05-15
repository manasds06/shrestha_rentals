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
    await deleteProperty(propertyId);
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
