import { describe, expect, it } from "vitest";

import { describeAuditEntry, describeChanges } from "./audit";

describe("describeAuditEntry", () => {
  it("names the member that was added", () => {
    const entry = {
      table_name: "members",
      action: "INSERT",
      old_data: null,
      new_data: { full_name: "Maria Pires" },
    };
    expect(describeAuditEntry(entry)).toBe("Sócio adicionado: Maria Pires");
  });

  it("names the month that stopped being paid when a payment is deleted", () => {
    const entry = {
      table_name: "fee_payment_months",
      action: "DELETE",
      old_data: { month: "2026-03-01" },
      new_data: null,
    };
    expect(describeAuditEntry(entry)).toBe("Quota de março de 2026 deixou de estar paga");
  });

  it("uses role labels for access changes", () => {
    const entry = {
      table_name: "staff_roles",
      action: "INSERT",
      old_data: null,
      new_data: { role: "conselho_fiscal" },
    };
    expect(describeAuditEntry(entry)).toBe("Acesso dado: Conselho Fiscal");
  });
});

describe("describeChanges", () => {
  it("lists only fields that changed, ignoring timestamps", () => {
    const entry = {
      table_name: "members",
      action: "UPDATE",
      old_data: { full_name: "Maria", email: null, updated_at: "a" },
      new_data: { full_name: "Maria", email: "maria@example.com", updated_at: "b" },
    };
    expect(describeChanges(entry)).toEqual(["email: — → maria@example.com"]);
  });

  it("returns nothing for inserts", () => {
    const entry = { table_name: "members", action: "INSERT", old_data: null, new_data: {} };
    expect(describeChanges(entry)).toEqual([]);
  });
});
