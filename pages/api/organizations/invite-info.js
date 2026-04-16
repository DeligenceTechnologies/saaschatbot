import pool from "../../../lib/db";

export default async function handler(req, res) {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({
        error: "token is required."
      });
    }

    const result = await pool.query(
      `
      SELECT
        oi.email,
        oi.role,
        oi.expires_at,
        o.id AS organization_id,
        o.name AS organization_name,
        o.slug AS organization_slug
      FROM organization_invites oi
      INNER JOIN organizations o ON o.id = oi.organization_id
      WHERE oi.token = $1
        AND oi.status = 'pending'
      LIMIT 1
      `,
      [token]
    );

    const invite = result.rows[0];

    if (!invite) {
      return res.status(404).json({
        error: "Invite not found or already used."
      });
    }

    // ⏰ Expiry check (important)
    if (new Date(invite.expires_at) < new Date()) {
      return res.status(400).json({
        error: "Invite has expired."
      });
    }

    return res.status(200).json({
      success: true,
      invite: {
        email: invite.email,
        role: invite.role,
        organization_id: invite.organization_id,
        organization_name: invite.organization_name,
        organization_slug: invite.organization_slug
      }
    });

  } catch (error) {
    console.error("Invite info error:", error);

    return res.status(500).json({
      error: "Failed to fetch invite."
    });
  }
}