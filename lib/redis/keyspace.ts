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

export function sessionGraphKey(userPrefix: string, sessionId: string): string {
  return `${userPrefix}:session:${sessionId}:graph`;
}

export function sessionConversationsKey(
  userPrefix: string,
  sessionId: string,
): string {
  return `${userPrefix}:session:${sessionId}:conversations`;
}

export function conversationKey(userPrefix: string, conversationId: string): string {
  return `${userPrefix}:conv:${conversationId}`;
}

export function conversationMessagesKey(
  userPrefix: string,
  conversationId: string,
): string {
  return `${userPrefix}:conv:${conversationId}:messages`;
}

export function conversationTraceKey(
  userPrefix: string,
  conversationId: string,
): string {
  return `${userPrefix}:conv:${conversationId}:trace`;
}
