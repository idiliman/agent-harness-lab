import { describe, expect, it } from "vitest";
import { createMemoryRedis } from "@/lib/redis/memory-store";
import { ConversationRepository } from "@/lib/conversations/repository";
import { createAgentNode } from "@/lib/graph/defaults";
import { TraceRepository } from "@/lib/trace/repository";
import { readHandoffReason, runBatonLoop } from "./handoff-loop";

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

  it("uses a default reason when handoff input is missing", async () => {
    const redis = createMemoryRedis();
    const conversations = new ConversationRepository(redis, USER_PREFIX);
    const trace = new TraceRepository(redis, USER_PREFIX);

    const entry = createAgentNode({ x: 0, y: 0 });
    const specialist = createAgentNode({ x: 200, y: 0 });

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
      runModel: async () => {
        step += 1;
        if (step === 1) {
          return {
            text: "",
            toolCalls: [
              {
                toolName: `handoff_to_${specialist.id}`,
                input: undefined as unknown as { reason: string },
              },
            ],
          };
        }

        return {
          text: "Specialist here to help.",
          toolCalls: [],
        };
      },
    });

    expect(result.assistantMessage.content).toBe("Specialist here to help.");
    expect(readHandoffReason(undefined)).toBe("Handoff requested");

    const events = await trace.list(conversation.id);
    expect(events[1]?.payload.reason).toBe("Handoff requested");
  });

  it("stops when Handoff cap is reached", async () => {
    const redis = createMemoryRedis();
    const conversations = new ConversationRepository(redis, USER_PREFIX);
    const trace = new TraceRepository(redis, USER_PREFIX);

    const entry = createAgentNode({ x: 0, y: 0 });
    const specialist = createAgentNode({ x: 200, y: 0 });

    const graph = {
      nodes: [entry, specialist],
      edges: [
        {
          id: "edge-1",
          source: entry.id,
          target: specialist.id,
          type: "handoff" as const,
        },
        {
          id: "edge-2",
          source: specialist.id,
          target: entry.id,
          type: "handoff" as const,
        },
      ],
    };

    const conversation = await conversations.create("session-1", entry.id);
    await conversations.update(conversation.id, {
      counters: {
        handoffCount: 2,
        tokensUsed: 0,
        runStartedAt: new Date().toISOString(),
      },
    });

    const result = await runBatonLoop({
      conversationId: conversation.id,
      userMessage: "Loop forever",
      graph,
      entryAgent: entry,
      conversations,
      trace,
      limits: { handoffCap: 2, tokenBudget: 100_000, wallClockTimeoutMs: 60_000 },
      runModel: async () => ({
        text: "",
        toolCalls: [
          {
            toolName: `handoff_to_${specialist.id}`,
            input: { reason: "Need specialist" },
          },
        ],
      }),
    });

    expect(result.assistantMessage.content).toContain("Handoff cap");
    const events = await trace.list(conversation.id);
    expect(events.some((event) => event.type === "limit_hit")).toBe(true);
  });
});
