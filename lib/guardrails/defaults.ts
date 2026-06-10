import type { AgentGuardrails } from "./types";
import { DEFAULT_LLM_JUDGE } from "./llm-judge";

export const DEFAULT_AGENT_GUARDRAILS: AgentGuardrails = {
  input: [],
  output: [],
  blockMessage:
    "This message was blocked by a Guardrail. Please revise and try again.",
  llmJudge: DEFAULT_LLM_JUDGE,
};
