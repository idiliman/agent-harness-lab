import { describe, expect, it } from "vitest";
import { createAgentNode } from "./defaults";
import { applyEntryAgentMarker } from "./entry-agent";

describe("applyEntryAgentMarker", () => {
  it("marks the Entry Agent on the graph", () => {
    const entry = createAgentNode({ x: 0, y: 0 });
    const other = createAgentNode({ x: 100, y: 0 });

    const graph = applyEntryAgentMarker(
      { nodes: [entry, other], edges: [] },
      entry.id,
    );

    expect(graph.nodes[0]?.data.isEntryAgent).toBe(true);
    expect(graph.nodes[1]?.data.isEntryAgent).toBe(false);
  });
});
