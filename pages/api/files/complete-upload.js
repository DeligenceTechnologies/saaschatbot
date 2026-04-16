import pool from "../../../lib/db.js";
import { requireSessionUser } from "../../../lib/auth/requireSessionUser.js";
import { enqueueIngestionJob } from "../../../lib/queue/enqueueIngestion.js";
import { getPublicS3Url } from "../../../lib/storage/s3.js";

export default async function handler(req, res) {
  try {
    const user = requireSessionUser(req);

    const {
      fileId,
      chatbotId,
      organizationId,
      fileName,
      fileType,
      storageKey
    } = req.body;

    if (!fileId || !chatbotId || !organizationId || !storageKey) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const publicUrl = getPublicS3Url(storageKey);

    await pool.query(
      `
      INSERT INTO knowledge_files (
        id,
        organization_id,
        chatbot_id,
        file_name,
        file_type,
        storage_key,
        storage_url,
        status
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      `,
      [
        fileId,
        organizationId,
        chatbotId,
        fileName,
        fileType,
        storageKey,
        publicUrl,
        "uploaded"
      ]
    );

    // 🚀 enqueue worker (no file buffer anymore!)
    await enqueueIngestionJob({
      fileId,
      organizationId,
      chatbotId,
      fileName,
      fileType
    });
    
    await pool.query(
        `
        INSERT INTO chatbot_stats (chatbot_id, organization_id, file_count)
        VALUES ($1, $2, 1)
        ON CONFLICT (chatbot_id)
        DO UPDATE SET
          file_count = chatbot_stats.file_count + 1,
          updated_at = NOW()
        `,
        [chatbotId, organizationId]
      );
    return res.status(200).json({
      success: true
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to complete upload" });
  }
}