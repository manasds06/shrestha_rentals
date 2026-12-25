import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/auth";
import RentActions from "./rent-actions";
import { getMyUnits } from "@/lib/my-units";
import { formatDay, formatMonth, todayInOntario } from "@/lib/dates";
import { emailConfigured } from "@/lib/email";
import { amountBeforeLastPayment, amountOwing, isOverdue, paymentState, summarizePayments, type PaymentState } from "@/lib/rent";
import UndoButton from "./undo-button";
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
  const today = todayInOntario();
  const monthLabel = formatMonth(today).toUpperCase();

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

    const { data: rows } = await supabase
      .from("rent_payments")
      .select("*")
      .in("lease_id", leaseIds)
      .order("due_date", { ascending: false });

    const myUnits = await getMyUnits(supabase);
    const payments = (rows || []).map((row) => {
      const unit = myUnits.find((u) => u.lease_id === row.lease_id);
      return { ...row, leases: unit ? { units: { unit_name: unit.unit_name, properties: { address: unit.address } } } : null };
    });
    return (
      <div className="page">
        <div className="page-head">
          <h1 className="page-title">Your <em>payments</em>.</h1>
          <p className="page-sub">
            After paying via e-Transfer, click <strong>Mark paid</strong> to notify your landlord.
          </p>
        </div>
        <RentTable payments={payments} isAdmin={false} activeFilter={activeFilter} leaseFilter={leaseFilter} today={today} />
      </div>
    );
  }

  let query = supabase
    .from("rent_payments")
    .select("*, leases(tenant_id, units(unit_name, properties(address)), users(full_name))")
    .order("due_date", { ascending: false });

  if (leaseFilter) query = query.eq("lease_id", leaseFilter);

  const { data: payments } = await query;

  const allPayments = payments || [];
  const stats = summarizePayments(allPayments, today);
  const confirmedPct = stats.expected > 0 ? Math.round((stats.confirmed / stats.expected) * 100) : 0;

  const filterCounts: Record<string, number> = { all: allPayments.length };
  for (const p of allPayments) {
    const state = paymentState(p, today);
    filterCounts[state] = (filterCounts[state] || 0) + 1;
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
          <GenerateCycleButton />
        </div>
      </div>

      <div className="grid g-4" style={{ marginBottom: 24 }}>
        <Stat card label="Expected" value={fmt(stats.expected)} foot={`${stats.totalCount} payments`} />
        <Stat card label="Confirmed" value={fmt(stats.confirmed)} delta={confirmedPct > 0 ? { dir: "up", text: `${confirmedPct}% collected` } : undefined} foot={`${stats.paidCount} of ${stats.totalCount} paid`} />
        <Stat card label="Awaiting" value={fmt(stats.awaiting)} foot={`${stats.awaitingCount} marked by tenant`} />
        <Stat card label="Overdue" value={fmt(stats.overdue)} delta={stats.overdueCount > 0 ? { dir: "down", text: "Needs follow-up" } : undefined} foot={`${stats.overdueCount} payment${stats.overdueCount !== 1 ? "s" : ""}, all months`} />
      </div>

      <RentTable payments={allPayments} isAdmin={true} activeFilter={activeFilter} leaseFilter={leaseFilter} today={today} filterCounts={filterCounts} />
    </div>
  );
}

const STATE_LABELS: Record<PaymentState, { label: string; tone: "ok" | "warn" | "bad" | "default" }> = {
  paid: { label: "Paid", tone: "ok" },
  awaiting: { label: "Awaiting confirm", tone: "warn" },
  partial: { label: "Partial", tone: "warn" },
  late: { label: "Overdue", tone: "bad" },
  pending: { label: "Pending", tone: "default" },
};

function RentTable({
  payments: allPayments,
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
  const payments = allPayments.filter((p) => activeFilter === "all" || paymentState(p, today) === activeFilter);
  return (
    <>
      <div className="tabs">
        {FILTERS.map((f) => {
          const href =
            f.key === "all"
              ? `/dashboard/rent${leaseFilter ? `?lease=${leaseFilter}` : ""}`
              : `/dashboard/rent?filter=${f.key}${leaseFilter ? `&lease=${leaseFilter}` : ""}`;
          const count = filterCounts && (filterCounts[f.key] || 0);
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
          <table className="tbl tbl-stack">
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

                const state = paymentState(payment, today);
                const owing = amountOwing(payment);
                const before = isAdmin ? amountBeforeLastPayment(payment) : null;

                return (
                  <tr key={payment.id} className={state === "late" ? "row-bad" : ""}>
                    {isAdmin && (
                      <td style={{ fontWeight: 500 }}>{leaseData?.users?.full_name || "—"}</td>
                    )}
                    <td className="muted">
                      {leaseData?.units?.unit_name || "—"}
                      {leaseData?.units?.properties && `, ${leaseData.units.properties.address}`}
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {formatDay(payment.due_date)}
                    </td>
                    <td>
                      <span className="mono" style={{ fontWeight: 500 }}>{fmtFull(payment.amount_due)}</span>
                      {state !== "paid" && payment.amount_paid > 0 && (
                        <div className="mono muted" style={{ fontSize: 11 }}>{fmtFull(payment.amount_paid)} received, {fmtFull(owing)} owing</div>
                      )}
                    </td>
                    <td><Pill tone={STATE_LABELS[state].tone}>{STATE_LABELS[state].label}</Pill></td>
                    <td style={{ textAlign: "right" }}>
                      {!isAdmin && state === "paid" && <span className="muted" style={{ fontSize: 12 }}>—</span>}
                      {isAdmin && state !== "paid" && (
                        <RentActions
                          paymentId={payment.id}
                          awaiting={state === "awaiting"}
                          owing={owing}
                          reminder={isOverdue(payment, today) ? {
                            tenant: leaseData?.users?.full_name || "the tenant",
                            configured: emailConfigured(),
                            sentToday: payment.reminded_on === today,
                          } : undefined}
                        />
                      )}
                      {before !== null && <UndoButton paymentId={payment.id} before={before} />}
                      {isAdmin && isOverdue(payment, today) && payment.reminded_on && (
                        <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>Last reminded {formatDay(payment.reminded_on)}</div>
                      )}
                      {!isAdmin && state === "awaiting" && <span className="muted" style={{ fontSize: 12 }}>Waiting for landlord</span>}
                      {!isAdmin && (state === "pending" || state === "late" || state === "partial") && (
                        <MarkPaidButton paymentId={payment.id} />
                      )}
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
