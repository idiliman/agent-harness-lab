export type ContextFilterMode =
  | "full_history"
  | "trim"
  | "cap"
  | "briefing";

export type ContextFilter = {
  mode: ContextFilterMode;
  keepLastMessages?: number;
  maxMessages?: number;
  briefingTemplate?: string;
};

export const DEFAULT_CONTEXT_FILTER: ContextFilter = {
  mode: "full_history",
};
