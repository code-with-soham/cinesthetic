export class MetadataProviderError extends Error {
  constructor(code, message, httpStatus = 500, retryAfterSeconds) {
    super(message);
    this.name = "MetadataProviderError";
    this.code = code;
    this.httpStatus = httpStatus;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class BoundedTtlCache {
  constructor(maxEntries = 250) {
    this.store = new Map();
    this.maxEntries = maxEntries;
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key, value, ttlMs) {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  clear() {
    const count = this.store.size;
    this.store.clear();
    return count;
  }

  size() {
    const now = Date.now();
    for (const [k, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(k);
      }
    }
    return this.store.size;
  }
}

export class SlidingWindowRateLimiter {
  constructor(maxRequests = 60, windowMs = 60_000) {
    this.hits = new Map();
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  check(clientKey) {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(clientKey) || []).filter((ts) => ts > cutoff);

    if (recent.length >= this.maxRequests) {
      const oldest = recent[0];
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - now);
      this.hits.set(clientKey, recent);
      return { allowed: false, retryAfterSeconds: Math.ceil(retryAfterMs / 1000) };
    }

    recent.push(now);
    this.hits.set(clientKey, recent);
    return { allowed: true };
  }
}
