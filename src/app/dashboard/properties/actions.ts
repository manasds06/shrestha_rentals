"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";

export async function createProperty(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase.from("properties").insert({
    address: formData.get("address") as string,
    city: formData.get("city") as string,
    province: formData.get("province") as string,
    property_type: formData.get("property_type") as string,
    purchase_price: Number(formData.get("purchase_price")),
    purchase_date: formData.get("purchase_date") as string,
    mortgage_amount: Number(formData.get("mortgage_amount")),
    mortgage_balance: Number(formData.get("mortgage_balance")),
    monthly_mortgage_payment: Number(formData.get("monthly_mortgage_payment")),
    interest_rate: Number(formData.get("interest_rate")),
    notes: (formData.get("notes") as string) || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/properties");
  redirect("/dashboard/properties");
}

export async function updateProperty(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase
    .from("properties")
    .update({
      address: formData.get("address") as string,
      city: formData.get("city") as string,
      province: formData.get("province") as string,
      property_type: formData.get("property_type") as string,
      purchase_price: Number(formData.get("purchase_price")),
      purchase_date: formData.get("purchase_date") as string,
      mortgage_amount: Number(formData.get("mortgage_amount")),
      mortgage_balance: Number(formData.get("mortgage_balance")),
      monthly_mortgage_payment: Number(
        formData.get("monthly_mortgage_payment")
      ),
      interest_rate: Number(formData.get("interest_rate")),
      notes: (formData.get("notes") as string) || null,
    })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/properties/${id}`);
  revalidatePath("/dashboard/properties");
  redirect(`/dashboard/properties/${id}`);
}

export async function updateMortgage(id: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase
    .from("properties")
    .update({
      mortgage_amount: Number(formData.get("mortgage_amount")),
      mortgage_balance: Number(formData.get("mortgage_balance")),
      monthly_mortgage_payment: Number(formData.get("monthly_mortgage_payment")),
      interest_rate: Number(formData.get("interest_rate")),
    })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/properties/${id}`);
  revalidatePath("/dashboard");
  redirect(`/dashboard/properties/${id}`);
}

export async function deleteProperty(id: string) {
  await requireAdmin();
  const supabase = await createClient();

  // Deleting a property also deletes its leases and rent history
  const { count } = await supabase
    .from("leases")
    .select("id, units!inner(property_id)", { count: "exact", head: true })
    .eq("units.property_id", id);
  if (count) return { error: "This property has leases on record, so it can't be deleted." };

  const { error } = await supabase.from("properties").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/properties");
  redirect("/dashboard/properties");
}
