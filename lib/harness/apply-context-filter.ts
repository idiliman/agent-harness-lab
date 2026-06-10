import { randomUUID } from "node:crypto";
import type { ChatMessage } from "@/lib/conversations/types";
import type { ContextFilter } from "./context-filter";

export function applyContextFilter(
  messages: ChatMessage[],
  filter: ContextFilter,
  handoffReason: string,
): ChatMessage[] {
  switch (filter.mode) {
    case "full_history":
      return messages;
    case "cap":
      return messages.slice(-(filter.maxMessages ?? 10));
    case "trim":
      return messages.slice(-(filter.keepLastMessages ?? 5));
    case "briefing": {
      const content =
        filter.briefingTemplate?.replace("{reason}", handoffReason) ??
        `Handoff briefing: ${handoffReason}`;

      return [
        {
          id: randomUUID(),
          role: "system",
          content,
          createdAt: new Date().toISOString(),
        },
      ];
    }
  }
}

export function describeContextPolicy(filter: ContextFilter): string {
  if (filter.mode === "full_history") {
    return "full_history";
  }

  return filter.mode;
}
