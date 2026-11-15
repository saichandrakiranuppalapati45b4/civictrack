import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Maintenance, Asset, User } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";

void [Asset, User];

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    await connectDB();

    const { searchParams } = new URL(request.url);
    const assetId = searchParams.get("assetId");
    const status = searchParams.get("status");
    const type = searchParams.get("type");
    const search = searchParams.get("search") || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "15", 10)));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};

    if (assetId && assetId !== "ALL" && mongoose.Types.ObjectId.isValid(assetId)) {
      filter.assetId = new mongoose.Types.ObjectId(assetId);
    }

    if (status && status !== "ALL") {
      filter.status = status;
    }

    if (type && type !== "ALL") {
      filter.type = type;
    }

    if (search.trim()) {
      filter.$or = [
        { description: { $regex: search.trim(), $options: "i" } },
        { responsiblePerson: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const total = await Maintenance.countDocuments(filter);
    const totalPages = Math.ceil(total / limit) || 1;
    const skip = (page - 1) * limit;

    const maintenanceLogs = await Maintenance.find(filter)
      .populate("assetId", "name assetTag category location status value")
      .populate("performedBy", "name email department role")
      .sort({ scheduledDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return NextResponse.json({
      success: true,
      maintenance: maintenanceLogs,
      maintenanceLogs,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("GET /api/maintenance error:", error);
    return NextResponse.json({ success: false, error: "Failed to load maintenance records" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["ADMIN", "OFFICIAL"]);
    const body = await request.json();

    const {
      assetId,
      type = "SCHEDULED",
      description,
      scheduledDate,
      completedDate,
      cost = 0,
      status = "PENDING",
      performedBy,
      responsiblePerson,
    } = body;

    if (!assetId || !mongoose.Types.ObjectId.isValid(assetId)) {
      return NextResponse.json({ success: false, error: "Valid Asset ID is required" }, { status: 400 });
    }

    if (!description || typeof description !== "string" || description.trim().length < 5) {
      return NextResponse.json({ success: false, error: "Description must be at least 5 characters" }, { status: 400 });
    }

    if (!scheduledDate) {
      return NextResponse.json({ success: false, error: "Scheduled date is required" }, { status: 400 });
    }

    await connectDB();

    const asset = await Asset.findById(assetId);
    if (!asset) {
      return NextResponse.json({ success: false, error: "Target asset not found" }, { status: 404 });
    }

    let performedUserId = performedBy;
    if (performedUserId && mongoose.Types.ObjectId.isValid(performedUserId)) {
      const userExists = await User.findById(performedUserId);
      if (!userExists) performedUserId = undefined;
    } else {
      performedUserId = session.userId;
    }

    const maintenance = await Maintenance.create({
      assetId: asset._id,
      type,
      description: description.trim(),
      scheduledDate: new Date(scheduledDate),
      completedDate: completedDate ? new Date(completedDate) : undefined,
      cost: Math.max(0, Number(cost) || 0),
      status,
      performedBy: performedUserId ? new mongoose.Types.ObjectId(performedUserId) : undefined,
      responsiblePerson: responsiblePerson ? String(responsiblePerson).trim() : undefined,
      isDemo: false,
    });

    // If maintenance is completed, we can automatically update asset status to OPERATIONAL if it was in repair
    if (status === "COMPLETED" && asset.status === "NEEDS_REPAIR") {
      asset.status = "OPERATIONAL";
      await asset.save();
    } else if (status === "IN_PROGRESS" && type === "EMERGENCY") {
      asset.status = "NEEDS_REPAIR";
      await asset.save();
    }

    const populated = await Maintenance.findById(maintenance._id)
      .populate("assetId", "name assetTag category location status")
      .populate("performedBy", "name email department role")
      .lean();

    return NextResponse.json({
      success: true,
      message: "Maintenance service logged successfully",
      maintenance: populated,
    }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("POST /api/maintenance error:", error);
    return NextResponse.json({ success: false, error: "Failed to schedule maintenance" }, { status: 500 });
  }
}
