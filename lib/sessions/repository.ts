import { randomUUID } from "node:crypto";
import { parseStoredJson } from "@/lib/redis/parse-stored-json";
import { sessionIndexKey, sessionKey } from "@/lib/redis/keyspace";
import type { CreateSessionInput, Session } from "./types";

type SessionRedis = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<unknown>;
  del: (...keys: string[]) => Promise<number>;
  sadd: (key: string, ...members: string[]) => Promise<number>;
  smembers: (key: string) => Promise<string[]>;
  srem: (key: string, ...members: string[]) => Promise<number>;
};

export class SessionRepository {
  constructor(
    private readonly redis: SessionRedis,
    private readonly userPrefix: string,
  ) {}

  async create(input: CreateSessionInput): Promise<Session> {
    const session: Session = {
      id: randomUUID(),
      name: input.name.trim(),
      entryAgentId: null,
      createdAt: new Date().toISOString(),
    };

    await this.redis.sadd(sessionIndexKey(this.userPrefix), session.id);
    await this.redis.set(
      sessionKey(this.userPrefix, session.id),
      JSON.stringify(session),
    );

    return session;
  }

  async list(): Promise<Session[]> {
    const sessionIds = await this.redis.smembers(
      sessionIndexKey(this.userPrefix),
    );
    const sessions = await Promise.all(
      sessionIds.map((id) => this.getById(id)),
    );

    return sessions
      .filter((session): session is Session => session !== null)
      .sort(
        (left, right) =>
          new Date(right.createdAt).getTime() -
          new Date(left.createdAt).getTime(),
      );
  }

  async getById(sessionId: string): Promise<Session | null> {
    const raw = await this.redis.get(sessionKey(this.userPrefix, sessionId));
    if (!raw) {
      return null;
    }

    return parseStoredJson<Session>(raw);
  }

  async update(
    sessionId: string,
    patch: Partial<Pick<Session, "name" | "entryAgentId">>,
  ): Promise<Session | null> {
    const session = await this.getById(sessionId);
    if (!session) {
      return null;
    }

    const updated: Session = { ...session, ...patch };
    await this.redis.set(
      sessionKey(this.userPrefix, sessionId),
      JSON.stringify(updated),
    );

    return updated;
  }

  async delete(sessionId: string): Promise<void> {
    await this.redis.srem(sessionIndexKey(this.userPrefix), sessionId);
    await this.redis.del(sessionKey(this.userPrefix, sessionId));
  }
}
