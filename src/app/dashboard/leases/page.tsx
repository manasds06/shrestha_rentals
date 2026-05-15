import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import Pill from "@/components/ui/Pill";

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

const fmtFull = (v: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(v);

export default async function LeasesPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: leases } = await supabase
    .from("leases")
    .select("*, users(full_name), units(unit_name, properties(address))")
    .order("status", { ascending: true })
    .order("end_date", { ascending: true });

  return (
    <div className="page">
      <div className="page-head">
        <p className="page-eyebrow">{(leases || []).length} leases</p>
        <h1 className="page-title">Active <em>leases</em>.</h1>
      </div>

      {!leases || leases.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">No leases yet. Assign a tenant to a unit to create one.</p>
        </div>
      ) : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Tenant</th>
                <th>Unit</th>
                <th>Property</th>
                <th>Rent</th>
                <th>Period</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {leases.map((lease) => {
                const tenant = lease.users as unknown as { full_name: string } | null;
                const unit = lease.units as unknown as { unit_name: string; properties: { address: string } | null } | null;
                const days = daysUntil(lease.end_date);
                const isExpiringSoon = lease.status === "active" && days >= 0 && days <= 60;
                const isExpired = lease.status === "active" && days < 0;
                const statusTone = lease.status === "active" ? (isExpiringSoon ? "warn" : "ok") : lease.status === "terminated" ? "bad" : "default";

                return (
                  <tr key={lease.id}>
                    <td>
                      <Link href={`/dashboard/leases/${lease.id}`} style={{ fontWeight: 500, color: "var(--ink)", textDecoration: "none" }}>
                        {tenant?.full_name || "Unknown"}
                      </Link>
                    </td>
                    <td className="muted">{unit?.unit_name || "—"}</td>
                    <td className="muted">{unit?.properties?.address || "—"}</td>
                    <td className="mono" style={{ fontSize: 13 }}>{fmtFull(lease.monthly_rent)}/mo</td>
                    <td>
                      <span className="mono" style={{ fontSize: 12 }}>{lease.start_date}</span>
                      <span className="muted"> → </span>
                      <span className="mono" style={{ fontSize: 12 }}>{lease.end_date}</span>
                      {isExpiringSoon && <span style={{ marginLeft: 8 }}><Pill tone="warn">{days}d left</Pill></span>}
                      {isExpired && <span style={{ marginLeft: 8 }}><Pill tone="bad">Past end</Pill></span>}
                    </td>
                    <td><Pill tone={statusTone}>{lease.status}</Pill></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
