"use client";

import { useState } from "react";
import { confirmPayment, recordPayment, rejectPayment, sendRentReminder } from "./actions";

const small = { padding: "5px 14px", fontSize: 12 };

export default function RentActions({
  paymentId,
  awaiting,
  owing,
  reminder,
}: {
  paymentId: string;
  awaiting: boolean;
  owing: number;
  // Only for overdue payments
  reminder?: { tenant: string; configured: boolean; sentToday: boolean };
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(owing));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<{ error?: string } | void>) {
    setBusy(true);
    setError("");
    const result = await action();
    setBusy(false);
    if (result?.error) setError(result.error);
    else setOpen(false);
  }

  return (
    <div style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
      {open ? (
        <>
          <input
            type="number" step="0.01" min="0.01" max={owing} value={amount} aria-label="Amount received"
            onChange={(e) => setAmount(e.target.value)} style={{ width: 110, padding: "5px 8px", fontSize: 12 }}
          />
          <button disabled={busy} className="btn btn-primary" style={small} onClick={() => run(() => recordPayment(paymentId, Number(amount)))}>Save</button>
          <button disabled={busy} className="btn btn-ghost" style={small} onClick={() => setOpen(false)}>Cancel</button>
        </>
      ) : (
        <>
          {awaiting && (
            <>
              <button disabled={busy} className="btn btn-primary" style={small} onClick={() => run(() => confirmPayment(paymentId))}>Confirm</button>
              <button disabled={busy} className="btn btn-ghost" style={small} onClick={() => run(() => rejectPayment(paymentId))}>Not received</button>
            </>
          )}
          <button disabled={busy} className="btn btn-ghost" style={small} onClick={() => { setAmount(String(owing)); setOpen(true); }}>Record payment</button>
          {reminder && (
            <button
              disabled={busy || !reminder.configured || reminder.sentToday}
              title={reminder.configured ? undefined : "Email is not set up yet. See the README."}
              className="btn btn-ghost" style={small}
              onClick={() => {
                if (confirm(`Email a rent reminder to ${reminder.tenant}?`)) run(() => sendRentReminder(paymentId));
              }}
            >
              {reminder.sentToday ? "Reminded today" : "Remind"}
            </button>
          )}
        </>
      )}
      {error && <span role="alert" style={{ fontSize: 12, fontWeight: 500 }}>{error}</span>}
    </div>
  );
}
