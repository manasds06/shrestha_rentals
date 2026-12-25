"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, requireAdmin } from "@/lib/auth";

export async function submitMaintenanceRequest(formData: FormData) {
  const { user } = await requireAuth();
  const supabase = await createClient();

  const { data: lease } = await supabase
    .from("leases")
    .select("unit_id")
    .eq("tenant_id", user.id)
    .eq("status", "active")
    .single();

  if (!lease) {
    return { error: "No active lease found" };
  }

  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const priority = formData.get("priority") as string;

  const { error } = await supabase.from("maintenance_requests").insert({
    unit_id: lease.unit_id,
    tenant_id: user.id,
    title,
    description,
    priority,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/maintenance");
  redirect("/dashboard/maintenance");
}

export async function updateMaintenanceRequest(
  requestId: string,
  formData: FormData
) {
  await requireAdmin();
  const supabase = await createClient();

  const status = formData.get("status") as string;
  const adminNotes = formData.get("admin_notes") as string;

  const updates: Record<string, unknown> = { status, admin_notes: adminNotes || null };

  if (status === "resolved") {
    updates.resolved_at = new Date().toISOString();
  } else if (status !== "closed") {
    updates.resolved_at = null; // reopened
  }

  const { error } = await supabase
    .from("maintenance_requests")
    .update(updates)
    .eq("id", requestId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/maintenance/${requestId}`);
  revalidatePath("/dashboard/maintenance");
  redirect(`/dashboard/maintenance/${requestId}`);
}

export async function resolveMaintenanceRequest(requestId: string) {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase
    .from("maintenance_requests")
    .update({
      status: "resolved",
      resolved_at: new Date().toISOString(),
    })
    .eq("id", requestId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/dashboard/maintenance/${requestId}`);
  revalidatePath("/dashboard/maintenance");
  revalidatePath("/dashboard");
}
