import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getMyUnits } from "@/lib/my-units";
import ViewFileButton from "@/components/ui/ViewFileButton";
import { getSignedUrl } from "@/app/dashboard/properties/[id]/units/[unitId]/documents/actions";
import Pill from "@/components/ui/Pill";
import { formatTimestampDay } from "@/lib/dates";

const fmtFull = (v: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(v);

export default async function TenantUnitPage() {
  const { user, profile } = await requireAuth();
  if (profile?.role === "admin") redirect("/dashboard");

  const supabase = await createClient();

  const { data: lease } = await supabase
    .from("leases")
    .select("*, units(id, unit_name, bedrooms, bathrooms, monthly_rent, property_id)")
    .eq("tenant_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (!lease) {
    return (
      <div className="page">
        <h1 className="page-title">Your <em>home</em>.</h1>
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">You don&apos;t have an active lease. Contact your landlord for more information.</p>
        </div>
      </div>
    );
  }

  const unitData = lease.units as unknown as {
    id: string; unit_name: string; bedrooms: number; bathrooms: number;
    monthly_rent: number; property_id: string;
  } | null;
  const myUnit = (await getMyUnits(supabase)).find((u) => u.lease_id === lease.id);

  let utilities: { id: string; utility_type: string; provider: string; monthly_amount: number; paid_by: string; due_day_of_month: number }[] = [];
  if (unitData) {
    const { data: unitUtilities } = await supabase
      .from("utilities")
      .select("id, utility_type, provider, monthly_amount, paid_by, due_day_of_month")
      .or(`unit_id.eq.${unitData.id},and(property_id.eq.${unitData.property_id},unit_id.is.null)`)
      .order("utility_type", { ascending: true });
    utilities = unitUtilities || [];
  }

  let documents: { id: string; name: string; document_type: string; created_at: string }[] = [];
  if (unitData) {
    const { data: unitDocs } = await supabase
      .from("documents")
      .select("id, name, document_type, created_at")
      .eq("unit_id", unitData.id)
      .order("created_at", { ascending: false });
    documents = unitDocs || [];
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Your <em>home</em>.</h1>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3 className="upper" style={{ marginBottom: 16 }}>Unit details</h3>
        <div className="grid g-2" style={{ fontSize: 13 }}>
          <div>
            <span className="muted">Unit name</span>
            <p style={{ fontWeight: 500, marginTop: 2 }}>{unitData?.unit_name || "—"}</p>
          </div>
          <div>
            <span className="muted">Property address</span>
            <p style={{ fontWeight: 500, marginTop: 2 }}>
              {myUnit ? `${myUnit.address}, ${myUnit.city}` : "—"}
            </p>
          </div>
          <div>
            <span className="muted">Bedrooms</span>
            <p style={{ fontWeight: 500, marginTop: 2 }}>{unitData?.bedrooms ?? "—"}</p>
          </div>
          <div>
            <span className="muted">Bathrooms</span>
            <p style={{ fontWeight: 500, marginTop: 2 }}>{unitData?.bathrooms ?? "—"}</p>
          </div>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h3 className="section-title">Utilities</h3>
        </div>
        {utilities.length === 0 ? (
          <div className="card" style={{ padding: 24 }}><p className="muted">No utilities on file for your unit.</p></div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Provider</th>
                  <th>Monthly amount</th>
                  <th>Paid by</th>
                </tr>
              </thead>
              <tbody>
                {utilities.map((util) => (
                  <tr key={util.id}>
                    <td style={{ textTransform: "capitalize" }}>{util.utility_type}</td>
                    <td className="muted">{util.provider}</td>
                    <td className="mono">{fmtFull(Number(util.monthly_amount))}</td>
                    <td><Pill tone={util.paid_by === "landlord" ? "ok" : "default"}>{util.paid_by}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="section">
        <div className="section-head">
          <h3 className="section-title">Documents</h3>
        </div>
        {documents.length === 0 ? (
          <div className="card" style={{ padding: 24 }}><p className="muted">No documents on file for your unit.</p></div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Uploaded</th>
                  <th style={{ textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id}>
                    <td style={{ fontWeight: 500 }}>{doc.name}</td>
                    <td><Pill>{doc.document_type}</Pill></td>
                    <td className="mono muted" style={{ fontSize: 12 }}>{formatTimestampDay(doc.created_at)}</td>
                    <td style={{ textAlign: "right" }}><ViewFileButton getUrl={getSignedUrl.bind(null, doc.id)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
