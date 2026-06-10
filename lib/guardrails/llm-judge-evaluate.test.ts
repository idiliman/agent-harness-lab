import { describe, expect, it } from "vitest";
import { evaluateLlmJudgeGuardrail } from "./llm-judge-evaluate";
import { createMockLlmJudgeRunner } from "./llm-judge-runner";

describe("evaluateLlmJudgeGuardrail", () => {
  it("skips when LLM judge is disabled", async () => {
    const result = await evaluateLlmJudgeGuardrail({
      content: "anything",
      phase: "input",
      config: {
        enabled: false,
        model: "openai/gpt-4o-mini",
        inputPolicy: "block bad",
        outputPolicy: "block bad",
      },
      runJudge: createMockLlmJudgeRunner({
        allowed: false,
        reason: "blocked",
      }),
    });

    expect(result).toBeNull();
  });

  it("returns match when judge blocks content", async () => {
    const result = await evaluateLlmJudgeGuardrail({
      content: "bad content",
      phase: "input",
      config: {
        enabled: true,
        model: "openai/gpt-4o-mini",
        inputPolicy: "block bad",
        outputPolicy: "block bad",
      },
      runJudge: createMockLlmJudgeRunner({
        allowed: false,
        reason: "Policy violation",
      }),
    });

    expect(result?.ruleId).toBe("llm_judge");
    expect(result?.message).toBe("Policy violation");
  });
});
