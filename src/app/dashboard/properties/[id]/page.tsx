import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import DeletePropertyButton from "./delete-property-button";
import DeleteUnitButton from "./delete-unit-button";
import DeleteUtilityButton from "./delete-utility-button";
import Pill from "@/components/ui/Pill";
import Stat from "@/components/ui/Stat";

const fmtFull = (v: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(v);

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: property } = await supabase.from("properties").select("*").eq("id", id).single();
  if (!property) notFound();

  const { data: units } = await supabase.from("units").select("*").eq("property_id", id).order("created_at", { ascending: true });
  const { data: utilities } = await supabase.from("utilities").select("*, units(unit_name)").eq("property_id", id).order("created_at", { ascending: true });

  const equity = property.purchase_price - property.mortgage_balance;

  return (
    <div className="page">
      <div className="page-head">
        <Link href="/dashboard/properties" className="muted" style={{ fontSize: 13, textDecoration: "none" }}>← Back to properties</Link>
      </div>

      {/* Property header */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: 20 }}>
          <div>
            <h2 className="serif" style={{ fontSize: 24, marginBottom: 2 }}>{property.address}</h2>
            <p className="muted" style={{ fontSize: 13 }}>{property.city}, {property.province} · {property.property_type}</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Link href={`/dashboard/properties/${id}/edit`} className="btn btn-ghost">Edit</Link>
            <DeletePropertyButton propertyId={id} />
          </div>
        </div>

        <div className="grid g-4" style={{ fontSize: 13 }}>
          <div>
            <span className="muted">Purchase price</span>
            <p style={{ fontWeight: 500, marginTop: 2 }}>{fmtFull(property.purchase_price)}</p>
          </div>
          <div>
            <span className="muted">Purchase date</span>
            <p className="mono" style={{ fontSize: 12, marginTop: 2 }}>{property.purchase_date}</p>
          </div>
          {property.notes && (
            <div style={{ gridColumn: "span 2" }}>
              <span className="muted">Notes</span>
              <p style={{ marginTop: 2 }}>{property.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Mortgage section */}
      <div className="section">
        <div className="section-head">
          <h3 className="section-title">Mortgage</h3>
          <Link href={`/dashboard/properties/${id}/mortgage/edit`} className="section-link">Edit mortgage →</Link>
        </div>
        <div className="grid g-4" style={{ marginBottom: 24 }}>
          <Stat card label="Original Amount" value={fmtFull(property.mortgage_amount)} />
          <Stat card label="Current Balance" value={fmtFull(property.mortgage_balance)} />
          <Stat card label="Monthly Payment" value={fmtFull(property.monthly_mortgage_payment)} />
          <Stat card label="Interest Rate" value={`${property.interest_rate}%`} />
        </div>
        <div className="stat-card" style={{ display: "inline-block" }}>
          <div className="stat-label">Estimated Equity</div>
          <div className="stat-value" style={{ fontSize: 24 }}>{fmtFull(equity)}</div>
        </div>
      </div>

      {/* Units section */}
      <div className="section">
        <div className="section-head">
          <h3 className="section-title">Units</h3>
          <Link href={`/dashboard/properties/${id}/units/new`} className="btn btn-primary">Add unit</Link>
        </div>

        {!units || units.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: 32 }}>
            <p className="muted">No units yet. Add units to this property.</p>
          </div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Unit</th>
                  <th>Bed / Bath</th>
                  <th>Rent</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {units.map((unit) => {
                  const statusTone = unit.status === "occupied" ? "ok" : unit.status === "vacant" ? "warn" : "bad";
                  return (
                    <tr key={unit.id}>
                      <td style={{ fontWeight: 500 }}>{unit.unit_name}</td>
                      <td className="muted">{unit.bedrooms} bed / {unit.bathrooms} bath</td>
                      <td className="mono">{fmtFull(unit.monthly_rent)}/mo</td>
                      <td><Pill tone={statusTone}>{unit.status}</Pill></td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "end", gap: 8 }}>
                          <Link href={`/dashboard/properties/${id}/units/${unit.id}/documents`} className="btn btn-ghost" style={{ padding: "4px 10px", fontSize: 12 }}>Docs</Link>
                          <Link href={`/dashboard/properties/${id}/units/${unit.id}/edit`} className="btn btn-ghost" style={{ padding: "4px 10px", fontSize: 12 }}>Edit</Link>
                          <DeleteUnitButton propertyId={id} unitId={unit.id} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Utilities section */}
      <div className="section">
        <div className="section-head">
          <h3 className="section-title">Utilities</h3>
          <Link href={`/dashboard/properties/${id}/utilities/new`} className="btn btn-primary">Add utility</Link>
        </div>

        {!utilities || utilities.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: 32 }}>
            <p className="muted">No utilities tracked yet.</p>
          </div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Provider</th>
                  <th>Amount</th>
                  <th>Paid by</th>
                  <th>Due day</th>
                  <th>Unit</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {utilities.map((utility) => {
                  const unitData = utility.units as unknown as { unit_name: string } | null;
                  return (
                    <tr key={utility.id}>
                      <td style={{ fontWeight: 500, textTransform: "capitalize" }}>{utility.utility_type}</td>
                      <td className="muted">{utility.provider}</td>
                      <td className="mono">{fmtFull(utility.monthly_amount)}/mo</td>
                      <td><Pill tone={utility.paid_by === "landlord" ? "info" : "default"}>{utility.paid_by}</Pill></td>
                      <td className="mono muted">{utility.due_day_of_month}</td>
                      <td className="muted">{unitData?.unit_name || "Property-wide"}</td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "end", gap: 8 }}>
                          <Link href={`/dashboard/properties/${id}/utilities/${utility.id}/edit`} className="btn btn-ghost" style={{ padding: "4px 10px", fontSize: 12 }}>Edit</Link>
                          <DeleteUtilityButton propertyId={id} utilityId={utility.id} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
