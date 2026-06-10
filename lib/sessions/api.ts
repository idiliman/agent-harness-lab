import type { Session } from "./types";

export async function fetchSessions(): Promise<Session[]> {
  const response = await fetch("/api/sessions");
  if (!response.ok) {
    throw new Error("Failed to load Sessions");
  }

  const data = (await response.json()) as { sessions: Session[] };
  return data.sessions;
}

export async function createSession(name: string): Promise<Session> {
  const response = await fetch("/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    throw new Error("Failed to create Session");
  }

  const data = (await response.json()) as { session: Session };
  return data.session;
}

export async function deleteSession(sessionId: string): Promise<void> {
  const response = await fetch(`/api/sessions/${sessionId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Failed to delete Session");
  }
}
