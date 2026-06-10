export type RetryPolicy = {
  maxAttempts: number;
  initialDelayMs: number;
  backoffMultiplier: number;
};

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttempts: 3,
  initialDelayMs: 250,
  backoffMultiplier: 2,
};

export class RetryExhaustedError extends Error {
  constructor(
    message: string,
    readonly operation: string,
    readonly attempts: number,
  ) {
    super(message);
    this.name = "RetryExhaustedError";
  }
}

export function computeBackoffDelay(
  attempt: number,
  policy: RetryPolicy,
): number {
  return policy.initialDelayMs * policy.backoffMultiplier ** (attempt - 1);
}

export function isTransientError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return (
    message.includes("timeout") ||
    message.includes("rate limit") ||
    message.includes("503") ||
    message.includes("502") ||
    message.includes("429") ||
    message.includes("gateway")
  );
}
