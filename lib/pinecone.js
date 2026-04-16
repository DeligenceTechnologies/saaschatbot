import { Pinecone } from "@pinecone-database/pinecone";

if (!process.env.PINECONE_API_KEY) {
  throw new Error("PINECONE_API_KEY is missing.");
}

if (!process.env.PINECONE_INDEX_NAME) {
  throw new Error("PINECONE_INDEX_NAME is missing.");
}

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY
});

export const pineconeIndex = process.env.PINECONE_INDEX_HOST
  ? pinecone.index(process.env.PINECONE_INDEX_NAME, process.env.PINECONE_INDEX_HOST)
  : pinecone.index(process.env.PINECONE_INDEX_NAME);

export function getOrgNamespace(organizationId) {
  return `org-${organizationId}`;
}