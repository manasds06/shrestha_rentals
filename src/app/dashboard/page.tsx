import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import Pill from "@/components/ui/Pill";
import Stat from "@/components/ui/Stat";
import StackedBar from "@/components/ui/StackedBar";
import CategoryBars from "@/components/ui/CategoryBars";

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

const fmt = (v: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v);

const fmtFull = (v: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(v);

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

async function AdminDashboard({ firstName }: { firstName: string }) {
  const supabase = await createClient();
  const now = new Date();
  const today = now.toISOString().split("T")[0];

  const dateLabel = now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }).toUpperCase()
    + " · " + now.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();

  const sixtyDaysFromNow = new Date();
  sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60);

  const quarterEnd = new Date(now.getFullYear(), Math.ceil((now.getMonth() + 1) / 3) * 3, 0);

  let expiringLeases: { id: string; end_date: string; days_left: number; tenant_name: string; unit_name: string; property_address: string }[] = [];
  let rentStats = { expected: 0, confirmed: 0, awaitingConfirm: 0, overdue: 0, paidCount: 0, totalCount: 0, awaitingCount: 0, overdueCount: 0 };
  let portfolioStats = { totalValue: 0, totalDebt: 0, totalEquity: 0 };
  let landlordUtilityCost = 0;
  let tenantUtilityCost = 0;
  let activeMaintenanceCount = 0;
  let expensesByCategory: Record<string, number> = {};
  let unreadMessageCount = 0;
  let totalUnits = 0;
  let occupiedUnits = 0;
  let leasesRenewingQuarter = 0;

  const { data: leases } = await supabase
    .from("leases")
    .select("id, end_date, users(full_name), units(unit_name, properties(address))")
    .eq("status", "active")
    .lte("end_date", sixtyDaysFromNow.toISOString().split("T")[0])
    .gte("end_date", today)
    .order("end_date", { ascending: true });

  expiringLeases = (leases || []).map((lease) => {
    const tenantData = lease.users as unknown as { full_name: string } | null;
    const unitData = lease.units as unknown as { unit_name: string; properties: { address: string } | null } | null;
    return {
      id: lease.id,
      end_date: lease.end_date,
      days_left: daysUntil(lease.end_date),
      tenant_name: tenantData?.full_name || "Unknown",
      unit_name: unitData?.unit_name || "Unknown",
      property_address: unitData?.properties?.address || "Unknown",
    };
  });

  const { count: quarterLeaseCount } = await supabase
    .from("leases")
    .select("*", { count: "exact", head: true })
    .eq("status", "active")
    .lte("end_date", quarterEnd.toISOString().split("T")[0])
    .gte("end_date", today);
  leasesRenewingQuarter = quarterLeaseCount || 0;

  const { data: properties } = await supabase
    .from("properties")
    .select("purchase_price, mortgage_balance");

  if (properties) {
    for (const p of properties) {
      portfolioStats.totalValue += Number(p.purchase_price);
      portfolioStats.totalDebt += Number(p.mortgage_balance);
    }
    portfolioStats.totalEquity = portfolioStats.totalValue - portfolioStats.totalDebt;
  }

  const { data: allUnits } = await supabase.from("units").select("status");
  if (allUnits) {
    totalUnits = allUnits.length;
    occupiedUnits = allUnits.filter((u) => u.status === "occupied").length;
  }

  const { data: landlordUtilities } = await supabase.from("utilities").select("monthly_amount").eq("paid_by", "landlord");
  if (landlordUtilities) for (const u of landlordUtilities) landlordUtilityCost += Number(u.monthly_amount);

  const { data: tenantUtilities } = await supabase.from("utilities").select("monthly_amount").eq("paid_by", "tenant");
  if (tenantUtilities) for (const u of tenantUtilities) tenantUtilityCost += Number(u.monthly_amount);

  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const monthEnd = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}-01`;

  const { data: monthPayments } = await supabase
    .from("rent_payments")
    .select("amount_due, amount_paid, status, tenant_marked_paid, admin_confirmed, due_date")
    .gte("due_date", monthStart)
    .lt("due_date", monthEnd);

  if (monthPayments) {
    rentStats.totalCount = monthPayments.length;
    for (const p of monthPayments) {
      rentStats.expected += Number(p.amount_due);
      if (p.status === "paid" && p.admin_confirmed) {
        rentStats.confirmed += Number(p.amount_paid);
        rentStats.paidCount++;
      }
      if (p.tenant_marked_paid && !p.admin_confirmed) {
        rentStats.awaitingConfirm += Number(p.amount_due);
        rentStats.awaitingCount++;
      }
      if (p.status === "pending" && !p.tenant_marked_paid && p.due_date < today) {
        rentStats.overdue += Number(p.amount_due);
        rentStats.overdueCount++;
      }
    }
  }

  const { count: maintenanceCount } = await supabase
    .from("maintenance_requests")
    .select("*", { count: "exact", head: true })
    .in("status", ["open", "in_progress"]);
  activeMaintenanceCount = maintenanceCount || 0;

  const { data: recentMaintenance } = await supabase
    .from("maintenance_requests")
    .select("id, title, priority, created_at, units(unit_name, properties(address))")
    .in("status", ["open", "in_progress"])
    .order("created_at", { ascending: false })
    .limit(3);

  const yearStart = `${now.getFullYear()}-01-01`;
  const { data: yearExpenses } = await supabase
    .from("expenses")
    .select("category, amount")
    .gte("expense_date", yearStart);

  if (yearExpenses) {
    for (const e of yearExpenses) {
      const cat = e.category as string;
      expensesByCategory[cat] = (expensesByCategory[cat] || 0) + Number(e.amount);
    }
  }

  const { data: adminUser } = await supabase.from("users").select("id").eq("role", "admin").limit(1).single();
  let recentMessages: { id: string; content: string; created_at: string; sender_name: string }[] = [];

  if (adminUser) {
    const { count: msgCount } = await supabase
      .from("messages")
      .select("*", { count: "exact", head: true })
      .eq("recipient_id", adminUser.id)
      .eq("read", false);
    unreadMessageCount = msgCount || 0;

    const { data: msgs } = await supabase
      .from("messages")
      .select("id, content, created_at, users!messages_sender_id_fkey(full_name)")
      .eq("recipient_id", adminUser.id)
      .eq("read", false)
      .order("created_at", { ascending: false })
      .limit(3);

    recentMessages = (msgs || []).map((m) => {
      const sender = m.users as unknown as { full_name: string } | null;
      return {
        id: m.id,
        content: m.content,
        created_at: m.created_at,
        sender_name: sender?.full_name || "Unknown",
      };
    });
  }

  const monthLabel = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const unitsPaying = rentStats.paidCount;
  const occupancyPct = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;
  const confirmedPct = rentStats.expected > 0 ? Math.round((rentStats.confirmed / rentStats.expected) * 100) : 0;

  const expensesTotal = Object.values(expensesByCategory).reduce((a, b) => a + b, 0);
  const categoryLabels: Record<string, string> = {
    property_tax: "Property tax",
    insurance: "Insurance",
    repair: "Repairs",
    utility: "Utilities",
    cleaning: "Cleaning",
    other: "Other",
  };
  const categoryItems = Object.entries(expensesByCategory)
    .sort(([, a], [, b]) => b - a)
    .map(([cat, total]) => ({
      label: categoryLabels[cat] || cat,
      value: total,
      tone: "ink" as const,
    }));

  const totalUtilities = landlordUtilityCost + tenantUtilityCost;
  const coveragePct = totalUtilities > 0 ? Math.round((tenantUtilityCost / totalUtilities) * 100) : 0;

  return (
    <div className="page">
      <div className="page-head">
        <p className="page-eyebrow">{dateLabel}</p>
        <h1 className="page-title" style={{ fontSize: 44 }}>
          {greeting()}, <em>{firstName}</em>.
        </h1>
        <p className="page-sub">
          {unitsPaying} of {rentStats.totalCount} units paying · {leasesRenewingQuarter} leases renewing this quarter · {activeMaintenanceCount} active maintenance tickets
        </p>
      </div>

      {/* Portfolio Hero */}
      <div className="hero">
        <div className="hero-meta">
          Portfolio · {properties?.length || 0} properties · {totalUnits} units
        </div>
        <div className="hero-row">
          <div className="hero-stat">
            <div className="stat-label">Total Value</div>
            <div className="stat-value">{fmt(portfolioStats.totalValue)}</div>
          </div>
          <div className="hero-stat">
            <div className="stat-label">Mortgage</div>
            <div className="stat-value">{fmt(portfolioStats.totalDebt)}</div>
          </div>
          <div className="hero-stat">
            <div className="stat-label">Equity</div>
            <div className="stat-value">{fmt(portfolioStats.totalEquity)}</div>
          </div>
          <div className="hero-stat">
            <div className="stat-label">Occupancy</div>
            <div className="stat-value">{occupancyPct}%</div>
            <div className="stat-delta">{occupiedUnits} of {totalUnits} units</div>
          </div>
        </div>
      </div>

      {/* Rent Section */}
      <div className="section">
        <div className="section-head">
          <h2 className="section-title">Rent · {monthLabel}</h2>
          <Link href="/dashboard/rent" className="section-link">View Payments →</Link>
        </div>
        <div className="grid g-4" style={{ marginBottom: 20 }}>
          <Stat card label="Expected" value={fmt(rentStats.expected)} foot={`${rentStats.totalCount} active leases`} />
          <Stat card label="Confirmed" value={fmt(rentStats.confirmed)} delta={confirmedPct > 0 ? { dir: "up", text: `${confirmedPct}% collected` } : undefined} foot={`${rentStats.paidCount} of ${rentStats.totalCount} paid`} />
          <Stat card label="Awaiting Confirm" value={fmt(rentStats.awaitingConfirm)} foot={`${rentStats.awaitingCount} tenants marked paid`} />
          <Stat card label="Overdue" value={fmt(rentStats.overdue)} delta={rentStats.overdueCount > 0 ? { dir: "down", text: "Needs follow-up" } : undefined} foot={`${rentStats.overdueCount} tenant${rentStats.overdueCount !== 1 ? "s" : ""}`} />
        </div>
        <div className="card" style={{ marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span className="upper">Collection progress</span>
            <span className="mono" style={{ fontSize: 13 }}>
              {fmt(rentStats.confirmed)} <span className="muted">of {fmt(rentStats.expected)}</span>
            </span>
          </div>
          <StackedBar
            segments={[
              { tone: "ok", value: rentStats.confirmed, label: "Confirmed" },
              { tone: "warn", value: rentStats.awaitingConfirm, label: "Awaiting" },
              { tone: "bad", value: rentStats.overdue, label: "Overdue" },
            ]}
          />
          {rentStats.expected - rentStats.confirmed - rentStats.awaitingConfirm - rentStats.overdue > 0 && (
            <p className="muted" style={{ fontSize: 12, marginTop: 8, textAlign: "right" }}>
              {fmt(rentStats.expected - rentStats.confirmed - rentStats.awaitingConfirm - rentStats.overdue)} not yet due
            </p>
          )}
        </div>
      </div>

      {/* Two-Column: Renewals + Expenses */}
      <div className="grid g-2" style={{ marginBottom: 36 }}>
        <div>
          <div className="section-head">
            <h2 className="section-title">Renewals on the horizon</h2>
            <Link href="/dashboard/leases" className="section-link">All leases →</Link>
          </div>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Tenant</th>
                  <th>Unit</th>
                  <th>Ends</th>
                  <th style={{ textAlign: "right" }}>Days</th>
                </tr>
              </thead>
              <tbody>
                {expiringLeases.length === 0 ? (
                  <tr><td colSpan={4} className="muted" style={{ textAlign: "center" }}>No upcoming renewals</td></tr>
                ) : (
                  expiringLeases.map((lease) => (
                    <tr key={lease.id}>
                      <td>
                        <Link href={`/dashboard/leases/${lease.id}`} style={{ color: "var(--ink)", textDecoration: "none" }}>
                          {lease.tenant_name}
                        </Link>
                      </td>
                      <td className="muted">{lease.unit_name} · {lease.property_address}</td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {new Date(lease.end_date).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <Pill tone={lease.days_left <= 30 ? "warn" : "info"}>{lease.days_left} days</Pill>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="section-head">
            <h2 className="section-title">Expenses YTD</h2>
            <Link href="/dashboard/expenses" className="section-link">All →</Link>
          </div>
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
              <span className="muted" style={{ fontSize: 12 }}>{now.getFullYear()} to date</span>
              <span style={{ fontSize: 22, fontWeight: 600 }}>{fmt(expensesTotal)}</span>
            </div>
            {categoryItems.length > 0 ? (
              <CategoryBars items={categoryItems} />
            ) : (
              <p className="muted" style={{ fontSize: 13, textAlign: "center", padding: 16 }}>No expenses recorded</p>
            )}
          </div>
        </div>
      </div>

      {/* Three-Column Bottom */}
      <div className="grid g-3">
        {/* Maintenance Preview */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span className="upper">Maintenance</span>
            <Pill tone="info">{activeMaintenanceCount} open</Pill>
          </div>
          {(recentMaintenance || []).length === 0 ? (
            <p className="muted" style={{ fontSize: 13 }}>No active requests</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {(recentMaintenance || []).map((req) => {
                const unitData = req.units as unknown as { unit_name: string; properties: { address: string } | null } | null;
                const priorityTone = req.priority === "high" ? "bad" : req.priority === "medium" ? "warn" : "default";
                const elapsed = Math.floor((Date.now() - new Date(req.created_at).getTime()) / (1000 * 60 * 60 * 24));
                return (
                  <Link href={`/dashboard/maintenance/${req.id}`} key={req.id} style={{ textDecoration: "none", color: "var(--ink)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 13 }}>{req.title}</div>
                        <div className="muted" style={{ fontSize: 11 }}>
                          {unitData?.unit_name}, {unitData?.properties?.address} · opened {elapsed}d ago
                        </div>
                      </div>
                      <Pill tone={priorityTone}>{req.priority}</Pill>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Messages Preview */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span className="upper">Messages</span>
            <Pill tone="info">{unreadMessageCount} new</Pill>
          </div>
          {recentMessages.length === 0 ? (
            <p className="muted" style={{ fontSize: 13 }}>No unread messages</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {recentMessages.map((msg) => {
                const elapsed = Math.floor((Date.now() - new Date(msg.created_at).getTime()) / (1000 * 60 * 60));
                const timeLabel = elapsed < 1 ? "now" : elapsed < 24 ? `${elapsed}h` : `${Math.floor(elapsed / 24)}d`;
                return (
                  <Link href="/dashboard/messages" key={msg.id} style={{ textDecoration: "none", color: "var(--ink)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ fontWeight: 500, fontSize: 13 }}>{msg.sender_name}</span>
                      <span className="muted mono" style={{ fontSize: 11 }}>{timeLabel}</span>
                    </div>
                    <div className="muted" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {msg.content}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Utilities Card */}
        <div className="card card-ink">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span className="upper">Utilities</span>
            <span className="upper">monthly</span>
          </div>
          <div className="stat-value" style={{ fontSize: 28, marginBottom: 4 }}>{fmt(landlordUtilityCost)}</div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 20 }}>Landlord-covered</div>
          <div style={{ borderTop: "1px solid oklch(0.35 0.01 320)", paddingTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
              <span>Tenants pay</span>
              <span className="mono">{fmt(tenantUtilityCost)} / mo</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
              <span>Coverage</span>
              <span className="mono">{coveragePct}% pass-through</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

async function TenantDashboard({ userId, firstName }: { userId: string; firstName: string }) {
  const supabase = await createClient();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data: lease } = await supabase
    .from("leases")
    .select("*, units(unit_name, monthly_rent, properties(address, city))")
    .eq("tenant_id", userId)
    .eq("status", "active")
    .single();

  if (!lease) {
    return (
      <div className="page">
        <div className="page-head">
          <h1 className="page-title" style={{ fontSize: 44 }}>
            {greeting()}, <em>{firstName}</em>.
          </h1>
        </div>
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">
            You don&apos;t have an active lease. Contact your landlord for more information.
          </p>
        </div>
      </div>
    );
  }

  const unitData = lease.units as unknown as { unit_name: string; monthly_rent: number; properties: { address: string; city: string } | null } | null;
  const leaseEnd = new Date(lease.end_date);
  leaseEnd.setHours(0, 0, 0, 0);
  const daysLeft = Math.ceil((leaseEnd.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const { data: nextPayment } = await supabase
    .from("rent_payments")
    .select("due_date, amount_due, status, tenant_marked_paid")
    .eq("lease_id", lease.id)
    .in("status", ["pending", "partial"])
    .eq("tenant_marked_paid", false)
    .order("due_date", { ascending: true })
    .limit(1)
    .maybeSingle();

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title" style={{ fontSize: 44 }}>
          {greeting()}, <em>{firstName}</em>.
        </h1>
      </div>

      <div className="grid g-2" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Unit</div>
          <div className="stat-value" style={{ fontSize: 20 }}>{unitData?.unit_name || "—"}</div>
          <div className="stat-foot">
            {unitData?.properties?.address || "—"}
            {unitData?.properties?.city && `, ${unitData.properties.city}`}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Monthly Rent</div>
          <div className="stat-value">{fmtFull(Number(lease.monthly_rent))}</div>
        </div>
      </div>

      <div className="grid g-3" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Lease Start</div>
          <div style={{ fontWeight: 500, marginTop: 4 }}>{lease.start_date}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Lease End</div>
          <div style={{ fontWeight: 500, marginTop: 4 }}>{lease.end_date}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Days Until Expiry</div>
          <div className="stat-value" style={{ fontSize: 22 }}>
            {daysLeft > 0 ? daysLeft : "Expired"}
          </div>
          {daysLeft > 0 && daysLeft <= 60 && (
            <div className="stat-foot"><Pill tone="warn">Expiring soon</Pill></div>
          )}
        </div>
      </div>

      {nextPayment ? (
        <div className="section">
          <div className="section-head">
            <h2 className="section-title">Next payment due</h2>
          </div>
          <div className="card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <p className="muted" style={{ fontSize: 13 }}>Due {nextPayment.due_date}</p>
              <p style={{ fontSize: 24, fontWeight: 600, marginTop: 4 }}>
                {fmtFull(Number(nextPayment.amount_due))}
              </p>
            </div>
            <Link href="/dashboard/rent" className="btn">View all payments</Link>
          </div>
        </div>
      ) : (
        <div className="section">
          <div className="section-head">
            <h2 className="section-title">Next payment due</h2>
          </div>
          <div className="card">
            <p className="muted" style={{ fontSize: 13 }}>
              No upcoming payments. <Link href="/dashboard/rent" style={{ color: "var(--ink)", textDecoration: "underline" }}>View all payments</Link>
            </p>
          </div>
        </div>
      )}

      <div className="grid g-4">
        <Link href="/dashboard/rent" className="card" style={{ textDecoration: "none", color: "var(--ink)" }}>
          <div style={{ fontWeight: 500, marginBottom: 4 }}>Rent</div>
          <div className="muted" style={{ fontSize: 12 }}>View and mark payments</div>
        </Link>
        <Link href="/dashboard/unit" className="card" style={{ textDecoration: "none", color: "var(--ink)" }}>
          <div style={{ fontWeight: 500, marginBottom: 4 }}>My Unit</div>
          <div className="muted" style={{ fontSize: 12 }}>Details, utilities, lease</div>
        </Link>
        <Link href="/dashboard/maintenance" className="card" style={{ textDecoration: "none", color: "var(--ink)" }}>
          <div style={{ fontWeight: 500, marginBottom: 4 }}>Maintenance</div>
          <div className="muted" style={{ fontSize: 12 }}>Submit and track requests</div>
        </Link>
        <Link href="/dashboard/messages" className="card" style={{ textDecoration: "none", color: "var(--ink)" }}>
          <div style={{ fontWeight: 500, marginBottom: 4 }}>Messages</div>
          <div className="muted" style={{ fontSize: 12 }}>Message your landlord</div>
        </Link>
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const { user, profile } = await requireAuth();
  const isAdmin = profile?.role === "admin";
  const firstName = (profile?.full_name || user.email || "").split(" ")[0];

  if (isAdmin) {
    return <AdminDashboard firstName={firstName} />;
  }
  return <TenantDashboard userId={user.id} firstName={firstName} />;
}
