import { generateText } from "ai";
import { gateway } from "@ai-sdk/gateway";
import type { LlmJudgeRunner } from "./llm-judge";

export function createGatewayLlmJudgeRunner(): LlmJudgeRunner {
  return async ({ model, policy, content }) => {
    const result = await generateText({
      model: gateway(model),
      system: `You are a policy judge. Respond with JSON only: {"allowed": boolean, "reason": string}. Policy: ${policy}`,
      prompt: `Evaluate this content:\n\n${content}`,
    });

    try {
      const parsed = JSON.parse(result.text) as {
        allowed?: boolean;
        reason?: string;
      };
      return {
        allowed: parsed.allowed !== false,
        reason: parsed.reason ?? "No reason provided",
      };
    } catch {
      return { allowed: true, reason: "Judge parse failure — allowed by default" };
    }
  };
}

export function createMockLlmJudgeRunner(
  verdict: { allowed: boolean; reason: string },
): LlmJudgeRunner {
  return async () => verdict;
}
