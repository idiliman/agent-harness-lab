import type { TraceRepository } from "@/lib/trace/repository";
import {
  computeBackoffDelay,
  isTransientError,
  RetryExhaustedError,
  type RetryPolicy,
} from "./retry-policy";

export async function withRetry<T>(input: {
  operation: string;
  policy: RetryPolicy;
  run: () => Promise<T>;
  trace?: TraceRepository;
  conversationId?: string;
  agentId?: string;
  sleep?: (ms: number) => Promise<void>;
  onRetry?: (attempt: number, error: Error) => Promise<void>;
}): Promise<T> {
  const sleep = input.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= input.policy.maxAttempts; attempt += 1) {
    try {
      return await input.run();
    } catch (error) {
      const normalized =
        error instanceof Error ? error : new Error("Unknown retry failure");
      lastError = normalized;

      if (!isTransientError(normalized) || attempt === input.policy.maxAttempts) {
        break;
      }

      if (input.trace && input.conversationId) {
        await input.trace.append(input.conversationId, {
          type: "retry",
          payload: {
            operation: input.operation,
            attempt,
            maxAttempts: input.policy.maxAttempts,
            agentId: input.agentId ?? null,
            error: normalized.message,
          },
        });
      }

      await input.onRetry?.(attempt, normalized);
      await sleep(computeBackoffDelay(attempt, input.policy));
    }
  }

  throw new RetryExhaustedError(
    lastError?.message ?? "Retry attempts exhausted",
    input.operation,
    input.policy.maxAttempts,
  );
}
