"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { todayInOntario } from "@/lib/dates";
import { rentSchedule } from "@/lib/rent";

type Client = Awaited<ReturnType<typeof createClient>>;

// Payments nobody has acted on yet, due after today
function untouchedFuturePayments(leaseId: string) {
  return { lease_id: leaseId, status: "pending", tenant_marked_paid: false, amount_paid: 0 };
}

// The unit is vacant once no active lease is left on it.
async function finishLease(supabase: Client, leaseId: string, unitId: string) {
  const { error: paymentError } = await supabase
    .from("rent_payments")
    .delete()
    .match(untouchedFuturePayments(leaseId))
    .gt("due_date", todayInOntario());
  if (paymentError) return paymentError.message;

  const { count } = await supabase
    .from("leases")
    .select("id", { count: "exact", head: true })
    .eq("unit_id", unitId)
    .eq("status", "active");
  if (count) return null;

  const { error } = await supabase.from("units").update({ status: "vacant" }).eq("id", unitId);
  return error?.message ?? null;
}

function revalidateLeases() {
  revalidatePath("/dashboard", "layout");
}

export async function updateLease(leaseId: string, formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const endDate = formData.get("end_date") as string;
  const monthlyRent = Number(formData.get("monthly_rent"));
  const depositAmount = Number(formData.get("deposit_amount"));
  const status = formData.get("status") as string;

  const { data: lease } = await supabase
    .from("leases")
    .select("unit_id, monthly_rent, start_date, end_date, status")
    .eq("id", leaseId)
    .single();

  if (!lease) return { error: "Lease not found" };
  if (lease.status !== "active") return { error: "This lease has ended and can no longer be edited." };
  if (endDate < lease.start_date) return { error: "The end date is before the start date." };
  if (!(monthlyRent >= 0) || !(depositAmount >= 0)) return { error: "Amounts cannot be negative." };

  const { error } = await supabase
    .from("leases")
    .update({
      end_date: endDate,
      monthly_rent: monthlyRent,
      deposit_amount: depositAmount,
      status,
    })
    .eq("id", leaseId);

  if (error) return { error: error.message };

  if (status !== "active") {
    const problem = await finishLease(supabase, leaseId, lease.unit_id);
    if (problem) return { error: problem };
  } else if (monthlyRent !== Number(lease.monthly_rent) || endDate !== lease.end_date) {
    // Bring payments that already exist in line with the new terms
    const schedule = new Map(
      rentSchedule({ start_date: lease.start_date, end_date: endDate, monthly_rent: monthlyRent })
        .map((p) => [p.due_date, p.amount_due])
    );
    const { data: future } = await supabase
      .from("rent_payments")
      .select("id, due_date, amount_due")
      .match(untouchedFuturePayments(leaseId))
      .gt("due_date", todayInOntario());

    for (const payment of future || []) {
      const amount = schedule.get(payment.due_date);
      if (amount === Number(payment.amount_due)) continue;
      const table = supabase.from("rent_payments");
      const { error: paymentError } = await (amount === undefined
        ? table.delete().eq("id", payment.id)
        : table.update({ amount_due: amount }).eq("id", payment.id));
      if (paymentError) return { error: paymentError.message };
    }
  }

  // Sync unit monthly_rent if the lease rent changed
  if (monthlyRent !== Number(lease.monthly_rent)) {
    await supabase
      .from("units")
      .update({ monthly_rent: monthlyRent })
      .eq("id", lease.unit_id);
  }

  revalidateLeases();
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

  if (!lease) return { error: "Lease not found" };

  const { error } = await supabase
    .from("leases")
    .update({ status: "terminated" })
    .eq("id", leaseId);

  if (error) return { error: error.message };

  const problem = await finishLease(supabase, leaseId, lease.unit_id);
  if (problem) return { error: problem };

  revalidateLeases();
  redirect("/dashboard/leases");
}
