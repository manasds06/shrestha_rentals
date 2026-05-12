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
    await deleteUnit(propertyId, unitId);
  }

  return (
    <button
      onClick={handleDelete}
      className="text-sm text-accent hover:text-foreground transition-colors"
    >
      Delete
    </button>
  );
}
