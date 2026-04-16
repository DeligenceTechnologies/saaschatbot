import pool from "../../../lib/db";
import { hashPassword } from "../../../lib/auth/hashPassword";
import { createSessionCookie } from "../../../lib/auth/session";
import { slugify } from "../../../lib/utils/slugify";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const client = await pool.connect();

  try {
    const {
      name,
      email,
      password,
      signupMode,
      organizationName,
      inviteToken
    } = req.body;

    if (!name || !email || !password || !signupMode) {
      return res.status(400).json({
        error: "name, email, password and signupMode are required."
      });
    }

    const existingUser = await client.query(
      `
      SELECT id
      FROM users
      WHERE email = $1
      LIMIT 1
      `,
      [email.toLowerCase().trim()]
    );

    if (existingUser.rows[0]) {
      return res.status(400).json({ error: "Email already exists." });
    }

    await client.query("BEGIN");

    const userResult = await client.query(
      `
      INSERT INTO users (name, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING id, name, email
      `,
      [name.trim(), email.toLowerCase().trim(), hashPassword(password)]
    );

    const user = userResult.rows[0];
    let organization = null;

    if (signupMode === "create_org") {
      if (!organizationName || !organizationName.trim()) {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: "organizationName is required." });
      }

      const baseSlug = slugify(organizationName);
      let slug = baseSlug;
      let counter = 1;

      while (true) {
        const existingOrg = await client.query(
          `
          SELECT id
          FROM organizations
          WHERE slug = $1
          LIMIT 1
          `,
          [slug]
        );

        if (!existingOrg.rows[0]) {
          break;
        }

        counter += 1;
        slug = `${baseSlug}-${counter}`;
      }

      const orgResult = await client.query(
        `
        INSERT INTO organizations (name, slug, created_by)
        VALUES ($1, $2, $3)
        RETURNING *
        `,
        [organizationName.trim(), slug, user.id]
      );

      organization = orgResult.rows[0];

      await client.query(
        `
        INSERT INTO organization_members (organization_id, user_id, role)
        VALUES ($1, $2, $3)
        `,
        [organization.id, user.id, "owner"]
      );

      // ✅ Create default free subscription plan for new org
      await client.query(
        `
        INSERT INTO subscription_plans (
          organization_id,
          plan_name,
          max_chatbots,
          max_files,
          max_monthly_messages,
          max_storage_mb,
          status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (organization_id) DO NOTHING
        `,
        [
          organization.id,
          "free",
          1,
          20,
          500,
          200,
          "active"
        ]
      );
    } else if (signupMode === "join_org_with_invite") {
      if (!inviteToken) {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: "inviteToken is required." });
      }

      const inviteResult = await client.query(
        `
        SELECT
          oi.*,
          o.name AS organization_name,
          o.slug AS organization_slug
        FROM organization_invites oi
        INNER JOIN organizations o ON o.id = oi.organization_id
        WHERE oi.token = $1
          AND oi.status = 'pending'
          AND oi.expires_at > NOW()
        LIMIT 1
        `,
        [inviteToken]
      );

      const invite = inviteResult.rows[0];

      if (!invite) {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: "Invalid or expired invite." });
      }

      if (invite.email.toLowerCase() !== email.toLowerCase().trim()) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          error: "Invite email does not match signup email."
        });
      }

      await client.query(
        `
        INSERT INTO organization_members (organization_id, user_id, role)
        VALUES ($1, $2, $3)
        `,
        [invite.organization_id, user.id, invite.role]
      );

      await client.query(
        `
        UPDATE organization_invites
        SET status = 'accepted'
        WHERE id = $1
        `,
        [invite.id]
      );

      organization = {
        id: invite.organization_id,
        name: invite.organization_name,
        slug: invite.organization_slug
      };
    } else {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "signupMode must be create_org or join_org_with_invite."
      });
    }

    await client.query("COMMIT");

    res.setHeader("Set-Cookie", createSessionCookie(user));

    return res.status(200).json({
      success: true,
      user,
      organization
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Signup error:", error);
    return res.status(500).json({ error: "Signup failed." });
  } finally {
    client.release();
  }
}