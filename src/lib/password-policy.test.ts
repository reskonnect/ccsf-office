import { describe, expect, test } from "bun:test";
import {
  getPasswordPolicyErrors,
  getPasswordRequirementResults,
  PASSWORD_MIN_LENGTH,
} from "./password-policy";

describe("password policy", () => {
  test("requires a 12-character mixed passphrase", () => {
    expect(PASSWORD_MIN_LENGTH).toBe(12);
    expect(getPasswordPolicyErrors("Short1!")).toContain("At least 12 characters");
    expect(getPasswordPolicyErrors("longpassword1!")).toContain("One uppercase letter");
    expect(getPasswordPolicyErrors("LONGPASSWORD1!")).toContain("One lowercase letter");
    expect(getPasswordPolicyErrors("LongPassword!!")).toContain("One number");
    expect(getPasswordPolicyErrors("LongPassword12")).toContain("One symbol");
  });

  test("accepts a password that meets every requirement", () => {
    const results = getPasswordRequirementResults("SaferCampus!2026");
    expect(results.every((requirement) => requirement.met)).toBe(true);
    expect(getPasswordPolicyErrors("SaferCampus!2026")).toEqual([]);
  });
});
