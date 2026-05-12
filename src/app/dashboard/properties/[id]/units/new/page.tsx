import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { createUnit } from "../actions";

export default async function NewUnitPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: property } = await supabase
    .from("properties")
    .select("id, address")
    .eq("id", id)
    .single();

  if (!property) {
    notFound();
  }

  const createWithPropertyId = createUnit.bind(null, id);

  return (
    <main className="max-w-2xl mx-auto px-6 py-10">
      <div className="mb-8">
        <Link
          href={`/dashboard/properties/${id}`}
          className="text-sm text-accent hover:text-foreground transition-colors"
        >
          &larr; Back to {property.address}
        </Link>
        <h2 className="text-lg font-medium text-foreground mt-4">Add unit</h2>
      </div>

      <form action={createWithPropertyId} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Unit name
            </label>
            <input
              name="unit_name"
              type="text"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="e.g. Upper Floor, Basement 2BR"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Bedrooms
            </label>
            <input
              name="bedrooms"
              type="number"
              min="0"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Bathrooms
            </label>
            <input
              name="bathrooms"
              type="number"
              min="0"
              step="0.5"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="1.5"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Monthly rent ($)
            </label>
            <input
              name="monthly_rent"
              type="number"
              step="0.01"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="2000.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Status
            </label>
            <select
              name="status"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background focus:outline-none focus:border-accent"
            >
              <option value="vacant">Vacant</option>
              <option value="occupied">Occupied</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="text-sm font-medium bg-foreground text-background px-4 py-2 rounded-md hover:bg-foreground-muted transition-colors"
          >
            Create unit
          </button>
          <Link
            href={`/dashboard/properties/${id}`}
            className="text-sm text-accent hover:text-foreground transition-colors"
          >
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}
