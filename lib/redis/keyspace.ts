const DEFAULT_USER_PREFIX = "user:default";

export function getUserPrefix(
  source: Partial<Record<"USER_PREFIX", string | undefined>> = process.env as Partial<
    Record<"USER_PREFIX", string | undefined>
  >,
): string {
  const prefix = source.USER_PREFIX?.trim();
  return prefix || DEFAULT_USER_PREFIX;
}

export function sessionIndexKey(userPrefix: string): string {
  return `${userPrefix}:sessions`;
}

export function sessionKey(userPrefix: string, sessionId: string): string {
  return `${userPrefix}:session:${sessionId}`;
}
