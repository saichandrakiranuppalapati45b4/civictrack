import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAuth, AuthError } from "@/lib/auth/session";
import {
  isS3Configured,
  validateAttachmentFile,
  generateAttachmentKey,
  generatePresignedUploadUrl,
  PRESIGNED_UPLOAD_EXPIRY_SECONDS,
} from "@/lib/storage/s3";

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["ADMIN", "OFFICIAL", "FIELD_STAFF"]);
    const body = await request.json();

    const {
      filename,
      contentType,
      fileSize,
      projectId,
      recordType = "PROGRESS_UPDATE",
      recordId,
      category = "SITE_PHOTO",
    } = body;

    // Validate file specifications
    const validation = validateAttachmentFile(filename, contentType, Number(fileSize));
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      );
    }

    // Validate recordType
    const allowedRecordTypes = ["PROGRESS_UPDATE", "ASSET", "MAINTENANCE", "PROJECT"];
    if (!allowedRecordTypes.includes(recordType)) {
      return NextResponse.json(
        { success: false, error: `Invalid recordType: ${recordType}` },
        { status: 400 }
      );
    }

    // Check if S3 is configured
    const s3Ready = isS3Configured();
    if (!s3Ready) {
      return NextResponse.json(
        {
          success: false,
          s3Configured: false,
          code: "S3_NOT_CONFIGURED",
          error:
            "AWS S3 bucket storage is not configured in environment variables. Configure AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_S3_BUCKET_NAME to enable direct cloud uploads.",
        },
        { status: 503 }
      );
    }

    // Generate unique, partitioned S3 key
    const s3Key = generateAttachmentKey({
      recordType,
      projectId: projectId && mongoose.Types.ObjectId.isValid(projectId) ? projectId : undefined,
      recordId: recordId && mongoose.Types.ObjectId.isValid(recordId) ? recordId : undefined,
      filename,
    });

    // Generate presigned PUT URL
    const uploadUrl = await generatePresignedUploadUrl({
      key: s3Key,
      contentType,
      fileSize: Number(fileSize),
      expiresIn: PRESIGNED_UPLOAD_EXPIRY_SECONDS,
    });

    return NextResponse.json({
      success: true,
      s3Configured: true,
      uploadUrl,
      s3Key,
      fileType: validation.fileType,
      expiresIn: PRESIGNED_UPLOAD_EXPIRY_SECONDS,
      metadata: {
        filename,
        contentType,
        fileSize: Number(fileSize),
        recordType,
        category,
        uploadedBy: session.userId,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("POST /api/attachments/presign error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate presigned upload URL" },
      { status: 500 }
    );
  }
}
