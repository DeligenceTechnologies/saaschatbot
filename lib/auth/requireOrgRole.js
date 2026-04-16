import pool from "../db.js";

export async function requireOrgRole(userId, organizationId, allowedRoles = []) {
  const result = await pool.query(
    `
    SELECT role
    FROM organization_members
    WHERE user_id = $1 AND organization_id = $2
    LIMIT 1
    `,
    [userId, organizationId]
  );

  const membership = result.rows[0];

  if (!membership) {
    throw new Error("Forbidden");
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
    throw new Error("Forbidden");
  }

  return membership;
}