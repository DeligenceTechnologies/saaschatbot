import pool from "../db";

export async function meterUsage({
  organizationId,
  chatbotId,
  eventType,
  tokensUsed = 0,
  vectorQueries = 0
}) {
  await pool.query(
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

  // 🚀 update stats table
  await pool.query(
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
      tokens_used = chatbot_stats.tokens_used + $3,
      vector_queries = chatbot_stats.vector_queries + $4,
      updated_at = NOW()
    `,
    [chatbotId, organizationId, tokensUsed, vectorQueries]
  );
}