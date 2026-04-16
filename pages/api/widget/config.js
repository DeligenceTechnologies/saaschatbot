import pool from "../../../lib/db.js";
import { checkAllowedDomain } from "../../../lib/chat/checkAllowedDomain.js";

function normalizeDomain(value = "") {
  return String(value).trim().toLowerCase();
}

function isPreviewAuthorized(req) {
  const previewKeyFromRequest =
    req.headers["x-widget-preview-key"] ||
    req.query.previewKey ||
    "";

  const previewKeyFromEnv = process.env.WIDGET_PREVIEW_KEY || "";

  if (!previewKeyFromEnv) {
    return false;
  }

  return String(previewKeyFromRequest) === String(previewKeyFromEnv);
}

export default async function handler(req, res) {
  try {
    const { key, domain } = req.query;

    if (!key) {
      return res.status(400).json({ error: "Widget key is required." });
    }

    const normalizedDomain = normalizeDomain(domain);
    const previewAuthorized = isPreviewAuthorized(req);

    const result = await pool.query(
      `
      SELECT *
      FROM chatbots
      WHERE public_widget_key = $1
      LIMIT 1
      `,
      [key]
    );

    const bot = result.rows[0];

    if (!bot) {
      return res.status(404).json({ error: "Chatbot not found." });
    }

    const isPublished = bot.status === "published";

    if (!isPublished && !previewAuthorized) {
      return res.status(404).json({ error: "Published chatbot not found." });
    }

    if (!previewAuthorized) {
      const allowed = checkAllowedDomain(bot.allowed_domains, normalizedDomain);

      if (!allowed) {
        return res.status(403).json({ error: "Domain not allowed." });
      }
    }

    return res.status(200).json({
      success: true,
      chatbot: {
        id: bot.id,
        name: bot.name,
        slug: bot.slug,
        welcomeMessage: bot.welcome_message,
        primaryColor: bot.primary_color,
        themeName: bot.theme_name,
        bubbleShape: bot.bubble_shape,
        fontFamily: bot.font_family,
        status: bot.status
      },
      isPreview: previewAuthorized
    });
  } catch (error) {
    console.error("Widget config error:", error);
    return res.status(500).json({ error: "Failed to load widget config." });
  }
}