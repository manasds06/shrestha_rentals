"use client";

import { deleteUtility } from "./utilities/actions";

export default function DeleteUtilityButton({
  propertyId,
  utilityId,
}: {
  propertyId: string;
  utilityId: string;
}) {
  async function handleDelete() {
    if (!confirm("Delete this utility? This cannot be undone.")) {
      return;
    }
    await deleteUtility(propertyId, utilityId);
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
