import pool from "../../../lib/db.js";
import { chatbotGraph } from "../../../lib/graph/chatbotGraph.js";
import { meterUsage } from "../../../lib/usage/meter.js";
import { checkAllowedDomain } from "../../../lib/chat/checkAllowedDomain.js";
import { checkRateLimit } from "../../../lib/guardrails/rateLimit.js";
import { assertMessageUsageAllowed } from "../../../lib/billing/assertMessageUsageAllowed.js";

function normalizeDomain(value = "") {
  return String(value).trim().toLowerCase();
}

function isPreviewAuthorized(req) {
  const previewKeyFromRequest =
    req.headers["x-widget-preview-key"] ||
    req.body?.previewKey ||
    "";

  const previewKeyFromEnv = process.env.WIDGET_PREVIEW_KEY || "";

  if (!previewKeyFromEnv) {
    return false;
  }

  return String(previewKeyFromRequest) === String(previewKeyFromEnv);
}

async function ensureConversation({
  conversationId,
  organizationId,
  chatbotId
}) {
  const existingResult = await pool.query(
    `
    SELECT id
    FROM conversations
    WHERE id = $1
    LIMIT 1
    `,
    [conversationId]
  );

  if (!existingResult.rows[0]) {
    await pool.query(
      `
      INSERT INTO conversations (id, organization_id, chatbot_id, source)
      VALUES ($1, $2, $3, $4)
      `,
      [conversationId, organizationId, chatbotId, "widget"]
    );
  }
}

async function getRecentConversationMessages(conversationId, limit = 12) {
  const result = await pool.query(
    `
    SELECT role, content, created_at
    FROM conversation_messages
    WHERE conversation_id = $1
    ORDER BY created_at ASC
    LIMIT $2
    `,
    [conversationId, limit]
  );

  return result.rows;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { widgetKey, query, conversationId, domain } = req.body;

    if (!widgetKey || !query || !conversationId) {
      return res.status(400).json({
        error: "widgetKey, query and conversationId are required."
      });
    }

    if (String(query).trim().length === 0) {
      return res.status(400).json({ error: "query cannot be empty." });
    }

    if (query.length > 4000) {
      return res.status(400).json({ error: "Query is too long." });
    }

    const normalizedDomain = normalizeDomain(domain);
    const previewAuthorized = isPreviewAuthorized(req);

    const botResult = await pool.query(
      `
      SELECT *
      FROM chatbots
      WHERE public_widget_key = $1
      LIMIT 1
      `,
      [widgetKey]
    );

    const bot = botResult.rows[0];

    if (!bot) {
      return res.status(404).json({ error: "Chatbot not found." });
    }

    if (bot.status !== "published" && !previewAuthorized) {
      return res.status(404).json({ error: "Published chatbot not found." });
    }

    if (!previewAuthorized) {
      const allowed = checkAllowedDomain(bot.allowed_domains, normalizedDomain);

      if (!allowed) {
        return res.status(403).json({ error: "Domain not allowed." });
      }
    }

    await assertMessageUsageAllowed(bot.organization_id);

    const publicRate = await checkRateLimit({
      key: `rate:widget:${bot.id}:${conversationId}`,
      limit: 30,
      windowSeconds: 60
    });

    if (!publicRate.allowed) {
      return res.status(429).json({
        error: "Too many requests. Please wait a moment."
      });
    }

    await ensureConversation({
      conversationId,
      organizationId: bot.organization_id,
      chatbotId: bot.id
    });

    await pool.query(
      `
      INSERT INTO conversation_messages (conversation_id, role, content)
      VALUES ($1, $2, $3)
      `,
      [conversationId, "user", query]
    );

    const conversationHistory = await getRecentConversationMessages(conversationId, 6);

    const graphResult = await chatbotGraph.invoke({
      query,
      organizationId: bot.organization_id,
      chatbotId: bot.id,
      companyName: bot.name,
      promptTemplate: bot.prompt_template,
      conversationHistory
    });

    await pool.query(
      `
      INSERT INTO conversation_messages (conversation_id, role, content)
      VALUES ($1, $2, $3)
      `,
      [conversationId, "assistant", graphResult.answer]
    );

    await meterUsage({
      organizationId: bot.organization_id,
      chatbotId: bot.id,
      eventType: previewAuthorized ? "widget_preview_chat" : "widget_chat",
      tokensUsed: graphResult.usage?.totalTokens || 0,
      vectorQueries: 1
    });

    return res.status(200).json({
      success: true,
      answer: graphResult.answer,
      conversationId,
      isPreview: previewAuthorized
    });
  } catch (error) {
    console.error("Widget ask error:", error);

    if (
      error.message.includes("limit reached") ||
      error.message.includes("No subscription plan found") ||
      error.message.includes("subscription is not active")
    ) {
      return res.status(403).json({ error: error.message });
    }

    return res.status(500).json({ error: "Failed to answer question." });
  }
}