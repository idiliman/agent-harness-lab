import { randomUUID } from "node:crypto";
import type { AgentGraphNode, AgentNodeData, SessionGraph } from "./types";
import { DEFAULT_MODEL } from "./types";

export function createDefaultAgentData(label = "Agent"): AgentNodeData {
  return {
    label,
    prompt: "You are a helpful assistant.",
    model: DEFAULT_MODEL,
    tools: {
      webSearch: false,
      httpFetch: false,
      calculator: false,
    },
    stepLimit: 10,
  };
}

export function createAgentNode(position: { x: number; y: number }): AgentGraphNode {
  return {
    id: randomUUID(),
    type: "agent",
    position,
    data: createDefaultAgentData(),
  };
}

export function createEmptyGraph(): SessionGraph {
  return { nodes: [], edges: [] };
}
