"use client";

import { confirmPayment } from "./actions";

export default function ConfirmButton({ paymentId }: { paymentId: string }) {
  async function handleConfirm() {
    await confirmPayment(paymentId);
  }

  return (
    <button onClick={handleConfirm} className="btn btn-accent" style={{ padding: "5px 14px", fontSize: 12 }}>
      Confirm
    </button>
  );
}
