import { Redis } from "@upstash/redis";
import { getRequiredEnv } from "@/lib/env";

export function createRedisClient(
  env: {
    UPSTASH_REDIS_REST_URL: string;
    UPSTASH_REDIS_REST_TOKEN: string;
  } = getRequiredEnv(),
): Redis {
  return new Redis({
    url: env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN,
  });
}
