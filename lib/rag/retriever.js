import openai from "../openai.js";
import { pineconeIndex, getOrgNamespace } from "../pinecone.js";

export async function retrieveRelevantChunks({
  organizationId,
  chatbotId,
  query,
  topK = 6
}) {
  const embeddingResponse = await openai.embeddings.create({
    model: process.env.DEFAULT_EMBEDDING_MODEL || "text-embedding-3-small",
    input: [query]
  });

  const queryEmbedding = embeddingResponse.data[0].embedding;
  const namespace = getOrgNamespace(organizationId);

  const results = await pineconeIndex.namespace(namespace).query({
    vector: queryEmbedding,
    topK,
    includeMetadata: true,
    filter: {
      chatbotId: { $eq: String(chatbotId) }
    }
  });

  return (results.matches || []).map((match) => ({
    score: match.score,
    text: match.metadata?.text || "",
    metadata: match.metadata || {}
  }));
}