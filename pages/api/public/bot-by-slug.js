import pool from "../../../lib/db.js";

export default async function handler(req, res) {
  try {
    const { slug } = req.query;

    if (!slug) {
      return res.status(400).json({ error: "slug is required." });
    }

    const result = await pool.query(
      `
      SELECT *
      FROM chatbots
      WHERE slug = $1 AND status = 'published'
      LIMIT 1
      `,
      [slug]
    );

    const chatbot = result.rows[0];

    if (!chatbot) {
      return res.status(404).json({ error: "Published chatbot not found." });
    }

    return res.status(200).json({
      success: true,
      chatbot
    });
  } catch (error) {
    console.error("Public bot by slug error:", error);
    return res.status(500).json({ error: "Failed to fetch chatbot." });
  }
}