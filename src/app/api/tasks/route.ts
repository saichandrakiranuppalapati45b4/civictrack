import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Task, Project, User } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";

void [Project, User];

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const projectId = searchParams.get("projectId");
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const assignedTo = searchParams.get("assignedTo");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "15", 10)));

    // Exclude tasks belonging to soft-deleted or removed projects
    const activeProjects = await Project.find({ isDeleted: { $ne: true } })
      .select("_id")
      .lean();
    const activeProjectIds = activeProjects.map((p) => p._id);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};

    if (projectId && projectId !== "ALL" && mongoose.Types.ObjectId.isValid(projectId)) {
      const requestedId = projectId.toString();
      const isActive = activeProjectIds.some((id) => id.toString() === requestedId);
      if (!isActive) {
        return NextResponse.json({
          success: true,
          tasks: [],
          pagination: {
            total: 0,
            page,
            limit,
            totalPages: 1,
            hasPrevPage: false,
            hasNextPage: false,
          },
        });
      }
      filter.projectId = new mongoose.Types.ObjectId(projectId);
    } else {
      filter.projectId = { $in: activeProjectIds };
    }

    if (status && status !== "ALL") {
      filter.status = status;
    }

    if (priority && priority !== "ALL") {
      filter.priority = priority;
    }

    if (assignedTo && assignedTo !== "ALL" && mongoose.Types.ObjectId.isValid(assignedTo)) {
      filter.assignedTo = new mongoose.Types.ObjectId(assignedTo);
    }

    if (search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const total = await Task.countDocuments(filter);
    const totalPages = Math.ceil(total / limit) || 1;
    const skip = (page - 1) * limit;

    const tasks = await Task.find(filter)
      .populate("projectId", "name projectCode status")
      .populate("assignedTo", "name email department role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return NextResponse.json({
      success: true,
      tasks,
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
    console.error("GET /api/tasks error:", error);
    return NextResponse.json({ success: false, error: "Failed to load tasks" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["ADMIN", "OFFICIAL"]);
    const body = await request.json();

    const {
      projectId,
      title,
      description,
      assignedTo,
      status = "PENDING",
      priority = "MEDIUM",
      startDate,
      dueDate,
      completionPercentage = 0,
    } = body;

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      return NextResponse.json({ success: false, error: "Valid Project ID is required" }, { status: 400 });
    }

    if (!title || typeof title !== "string" || title.trim().length < 3) {
      return NextResponse.json({ success: false, error: "Title must be at least 3 characters" }, { status: 400 });
    }

    await connectDB();

    const projectExists = await Project.findOne({ _id: projectId, isDeleted: { $ne: true } });
    if (!projectExists) {
      return NextResponse.json({ success: false, error: "Referenced project not found" }, { status: 404 });
    }

    let assignedUserId = assignedTo;
    if (assignedUserId && mongoose.Types.ObjectId.isValid(assignedUserId)) {
      const userExists = await User.findById(assignedUserId);
      if (!userExists) assignedUserId = undefined;
    } else {
      assignedUserId = session.userId;
    }

    const task = await Task.create({
      projectId: new mongoose.Types.ObjectId(projectId),
      title: title.trim(),
      description: description ? description.trim() : undefined,
      assignedTo: assignedUserId ? new mongoose.Types.ObjectId(assignedUserId) : undefined,
      status,
      priority,
      startDate: startDate ? new Date(startDate) : undefined,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      completionPercentage: Math.max(0, Math.min(100, Number(completionPercentage) || 0)),
      isDemo: false,
    });

    const populated = await Task.findById(task._id)
      .populate("projectId", "name projectCode status")
      .populate("assignedTo", "name email department role")
      .lean();

    return NextResponse.json({
      success: true,
      message: "Work package task created successfully",
      task: populated,
    }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("POST /api/tasks error:", error);
    return NextResponse.json({ success: false, error: "Failed to create task" }, { status: 500 });
  }
}
