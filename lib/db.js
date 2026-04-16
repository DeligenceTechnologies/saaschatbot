import { Pool } from "pg";

let pool;

if (!global._saasChatbotPgPool) {
  global._saasChatbotPgPool = new Pool({
    connectionString: process.env.DATABASE_URL
  });
}

pool = global._saasChatbotPgPool;

export default pool;