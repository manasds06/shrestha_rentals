"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireAuth } from "@/lib/auth";

export async function uploadDocument(
  propertyId: string,
  unitId: string,
  formData: FormData
) {
  const { user } = await requireAdmin();
  const supabase = await createClient();

  const file = formData.get("file") as File;
  if (!file || file.size === 0) {
    return { error: "No file selected" };
  }

  const documentType = formData.get("document_type") as string;
  const name = formData.get("name") as string;

  const ext = file.name.split(".").pop() || "file";
  const filePath = `${propertyId}/${unitId}/${documentType}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(filePath, file);

  if (uploadError) {
    return { error: `File upload failed: ${uploadError.message}` };
  }

  // Leases, inspections and IDs belong to a person, not to the unit, so tie
  // them to the current tenant. Without one, only the landlord can see them.
  let tenantId: string | null = null;
  if (documentType !== "other") {
    const { data: activeLeases } = await supabase
      .from("leases")
      .select("tenant_id")
      .eq("unit_id", unitId)
      .eq("status", "active");
    if (activeLeases?.length === 1) tenantId = activeLeases[0].tenant_id;
  }

  const { error } = await supabase.from("documents").insert({
    unit_id: unitId,
    property_id: propertyId,
    tenant_id: tenantId,
    document_type: documentType,
    name,
    file_url: filePath,
    uploaded_by: user.id,
  });

  if (error) {
    await supabase.storage.from("documents").remove([filePath]);
    return { error: error.message };
  }

  revalidatePath(
    `/dashboard/properties/${propertyId}/units/${unitId}/documents`
  );
  redirect(`/dashboard/properties/${propertyId}/units/${unitId}/documents`);
}

export async function deleteDocument(
  propertyId: string,
  unitId: string,
  documentId: string
) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("documents")
    .select("file_url")
    .eq("id", documentId)
    .single();

  if (doc?.file_url) {
    await supabase.storage.from("documents").remove([doc.file_url]);
  }

  const { error } = await supabase
    .from("documents")
    .delete()
    .eq("id", documentId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(
    `/dashboard/properties/${propertyId}/units/${unitId}/documents`
  );
}

export async function getSignedUrl(documentId: string): Promise<string> {
  await requireAuth();
  const supabase = await createClient();

  // Runs under the caller's RLS: no row means they may not open the file.
  const { data: doc } = await supabase
    .from("documents")
    .select("file_url")
    .eq("id", documentId)
    .maybeSingle();

  if (!doc) {
    throw new Error("Document not found");
  }

  const { data, error } = await supabase.storage
    .from("documents")
    .createSignedUrl(doc.file_url, 60);

  if (error || !data?.signedUrl) {
    throw new Error("Could not generate signed URL");
  }

  return data.signedUrl;
}

export async function getReceiptSignedUrl(filePath: string): Promise<string> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase.storage
    .from("receipts")
    .createSignedUrl(filePath, 60);

  if (error || !data?.signedUrl) {
    throw new Error("Could not generate signed URL");
  }

  return data.signedUrl;
}
