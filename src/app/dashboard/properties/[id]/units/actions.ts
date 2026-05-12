"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";

export async function createUnit(propertyId: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase.from("units").insert({
    property_id: propertyId,
    unit_name: formData.get("unit_name") as string,
    bedrooms: Number(formData.get("bedrooms")),
    bathrooms: Number(formData.get("bathrooms")),
    monthly_rent: Number(formData.get("monthly_rent")),
    status: formData.get("status") as string,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/properties/${propertyId}`);
  redirect(`/dashboard/properties/${propertyId}`);
}

export async function updateUnit(
  propertyId: string,
  unitId: string,
  formData: FormData
) {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase
    .from("units")
    .update({
      unit_name: formData.get("unit_name") as string,
      bedrooms: Number(formData.get("bedrooms")),
      bathrooms: Number(formData.get("bathrooms")),
      monthly_rent: Number(formData.get("monthly_rent")),
      status: formData.get("status") as string,
    })
    .eq("id", unitId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/properties/${propertyId}`);
  redirect(`/dashboard/properties/${propertyId}`);
}

export async function deleteUnit(propertyId: string, unitId: string) {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase.from("units").delete().eq("id", unitId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/properties/${propertyId}`);
  redirect(`/dashboard/properties/${propertyId}`);
}
