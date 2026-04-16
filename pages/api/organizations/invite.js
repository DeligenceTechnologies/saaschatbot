import crypto from "crypto";
import pool from "../../../lib/db";
import { requireUser } from "../../../lib/auth/requireUser";
import { requireOrgRole } from "../../../lib/auth/requireOrgRole";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const user = await requireUser(req);
    const { organizationId, email, role } = req.body;

    if (!organizationId || !email) {
      return res.status(400).json({
        error: "organizationId and email are required."
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // 🔐 Check permission
    await requireOrgRole(user.id, organizationId, ["owner", "admin"]);

    // 🚫 Check if already a member
    const existingMember = await pool.query(
      `
      SELECT 1
      FROM organization_members
      WHERE organization_id = $1 AND user_id IN (
        SELECT id FROM users WHERE LOWER(email) = LOWER($2)
      )
      LIMIT 1
      `,
      [organizationId, normalizedEmail]
    );

    if (existingMember.rows[0]) {
      return res.status(400).json({
        error: "User is already a member of this organization."
      });
    }

    // 🚫 Check if invite already exists
    const existingInvite = await pool.query(
      `
      SELECT id
      FROM organization_invites
      WHERE organization_id = $1
        AND LOWER(email) = LOWER($2)
        AND status = 'pending'
      LIMIT 1
      `,
      [organizationId, normalizedEmail]
    );

    if (existingInvite.rows[0]) {
      return res.status(400).json({
        error: "An invite is already pending for this email."
      });
    }

    // 🔑 Generate token
    const token = crypto.randomBytes(24).toString("hex");

    // 📝 Insert invite
    const result = await pool.query(
      `
      INSERT INTO organization_invites (
        organization_id,
        email,
        role,
        token,
        invited_by,
        status,
        expires_at
      )
      VALUES ($1, $2, $3, $4, $5, 'pending', NOW() + INTERVAL '7 days')
      RETURNING *
      `,
      [
        organizationId,
        normalizedEmail,
        role || "editor",
        token,
        user.id
      ]
    );

    // 🔗 Create invite link (IMPORTANT for frontend)
    const inviteLink = `${process.env.NEXT_PUBLIC_APP_URL}/signup?inviteToken=${token}`;

    return res.status(200).json({
      success: true,
      invite: result.rows[0],
      inviteLink
    });

  } catch (error) {
    console.error("Create invite error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (error.message === "Forbidden") {
      return res.status(403).json({ error: "Forbidden" });
    }

    return res.status(500).json({
      error: "Failed to create invite."
    });
  }
}