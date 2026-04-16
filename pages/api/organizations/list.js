import pool from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth/requireUser.js";

export default async function handler(req, res) {
  try {
    const user = await requireUser(req);

    const result = await pool.query(
      `
      SELECT
        o.id,
        o.name,
        o.slug,
        o.created_by,
        o.created_at,
        o.updated_at,
        om.role
      FROM organization_members om
      INNER JOIN organizations o
        ON o.id = om.organization_id
      WHERE om.user_id = $1
      ORDER BY o.created_at DESC
      `,
      [user.id]
    );

    return res.status(200).json({
      success: true,
      organizations: result.rows
    });
  } catch (error) {
    console.error("List organizations error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({
        error: "Unauthorized"
      });
    }

    return res.status(500).json({
      error: "Failed to list organizations."
    });
  }
}