import openai from "../openai.js";

export async function embedChunks(chunks) {
  if (!Array.isArray(chunks) || chunks.length === 0) {
    return {
      embeddings: [],
      usage: {
        totalTokens: 0
      }
    };
  }

  const cleanChunks = chunks
    .map((chunk) => (typeof chunk === "string" ? chunk.trim() : ""))
    .filter(Boolean);

  if (cleanChunks.length === 0) {
    return {
      embeddings: [],
      usage: {
        totalTokens: 0
      }
    };
  }

  const response = await openai.embeddings.create({
    model: process.env.DEFAULT_EMBEDDING_MODEL || "text-embedding-3-small",
    input: cleanChunks
  });

  const embeddings = (response.data || [])
    .map((item) => item.embedding)
    .filter((embedding) => Array.isArray(embedding) && embedding.length > 0);

  const totalTokens = response.usage?.total_tokens || 0;

  console.log(
    "[embedChunks]",
    "inputChunks=", cleanChunks.length,
    "returnedEmbeddings=", embeddings.length,
    "dimension=", embeddings[0]?.length || 0,
    "tokens=", totalTokens
  );

  return {
    embeddings,
    usage: {
      totalTokens
    }
  };
}