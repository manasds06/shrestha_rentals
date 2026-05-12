import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import DeletePropertyButton from "./delete-property-button";
import DeleteUnitButton from "./delete-unit-button";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: property } = await supabase
    .from("properties")
    .select("*")
    .eq("id", id)
    .single();

  if (!property) {
    notFound();
  }

  const { data: units } = await supabase
    .from("units")
    .select("*")
    .eq("property_id", id)
    .order("created_at", { ascending: true });

  const formatter = new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
  });

  return (
    <main className="max-w-5xl mx-auto px-6 py-10">
      <div className="mb-8">
        <Link
          href="/dashboard/properties"
          className="text-sm text-accent hover:text-foreground transition-colors"
        >
          &larr; Back to properties
        </Link>
      </div>

      {/* Property header */}
      <div className="bg-background border border-border rounded-md p-6 mb-8">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-lg font-medium text-foreground mb-1">
              {property.address}
            </h2>
            <p className="text-sm text-foreground-muted">
              {property.city}, {property.province} &middot;{" "}
              {property.property_type}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={`/dashboard/properties/${id}/edit`}
              className="text-sm text-accent hover:text-foreground transition-colors"
            >
              Edit
            </Link>
            <DeletePropertyButton propertyId={id} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div>
            <span className="text-foreground-muted">Purchase price</span>
            <p className="font-medium text-foreground">
              {formatter.format(property.purchase_price)}
            </p>
          </div>
          <div>
            <span className="text-foreground-muted">Purchase date</span>
            <p className="font-medium text-foreground">
              {property.purchase_date}
            </p>
          </div>
          <div>
            <span className="text-foreground-muted">Mortgage balance</span>
            <p className="font-medium text-foreground">
              {formatter.format(property.mortgage_balance)}
            </p>
          </div>
          <div>
            <span className="text-foreground-muted">Monthly payment</span>
            <p className="font-medium text-foreground">
              {formatter.format(property.monthly_mortgage_payment)}
            </p>
          </div>
          <div>
            <span className="text-foreground-muted">Original mortgage</span>
            <p className="font-medium text-foreground">
              {formatter.format(property.mortgage_amount)}
            </p>
          </div>
          <div>
            <span className="text-foreground-muted">Interest rate</span>
            <p className="font-medium text-foreground">
              {property.interest_rate}%
            </p>
          </div>
          {property.notes && (
            <div className="sm:col-span-2">
              <span className="text-foreground-muted">Notes</span>
              <p className="font-medium text-foreground">{property.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Units section */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-medium text-foreground">Units</h3>
        <Link
          href={`/dashboard/properties/${id}/units/new`}
          className="text-sm font-medium bg-foreground text-background px-4 py-2 rounded-md hover:bg-foreground-muted transition-colors"
        >
          Add unit
        </Link>
      </div>

      {!units || units.length === 0 ? (
        <div className="bg-background border border-border rounded-md p-8 text-center">
          <p className="text-sm text-foreground-muted">
            No units yet. Add units to this property.
          </p>
        </div>
      ) : (
        <div className="border border-border rounded-md overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface border-b border-border">
                <th className="text-left px-4 py-3 font-medium text-foreground-muted">
                  Unit
                </th>
                <th className="text-left px-4 py-3 font-medium text-foreground-muted">
                  Bed / Bath
                </th>
                <th className="text-left px-4 py-3 font-medium text-foreground-muted">
                  Rent
                </th>
                <th className="text-left px-4 py-3 font-medium text-foreground-muted">
                  Status
                </th>
                <th className="text-right px-4 py-3 font-medium text-foreground-muted">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {units.map((unit) => (
                <tr
                  key={unit.id}
                  className="border-b border-border last:border-b-0 bg-background"
                >
                  <td className="px-4 py-3 text-foreground font-medium">
                    {unit.unit_name}
                  </td>
                  <td className="px-4 py-3 text-foreground-muted">
                    {unit.bedrooms} bed / {unit.bathrooms} bath
                  </td>
                  <td className="px-4 py-3 text-foreground">
                    {formatter.format(unit.monthly_rent)}/mo
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs border border-border rounded px-1.5 py-0.5 text-foreground-muted">
                      {unit.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/dashboard/properties/${id}/units/${unit.id}/edit`}
                        className="text-sm text-accent hover:text-foreground transition-colors"
                      >
                        Edit
                      </Link>
                      <DeleteUnitButton
                        propertyId={id}
                        unitId={unit.id}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
