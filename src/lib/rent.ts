type LeaseTerms = { start_date: string; end_date: string; monthly_rent: number };
export type RentPeriod = { due_date: string; amount_due: number };

const pad = (n: number) => String(n).padStart(2, "0");

export const monthOf = (day: string) => day.slice(0, 7);

export function nextMonthOf(day: string): string {
  const [year, month] = day.split("-").map(Number);
  return month === 12 ? `${year + 1}-01` : `${year}-${pad(month + 1)}`;
}

// One payment per calendar month, due on the 1st. A lease that starts or ends
// part-way through a month pays for the days it covers, and a mid-month start
// is due on the start date.
export function rentSchedule(lease: LeaseTerms): RentPeriod[] {
  const periods: RentPeriod[] = [];
  if (lease.end_date < lease.start_date) return periods;

  const lastMonth = monthOf(lease.end_date);
  for (let month = monthOf(lease.start_date); month <= lastMonth; month = nextMonthOf(month)) {
    const [year, monthNumber] = month.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const firstDay = month === monthOf(lease.start_date) ? Number(lease.start_date.slice(8)) : 1;
    const lastDay = month === lastMonth ? Number(lease.end_date.slice(8)) : daysInMonth;
    const days = lastDay - firstDay + 1;
    periods.push({
      due_date: `${month}-${pad(firstDay)}`,
      amount_due: Math.round(((lease.monthly_rent * days) / daysInMonth) * 100) / 100,
    });
  }
  return periods;
}

export type Payment = {
  due_date: string;
  amount_due: number;
  amount_paid: number;
  amount_paid_before?: number | null;
  status: string;
  tenant_marked_paid: boolean;
  admin_confirmed: boolean;
};
export type PaymentState = "paid" | "awaiting" | "partial" | "late" | "pending";

// Nothing in the database flips a payment to "late" as days pass, so the state
// shown is always worked out from the due date.
export function paymentState(payment: Payment, today: string): PaymentState {
  if (payment.status === "paid") return "paid";
  if (payment.tenant_marked_paid && !payment.admin_confirmed) return "awaiting";
  if (payment.status === "partial") return "partial";
  return payment.due_date < today ? "late" : "pending";
}

// Past due with money still owing. A payment the tenant says they sent is not
// overdue until the landlord has checked it.
export function isOverdue(payment: Payment, today: string): boolean {
  const state = paymentState(payment, today);
  return state === "late" || (state === "partial" && payment.due_date < today);
}

export const amountOwing = (payment: Payment) =>
  Math.round((Number(payment.amount_due) - Number(payment.amount_paid)) * 100) / 100;

// The amount an undo goes back to, or null if there is nothing to undo. A paid
// row without a stored amount was settled before amounts were kept.
export function amountBeforeLastPayment(payment: Payment): number | null {
  if (payment.amount_paid_before != null) return Number(payment.amount_paid_before);
  return payment.status === "paid" ? 0 : null;
}

export function summarizePayments(payments: Payment[], today: string) {
  const summary = {
    expected: 0, confirmed: 0, awaiting: 0, overdue: 0, overdueThisMonth: 0,
    totalCount: 0, paidCount: 0, awaitingCount: 0, overdueCount: 0,
  };
  for (const payment of payments) {
    const state = paymentState(payment, today);
    // Overdue covers every month. The rest describe the current month.
    if (isOverdue(payment, today)) {
      summary.overdue += amountOwing(payment);
      summary.overdueCount++;
    }
    if (monthOf(payment.due_date) !== monthOf(today)) continue;
    summary.totalCount++;
    summary.expected += Number(payment.amount_due);
    summary.confirmed += Number(payment.amount_paid);
    if (payment.due_date < today && state !== "paid" && state !== "awaiting") {
      summary.overdueThisMonth += amountOwing(payment);
    }
    if (state === "paid") summary.paidCount++;
    if (state === "awaiting") {
      summary.awaiting += amountOwing(payment);
      summary.awaitingCount++;
    }
  }
  return summary;
}
