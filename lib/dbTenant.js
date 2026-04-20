import pool from "./db.js";

function assertUuid(value) {
  const uuid = String(value || "").trim();

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(uuid)) {
    throw new Error("Invalid organizationId for tenant context.");
  }

  return uuid;
}

export async function withTenant(organizationId, callback) {
  const client = await pool.connect();

  try {
    const safeOrgId = assertUuid(organizationId);

    await client.query("BEGIN");

    await client.query(
      `SELECT set_config('app.current_organization_id', '${safeOrgId}', true)`
    );

    const result = await callback(client);

    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (_) {
      // ignore rollback failure
    }
    throw error;
  } finally {
    client.release();
  }
}