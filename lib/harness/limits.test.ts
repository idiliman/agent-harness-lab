import { describe, expect, it } from "vitest";
import {
  checkHandoffCap,
  checkTokenBudget,
  checkWallClockTimeout,
  formatLimitHitMessage,
} from "./limits";
import { DEFAULT_HARNESS_LIMITS } from "./defaults";

describe("Harness limits", () => {
  it("allows handoff when under cap", () => {
    expect(
      checkHandoffCap(3, DEFAULT_HARNESS_LIMITS.handoffCap),
    ).toBeNull();
  });

  it("blocks handoff when cap reached", () => {
    const hit = checkHandoffCap(10, 10);
    expect(hit?.kind).toBe("handoff_cap");
    expect(hit?.payload.limit).toBe(10);
  });

  it("blocks when token budget exceeded", () => {
    const hit = checkTokenBudget(100_001, 100_000);
    expect(hit?.kind).toBe("token_budget");
    expect(hit?.payload.used).toBe(100_001);
  });

  it("allows tokens under budget", () => {
    expect(checkTokenBudget(50_000, 100_000)).toBeNull();
  });

  it("blocks when wall-clock timeout exceeded", () => {
    const startedAt = new Date("2026-01-01T00:00:00.000Z").toISOString();
    const now = new Date("2026-01-01T00:06:00.000Z");

    const hit = checkWallClockTimeout(startedAt, 5 * 60 * 1000, now);
    expect(hit?.kind).toBe("wall_clock_timeout");
  });

  it("allows run within wall-clock timeout", () => {
    const startedAt = new Date("2026-01-01T00:00:00.000Z").toISOString();
    const now = new Date("2026-01-01T00:04:00.000Z");

    expect(checkWallClockTimeout(startedAt, 5 * 60 * 1000, now)).toBeNull();
  });

  it("formats user-facing limit messages", () => {
    const message = formatLimitHitMessage({
      kind: "handoff_cap",
      message: "",
      payload: { limit: 10 },
    });
    expect(message).toContain("Handoff cap");
  });
});
