import { createRedisClient } from "@/lib/redis/client";
import { getUserPrefix } from "@/lib/redis/keyspace";
import { TraceRepository } from "./repository";

export function createTraceRepository(): TraceRepository {
  return new TraceRepository(createRedisClient(), getUserPrefix());
}
