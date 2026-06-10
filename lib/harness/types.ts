export type HarnessLimits = {
  handoffCap: number;
  tokenBudget: number;
  wallClockTimeoutMs: number;
};

export type ConversationCounters = {
  handoffCount: number;
  tokensUsed: number;
  runStartedAt: string;
};

export type LimitHitKind = "handoff_cap" | "token_budget" | "wall_clock_timeout";

export type LimitHit = {
  kind: LimitHitKind;
  message: string;
  payload: Record<string, unknown>;
};
