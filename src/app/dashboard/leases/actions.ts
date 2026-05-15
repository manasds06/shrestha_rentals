"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";

export async function updateLease(leaseId: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const endDate = formData.get("end_date") as string;
  const monthlyRent = Number(formData.get("monthly_rent"));
  const depositAmount = Number(formData.get("deposit_amount"));
  const status = formData.get("status") as string;

  // Get the current lease to find its unit
  const { data: lease } = await supabase
    .from("leases")
    .select("unit_id, monthly_rent")
    .eq("id", leaseId)
    .single();

  if (!lease) {
    return { error: "Lease not found" };
  }

  const { error } = await supabase
    .from("leases")
    .update({
      end_date: endDate,
      monthly_rent: monthlyRent,
      deposit_amount: depositAmount,
      status,
    })
    .eq("id", leaseId);

  if (error) {
    return { error: error.message };
  }

  // Sync unit monthly_rent if the lease rent changed
  if (monthlyRent !== lease.monthly_rent) {
    await supabase
      .from("units")
      .update({ monthly_rent: monthlyRent })
      .eq("id", lease.unit_id);
  }

  revalidatePath(`/dashboard/leases/${leaseId}`);
  revalidatePath("/dashboard/leases");
  revalidatePath("/dashboard");
  redirect(`/dashboard/leases/${leaseId}`);
}

export async function terminateLease(leaseId: string) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: lease } = await supabase
    .from("leases")
    .select("unit_id")
    .eq("id", leaseId)
    .single();

  if (!lease) {
    return { error: "Lease not found" };
  }

  // Atomically: set lease to terminated + set unit back to vacant
  const { error: leaseError } = await supabase
    .from("leases")
    .update({
      status: "terminated",
      lease_document_url: null,
    })
    .eq("id", leaseId);

  if (leaseError) {
    return { error: leaseError.message };
  }

  const { error: unitError } = await supabase
    .from("units")
    .update({ status: "vacant" })
    .eq("id", lease.unit_id);

  if (unitError) {
    return { error: unitError.message };
  }

  revalidatePath("/dashboard/leases");
  revalidatePath("/dashboard/properties");
  revalidatePath("/dashboard/tenants");
  revalidatePath("/dashboard");
  redirect("/dashboard/leases");
}
