import { z } from "zod";

import { STAFF_ROLES } from "@/lib/auth/roles";

const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null)
  .nullable();

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.");
const optionalDate = z
  .string()
  .trim()
  .transform((value) => value || null)
  .pipe(isoDate.nullable());

export const memberSchema = z
  .object({
    full_name: z.string().trim().min(1, "O nome é obrigatório."),
    nickname: optionalText,
    email: z
      .string()
      .trim()
      .toLowerCase()
      .transform((value) => value || null)
      .pipe(z.email("Email inválido.").nullable()),
    phone: optionalText,
    joined_on: optionalDate,
    status: z.enum(["ativo", "suspenso", "saiu"]),
    left_on: optionalDate,
    notes: optionalText,
  })
  .refine((member) => member.left_on === null || member.status === "saiu", {
    path: ["left_on"],
    message: "A data de saída só se aplica a quem saiu.",
  });

export type MemberInput = z.infer<typeof memberSchema>;

const MAX_MONTHS_PER_PAYMENT = 36;

export const paymentSchema = z.object({
  member_id: z.coerce.number().int().positive(),
  first_month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Escolhe o primeiro mês.")
    .transform((month) => `${month}-01`),
  month_count: z.coerce
    .number()
    .int("Número de meses inválido.")
    .min(1, "Pelo menos 1 mês.")
    .max(MAX_MONTHS_PER_PAYMENT, `No máximo ${MAX_MONTHS_PER_PAYMENT} meses de cada vez.`),
  paid_on: isoDate,
  method: z.string().min(1, "Escolhe a forma de pagamento."),
  notes: optionalText,
});

export const staffSchema = z.object({
  email: z.email("Email inválido.").trim().toLowerCase(),
  role: z.enum(STAFF_ROLES),
});

/** Form fields as strings (empty when missing), ready for a zod schema. */
export function formFields(formData: FormData, names: readonly string[]): Record<string, string> {
  return Object.fromEntries(
    names.map((name) => {
      const value = formData.get(name);
      return [name, typeof value === "string" ? value : ""];
    }),
  );
}

export type FieldErrors = Partial<Record<string, string>>;

/** First error message per field, for showing next to each input. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    errors[field] ??= issue.message;
  }
  return errors;
}
