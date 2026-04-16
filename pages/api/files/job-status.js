import { requireUser } from "../../../lib/auth/requireUser";
import pool from "../../../lib/db";
import { ingestionQueue } from "../../../lib/queue/enqueueIngestion";

export default async function handler(req, res) {
  try {
    const user = await requireUser(req);
    const { jobId, fileId } = req.query;

    if (!jobId && !fileId) {
      return res.status(400).json({ error: "jobId or fileId is required." });
    }

    if (fileId) {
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

      if (!fileResult.rows[0]) {
        return res.status(404).json({ error: "File not found." });
      }

      return res.status(200).json({
        success: true,
        file: fileResult.rows[0]
      });
    }

    const job = await ingestionQueue.getJob(jobId);

    if (!job) {
      return res.status(404).json({ error: "Job not found." });
    }

    const state = await job.getState();

    return res.status(200).json({
      success: true,
      job: {
        id: job.id,
        state,
        attemptsMade: job.attemptsMade,
        failedReason: job.failedReason || null,
        data: job.data
      }
    });
  } catch (error) {
    console.error("Job status error:", error);
    return res.status(500).json({ error: "Failed to get job status." });
  }
}