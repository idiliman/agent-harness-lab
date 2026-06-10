import type { SessionGraph } from "./types";

export function applyEntryAgentMarker(
  graph: SessionGraph,
  entryAgentId: string | null,
): SessionGraph {
  return {
    ...graph,
    nodes: graph.nodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        isEntryAgent: node.id === entryAgentId,
      },
    })),
  };
}
