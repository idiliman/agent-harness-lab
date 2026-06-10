import { createRedisClient } from "@/lib/redis/client";
import { getUserPrefix } from "@/lib/redis/keyspace";
import { ConversationRepository } from "./repository";

export function createConversationRepository(): ConversationRepository {
  return new ConversationRepository(createRedisClient(), getUserPrefix());
}
