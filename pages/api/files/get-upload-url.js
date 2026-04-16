import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";
import { requireSessionUser } from "../../../lib/auth/requireSessionUser"
import { buildS3StorageKey } from "../../../lib/storage/s3.js";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

export default async function handler(req, res) {
  try {
    const user = requireSessionUser(req);

    const { fileName, fileType, chatbotId, organizationId } = req.body;

    if (!fileName || !fileType || !chatbotId || !organizationId) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const fileId = crypto.randomUUID();

    const storageKey = buildS3StorageKey({
      organizationId,
      chatbotId,
      fileId,
      fileName
    });

    const command = new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: storageKey,
      ContentType: fileType
    });

    const uploadUrl = await getSignedUrl(s3, command, {
      expiresIn: 60 // 1 min
    });

    return res.status(200).json({
      success: true,
      uploadUrl,
      fileId,
      storageKey
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to generate upload URL" });
  }
}