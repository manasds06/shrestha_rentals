"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireAuth } from "@/lib/auth";

export async function generatePaymentSchedule(leaseId: string) {
  await requireAdmin();
  const supabase = await createClient();

  // Check if payments already exist for this lease
  const { count } = await supabase
    .from("rent_payments")
    .select("id", { count: "exact", head: true })
    .eq("lease_id", leaseId);

  if (count && count > 0) {
    return { error: "Payment schedule already exists for this lease." };
  }

  const { data: lease } = await supabase
    .from("leases")
    .select("start_date, end_date, monthly_rent")
    .eq("id", leaseId)
    .single();

  if (!lease) {
    return { error: "Lease not found." };
  }

  const payments: {
    lease_id: string;
    due_date: string;
    amount_due: number;
    amount_paid: number;
    status: string;
    tenant_marked_paid: boolean;
    admin_confirmed: boolean;
  }[] = [];

  const start = new Date(lease.start_date);
  const end = new Date(lease.end_date);

  // Generate one payment per month, due on the 1st
  let current = new Date(start.getFullYear(), start.getMonth(), 1);
  if (current < start) {
    current.setMonth(current.getMonth() + 1);
  }

  while (current <= end) {
    const dueDate = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}-01`;

    payments.push({
      lease_id: leaseId,
      due_date: dueDate,
      amount_due: lease.monthly_rent,
      amount_paid: 0,
      status: "pending",
      tenant_marked_paid: false,
      admin_confirmed: false,
    });

    current.setMonth(current.getMonth() + 1);
  }

  if (payments.length === 0) {
    return { error: "No payment periods found for this lease." };
  }

  const { error } = await supabase.from("rent_payments").insert(payments);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/leases/${leaseId}`);
  revalidatePath("/dashboard/rent");
  revalidatePath("/dashboard");
  return { success: true, count: payments.length };
}

export async function confirmPayment(paymentId: string) {
  await requireAdmin();
  const supabase = await createClient();

  const today = new Date().toISOString().split("T")[0];

  const { data: payment } = await supabase
    .from("rent_payments")
    .select("amount_due")
    .eq("id", paymentId)
    .single();

  if (!payment) {
    return { error: "Payment not found." };
  }

  const { error } = await supabase
    .from("rent_payments")
    .update({
      admin_confirmed: true,
      status: "paid",
      amount_paid: payment.amount_due,
      paid_date: today,
    })
    .eq("id", paymentId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/rent");
  revalidatePath("/dashboard");
}

export async function generateNextCycle() {
  await requireAdmin();
  const supabase = await createClient();

  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const dueDate = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}-01`;

  const { data: activeLeases } = await supabase
    .from("leases")
    .select("id, monthly_rent, end_date")
    .eq("status", "active")
    .gte("end_date", dueDate);

  if (!activeLeases || activeLeases.length === 0) {
    return { error: "No active leases cover next month." };
  }

  const { data: existing } = await supabase
    .from("rent_payments")
    .select("lease_id")
    .eq("due_date", dueDate)
    .in("lease_id", activeLeases.map((l) => l.id));

  const existingSet = new Set((existing || []).map((e) => e.lease_id));
  const newPayments = activeLeases
    .filter((l) => !existingSet.has(l.id))
    .map((l) => ({
      lease_id: l.id,
      due_date: dueDate,
      amount_due: l.monthly_rent,
      amount_paid: 0,
      status: "pending",
      tenant_marked_paid: false,
      admin_confirmed: false,
    }));

  if (newPayments.length === 0) {
    return { error: "Next cycle already generated for all leases." };
  }

  const { error } = await supabase.from("rent_payments").insert(newPayments);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/rent");
  revalidatePath("/dashboard");
  return { success: true, count: newPayments.length };
}

export async function tenantMarkPaid(paymentId: string) {
  await requireAuth();
  const supabase = await createClient();

  // Calls the SECURITY DEFINER function which:
  // 1. Verifies the caller owns the payment via lease.tenant_id
  // 2. Only sets tenant_marked_paid = true — nothing else
  // Tenants have NO direct UPDATE policy on rent_payments.
  const { error } = await supabase.rpc("mark_rent_paid", {
    payment_id: paymentId,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/rent");
  revalidatePath("/dashboard");
}
