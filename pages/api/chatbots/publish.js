import pool from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth/requireUser.js";
import { requireOrgRole } from "../../../lib/auth/requireOrgRole.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const user = await requireUser(req);
    const { chatbotId } = req.body;

    if (!chatbotId) {
      return res.status(400).json({ error: "chatbotId is required." });
    }

    const chatbotResult = await pool.query(
      `
      SELECT *
      FROM chatbots
      WHERE id = $1
      LIMIT 1
      `,
      [chatbotId]
    );

    const chatbot = chatbotResult.rows[0];

    if (!chatbot) {
      return res.status(404).json({ error: "Chatbot not found." });
    }

    await requireOrgRole(user.id, chatbot.organization_id, ["owner", "admin"]);

    const result = await pool.query(
      `
      UPDATE chatbots
      SET status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
      `,
      ["published", chatbotId]
    );

    return res.status(200).json({
      success: true,
      chatbot: result.rows[0]
    });
  } catch (error) {
    console.error("Publish chatbot error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (error.message === "Forbidden") {
      return res.status(403).json({ error: "Forbidden" });
    }

    return res.status(500).json({ error: "Failed to publish chatbot." });
  }
}