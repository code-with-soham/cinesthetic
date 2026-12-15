import "./env.js";
import Redis from "ioredis";

/**
 * Lightweight in-memory fallback implementing the Redis commands used by CacheService
 * when REDIS_URL is omitted (e.g. unit tests or standalone local development).
 */
class InMemoryRedisFallback {
  constructor() {
    this.store = new Map();
    this.isFallback = true;
  }

  _getValidEntry(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry;
  }

  async ping() {
    return "PONG";
  }

  async get(key) {
    const entry = this._getValidEntry(key);
    return entry ? entry.value : null;
  }

  async setex(key, ttlSeconds, value) {
    this.store.set(key, {
      value,
      expiresAt: ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : null,
    });
    return "OK";
  }

  async del(...keys) {
    let count = 0;
    for (const key of keys) {
      if (this.store.delete(key)) count += 1;
    }
    return count;
  }

  async keys(pattern) {
    const escaped = pattern
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, ".*");
    const regex = new RegExp(`^${escaped}$`);
    const matched = [];
    for (const key of this.store.keys()) {
      if (this._getValidEntry(key) && regex.test(key)) {
        matched.push(key);
      }
    }
    return matched;
  }

  async mget(...keys) {
    return Promise.all(keys.map((k) => this.get(k)));
  }

  async exists(key) {
    return this._getValidEntry(key) ? 1 : 0;
  }

  async ttl(key) {
    const entry = this._getValidEntry(key);
    if (!entry) return -2;
    if (!entry.expiresAt) return -1;
    return Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000));
  }

  async incrby(key, amount = 1) {
    const entry = this._getValidEntry(key);
    const next = (entry ? Number(entry.value) || 0 : 0) + amount;
    this.store.set(key, { value: String(next), expiresAt: entry?.expiresAt || null });
    return next;
  }

  async expire(key, seconds) {
    const entry = this._getValidEntry(key);
    if (!entry) return 0;
    entry.expiresAt = Date.now() + seconds * 1000;
    return 1;
  }

  async flushall() {
    this.store.clear();
    return "OK";
  }

  pipeline() {
    const ops = [];
    const self = this;
    return {
      setex(key, ttl, value) {
        ops.push(() => self.setex(key, ttl, value));
        return this;
      },
      async exec() {
        const results = [];
        for (const op of ops) {
          results.push([null, await op()]);
        }
        return results;
      },
    };
  }

  on() {
    return this;
  }
}

const redisUrl = process.env.NODE_ENV === "test" ? "" : process.env.REDIS_URL?.trim();

let redisInstance;
let fallbackMode = false;

if (redisUrl) {
  redisInstance = new Redis(redisUrl, {
    maxRetriesPerRequest: 2,
    lazyConnect: false,
    retryStrategy(times) {
      if (times > 3) return null;
      return Math.min(times * 200, 1000);
    },
  });
  redisInstance.on("connect", () => {
    console.log("Redis connected");
  });
  redisInstance.on("error", (error) => {
    console.error("Redis connection error:", error.message);
  });
} else {
  fallbackMode = true;
  redisInstance = new InMemoryRedisFallback();
}

export let redis = redisInstance;
export function useLocalCache() {
  if (fallbackMode) return;
  redis.disconnect();
  redis = new InMemoryRedisFallback();
  fallbackMode = true;
}
export const isRedisConfigured = () => Boolean(redisUrl);
export const isRedisFallback = () => fallbackMode;
