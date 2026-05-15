"use client";

import { useRef } from "react";

export default function MessageForm({
  action,
}: {
  action: (formData: FormData) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={(formData) => {
        action(formData);
        formRef.current?.reset();
      }}
      style={{ display: "flex", gap: 12 }}
    >
      <textarea
        name="content"
        required
        rows={2}
        placeholder="Type your message..."
        style={{ flex: 1, resize: "none" }}
      />
      <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-end" }}>
        Send
      </button>
    </form>
  );
}
