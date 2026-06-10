import { describe, expect, it } from "vitest";
import { applyContextFilter } from "./apply-context-filter";
import type { ChatMessage } from "@/lib/conversations/types";

const messages: ChatMessage[] = [
  { id: "1", role: "user", content: "one", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "2", role: "assistant", content: "two", createdAt: "2026-01-01T00:01:00.000Z" },
  { id: "3", role: "user", content: "three", createdAt: "2026-01-01T00:02:00.000Z" },
  { id: "4", role: "assistant", content: "four", createdAt: "2026-01-01T00:03:00.000Z" },
];

describe("applyContextFilter", () => {
  it("returns full history by default", () => {
    expect(
      applyContextFilter(messages, { mode: "full_history" }, "reason"),
    ).toEqual(messages);
  });

  it("caps messages to the last N entries", () => {
    const filtered = applyContextFilter(
      messages,
      { mode: "cap", maxMessages: 2 },
      "reason",
    );
    expect(filtered).toHaveLength(2);
    expect(filtered[0]?.content).toBe("three");
  });

  it("trims to keep last N messages", () => {
    const filtered = applyContextFilter(
      messages,
      { mode: "trim", keepLastMessages: 1 },
      "reason",
    );
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.content).toBe("four");
  });

  it("replaces history with a briefing", () => {
    const filtered = applyContextFilter(
      messages,
      {
        mode: "briefing",
        briefingTemplate: "Briefing: {reason}",
      },
      "needs specialist",
    );

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.role).toBe("system");
    expect(filtered[0]?.content).toBe("Briefing: needs specialist");
  });
});
