import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Project } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";
import { convertProjectsToGeoJson } from "@/lib/gis/validation";

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    await connectDB();

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const status = searchParams.get("status");
    const search = searchParams.get("search") || "";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = { isDeleted: { $ne: true } };

    if (category && category !== "ALL") {
      filter.category = category;
    }

    if (status && status !== "ALL") {
      filter.status = status;
    }

    if (search.trim()) {
      const sanitized = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: sanitized, $options: "i" } },
        { projectCode: { $regex: sanitized, $options: "i" } },
        { location: { $regex: sanitized, $options: "i" } },
      ];
    }

    const projects = await Project.find(filter)
      .populate("assignedVendor", "name")
      .populate("responsibleOfficial", "name email")
      .lean();

    // Map projects to format suitable for GeoJSON conversion
    const totalProjects = projects.length;
    let mappedProjects = 0;

    const mappedList = projects.map((p) => {
      const hasCoords =
        p.coordinates &&
        typeof p.coordinates.latitude === "number" &&
        typeof p.coordinates.longitude === "number" &&
        !isNaN(p.coordinates.latitude) &&
        !isNaN(p.coordinates.longitude);

      if (hasCoords) mappedProjects++;

      return {
        ...p,
        _id: p._id.toString(),
      };
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const geojson = convertProjectsToGeoJson(mappedList as any);

    return NextResponse.json({
      success: true,
      count: geojson.features.length,
      summary: {
        totalProjects,
        mappedProjects,
        unmappedProjects: totalProjects - mappedProjects,
      },
      geojson,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("GET /api/gis/projects error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve GIS project data" },
      { status: 500 }
    );
  }
}
