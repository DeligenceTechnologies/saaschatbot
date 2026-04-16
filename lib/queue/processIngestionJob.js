import pool from "../db.js";
import { meterUsage } from "../usage/meter.js";
import { downloadBufferFromS3 } from "../storage/s3.js";
import { parseFileByType } from "../fileParsers/index.js";
import { chunkText } from "../rag/chunkText.js";
import { embedChunks } from "../rag/embedChunks.js";
import { upsertVectors } from "../rag/upsertVectors.js";
import { startPerf, logPerf } from "../utils/perf.js";

export async function processIngestionJob(job) {
  const totalStart = startPerf();

  const {
    fileId,
    organizationId,
    chatbotId,
    fileName,
    fileType
  } = job.data;

  const existingFileBeforeStart = startPerf();
  const existingFileBefore = await pool.query(
    `
    SELECT id, storage_key
    FROM knowledge_files
    WHERE id = $1
    LIMIT 1
    `,
    [fileId]
  );
  logPerf("worker existing-file-before", existingFileBeforeStart);

  const existingFile = existingFileBefore.rows[0];

  if (!existingFile) {
    logPerf("worker total (skipped before processing)", totalStart);
    return {
      skipped: true,
      reason: "file_deleted_before_processing",
      fileId
    };
  }

  const markProcessingStart = startPerf();
  await pool.query(
    `
    UPDATE knowledge_files
    SET status = $1, error_message = NULL, updated_at = NOW()
    WHERE id = $2
    `,
    ["processing", fileId]
  );
  logPerf("worker mark-processing", markProcessingStart);

  try {
    const deleteChunksStart = startPerf();
    await pool.query(
      `
      DELETE FROM knowledge_chunks
      WHERE file_id = $1
      `,
      [fileId]
    );
    logPerf("worker delete-existing-chunks", deleteChunksStart);

    if (!existingFile.storage_key || existingFile.storage_key === "pending") {
      throw new Error("File storage key not found.");
    }

    const downloadStart = startPerf();
    const buffer = await downloadBufferFromS3(existingFile.storage_key);
    logPerf("worker s3-download", downloadStart);

    const parseStart = startPerf();
    const parsed = await parseFileByType({
      buffer,
      fileType,
      fileName
    });
    logPerf("worker parse-file", parseStart);

    const chunkStart = startPerf();
    const rawChunks = chunkText(parsed.text, {
      chunkSize: 1000,
      overlap: 150
    });

    const chunks = rawChunks
      .map((chunk) => (typeof chunk === "string" ? chunk.trim() : ""))
      .filter(Boolean);
    logPerf("worker chunk-text", chunkStart);

    console.log(
      "[processIngestionJob]",
      "fileId=", fileId,
      "parsedTextLength=", parsed.text?.length || 0,
      "rawChunks=", rawChunks.length,
      "cleanChunks=", chunks.length
    );

    if (chunks.length === 0) {
      throw new Error("No extractable text found in the uploaded file.");
    }

    const embedStart = startPerf();
    const embeddingResult = await embedChunks(chunks);
    const embeddings = embeddingResult.embeddings;
    const embeddingTokensUsed = embeddingResult.usage?.totalTokens || 0;
    logPerf("worker embed-chunks", embedStart);

    if (embeddings.length === 0) {
      throw new Error("Embedding generation returned zero vectors.");
    }

    if (embeddings.length !== chunks.length) {
      throw new Error(
        `Embedding count (${embeddings.length}) does not match chunk count (${chunks.length}).`
      );
    }

    const upsertStart = startPerf();
    await upsertVectors({
      organizationId,
      chatbotId,
      fileId,
      fileName,
      chunks,
      embeddings,
      extraMetadata: {
        ...(parsed.metadata || {}),
        fileType
      }
    });
    logPerf("worker pinecone-upsert", upsertStart);

    const existingFileAfterUpsertStart = startPerf();
    const existingFileAfterUpsert = await pool.query(
      `
      SELECT id
      FROM knowledge_files
      WHERE id = $1
      LIMIT 1
      `,
      [fileId]
    );
    logPerf("worker existing-file-after-upsert", existingFileAfterUpsertStart);

    if (!existingFileAfterUpsert.rows[0]) {
      logPerf("worker total (skipped after upsert)", totalStart);
      return {
        skipped: true,
        reason: "file_deleted_after_upsert",
        fileId
      };
    }

    const insertChunksStart = startPerf();
const values = [];
const params = [];
let paramIndex = 1;
const metadataJson = parsed.metadata || {};

for (let i = 0; i < chunks.length; i++) {
  values.push(
    `($${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++})`
  );
  params.push(
    organizationId,
    chatbotId,
    fileId,
    i,
    chunks[i],
    metadataJson
  );
}

await pool.query(
  `
  INSERT INTO knowledge_chunks (
    organization_id,
    chatbot_id,
    file_id,
    chunk_index,
    content,
    metadata_json
  )
  VALUES ${values.join(", ")}
  ON CONFLICT (file_id, chunk_index)
  DO UPDATE SET
    content = EXCLUDED.content,
    metadata_json = EXCLUDED.metadata_json
  `,
  params
);

logPerf("worker insert-knowledge-chunks", insertChunksStart);
    
    logPerf("worker insert-knowledge-chunks", insertChunksStart);

    const markProcessedStart = startPerf();
    await pool.query(
      `
      UPDATE knowledge_files
      SET status = $1, error_message = NULL, updated_at = NOW()
      WHERE id = $2
      `,
      ["processed", fileId]
    );
    logPerf("worker mark-processed", markProcessedStart);

    const usageStart = startPerf();
    await meterUsage({
      organizationId,
      chatbotId,
      eventType: "embedding_ingestion",
      tokensUsed: embeddingTokensUsed,
      vectorQueries: chunks.length
    });
    logPerf("worker meter-usage", usageStart);

    logPerf("worker total ingestion", totalStart);

    return {
      success: true,
      fileId,
      chunkCount: chunks.length,
      embeddingTokensUsed
    };
  } catch (error) {
    const errorUpdateStart = startPerf();
    const existingFileOnError = await pool.query(
      `
      SELECT id
      FROM knowledge_files
      WHERE id = $1
      LIMIT 1
      `,
      [fileId]
    );

    if (existingFileOnError.rows[0]) {
      await pool.query(
        `
        UPDATE knowledge_files
        SET status = $1, error_message = $2, updated_at = NOW()
        WHERE id = $3
        `,
        ["failed", error.message, fileId]
      );
    }
    logPerf("worker error-update", errorUpdateStart);
    logPerf("worker total ingestion (failed)", totalStart);

    throw error;
  }
}