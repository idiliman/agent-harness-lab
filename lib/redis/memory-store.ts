export type MemoryRedis = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<"OK">;
  del: (...keys: string[]) => Promise<number>;
  sadd: (key: string, ...members: string[]) => Promise<number>;
  smembers: (key: string) => Promise<string[]>;
  srem: (key: string, ...members: string[]) => Promise<number>;
};

export function createMemoryRedis(): MemoryRedis {
  const strings = new Map<string, string>();
  const sets = new Map<string, Set<string>>();

  return {
    async get(key) {
      return strings.get(key) ?? null;
    },
    async set(key, value) {
      strings.set(key, value);
      return "OK";
    },
    async del(...keys) {
      let removed = 0;
      for (const key of keys) {
        if (strings.delete(key)) {
          removed += 1;
        }
        if (sets.delete(key)) {
          removed += 1;
        }
      }
      return removed;
    },
    async sadd(key, ...members) {
      const set = sets.get(key) ?? new Set<string>();
      let added = 0;
      for (const member of members) {
        if (!set.has(member)) {
          set.add(member);
          added += 1;
        }
      }
      sets.set(key, set);
      return added;
    },
    async smembers(key) {
      const set = sets.get(key);
      return set ? [...set] : [];
    },
    async srem(key, ...members) {
      const set = sets.get(key);
      if (!set) {
        return 0;
      }
      let removed = 0;
      for (const member of members) {
        if (set.delete(member)) {
          removed += 1;
        }
      }
      if (set.size === 0) {
        sets.delete(key);
      }
      return removed;
    },
  };
}
