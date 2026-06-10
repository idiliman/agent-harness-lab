import type { AgentGuardrails } from "@/lib/guardrails/types";
import type { ContextFilter } from "@/lib/harness/context-filter";
import type { RetryPolicy } from "@/lib/harness/retry-policy";

export type ToolToggles = {
  webSearch: boolean;
  httpFetch: boolean;
  calculator: boolean;
};

export type AgentNodeData = {
  label: string;
  prompt: string;
  model: string;
  tools: ToolToggles;
  stepLimit: number;
  guardrails: AgentGuardrails;
  retryPolicy: RetryPolicy;
  isEntryAgent?: boolean;
  runtime?: {
    isActive?: boolean;
    tokenCount?: number;
    isReplayActive?: boolean;
  };
};

export type AgentGraphNode = {
  id: string;
  type: "agent";
  position: { x: number; y: number };
  data: AgentNodeData;
};

export type HandoffGraphEdge = {
  id: string;
  source: string;
  target: string;
  type: "handoff";
  contextFilter?: ContextFilter;
};

export type SessionGraph = {
  nodes: AgentGraphNode[];
  edges: HandoffGraphEdge[];
};

export const DEFAULT_MODEL = "openai/gpt-4o-mini";

export const GATEWAY_MODELS = [
  "openai/gpt-4o-mini",
  "openai/gpt-4o",
  "anthropic/claude-sonnet-4.6",
  "google/gemini-2.5-flash",
] as const;
