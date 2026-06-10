import { describe, expect, it } from "vitest";
import { createMemoryRedis } from "@/lib/redis/memory-store";
import { TraceRepository } from "./repository";

const USER_PREFIX = "user:test";
const CONVERSATION_ID = "conv-1";

describe("TraceRepository", () => {
  it("appends llm_call events in order", async () => {
    const repository = new TraceRepository(createMemoryRedis(), USER_PREFIX);

    await repository.append(CONVERSATION_ID, {
      type: "llm_call",
      payload: { model: "openai/gpt-4o-mini", agentId: "agent-1" },
    });
    await repository.append(CONVERSATION_ID, {
      type: "llm_call",
      payload: { model: "openai/gpt-4o-mini", agentId: "agent-1" },
    });

    const events = await repository.list(CONVERSATION_ID);

    expect(events).toHaveLength(2);
    expect(events[0]?.type).toBe("llm_call");
    expect(events[1]?.type).toBe("llm_call");
    expect(
      new Date(events[1]!.timestamp).getTime(),
    ).toBeGreaterThanOrEqual(new Date(events[0]!.timestamp).getTime());
  });

  it("applies TTL to Trace keys on append", async () => {
    const redis = createMemoryRedis();
    const repository = new TraceRepository(redis, USER_PREFIX, 60);

    await repository.append(CONVERSATION_ID, {
      type: "llm_call",
      payload: { model: "openai/gpt-4o-mini", agentId: "agent-1" },
    });

    const ttl = await repository.ttl(CONVERSATION_ID);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(60);
  });
});
