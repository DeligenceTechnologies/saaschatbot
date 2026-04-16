import { pineconeIndex, getOrgNamespace } from "../pinecone.js";
import { v4 as uuidv4 } from "uuid";

function chunkArray(array, batchSize = 100) {
  const batches = [];
  for (let i = 0; i < array.length; i += batchSize) {
    batches.push(array.slice(i, i + batchSize));
  }
  return batches;
}

function sanitizeMetadata(metadata = {}) {
  const cleaned = {};

  for (const [key, value] of Object.entries(metadata)) {
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      cleaned[key] = value;
      continue;
    }

    if (Array.isArray(value)) {
      if (value.every((item) => typeof item === "string")) {
        cleaned[key] = value;
      } else {
        cleaned[key] = JSON.stringify(value);
      }
      continue;
    }

    if (value == null) {
      continue;
    }

    cleaned[key] = JSON.stringify(value);
  }

  return cleaned;
}

export async function upsertVectors({
  organizationId,
  chatbotId,
  fileId,
  fileName,
  chunks,
  embeddings,
  extraMetadata = {}
}) {
  if (!Array.isArray(chunks) || chunks.length === 0) {
    throw new Error("No chunks available for Pinecone upsert.");
  }

  if (!Array.isArray(embeddings) || embeddings.length === 0) {
    throw new Error("No embeddings returned for Pinecone upsert.");
  }

  if (chunks.length !== embeddings.length) {
    throw new Error(
      `Chunk count (${chunks.length}) and embedding count (${embeddings.length}) do not match.`
    );
  }

  const namespace = getOrgNamespace(organizationId);
  const safeExtraMetadata = sanitizeMetadata(extraMetadata);

  const vectors = chunks
    .map((chunk, index) => ({
      id: uuidv4(),
      values: embeddings[index],
      metadata: {
        organizationId: String(organizationId),
        chatbotId: String(chatbotId),
        fileId: String(fileId),
        fileName: String(fileName),
        fileType: String(safeExtraMetadata.fileType || ""),
        sourceType: String(safeExtraMetadata.sourceType || ""),
        chunkIndex: Number(index),
        text: String(chunk),
        ...safeExtraMetadata
      }
    }))
    .filter((vector) => {
      return (
        typeof vector.id === "string" &&
        Array.isArray(vector.values) &&
        vector.values.length > 0 &&
        typeof vector.metadata.text === "string" &&
        vector.metadata.text.trim().length > 0
      );
    });

  console.log(
    "[upsertVectors]",
    "namespace=", namespace,
    "chunks=", chunks.length,
    "embeddings=", embeddings.length,
    "validVectors=", vectors.length,
    "dimension=", vectors[0]?.values?.length || 0
  );

  if (vectors.length === 0) {
    throw new Error("No valid vectors were built for Pinecone upsert.");
  }

  const namespaceIndex = pineconeIndex.namespace(namespace);
  const batches = chunkArray(vectors, 100);

  for (const batch of batches) {
    console.log("[upsertVectors] upserting batch size =", batch.length);

    await namespaceIndex.upsert({
      records: batch
    });
  }

  return vectors.length;
}