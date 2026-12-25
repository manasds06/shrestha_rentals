"use client";

import { useFormState } from "react-dom";

export type FormResult = { error?: string } | void;

// A form for server actions that shows the error the action returns.
export default function ActionForm({
  action,
  children,
  className,
  style,
}: {
  action: (previous: FormResult, formData: FormData) => Promise<FormResult>;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [result, formAction] = useFormState(action, undefined);
  return (
    <form action={formAction} className={className} style={style}>
      {children}
      {result?.error && (
        <p role="alert" style={{ fontSize: 13, fontWeight: 500, padding: "8px 12px", border: "1px solid var(--rule-strong)", borderRadius: 6 }}>
          {result.error}
        </p>
      )}
    </form>
  );
}
