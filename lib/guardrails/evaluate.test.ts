import { describe, expect, it } from "vitest";
import { evaluateGuardrails } from "./evaluate";
import type { GuardrailRule } from "./types";

const keywordRule: GuardrailRule = {
  id: "block-secret",
  pattern: "SECRET",
  isRegex: false,
  message: "Secrets are not allowed",
};

const regexRule: GuardrailRule = {
  id: "block-email",
  pattern: "[a-z]+@[a-z]+\\.[a-z]+",
  isRegex: true,
  message: "Email addresses are not allowed",
};

describe("evaluateGuardrails", () => {
  it("matches keyword rules case-insensitively", () => {
    const match = evaluateGuardrails("please share the secret code", [keywordRule]);
    expect(match?.ruleId).toBe("block-secret");
  });

  it("returns null when no rules match", () => {
    expect(evaluateGuardrails("hello world", [keywordRule])).toBeNull();
  });

  it("matches regex rules", () => {
    const match = evaluateGuardrails("contact me at test@example.com", [regexRule]);
    expect(match?.ruleId).toBe("block-email");
  });

  it("evaluates rules in order and returns first match", () => {
    const match = evaluateGuardrails("SECRET test@example.com", [
      keywordRule,
      regexRule,
    ]);
    expect(match?.ruleId).toBe("block-secret");
  });
});
