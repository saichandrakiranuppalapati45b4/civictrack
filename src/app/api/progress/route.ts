import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { ProgressUpdate, Project, User, Task, Attachment } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";
import { generatePresignedViewUrl } from "@/lib/storage/s3";

void [Project, User, Task, Attachment];

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    await connectDB();

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const search = searchParams.get("search") || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "15", 10)));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};

    if (projectId && projectId !== "ALL" && mongoose.Types.ObjectId.isValid(projectId)) {
      filter.projectId = new mongoose.Types.ObjectId(projectId);
    }

    if (search.trim()) {
      filter.$or = [
        { notes: { $regex: search.trim(), $options: "i" } },
        { workCompleted: { $regex: search.trim(), $options: "i" } },
        { issues: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const total = await ProgressUpdate.countDocuments(filter);
    const totalPages = Math.ceil(total / limit) || 1;
    const skip = (page - 1) * limit;

    const updates = await ProgressUpdate.find(filter)
      .populate("projectId", "name projectCode status category completionPercentage allocatedBudget spentBudget")
      .populate("submittedBy", "name role email department")
      .populate("linkedTasks", "title status priority")
      .sort({ recordedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Query attachments for these progress updates and sign temporary view URLs
    const updateIds = updates.map((u) => u._id);
    const rawAttachments = await Attachment.find({
      recordType: "PROGRESS_UPDATE",
      recordId: { $in: updateIds },
    })
      .populate("uploadedBy", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const attachmentsByUpdate = new Map<string, any[]>();
    await Promise.all(
      rawAttachments.map(async (att) => {
        const updateIdStr = att.recordId.toString();
        const url = await generatePresignedViewUrl(att.s3Key);
        const item = { ...att, _id: att._id.toString(), url };
        if (!attachmentsByUpdate.has(updateIdStr)) {
          attachmentsByUpdate.set(updateIdStr, []);
        }
        attachmentsByUpdate.get(updateIdStr)?.push(item);
      })
    );

    const enrichedUpdates = updates.map((u) => ({
      ...u,
      _id: u._id.toString(),
      attachments: attachmentsByUpdate.get(u._id.toString()) || [],
    }));

    return NextResponse.json({
      success: true,
      updates: enrichedUpdates,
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
    console.error("GET /api/progress error:", error);
    return NextResponse.json({ success: false, error: "Failed to load progress records" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await request.json();

    const {
      projectId,
      percentage,
      newPercentage,
      previousPercentage,
      notes,
      workCompleted,
      issues,
      mediaUrls = [],
      linkedTasks = [],
    } = body;

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      return NextResponse.json({ success: false, error: "Valid Project ID is required" }, { status: 400 });
    }

    const rawPct = percentage !== undefined ? percentage : newPercentage;
    if (rawPct === undefined || isNaN(Number(rawPct)) || Number(rawPct) < 0 || Number(rawPct) > 100) {
      return NextResponse.json({ success: false, error: "Completion percentage must be between 0 and 100" }, { status: 400 });
    }

    const resolvedNotes =
      notes && typeof notes === "string" && notes.trim().length > 0
        ? notes.trim()
        : workCompleted && typeof workCompleted === "string" && workCompleted.trim().length > 0
        ? `Field execution update: ${workCompleted.trim()}`
        : "Field progress observation recorded.";

    await connectDB();

    const project = await Project.findOne({ _id: projectId, isDeleted: { $ne: true } });
    if (!project) {
      return NextResponse.json({ success: false, error: "Project not found or deleted" }, { status: 404 });
    }

    const prevPct = previousPercentage !== undefined
      ? Number(previousPercentage)
      : project.completionPercentage || 0;

    const newPct = Number(rawPct);

    // Create progress update
    const updateRecord = await ProgressUpdate.create({
      projectId: project._id,
      submittedBy: new mongoose.Types.ObjectId(session.userId),
      percentage: newPct,
      previousPercentage: prevPct,
      notes: resolvedNotes,
      workCompleted: workCompleted ? String(workCompleted).trim() : undefined,
      issues: issues ? String(issues).trim() : undefined,
      mediaUrls: Array.isArray(mediaUrls) ? mediaUrls.filter(Boolean) : [],
      linkedTasks: Array.isArray(linkedTasks)
        ? linkedTasks.filter((id) => mongoose.Types.ObjectId.isValid(id)).map((id) => new mongoose.Types.ObjectId(id))
        : [],
      recordedAt: new Date(),
      isDemo: false,
    });

    // Sync project progress and status
    project.completionPercentage = newPct;
    if (newPct === 100 && project.status !== "COMPLETED") {
      project.status = "COMPLETED";
    } else if (newPct > 0 && project.status === "PLANNED") {
      project.status = "IN_PROGRESS";
    }
    await project.save();

    const populated = await ProgressUpdate.findById(updateRecord._id)
      .populate("projectId", "name projectCode status")
      .populate("submittedBy", "name role email department")
      .populate("linkedTasks", "title status")
      .lean();

    return NextResponse.json({
      success: true,
      message: "Progress update recorded successfully",
      update: populated,
    }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    console.error("POST /api/progress error:", error);
    return NextResponse.json({ success: false, error: "Failed to submit progress update" }, { status: 500 });
  }
}
