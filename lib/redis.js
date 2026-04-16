import { createClient } from "redis";

let redisClientPromise;

function createRedisClient() {
  const client = createClient({
    url: process.env.REDIS_URL
  });

  client.on("error", (error) => {
    console.error("Redis error:", error);
  });

  return client.connect().then(() => {
    console.log("✅ Redis connected");
    return client;
  });
}

export async function getRedisClient() {
  if (!redisClientPromise) {
    redisClientPromise = createRedisClient();
  }

  return redisClientPromise;
}