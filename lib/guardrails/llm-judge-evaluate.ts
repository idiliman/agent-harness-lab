import type { LlmJudgeConfig, LlmJudgeRunner } from "./llm-judge";
import type { GuardrailMatch } from "./types";

export async function evaluateLlmJudgeGuardrail(input: {
  content: string;
  phase: "input" | "output";
  config: LlmJudgeConfig;
  runJudge: LlmJudgeRunner;
}): Promise<GuardrailMatch | null> {
  if (!input.config.enabled) {
    return null;
  }

  const policy =
    input.phase === "input"
      ? input.config.inputPolicy
      : input.config.outputPolicy;

  const verdict = await input.runJudge({
    model: input.config.model,
    policy,
    content: input.content,
  });

  if (verdict.allowed) {
    return null;
  }

  return {
    ruleId: "llm_judge",
    pattern: policy.slice(0, 80),
    message: verdict.reason,
    matchedText: input.content.slice(0, 120),
  };
}
