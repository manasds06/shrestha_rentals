"use client";

import { startTransition, useState } from "react";

export default function MessageForm({
  action,
}: {
  action: (formData: FormData) => Promise<{ error?: string } | void>;
}) {
  const [error, setError] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const formData = new FormData(form);
        startTransition(async () => {
          const result = await action(formData);
          setError(result?.error ? "Your message was not sent. Please try again." : "");
          if (!result?.error) form.reset();
        });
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
