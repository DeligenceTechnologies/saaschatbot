import pool from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth/requireUser.js";
import { slugify } from "../../../lib/utils/slugify.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const user = await requireUser(req);
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Organization name is required." });
    }

    const baseSlug = slugify(name);
    let slug = baseSlug;
    let counter = 1;

    while (true) {
      const existing = await pool.query(
        `SELECT id FROM organizations WHERE slug = $1 LIMIT 1`,
        [slug]
      );

      if (!existing.rows[0]) {
        break;
      }

      counter += 1;
      slug = `${baseSlug}-${counter}`;
    }

    const organizationResult = await pool.query(
      `
      INSERT INTO organizations (name, slug, created_by)
      VALUES ($1, $2, $3)
      RETURNING *
      `,
      [name.trim(), slug, user.id]
    );

    const organization = organizationResult.rows[0];

    await pool.query(
      `
      INSERT INTO organization_members (organization_id, user_id, role)
      VALUES ($1, $2, $3)
      `,
      [organization.id, user.id, "owner"]
    );

    await pool.query(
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

    return res.status(200).json({
      success: true,
      organization
    });
  } catch (error) {
    console.error("Create organization error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    return res.status(500).json({ error: "Failed to create organization." });
  }
}