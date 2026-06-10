import { describe, expect, it } from "vitest";
import { createMemoryRedis } from "@/lib/redis/memory-store";
import { ConversationRepository } from "@/lib/conversations/repository";
import { createAgentNode } from "@/lib/graph/defaults";
import { TraceRepository } from "@/lib/trace/repository";
import { runBatonLoop } from "./handoff-loop";

const USER_PREFIX = "user:test";

describe("runBatonLoop", () => {
  it("hands off from Entry Agent to specialist with full history default", async () => {
    const redis = createMemoryRedis();
    const conversations = new ConversationRepository(redis, USER_PREFIX);
    const trace = new TraceRepository(redis, USER_PREFIX);

    const entry = createAgentNode({ x: 0, y: 0 });
    entry.data.label = "Entry";
    const specialist = createAgentNode({ x: 200, y: 0 });
    specialist.data.label = "Specialist";

    const graph = {
      nodes: [entry, specialist],
      edges: [
        {
          id: "edge-1",
          source: entry.id,
          target: specialist.id,
          type: "handoff" as const,
        },
      ],
    };

    const conversation = await conversations.create("session-1", entry.id);
    let step = 0;

    const result = await runBatonLoop({
      conversationId: conversation.id,
      userMessage: "Need specialist help",
      graph,
      entryAgent: entry,
      conversations,
      trace,
      runModel: async ({ agent }) => {
        step += 1;
        if (step === 1) {
          expect(agent.id).toBe(entry.id);
          return {
            text: "",
            toolCalls: [
              {
                toolName: `handoff_to_${specialist.id}`,
                input: { reason: "Specialist expertise required" },
              },
            ],
          };
        }

        expect(agent.id).toBe(specialist.id);
        return {
          text: "Specialist here to help.",
          toolCalls: [],
        };
      },
    });

    expect(result.assistantMessage.content).toBe("Specialist here to help.");
    expect(result.activeAgentId).toBe(specialist.id);

    const events = await trace.list(conversation.id);
    expect(events.map((event) => event.type)).toEqual([
      "llm_call",
      "handoff",
      "llm_call",
    ]);
    expect(events[1]?.payload.toAgentId).toBe(specialist.id);
  });
});
