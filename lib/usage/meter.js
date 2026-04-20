import { withTenant } from "../dbTenant.js";

export async function meterUsage({
  organizationId,
  chatbotId,
  eventType,
  tokensUsed = 0,
  vectorQueries = 0
}) {
  await withTenant(organizationId, async (db) => {
    await db.query(
      `
      INSERT INTO usage_logs (
        organization_id,
        chatbot_id,
        event_type,
        tokens_used,
        vector_queries
      )
      VALUES ($1, $2, $3, $4, $5)
      `,
      [organizationId, chatbotId, eventType, tokensUsed, vectorQueries]
    );

    await db.query(
      `
      INSERT INTO chatbot_stats (
        chatbot_id,
        organization_id,
        tokens_used,
        vector_queries
      )
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (chatbot_id)
      DO UPDATE SET
        tokens_used = chatbot_stats.tokens_used + EXCLUDED.tokens_used,
        vector_queries = chatbot_stats.vector_queries + EXCLUDED.vector_queries,
        updated_at = NOW()
      `,
      [chatbotId, organizationId, tokensUsed, vectorQueries]
    );
  });
}