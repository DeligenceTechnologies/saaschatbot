import pool from "../db";

export async function requireOrganizationAccess(userId, organizationId) {
  const result = await pool.query(
    `
    SELECT om.*, o.name AS organization_name, o.slug AS organization_slug
    FROM organization_members om
    INNER JOIN organizations o ON o.id = om.organization_id
    WHERE om.user_id = $1 AND om.organization_id = $2
    LIMIT 1
    `,
    [userId, organizationId]
  );

  const membership = result.rows[0];

  if (!membership) {
    throw new Error("Forbidden");
  }

  return membership;
}