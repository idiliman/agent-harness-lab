export type CanvasHandoffEvent = {
  fromAgentId: string;
  toAgentId: string;
  edgeId?: string;
};

export type CanvasStreamMetadata = {
  type: "active_agent" | "handoff" | "run_complete";
  activeAgentId?: string;
  handoff?: CanvasHandoffEvent;
  tokenCounts?: Record<string, number>;
};

export function aggregateTokenCounts(
  events: Array<{ type: string; payload: Record<string, unknown> }>,
): Record<string, number> {
  const counts: Record<string, number> = {};

  for (const event of events) {
    if (event.type !== "llm_call") {
      continue;
    }

    const agentId = String(event.payload.agentId ?? "");
    const tokens = Number(event.payload.tokensUsed ?? event.payload.inputTokens ?? 0);
    if (!agentId || !Number.isFinite(tokens)) {
      continue;
    }

    counts[agentId] = (counts[agentId] ?? 0) + tokens;
  }

  return counts;
}

export function findHandoffEdgeId(
  edges: Array<{ id: string; source: string; target: string }>,
  handoff: CanvasHandoffEvent,
): string | undefined {
  return edges.find(
    (edge) =>
      edge.source === handoff.fromAgentId && edge.target === handoff.toAgentId,
  )?.id;
}
