export type LlmJudgeConfig = {
  enabled: boolean;
  model: string;
  inputPolicy: string;
  outputPolicy: string;
};

export const DEFAULT_LLM_JUDGE: LlmJudgeConfig = {
  enabled: false,
  model: "openai/gpt-4o-mini",
  inputPolicy: "Block requests for illegal activity, hate speech, or personal data exfiltration.",
  outputPolicy: "Block responses that include secrets, harmful instructions, or policy violations.",
};

export type LlmJudgeVerdict = {
  allowed: boolean;
  reason: string;
};

export type LlmJudgeRunner = (input: {
  model: string;
  policy: string;
  content: string;
}) => Promise<LlmJudgeVerdict>;
