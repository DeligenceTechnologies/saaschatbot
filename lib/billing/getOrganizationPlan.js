import pool from "../db.js";

export async function getOrganizationPlan(organizationId) {
  const result = await pool.query(
    `
    SELECT *
    FROM subscription_plans
    WHERE organization_id = $1
    LIMIT 1
    `,
    [organizationId]
  );

  const plan = result.rows[0];

  if (!plan) {
    throw new Error("No subscription plan found for organization.");
  }

  if (plan.status !== "active") {
    throw new Error("Organization subscription is not active.");
  }

  return plan;
}