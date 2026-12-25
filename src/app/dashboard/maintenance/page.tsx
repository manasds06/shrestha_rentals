import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import Pill from "@/components/ui/Pill";
import { formatTimestampDay } from "@/lib/dates";

export default async function MaintenancePage() {
  const { user, profile } = await requireAuth();
  const isAdmin = profile?.role === "admin";
  const supabase = await createClient();

  let query = supabase
    .from("maintenance_requests")
    .select("*, users(full_name, email, phone), units(unit_name, properties(address))")
    .order("created_at", { ascending: false });

  if (!isAdmin) query = query.eq("tenant_id", user.id);

  const { data: requests } = await query;

  const priorityTone = (p: string): "default" | "ok" | "warn" | "bad" =>
    p === "high" ? "bad" : p === "medium" ? "warn" : "default";

  const statusTone = (s: string): "default" | "ok" | "warn" | "bad" | "info" =>
    s === "open" ? "warn" : s === "in_progress" ? "info" : s === "resolved" ? "ok" : "default";

  return (
    <div className="page">
      <div className="page-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
        <div>
          <p className="page-eyebrow">{(requests || []).length} requests</p>
          <h1 className="page-title">Maintenance <em>log</em>.</h1>
        </div>
        {!isAdmin && (
          <div className="page-head-actions">
            <Link href="/dashboard/maintenance/new" className="btn btn-primary">New request</Link>
          </div>
        )}
      </div>

      {!requests || requests.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">
            {isAdmin ? "No maintenance requests." : "You haven\u2019t submitted any maintenance requests."}
          </p>
        </div>
      ) : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Title</th>
                <th>Priority</th>
                <th>Status</th>
                {isAdmin && <><th>Tenant</th><th>Unit</th></>}
                <th>Submitted</th>
                {!isAdmin && <th>Admin notes</th>}
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => {
                const tenantData = req.users as unknown as { full_name: string } | null;
                const unitData = req.units as unknown as { unit_name: string; properties: { address: string } | null } | null;

                return (
                  <tr key={req.id}>
                    <td style={{ fontWeight: 500 }}>
                      {isAdmin ? (
                        <Link href={`/dashboard/maintenance/${req.id}`} style={{ color: "var(--ink)", textDecoration: "none" }}>
                          {req.title}
                        </Link>
                      ) : req.title}
                    </td>
                    <td><Pill tone={priorityTone(req.priority)}>{req.priority}</Pill></td>
                    <td><Pill tone={statusTone(req.status)}>{req.status.replace("_", " ")}</Pill></td>
                    {isAdmin && (
                      <>
                        <td className="muted">{tenantData?.full_name || "—"}</td>
                        <td className="muted">{unitData?.unit_name || "—"}{unitData?.properties && ` · ${unitData.properties.address}`}</td>
                      </>
                    )}
                    <td className="mono muted" style={{ fontSize: 12 }}>
                      {formatTimestampDay(req.created_at)}
                    </td>
                    {!isAdmin && <td className="muted" style={{ fontSize: 12 }}>{req.admin_notes || "—"}</td>}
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
