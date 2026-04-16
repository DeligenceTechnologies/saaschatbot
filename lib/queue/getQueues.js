import { QueueEvents } from "bullmq";
import connection from "./connection";
import { ingestionQueue } from "./enqueueIngestion";
import { INGEST_QUEUE_NAME } from "./constants";

const ingestionQueueEvents = new QueueEvents(INGEST_QUEUE_NAME, {
  connection,
  prefix: process.env.REDIS_PREFIX || "chatbot"
});

ingestionQueueEvents.on("completed", ({ jobId }) => {
  console.log(`Ingestion job completed: ${jobId}`);
});

ingestionQueueEvents.on("failed", ({ jobId, failedReason }) => {
  console.error(`Ingestion job failed: ${jobId}`, failedReason);
});

export { ingestionQueue, ingestionQueueEvents };