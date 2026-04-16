import pool from "../../../lib/db";
import { requireUser } from "../../../lib/auth/requireUser";

export default async function handler(req, res) {
  try {
    const user = await requireUser(req);
    const { conversationId } = req.query;

    if (!conversationId) {
      return res.status(400).json({ error: "conversationId is required." });
    }

    const accessCheck = await pool.query(
      `
      SELECT conv.id
      FROM conversations conv
      INNER JOIN chatbots c ON c.id = conv.chatbot_id
      INNER JOIN organization_members om ON om.organization_id = c.organization_id
      WHERE conv.id = $1 AND om.user_id = $2
      LIMIT 1
      `,
      [conversationId, user.id]
    );

    if (!accessCheck.rows[0]) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const result = await pool.query(
      `
      SELECT *
      FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC
      `,
      [conversationId]
    );

    return res.status(200).json({
      success: true,
      messages: result.rows
    });
  } catch (error) {
    return res.status(401).json({ error: "Unauthorized" });
  }
}