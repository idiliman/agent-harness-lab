import type { HarnessLimits } from "./types";

export const DEFAULT_HARNESS_LIMITS: HarnessLimits = {
  handoffCap: 10,
  tokenBudget: 100_000,
  wallClockTimeoutMs: 5 * 60 * 1000,
};

export function createInitialCounters(): {
  handoffCount: number;
  tokensUsed: number;
  runStartedAt: string;
} {
  return {
    handoffCount: 0,
    tokensUsed: 0,
    runStartedAt: new Date().toISOString(),
  };
}
