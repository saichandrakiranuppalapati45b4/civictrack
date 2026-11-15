import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  validateAttachmentFile,
  generateAttachmentKey,
  isS3Configured,
  getS3Config,
  generatePresignedViewUrl,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
} from "./s3";

describe("AWS S3 Field Storage & Validation", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe("validateAttachmentFile", () => {
    it("should accept valid JPEG images within 15 MB", () => {
      const result = validateAttachmentFile(
        "site-inspection-01.jpg",
        "image/jpeg",
        5 * 1024 * 1024 // 5 MB
      );
      expect(result.valid).toBe(true);
      expect(result.fileType).toBe("image");
      expect(result.error).toBeUndefined();
    });

    it("should accept valid PNG images within 15 MB", () => {
      const result = validateAttachmentFile(
        "foundation-crack.png",
        "image/png",
        12 * 1024 * 1024 // 12 MB
      );
      expect(result.valid).toBe(true);
      expect(result.fileType).toBe("image");
    });

    it("should accept valid WebP images within 15 MB", () => {
      const result = validateAttachmentFile(
        "drainage-pipe.webp",
        "image/webp",
        3 * 1024 * 1024 // 3 MB
      );
      expect(result.valid).toBe(true);
      expect(result.fileType).toBe("image");
    });

    it("should accept valid MP4 inspection videos within 100 MB", () => {
      const result = validateAttachmentFile(
        "drone-flyover.mp4",
        "video/mp4",
        85 * 1024 * 1024 // 85 MB
      );
      expect(result.valid).toBe(true);
      expect(result.fileType).toBe("video");
    });

    it("should accept valid QuickTime MOV videos within 100 MB", () => {
      const result = validateAttachmentFile(
        "culvert-inspection.mov",
        "video/quicktime",
        45 * 1024 * 1024 // 45 MB
      );
      expect(result.valid).toBe(true);
      expect(result.fileType).toBe("video");
    });

    it("should reject empty or missing filenames", () => {
      const result = validateAttachmentFile("", "image/jpeg", 1024);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("Filename is required");
    });

    it("should reject unsupported MIME types", () => {
      const pdfResult = validateAttachmentFile("report.pdf", "application/pdf", 1024);
      expect(pdfResult.valid).toBe(false);
      expect(pdfResult.error).toContain("Unsupported format");

      const exeResult = validateAttachmentFile("script.exe", "application/x-msdownload", 1024);
      expect(exeResult.valid).toBe(false);

      const gifResult = validateAttachmentFile("animation.gif", "image/gif", 1024);
      expect(gifResult.valid).toBe(false);
    });

    it("should reject images exceeding 15 MB", () => {
      const result = validateAttachmentFile(
        "huge-photo.jpg",
        "image/jpeg",
        MAX_IMAGE_SIZE_BYTES + 1024 // > 15 MB
      );
      expect(result.valid).toBe(false);
      expect(result.error).toContain("exceeds maximum permitted size of 15 MB");
    });

    it("should reject videos exceeding 100 MB", () => {
      const result = validateAttachmentFile(
        "long-record.mp4",
        "video/mp4",
        MAX_VIDEO_SIZE_BYTES + 1024 // > 100 MB
      );
      expect(result.valid).toBe(false);
      expect(result.error).toContain("exceeds maximum permitted size of 100 MB");
    });

    it("should reject zero or negative file sizes", () => {
      const zeroResult = validateAttachmentFile("photo.jpg", "image/jpeg", 0);
      expect(zeroResult.valid).toBe(false);
      expect(zeroResult.error).toContain("Invalid file size");

      const negResult = validateAttachmentFile("photo.jpg", "image/jpeg", -500);
      expect(negResult.valid).toBe(false);
    });

    it("should reject extension and MIME type mismatches", () => {
      // Named .jpg but claiming image/png
      const mismatch = validateAttachmentFile("photo.jpg", "image/png", 1024);
      expect(mismatch.valid).toBe(false);
      expect(mismatch.error).toContain("does not match content type");

      // Executable extension disguised as image
      const disguised = validateAttachmentFile("malicious.exe", "image/jpeg", 1024);
      expect(disguised.valid).toBe(false);
    });
  });

  describe("generateAttachmentKey", () => {
    it("should generate a well-partitioned S3 key with recordType, projectId, and date folder", () => {
      const key = generateAttachmentKey({
        recordType: "PROGRESS_UPDATE",
        projectId: "67890abcdef1234567890abc",
        filename: "Site Foundation Trench.jpg",
      });

      const currentMonth = new Date().toISOString().slice(0, 7);
      expect(key.startsWith(`evidence/progress_update/67890abcdef1234567890abc/${currentMonth}/`)).toBe(true);
      expect(key).toContain("site-foundation-trench.jpg");
    });

    it("should default to 'general' project folder if projectId is not provided", () => {
      const key = generateAttachmentKey({
        recordType: "ASSET",
        filename: "Excavator Engine.PNG",
      });

      const currentMonth = new Date().toISOString().slice(0, 7);
      expect(key.startsWith(`evidence/asset/general/${currentMonth}/`)).toBe(true);
      expect(key).toContain("excavator-engine.png");
    });

    it("should sanitize problematic characters and spaces in filenames", () => {
      const key = generateAttachmentKey({
        recordType: "ASSET",
        filename: "bad$$name @#$% with spaces & dots..jpg",
      });

      // S3 key should only contain safe alphanumeric, dash, dot, and slash
      expect(key).not.toContain("$$");
      expect(key).not.toContain("@#$");
      expect(key).not.toContain(" ");
      expect(key.endsWith(".jpg")).toBe(true);
    });
  });

  describe("S3 Configuration and Fallback", () => {
    it("isS3Configured returns false when AWS environment variables are unset", () => {
      delete process.env.AWS_ACCESS_KEY_ID;
      delete process.env.AWS_SECRET_ACCESS_KEY;
      delete process.env.AWS_S3_BUCKET_NAME;

      expect(isS3Configured()).toBe(false);
    });

    it("isS3Configured returns true when required variables are present", () => {
      process.env.AWS_ACCESS_KEY_ID = "AKIA_TEST_KEY_ID";
      process.env.AWS_SECRET_ACCESS_KEY = "SECRET_KEY_12345";
      process.env.AWS_S3_BUCKET_NAME = "civictrack-evidence-bucket";

      expect(isS3Configured()).toBe(true);
      const config = getS3Config();
      expect(config.bucketName).toBe("civictrack-evidence-bucket");
      expect(config.accessKeyId).toBe("AKIA_TEST_KEY_ID");
    });

    it("generatePresignedViewUrl returns graceful preview URL when S3 is unconfigured", async () => {
      delete process.env.AWS_ACCESS_KEY_ID;
      delete process.env.AWS_SECRET_ACCESS_KEY;
      delete process.env.AWS_S3_BUCKET_NAME;

      const testKey = "evidence/progress_update/general/2026-11/test-image.jpg";
      const url = await generatePresignedViewUrl(testKey);

      expect(url).toBe(`/api/attachments/mock-preview?key=${encodeURIComponent(testKey)}`);
    });
  });
});
