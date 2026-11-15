import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Project } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";
import { validateCoordinates } from "@/lib/gis/validation";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    await requireAuth(["ADMIN", "OFFICIAL"]);
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: "Malformed project ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { latitude, longitude, location } = body;

    const validation = validateCoordinates(latitude, longitude);
    if (!validation.valid || !validation.coordinates) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      );
    }

    await connectDB();

    const project = await Project.findOne({
      _id: id,
      isDeleted: { $ne: true },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: "Project not found or has been removed" },
        { status: 404 }
      );
    }

    project.coordinates = {
      latitude: validation.coordinates.latitude,
      longitude: validation.coordinates.longitude,
    };

    if (location !== undefined) {
      if (typeof location !== "string") {
        return NextResponse.json(
          { success: false, error: "Location must be a string" },
          { status: 400 }
        );
      }
      const trimmed = location.trim();
      if (trimmed.length > 500) {
        return NextResponse.json(
          { success: false, error: "Location cannot exceed 500 characters" },
          { status: 400 }
        );
      }
      if (trimmed.length > 0) {
        project.location = trimmed;
      }
    }

    await project.save();

    return NextResponse.json({
      success: true,
      message: "Project geographic coordinates updated successfully",
      coordinates: project.coordinates,
      location: project.location,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("PATCH /api/projects/[id]/coordinates error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update project coordinates" },
      { status: 500 }
    );
  }
}
