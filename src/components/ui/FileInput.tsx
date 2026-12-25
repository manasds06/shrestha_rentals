"use client";

import { fileTooBig, MAX_UPLOAD_MB } from "@/lib/uploads";

// Says a file is too big before it is sent. An oversized request is cut off by
// the server and would show an error page instead of a message.
export default function FileInput({ name, accept, required }: { name: string; accept?: string; required?: boolean }) {
  return (
    <>
      <input
        id={name} name={name} type="file" accept={accept} required={required}
        onChange={(event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          input.setCustomValidity(file ? fileTooBig(file) : "");
          input.reportValidity();
        }}
      />
      <p className="muted" style={{ fontSize: 12, marginTop: 4 }}>Up to {MAX_UPLOAD_MB} MB.</p>
    </>
  );
}
