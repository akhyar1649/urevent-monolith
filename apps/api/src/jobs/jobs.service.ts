import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Queue } from "bullmq";

@Injectable()
export class JobsService implements OnModuleDestroy {
  private readonly queues = new Map<string, Queue>();
  private readonly redisUrl?: string;
  constructor(config: ConfigService) { this.redisUrl = config.get<string>("REDIS_URL"); }
  async enqueue(name: "ticket.generate" | "ticket.email" | "notification.send", data: Record<string, unknown>) {
    if (!this.redisUrl) return { queued: false, reason: "REDIS_URL is not configured" };
    let queue = this.queues.get(name);
    if (!queue) { queue = new Queue(name, { connection: { url: this.redisUrl, maxRetriesPerRequest: null } }); this.queues.set(name, queue); }
    await queue.add(name, data, { attempts: 5, backoff: { type: "exponential", delay: 1000 }, removeOnComplete: 100, removeOnFail: 500 });
    return { queued: true };
  }
  async onModuleDestroy() { await Promise.all([...this.queues.values()].map((queue) => queue.close())); }
}
