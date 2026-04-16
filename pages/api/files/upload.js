import fs from "fs/promises";
import pool from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth/requireUser.js";
import { requireOrgRole } from "../../../lib/auth/requireOrgRole.js";
import { parseMultipartForm } from "../../../lib/utils/parseForm.js";
import { buildS3StorageKey, uploadBufferToS3 } from "../../../lib/storage/s3.js";
import { enqueueIngestionJob } from "../../../lib/queue/enqueueIngestion.js";
import { checkRateLimit } from "../../../lib/guardrails/rateLimit.js";
import { assertUploadAllowed } from "../../../lib/billing/assertUploadAllowed.js";

export const config = {
  api: {
    bodyParser: false
  }
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const user = await requireUser(req);

    const uploadRate = await checkRateLimit({
      key: `rate:upload:${user.id}`,
      limit: 10,
      windowSeconds: 3600
    });

    if (!uploadRate.allowed) {
      return res.status(429).json({
        error: "Upload limit reached. Please try again later."
      });
    }

    const { fields, files } = await parseMultipartForm(req);

    const organizationId = fields.organizationId?.[0];
    const chatbotId = fields.chatbotId?.[0];
    const uploadedFile = files.file?.[0];

    if (!organizationId || !chatbotId || !uploadedFile) {
      return res.status(400).json({
        error: "organizationId, chatbotId and file are required."
      });
    }

    await requireOrgRole(user.id, organizationId, ["owner", "admin", "editor"]);

    const maxSizeMb = Number(process.env.MAX_FILE_SIZE_MB || 20);
    const maxSizeBytes = maxSizeMb * 1024 * 1024;

    if (uploadedFile.size > maxSizeBytes) {
      return res.status(400).json({
        error: `File exceeds maximum size of ${maxSizeMb} MB.`
      });
    }

    const allowedMimeTypes = [
      "application/pdf",
      "text/plain",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp"
    ];

    const mimeType = uploadedFile.headers["content-type"] || "";

    if (!allowedMimeTypes.includes(mimeType)) {
      return res.status(400).json({
        error: "Unsupported file type."
      });
    }

    const accessCheck = await pool.query(
      `
      SELECT c.id
      FROM chatbots c
      INNER JOIN organization_members om ON om.organization_id = c.organization_id
      WHERE c.id = $1
        AND c.organization_id = $2
        AND om.user_id = $3
      LIMIT 1
      `,
      [chatbotId, organizationId, user.id]
    );

    if (!accessCheck.rows[0]) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await assertUploadAllowed(organizationId, uploadedFile.size || 0);

    const initialInsert = await pool.query(
      `
      INSERT INTO knowledge_files (
        organization_id,
        chatbot_id,
        file_name,
        file_type,
        storage_key,
        storage_url,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
      `,
      [
        organizationId,
        chatbotId,
        uploadedFile.originalFilename,
        mimeType || "application/octet-stream",
        "pending",
        "pending",
        "uploading"
      ]
    );

    const fileRow = initialInsert.rows[0];
    const buffer = await fs.readFile(uploadedFile.path);

    const storageKey = buildS3StorageKey({
      organizationId,
      chatbotId,
      fileId: fileRow.id,
      fileName: uploadedFile.originalFilename
    });

    const storageUrl = await uploadBufferToS3({
      buffer,
      storageKey,
      contentType: mimeType || "application/octet-stream"
    });

    const updatedFileResult = await pool.query(
      `
      UPDATE knowledge_files
      SET storage_key = $1,
          storage_url = $2,
          status = $3,
          updated_at = NOW()
      WHERE id = $4
      RETURNING *
      `,
      [storageKey, storageUrl, "uploaded", fileRow.id]
    );

    const savedFile = updatedFileResult.rows[0];

    const job = await enqueueIngestionJob({
      fileId: savedFile.id,
      organizationId,
      chatbotId,
      fileName: savedFile.file_name,
      fileType: savedFile.file_type,
      storageKey: savedFile.storage_key
    });

    return res.status(200).json({
      success: true,
      file: savedFile,
      jobId: job.id
    });
  } catch (error) {
    console.error("Upload file error:", error);

    if (error.message === "Unauthorized") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (error.message === "Forbidden") {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (
      error.message.includes("limit reached") ||
      error.message.includes("No subscription plan found") ||
      error.message.includes("subscription is not active")
    ) {
      return res.status(403).json({ error: error.message });
    }

    return res.status(500).json({ error: "Failed to upload file." });
  }
}