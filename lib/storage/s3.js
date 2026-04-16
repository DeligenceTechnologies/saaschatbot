import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand
} from "@aws-sdk/client-s3";
import { safeFileName } from "../utils/safeFileName.js";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

export function buildS3StorageKey({
  organizationId,
  chatbotId,
  fileId,
  fileName
}) {
  const safeName = safeFileName(fileName);

  return `organizations/${organizationId}/chatbots/${chatbotId}/files/${fileId}-${safeName}`;
}

export function getPublicS3Url(storageKey) {
  return `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${storageKey}`;
}

export async function uploadBufferToS3({
  buffer,
  storageKey,
  contentType
}) {
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: storageKey,
      Body: buffer,
      ContentType: contentType || "application/octet-stream"
    })
  );

  return getPublicS3Url(storageKey);
}

export async function deleteFromS3(storageKey) {
  await s3.send(
    new DeleteObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: storageKey
    })
  );
}

export async function downloadBufferFromS3(storageKey) {
  const response = await s3.send(
    new GetObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: storageKey
    })
  );

  const chunks = [];

  for await (const chunk of response.Body) {
    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}