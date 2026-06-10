import type { SessionGraph } from "./types";

type GraphResponse = {
  graph: SessionGraph;
  entryAgentId: string | null;
};

export async function fetchSessionGraph(sessionId: string): Promise<GraphResponse> {
  const response = await fetch(`/api/sessions/${sessionId}/graph`);
  if (!response.ok) {
    throw new Error("Failed to load Session graph");
  }

  return (await response.json()) as GraphResponse;
}

export async function saveSessionGraph(
  sessionId: string,
  graph: SessionGraph,
  entryAgentId?: string | null,
): Promise<GraphResponse> {
  const response = await fetch(`/api/sessions/${sessionId}/graph`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ graph, entryAgentId }),
  });

  if (!response.ok) {
    throw new Error("Failed to save Session graph");
  }

  return (await response.json()) as GraphResponse;
}
