import test from "node:test";
import assert from "node:assert/strict";
import { amountBeforeLastPayment, rentSchedule, paymentState, summarizePayments, amountOwing, nextMonthOf } from "../src/lib/rent.ts";
import { todayInOntario, addDays, daysBetween, formatDay } from "../src/lib/dates.ts";

const lease = (start_date, end_date, monthly_rent = 3000) => ({ start_date, end_date, monthly_rent });
const payment = (over) => ({ due_date: "2026-06-01", amount_due: 1000, amount_paid: 0, status: "pending", tenant_marked_paid: false, admin_confirmed: false, ...over });

test("a full-year lease is twelve full payments due on the 1st", () => {
  const periods = rentSchedule(lease("2026-01-01", "2026-12-31"));
  assert.equal(periods.length, 12);
  assert.ok(periods.every((p) => p.due_date.endsWith("-01") && p.amount_due === 3000));
});

test("a mid-month start and end are charged by the day", () => {
  assert.deepEqual(rentSchedule(lease("2026-06-16", "2026-08-10", 3100)), [
    { due_date: "2026-06-16", amount_due: 1550 },
    { due_date: "2026-07-01", amount_due: 3100 },
    { due_date: "2026-08-01", amount_due: 1000 },
  ]);
});

test("handles leap years, new year, one-day and backwards leases", () => {
  assert.equal(rentSchedule(lease("2028-02-01", "2028-02-29"))[0].amount_due, 3000);
  assert.deepEqual(rentSchedule(lease("2026-12-01", "2027-01-31")).map((p) => p.due_date), ["2026-12-01", "2027-01-01"]);
  assert.deepEqual(rentSchedule(lease("2026-06-30", "2026-06-30")), [{ due_date: "2026-06-30", amount_due: 100 }]);
  assert.deepEqual(rentSchedule(lease("2026-06-30", "2026-06-01")), []);
  assert.equal(nextMonthOf("2026-12-24"), "2027-01");
});

test("payment state follows the due date", () => {
  assert.equal(paymentState(payment(), "2026-06-01"), "pending");
  assert.equal(paymentState(payment(), "2026-06-02"), "late");
  assert.equal(paymentState(payment({ tenant_marked_paid: true }), "2026-06-02"), "awaiting");
  assert.equal(paymentState(payment({ status: "partial", amount_paid: 400 }), "2026-06-02"), "partial");
  assert.equal(paymentState(payment({ status: "paid", admin_confirmed: true }), "2026-06-02"), "paid");
  assert.equal(amountOwing(payment({ amount_due: 0.3, amount_paid: 0.1 })), 0.2);
});

test("undo goes back to the amount before the last recorded payment", () => {
  assert.equal(amountBeforeLastPayment(payment()), null);
  assert.equal(amountBeforeLastPayment(payment({ status: "paid", amount_paid: 1000, amount_paid_before: 400 })), 400);
  assert.equal(amountBeforeLastPayment(payment({ status: "partial", amount_paid: 400, amount_paid_before: 0 })), 0);
  assert.equal(amountBeforeLastPayment(payment({ status: "partial", amount_paid: 400, amount_paid_before: null })), null);
  assert.equal(amountBeforeLastPayment(payment({ status: "paid", amount_paid: 1000 })), 0);
});

test("the summary counts overdue rent from every month, and only what is still owed", () => {
  const s = summarizePayments([
    payment({ due_date: "2026-05-01" }),
    payment({ status: "partial", amount_paid: 400 }),
    payment({ status: "paid", amount_paid: 1000, admin_confirmed: true }),
    payment({ due_date: "2026-07-01" }),
  ], "2026-06-10");
  assert.equal(s.overdue, 1600);
  assert.equal(s.overdueCount, 2);
  assert.equal(s.overdueThisMonth, 600);
  assert.equal(s.expected, 2000);
  assert.equal(s.confirmed, 1400);
  assert.equal(s.paidCount, 1);
});

test("days are Ontario days, whatever the server's time zone", () => {
  assert.equal(todayInOntario(new Date("2026-06-02T01:00:00Z")), "2026-06-01");
  assert.equal(formatDay("2026-06-01"), "Jun 01, 2026");
  assert.equal(daysBetween("2026-03-07", "2026-03-09"), 2);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});
