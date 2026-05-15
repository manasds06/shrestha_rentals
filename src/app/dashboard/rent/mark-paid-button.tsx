"use client";

import { tenantMarkPaid } from "./actions";

export default function MarkPaidButton({ paymentId }: { paymentId: string }) {
  async function handleMark() {
    await tenantMarkPaid(paymentId);
  }

  return (
    <button onClick={handleMark} className="btn btn-ghost" style={{ padding: "5px 14px", fontSize: 12 }}>
      Mark paid
    </button>
  );
}
