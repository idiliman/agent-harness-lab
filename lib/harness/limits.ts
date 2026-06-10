import type { LimitHit } from "./types";

export function checkHandoffCap(
  handoffCount: number,
  cap: number,
): LimitHit | null {
  if (handoffCount < cap) {
    return null;
  }

  return {
    kind: "handoff_cap",
    message: `Handoff cap of ${cap} reached.`,
    payload: { limit: cap, handoffCount },
  };
}

export function checkTokenBudget(
  tokensUsed: number,
  budget: number,
): LimitHit | null {
  if (tokensUsed <= budget) {
    return null;
  }

  return {
    kind: "token_budget",
    message: `Token budget of ${budget} exceeded (used ${tokensUsed}).`,
    payload: { limit: budget, used: tokensUsed },
  };
}

export function checkWallClockTimeout(
  runStartedAt: string,
  timeoutMs: number,
  now: Date = new Date(),
): LimitHit | null {
  const elapsedMs = now.getTime() - new Date(runStartedAt).getTime();

  if (elapsedMs <= timeoutMs) {
    return null;
  }

  return {
    kind: "wall_clock_timeout",
    message: `Conversation timed out after ${Math.round(timeoutMs / 1000)}s.`,
    payload: { limitMs: timeoutMs, elapsedMs },
  };
}

export function formatLimitHitMessage(hit: LimitHit): string {
  switch (hit.kind) {
    case "handoff_cap":
      return `This Conversation hit the Handoff cap (${hit.payload.limit}). The run has been stopped to prevent infinite cycles.`;
    case "token_budget":
      return `This Conversation exceeded its token budget (${hit.payload.limit} tokens). The run has been terminated.`;
    case "wall_clock_timeout":
      return `This Conversation exceeded the wall-clock timeout. The run has been terminated.`;
  }
}
