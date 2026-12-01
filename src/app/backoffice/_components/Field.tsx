import type { ReactNode } from "react";

import ui from "@/components/ui/ui.module.css";

type FieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  /** Renders the control; receives the aria props that link it to its hint or error. */
  children: (describedBy: { "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
};

export function Field({ id, label, error, hint, children }: FieldProps) {
  const messageId = `${id}-message`;
  return (
    <div className={ui.field}>
      <label className={ui.label} htmlFor={id}>
        {label}
      </label>
      {children({
        "aria-describedby": error || hint ? messageId : undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {error ? (
        <p className={ui.error} id={messageId}>
          {error}
        </p>
      ) : (
        hint && (
          <p className={ui.hint} id={messageId}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}
