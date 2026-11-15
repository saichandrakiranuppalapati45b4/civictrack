import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Allowed MIME types and size thresholds
export const ALLOWED_IMAGE_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const ALLOWED_VIDEO_TYPES: readonly string[] = [
  "video/mp4",
  "video/quicktime",
];

export const ALLOWED_MIME_TYPES: readonly string[] = [
  ...ALLOWED_IMAGE_TYPES,
  ...ALLOWED_VIDEO_TYPES,
];

export const MAX_IMAGE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

export const PRESIGNED_UPLOAD_EXPIRY_SECONDS = 900; // 15 minutes
export const PRESIGNED_VIEW_EXPIRY_SECONDS = 3600; // 1 hour

export interface S3Configuration {
  region: string;
  bucketName: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  endpoint?: string;
  forcePathStyle?: boolean;
}

/**
 * Returns current S3 configuration derived from environment variables.
 * Secret keys are never exposed to frontend code.
 */
export function getS3Config(): S3Configuration {
  return {
    region: process.env.AWS_REGION || "ap-south-1",
    bucketName: process.env.AWS_S3_BUCKET_NAME || "",
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    endpoint: process.env.AWS_S3_ENDPOINT,
    forcePathStyle: process.env.AWS_S3_FORCE_PATH_STYLE === "true",
  };
}

/**
 * Checks whether valid S3 credentials and bucket name are configured.
 */
export function isS3Configured(): boolean {
  const config = getS3Config();
  return Boolean(
    config.bucketName &&
    config.accessKeyId &&
    config.secretAccessKey &&
    config.accessKeyId.trim().length > 0 &&
    config.secretAccessKey.trim().length > 0
  );
}

// Global cached client instance for serverless reuse
let cachedS3Client: S3Client | null = null;

export function getS3Client(): S3Client {
  if (cachedS3Client) {
    return cachedS3Client;
  }

  const config = getS3Config();
  if (!isS3Configured()) {
    throw new Error(
      "AWS S3 is not configured. Please supply AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_S3_BUCKET_NAME in environment variables."
    );
  }

  cachedS3Client = new S3Client({
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId as string,
      secretAccessKey: config.secretAccessKey as string,
    },
    ...(config.endpoint ? { endpoint: config.endpoint } : {}),
    ...(config.forcePathStyle !== undefined
      ? { forcePathStyle: config.forcePathStyle }
      : {}),
  });

  return cachedS3Client;
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  fileType: "image" | "video";
}

/**
 * Validates filename, MIME type, and maximum file size limits.
 */
export function validateAttachmentFile(
  filename: string,
  contentType: string,
  fileSize: number
): FileValidationResult {
  if (!filename || typeof filename !== "string" || filename.trim().length === 0) {
    return {
      valid: false,
      error: "Filename is required",
      fileType: "image",
    };
  }

  const normalizedContentType = contentType.toLowerCase().trim();
  const isImage = ALLOWED_IMAGE_TYPES.includes(normalizedContentType);
  const isVideo = ALLOWED_VIDEO_TYPES.includes(normalizedContentType);

  if (!isImage && !isVideo) {
    return {
      valid: false,
      error: `Unsupported format (${normalizedContentType}). Allowed: JPEG, PNG, WebP, MP4, MOV.`,
      fileType: "image",
    };
  }

  const fileType: "image" | "video" = isVideo ? "video" : "image";

  if (typeof fileSize !== "number" || isNaN(fileSize) || fileSize <= 0) {
    return {
      valid: false,
      error: "Invalid file size specified",
      fileType,
    };
  }

  if (isImage && fileSize > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Photograph exceeds maximum permitted size of 15 MB (actual: ${(
        fileSize /
        (1024 * 1024)
      ).toFixed(2)} MB)`,
      fileType: "image",
    };
  }

  if (isVideo && fileSize > MAX_VIDEO_SIZE_BYTES) {
    return {
      valid: false,
      error: `Inspection video exceeds maximum permitted size of 100 MB (actual: ${(
        fileSize /
        (1024 * 1024)
      ).toFixed(2)} MB)`,
      fileType: "video",
    };
  }

  // Extension validation
  const extMatch = filename.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : "";
  const allowedExtensions: Record<string, string[]> = {
    "image/jpeg": ["jpg", "jpeg"],
    "image/png": ["png"],
    "image/webp": ["webp"],
    "video/mp4": ["mp4"],
    "video/quicktime": ["mov"],
  };

  const validExtsForMime = allowedExtensions[normalizedContentType] || [];
  if (!validExtsForMime.includes(ext)) {
    return {
      valid: false,
      error: `File extension .${ext} does not match content type ${normalizedContentType}`,
      fileType,
    };
  }

  return { valid: true, fileType };
}

/**
 * Generates a clean, unique, partitioned S3 object key.
 * Example: evidence/progress_update/vmc-prj-2026-001/2026-11/1700000000-a1b2c3d4-drainage-pipe.jpg
 */
export function generateAttachmentKey(params: {
  recordType: string;
  projectId?: string;
  recordId?: string;
  filename: string;
}): string {
  const { recordType, projectId, filename } = params;
  const sanitizedFilename = filename
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, "-")
    .replace(/-+/g, "-");

  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 10);
  const dateFolder = new Date().toISOString().slice(0, 7); // YYYY-MM
  const projectFolder = projectId ? projectId.toString() : "general";

  return `evidence/${recordType.toLowerCase()}/${projectFolder}/${dateFolder}/${timestamp}-${randomSuffix}-${sanitizedFilename}`;
}

/**
 * Generates an authorized presigned URL for direct client browser uploads via PUT.
 */
export async function generatePresignedUploadUrl(params: {
  key: string;
  contentType: string;
  fileSize: number;
  expiresIn?: number;
}): Promise<string> {
  const { key, contentType, fileSize, expiresIn = PRESIGNED_UPLOAD_EXPIRY_SECONDS } = params;
  const client = getS3Client();
  const config = getS3Config();

  const command = new PutObjectCommand({
    Bucket: config.bucketName,
    Key: key,
    ContentType: contentType,
    ContentLength: fileSize,
  });

  return getSignedUrl(client, command, { expiresIn });
}

/**
 * Generates an authorized temporary download/view URL with short expiry (default 1 hour).
 * The S3 bucket remains private and no public URLs are ever exposed or stored.
 */
export async function generatePresignedViewUrl(
  key: string,
  expiresIn: number = PRESIGNED_VIEW_EXPIRY_SECONDS
): Promise<string> {
  if (!isS3Configured()) {
    // Graceful fallback for demo/unconfigured environment
    return `/api/attachments/mock-preview?key=${encodeURIComponent(key)}`;
  }

  const client = getS3Client();
  const config = getS3Config();

  const command = new GetObjectCommand({
    Bucket: config.bucketName,
    Key: key,
  });

  return getSignedUrl(client, command, { expiresIn });
}

/**
 * Deletes an object permanently from the S3 bucket.
 */
export async function deleteS3Object(key: string): Promise<boolean> {
  if (!isS3Configured()) {
    return true;
  }

  try {
    const client = getS3Client();
    const config = getS3Config();

    await client.send(
      new DeleteObjectCommand({
        Bucket: config.bucketName,
        Key: key,
      })
    );
    return true;
  } catch (err) {
    console.error(`Failed to delete S3 object key "${key}":`, err);
    return false;
  }
}

/**
 * Verifies that an uploaded object exists in the S3 bucket and returns its metadata.
 */
export async function verifyS3Object(
  key: string
): Promise<{ exists: boolean; size?: number; contentType?: string }> {
  if (!isS3Configured()) {
    return { exists: true, size: 0, contentType: "application/octet-stream" };
  }

  try {
    const client = getS3Client();
    const config = getS3Config();

    const response = await client.send(
      new HeadObjectCommand({
        Bucket: config.bucketName,
        Key: key,
      })
    );

    return {
      exists: true,
      size: response.ContentLength,
      contentType: response.ContentType,
    };
  } catch (err) {
    console.warn(`HeadObject check failed for key "${key}":`, err);
    return { exists: false };
  }
}
