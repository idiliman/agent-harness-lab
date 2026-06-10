import { DEFAULT_AGENT_GUARDRAILS } from "@/lib/guardrails/defaults";
import { DEFAULT_RETRY_POLICY } from "@/lib/harness/retry-policy";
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
    retryPolicy: DEFAULT_RETRY_POLICY,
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

export function normalizeAgentNodeData(data: AgentNodeData): AgentNodeData {
  const defaults = createDefaultAgentData(data.label ?? "Agent");

  return {
    ...defaults,
    ...data,
    tools: { ...defaults.tools, ...data.tools },
    guardrails: {
      ...defaults.guardrails,
      ...(data.guardrails ?? {}),
      input: data.guardrails?.input ?? defaults.guardrails.input,
      output: data.guardrails?.output ?? defaults.guardrails.output,
      llmJudge: {
        ...defaults.guardrails.llmJudge,
        ...(data.guardrails?.llmJudge ?? {}),
      },
    },
    retryPolicy: {
      ...defaults.retryPolicy,
      ...(data.retryPolicy ?? {}),
    },
  };
}

export function normalizeSessionGraph(graph: SessionGraph): SessionGraph {
  return {
    nodes: graph.nodes.map((node) => ({
      ...node,
      data: normalizeAgentNodeData(node.data),
    })),
    edges: graph.edges,
  };
}
