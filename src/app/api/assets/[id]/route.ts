import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Asset, Project, Maintenance, Attachment } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";
import { generatePresignedViewUrl } from "@/lib/storage/s3";

void [Project, Maintenance, Attachment];

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid asset ID" }, { status: 400 });
    }

    await connectDB();

    const asset = await Asset.findById(id)
      .populate("projectId", "name projectCode status category")
      .lean();

    if (!asset) {
      return NextResponse.json({ success: false, error: "Asset not found" }, { status: 404 });
    }

    const [maintenanceLogs, rawAttachments] = await Promise.all([
      Maintenance.find({ assetId: id })
        .populate("performedBy", "name email department role")
        .sort({ scheduledDate: -1, createdAt: -1 })
        .lean(),
      Attachment.find({ recordType: "ASSET", recordId: id })
        .populate("uploadedBy", "name email role")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const attachments = await Promise.all(
      rawAttachments.map(async (att) => ({
        ...att,
        _id: att._id.toString(),
        url: await generatePresignedViewUrl(att.s3Key),
      }))
    );

    return NextResponse.json({
      success: true,
      asset: {
        ...asset,
        maintenanceLogs,
        attachments,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("GET /api/assets/[id] error:", error);
    return NextResponse.json({ success: false, error: "Failed to load asset details" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth(["ADMIN", "OFFICIAL"]);
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid asset ID" }, { status: 400 });
    }

    const body = await request.json();
    await connectDB();

    const existingAsset = await Asset.findById(id);
    if (!existingAsset) {
      return NextResponse.json({ success: false, error: "Asset not found" }, { status: 404 });
    }

    if (body.name !== undefined) existingAsset.name = String(body.name).trim();
    if (body.category !== undefined) existingAsset.category = String(body.category).trim();
    if (body.location !== undefined) existingAsset.location = String(body.location).trim();
    if (body.status !== undefined) existingAsset.status = body.status;
    if (body.purchaseDate !== undefined) existingAsset.purchaseDate = body.purchaseDate ? new Date(body.purchaseDate) : undefined;
    if (body.value !== undefined || body.purchasePrice !== undefined) {
      const val = Math.max(0, Number(body.purchasePrice !== undefined ? body.purchasePrice : body.value) || 0);
      existingAsset.value = val;
      existingAsset.purchasePrice = val;
    }
    if (body.serialNumber !== undefined) existingAsset.serialNumber = body.serialNumber ? String(body.serialNumber).trim() : undefined;
    if (body.projectId !== undefined) {
      existingAsset.projectId = body.projectId && mongoose.Types.ObjectId.isValid(body.projectId)
        ? new mongoose.Types.ObjectId(body.projectId)
        : undefined;
    }

    await existingAsset.save();

    const updated = await Asset.findById(existingAsset._id)
      .populate("projectId", "name projectCode")
      .lean();

    return NextResponse.json({
      success: true,
      message: "Asset updated successfully",
      asset: updated,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("PATCH /api/assets/[id] error:", error);
    return NextResponse.json({ success: false, error: "Failed to update asset" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth(["ADMIN"]);
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid asset ID" }, { status: 400 });
    }

    await connectDB();
    const result = await Asset.findByIdAndDelete(id);

    if (!result) {
      return NextResponse.json({ success: false, error: "Asset not found" }, { status: 404 });
    }

    // Also clean up or flag related maintenance records
    await Maintenance.deleteMany({ assetId: id });

    return NextResponse.json({ success: true, message: "Asset and related maintenance records deleted" });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("DELETE /api/assets/[id] error:", error);
    return NextResponse.json({ success: false, error: "Failed to delete asset" }, { status: 500 });
  }
}
