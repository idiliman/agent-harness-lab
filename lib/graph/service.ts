import { createRedisClient } from "@/lib/redis/client";
import { getUserPrefix } from "@/lib/redis/keyspace";
import { GraphRepository } from "./repository";

export function createGraphRepository(): GraphRepository {
  return new GraphRepository(createRedisClient(), getUserPrefix());
}
