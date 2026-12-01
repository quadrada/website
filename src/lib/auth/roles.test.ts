import { describe, expect, it } from "vitest";

import { canEditRecords, isAdmin, isStaffRole } from "./roles";

describe("canEditRecords", () => {
  it("lets secretaries and treasurers edit", () => {
    expect(canEditRecords(["secretario"])).toBe(true);
    expect(canEditRecords(["tesoureiro"])).toBe(true);
  });

  it("keeps the audit board read-only", () => {
    expect(canEditRecords(["conselho_fiscal"])).toBe(false);
  });

  it("denies users without roles", () => {
    expect(canEditRecords([])).toBe(false);
  });
});

describe("isAdmin", () => {
  it("is true only with the admin role", () => {
    expect(isAdmin(["admin", "tesoureiro"])).toBe(true);
    expect(isAdmin(["tesoureiro"])).toBe(false);
  });
});

describe("isStaffRole", () => {
  it("rejects unknown role names from form input", () => {
    expect(isStaffRole("presidente")).toBe(false);
    expect(isStaffRole("secretario")).toBe(true);
  });
});
