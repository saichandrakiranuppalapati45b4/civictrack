import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Attachment, ProgressUpdate, Asset, Project } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";
import {
  generatePresignedViewUrl,
  verifyS3Object,
  isS3Configured,
  validateAttachmentFile,
} from "@/lib/storage/s3";

// Ensure related models are registered
void [ProgressUpdate, Asset, Project];

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    await connectDB();

    const { searchParams } = new URL(request.url);
    const recordId = searchParams.get("recordId");
    const recordType = searchParams.get("recordType");
    const projectId = searchParams.get("projectId");
    const category = searchParams.get("category");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};

    if (recordId && mongoose.Types.ObjectId.isValid(recordId)) {
      filter.recordId = new mongoose.Types.ObjectId(recordId);
    }

    if (recordType && recordType !== "ALL") {
      filter.recordType = recordType;
    }

    if (projectId && mongoose.Types.ObjectId.isValid(projectId)) {
      filter.projectId = new mongoose.Types.ObjectId(projectId);
    }

    if (category && category !== "ALL") {
      filter.category = category;
    }

    const rawAttachments = await Attachment.find(filter)
      .populate("uploadedBy", "name email role")
      .populate("projectId", "name projectCode")
      .sort({ createdAt: -1 })
      .lean();

    // Dynamically sign temporary view URLs for each attachment
    const attachmentsWithUrls = await Promise.all(
      rawAttachments.map(async (att) => {
        const url = await generatePresignedViewUrl(att.s3Key);
        return {
          ...att,
          _id: att._id.toString(),
          url,
        };
      })
    );

    return NextResponse.json({
      success: true,
      s3Configured: isS3Configured(),
      attachments: attachmentsWithUrls,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("GET /api/attachments error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve attachments" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["ADMIN", "OFFICIAL", "FIELD_STAFF"]);
    const body = await request.json();

    const {
      originalFilename,
      s3Key,
      contentType,
      fileSize,
      recordType = "PROGRESS_UPDATE",
      recordId,
      projectId,
      category = "SITE_PHOTO",
      caption,
    } = body;

    if (!originalFilename || !s3Key || !contentType || !recordId) {
      return NextResponse.json(
        { success: false, error: "Missing required attachment metadata fields" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(recordId)) {
      return NextResponse.json(
        { success: false, error: "Invalid record ID" },
        { status: 400 }
      );
    }

    const fileVal = validateAttachmentFile(originalFilename, contentType, Number(fileSize));
    if (!fileVal.valid) {
      return NextResponse.json(
        { success: false, error: fileVal.error },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify parent record existence
    let linkedProjectId = projectId && mongoose.Types.ObjectId.isValid(projectId)
      ? new mongoose.Types.ObjectId(projectId)
      : undefined;

    if (recordType === "PROGRESS_UPDATE") {
      const prog = await ProgressUpdate.findById(recordId);
      if (!prog) {
        return NextResponse.json(
          { success: false, error: "Referenced progress observation does not exist" },
          { status: 404 }
        );
      }
      if (!linkedProjectId && prog.projectId) {
        linkedProjectId = prog.projectId;
      }
    } else if (recordType === "ASSET") {
      const asset = await Asset.findById(recordId);
      if (!asset) {
        return NextResponse.json(
          { success: false, error: "Referenced municipal asset does not exist" },
          { status: 404 }
        );
      }
      if (!linkedProjectId && asset.projectId) {
        linkedProjectId = asset.projectId;
      }
    }

    // Verify S3 object if S3 is configured
    if (isS3Configured()) {
      const headCheck = await verifyS3Object(s3Key);
      if (!headCheck.exists) {
        return NextResponse.json(
          {
            success: false,
            error: "Uploaded object was not found in S3 bucket. Ensure browser upload finished before registering metadata.",
          },
          { status: 400 }
        );
      }
    }

    // Save attachment record in MongoDB
    const attachment = await Attachment.create({
      originalFilename: originalFilename.trim(),
      s3Key: s3Key.trim(),
      contentType: contentType.trim(),
      fileSize: Number(fileSize),
      recordType,
      recordId: new mongoose.Types.ObjectId(recordId),
      projectId: linkedProjectId,
      category,
      caption: caption ? String(caption).trim() : undefined,
      uploadedBy: new mongoose.Types.ObjectId(session.userId),
      isVerified: true,
      isDemo: false,
    });

    const populated = await Attachment.findById(attachment._id)
      .populate("uploadedBy", "name email role")
      .populate("projectId", "name projectCode")
      .lean();

    const signedUrl = await generatePresignedViewUrl(attachment.s3Key);

    return NextResponse.json(
      {
        success: true,
        message: "Attachment metadata registered successfully",
        attachment: {
          ...populated,
          _id: populated?._id.toString(),
          url: signedUrl,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("POST /api/attachments error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to save attachment metadata" },
      { status: 500 }
    );
  }
}
