import pool from "../db";
import { getSessionFromRequest } from "./session";

// 🔑 simple in-memory cache (per server instance)
const userCache = new Map();

const CACHE_TTL = 60 * 1000; // 1 minute

export async function requireUser(req) {
  const session = getSessionFromRequest(req);

  if (!session?.userId) {
    throw new Error("Unauthorized");
  }

  const cacheKey = session.userId;

  const cached = userCache.get(cacheKey);

  // ✅ serve from memory cache
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  // 🧠 fallback to DB
  const result = await pool.query(
    `
    SELECT id, name, email
    FROM users
    WHERE id = $1
    LIMIT 1
    `,
    [session.userId]
  );

  const user = result.rows[0];

  if (!user) {
    throw new Error("Unauthorized");
  }

  // ✅ cache result
  userCache.set(cacheKey, {
    user,
    expiresAt: Date.now() + CACHE_TTL
  });

  return user;
}