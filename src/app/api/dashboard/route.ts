import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Project, Alert, ProgressUpdate } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";
import { analyzeProjectHealth } from "@/lib/calculations";

export async function GET() {
  try {
    // Verify authentication
    await requireAuth();

    await connectDB();

    const now = new Date();

    // Fetch all active (non-deleted) projects
    const allProjects = await Project.find({ isDeleted: { $ne: true } })
      .populate("assignedVendor", "name")
      .populate("responsibleOfficial", "name")
      .sort({ createdAt: -1 })
      .lean();

    const totalProjects = allProjects.length;

    // Empty state check
    if (totalProjects === 0) {
      return NextResponse.json({
        success: true,
        isEmpty: true,
        summary: {
          totalProjects: 0,
          activeProjects: 0,
          completedProjects: 0,
          delayedProjects: 0,
          totalAllocatedBudget: 0,
          totalSpentBudget: 0,
          overallCompletion: 0,
        },
        statusOverview: [],
        completionChartData: [],
        budgetChartData: [],
        recentProjects: [],
        upcomingDeadlines: [],
        criticalAlerts: [],
        recentProgressUpdates: [],
      });
    }

    // Process project statistics and calculations
    let activeProjects = 0;
    let completedProjects = 0;
    let delayedProjects = 0;
    let totalAllocatedBudget = 0;
    let totalSpentBudget = 0;
    let completionSum = 0;

    const statusCounts: Record<string, number> = {
      PLANNED: 0,
      IN_PROGRESS: 0,
      ON_HOLD: 0,
      COMPLETED: 0,
      DELAYED: 0,
    };

    const categoryBudgets: Record<
      string,
      { allocated: number; spent: number; count: number }
    > = {};

    const enrichedProjects = allProjects.map((p) => {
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

      // Counts
      if (p.status === "IN_PROGRESS") activeProjects++;
      if (p.status === "COMPLETED") completedProjects++;
      if (health.isOverdue || health.isAtRisk || p.status === "DELAYED") {
        delayedProjects++;
      }

      statusCounts[p.status] = (statusCounts[p.status] || 0) + 1;
      totalAllocatedBudget += p.allocatedBudget || 0;
      totalSpentBudget += p.spentBudget || 0;
      completionSum += p.completionPercentage || 0;

      // Group by category for budget chart
      if (!categoryBudgets[p.category]) {
        categoryBudgets[p.category] = { allocated: 0, spent: 0, count: 0 };
      }
      categoryBudgets[p.category].allocated += p.allocatedBudget || 0;
      categoryBudgets[p.category].spent += p.spentBudget || 0;
      categoryBudgets[p.category].count += 1;

      return {
        ...p,
        _id: p._id.toString(),
        health,
      };
    });

    const overallCompletion =
      totalProjects > 0 ? Math.round(completionSum / totalProjects) : 0;

    // Status overview for visual distribution
    const statusOverview = Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
      percentage: totalProjects > 0 ? Math.round((count / totalProjects) * 100) : 0,
    }));

    // Budget utilization chart data by category
    const budgetChartData = Object.entries(categoryBudgets).map(
      ([category, data]) => ({
        category: category.replace(/_/g, " "),
        allocated: data.allocated,
        spent: data.spent,
        projectsCount: data.count,
      })
    );

    // Completion chart comparison (actual vs expected progress)
    const completionChartData = enrichedProjects.slice(0, 8).map((p) => ({
      name: p.name.length > 20 ? p.name.slice(0, 18) + "…" : p.name,
      actualProgress: p.completionPercentage,
      expectedProgress: p.health.expectedProgress,
    }));

    // Upcoming deadlines (within next 45 days or overdue, sorted by deadline asc)
    const upcomingDeadlines = enrichedProjects
      .filter((p) => p.status !== "COMPLETED")
      .sort(
        (a, b) =>
          new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      )
      .slice(0, 5);

    // Recent 5 projects
    const recentProjects = enrichedProjects.slice(0, 5);

    // Alerts query
    const criticalAlerts = await Alert.find({ isResolved: false })
      .populate("projectId", "name")
      .sort({ severity: -1, createdAt: -1 })
      .limit(5)
      .lean();

    // Progress updates query
    const recentProgressUpdates = await ProgressUpdate.find()
      .populate("submittedBy", "name role")
      .populate("projectId", "name")
      .sort({ recordedAt: -1 })
      .limit(5)
      .lean();

    return NextResponse.json({
      success: true,
      isEmpty: false,
      summary: {
        totalProjects,
        activeProjects,
        completedProjects,
        delayedProjects,
        totalAllocatedBudget,
        totalSpentBudget,
        overallCompletion,
      },
      statusOverview,
      completionChartData,
      budgetChartData,
      recentProjects,
      upcomingDeadlines,
      criticalAlerts,
      recentProgressUpdates,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate dashboard data" },
      { status: 500 }
    );
  }
}
