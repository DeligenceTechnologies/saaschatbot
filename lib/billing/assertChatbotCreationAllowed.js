import pool from "../db.js";
import { getOrganizationPlan } from "./getOrganizationPlan.js";

export async function assertChatbotCreationAllowed(organizationId) {
  const plan = await getOrganizationPlan(organizationId);

  const result = await pool.query(
    `
    SELECT COUNT(*)::int AS total
    FROM chatbots
    WHERE organization_id = $1
    `,
    [organizationId]
  );

  const total = result.rows[0]?.total || 0;

  if (total >= plan.max_chatbots) {
    throw new Error("Chatbot limit reached for current plan.");
  }

  return plan;
}