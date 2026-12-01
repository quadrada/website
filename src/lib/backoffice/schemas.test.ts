import { describe, expect, it } from "vitest";

import { fieldErrors, memberSchema, paymentSchema } from "./schemas";

const VALID_MEMBER = {
  full_name: "  Maria Pires ",
  nickname: "",
  email: " Maria@Example.com ",
  phone: "",
  joined_on: "2020-01-15",
  status: "ativo",
  left_on: "",
  notes: "",
};

describe("memberSchema", () => {
  it("trims text, lowercases email and turns empty fields into null", () => {
    const member = memberSchema.parse(VALID_MEMBER);
    expect(member).toMatchObject({
      full_name: "Maria Pires",
      nickname: null,
      email: "maria@example.com",
      phone: null,
      left_on: null,
    });
  });

  it("requires a name", () => {
    const result = memberSchema.safeParse({ ...VALID_MEMBER, full_name: "  " });
    expect(result.success).toBe(false);
    expect(fieldErrors(result.error!)).toHaveProperty("full_name", "O nome é obrigatório.");
  });

  it("only accepts a leaving date for members who left", () => {
    const result = memberSchema.safeParse({ ...VALID_MEMBER, left_on: "2026-03-31" });
    expect(fieldErrors(result.error!)).toHaveProperty("left_on");
  });
});

describe("paymentSchema", () => {
  const VALID_PAYMENT = {
    member_id: "7",
    first_month: "2026-03",
    month_count: "6",
    paid_on: "2026-03-02",
    method: "transferencia",
    notes: "",
  };

  it("turns the month picker value into the first day of the month", () => {
    expect(paymentSchema.parse(VALID_PAYMENT)).toMatchObject({
      member_id: 7,
      first_month: "2026-03-01",
      month_count: 6,
    });
  });

  it("rejects more than three years at once", () => {
    const result = paymentSchema.safeParse({ ...VALID_PAYMENT, month_count: "37" });
    expect(fieldErrors(result.error!)).toHaveProperty("month_count");
  });
});
