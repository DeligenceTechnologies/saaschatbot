import pool from "../../../lib/db";
import { requireUser } from "../../../lib/auth/requireUser";
import { enqueueIngestionJob } from "../../../lib/queue/enqueueIngestion";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const user = await requireUser(req);
    const { fileId } = req.body;

    if (!fileId) {
      return res.status(400).json({ error: "fileId is required." });
    }

    const fileResult = await pool.query(
      `
      SELECT
        kf.*,
        c.organization_id
      FROM knowledge_files kf
      INNER JOIN chatbots c ON c.id = kf.chatbot_id
      INNER JOIN organization_members om ON om.organization_id = c.organization_id
      WHERE kf.id = $1 AND om.user_id = $2
      LIMIT 1
      `,
      [fileId, user.id]
    );

    const file = fileResult.rows[0];

    if (!file) {
      return res.status(404).json({ error: "File not found." });
    }

    const fetchResponse = await fetch(file.storage_url);

    if (!fetchResponse.ok) {
      return res.status(400).json({ error: "Could not download file from storage." });
    }

    const arrayBuffer = await fetchResponse.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    await pool.query(
      `
      UPDATE knowledge_files
      SET status = $1, error_message = NULL, updated_at = NOW()
      WHERE id = $2
      `,
      ["uploaded", file.id]
    );

    const job = await enqueueIngestionJob({
      fileId: file.id,
      organizationId: file.organization_id,
      chatbotId: file.chatbot_id,
      fileName: file.file_name,
      fileType: file.file_type,
      fileBufferBase64: buffer.toString("base64")
    });

    return res.status(200).json({
      success: true,
      jobId: job.id
    });
  } catch (error) {
    console.error("Manual process file error:", error);
    return res.status(500).json({ error: "Failed to reprocess file." });
  }
}