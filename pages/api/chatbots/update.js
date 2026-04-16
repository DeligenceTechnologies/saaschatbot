import pool from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth/requireUser.js";
import { slugify } from "../../../lib/utils/slugify.js";
import { requireOrgRole } from "../../../lib/auth/requireOrgRole.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const user = await requireUser(req);
    const {
      chatbotId,
      name,
      welcomeMessage,
      primaryColor,
      promptTemplate,
      allowedDomains,
      status,
      themeName,
      bubbleShape,
      fontFamily
    } = req.body;

    if (!chatbotId) {
      return res.status(400).json({ error: "chatbotId is required." });
    }
    await requireOrgRole(user.id, existing.organization_id, ["owner", "admin", "editor"]);

    const existingResult = await pool.query(
      `
      SELECT c.*
      FROM chatbots c
      INNER JOIN organization_members om ON om.organization_id = c.organization_id
      WHERE c.id = $1 AND om.user_id = $2
      LIMIT 1
      `,
      [chatbotId, user.id]
    );

    const existing = existingResult.rows[0];

    if (!existing) {
      return res.status(404).json({ error: "Chatbot not found." });
    }

    let slug = existing.slug;

    if (name && name.trim() !== existing.name) {
      const baseSlug = slugify(name);
      slug = baseSlug;
      let counter = 1;

      while (true) {
        const slugCheck = await pool.query(
          `SELECT id FROM chatbots WHERE slug = $1 AND id <> $2 LIMIT 1`,
          [slug, chatbotId]
        );

        if (!slugCheck.rows[0]) break;
        counter += 1;
        slug = `${baseSlug}-${counter}`;
      }
    }

    const result = await pool.query(
      `
      UPDATE chatbots
      SET
        name = $1,
        slug = $2,
        welcome_message = $3,
        primary_color = $4,
        theme_name = $5,
        bubble_shape = $6,
        font_family = $7,
        prompt_template = $8,
        allowed_domains = $9,
        status = $10,
        updated_at = NOW()
      WHERE id = $11
      RETURNING *
      `,
      [
        name || existing.name,
        slug,
        welcomeMessage ?? existing.welcome_message,
        primaryColor ?? existing.primary_color,
        themeName ?? existing.theme_name,
        bubbleShape ?? existing.bubble_shape,
        fontFamily ?? existing.font_family,
        promptTemplate ?? existing.prompt_template,
        allowedDomains ?? existing.allowed_domains,
        status ?? existing.status,
        chatbotId
      ]
    );

    return res.status(200).json({
      success: true,
      chatbot: result.rows[0]
    });
  } catch (error) {
    console.error("Update chatbot error:", error);
    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }
    return res.status(500).json({ error: "Failed to update chatbot." });
  }
}