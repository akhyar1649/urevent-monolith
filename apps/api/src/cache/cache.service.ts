import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";

@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly client: Redis | null;
  constructor(config: ConfigService) {
    const url = config.get<string>("REDIS_URL");
    this.client = url ? new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 1 }) : null;
  }
  async get<T>(key: string): Promise<T | null> {
    if (!this.client) return null;
    try { if (this.client.status === "wait") await this.client.connect(); const value = await this.client.get(key); return value ? JSON.parse(value) as T : null; } catch { return null; }
  }
  async set(key: string, value: unknown, ttlSeconds: number) {
    if (!this.client) return;
    try { if (this.client.status === "wait") await this.client.connect(); await this.client.set(key, JSON.stringify(value), "EX", ttlSeconds); } catch { /* cache must never block the request */ }
  }
  async del(key: string) { if (!this.client) return; try { await this.client.del(key); } catch { /* best effort */ } }
  async delByPrefix(prefix: string) {
    if (!this.client) return;
    try {
      if (this.client.status === "wait") await this.client.connect();
      let cursor = "0";
      do {
        const [nextCursor, keys] = await this.client.scan(cursor, "MATCH", `${prefix}*`, "COUNT", 100);
        cursor = nextCursor;
        if (keys.length) await this.client.del(...keys);
      } while (cursor !== "0");
    } catch { /* cache invalidation must never block the request */ }
  }
  async ping() { if (!this.client) return "disabled"; try { if (this.client.status === "wait") await this.client.connect(); return await this.client.ping(); } catch { return "unavailable"; } }
  async onModuleDestroy() { if (this.client) await this.client.quit().catch(() => undefined); }
}
