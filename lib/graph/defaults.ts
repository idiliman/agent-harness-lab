import { DEFAULT_AGENT_GUARDRAILS } from "@/lib/guardrails/defaults";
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
    guardrails: DEFAULT_AGENT_GUARDRAILS,
  };
}

export function createAgentNode(position: { x: number; y: number }): AgentGraphNode {
  return {
    id: crypto.randomUUID(),
    type: "agent",
    position,
    data: createDefaultAgentData(),
  };
}

export function createEmptyGraph(): SessionGraph {
  return { nodes: [], edges: [] };
}
