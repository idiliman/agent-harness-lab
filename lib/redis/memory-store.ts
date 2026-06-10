export type MemoryRedis = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<"OK">;
  del: (...keys: string[]) => Promise<number>;
  expire: (key: string, seconds: number) => Promise<number>;
  ttl: (key: string) => Promise<number>;
  sadd: (key: string, ...members: string[]) => Promise<number>;
  smembers: (key: string) => Promise<string[]>;
  srem: (key: string, ...members: string[]) => Promise<number>;
  lpush: (key: string, ...values: string[]) => Promise<number>;
  lrange: (key: string, start: number, stop: number) => Promise<string[]>;
};

type ExpiringEntry = {
  value: string;
  expiresAt: number | null;
};

export function createMemoryRedis(): MemoryRedis {
  const strings = new Map<string, ExpiringEntry>();
  const sets = new Map<string, Set<string>>();
  const lists = new Map<string, string[]>();

  function isExpired(entry: ExpiringEntry | undefined): boolean {
    return entry?.expiresAt != null && entry.expiresAt <= Date.now();
  }

  function getEntry(key: string): ExpiringEntry | undefined {
    const entry = strings.get(key);
    if (isExpired(entry)) {
      strings.delete(key);
      return undefined;
    }
    return entry;
  }

  return {
    async get(key) {
      return getEntry(key)?.value ?? null;
    },
    async set(key, value) {
      strings.set(key, { value, expiresAt: null });
      return "OK";
    },
    async expire(key, seconds) {
      const entry = getEntry(key);
      if (!entry) {
        return 0;
      }
      entry.expiresAt = Date.now() + seconds * 1000;
      strings.set(key, entry);
      return 1;
    },
    async ttl(key) {
      const entry = getEntry(key);
      if (!entry) {
        return -2;
      }
      if (entry.expiresAt == null) {
        return -1;
      }
      return Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000));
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
        if (lists.delete(key)) {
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
    async lpush(key, ...values) {
      const list = lists.get(key) ?? [];
      lists.set(key, [...values, ...list]);
      return values.length;
    },
    async lrange(key, start, stop) {
      const list = lists.get(key) ?? [];
      const end = stop < 0 ? list.length + stop + 1 : stop + 1;
      return list.slice(start, end);
    },
  };
}
