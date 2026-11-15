import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { WardBoundary } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";
import { validateGeoJsonBoundary } from "@/lib/gis/validation";
import { GeoJsonFeature } from "@/types";

export async function GET() {
  try {
    await requireAuth();
    await connectDB();

    const boundaries = await WardBoundary.find({ isVerified: true })
      .populate("importedBy", "name email role")
      .sort({ name: 1 })
      .lean();

    if (!boundaries || boundaries.length === 0) {
      return NextResponse.json({
        success: true,
        datasetAvailable: false,
        count: 0,
        boundaries: {
          type: "FeatureCollection",
          features: [],
        },
        message:
          "Official municipal ward boundary dataset is unavailable. Authorized officials may import verified GeoJSON polygon files.",
      });
    }

    const features: GeoJsonFeature[] = boundaries.map((b) => ({
      type: "Feature",
      id: b._id.toString(),
      geometry: b.geometry,
      properties: {
        id: b._id.toString(),
        name: b.name,
        code: b.code,
        source: b.source,
        ...b.properties,
      },
    }));

    return NextResponse.json({
      success: true,
      datasetAvailable: true,
      count: features.length,
      boundaries: {
        type: "FeatureCollection",
        features,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("GET /api/gis/boundaries error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load ward boundaries" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["ADMIN", "OFFICIAL"]);
    const body = await request.json();

    const validation = validateGeoJsonBoundary(body);
    if (!validation.valid || !validation.features) {
      return NextResponse.json(
        {
          success: false,
          error: validation.error || "Invalid GeoJSON boundary data",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const docsToInsert = validation.features.map((f) => ({
      name: f.properties?.name || "Municipal Ward",
      code: f.properties?.code,
      geometry: f.geometry,
      properties: f.properties || {},
      importedBy: new mongoose.Types.ObjectId(session.userId),
      source: body.source ? String(body.source).trim() : "Verified Municipal GeoJSON Dataset",
      isVerified: true,
      isDemo: false,
    }));

    const replaceExisting = Boolean(body.replaceExisting);
    if (replaceExisting) {
      await WardBoundary.deleteMany({});
      await WardBoundary.insertMany(docsToInsert);
    } else {
      // Upsert by code if present, otherwise by name to prevent duplicate boundary records
      const bulkOps = docsToInsert.map((doc) => {
        const filter = doc.code ? { code: doc.code } : { name: doc.name };
        return {
          updateOne: {
            filter,
            update: { $set: doc },
            upsert: true,
          },
        };
      });
      await WardBoundary.bulkWrite(bulkOps);
    }

    return NextResponse.json(
      {
        success: true,
        message: `Successfully imported ${docsToInsert.length} verified ward boundary features.`,
        count: docsToInsert.length,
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
    console.error("POST /api/gis/boundaries error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to import ward boundaries" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await requireAuth(["ADMIN"]);
    await connectDB();

    const result = await WardBoundary.deleteMany({});

    return NextResponse.json({
      success: true,
      message: `Removed ${result.deletedCount} boundary records`,
      count: result.deletedCount,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("DELETE /api/gis/boundaries error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to clear boundary records" },
      { status: 500 }
    );
  }
}
