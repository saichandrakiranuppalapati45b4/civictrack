import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Maintenance, Asset, User } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";

void [Asset, User];

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid maintenance ID" }, { status: 400 });
    }

    await connectDB();

    const record = await Maintenance.findById(id)
      .populate("assetId", "name assetTag category location status")
      .populate("performedBy", "name email department role")
      .lean();

    if (!record) {
      return NextResponse.json({ success: false, error: "Maintenance record not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, maintenance: record });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("GET /api/maintenance/[id] error:", error);
    return NextResponse.json({ success: false, error: "Failed to load maintenance record" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth(["ADMIN", "OFFICIAL", "FIELD_STAFF"]);
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid maintenance ID" }, { status: 400 });
    }

    const body = await request.json();
    await connectDB();

    const existingRecord = await Maintenance.findById(id);
    if (!existingRecord) {
      return NextResponse.json({ success: false, error: "Maintenance record not found" }, { status: 404 });
    }

    if (body.type !== undefined) existingRecord.type = body.type;
    if (body.description !== undefined) existingRecord.description = String(body.description).trim();
    if (body.scheduledDate !== undefined) existingRecord.scheduledDate = new Date(body.scheduledDate);
    if (body.completedDate !== undefined) {
      existingRecord.completedDate = body.completedDate ? new Date(body.completedDate) : undefined;
    }
    if (body.cost !== undefined) existingRecord.cost = Math.max(0, Number(body.cost) || 0);
    if (body.status !== undefined) existingRecord.status = body.status;
    if (body.responsiblePerson !== undefined) existingRecord.responsiblePerson = String(body.responsiblePerson).trim();

    if (existingRecord.status === "COMPLETED" && !existingRecord.completedDate) {
      existingRecord.completedDate = new Date();
    }

    await existingRecord.save();

    // Check if asset status should update
    if (existingRecord.status === "COMPLETED") {
      const asset = await Asset.findById(existingRecord.assetId);
      if (asset && asset.status === "NEEDS_REPAIR") {
        asset.status = "OPERATIONAL";
        await asset.save();
      }
    }

    const updated = await Maintenance.findById(existingRecord._id)
      .populate("assetId", "name assetTag category location status")
      .populate("performedBy", "name email department role")
      .lean();

    return NextResponse.json({
      success: true,
      message: "Maintenance record updated successfully",
      maintenance: updated,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("PATCH /api/maintenance/[id] error:", error);
    return NextResponse.json({ success: false, error: "Failed to update maintenance record" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth(["ADMIN"]);
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid maintenance ID" }, { status: 400 });
    }

    await connectDB();
    const result = await Maintenance.findByIdAndDelete(id);

    if (!result) {
      return NextResponse.json({ success: false, error: "Maintenance record not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Maintenance record deleted successfully" });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("DELETE /api/maintenance/[id] error:", error);
    return NextResponse.json({ success: false, error: "Failed to delete maintenance record" }, { status: 500 });
  }
}
