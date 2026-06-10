import { createRedisClient } from "@/lib/redis/client";
import { getUserPrefix } from "@/lib/redis/keyspace";
import { SessionRepository } from "./repository";

export function createSessionRepository(): SessionRepository {
  return new SessionRepository(createRedisClient(), getUserPrefix());
}
