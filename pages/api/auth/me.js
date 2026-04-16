import pool from "../../../lib/db";
import { requireUser } from "../../../lib/auth/requireUser";

export default async function handler(req, res) {
  try {
    const user = await requireUser(req);

    const membershipsResult = await pool.query(
      `
      SELECT
        om.organization_id,
        om.role,
        o.name AS organization_name,
        o.slug AS organization_slug
      FROM organization_members om
      INNER JOIN organizations o ON o.id = om.organization_id
      WHERE om.user_id = $1
      ORDER BY o.created_at ASC
      `,
      [user.id]
    );

    return res.status(200).json({
      success: true,
      user,
      organizations: membershipsResult.rows
    });
  } catch (error) {
    return res.status(401).json({ error: "Unauthorized" });
  }
}