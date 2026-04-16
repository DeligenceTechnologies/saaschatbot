import pool from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth/requireUser.js";
import { getRedisClient } from "../../../lib/redis.js";

export default async function handler(req, res) {
  try {
    const user = await requireUser(req);
    const { chatbotId } = req.query;

    if (!chatbotId) {
      return res.status(400).json({ error: "chatbotId is required." });
    }

    let redis = null;
    const cacheKey = `bot:overview:${chatbotId}:${user.id}`;

    try {
      redis = await getRedisClient();
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.status(200).json(JSON.parse(cached));
      }
    } catch (error) {
      console.warn("Redis unavailable for bot overview cache:", error.message);
    }

    const result = await pool.query(
      `
      SELECT
        c.id,
        c.organization_id,
        c.name,
        c.slug,
        c.status,
        c.primary_color,
        c.welcome_message,
        c.public_widget_key,
        c.bubble_shape,
        c.theme_name,
        c.font_family,
        COUNT(DISTINCT kf.id)::int AS file_count,
        COUNT(DISTINCT conv.id)::int AS conversation_count,
        COUNT(DISTINCT l.id)::int AS lead_count
      FROM chatbots c
      INNER JOIN organization_members om
        ON om.organization_id = c.organization_id
      LEFT JOIN knowledge_files kf
        ON kf.chatbot_id = c.id
      LEFT JOIN conversations conv
        ON conv.chatbot_id = c.id
      LEFT JOIN leads l
        ON l.chatbot_id = c.id
      WHERE c.id = $1
        AND om.user_id = $2
      GROUP BY c.id
      LIMIT 1
      `,
      [chatbotId, user.id]
    );

    const bot = result.rows[0];

    if (!bot) {
      return res.status(404).json({ error: "Bot not found." });
    }

    const response = {
      success: true,
      bot
    };

    if (redis) {
      try {
        await redis.set(cacheKey, JSON.stringify(response), { EX: 30 });
      } catch (error) {
        console.warn("Redis set failed for bot overview cache:", error.message);
      }
    }

    return res.status(200).json(response);
  } catch (error) {
    console.error("Bot overview error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    return res.status(500).json({ error: "Failed to load bot overview." });
  }
}