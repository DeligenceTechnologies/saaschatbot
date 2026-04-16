import IORedis from "ioredis";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  throw new Error("REDIS_URL is missing in .env.local");
}

const isTls = redisUrl.startsWith("rediss://");

const redis = new IORedis(redisUrl, {
  maxRetriesPerRequest: 1,
  enableReadyCheck: false,
  tls: isTls ? {} : undefined
});

redis.on("error", (error) => {
  console.error("Redis clear script connection error:", error.message);
});

async function clear() {
  try {
    await redis.flushdb();
    console.log("Redis cleared successfully.");
  } finally {
    redis.disconnect();
  }
}

clear().catch((error) => {
  console.error("Failed to clear Redis:", error);
  process.exit(1);
});