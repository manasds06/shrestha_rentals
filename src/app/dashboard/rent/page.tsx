import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/auth";
import ConfirmButton from "./confirm-button";
import MarkPaidButton from "./mark-paid-button";
import GenerateCycleButton from "./generate-cycle-button";
import Pill from "@/components/ui/Pill";
import Stat from "@/components/ui/Stat";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "awaiting", label: "Awaiting" },
  { key: "partial", label: "Partial" },
  { key: "late", label: "Overdue" },
  { key: "paid", label: "Paid" },
] as const;

const fmt = (v: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v);

const fmtFull = (v: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(v);

export default async function RentPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; lease?: string }>;
}) {
  const { user, profile } = await requireAuth();
  const isAdmin = profile?.role === "admin";
  const params = await searchParams;
  const activeFilter = params.filter || "all";
  const leaseFilter = params.lease;
  const supabase = await createClient();
  const now = new Date();
  const today = now.toISOString().split("T")[0];
  const monthLabel = now.toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase();

  if (!isAdmin) {
    const { data: tenantLeases } = await supabase
      .from("leases")
      .select("id")
      .eq("tenant_id", user.id);
    const leaseIds = (tenantLeases || []).map((l) => l.id);
    if (leaseIds.length === 0) {
      return (
        <div className="page">
          <div className="page-head">
            <h1 className="page-title">Your <em>payments</em>.</h1>
          </div>
          <div className="card" style={{ textAlign: "center", padding: 40 }}>
            <p className="muted">No rent payments found.</p>
          </div>
        </div>
      );
    }

    let query = supabase
      .from("rent_payments")
      .select("*, leases(tenant_id, units(unit_name, properties(address)), users(full_name))")
      .in("lease_id", leaseIds)
      .order("due_date", { ascending: false });

    if (activeFilter === "pending") query = query.eq("status", "pending");
    else if (activeFilter === "paid") query = query.eq("status", "paid");
    else if (activeFilter === "late") query = query.eq("status", "late");
    else if (activeFilter === "partial") query = query.eq("status", "partial");
    else if (activeFilter === "awaiting") query = query.eq("tenant_marked_paid", true).eq("admin_confirmed", false);

    const { data: payments } = await query;
    return (
      <div className="page">
        <div className="page-head">
          <h1 className="page-title">Your <em>payments</em>.</h1>
          <p className="page-sub">
            After paying via e-Transfer, click <strong>Mark paid</strong> to notify your landlord.
          </p>
        </div>
        <RentTable payments={payments || []} isAdmin={false} activeFilter={activeFilter} leaseFilter={leaseFilter} today={today} />
      </div>
    );
  }

  let query = supabase
    .from("rent_payments")
    .select("*, leases(tenant_id, units(unit_name, properties(address)), users(full_name))")
    .order("due_date", { ascending: false });

  if (leaseFilter) query = query.eq("lease_id", leaseFilter);
  if (activeFilter === "pending") query = query.eq("status", "pending");
  else if (activeFilter === "paid") query = query.eq("status", "paid");
  else if (activeFilter === "late") query = query.eq("status", "late");
  else if (activeFilter === "partial") query = query.eq("status", "partial");
  else if (activeFilter === "awaiting") query = query.eq("tenant_marked_paid", true).eq("admin_confirmed", false);

  const { data: payments } = await query;

  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const monthEnd = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}-01`;

  const { data: monthPayments } = await supabase
    .from("rent_payments")
    .select("amount_due, amount_paid, status, tenant_marked_paid, admin_confirmed, due_date")
    .gte("due_date", monthStart)
    .lt("due_date", monthEnd);

  let stats = { expected: 0, confirmed: 0, awaiting: 0, overdue: 0, paidCount: 0, totalCount: 0, awaitingCount: 0, overdueCount: 0 };
  if (monthPayments) {
    stats.totalCount = monthPayments.length;
    for (const p of monthPayments) {
      stats.expected += Number(p.amount_due);
      if (p.status === "paid" && p.admin_confirmed) { stats.confirmed += Number(p.amount_paid); stats.paidCount++; }
      if (p.tenant_marked_paid && !p.admin_confirmed) { stats.awaiting += Number(p.amount_due); stats.awaitingCount++; }
      if (p.status === "pending" && !p.tenant_marked_paid && p.due_date < today) { stats.overdue += Number(p.amount_due); stats.overdueCount++; }
    }
  }
  const confirmedPct = stats.expected > 0 ? Math.round((stats.confirmed / stats.expected) * 100) : 0;

  const filterCounts: Record<string, number> = { all: 0, pending: 0, awaiting: 0, partial: 0, late: 0, paid: 0 };
  const allPayments = payments || [];
  for (const p of allPayments) {
    filterCounts.all++;
    if (p.status === "paid") filterCounts.paid++;
    else if (p.status === "partial") filterCounts.partial++;
    else if (p.tenant_marked_paid && !p.admin_confirmed) filterCounts.awaiting++;
    else if (p.status === "pending" && !p.tenant_marked_paid && p.due_date < today) filterCounts.late++;
    else if (p.status === "pending") filterCounts.pending++;
  }

  return (
    <div className="page">
      <div className="page-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
        <div>
          <p className="page-eyebrow">Cycle · {monthLabel}</p>
          <h1 className="page-title">Rent <em>collection</em>.</h1>
          <p className="page-sub">{fmt(stats.confirmed)} confirmed of {fmt(stats.expected)} expected this month.</p>
        </div>
        <div className="page-head-actions">
          <button className="btn">Export CSV</button>
          <GenerateCycleButton />
        </div>
      </div>

      <div className="grid g-4" style={{ marginBottom: 24 }}>
        <Stat card label="Expected" value={fmt(stats.expected)} foot={`${stats.totalCount} payments`} />
        <Stat card label="Confirmed" value={fmt(stats.confirmed)} delta={confirmedPct > 0 ? { dir: "up", text: `${confirmedPct}% collected` } : undefined} foot={`${stats.paidCount} of ${stats.totalCount} paid`} />
        <Stat card label="Awaiting" value={fmt(stats.awaiting)} foot={`${stats.awaitingCount} marked by tenant`} />
        <Stat card label="Overdue" value={fmt(stats.overdue)} delta={stats.overdueCount > 0 ? { dir: "down", text: "Send reminder" } : undefined} foot={`${stats.overdueCount} tenant${stats.overdueCount !== 1 ? "s" : ""}`} />
      </div>

      <RentTable payments={allPayments} isAdmin={true} activeFilter={activeFilter} leaseFilter={leaseFilter} today={today} filterCounts={filterCounts} />
    </div>
  );
}

function RentTable({
  payments,
  isAdmin,
  activeFilter,
  leaseFilter,
  today,
  filterCounts,
}: {
  payments: any[];
  isAdmin: boolean;
  activeFilter: string;
  leaseFilter?: string;
  today: string;
  filterCounts?: Record<string, number>;
}) {
  return (
    <>
      <div className="tabs">
        {FILTERS.map((f) => {
          const href =
            f.key === "all"
              ? `/dashboard/rent${leaseFilter ? `?lease=${leaseFilter}` : ""}`
              : `/dashboard/rent?filter=${f.key}${leaseFilter ? `&lease=${leaseFilter}` : ""}`;
          const count = filterCounts?.[f.key];
          return (
            <Link key={f.key} href={href} className={`tab${activeFilter === f.key ? " active" : ""}`}>
              {f.label}
              {count !== undefined && <span className="count">{count}</span>}
            </Link>
          );
        })}
      </div>

      {payments.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">No payments match this filter.</p>
        </div>
      ) : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                {isAdmin && <th>Tenant</th>}
                <th>Unit</th>
                <th>Due</th>
                <th>Amount</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment: any) => {
                const leaseData = payment.leases as unknown as {
                  tenant_id: string;
                  units: { unit_name: string; properties: { address: string } | null } | null;
                  users: { full_name: string } | null;
                } | null;

                const isOverdue = payment.status === "pending" && !payment.tenant_marked_paid && payment.due_date < today;
                const awaitingConfirm = payment.tenant_marked_paid && !payment.admin_confirmed;
                const isPaid = payment.status === "paid" && payment.admin_confirmed;
                const isPartial = payment.status === "partial";

                let statusTone: "ok" | "warn" | "bad" | "default" = "default";
                let statusLabel = payment.status;
                if (isPaid) { statusTone = "ok"; statusLabel = "Paid"; }
                else if (awaitingConfirm) { statusTone = "warn"; statusLabel = "Awaiting confirm"; }
                else if (isPartial) { statusTone = "warn"; statusLabel = "Partial"; }
                else if (isOverdue) { statusTone = "bad"; statusLabel = "Overdue"; }
                else { statusLabel = "Pending"; }

                return (
                  <tr key={payment.id} className={isOverdue ? "row-bad" : ""}>
                    {isAdmin && (
                      <td style={{ fontWeight: 500 }}>{leaseData?.users?.full_name || "—"}</td>
                    )}
                    <td className="muted">
                      {leaseData?.units?.unit_name || "—"}
                      {leaseData?.units?.properties && `, ${leaseData.units.properties.address}`}
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {new Date(payment.due_date).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                    </td>
                    <td>
                      <span className="mono" style={{ fontWeight: 500 }}>{fmtFull(payment.amount_due)}</span>
                      {isPartial && payment.amount_paid > 0 && (
                        <div className="mono muted" style={{ fontSize: 11 }}>{fmtFull(payment.amount_paid)} received</div>
                      )}
                    </td>
                    <td><Pill tone={statusTone}>{statusLabel}</Pill></td>
                    <td style={{ textAlign: "right" }}>
                      {isAdmin && awaitingConfirm && <ConfirmButton paymentId={payment.id} />}
                      {isAdmin && !awaitingConfirm && !isPaid && (payment.status === "pending" || isPartial) && (
                        <span className="muted" style={{ fontSize: 12 }}>—</span>
                      )}
                      {isAdmin && isPaid && <span className="muted" style={{ fontSize: 12 }}>—</span>}
                      {isAdmin && isOverdue && (
                        // TODO: Resend email integration
                        <button className="btn btn-ghost" style={{ padding: "5px 14px", fontSize: 12 }} disabled>Remind</button>
                      )}
                      {!isAdmin && payment.status === "pending" && !payment.tenant_marked_paid && (
                        <MarkPaidButton paymentId={payment.id} />
                      )}
                      {!isAdmin && (isPaid || awaitingConfirm) && <span className="muted" style={{ fontSize: 12 }}>—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
