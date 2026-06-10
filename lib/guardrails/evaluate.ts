import type { GuardrailMatch, GuardrailRule } from "./types";

export function evaluateGuardrails(
  text: string,
  rules: GuardrailRule[],
): GuardrailMatch | null {
  for (const rule of rules) {
    const match = rule.isRegex
      ? matchRegex(text, rule)
      : matchKeyword(text, rule);

    if (match) {
      return match;
    }
  }

  return null;
}

function matchKeyword(text: string, rule: GuardrailRule): GuardrailMatch | null {
  const index = text.toLowerCase().indexOf(rule.pattern.toLowerCase());
  if (index === -1) {
    return null;
  }

  return {
    ruleId: rule.id,
    pattern: rule.pattern,
    message: rule.message,
    matchedText: text.slice(index, index + rule.pattern.length),
  };
}

function matchRegex(text: string, rule: GuardrailRule): GuardrailMatch | null {
  try {
    const regex = new RegExp(rule.pattern, "i");
    const match = text.match(regex);
    if (!match) {
      return null;
    }

    return {
      ruleId: rule.id,
      pattern: rule.pattern,
      message: rule.message,
      matchedText: match[0] ?? "",
    };
  } catch {
    return null;
  }
}

export function formatGuardrailBlockMessage(
  blockMessage: string,
  match: GuardrailMatch,
): string {
  return `${blockMessage} (${match.message})`;
}
