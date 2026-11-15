import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Project, User, Vendor } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";
import { createProjectSchema } from "@/lib/validations/project";
import { analyzeProjectHealth } from "@/lib/calculations";

export async function GET(request: NextRequest) {
  try {
    // Mandatory Correction 4: Verify authentication inside every protected route
    await requireAuth();

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const sortBy = searchParams.get("sortBy") || "deadline";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? -1 : 1;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") || "10", 10))
    );

    // Build filter query (soft deletion filter: isDeleted: { $ne: true })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {
      isDeleted: { $ne: true },
    };

    if (search.trim()) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { location: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } },
      ];
    }

    if (status && status !== "ALL") {
      filter.status = status;
    }

    if (category && category !== "ALL") {
      filter.category = category;
    }

    // Sorting
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sortOptions: Record<string, any> = {};
    const validSortFields = [
      "deadline",
      "startDate",
      "name",
      "allocatedBudget",
      "completionPercentage",
      "createdAt",
    ];
    if (validSortFields.includes(sortBy)) {
      sortOptions[sortBy] = sortOrder;
    } else {
      sortOptions.deadline = 1;
    }

    const total = await Project.countDocuments(filter);
    const totalPages = Math.ceil(total / limit) || 1;
    const skip = (page - 1) * limit;

    const rawProjects = await Project.find(filter)
      .populate("assignedVendor", "name contactPerson phone email category")
      .populate("responsibleOfficial", "name email department")
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .lean();

    // Enrich projects with real-time calculated health metrics
    const now = new Date();
    const projects = rawProjects.map((p) => {
      const health = analyzeProjectHealth(
        {
          startDate: p.startDate,
          deadline: p.deadline,
          completionPercentage: p.completionPercentage,
          allocatedBudget: p.allocatedBudget,
          spentBudget: p.spentBudget,
          status: p.status,
        },
        now
      );

      return {
        ...p,
        _id: p._id.toString(),
        health,
      };
    });

    return NextResponse.json({
      success: true,
      projects,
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
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("GET /api/projects error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve projects" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Only ADMIN and OFFICIAL can create projects
    const session = await requireAuth(["ADMIN", "OFFICIAL"]);

    const body = await request.json();
    const validation = createProjectSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Validation failed",
          details: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    await connectDB();

    const data = validation.data;

    // Verify vendor if provided
    if (data.assignedVendor) {
      const vendorExists = await Vendor.findById(data.assignedVendor);
      if (!vendorExists) {
        return NextResponse.json(
          { success: false, error: "Specified vendor does not exist" },
          { status: 400 }
        );
      }
    }

    // Verify official if provided; fallback to creator if not specified
    let officialId = data.responsibleOfficial;
    if (officialId) {
      const officialExists = await User.findById(officialId);
      if (!officialExists) {
        return NextResponse.json(
          { success: false, error: "Specified responsible official does not exist" },
          { status: 400 }
        );
      }
    } else {
      officialId = session.userId;
    }

    const newProject = await Project.create({
      name: data.name,
      projectCode: data.projectCode || `VMC-PRJ-${Date.now().toString().slice(-4)}`,
      description: data.description,
      category: data.category,
      location: data.location,
      coordinates: data.coordinates,
      startDate: new Date(data.startDate),
      deadline: new Date(data.deadline),
      allocatedBudget: data.allocatedBudget,
      spentBudget: data.spentBudget || 0,
      assignedVendor: data.assignedVendor || undefined,
      responsibleOfficial: officialId,
      status: data.status,
      completionPercentage: data.completionPercentage,
      priority: data.priority,
      isDeleted: false,
    });

    const populated = await Project.findById(newProject._id)
      .populate("assignedVendor", "name contactPerson")
      .populate("responsibleOfficial", "name email department")
      .lean();

    return NextResponse.json(
      {
        success: true,
        message: "Project registered successfully",
        project: populated,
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
    console.error("POST /api/projects error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create project" },
      { status: 500 }
    );
  }
}
