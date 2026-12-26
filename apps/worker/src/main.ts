import { Worker, type Job } from "bullmq";

const redisUrl = process.env.REDIS_URL;
if (!redisUrl) throw new Error("REDIS_URL is required to start the urevent worker");

const worker = new Worker("ticket.generate", async (job: Job<Record<string, unknown>>) => {
  console.log(JSON.stringify({ event: "job.completed", queue: job.queueName, jobId: job.id, name: job.name, data: job.data }));
}, { connection: { url: redisUrl, maxRetriesPerRequest: null }, concurrency: 10 });

const emailWorker = new Worker("ticket.email", async (job: Job<Record<string, unknown>>) => {
  console.log(JSON.stringify({ event: "ticket.email.completed", jobId: job.id, data: job.data }));
}, { connection: { url: redisUrl, maxRetriesPerRequest: null }, concurrency: 5 });

const notificationWorker = new Worker("notification.send", async (job: Job<Record<string, unknown>>) => {
  console.log(JSON.stringify({ event: "notification.completed", jobId: job.id, data: job.data }));
}, { connection: { url: redisUrl, maxRetriesPerRequest: null }, concurrency: 5 });

for (const current of [worker, emailWorker, notificationWorker]) {
  current.on("completed", (job) => console.log(JSON.stringify({ event: "worker.completed", queue: job.queueName, jobId: job.id })));
  current.on("failed", (job, error) => console.error(JSON.stringify({ event: "worker.failed", queue: job?.queueName, jobId: job?.id, error: error.message })));
}

async function shutdown() { await Promise.all([worker.close(), emailWorker.close(), notificationWorker.close()]); process.exit(0); }
process.on("SIGTERM", () => void shutdown());
process.on("SIGINT", () => void shutdown());
