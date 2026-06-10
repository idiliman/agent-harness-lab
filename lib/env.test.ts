import { describe, expect, it } from "vitest";
import { getRequiredEnv, requiredEnvKeys } from "./env";

describe("getRequiredEnv", () => {
  it("lists the required environment variable keys", () => {
    expect(requiredEnvKeys).toEqual([
      "AI_GATEWAY_API_KEY",
      "UPSTASH_REDIS_REST_URL",
      "UPSTASH_REDIS_REST_TOKEN",
    ]);
  });

  it("returns configured values from the environment", () => {
    const env = getRequiredEnv({
      AI_GATEWAY_API_KEY: "gateway-key",
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "redis-token",
    });

    expect(env).toEqual({
      AI_GATEWAY_API_KEY: "gateway-key",
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "redis-token",
    });
  });

  it("throws when a required variable is missing", () => {
    expect(() =>
      getRequiredEnv({
        AI_GATEWAY_API_KEY: "gateway-key",
        UPSTASH_REDIS_REST_URL: "",
        UPSTASH_REDIS_REST_TOKEN: "redis-token",
      }),
    ).toThrow("Missing required environment variable: UPSTASH_REDIS_REST_URL");
  });
});
