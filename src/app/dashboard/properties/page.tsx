import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import Pill from "@/components/ui/Pill";
import AvatarPile from "@/components/ui/AvatarPile";

const fmtVal = (v: number) => {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toLocaleString()}`;
};

export default async function PropertiesPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: properties } = await supabase
    .from("properties")
    .select("*, units(id, status, leases(tenant_id, status, users(full_name)))")
    .order("created_at", { ascending: false });

  const { count: maintenanceCount } = await supabase
    .from("maintenance_requests")
    .select("*", { count: "exact", head: true })
    .in("status", ["open", "in_progress"]);

  const allProps = properties || [];
  const totalUnits = allProps.reduce((s, p) => s + (p.units?.length || 0), 0);
  const totalValue = allProps.reduce((s, p) => s + Number(p.purchase_price || 0), 0);

  return (
    <div className="page">
      <div className="page-head">
        <p className="page-eyebrow">{allProps.length} buildings · {totalUnits} units</p>
        <h1 className="page-title">The <em>portfolio</em>.</h1>
        <p className="page-sub">
          {fmtVal(totalValue)} in property across Greater Toronto and Hamilton.
        </p>
        <div className="page-head-actions">
          <Link href="/dashboard/properties/new" className="btn btn-primary">+ Add property</Link>
        </div>
      </div>

      {allProps.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">No properties yet. Add your first property to get started.</p>
        </div>
      ) : (
        <div className="grid g-3">
          {allProps.map((property) => {
            const units = (property.units || []) as {
              id: string;
              status: string;
              leases: { tenant_id: string; status: string; users: { full_name: string } | null }[];
            }[];
            const unitCount = units.length;
            const occupiedCount = units.filter((u) => u.status === "occupied").length;
            const vacantCount = units.filter((u) => u.status === "vacant").length;
            const occupancyPct = unitCount > 0 ? Math.round((occupiedCount / unitCount) * 100) : 0;

            const tenantNames: string[] = [];
            for (const unit of units) {
              for (const lease of (unit.leases || [])) {
                if (lease.status === "active" && lease.users?.full_name) {
                  tenantNames.push(lease.users.full_name);
                }
              }
            }

            let statusTone: "ok" | "warn" | "bad" = "ok";
            let statusLabel = "Fully leased";
            if (vacantCount > 0) { statusTone = "warn"; statusLabel = `${vacantCount} vacant`; }

            const typeLabel: Record<string, string> = {
              townhouse: "Townhouse",
              detached: "Detached",
              condo: "Condo",
              other: "Other",
              duplex: "Duplex",
              triplex: "Triplex",
              single_fam: "Single Fam",
            };

            return (
              <Link key={property.id} href={`/dashboard/properties/${property.id}`} className="prop-card">
                <div className="prop-body">
                  <div style={{ marginBottom: 12 }}>
                    <Pill>{typeLabel[property.property_type] || property.property_type}</Pill>
                  </div>
                  <div className="prop-addr">{property.address}</div>
                  <div className="prop-meta">{property.city}, {property.province}</div>
                  <div className="prop-tags">
                    {tenantNames.length > 0 && <AvatarPile names={tenantNames} />}
                    <Pill tone={statusTone}>{statusLabel}</Pill>
                  </div>
                  <div className="prop-stats">
                    <div>
                      <div className="prop-stat-l">Units</div>
                      <div className="prop-stat-v">{unitCount}</div>
                    </div>
                    <div>
                      <div className="prop-stat-l">Occupancy</div>
                      <div className="prop-stat-v">{occupancyPct}%</div>
                    </div>
                    <div>
                      <div className="prop-stat-l">Value</div>
                      <div className="prop-stat-v">{fmtVal(Number(property.purchase_price))}</div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
