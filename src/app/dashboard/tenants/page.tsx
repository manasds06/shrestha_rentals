import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import Pill from "@/components/ui/Pill";

export default async function TenantsPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: tenants } = await supabase
    .from("users")
    .select("*")
    .eq("role", "tenant")
    .order("created_at", { ascending: false });

  const tenantsWithAssignment = await Promise.all(
    (tenants || []).map(async (tenant) => {
      const { data: lease } = await supabase
        .from("leases")
        .select("*, units(unit_name, property_id, properties(address))")
        .eq("tenant_id", tenant.id)
        .eq("status", "active")
        .single();

      return { ...tenant, activeLease: lease };
    })
  );

  return (
    <div className="page">
      <div className="page-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
        <div>
          <p className="page-eyebrow">{tenantsWithAssignment.length} tenants</p>
          <h1 className="page-title">The <em>tenants</em>.</h1>
        </div>
        <div className="page-head-actions">
          <Link href="/dashboard/tenants/invite" className="btn btn-primary">Invite tenant</Link>
        </div>
      </div>

      {tenantsWithAssignment.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">No tenants yet. Invite your first tenant to get started.</p>
        </div>
      ) : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Assignment</th>
              </tr>
            </thead>
            <tbody>
              {tenantsWithAssignment.map((tenant) => {
                const lease = tenant.activeLease;
                const unit = lease?.units as
                  | { unit_name: string; property_id: string; properties: { address: string } | null }
                  | undefined;

                return (
                  <tr key={tenant.id}>
                    <td>
                      <Link href={`/dashboard/tenants/${tenant.id}`} style={{ fontWeight: 500, color: "var(--ink)", textDecoration: "none" }}>
                        {tenant.full_name || "—"}
                      </Link>
                    </td>
                    <td className="muted">{tenant.email}</td>
                    <td className="muted">{tenant.phone || "—"}</td>
                    <td>
                      {unit ? (
                        <span>{unit.unit_name} · {unit.properties?.address}</span>
                      ) : (
                        <Pill tone="warn">Unassigned</Pill>
                      )}
                    </td>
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
