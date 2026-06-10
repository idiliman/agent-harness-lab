import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryRedis } from "@/lib/redis/memory-store";
import { sessionIndexKey, sessionKey } from "@/lib/redis/keyspace";
import { SessionRepository } from "./repository";

const USER_PREFIX = "user:test";

describe("SessionRepository", () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  it("creates a Session that can be retrieved by id", async () => {
    const redis = createMemoryRedis();
    const repository = new SessionRepository(redis, USER_PREFIX);

    const session = await repository.create({ name: "Research bots" });

    expect(session.name).toBe("Research bots");
    expect(session.entryAgentId).toBeNull();
    expect(session.createdAt).toBeTruthy();

    const stored = await repository.getById(session.id);
    expect(stored).toEqual(session);
  });

  it("lists all Sessions with newest first", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-10T12:00:00.000Z"));

    const redis = createMemoryRedis();
    const repository = new SessionRepository(redis, USER_PREFIX);

    const first = await repository.create({ name: "Alpha" });
    vi.setSystemTime(new Date("2026-06-10T12:00:01.000Z"));
    const second = await repository.create({ name: "Beta" });

    const sessions = await repository.list();

    expect(sessions).toEqual([second, first]);
  });

  it("updates Session metadata such as entryAgentId", async () => {
    const redis = createMemoryRedis();
    const repository = new SessionRepository(redis, USER_PREFIX);
    const session = await repository.create({ name: "Workspace" });
    const agentId = "agent-123";

    const updated = await repository.update(session.id, {
      entryAgentId: agentId,
    });

    expect(updated?.entryAgentId).toBe(agentId);
    expect((await repository.getById(session.id))?.entryAgentId).toBe(agentId);
  });

  it("deletes a Session and removes it from the index", async () => {
    const redis = createMemoryRedis();
    const repository = new SessionRepository(redis, USER_PREFIX);

    const session = await repository.create({ name: "Disposable" });
    await repository.delete(session.id);

    expect(await repository.getById(session.id)).toBeNull();
    expect(await repository.list()).toEqual([]);
    expect(await redis.get(sessionKey(USER_PREFIX, session.id))).toBeNull();
    expect(await redis.smembers(sessionIndexKey(USER_PREFIX))).toEqual([]);
  });
});
