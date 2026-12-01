"use client";

import { useActionState, useState } from "react";

import { SubmitButton } from "@/components/ui/SubmitButton";
import ui from "@/components/ui/ui.module.css";
import { addMonths, formatEuro, formatMonth } from "@/lib/months";

import { recordPayment, type FormState } from "../actions";
import { Field } from "./Field";

type PaymentFormProps = {
  memberId: number;
  /** ISO month the payment starts from by default (the first unpaid month). */
  suggestedFirstMonth: string;
  today: string;
  monthlyFee: number;
  methods: { code: string; label: string }[];
};

export function PaymentForm({
  memberId,
  suggestedFirstMonth,
  today,
  monthlyFee,
  methods,
}: PaymentFormProps) {
  const [state, formAction] = useActionState<FormState, FormData>(recordPayment, {});
  const [firstMonth, setFirstMonth] = useState(suggestedFirstMonth.slice(0, 7));
  const [monthCount, setMonthCount] = useState(1);
  const errors = state.errors ?? {};

  const isValidSelection = /^\d{4}-\d{2}$/.test(firstMonth) && monthCount >= 1;
  const lastMonth = isValidSelection ? addMonths(`${firstMonth}-01`, monthCount - 1) : null;

  return (
    <form action={formAction} className={ui.stack}>
      <input type="hidden" name="member_id" value={memberId} />
      <div className={ui.grid2}>
        <Field id="first_month" label="Primeiro mês" error={errors.first_month}>
          {(aria) => (
            <input
              className={ui.input}
              id="first_month"
              name="first_month"
              type="month"
              value={firstMonth}
              onChange={(event) => setFirstMonth(event.target.value)}
              required
              {...aria}
            />
          )}
        </Field>
        <Field id="month_count" label="Número de meses" error={errors.month_count}>
          {(aria) => (
            <input
              className={ui.input}
              id="month_count"
              name="month_count"
              type="number"
              min={1}
              max={36}
              value={monthCount}
              onChange={(event) => setMonthCount(Number(event.target.value))}
              required
              {...aria}
            />
          )}
        </Field>
        <Field id="paid_on" label="Data do pagamento" error={errors.paid_on}>
          {(aria) => (
            <input
              className={ui.input}
              id="paid_on"
              name="paid_on"
              type="date"
              defaultValue={today}
              max={today}
              required
              {...aria}
            />
          )}
        </Field>
        <Field id="method" label="Forma de pagamento" error={errors.method}>
          {(aria) => (
            <select className={ui.input} id="method" name="method" required {...aria}>
              {methods.map((method) => (
                <option key={method.code} value={method.code}>
                  {method.label}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <Field id="payment_notes" label="Observações" error={errors.notes}>
        {(aria) => <input className={ui.input} id="payment_notes" name="notes" {...aria} />}
      </Field>

      {lastMonth && (
        <p className={ui.notice} aria-live="polite">
          {monthCount === 1
            ? `Paga ${formatMonth(`${firstMonth}-01`)}`
            : `Paga de ${formatMonth(`${firstMonth}-01`)} a ${formatMonth(lastMonth)}`}{" "}
          — <strong>{formatEuro(monthCount * monthlyFee)}</strong>
        </p>
      )}

      <div className={ui.row}>
        <SubmitButton>Registar pagamento</SubmitButton>
        {state.message && <p role="status">{state.message}</p>}
      </div>
    </form>
  );
}
