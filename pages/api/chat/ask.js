import pool from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth/requireUser.js";
import { chatbotGraph } from "../../../lib/graph/chatbotGraph.js";
import { meterUsage } from "../../../lib/usage/meter.js";
import { assertMessageUsageAllowed } from "../../../lib/billing/assertMessageUsageAllowed.js";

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
      [conversationId, organizationId, chatbotId, "dashboard"]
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
    const user = await requireUser(req);
    const { chatbotId, query, conversationId } = req.body;

    if (!chatbotId || !query) {
      return res.status(400).json({ error: "chatbotId and query are required." });
    }

    if (!conversationId) {
      return res.status(400).json({ error: "conversationId is required." });
    }

    if (query.length > 4000) {
      return res.status(400).json({
        error: "Query is too long."
      });
    }

    const botResult = await pool.query(
      `
      SELECT c.*
      FROM chatbots c
      INNER JOIN organization_members om ON om.organization_id = c.organization_id
      WHERE c.id = $1 AND om.user_id = $2
      LIMIT 1
      `,
      [chatbotId, user.id]
    );

    const bot = botResult.rows[0];

    if (!bot) {
      return res.status(404).json({ error: "Chatbot not found." });
    }

    await assertMessageUsageAllowed(bot.organization_id);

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

    const conversationHistory = await getRecentConversationMessages(conversationId, 12);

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
      eventType: "chat",
      tokensUsed: graphResult.usage?.totalTokens || 0,
      vectorQueries: 1
    });

    await pool.query(
      `
      INSERT INTO chatbot_stats (chatbot_id, organization_id, conversation_count)
      VALUES ($1, $2, 1)
      ON CONFLICT (chatbot_id)
      DO UPDATE SET
        conversation_count = chatbot_stats.conversation_count + 1,
        updated_at = NOW()
      `,
      [bot.id, bot.organization_id]
    );

    return res.status(200).json({
      success: true,
      answer: graphResult.answer,
      conversationId
    });
  } catch (error) {
    console.error("Chat ask error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }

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