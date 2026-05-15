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
    throw new Error("No file selected");
  }

  const documentType = formData.get("document_type") as string;
  const name = formData.get("name") as string;

  const ext = file.name.split(".").pop() || "file";
  const filePath = `${propertyId}/${unitId}/${documentType}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(filePath, file);

  if (uploadError) {
    throw new Error(`File upload failed: ${uploadError.message}`);
  }

  const { error } = await supabase.from("documents").insert({
    unit_id: unitId,
    property_id: propertyId,
    document_type: documentType,
    name,
    file_url: filePath,
    uploaded_by: user.id,
  });

  if (error) {
    await supabase.storage.from("documents").remove([filePath]);
    throw new Error(error.message);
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

export async function getSignedUrl(filePath: string): Promise<string> {
  await requireAuth();
  const supabase = await createClient();

  const { data, error } = await supabase.storage
    .from("documents")
    .createSignedUrl(filePath, 60);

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
