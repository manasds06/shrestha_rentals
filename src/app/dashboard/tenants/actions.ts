"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth";

export async function inviteTenant(formData: FormData) {
  await requireAdmin();

  const fullName = formData.get("full_name") as string;
  const email = formData.get("email") as string;
  const phone = (formData.get("phone") as string) || null;

  const adminClient = createAdminClient();

  const { data, error } = await adminClient.auth.admin.inviteUserByEmail(
    email,
    {
      data: { full_name: fullName },
    }
  );

  if (error) {
    return { error: error.message };
  }

  // The auth trigger creates the users row automatically.
  // Update phone if provided (trigger doesn't handle phone).
  if (phone && data.user) {
    await adminClient
      .from("users")
      .update({ phone })
      .eq("id", data.user.id);
  }

  revalidatePath("/dashboard/tenants");
  redirect("/dashboard/tenants");
}

export async function assignTenantToUnit(
  tenantId: string,
  formData: FormData
) {
  await requireAdmin();
  const supabase = await createClient();

  const unitId = formData.get("unit_id") as string;
  const startDate = formData.get("start_date") as string;
  const endDate = formData.get("end_date") as string;
  const monthlyRent = Number(formData.get("monthly_rent"));
  const depositAmount = Number(formData.get("deposit_amount"));

  // Create the lease
  const { error: leaseError } = await supabase.from("leases").insert({
    unit_id: unitId,
    tenant_id: tenantId,
    start_date: startDate,
    end_date: endDate,
    monthly_rent: monthlyRent,
    deposit_amount: depositAmount,
    status: "active",
  });

  if (leaseError) {
    return { error: leaseError.message };
  }

  // Update unit status to occupied
  const { error: unitError } = await supabase
    .from("units")
    .update({ status: "occupied" })
    .eq("id", unitId);

  if (unitError) {
    return { error: unitError.message };
  }

  revalidatePath(`/dashboard/tenants/${tenantId}`);
  revalidatePath("/dashboard/tenants");
  revalidatePath("/dashboard/properties");
  redirect(`/dashboard/tenants/${tenantId}`);
}
