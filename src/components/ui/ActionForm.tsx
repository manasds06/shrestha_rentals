"use client";

import { startTransition, useActionState } from "react";

export type FormResult = { error?: string } | void;

// A form for server actions that shows the error the action returns. React
// clears a form once its action has run, so it is submitted by hand to keep
// what was typed when there is an error.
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
  const [result, formAction] = useActionState(action, undefined);
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className={className}
      style={style}
    >
      {children}
      {result?.error && (
        <p role="alert" style={{ fontSize: 13, fontWeight: 500, padding: "8px 12px", border: "1px solid var(--rule-strong)", borderRadius: 6 }}>
          {result.error}
        </p>
      )}
    </form>
  );
}
