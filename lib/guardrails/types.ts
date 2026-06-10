export type GuardrailRule = {
  id: string;
  pattern: string;
  isRegex: boolean;
  message: string;
};

import type { GuardrailRule } from "./types";
import type { LlmJudgeConfig } from "./llm-judge";

export type AgentGuardrails = {
  input: GuardrailRule[];
  output: GuardrailRule[];
  blockMessage: string;
  llmJudge: LlmJudgeConfig;
};

export type GuardrailMatch = {
  ruleId: string;
  pattern: string;
  message: string;
  matchedText: string;
};
