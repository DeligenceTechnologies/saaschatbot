import pool from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth/requireUser.js";

export default async function handler(req, res) {
  try {
    const user = await requireUser(req);
    const { organizationId } = req.query;

    if (!organizationId) {
      return res.status(400).json({ error: "organizationId is required." });
    }

    const result = await pool.query(
      `
      SELECT
        c.id,
        c.organization_id,
        c.name,
        c.slug,
        c.welcome_message,
        c.primary_color,
        c.theme_name,
        c.bubble_shape,
        c.font_family,
        c.prompt_template,
        c.allowed_domains,
        c.status,
        c.public_widget_key,
        c.created_at,
        c.updated_at
      FROM chatbots c
      INNER JOIN organization_members om
        ON om.organization_id = c.organization_id
      WHERE c.organization_id = $1
        AND om.user_id = $2
      ORDER BY c.created_at DESC
      `,
      [organizationId, user.id]
    );

    return res.status(200).json({
      success: true,
      chatbots: result.rows
    });
  } catch (error) {
    console.error("List chatbots error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    return res.status(500).json({ error: "Failed to list chatbots." });
  }
}