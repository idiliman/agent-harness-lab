import { parseStoredJson } from "@/lib/redis/parse-stored-json";
import { sessionGraphKey } from "@/lib/redis/keyspace";
import { createEmptyGraph, normalizeSessionGraph } from "./defaults";
import type { SessionGraph } from "./types";

type GraphRedis = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<unknown>;
};

export class GraphRepository {
  constructor(
    private readonly redis: GraphRedis,
    private readonly userPrefix: string,
  ) {}

  async get(sessionId: string): Promise<SessionGraph> {
    const raw = await this.redis.get(sessionGraphKey(this.userPrefix, sessionId));
    if (!raw) {
      return createEmptyGraph();
    }

    return normalizeSessionGraph(parseStoredJson<SessionGraph>(raw));
  }

  async save(sessionId: string, graph: SessionGraph): Promise<void> {
    await this.redis.set(
      sessionGraphKey(this.userPrefix, sessionId),
      JSON.stringify(graph),
    );
  }
}
