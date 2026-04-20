import pool from "../../../lib/db.js";
import { requireSessionUser } from "../../../lib/auth/requireSessionUser.js";
import { withTenant } from "../../../lib/dbTenant.js";

export default async function handler(req, res) {
  try {
    const user = requireSessionUser(req);
    const { chatbotId } = req.query;

    if (!chatbotId) {
      return res.status(400).json({ error: "chatbotId is required." });
    }

    const accessCheck = await pool.query(
      `
      SELECT c.id, c.organization_id
      FROM chatbots c
      INNER JOIN organization_members om
        ON om.organization_id = c.organization_id
      WHERE c.id = $1
        AND om.user_id = $2
      LIMIT 1
      `,
      [chatbotId, user.id]
    );

    const chatbot = accessCheck.rows[0];

    if (!chatbot) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const result = await withTenant(chatbot.organization_id, async (db) => {
      return db.query(
        `
        SELECT
          file_count,
          conversation_count,
          lead_count,
          tokens_used,
          vector_queries
        FROM chatbot_stats
        WHERE chatbot_id = $1
        LIMIT 1
        `,
        [chatbotId]
      );
    });

    const stats = result.rows[0] || {
      file_count: 0,
      conversation_count: 0,
      lead_count: 0,
      tokens_used: 0,
      vector_queries: 0
    };

    return res.status(200).json({
      success: true,
      summary: {
        files: stats.file_count,
        conversations: stats.conversation_count,
        leads: stats.lead_count,
        tokensUsed: stats.tokens_used,
        vectorQueries: stats.vector_queries
      }
    });
  } catch (error) {
    console.error("Analytics summary error:", error);
    return res.status(500).json({ error: "Failed to load analytics" });
  }
}