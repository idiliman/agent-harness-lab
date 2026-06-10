export type GuardrailRule = {
  id: string;
  pattern: string;
  isRegex: boolean;
  message: string;
};

export type AgentGuardrails = {
  input: GuardrailRule[];
  output: GuardrailRule[];
  blockMessage: string;
};

export type GuardrailMatch = {
  ruleId: string;
  pattern: string;
  message: string;
  matchedText: string;
};
