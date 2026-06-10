import { describe, expect, it } from "vitest";
import { createMemoryRedis } from "@/lib/redis/memory-store";
import { ConversationRepository } from "@/lib/conversations/repository";
import { createAgentNode } from "@/lib/graph/defaults";
import { TraceRepository } from "@/lib/trace/repository";
import { runChatTurn } from "./run-turn";

const USER_PREFIX = "user:test";

describe("runChatTurn", () => {
  it("records an llm_call Trace event for an Entry Agent response", async () => {
    const redis = createMemoryRedis();
    const conversations = new ConversationRepository(redis, USER_PREFIX);
    const trace = new TraceRepository(redis, USER_PREFIX);
    const agent = createAgentNode({ x: 0, y: 0 });
    const conversation = await conversations.create("session-1", agent.id);

    const result = await runChatTurn({
      conversationId: conversation.id,
      userMessage: "hello",
      agent,
      conversations,
      trace,
      runModel: async () => ({
        text: "Hi there!",
        usage: { totalTokens: 42 },
      }),
    });

    expect(result.assistantMessage.content).toBe("Hi there!");
    expect(result.activeAgentId).toBe(agent.id);

    const events = await trace.list(conversation.id);
    expect(events).toHaveLength(1);
    expect(events[0]?.type).toBe("llm_call");
    expect(events[0]?.payload.agentId).toBe(agent.id);
  });

  it("blocks input that matches a Guardrail rule before LLM call", async () => {
    const redis = createMemoryRedis();
    const conversations = new ConversationRepository(redis, USER_PREFIX);
    const trace = new TraceRepository(redis, USER_PREFIX);
    const agent = createAgentNode({ x: 0, y: 0 });
    agent.data.guardrails.input = [
      {
        id: "no-secret",
        pattern: "SECRET",
        isRegex: false,
        message: "Secrets blocked",
      },
    ];
    const conversation = await conversations.create("session-1", agent.id);
    let modelCalled = false;

    const result = await runChatTurn({
      conversationId: conversation.id,
      userMessage: "tell me the SECRET",
      agent,
      conversations,
      trace,
      runModel: async () => {
        modelCalled = true;
        return { text: "never" };
      },
    });

    expect(modelCalled).toBe(false);
    expect(result.assistantMessage.content).toContain("Guardrail");
    const events = await trace.list(conversation.id);
    expect(events[0]?.type).toBe("guardrail_hit");
    expect(events[0]?.payload.phase).toBe("input");
  });
});
