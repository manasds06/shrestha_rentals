"use client";

import { useRef, useState } from "react";

export default function MessageForm({
  action,
}: {
  action: (formData: FormData) => Promise<{ error?: string } | void>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        const result = await action(formData);
        setError(result?.error ? "Your message was not sent. Please try again." : "");
        if (!result?.error) formRef.current?.reset();
      }}
      style={{ display: "flex", flexWrap: "wrap", gap: 12 }}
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
      {error && <p role="alert" style={{ width: "100%", fontSize: 13, fontWeight: 500 }}>{error}</p>}
    </form>
  );
}
