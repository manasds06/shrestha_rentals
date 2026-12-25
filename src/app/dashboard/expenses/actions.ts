"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";

export async function createExpense(formData: FormData) {
  const { user } = await requireAdmin();
  const supabase = await createClient();

  let receiptUrl: string | null = null;
  const receiptFile = formData.get("receipt") as File | null;

  if (receiptFile && receiptFile.size > 0) {
    const propertyId = formData.get("property_id") as string;
    const ext = receiptFile.name.split(".").pop() || "file";
    const filePath = `${propertyId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("receipts")
      .upload(filePath, receiptFile);

    if (uploadError) {
      return { error: `Receipt upload failed: ${uploadError.message}` };
    }

    receiptUrl = filePath;
  }

  const unitId = formData.get("unit_id") as string;

  const { error } = await supabase.from("expenses").insert({
    property_id: formData.get("property_id") as string,
    unit_id: unitId || null,
    category: formData.get("category") as string,
    amount: Number(formData.get("amount")),
    expense_date: formData.get("expense_date") as string,
    description: formData.get("description") as string,
    receipt_url: receiptUrl,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/expenses");
  revalidatePath("/dashboard");
  redirect("/dashboard/expenses");
}

export async function updateExpense(expenseId: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const unitId = formData.get("unit_id") as string;

  const updates: Record<string, unknown> = {
    property_id: formData.get("property_id") as string,
    unit_id: unitId || null,
    category: formData.get("category") as string,
    amount: Number(formData.get("amount")),
    expense_date: formData.get("expense_date") as string,
    description: formData.get("description") as string,
  };

  const receiptFile = formData.get("receipt") as File | null;
  if (receiptFile && receiptFile.size > 0) {
    const propertyId = formData.get("property_id") as string;
    const ext = receiptFile.name.split(".").pop() || "file";
    const filePath = `${propertyId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("receipts")
      .upload(filePath, receiptFile);

    if (uploadError) {
      return { error: `Receipt upload failed: ${uploadError.message}` };
    }

    updates.receipt_url = filePath;
  }

  const { error } = await supabase
    .from("expenses")
    .update(updates)
    .eq("id", expenseId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/expenses");
  revalidatePath("/dashboard");
  redirect("/dashboard/expenses");
}

export async function deleteExpense(expenseId: string) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: expense } = await supabase
    .from("expenses")
    .select("receipt_url")
    .eq("id", expenseId)
    .single();

  if (expense?.receipt_url) {
    await supabase.storage.from("receipts").remove([expense.receipt_url]);
  }

  const { error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", expenseId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/dashboard/expenses");
  revalidatePath("/dashboard");
}
