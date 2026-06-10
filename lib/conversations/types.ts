import type { ConversationCounters } from "@/lib/harness/types";

export type ConversationStatus = "active" | "completed";

export type Conversation = {
  id: string;
  sessionId: string;
  status: ConversationStatus;
  currentAgentId: string | null;
  counters: ConversationCounters;
  createdAt: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
};

export type TraceEventType =
  | "llm_call"
  | "tool_call"
  | "handoff"
  | "guardrail_hit"
  | "retry"
  | "limit_hit";

export type TraceEvent = {
  id: string;
  type: TraceEventType;
  timestamp: string;
  payload: Record<string, unknown>;
};
