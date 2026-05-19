import { Redis } from "@upstash/redis";

// Use globalThis so the in-memory fallback is shared across ALL Edge runtime
// contexts in local dev, and across requests in the same Cloudflare Worker isolate.
const G = globalThis as any;
if (!G.__redisFallback) {
  G.__redisFallback = {
    store: new Map<string, { value: any; expiresAt?: number }>(),
    lists: new Map<string, any[]>(),
    useMemory:
      process.env.USE_MEMORY_REDIS === "1" ||
      process.env.USE_MEMORY_REDIS === "true",
  };
}
const fb = G.__redisFallback;

class InMemoryRedis {
  private clean(key: string) {
    const item = fb.store.get(key);
    if (item && item.expiresAt && Date.now() > item.expiresAt) {
      fb.store.delete(key);
      return undefined;
    }
    return item;
  }

  async get<T>(key: string): Promise<T | null> {
    const item = this.clean(key);
    return item ? item.value : null;
  }

  async set(key: string, value: any, opts?: { ex?: number; px?: number }) {
    const expiresAt =
      opts?.ex
        ? Date.now() + opts.ex * 1000
        : opts?.px
        ? Date.now() + opts.px
        : undefined;
    fb.store.set(key, { value, expiresAt });
    return "OK";
  }

  async del(...keys: string[]) {
    let count = 0;
    for (const key of keys) {
      if (fb.store.delete(key)) count++;
      if (fb.lists.delete(key)) count++;
    }
    return count;
  }

  async lrange(key: string, start: number, stop: number) {
    const list = fb.lists.get(key) || [];
    return stop === -1 ? list.slice(start) : list.slice(start, stop + 1);
  }

  async rpush(key: string, ...values: any[]) {
    const list = fb.lists.get(key) || [];
    list.push(...values);
    fb.lists.set(key, list);
    return list.length;
  }

  async expire(key: string, seconds: number) {
    const item = fb.store.get(key);
    if (item) {
      item.expiresAt = Date.now() + seconds * 1000;
      return 1;
    }
    const list = fb.lists.get(key);
    if (list) {
      fb.store.set(`__ttl:${key}`, {
        value: 1,
        expiresAt: Date.now() + seconds * 1000,
      });
      return 1;
    }
    return 0;
  }

  async ping() {
    return "PONG";
  }
}

const upstash = Redis.fromEnv();
const memory = new InMemoryRedis();

if (fb.useMemory) {
  console.log("[Redis] Using in-memory store (USE_MEMORY_REDIS is set).");
} else {
  console.log("[Redis] Using Upstash Redis (will fallback to memory if quota exceeded).");
}

const _handler = {
  get(_target: any, prop: string | symbol) {
    return async (...args: any[]) => {
      if (fb.useMemory) {
        return (memory as any)[prop](...args);
      }
      try {
        return await (upstash as any)[prop](...args);
      } catch (err: any) {
        if (
          err?.message?.includes("max requests limit exceeded") ||
          err?.name === "UpstashError"
        ) {
          fb.useMemory = true;
          console.warn(
            "[Redis] Upstash unavailable (quota exceeded?). Switched to in-memory store."
          );
          return (memory as any)[prop](...args);
        }
        throw err;
      }
    };
  },
};

export const redis: {
  get<TData = unknown>(key: string): Promise<TData | null>;
  set(key: string, value: unknown, opts?: { ex?: number; px?: number }): Promise<"OK" | null>;
  del(...keys: string[]): Promise<number>;
  lrange<TData = unknown>(key: string, start: number, stop: number): Promise<TData[]>;
  rpush<TData = unknown>(key: string, ...values: TData[]): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  ping(): Promise<"PONG">;
} = new Proxy({} as any, _handler);

export function parseRedisJson(value: unknown): any {
  if (value == null) return null;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
}
