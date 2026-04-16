import pool from "../db.js";
import { getOrganizationPlan } from "./getOrganizationPlan.js";

export async function assertUploadAllowed(organizationId, incomingFileSizeBytes = 0) {
  const plan = await getOrganizationPlan(organizationId);

  const fileCountResult = await pool.query(
    `
    SELECT COUNT(*)::int AS total
    FROM knowledge_files
    WHERE organization_id = $1
    `,
    [organizationId]
  );

  const totalFiles = fileCountResult.rows[0]?.total || 0;

  if (totalFiles >= plan.max_files) {
    throw new Error("File limit reached for current plan.");
  }

  const storageResult = await pool.query(
    `
    SELECT COALESCE(SUM(LENGTH(content)), 0)::bigint AS total_bytes
    FROM knowledge_chunks
    WHERE organization_id = $1
    `,
    [organizationId]
  );

  const currentBytes = Number(storageResult.rows[0]?.total_bytes || 0);
  const projectedBytes = currentBytes + Number(incomingFileSizeBytes || 0);
  const maxStorageBytes = Number(plan.max_storage_mb || 0) * 1024 * 1024;

  if (maxStorageBytes > 0 && projectedBytes > maxStorageBytes) {
    throw new Error("Storage limit reached for current plan.");
  }

  return plan;
}