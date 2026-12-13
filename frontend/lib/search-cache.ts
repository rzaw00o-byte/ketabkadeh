// Short-lived in-memory cache; never stores failed requests or private data.
export class SearchCache<T> {
  private entries = new Map<string, { value: T; expires: number }>();

  private ttlMs: number;
  private limit: number;

  constructor(ttlMs = 30_000, limit = 30) {
    this.ttlMs = ttlMs;
    this.limit = Math.max(0, limit);
  }

  get(query: string, now = Date.now()): T | undefined {
    const entry = this.entries.get(query);
    if (!entry) return undefined;
    if (entry.expires <= now) {
      this.entries.delete(query);
      return undefined;
    }
    this.entries.delete(query);
    this.entries.set(query, entry);
    return entry.value;
  }

  set(query: string, value: T, now = Date.now()) {
    this.entries.delete(query);
    this.entries.set(query, { value, expires: now + this.ttlMs });
    while (this.entries.size > this.limit) {
      const oldest = this.entries.keys().next();
      if (oldest.done) break;
      this.entries.delete(oldest.value);
    }
  }
}
