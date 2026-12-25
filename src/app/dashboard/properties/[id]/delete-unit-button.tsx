"use client";

import { deleteUnit } from "./units/actions";

export default function DeleteUnitButton({
  propertyId,
  unitId,
}: {
  propertyId: string;
  unitId: string;
}) {
  async function handleDelete() {
    if (!confirm("Delete this unit? This cannot be undone.")) {
      return;
    }
    const result = await deleteUnit(propertyId, unitId);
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
