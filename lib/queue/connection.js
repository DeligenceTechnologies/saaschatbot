import IORedis from "ioredis";

let connection;

if (!global._bullmqRedisConnection) {
  global._bullmqRedisConnection = new IORedis(process.env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false
  });

  global._bullmqRedisConnection.on("error", (error) => {
    console.error("BullMQ Redis connection error:", error);
  });
}

connection = global._bullmqRedisConnection;

export default connection;