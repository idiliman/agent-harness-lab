import { randomUUID } from "node:crypto";
import { parseStoredJson } from "@/lib/redis/parse-stored-json";
import { conversationTraceKey } from "@/lib/redis/keyspace";
import type { TraceEvent, TraceEventType } from "@/lib/conversations/types";

type TraceRedis = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<unknown>;
};

export class TraceRepository {
  constructor(
    private readonly redis: TraceRedis,
    private readonly userPrefix: string,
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
    await this.redis.set(
      conversationTraceKey(this.userPrefix, conversationId),
      JSON.stringify(events),
    );

    return traceEvent;
  }
}
