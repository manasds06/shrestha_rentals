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
      className="text-sm text-accent hover:text-foreground transition-colors"
    >
      Delete
    </button>
  );
}
