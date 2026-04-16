import pool from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth/requireUser.js";
import { pineconeIndex, getOrgNamespace } from "../../../lib/pinecone.js";
import { deleteFromS3 } from "../../../lib/storage/s3.js";
import { requireOrgRole } from "../../../lib/auth/requireOrgRole.js";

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
        kf.*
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

    const namespace = getOrgNamespace(file.organization_id);
    await requireOrgRole(user.id, file.organization_id, ["owner", "admin"]);

    try {
      await pineconeIndex.namespace(namespace).deleteMany({
        filter: {
          fileId: { $eq: String(file.id) }
        }
      });
    } catch (error) {
      const message = String(error?.message || "");
      if (!message.includes("404") && !message.includes("NotFound")) {
        throw error;
      }
    }

    if (file.storage_key && file.storage_key !== "pending") {
      try {
        await deleteFromS3(file.storage_key);
      } catch (error) {
        console.error("S3 delete warning:", error);
      }
    }

    await pool.query(`DELETE FROM knowledge_chunks WHERE file_id = $1`, [file.id]);
    await pool.query(`DELETE FROM knowledge_files WHERE id = $1`, [file.id]);

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Delete file error:", error);
    return res.status(500).json({ error: "Failed to delete file." });
  }
}