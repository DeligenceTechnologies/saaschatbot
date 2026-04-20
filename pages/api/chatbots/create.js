import pool from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth/requireUser.js";
import { requireOrgRole } from "../../../lib/auth/requireOrgRole.js";
import { slugify } from "../../../lib/utils/slugify.js";
import { generatePublicWidgetKey } from "../../../lib/utils/generatePublicWidgetKey.js";
import { assertChatbotCreationAllowed } from "../../../lib/billing/assertChatbotCreationAllowed.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const user = await requireUser(req);

    const {
      organizationId,
      name,
      welcomeMessage,
      primaryColor,
      allowedDomains,
      promptTemplate,
      status,
      themeName,
      bubbleShape,
      fontFamily
    } = req.body;

    const normalizedAllowedDomains = Array.isArray(allowedDomains)
      ? allowedDomains.map((d) => String(d).trim()).filter(Boolean)
      : String(allowedDomains || "")
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean);

    if (!organizationId || !name || !name.trim()) {
      return res.status(400).json({
        error: "organizationId and chatbot name are required."
      });
    }

    await requireOrgRole(user.id, organizationId, ["owner", "admin"]);
    await assertChatbotCreationAllowed(organizationId);

    const baseSlug = slugify(name);
    let slug = baseSlug;
    let counter = 1;

    while (true) {
      const existing = await pool.query(
        `
        SELECT id
        FROM chatbots
        WHERE slug = $1
        LIMIT 1
        `,
        [slug]
      );

      if (!existing.rows[0]) {
        break;
      }

      counter += 1;
      slug = `${baseSlug}-${counter}`;
    }

    const publicWidgetKey = generatePublicWidgetKey();

    const result = await pool.query(
      `
      INSERT INTO chatbots (
        organization_id,
        name,
        slug,
        welcome_message,
        primary_color,
        allowed_domains,
        prompt_template,
        status,
        theme_name,
        bubble_shape,
        font_family,
        public_widget_key
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
      `,
      [
        organizationId,
        name.trim(),
        slug,
        welcomeMessage || "Hi! How can I help you today?",
        primaryColor || "#111827",
        normalizedAllowedDomains,
        promptTemplate || "",
        status || "draft",
        themeName || "modern",
        bubbleShape || "rounded",
        fontFamily || "Arial, sans-serif",
        publicWidgetKey
      ]
    );

    return res.status(200).json({
      success: true,
      chatbot: result.rows[0]
    });
  } catch (error) {
    console.error("Create chatbot error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (error.message === "Forbidden") {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (
      error.message.includes("limit reached") ||
      error.message.includes("No subscription plan found") ||
      error.message.includes("subscription is not active")
    ) {
      return res.status(403).json({ error: error.message });
    }

    return res.status(500).json({ error: "Failed to create chatbot." });
  }
}