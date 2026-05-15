"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";

export async function createUtility(propertyId: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const unitId = formData.get("unit_id") as string;

  const { error } = await supabase.from("utilities").insert({
    property_id: propertyId,
    unit_id: unitId || null,
    utility_type: formData.get("utility_type") as string,
    provider: formData.get("provider") as string,
    monthly_amount: Number(formData.get("monthly_amount")),
    paid_by: formData.get("paid_by") as string,
    due_day_of_month: Number(formData.get("due_day_of_month")),
    notes: (formData.get("notes") as string) || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/properties/${propertyId}`);
  revalidatePath("/dashboard");
  redirect(`/dashboard/properties/${propertyId}`);
}

export async function updateUtility(
  propertyId: string,
  utilityId: string,
  formData: FormData
) {
  await requireAdmin();
  const supabase = await createClient();

  const unitId = formData.get("unit_id") as string;

  const { error } = await supabase
    .from("utilities")
    .update({
      unit_id: unitId || null,
      utility_type: formData.get("utility_type") as string,
      provider: formData.get("provider") as string,
      monthly_amount: Number(formData.get("monthly_amount")),
      paid_by: formData.get("paid_by") as string,
      due_day_of_month: Number(formData.get("due_day_of_month")),
      notes: (formData.get("notes") as string) || null,
    })
    .eq("id", utilityId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/properties/${propertyId}`);
  revalidatePath("/dashboard");
  redirect(`/dashboard/properties/${propertyId}`);
}

export async function deleteUtility(propertyId: string, utilityId: string) {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase
    .from("utilities")
    .delete()
    .eq("id", utilityId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/properties/${propertyId}`);
  revalidatePath("/dashboard");
  redirect(`/dashboard/properties/${propertyId}`);
}
