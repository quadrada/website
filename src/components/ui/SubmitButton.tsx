"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

import styles from "./ui.module.css";

type SubmitButtonProps = {
  children: ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "danger";
  small?: boolean;
  name?: string;
  value?: string;
  /** Submits even when required fields are empty (e.g. "send a new code"). */
  skipValidation?: boolean;
  /** Asks the user to confirm before submitting (for deletions). */
  confirmMessage?: string;
};

const VARIANT_CLASS = {
  primary: styles.button,
  secondary: styles.buttonSecondary,
  danger: styles.buttonDanger,
};

export function SubmitButton({
  children,
  pendingLabel = "A guardar…",
  variant = "primary",
  small = false,
  name,
  value,
  skipValidation = false,
  confirmMessage,
}: SubmitButtonProps) {
  const { pending, data } = useFormStatus();
  const isThisButtonPending = pending && (!name || data?.get(name) === value);
  const className = small
    ? `${VARIANT_CLASS[variant]} ${styles.buttonSmall}`
    : VARIANT_CLASS[variant];

  return (
    <button
      className={className}
      type="submit"
      name={name}
      value={value}
      formNoValidate={skipValidation}
      disabled={pending}
      aria-disabled={pending}
      onClick={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) event.preventDefault();
      }}
    >
      {isThisButtonPending ? pendingLabel : children}
    </button>
  );
}
