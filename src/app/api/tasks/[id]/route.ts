import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Task, Project, User } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";

void [Project, User];

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid task ID" }, { status: 400 });
    }

    await connectDB();

    const task = await Task.findById(id)
      .populate("projectId", "name projectCode status category")
      .populate("assignedTo", "name email department role")
      .lean();

    if (!task) {
      return NextResponse.json({ success: false, error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, task });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("GET /api/tasks/[id] error:", error);
    return NextResponse.json({ success: false, error: "Failed to load task" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid task ID" }, { status: 400 });
    }

    const body = await request.json();
    await connectDB();

    const existingTask = await Task.findById(id);
    if (!existingTask) {
      return NextResponse.json({ success: false, error: "Task not found" }, { status: 404 });
    }

    if (body.title !== undefined) existingTask.title = String(body.title).trim();
    if (body.description !== undefined) existingTask.description = String(body.description).trim();
    if (body.status !== undefined) existingTask.status = body.status;
    if (body.priority !== undefined) existingTask.priority = body.priority;
    if (body.startDate !== undefined) existingTask.startDate = body.startDate ? new Date(body.startDate) : undefined;
    if (body.dueDate !== undefined) existingTask.dueDate = body.dueDate ? new Date(body.dueDate) : undefined;
    if (body.completionPercentage !== undefined) {
      existingTask.completionPercentage = Math.max(0, Math.min(100, Number(body.completionPercentage) || 0));
    }
    if (body.assignedTo !== undefined) {
      existingTask.assignedTo = body.assignedTo && mongoose.Types.ObjectId.isValid(body.assignedTo)
        ? new mongoose.Types.ObjectId(body.assignedTo)
        : undefined;
    }

    await existingTask.save();

    const updated = await Task.findById(existingTask._id)
      .populate("projectId", "name projectCode status")
      .populate("assignedTo", "name email department role")
      .lean();

    return NextResponse.json({
      success: true,
      message: "Task updated successfully",
      task: updated,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("PATCH /api/tasks/[id] error:", error);
    return NextResponse.json({ success: false, error: "Failed to update task" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth(["ADMIN", "OFFICIAL"]);
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid task ID" }, { status: 400 });
    }

    await connectDB();
    const result = await Task.findByIdAndDelete(id);

    if (!result) {
      return NextResponse.json({ success: false, error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Task deleted successfully" });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("DELETE /api/tasks/[id] error:", error);
    return NextResponse.json({ success: false, error: "Failed to delete task" }, { status: 500 });
  }
}
