import { describe, expect, it } from "vitest";
import { aggregateTokenCounts } from "./observability";

describe("aggregateTokenCounts", () => {
  it("sums llm_call tokens per Agent", () => {
    const counts = aggregateTokenCounts([
      {
        type: "llm_call",
        payload: { agentId: "a1", tokensUsed: 10 },
      },
      {
        type: "llm_call",
        payload: { agentId: "a1", inputTokens: 5 },
      },
      {
        type: "llm_call",
        payload: { agentId: "a2", tokensUsed: 20 },
      },
    ]);

    expect(counts).toEqual({ a1: 15, a2: 20 });
  });
});
