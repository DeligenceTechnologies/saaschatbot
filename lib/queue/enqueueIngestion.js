import { Queue } from "bullmq";
import connection from "./connection";
import { INGEST_QUEUE_NAME, INGEST_JOB_NAME } from "./constants";

const queue = new Queue(INGEST_QUEUE_NAME, {
  connection,
  prefix: process.env.REDIS_PREFIX || "chatbot"
});

export async function enqueueIngestionJob(payload) {
  const job = await queue.add(INGEST_JOB_NAME, payload, {
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 5000
    },
    removeOnComplete: 1000,
    removeOnFail: 5000
  });

  return job;
}

export { queue as ingestionQueue };