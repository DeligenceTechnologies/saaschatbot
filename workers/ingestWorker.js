const { default: dotenv } = await import("dotenv");
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const { Worker } = await import("bullmq");
const { default: connection } = await import("../lib/queue/connection.js");
const { INGEST_QUEUE_NAME } = await import("../lib/queue/constants.js");
const { processIngestionJob } = await import("../lib/queue/processIngestionJob.js");

console.log("OPENAI_API_KEY loaded:", !!process.env.OPENAI_API_KEY);

const worker = new Worker(
  INGEST_QUEUE_NAME,
  async (job) => {
    console.log(`Processing ingestion job ${job.id} for file ${job.data.fileId}`);
    return processIngestionJob(job);
  },
  {
    connection,
    prefix: process.env.REDIS_PREFIX || "chatbot",
    concurrency: 5,
    removeOnComplete: {
      count: 1000
    },
    removeOnFail: {
      count: 5000
    }
  }
);

worker.on("ready", () => {
  console.log("Ingestion worker is ready.");
});

worker.on("completed", (job, result) => {
  console.log(`Job ${job.id} completed.`, result);
});

worker.on("failed", (job, error) => {
  console.error(`Job ${job?.id} failed:`, error);
});

worker.on("error", (error) => {
  console.error("Worker error:", error);
});

process.on("SIGTERM", async () => {
  await worker.close();
  process.exit(0);
});

process.on("SIGINT", async () => {
  await worker.close();
  process.exit(0);
});