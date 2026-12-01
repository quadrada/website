"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/components/ui/SubmitButton";
import ui from "@/components/ui/ui.module.css";
import type { Member } from "@/lib/backoffice/queries";

import { saveMember, type FormState } from "../actions";
import { Field } from "./Field";

const STATUS_OPTIONS = [
  { value: "ativo", label: "Ativo" },
  { value: "suspenso", label: "Suspenso" },
  { value: "saiu", label: "Saiu" },
];

export function MemberForm({ member }: { member?: Member }) {
  const [state, formAction] = useActionState<FormState, FormData>(saveMember, {});
  const errors = state.errors ?? {};

  return (
    <form action={formAction} className={ui.stack} noValidate>
      {member && <input type="hidden" name="id" value={member.id} />}

      <div className={ui.grid2}>
        <Field id="full_name" label="Nome completo" error={errors.full_name}>
          {(aria) => (
            <input
              className={ui.input}
              id="full_name"
              name="full_name"
              defaultValue={member?.full_name}
              autoComplete="off"
              required
              {...aria}
            />
          )}
        </Field>
        <Field
          id="nickname"
          label="Alcunha"
          hint="Como é conhecido no dia a dia (opcional)."
          error={errors.nickname}
        >
          {(aria) => (
            <input
              className={ui.input}
              id="nickname"
              name="nickname"
              defaultValue={member?.nickname ?? ""}
              autoComplete="off"
              {...aria}
            />
          )}
        </Field>
        <Field id="email" label="Email" error={errors.email}>
          {(aria) => (
            <input
              className={ui.input}
              id="email"
              name="email"
              type="email"
              defaultValue={member?.email ?? ""}
              autoComplete="off"
              {...aria}
            />
          )}
        </Field>
        <Field id="phone" label="Telemóvel" error={errors.phone}>
          {(aria) => (
            <input
              className={ui.input}
              id="phone"
              name="phone"
              type="tel"
              defaultValue={member?.phone ?? ""}
              autoComplete="off"
              {...aria}
            />
          )}
        </Field>
        <Field id="joined_on" label="Data de entrada" error={errors.joined_on}>
          {(aria) => (
            <input
              className={ui.input}
              id="joined_on"
              name="joined_on"
              type="date"
              defaultValue={member?.joined_on ?? ""}
              {...aria}
            />
          )}
        </Field>
        <Field id="status" label="Estado" error={errors.status}>
          {(aria) => (
            <select
              className={ui.input}
              id="status"
              name="status"
              defaultValue={member?.status ?? "ativo"}
              {...aria}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field id="left_on" label="Data de saída" hint="Só para quem saiu." error={errors.left_on}>
          {(aria) => (
            <input
              className={ui.input}
              id="left_on"
              name="left_on"
              type="date"
              defaultValue={member?.left_on ?? ""}
              {...aria}
            />
          )}
        </Field>
      </div>

      <Field id="notes" label="Observações" error={errors.notes}>
        {(aria) => (
          <textarea
            className={ui.input}
            id="notes"
            name="notes"
            defaultValue={member?.notes ?? ""}
            {...aria}
          />
        )}
      </Field>

      <div className={ui.row}>
        <SubmitButton>{member ? "Guardar alterações" : "Adicionar sócio"}</SubmitButton>
        {state.message && <p role="status">{state.message}</p>}
      </div>
    </form>
  );
}
