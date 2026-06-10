import { gateway } from "@ai-sdk/gateway";
import { generateText } from "ai";
import type { ChatModelRunner } from "./run-turn";

export function createGatewayRunner(): ChatModelRunner {
  return async ({ model, system, messages }) => {
    const result = await generateText({
      model: gateway(model),
      system,
      messages,
    });

    return {
      text: result.text,
      usage: { totalTokens: result.usage?.totalTokens },
    };
  };
}
