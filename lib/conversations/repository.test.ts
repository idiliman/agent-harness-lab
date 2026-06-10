import { describe, expect, it } from "vitest";
import { createMemoryRedis } from "@/lib/redis/memory-store";
import { ConversationRepository } from "./repository";

const USER_PREFIX = "user:test";
const SESSION_ID = "session-1";

describe("ConversationRepository", () => {
  it("creates a Conversation for a Session", async () => {
    const repository = new ConversationRepository(
      createMemoryRedis(),
      USER_PREFIX,
    );

    const conversation = await repository.create(SESSION_ID, "agent-entry");

    expect(conversation.sessionId).toBe(SESSION_ID);
    expect(conversation.currentAgentId).toBe("agent-entry");
    expect(conversation.status).toBe("active");
  });

  it("lists Conversations for a Session", async () => {
    const repository = new ConversationRepository(
      createMemoryRedis(),
      USER_PREFIX,
    );

    const first = await repository.create(SESSION_ID, "agent-entry");
    const second = await repository.create(SESSION_ID, "agent-entry");

    const conversations = await repository.listBySession(SESSION_ID);

    expect(conversations.map((item) => item.id)).toEqual([
      second.id,
      first.id,
    ]);
  });
});
