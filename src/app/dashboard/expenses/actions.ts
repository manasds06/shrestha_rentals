"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { fileTooBig } from "@/lib/uploads";

type Client = Awaited<ReturnType<typeof createClient>>;

function expenseFields(formData: FormData) {
  return {
    property_id: formData.get("property_id") as string,
    unit_id: (formData.get("unit_id") as string) || null,
    category: formData.get("category") as string,
    amount: Number(formData.get("amount")),
    expense_date: formData.get("expense_date") as string,
    description: formData.get("description") as string,
  };
}

// Returns no path when the form has no receipt.
async function uploadReceipt(supabase: Client, formData: FormData): Promise<{ path?: string; error?: string }> {
  const file = formData.get("receipt") as File | null;
  if (!file || file.size === 0) return {};
  if (fileTooBig(file)) return { error: fileTooBig(file) };

  const ext = file.name.split(".").pop() || "file";
  const path = `${formData.get("property_id")}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { error } = await supabase.storage.from("receipts").upload(path, file);
  return error ? { error: `Receipt upload failed: ${error.message}` } : { path };
}

function revalidateExpenses() {
  revalidatePath("/dashboard/expenses");
  revalidatePath("/dashboard");
}

export async function createExpense(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const receipt = await uploadReceipt(supabase, formData);
  if (receipt.error) return { error: receipt.error };

  const { error } = await supabase
    .from("expenses")
    .insert({ ...expenseFields(formData), receipt_url: receipt.path ?? null });

  if (error) {
    if (receipt.path) await supabase.storage.from("receipts").remove([receipt.path]);
    return { error: error.message };
  }

  revalidateExpenses();
  redirect("/dashboard/expenses");
}

export async function updateExpense(expenseId: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: current } = await supabase.from("expenses").select("receipt_url").eq("id", expenseId).single();
  if (!current) return { error: "Expense not found." };

  const receipt = await uploadReceipt(supabase, formData);
  if (receipt.error) return { error: receipt.error };

  const { error } = await supabase
    .from("expenses")
    .update({ ...expenseFields(formData), ...(receipt.path && { receipt_url: receipt.path }) })
    .eq("id", expenseId);

  // Keep whichever receipt the expense now points to, and remove the other
  const unused = error ? receipt.path : receipt.path && current.receipt_url;
  if (unused) await supabase.storage.from("receipts").remove([unused]);
  if (error) return { error: error.message };

  revalidateExpenses();
  redirect("/dashboard/expenses");
}

export async function getReceiptUrl(expenseId: string): Promise<string> {
  await requireAdmin();
  const supabase = await createClient();

  const { data: expense } = await supabase.from("expenses").select("receipt_url").eq("id", expenseId).maybeSingle();
  if (!expense?.receipt_url) throw new Error("Receipt not found");

  const { data, error } = await supabase.storage.from("receipts").createSignedUrl(expense.receipt_url, 60);
  if (error || !data?.signedUrl) throw new Error("Could not generate signed URL");
  return data.signedUrl;
}

export async function deleteExpense(expenseId: string) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: expense } = await supabase
    .from("expenses")
    .select("receipt_url")
    .eq("id", expenseId)
    .single();

  const { error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", expenseId);

  if (error) {
    throw new Error(error.message);
  }
  if (expense?.receipt_url) {
    await supabase.storage.from("receipts").remove([expense.receipt_url]);
  }

  revalidateExpenses();
}
