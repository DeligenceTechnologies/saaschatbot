import pool from "../../../lib/db";

export default async function handler(req, res) {
  try {
    const { publicWidgetKey } = req.query;

    if (!publicWidgetKey) {
      return res.status(400).json({ error: "publicWidgetKey is required." });
    }

    const result = await pool.query(
      `
      SELECT
        name,
        welcome_message,
        primary_color,
        logo_url
      FROM chatbots
      WHERE public_widget_key = $1 AND status = 'published'
      LIMIT 1
      `,
      [publicWidgetKey]
    );

    const bot = result.rows[0];

    if (!bot) {
      return res.status(404).json({ error: "Chatbot not found." });
    }

    return res.status(200).json({
      success: true,
      chatbot: bot
    });
  } catch (error) {
    return res.status(500).json({ error: "Failed to load widget config." });
  }
}