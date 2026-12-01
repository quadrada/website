"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/components/ui/SubmitButton";
import ui from "@/components/ui/ui.module.css";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, STAFF_ROLES } from "@/lib/auth/roles";

import { grantRole, type FormState } from "../actions";
import { Field } from "./Field";

export function StaffForm() {
  const [state, formAction] = useActionState<FormState, FormData>(grantRole, {});
  const errors = state.errors ?? {};

  return (
    <form action={formAction} className={ui.stack}>
      <div className={ui.grid2}>
        <Field
          id="staff_email"
          label="Email"
          hint="A pessoa entra com um código enviado para este email."
          error={errors.email}
        >
          {(aria) => (
            <input
              className={ui.input}
              id="staff_email"
              name="email"
              type="email"
              autoComplete="off"
              required
              {...aria}
            />
          )}
        </Field>
        <Field id="staff_role" label="Papel" error={errors.role}>
          {(aria) => (
            <select
              className={ui.input}
              id="staff_role"
              name="role"
              defaultValue="secretario"
              {...aria}
            >
              {STAFF_ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]} — {ROLE_DESCRIPTIONS[role]}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <div className={ui.row}>
        <SubmitButton>Dar acesso</SubmitButton>
        {state.message && <p role="status">{state.message}</p>}
      </div>
    </form>
  );
}
