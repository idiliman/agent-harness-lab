import { createSessionRepository } from "./service";
import type { Session } from "./types";

export async function listSessions(): Promise<Session[]> {
  const repository = createSessionRepository();
  return repository.list();
}

export async function getSession(sessionId: string): Promise<Session | null> {
  const repository = createSessionRepository();
  return repository.getById(sessionId);
}
