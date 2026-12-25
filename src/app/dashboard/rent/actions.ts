"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { formatDay, todayInOntario } from "@/lib/dates";
import { emailConfigured, sendEmail } from "@/lib/email";
import { rentReminder } from "@/lib/rent-reminder";
import { amountBeforeLastPayment, amountOwing, isOverdue, monthOf, nextMonthOf, rentSchedule } from "@/lib/rent";

type Client = Awaited<ReturnType<typeof createClient>>;
type Lease = { id: string; start_date: string; end_date: string; monthly_rent: number };

// Adds the payments a lease is missing. Months that already have one are
// skipped, and the unique index settles two clicks at the same moment.
async function addMissingPayments(supabase: Client, leases: Lease[], includeMonth: (month: string) => boolean) {
  const { data: existing, error: readError } = await supabase
    .from("rent_payments")
    .select("lease_id, due_date")
    .in("lease_id", leases.map((l) => l.id));
  if (readError) return { error: readError.message };

  const taken = new Set((existing || []).map((p) => `${p.lease_id} ${monthOf(p.due_date)}`));
  const rows = leases.flatMap((lease) =>
    rentSchedule(lease)
      .filter((p) => includeMonth(monthOf(p.due_date)) && !taken.has(`${lease.id} ${monthOf(p.due_date)}`))
      .map((p) => ({ lease_id: lease.id, ...p }))
  );
  if (rows.length === 0) return { error: "Nothing to add: those payments already exist." };

  const { data, error } = await supabase
    .from("rent_payments")
    .upsert(rows, { onConflict: "lease_id,due_date", ignoreDuplicates: true })
    .select("id");
  if (error) return { error: error.message };
  return { success: true, count: data.length };
}

function revalidateRent() {
  revalidatePath("/dashboard/leases", "layout");
  revalidatePath("/dashboard/rent");
  revalidatePath("/dashboard");
}

export async function generatePaymentSchedule(leaseId: string, includePast = false) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: lease } = await supabase
    .from("leases")
    .select("id, start_date, end_date, monthly_rent, status")
    .eq("id", leaseId)
    .single();

  if (!lease) return { error: "Lease not found." };
  if (lease.status !== "active") return { error: "This lease is not active." };

  const thisMonth = monthOf(todayInOntario());
  const result = await addMissingPayments(supabase, [lease], (month) => includePast || month >= thisMonth);
  revalidateRent();
  return result;
}

export async function generateNextCycle() {
  await requireAdmin();
  const supabase = await createClient();

  const nextMonth = nextMonthOf(todayInOntario());
  const { data: activeLeases } = await supabase
    .from("leases")
    .select("id, start_date, end_date, monthly_rent")
    .eq("status", "active");

  const covering = (activeLeases || []).filter(
    (l) => monthOf(l.start_date) <= nextMonth && monthOf(l.end_date) >= nextMonth
  );
  if (covering.length === 0) return { error: "No active leases cover next month." };

  const result = await addMissingPayments(supabase, covering, (month) => month === nextMonth);
  revalidateRent();
  return result;
}

export async function confirmPayment(paymentId: string) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: payment } = await supabase
    .from("rent_payments")
    .select("amount_due, amount_paid, status")
    .eq("id", paymentId)
    .single();

  if (!payment) return { error: "Payment not found." };
  if (payment.status === "paid") return { error: "This payment is already confirmed." };

  const { data: updated, error } = await supabase
    .from("rent_payments")
    .update({
      admin_confirmed: true,
      status: "paid",
      amount_paid: payment.amount_due,
      amount_paid_before: payment.amount_paid,
      paid_date: todayInOntario(),
    })
    .eq("id", paymentId)
    .eq("status", payment.status)
    .eq("amount_paid", payment.amount_paid)
    .select("id");

  if (error) return { error: error.message };
  if (updated.length === 0) return { error: "This payment just changed. Reload and try again." };
  revalidateRent();
}

// Takes back the last confirmed or recorded payment. If the tenant had marked
// it paid, a confirmed payment returns to awaiting the landlord's check.
export async function undoPayment(paymentId: string) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: payment } = await supabase.from("rent_payments").select("*").eq("id", paymentId).single();
  if (!payment) return { error: "Payment not found." };
  const before = amountBeforeLastPayment(payment);
  if (before === null) return { error: "There is no recorded payment to undo." };

  const { data: updated, error } = await supabase
    .from("rent_payments")
    .update({
      amount_paid: before,
      amount_paid_before: null,
      status: before > 0 ? "partial" : "pending",
      admin_confirmed: false,
      ...(before === 0 && { paid_date: null }),
    })
    .eq("id", paymentId)
    .eq("status", payment.status)
    .eq("amount_paid", payment.amount_paid)
    .select("id");

  if (error) return { error: error.message };
  if (updated.length === 0) return { error: "This payment just changed. Reload and try again." };
  revalidateRent();
}

// Records money the landlord received, in full or in part.
export async function recordPayment(paymentId: string, amount: number) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: payment } = await supabase.from("rent_payments").select("*").eq("id", paymentId).single();
  if (!payment) return { error: "Payment not found." };

  const owing = amountOwing(payment);
  const received = Math.round(amount * 100) / 100;
  if (!(received > 0)) return { error: "Enter an amount above zero." };
  if (received > owing) return { error: `Only $${owing.toFixed(2)} is owing.` };

  const settled = received === owing;
  const { data: updated, error } = await supabase
    .from("rent_payments")
    .update({
      amount_paid: settled ? payment.amount_due : Math.round((Number(payment.amount_paid) + received) * 100) / 100,
      amount_paid_before: payment.amount_paid,
      status: settled ? "paid" : "partial",
      admin_confirmed: settled,
      // After a part payment the tenant can mark the rest as paid
      tenant_marked_paid: settled ? payment.tenant_marked_paid : false,
      paid_date: todayInOntario(),
    })
    .eq("id", paymentId)
    .eq("amount_paid", payment.amount_paid)
    .select("id");

  if (error) return { error: error.message };
  if (updated.length === 0) return { error: "This payment just changed. Reload and try again." };
  revalidateRent();
}

// The tenant said they paid but the money did not arrive.
export async function rejectPayment(paymentId: string) {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase
    .from("rent_payments")
    .update({ tenant_marked_paid: false })
    .eq("id", paymentId)
    .eq("admin_confirmed", false);

  if (error) return { error: error.message };
  revalidateRent();
}

// Emails the tenant about one overdue payment, at most once a day.
export async function sendRentReminder(paymentId: string) {
  const { user, profile } = await requireAdmin();
  if (!emailConfigured()) return { error: "Email is not set up, so nothing was sent." };
  const supabase = await createClient();
  const today = todayInOntario();

  const { data: payment } = await supabase
    .from("rent_payments")
    .select("*, leases(units(unit_name, properties(address)), users(full_name, email))")
    .eq("id", paymentId)
    .single();
  if (!payment) return { error: "Payment not found." };
  if (!isOverdue(payment, today)) return { error: "This payment is not overdue." };

  const tenant = payment.leases?.users;
  const unit = payment.leases?.units;
  if (!tenant?.email) return { error: "This tenant has no email address." };

  // Claimed before sending, so two clicks cannot send two emails, and only if
  // the payment is still as it was read above.
  const { data: claimed, error: claimError } = await supabase
    .from("rent_payments")
    .update({ reminded_on: today })
    .eq("id", paymentId)
    .eq("status", payment.status)
    .eq("amount_paid", payment.amount_paid)
    .eq("tenant_marked_paid", false)
    .or(`reminded_on.is.null,reminded_on.lt.${today}`)
    .select("id");
  if (claimError) return { error: claimError.message };
  if (claimed.length === 0) return { error: "Already reminded today, or the payment just changed. Reload to check." };

  const money = (value: number) => `$${value.toFixed(2)}`;
  const owing = amountOwing(payment);
  const received = Number(payment.amount_paid);
  const { error } = await sendEmail({
    to: tenant.email,
    replyTo: user.email,
    idempotencyKey: `rent-reminder/${paymentId}/${today}/${owing}`,
    ...rentReminder({
      tenantName: tenant.full_name,
      landlordName: profile?.full_name || "Your landlord",
      home: [unit?.unit_name, unit?.properties?.address].filter(Boolean).join(", ") || "your unit",
      dueDate: formatDay(payment.due_date),
      owing: money(owing),
      received: received > 0 ? money(received) : undefined,
    }),
  });
  if (error) {
    await supabase.from("rent_payments").update({ reminded_on: payment.reminded_on }).eq("id", paymentId);
    return { error };
  }
  revalidateRent();
}

export async function tenantMarkPaid(paymentId: string) {
  await requireAuth();
  const supabase = await createClient();

  // SECURITY DEFINER function: checks the caller owns the payment and only
  // sets tenant_marked_paid. Tenants have no UPDATE policy on rent_payments.
  const { error } = await supabase.rpc("mark_rent_paid", {
    payment_id: paymentId,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/rent");
  revalidatePath("/dashboard");
}
