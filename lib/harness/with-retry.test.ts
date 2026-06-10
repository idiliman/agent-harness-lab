import { describe, expect, it, vi } from "vitest";
import { RetryExhaustedError, DEFAULT_RETRY_POLICY } from "./retry-policy";
import { withRetry } from "./with-retry";

describe("withRetry", () => {
  it("returns on first success", async () => {
    const run = vi.fn(async () => "ok");
    const result = await withRetry({
      operation: "llm_call",
      policy: DEFAULT_RETRY_POLICY,
      run,
    });

    expect(result).toBe("ok");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("retries transient failures then succeeds", async () => {
    const run = vi
      .fn()
      .mockRejectedValueOnce(new Error("503 gateway unavailable"))
      .mockResolvedValue("ok");
    const sleep = vi.fn(async () => undefined);
    const traceEvents: Array<{ type: string }> = [];

    const result = await withRetry({
      operation: "llm_call",
      policy: DEFAULT_RETRY_POLICY,
      run,
      sleep,
      onRetry: async () => {
        traceEvents.push({ type: "retry" });
      },
    });

    expect(result).toBe("ok");
    expect(run).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(250);
    expect(traceEvents).toHaveLength(1);
  });

  it("throws RetryExhaustedError when attempts are exhausted", async () => {
    const run = vi.fn(async () => {
      throw new Error("503 gateway unavailable");
    });

    await expect(
      withRetry({
        operation: "tool_call",
        policy: { maxAttempts: 2, initialDelayMs: 10, backoffMultiplier: 2 },
        run,
        sleep: async () => undefined,
      }),
    ).rejects.toBeInstanceOf(RetryExhaustedError);

    expect(run).toHaveBeenCalledTimes(2);
  });
});
