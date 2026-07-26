import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 12;

export const PASSWORD_REQUIREMENTS = [
  {
    id: "length",
    label: `At least ${PASSWORD_MIN_LENGTH} characters`,
    test: (password: string) => password.length >= PASSWORD_MIN_LENGTH,
  },
  {
    id: "lowercase",
    label: "One lowercase letter",
    test: (password: string) => /[a-z]/.test(password),
  },
  {
    id: "uppercase",
    label: "One uppercase letter",
    test: (password: string) => /[A-Z]/.test(password),
  },
  {
    id: "number",
    label: "One number",
    test: (password: string) => /\d/.test(password),
  },
  {
    id: "symbol",
    label: "One symbol",
    test: (password: string) => /[^A-Za-z0-9]/.test(password),
  },
] as const;

export function getPasswordRequirementResults(password: string) {
  return PASSWORD_REQUIREMENTS.map((requirement) => ({
    id: requirement.id,
    label: requirement.label,
    met: requirement.test(password),
  }));
}

export function getPasswordPolicyErrors(password: string) {
  return getPasswordRequirementResults(password)
    .filter((requirement) => !requirement.met)
    .map((requirement) => requirement.label);
}

export const strongPasswordSchema = z.string().superRefine((password, context) => {
  for (const message of getPasswordPolicyErrors(password)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message,
    });
  }
});
