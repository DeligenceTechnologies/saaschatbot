import pool from "../../../lib/db.js";
import { requireSessionUser } from "../../../lib/auth/requireSessionUser.js";
import { startPerf, logPerf } from "../../../lib/utils/perf.js";

export default async function handler(req, res) {
  const totalStart = startPerf();

  try {
    const authStart = startPerf();
    const user = requireSessionUser(req);
    logPerf("conversations-list requireUser", authStart);

    const { chatbotId } = req.query;

    if (!chatbotId) {
      return res.status(400).json({ error: "chatbotId is required." });
    }

    const accessStart = startPerf();
    const accessCheck = await pool.query(
      `
      SELECT c.organization_id
      FROM chatbots c
      INNER JOIN organization_members om
        ON om.organization_id = c.organization_id
      WHERE c.id = $1
        AND om.user_id = $2
      LIMIT 1
      `,
      [chatbotId, user.id]
    );
    logPerf("conversations-list access-check", accessStart);

    if (!accessCheck.rows[0]) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const dbStart = startPerf();
    const result = await pool.query(
      `
      SELECT
        id,
        organization_id,
        chatbot_id,
        source,
        created_at
      FROM conversations
      WHERE chatbot_id = $1
      ORDER BY created_at DESC
      LIMIT 100
      `,
      [chatbotId]
    );
    logPerf("conversations-list db-query", dbStart);

    logPerf("conversations-list total", totalStart);

    return res.status(200).json({
      success: true,
      conversations: result.rows
    });
  } catch (error) {
    console.error("List conversations error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    return res.status(500).json({ error: "Failed to list conversations." });
  }
}