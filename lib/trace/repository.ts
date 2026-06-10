import { randomUUID } from "node:crypto";
import { parseStoredJson } from "@/lib/redis/parse-stored-json";
import { conversationTraceKey } from "@/lib/redis/keyspace";
import type { TraceEvent, TraceEventType } from "@/lib/conversations/types";
import { getTraceTtlSeconds } from "./ttl";

type TraceRedis = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<unknown>;
  expire?: (key: string, seconds: number) => Promise<unknown>;
  ttl?: (key: string) => Promise<number>;
  del?: (key: string) => Promise<number>;
};

export class TraceRepository {
  constructor(
    private readonly redis: TraceRedis,
    private readonly userPrefix: string,
    private readonly ttlSeconds = getTraceTtlSeconds(),
  ) {}

  async list(conversationId: string): Promise<TraceEvent[]> {
    const raw = await this.redis.get(
      conversationTraceKey(this.userPrefix, conversationId),
    );
    if (!raw) {
      return [];
    }

    return parseStoredJson<TraceEvent[]>(raw);
  }

  async append(
    conversationId: string,
    event: {
      type: TraceEventType;
      payload: Record<string, unknown>;
    },
  ): Promise<TraceEvent> {
    const traceEvent: TraceEvent = {
      id: randomUUID(),
      type: event.type,
      timestamp: new Date().toISOString(),
      payload: event.payload,
    };

    const events = await this.list(conversationId);
    events.push(traceEvent);
    const key = conversationTraceKey(this.userPrefix, conversationId);
    await this.redis.set(key, JSON.stringify(events));
    if (this.redis.expire) {
      await this.redis.expire(key, this.ttlSeconds);
    }

    return traceEvent;
  }

  async ttl(conversationId: string): Promise<number | null> {
    if (!this.redis.ttl) {
      return null;
    }

    return this.redis.ttl(
      conversationTraceKey(this.userPrefix, conversationId),
    );
  }
}
