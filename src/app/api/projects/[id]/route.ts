import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Project, Task, ProgressUpdate, Alert, Vendor, User, Attachment } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";
import { updateProjectSchema } from "@/lib/validations/project";
import { analyzeProjectHealth } from "@/lib/calculations";
import { generatePresignedViewUrl } from "@/lib/storage/s3";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    await requireAuth();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: "Malformed project ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const project = await Project.findOne({
      _id: id,
      isDeleted: { $ne: true },
    })
      .populate("assignedVendor", "name contactPerson phone email category rating")
      .populate("responsibleOfficial", "name email department role")
      .lean();

    if (!project) {
      return NextResponse.json(
        { success: false, error: "Project not found or has been removed" },
        { status: 404 }
      );
    }

    // Retrieve related records and field attachments
    const [tasks, rawUpdates, alerts, rawAttachments] = await Promise.all([
      Task.find({ projectId: id }).populate("assignedTo", "name email").sort({ createdAt: -1 }).lean(),
      ProgressUpdate.find({ projectId: id })
        .populate("submittedBy", "name role")
        .sort({ recordedAt: -1 })
        .lean(),
      Alert.find({ projectId: id }).sort({ createdAt: -1 }).lean(),
      Attachment.find({ projectId: id })
        .populate("uploadedBy", "name role")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const attachments = await Promise.all(
      rawAttachments.map(async (att) => ({
        ...att,
        _id: att._id.toString(),
        url: await generatePresignedViewUrl(att.s3Key),
      }))
    );

    // Map attachments to updates if recordType is PROGRESS_UPDATE
    const attachmentsByUpdate = new Map<string, typeof attachments>();
    attachments.forEach((att) => {
      if (att.recordType === "PROGRESS_UPDATE" && att.recordId) {
        const recId = att.recordId.toString();
        if (!attachmentsByUpdate.has(recId)) attachmentsByUpdate.set(recId, []);
        attachmentsByUpdate.get(recId)?.push(att);
      }
    });

    const updates = rawUpdates.map((u) => ({
      ...u,
      _id: u._id.toString(),
      attachments: attachmentsByUpdate.get(u._id.toString()) || [],
    }));

    const health = analyzeProjectHealth({
      startDate: project.startDate,
      deadline: project.deadline,
      completionPercentage: project.completionPercentage,
      allocatedBudget: project.allocatedBudget,
      spentBudget: project.spentBudget,
      status: project.status,
    });

    return NextResponse.json({
      success: true,
      project: {
        ...project,
        _id: project._id.toString(),
        health,
        tasks,
        progressUpdates: updates,
        attachments,
        alerts,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("GET /api/projects/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve project details" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await requireAuth(["ADMIN", "OFFICIAL"]);
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: "Malformed project ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validation = updateProjectSchema.safeParse(body);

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

    const existingProject = await Project.findOne({
      _id: id,
      isDeleted: { $ne: true },
    });

    if (!existingProject) {
      return NextResponse.json(
        { success: false, error: "Project not found" },
        { status: 404 }
      );
    }

    const data = validation.data;

    // Optional vendor check
    if (data.assignedVendor) {
      const vendorExists = await Vendor.findById(data.assignedVendor);
      if (!vendorExists) {
        return NextResponse.json(
          { success: false, error: "Specified vendor does not exist" },
          { status: 400 }
        );
      }
    }

    // Optional official check
    if (data.responsibleOfficial) {
      const officialExists = await User.findById(data.responsibleOfficial);
      if (!officialExists) {
        return NextResponse.json(
          { success: false, error: "Specified official does not exist" },
          { status: 400 }
        );
      }
    }

    // Update allowable fields
    if (data.name !== undefined) existingProject.name = data.name;
    if (data.projectCode !== undefined) existingProject.projectCode = data.projectCode;
    if (data.description !== undefined) existingProject.description = data.description;
    if (data.category !== undefined) existingProject.category = data.category;
    if (data.location !== undefined) existingProject.location = data.location;
    if (data.coordinates !== undefined) existingProject.coordinates = data.coordinates;
    if (data.startDate !== undefined) existingProject.startDate = new Date(data.startDate);
    if (data.deadline !== undefined) existingProject.deadline = new Date(data.deadline);
    if (data.allocatedBudget !== undefined) existingProject.allocatedBudget = data.allocatedBudget;
    if (data.spentBudget !== undefined) existingProject.spentBudget = data.spentBudget;
    if (data.assignedVendor !== undefined) {
      existingProject.assignedVendor = data.assignedVendor
        ? new mongoose.Types.ObjectId(data.assignedVendor)
        : undefined;
    }
    if (data.responsibleOfficial !== undefined) {
      existingProject.responsibleOfficial = data.responsibleOfficial
        ? new mongoose.Types.ObjectId(data.responsibleOfficial)
        : undefined;
    }
    if (data.status !== undefined) existingProject.status = data.status;
    if (data.completionPercentage !== undefined) {
      existingProject.completionPercentage = data.completionPercentage;
    }
    if (data.priority !== undefined) existingProject.priority = data.priority;

    await existingProject.save();

    // Create a progress record if percentage or spent budget was updated
    if (data.completionPercentage !== undefined) {
      await ProgressUpdate.create({
        projectId: existingProject._id,
        submittedBy: session.userId,
        percentage: existingProject.completionPercentage,
        notes: `Progress updated to ${existingProject.completionPercentage}% via administrative project edit.`,
        recordedAt: new Date(),
      });
    }

    const updated = await Project.findById(existingProject._id)
      .populate("assignedVendor", "name contactPerson")
      .populate("responsibleOfficial", "name email department")
      .lean();

    return NextResponse.json({
      success: true,
      message: "Project updated successfully",
      project: updated,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("PATCH /api/projects/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update project" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    // Only ADMIN role can delete projects
    const session = await requireAuth(["ADMIN"]);
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: "Malformed project ID" },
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
        { success: false, error: "Project not found or already deleted" },
        { status: 404 }
      );
    }

    // Mandatory Correction 7: Soft deletion implementation
    project.isDeleted = true;
    project.deletedAt = new Date();
    project.deletedBy = new mongoose.Types.ObjectId(session.userId);
    await project.save();

    // Remove associated tasks so no orphaned work packages remain when a project is deleted
    const deletedTasksResult = await Task.deleteMany({ projectId: project._id });

    return NextResponse.json({
      success: true,
      message: `Project "${project.name}" has been deleted successfully`,
      deletedTasksCount: deletedTasksResult.deletedCount ?? 0,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("DELETE /api/projects/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete project" },
      { status: 500 }
    );
  }
}
