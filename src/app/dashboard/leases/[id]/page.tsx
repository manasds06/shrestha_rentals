import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import TerminateLeaseButton from "./terminate-button";
import GeneratePaymentsButton from "./generate-payments-button";
import Pill from "@/components/ui/Pill";
import Stat from "@/components/ui/Stat";

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

const fmtFull = (v: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(v);

export default async function LeaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: lease } = await supabase
    .from("leases")
    .select("*, users(id, full_name, email, phone), units(id, unit_name, property_id, properties(address, city))")
    .eq("id", id)
    .single();

  if (!lease) notFound();

  const tenant = lease.users as unknown as { id: string; full_name: string; email: string; phone: string | null } | null;
  const unit = lease.units as unknown as { id: string; unit_name: string; property_id: string; properties: { address: string; city: string } | null } | null;
  const days = daysUntil(lease.end_date);
  const isActive = lease.status === "active";
  const isExpiringSoon = isActive && days >= 0 && days <= 60;

  const { data: payments } = await supabase
    .from("rent_payments")
    .select("*")
    .eq("lease_id", id)
    .order("due_date", { ascending: true });

  const hasPayments = payments && payments.length > 0;
  const paidCount = (payments || []).filter((p: { status: string }) => p.status === "paid").length;
  const pendingCount = (payments || []).filter((p: { status: string }) => p.status === "pending").length;
  const awaitingCount = (payments || []).filter((p: { tenant_marked_paid: boolean; admin_confirmed: boolean }) => p.tenant_marked_paid && !p.admin_confirmed).length;

  return (
    <div className="page">
      <div className="page-head">
        <Link href="/dashboard/leases" className="muted" style={{ fontSize: 13, textDecoration: "none" }}>← Back to leases</Link>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: 20 }}>
          <div>
            <h2 className="serif" style={{ fontSize: 24, marginBottom: 2 }}>
              Lease — {tenant?.full_name || "Unknown tenant"}
            </h2>
            <p className="muted" style={{ fontSize: 13 }}>
              {unit?.unit_name} at {unit?.properties?.address}, {unit?.properties?.city}
            </p>
            {isExpiringSoon && (
              <div style={{ marginTop: 8 }}><Pill tone="warn">Expiring in {days} days</Pill></div>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {isActive && (
              <>
                <Link href={`/dashboard/leases/${id}/edit`} className="btn btn-ghost">Edit</Link>
                <TerminateLeaseButton leaseId={id} />
              </>
            )}
          </div>
        </div>

        <div className="grid g-4" style={{ fontSize: 13 }}>
          <div>
            <span className="muted">Status</span>
            <p style={{ marginTop: 4 }}><Pill tone={isActive ? "ok" : "default"}>{lease.status}</Pill></p>
          </div>
          <div>
            <span className="muted">Monthly rent</span>
            <p style={{ fontWeight: 600, fontSize: 18, marginTop: 4 }}>{fmtFull(lease.monthly_rent)}</p>
          </div>
          <div>
            <span className="muted">Deposit</span>
            <p style={{ fontWeight: 500, marginTop: 4 }}>{fmtFull(lease.deposit_amount)}</p>
          </div>
          <div>
            <span className="muted">{isActive ? "Days remaining" : "End date"}</span>
            <p style={{ fontWeight: 500, marginTop: 4 }}>{isActive ? `${days} days` : lease.end_date}</p>
          </div>
          <div>
            <span className="muted">Start date</span>
            <p className="mono" style={{ fontSize: 12, marginTop: 4 }}>{lease.start_date}</p>
          </div>
          <div>
            <span className="muted">End date</span>
            <p className="mono" style={{ fontSize: 12, marginTop: 4 }}>{lease.end_date}</p>
          </div>
        </div>
      </div>

      {/* Payments */}
      <div className="section">
        <div className="section-head">
          <h3 className="section-title">Rent payments</h3>
          {isActive && !hasPayments && <GeneratePaymentsButton leaseId={id} />}
          {hasPayments && <Link href={`/dashboard/rent?lease=${id}`} className="section-link">View all →</Link>}
        </div>
        {hasPayments ? (
          <div className="grid g-4">
            <Stat card label="Total" value={String((payments || []).length)} />
            <Stat card label="Paid" value={String(paidCount)} />
            <Stat card label="Pending" value={String(pendingCount)} />
            <Stat card label="Awaiting confirm" value={String(awaitingCount)} />
          </div>
        ) : (
          <div className="card" style={{ textAlign: "center", padding: 40 }}>
            <p className="muted">No payment records yet. Generate a payment schedule to start tracking rent.</p>
          </div>
        )}
      </div>

      {/* Tenant + Unit info */}
      <div className="grid g-2">
        <div className="card">
          <h3 className="upper" style={{ marginBottom: 16 }}>Tenant</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
            <div>
              <span className="muted">Name</span>
              <p style={{ fontWeight: 500 }}>
                <Link href={`/dashboard/tenants/${tenant?.id}`} style={{ color: "var(--ink)", textDecoration: "none" }}>
                  {tenant?.full_name || "—"}
                </Link>
              </p>
            </div>
            <div>
              <span className="muted">Email</span>
              <p style={{ fontWeight: 500 }}>{tenant?.email || "—"}</p>
            </div>
            <div>
              <span className="muted">Phone</span>
              <p style={{ fontWeight: 500 }}>{tenant?.phone || "—"}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="upper" style={{ marginBottom: 16 }}>Unit</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
            <div>
              <span className="muted">Unit</span>
              <p style={{ fontWeight: 500 }}>{unit?.unit_name || "—"}</p>
            </div>
            <div>
              <span className="muted">Property</span>
              <p style={{ fontWeight: 500 }}>
                <Link href={`/dashboard/properties/${unit?.property_id}`} style={{ color: "var(--ink)", textDecoration: "none" }}>
                  {unit?.properties?.address}, {unit?.properties?.city}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
