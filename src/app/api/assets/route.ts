import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Asset, Project, Maintenance, Attachment } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";

void [Project, Maintenance, Attachment];

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    await connectDB();

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const status = searchParams.get("status");
    const search = searchParams.get("search") || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "15", 10)));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};

    if (category && category !== "ALL") {
      filter.category = category;
    }

    if (status && status !== "ALL") {
      filter.status = status;
    }

    if (search.trim()) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { assetTag: { $regex: search.trim(), $options: "i" } },
        { location: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const total = await Asset.countDocuments(filter);
    const totalPages = Math.ceil(total / limit) || 1;
    const skip = (page - 1) * limit;

    const rawAssets = await Asset.find(filter)
      .populate("projectId", "name projectCode status category")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Attach maintenance and attachment counts efficiently
    const assetIds = rawAssets.map((a) => a._id);
    const [maintenanceStats, attachmentStats] = await Promise.all([
      Maintenance.aggregate([
        { $match: { assetId: { $in: assetIds } } },
        {
          $group: {
            _id: "$assetId",
            count: { $sum: 1 },
            lastMaintenance: { $max: "$scheduledDate" },
          },
        },
      ]),
      Attachment.aggregate([
        { $match: { recordType: "ASSET", recordId: { $in: assetIds } } },
        {
          $group: {
            _id: "$recordId",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const statsMap = new Map(
      maintenanceStats.map((s) => [s._id.toString(), { count: s.count, lastMaintenance: s.lastMaintenance }])
    );
    const attMap = new Map(
      attachmentStats.map((s) => [s._id.toString(), s.count])
    );

    const assets = rawAssets.map((a) => {
      const stats = statsMap.get(a._id.toString());
      return {
        ...a,
        _id: a._id.toString(),
        maintenanceCount: stats ? stats.count : 0,
        lastMaintenanceDate: stats ? stats.lastMaintenance : undefined,
        attachmentCount: attMap.get(a._id.toString()) || 0,
      };
    });

    return NextResponse.json({
      success: true,
      assets,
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
    console.error("GET /api/assets error:", error);
    return NextResponse.json({ success: false, error: "Failed to load municipal assets" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAuth(["ADMIN", "OFFICIAL"]);
    const body = await request.json();

    const {
      name,
      assetTag,
      category,
      location,
      status = "OPERATIONAL",
      purchaseDate,
      value = 0,
      purchasePrice,
      serialNumber,
      projectId,
    } = body;

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return NextResponse.json({ success: false, error: "Asset name must be at least 2 characters" }, { status: 400 });
    }

    if (!assetTag || typeof assetTag !== "string" || assetTag.trim().length < 2) {
      return NextResponse.json({ success: false, error: "Asset tag is required" }, { status: 400 });
    }

    if (!category || typeof category !== "string") {
      return NextResponse.json({ success: false, error: "Asset category is required" }, { status: 400 });
    }

    if (!location || typeof location !== "string") {
      return NextResponse.json({ success: false, error: "Location is required" }, { status: 400 });
    }

    await connectDB();

    const normalizedTag = assetTag.trim().toUpperCase();
    const existing = await Asset.findOne({ assetTag: normalizedTag });
    if (existing) {
      return NextResponse.json({ success: false, error: `Asset tag ${normalizedTag} already registered` }, { status: 400 });
    }

    let linkedProjectId = undefined;
    if (projectId && mongoose.Types.ObjectId.isValid(projectId)) {
      const proj = await Project.findById(projectId);
      if (proj) linkedProjectId = proj._id;
    }

    const numericVal = Math.max(
      0,
      Number(purchasePrice !== undefined ? purchasePrice : value) || 0
    );

    const asset = await Asset.create({
      name: name.trim(),
      assetTag: normalizedTag,
      category: category.trim(),
      location: location.trim(),
      status,
      purchaseDate: purchaseDate ? new Date(purchaseDate) : undefined,
      value: numericVal,
      purchasePrice: numericVal,
      serialNumber: serialNumber ? String(serialNumber).trim() : undefined,
      projectId: linkedProjectId,
      isDemo: false,
    });

    const populated = await Asset.findById(asset._id)
      .populate("projectId", "name projectCode")
      .lean();

    return NextResponse.json({
      success: true,
      message: "Municipal asset registered successfully",
      asset: populated,
    }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("POST /api/assets error:", error);
    return NextResponse.json({ success: false, error: "Failed to register asset" }, { status: 500 });
  }
}
