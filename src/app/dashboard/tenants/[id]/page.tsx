import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import Pill from "@/components/ui/Pill";
import { formatTimestampDay } from "@/lib/dates";

const fmtFull = (v: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(v);

export default async function TenantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: tenant } = await supabase
    .from("users")
    .select("*")
    .eq("id", id)
    .eq("role", "tenant")
    .single();

  if (!tenant) notFound();

  const { data: activeLease } = await supabase
    .from("leases")
    .select("*, units(unit_name, property_id, monthly_rent, properties(address, city))")
    .eq("tenant_id", id)
    .eq("status", "active")
    .single();

  const unit = activeLease?.units as
    | { unit_name: string; property_id: string; monthly_rent: number; properties: { address: string; city: string } | null }
    | undefined;

  return (
    <div className="page">
      <div className="page-head">
        <Link href="/dashboard/tenants" className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to tenants
        </Link>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h2 className="serif" style={{ fontSize: 24, marginBottom: 2 }}>
          {tenant.full_name || "Unnamed tenant"}
        </h2>
        <p className="muted" style={{ fontSize: 13, marginBottom: 20 }}>{tenant.email}</p>

        <div className="grid g-3" style={{ fontSize: 13 }}>
          <div>
            <span className="muted">Phone</span>
            <p style={{ fontWeight: 500 }}>{tenant.phone || "—"}</p>
          </div>
          <div>
            <span className="muted">Role</span>
            <p><Pill>{tenant.role}</Pill></p>
          </div>
          <div>
            <span className="muted">Joined</span>
            <p style={{ fontWeight: 500 }}>{formatTimestampDay(tenant.created_at)}</p>
          </div>
        </div>
      </div>

      <div className="section-head">
        <h3 className="section-title">Current assignment</h3>
        {!activeLease && (
          <Link href={`/dashboard/tenants/${id}/assign`} className="btn btn-primary">
            Assign to unit
          </Link>
        )}
      </div>

      {activeLease && unit ? (
        <div className="card">
          <div className="grid g-4" style={{ fontSize: 13 }}>
            <div>
              <span className="muted">Property</span>
              <p style={{ fontWeight: 500 }}>
                <Link href={`/dashboard/properties/${unit.property_id}`} style={{ color: "var(--ink)", textDecoration: "none" }}>
                  {unit.properties?.address}, {unit.properties?.city}
                </Link>
              </p>
            </div>
            <div>
              <span className="muted">Unit</span>
              <p style={{ fontWeight: 500 }}>{unit.unit_name}</p>
            </div>
            <div>
              <span className="muted">Monthly rent</span>
              <p style={{ fontWeight: 500 }}>{fmtFull(activeLease.monthly_rent)}</p>
            </div>
            <div>
              <span className="muted">Deposit</span>
              <p style={{ fontWeight: 500 }}>{fmtFull(activeLease.deposit_amount)}</p>
            </div>
            <div>
              <span className="muted">Lease start</span>
              <p className="mono" style={{ fontSize: 12 }}>{activeLease.start_date}</p>
            </div>
            <div>
              <span className="muted">Lease end</span>
              <p className="mono" style={{ fontSize: 12 }}>{activeLease.end_date}</p>
            </div>
            <div>
              <span className="muted">Status</span>
              <p><Pill tone="ok">{activeLease.status}</Pill></p>
            </div>
          </div>
        </div>
      ) : (
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">This tenant is not assigned to any unit.</p>
        </div>
      )}
    </div>
  );
}
