export const requiredEnvKeys = [
  "AI_GATEWAY_API_KEY",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
] as const;

export type RequiredEnvKey = (typeof requiredEnvKeys)[number];
export type RequiredEnv = Record<RequiredEnvKey, string>;

export function getRequiredEnv(
  source: Partial<Record<RequiredEnvKey, string | undefined>> = process.env as Partial<
    Record<RequiredEnvKey, string | undefined>
  >,
): RequiredEnv {
  const env = {} as RequiredEnv;

  for (const key of requiredEnvKeys) {
    const value = source[key]?.trim();
    if (!value) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    env[key] = value;
  }

  return env;
}
