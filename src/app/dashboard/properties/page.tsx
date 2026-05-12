import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";

export default async function PropertiesPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: properties } = await supabase
    .from("properties")
    .select("*, units(id, status)")
    .order("created_at", { ascending: false });

  return (
    <main className="max-w-5xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-lg font-medium text-foreground">Properties</h2>
        <Link
          href="/dashboard/properties/new"
          className="text-sm font-medium bg-foreground text-background px-4 py-2 rounded-md hover:bg-foreground-muted transition-colors"
        >
          Add property
        </Link>
      </div>

      {!properties || properties.length === 0 ? (
        <div className="bg-background border border-border rounded-md p-8 text-center">
          <p className="text-sm text-foreground-muted">
            No properties yet. Add your first property to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {properties.map((property) => {
            const units = property.units || [];
            const totalUnits = units.length;
            const vacantUnits = units.filter(
              (u: { status: string }) => u.status === "vacant"
            ).length;
            const occupiedUnits = units.filter(
              (u: { status: string }) => u.status === "occupied"
            ).length;

            return (
              <Link
                key={property.id}
                href={`/dashboard/properties/${property.id}`}
                className="block bg-background border border-border rounded-md p-6 hover:border-accent transition-colors"
              >
                <h3 className="text-sm font-medium text-foreground mb-1">
                  {property.address}
                </h3>
                <p className="text-xs text-foreground-muted mb-4">
                  {property.city}, {property.province} &middot;{" "}
                  {property.property_type}
                </p>

                <div className="flex items-center gap-4 text-xs text-foreground-muted">
                  <span>
                    {totalUnits} {totalUnits === 1 ? "unit" : "units"}
                  </span>
                  <span>&middot;</span>
                  <span>{occupiedUnits} occupied</span>
                  <span>&middot;</span>
                  <span>
                    {vacantUnits} vacant
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
