import { getRedisClient } from "../redis";

export async function checkRateLimit({
  key,
  limit,
  windowSeconds
}) {
  const redis = await getRedisClient();

  const current = await redis.incr(key);

  if (current === 1) {
    await redis.expire(key, windowSeconds);
  }

  return {
    allowed: current <= limit,
    current,
    limit
  };
}