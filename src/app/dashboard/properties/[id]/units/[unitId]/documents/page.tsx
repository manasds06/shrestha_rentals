import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSignedUrl, uploadDocument } from "./actions";
import DeleteDocumentButton from "./delete-document-button";
import FileInput from "@/components/ui/FileInput";
import ViewFileButton from "@/components/ui/ViewFileButton";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";
import { formatTimestampDay } from "@/lib/dates";

const TYPE_LABEL: Record<string, string> = {
  lease: "Lease",
  inspection: "Inspection",
  id: "ID",
  other: "Other",
};

export default async function UnitDocumentsPage({
  params,
}: {
  params: Promise<{ id: string; unitId: string }>;
}) {
  await requireAdmin();
  const { id: propertyId, unitId } = await params;
  const supabase = await createClient();

  const { data: unit } = await supabase
    .from("units")
    .select("unit_name, properties(address)")
    .eq("id", unitId)
    .single();

  if (!unit) {
    notFound();
  }

  const propData = unit.properties as unknown as { address: string } | null;

  const { data: documents } = await supabase
    .from("documents")
    .select("*, users:uploaded_by(full_name), tenant:tenant_id(full_name, email)")
    .eq("unit_id", unitId)
    .order("created_at", { ascending: false });

  async function handleUpload(_previous: FormResult, formData: FormData) {
    "use server";
    return await uploadDocument(propertyId, unitId, formData);
  }

  return (
    <div className="page">
      <div className="page-head">
        <Link href={`/dashboard/properties/${propertyId}`} className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to {propData?.address || "property"}
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>
          Documents — {unit.unit_name}
        </h1>
        <p className="page-sub">{propData?.address || ""}</p>
      </div>

      {/* Upload form */}
      <div className="section">
        <h3 className="section-title">Upload document</h3>
        <ActionForm action={handleUpload} className="card" style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 480 }}>
          <div>
            <label htmlFor="document_type">Document type</label>
            <select id="document_type" name="document_type" required defaultValue="lease">
              <option value="lease">Lease</option>
              <option value="inspection">Inspection</option>
              <option value="id">ID</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="name">Document name</label>
            <input id="name" name="name" type="text" required placeholder="e.g. Lease Agreement 2025" />
          </div>

          <div>
            <label htmlFor="file">File</label>
            <FileInput name="file" required />
          </div>

          <div>
            <button type="submit" className="btn btn-primary">Upload</button>
          </div>
        </ActionForm>
      </div>

      {/* Documents list */}
      <div className="section">
        <h3 className="section-title">Uploaded documents</h3>

        {!documents || documents.length === 0 ? (
          <div className="card" style={{ padding: 32, textAlign: "center" }}>
            <p className="muted">No documents uploaded for this unit.</p>
          </div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Uploaded</th>
                  <th>By</th>
                  <th>Visible to</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => {
                  const uploaderData = doc.users as unknown as { full_name: string } | null;
                  const tenantData = doc.tenant as unknown as { full_name: string; email: string } | null;
                  const visibleTo = tenantData
                    ? tenantData.full_name || tenantData.email
                    : doc.document_type === "other"
                      ? "Current tenant"
                      : "Landlord only";

                  return (
                    <tr key={doc.id}>
                      <td style={{ fontWeight: 500 }}>{doc.name}</td>
                      <td>
                        <span className="pill">
                          {TYPE_LABEL[doc.document_type] || doc.document_type}
                        </span>
                      </td>
                      <td className="muted">
                        {formatTimestampDay(doc.created_at)}
                      </td>
                      <td className="muted">
                        {uploaderData?.full_name || "—"}
                      </td>
                      <td className="muted">{visibleTo}</td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
                          <ViewFileButton getUrl={getSignedUrl.bind(null, doc.id)} />
                          <DeleteDocumentButton
                            propertyId={propertyId}
                            unitId={unitId}
                            documentId={doc.id}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
