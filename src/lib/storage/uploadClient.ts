import { QueuedUploadFile } from "@/components/ui/FileUploadDropzone";
import { AttachmentCategory, AttachmentRecordType } from "@/types";

export interface UploadOptions {
  files: QueuedUploadFile[];
  recordType: AttachmentRecordType;
  recordId: string;
  projectId?: string;
  category?: AttachmentCategory;
  caption?: string;
  onProgress?: (fileId: string, progress: number) => void;
  onStatusChange?: (
    fileId: string,
    status: QueuedUploadFile["status"],
    error?: string
  ) => void;
}

export interface UploadResult {
  successful: number;
  failed: number;
  errors: string[];
}

/**
 * Uploads queued files directly to AWS S3 using presigned PUT URLs,
 * then registers attachment metadata in MongoDB.
 */
export async function uploadQueuedAttachments(
  options: UploadOptions
): Promise<UploadResult> {
  const {
    files,
    recordType,
    recordId,
    projectId,
    category = "SITE_PHOTO",
    caption,
    onProgress,
    onStatusChange,
  } = options;

  let successful = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const item of files) {
    if (item.status === "success") {
      successful++;
      continue;
    }

    try {
      onStatusChange?.(item.id, "uploading");
      onProgress?.(item.id, 5);

      // Determine appropriate category if item is video
      const itemCategory: AttachmentCategory = item.isVideo
        ? "INSPECTION_VIDEO"
        : category;

      // Step 1: Request presigned PUT URL from backend
      const presignRes = await fetch("/api/attachments/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: item.file.name,
          contentType: item.file.type,
          fileSize: item.file.size,
          projectId: projectId || undefined,
          recordType,
          recordId,
          category: itemCategory,
        }),
      });

      const presignData = await presignRes.json();

      if (!presignRes.ok || !presignData.success) {
        if (presignData.code === "S3_NOT_CONFIGURED") {
          throw new Error(
            "AWS S3 is not configured in environment variables. Configure AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_S3_BUCKET_NAME."
          );
        }
        throw new Error(presignData.error || "Failed to generate presigned upload URL");
      }

      const { uploadUrl, s3Key } = presignData;
      onProgress?.(item.id, 20);

      // Step 2: Direct browser PUT upload to private S3 bucket
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", uploadUrl, true);
        xhr.setRequestHeader("Content-Type", item.file.type);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            // Scale progress between 20% and 85%
            const pct = 20 + Math.round((e.loaded / e.total) * 65);
            onProgress?.(item.id, pct);
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve();
          } else {
            reject(
              new Error(
                `S3 upload failed with status ${xhr.status}: ${xhr.statusText}`
              )
            );
          }
        };

        xhr.onerror = () => {
          reject(new Error("Network error during direct S3 upload"));
        };

        xhr.onabort = () => {
          reject(new Error("S3 upload was cancelled"));
        };

        xhr.send(item.file);
      });

      onProgress?.(item.id, 90);

      // Step 3: Register attachment metadata record in MongoDB
      const saveRes = await fetch("/api/attachments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalFilename: item.file.name,
          s3Key,
          contentType: item.file.type,
          fileSize: item.file.size,
          recordType,
          recordId,
          projectId: projectId || undefined,
          category: itemCategory,
          caption: caption || undefined,
        }),
      });

      const saveData = await saveRes.json();
      if (!saveRes.ok || !saveData.success) {
        throw new Error(saveData.error || "Failed to register attachment metadata");
      }

      onProgress?.(item.id, 100);
      onStatusChange?.(item.id, "success");
      successful++;
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Upload error";
      console.error(`Error uploading file "${item.file.name}":`, err);
      onStatusChange?.(item.id, "error", errMsg);
      errors.push(`"${item.file.name}": ${errMsg}`);
      failed++;
    }
  }

  return { successful, failed, errors };
}
