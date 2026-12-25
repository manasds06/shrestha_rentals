"use client";

import { useState } from "react";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";
import { todayInOntario } from "@/lib/dates";

type Property = { id: string; address: string };
type Unit = { id: string; unit_name: string; property_id: string };

export default function ExpenseForm({
  action,
  properties,
  units,
  defaultValues,
}: {
  action: (previous: FormResult, formData: FormData) => Promise<FormResult>;
  properties: Property[];
  units: Unit[];
  defaultValues?: {
    property_id: string;
    unit_id: string | null;
    category: string;
    amount: number;
    expense_date: string;
    description: string;
    receipt_url: string | null;
  };
}) {
  const [selectedProperty, setSelectedProperty] = useState(
    defaultValues?.property_id || ""
  );

  const filteredUnits = units.filter((u) => u.property_id === selectedProperty);

  return (
    <ActionForm
      action={action}
      className="card"
      style={{ display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div>
        <label htmlFor="property_id">Property</label>
        <select
          id="property_id"
          name="property_id"
          required
          value={selectedProperty}
          onChange={(e) => setSelectedProperty(e.target.value)}
        >
          <option value="">Select a property</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.address}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="unit_id">Unit (optional)</label>
        <select
          id="unit_id"
          name="unit_id"
          defaultValue={defaultValues?.unit_id || ""}
        >
          <option value="">Property-wide</option>
          {filteredUnits.map((u) => (
            <option key={u.id} value={u.id}>
              {u.unit_name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="category">Category</label>
        <select
          id="category"
          name="category"
          required
          defaultValue={defaultValues?.category || "repair"}
        >
          <option value="repair">Repair</option>
          <option value="insurance">Insurance</option>
          <option value="property_tax">Property tax</option>
          <option value="utility">Utility</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div>
        <label htmlFor="amount">Amount ($)</label>
        <input
          id="amount"
          name="amount"
          type="number"
          step="0.01"
          min="0"
          required
          defaultValue={defaultValues?.amount || ""}
        />
      </div>

      <div>
        <label htmlFor="expense_date">Date</label>
        <input
          id="expense_date"
          name="expense_date"
          type="date"
          required
          defaultValue={
            defaultValues?.expense_date ||
            todayInOntario()
          }
        />
      </div>

      <div>
        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          name="description"
          required
          rows={3}
          defaultValue={defaultValues?.description || ""}
        />
      </div>

      <div>
        <label htmlFor="receipt">Receipt (optional)</label>
        <input
          id="receipt"
          name="receipt"
          type="file"
          accept="image/*,.pdf"
        />
        {defaultValues?.receipt_url && (
          <p className="muted" style={{ fontSize: 12, marginTop: 4 }}>
            Existing receipt on file. Upload a new one to replace it.
          </p>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button type="submit" className="btn btn-primary">
          {defaultValues ? "Save changes" : "Add expense"}
        </button>
      </div>
    </ActionForm>
  );
}
