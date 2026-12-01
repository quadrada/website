"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/components/ui/SubmitButton";
import ui from "@/components/ui/ui.module.css";

import { submitLogin, type LoginState } from "./actions";

const INITIAL_STATE: LoginState = { step: "email" };

export function LoginForm() {
  const [state, formAction] = useActionState(submitLogin, INITIAL_STATE);

  if (state.step === "code") {
    return (
      <form action={formAction} className={ui.stack} key="code">
        <p role="status">
          Se <strong>{state.email}</strong> tiver acesso, enviámos-lhe um código de 6 algarismos.
          Pode demorar um minuto a chegar.
        </p>
        <input type="hidden" name="email" value={state.email} />
        <div className={ui.field}>
          <label className={ui.label} htmlFor="code">
            Código
          </label>
          <input
            className={`${ui.input} ${ui.codeInput}`}
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            required
            autoFocus
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? "code-error" : undefined}
          />
          {state.error && (
            <p className={ui.error} id="code-error" role="alert">
              {state.error}
            </p>
          )}
        </div>
        <SubmitButton name="intent" value="verify" pendingLabel="A verificar…">
          Entrar
        </SubmitButton>
        <SubmitButton
          name="intent"
          value="send"
          variant="secondary"
          pendingLabel="A enviar…"
          skipValidation
        >
          Enviar novo código
        </SubmitButton>
      </form>
    );
  }

  return (
    <form action={formAction} className={ui.stack} key="email">
      <div className={ui.field}>
        <label className={ui.label} htmlFor="email">
          Email
        </label>
        <input
          className={ui.input}
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email}
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "email-error" : "email-hint"}
        />
        {state.error ? (
          <p className={ui.error} id="email-error" role="alert">
            {state.error}
          </p>
        ) : (
          <p className={ui.hint} id="email-hint">
            Enviamos-te um código por email. Não há palavra-passe.
          </p>
        )}
      </div>
      <SubmitButton name="intent" value="send" pendingLabel="A enviar…">
        Receber código
      </SubmitButton>
    </form>
  );
}
