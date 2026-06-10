export const TRACE_TTL_SECONDS = 7 * 24 * 60 * 60;

export function getTraceTtlSeconds(
  overrideSeconds?: number,
): number {
  return overrideSeconds ?? TRACE_TTL_SECONDS;
}
