import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { ProgressUpdate, Project, User } from "@/models";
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
      return NextResponse.json({ success: false, error: "Invalid progress ID" }, { status: 400 });
    }

    await connectDB();

    const update = await ProgressUpdate.findById(id)
      .populate("projectId", "name projectCode status category")
      .populate("submittedBy", "name email department role")
      .lean();

    if (!update) {
      return NextResponse.json({ success: false, error: "Record not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, update });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("GET /api/progress/[id] error:", error);
    return NextResponse.json({ success: false, error: "Failed to load progress record" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth(["ADMIN"]);
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: "Invalid progress ID" }, { status: 400 });
    }

    await connectDB();
    const result = await ProgressUpdate.findByIdAndDelete(id);

    if (!result) {
      return NextResponse.json({ success: false, error: "Record not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Progress record deleted successfully" });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("DELETE /api/progress/[id] error:", error);
    return NextResponse.json({ success: false, error: "Failed to delete progress record" }, { status: 500 });
  }
}
