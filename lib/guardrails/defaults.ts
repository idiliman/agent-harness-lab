import type { AgentGuardrails } from "./types";

export const DEFAULT_AGENT_GUARDRAILS: AgentGuardrails = {
  input: [],
  output: [],
  blockMessage:
    "This message was blocked by a Guardrail. Please revise and try again.",
};
