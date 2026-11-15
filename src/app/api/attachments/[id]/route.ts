import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Attachment, User } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";
import {
  generatePresignedViewUrl,
  deleteS3Object,
} from "@/lib/storage/s3";

void [User];

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid attachment ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const attachment = await Attachment.findById(id)
      .populate("uploadedBy", "name email role")
      .populate("projectId", "name projectCode")
      .lean();

    if (!attachment) {
      return NextResponse.json(
        { success: false, error: "Attachment record not found" },
        { status: 404 }
      );
    }

    const signedUrl = await generatePresignedViewUrl(attachment.s3Key);

    return NextResponse.json({
      success: true,
      attachment: {
        ...attachment,
        _id: attachment._id.toString(),
        url: signedUrl,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("GET /api/attachments/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve attachment" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireAuth(["ADMIN", "OFFICIAL", "FIELD_STAFF"]);
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid attachment ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const attachment = await Attachment.findById(id);
    if (!attachment) {
      return NextResponse.json(
        { success: false, error: "Attachment record not found" },
        { status: 404 }
      );
    }

    // Role-based authorization & ownership check:
    // ADMIN can delete any attachment.
    // OFFICIAL and FIELD_STAFF can only delete attachments they uploaded.
    if (session.role !== "ADMIN") {
      const uploaderId = attachment.uploadedBy?.toString();
      if (uploaderId !== session.userId) {
        return NextResponse.json(
          {
            success: false,
            error: "Access denied. You can only remove attachments you uploaded.",
          },
          { status: 403 }
        );
      }
    }

    // Delete S3 object
    await deleteS3Object(attachment.s3Key);

    // Delete database record
    await Attachment.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: `Attachment "${attachment.originalFilename}" removed successfully`,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("DELETE /api/attachments/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete attachment" },
      { status: 500 }
    );
  }
}
