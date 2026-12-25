import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { updateMaintenanceRequest } from "../actions";
import ResolveButton from "./resolve-button";
import Pill from "@/components/ui/Pill";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";
import { formatTimestampDay } from "@/lib/dates";

export default async function MaintenanceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: request } = await supabase
    .from("maintenance_requests")
    .select("*, users(full_name, email, phone), units(unit_name, properties(address, city))")
    .eq("id", id)
    .single();

  if (!request) notFound();

  const tenantData = request.users as unknown as { full_name: string; email: string; phone: string | null } | null;
  const unitData = request.units as unknown as { unit_name: string; properties: { address: string; city: string } | null } | null;
  async function handleUpdate(_previous: FormResult, formData: FormData) {
    "use server";
    return await updateMaintenanceRequest(id, formData);
  }
  const canResolve = request.status === "open" || request.status === "in_progress";
  const priorityTone = request.priority === "high" ? "bad" : request.priority === "medium" ? "warn" : "default";
  const statusTone = request.status === "open" ? "warn" : request.status === "in_progress" ? "info" : request.status === "resolved" ? "ok" : "default";

  return (
    <div className="page">
      <div className="page-head">
        <Link href="/dashboard/maintenance" className="muted" style={{ fontSize: 13, textDecoration: "none" }}>← Back to inbox</Link>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: 24 }}>
        <div>
          <h2 className="serif" style={{ fontSize: 24, marginBottom: 4 }}>{request.title}</h2>
          <p className="muted" style={{ fontSize: 13 }}>Submitted {formatTimestampDay(request.created_at)}</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Pill tone={priorityTone}>{request.priority}</Pill>
          <Pill tone={statusTone}>{request.status.replace("_", " ")}</Pill>
        </div>
      </div>

      <div className="grid g-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <h3 className="upper" style={{ marginBottom: 16 }}>Request details</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
            <div>
              <span className="muted">Description</span>
              <p style={{ marginTop: 4, whiteSpace: "pre-wrap" }}>{request.description}</p>
            </div>
            <div>
              <span className="muted">Unit</span>
              <p style={{ fontWeight: 500, marginTop: 2 }}>{unitData?.unit_name || "—"}</p>
            </div>
            <div>
              <span className="muted">Property</span>
              <p style={{ fontWeight: 500, marginTop: 2 }}>
                {unitData?.properties?.address || "—"}{unitData?.properties?.city && `, ${unitData.properties.city}`}
              </p>
            </div>
            {request.resolved_at && (
              <div>
                <span className="muted">Resolved at</span>
                <p className="mono" style={{ fontSize: 12, marginTop: 2 }}>
                  {formatTimestampDay(request.resolved_at)}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h3 className="upper" style={{ marginBottom: 16 }}>Tenant contact</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
            <div>
              <span className="muted">Name</span>
              <p style={{ fontWeight: 500, marginTop: 2 }}>{tenantData?.full_name || "—"}</p>
            </div>
            <div>
              <span className="muted">Email</span>
              <p style={{ fontWeight: 500, marginTop: 2 }}>{tenantData?.email || "—"}</p>
            </div>
            <div>
              <span className="muted">Phone</span>
              <p style={{ fontWeight: 500, marginTop: 2 }}>{tenantData?.phone || "—"}</p>
            </div>
          </div>
        </div>
      </div>

      {canResolve && (
        <div style={{ marginBottom: 24 }}>
          <ResolveButton requestId={id} />
        </div>
      )}

      <div className="card">
        <h3 className="upper" style={{ marginBottom: 16 }}>Update request</h3>
        <ActionForm action={handleUpdate} style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 480 }}>
          <div>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={request.status}>
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <div>
            <label htmlFor="admin_notes">Admin notes</label>
            <textarea id="admin_notes" name="admin_notes" rows={4} defaultValue={request.admin_notes || ""} placeholder="Add notes visible to the tenant..." />
          </div>
          <button type="submit" className="btn btn-primary" style={{ alignSelf: "start" }}>Save changes</button>
        </ActionForm>
      </div>
    </div>
  );
}
