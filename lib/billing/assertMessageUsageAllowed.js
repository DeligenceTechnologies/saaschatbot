import pool from "../db.js";
import { getOrganizationPlan } from "./getOrganizationPlan.js";

export async function assertMessageUsageAllowed(organizationId) {
  const plan = await getOrganizationPlan(organizationId);

  const usageResult = await pool.query(
    `
    SELECT COUNT(*)::int AS total_messages
    FROM usage_logs
    WHERE organization_id = $1
      AND event_type IN ('chat', 'widget_chat', 'widget_preview_chat')
      AND created_at >= date_trunc('month', NOW())
    `,
    [organizationId]
  );

  const totalMessages = usageResult.rows[0]?.total_messages || 0;

  if (totalMessages >= plan.max_monthly_messages) {
    throw new Error("Monthly message limit reached for current plan.");
  }

  return plan;
}