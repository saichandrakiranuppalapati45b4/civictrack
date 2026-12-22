"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FolderKanban,
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  TrendingUp,
  Plus,
  ArrowRight,
  Calendar,
  AlertCircle,
  FileCheck2,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { StatusBadge, HealthBadge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonCard } from "@/components/ui/LoadingState";
import { ProjectCompletionChart } from "@/components/dashboard/ProjectCompletionChart";
import { BudgetUtilizationChart } from "@/components/dashboard/BudgetUtilizationChart";
import { DashboardMap } from "@/components/gis/DashboardMap";
import { GeoJsonImportModal } from "@/components/gis/GeoJsonImportModal";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DashboardResponse, UserSession, AlertItem, ProgressUpdateItem } from "@/types";

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Get current user session
      const meRes = await fetch("/api/auth/me");
      if (meRes.status === 401) {
        router.push("/login");
        return;
      }
      if (meRes.ok) {
        const meData = await meRes.json();
        setCurrentUser(meData.user);
      }

      // 2. Get dashboard metrics
      const dashRes = await fetch("/api/dashboard");
      if (!dashRes.ok) {
        if (dashRes.status === 401) {
          router.push("/login");
          return;
        }
        let serverError = "Failed to load dashboard metrics";
        try {
          const errData = await dashRes.json();
          if (errData?.error) {
            serverError = errData.error;
          }
        } catch {
          // If response is not JSON
        }
        throw new Error(serverError);
      }

      const dashData = (await dashRes.json()) as DashboardResponse;
      setData(dashData);
      setLoading(false);
    } catch (err: unknown) {
      console.error("Dashboard fetch error:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return (
      <DashboardShell pageTitle="Executive Dashboard" currentUser={currentUser}>
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-surface rounded-xl border border-border p-5 h-80 animate-pulse"></div>
            <div className="bg-surface rounded-xl border border-border p-5 h-80 animate-pulse"></div>
          </div>
        </div>
      </DashboardShell>
    );
  }

  if (error || !data) {
    return (
      <DashboardShell pageTitle="Executive Dashboard" currentUser={currentUser}>
        <div className="max-w-2xl mx-auto py-12">
          <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 space-y-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 mt-0.5 shrink-0" />
              <div>
                <h3 className="font-semibold text-sm text-rose-900">
                  Unable to Load Dashboard Metrics
                </h3>
                <p className="text-xs text-rose-700 mt-1 leading-relaxed">
                  {error || "An unexpected error occurred while communicating with the municipal database."}
                </p>
              </div>
            </div>
            <div className="pt-2 flex gap-3">
              <Button onClick={fetchDashboard} variant="secondary" size="sm">
                Try Again
              </Button>
              <Button onClick={() => router.push("/login")} variant="outline" size="sm">
                Re-authenticate
              </Button>
            </div>
          </div>
        </div>
      </DashboardShell>
    );
  }

  // Mandatory: If database is empty, display proper empty state instead of fabricated stats
  if (data.isEmpty) {
    const emptyRole = data.role || currentUser?.role || "ADMIN";
    const isFieldStaff = emptyRole === "FIELD_STAFF";
    return (
      <DashboardShell
        pageTitle={
          isFieldStaff
            ? "Field Operations Dashboard"
            : emptyRole === "OFFICIAL"
              ? "Operations Dashboard"
              : "Executive Dashboard"
        }
        currentUser={currentUser}
      >
        <div className="max-w-2xl mx-auto py-12">
          <EmptyState
            title="No Municipal Projects Registered"
            description={
              isFieldStaff
                ? "There are currently no active municipal projects assigned for field inspection. Check back once an administrator or official registers a project."
                : "The municipal database currently contains no project records. Register your first infrastructure project to begin tracking budgets, milestones, and vendor progress."
            }
            actionLabel={
              isFieldStaff ? undefined : "Register First Municipal Project"
            }
            onAction={
              isFieldStaff ? undefined : () => router.push("/projects/new")
            }
          />
        </div>
      </DashboardShell>
    );
  }

  const { summary, roleStats, assignedTasks = [] } = data;
  const role = data.role || currentUser?.role || "ADMIN";

  // ---------------------------------------------------------------------------
  // FIELD_STAFF Dashboard — focused on assigned tasks & on-site inspections
  // ---------------------------------------------------------------------------
  if (role === "FIELD_STAFF") {
    return (
      <DashboardShell
        pageTitle="Field Operations Dashboard"
        breadcrumbs={[{ label: "Field Overview" }]}
        currentUser={currentUser}
      >
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Field Inspection &amp; Task Console
              </h2>
              <p className="text-xs text-slate-500">
                {currentUser?.department || "Municipal Field Inspection Unit"} &bull; Assigned work packages, site updates, and active locations
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <Link href="/tasks">
                <Button variant="outline" size="sm">
                  My Tasks
                </Button>
              </Link>
              <Link href="/progress">
                <Button variant="primary" size="sm">
                  <Plus className="w-4 h-4 mr-1.5" />
                  Log Field Progress
                </Button>
              </Link>
            </div>
          </div>

          {/* Field KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Card className="p-4 bg-surface">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Assigned Tasks
                </span>
                <Clock className="w-4 h-4 text-primary" />
              </div>
              <div className="text-2xl font-bold text-primary">
                {roleStats?.myAssignedTasks ?? 0}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Open for you</p>
            </Card>

            <Card className="p-4 bg-surface">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Completed by Me
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-600">
                {roleStats?.myCompletedTasks ?? 0}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Verified tasks</p>
            </Card>

            <Card className="p-4 bg-surface">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  My Site Reports
                </span>
                <FileCheck2 className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-indigo-700">
                {roleStats?.myProgressReports ?? 0}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Submitted logs</p>
            </Card>

            <Card className="p-4 bg-surface">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Active Sites
                </span>
                <FolderKanban className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {summary.activeProjects}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">In execution</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* My Assigned Work Packages */}
            <div className="lg:col-span-2">
              <Card className="h-full flex flex-col">
                <CardHeader>
                  <div>
                    <CardTitle>My Assigned Work Packages</CardTitle>
                    <CardDescription>
                      Tasks assigned directly to your inspection account
                    </CardDescription>
                  </div>
                  <Link
                    href="/tasks"
                    className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                  >
                    Open Task Board
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </CardHeader>

                {assignedTasks.length === 0 ? (
                  <p className="text-xs text-slate-400 py-10 text-center">
                    No tasks are currently assigned to you.
                  </p>
                ) : (
                  <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-border">
                        <tr>
                          <th className="py-2.5 px-3">Task</th>
                          <th className="py-2.5 px-3">Project</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3">Progress</th>
                          <th className="py-2.5 px-3">Due</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {assignedTasks.map((task) => (
                          <tr key={task._id} className="hover:bg-slate-50/80">
                            <td className="py-3 px-3 font-medium text-slate-900">
                              {task.title}
                            </td>
                            <td className="py-3 px-3 text-slate-600">
                              {task.projectId?._id ? (
                                <Link
                                  href={`/projects/${task.projectId._id}`}
                                  className="hover:text-primary hover:underline"
                                >
                                  {task.projectId.name}
                                </Link>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <StatusBadge status={task.status} />
                            </td>
                            <td className="py-3 px-3 min-w-[110px]">
                              <ProgressBar
                                value={task.completionPercentage ?? 0}
                                size="sm"
                              />
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap text-slate-500">
                              {task.dueDate ? formatDate(task.dueDate) : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>

            {/* Active Sites for Reporting */}
            <div>
              <Card className="h-full">
                <CardHeader>
                  <div>
                    <CardTitle>Active Project Sites</CardTitle>
                    <CardDescription>
                      Tap a site to review details or log updates
                    </CardDescription>
                  </div>
                </CardHeader>
                <div className="space-y-2.5">
                  {data.recentProjects.map((p) => (
                    <Link
                      key={p._id}
                      href={`/projects/${p._id}`}
                      className="block p-3 rounded-lg border border-border bg-slate-50/50 hover:bg-blue-50/40 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {p.name}
                        </span>
                        <span className="text-[11px] font-bold text-primary shrink-0">
                          {p.completionPercentage}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {p.location}
                      </p>
                    </Link>
                  ))}
                </div>
              </Card>
            </div>
          </div>

          {/* My Recent Field Telemetry */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-600" />
                <div>
                  <CardTitle>My Recent Inspection Reports</CardTitle>
                  <CardDescription>
                    Progress logs submitted from your field account
                  </CardDescription>
                </div>
              </div>
              <Link
                href="/progress"
                className="text-xs font-medium text-primary hover:underline"
              >
                Submit New Update
              </Link>
            </CardHeader>
            <div className="space-y-3">
              {data.recentProgressUpdates.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  You have not submitted any field progress reports yet.
                </p>
              ) : (
                data.recentProgressUpdates.map((update: ProgressUpdateItem) => (
                  <div
                    key={update._id}
                    className="p-3 rounded-lg border border-border bg-slate-50/50"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-xs text-slate-900">
                        {update.projectId?.name || "Project Update"}
                      </span>
                      <span className="text-xs font-bold text-primary">
                        {update.percentage}% Completed
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {update.notes}
                    </p>
                    <div className="mt-2 text-[10px] text-slate-400">
                      Recorded {formatDate(update.recordedAt)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </DashboardShell>
    );
  }

  // ---------------------------------------------------------------------------
  // OFFICIAL Dashboard — operations, milestones, tasks & field coordination
  // ---------------------------------------------------------------------------
  if (role === "OFFICIAL") {
    return (
      <DashboardShell
        pageTitle="Operations Dashboard"
        breadcrumbs={[{ label: "Operations" }]}
        currentUser={currentUser}
      >
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Project Official Operations Console
              </h2>
              <p className="text-xs text-slate-500">
                {currentUser?.department || "Department Engineering"} &bull; Milestone tracking, work packages, and site coordination
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <Link href="/tasks">
                <Button variant="outline" size="sm">
                  Manage Tasks
                </Button>
              </Link>
              <Link href="/projects/new">
                <Button variant="primary" size="sm">
                  <Plus className="w-4 h-4 mr-1.5" />
                  Register Project
                </Button>
              </Link>
            </div>
          </div>

          {/* Operational KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            <Card className="p-4 bg-surface">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Active Projects
                </span>
                <TrendingUp className="w-4 h-4 text-primary" />
              </div>
              <div className="text-2xl font-bold text-primary">
                {summary.activeProjects}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                of {summary.totalProjects} total
              </p>
            </Card>

            <Card className="p-4 bg-surface">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Delayed / Risk
                </span>
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              </div>
              <div className="text-2xl font-bold text-rose-600">
                {summary.delayedProjects}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Needs attention</p>
            </Card>

            <Card className="p-4 bg-surface">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Open Tasks
                </span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-amber-700">
                {(roleStats?.openTasks ?? 0) + (roleStats?.inProgressTasks ?? 0)}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {roleStats?.inProgressTasks ?? 0} in progress
              </p>
            </Card>

            <Card className="p-4 bg-surface">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Blocked Tasks
                </span>
                <AlertCircle className="w-4 h-4 text-rose-500" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {roleStats?.blockedTasks ?? 0}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Escalations</p>
            </Card>

            <Card className="p-4 bg-surface">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Maintenance Due
                </span>
                <FolderKanban className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {roleStats?.pendingMaintenance ?? 0}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Pending jobs</p>
            </Card>

            <Card className="p-4 bg-surface">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Avg Progress
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {summary.overallCompletion}%
              </div>
              <ProgressBar
                value={summary.overallCompletion}
                showLabel={false}
                size="sm"
                className="mt-2"
              />
            </Card>
          </div>

          <DashboardMap
            currentUser={currentUser}
            onOpenImportModal={() => setShowImportModal(true)}
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Work Packages Queue */}
            <div className="lg:col-span-2">
              <Card className="h-full flex flex-col">
                <CardHeader>
                  <div>
                    <CardTitle>Active Work Packages Queue</CardTitle>
                    <CardDescription>
                      Coordinate engineering milestones across project teams
                    </CardDescription>
                  </div>
                  <Link
                    href="/tasks"
                    className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                  >
                    View All Tasks
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </CardHeader>
                {assignedTasks.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    No active work packages registered.
                  </p>
                ) : (
                  <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-border">
                        <tr>
                          <th className="py-2.5 px-3">Task</th>
                          <th className="py-2.5 px-3">Project</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3">Assigned To</th>
                          <th className="py-2.5 px-3">Due</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {assignedTasks.map((task) => (
                          <tr key={task._id} className="hover:bg-slate-50/80">
                            <td className="py-3 px-3 font-medium text-slate-900">
                              {task.title}
                            </td>
                            <td className="py-3 px-3 text-slate-600">
                              {task.projectId?._id ? (
                                <Link
                                  href={`/projects/${task.projectId._id}`}
                                  className="hover:text-primary hover:underline"
                                >
                                  {task.projectId.name}
                                </Link>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <StatusBadge status={task.status} />
                            </td>
                            <td className="py-3 px-3 text-slate-600">
                              {task.assignedTo?.name || "Unassigned"}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap text-slate-500">
                              {task.dueDate ? formatDate(task.dueDate) : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>

            {/* Upcoming Milestones */}
            <div>
              <Card className="h-full">
                <CardHeader>
                  <div>
                    <CardTitle>Upcoming Milestones</CardTitle>
                    <CardDescription>
                      Target deadlines requiring engineering follow-up
                    </CardDescription>
                  </div>
                  <Calendar className="w-4 h-4 text-slate-400" />
                </CardHeader>
                <div className="space-y-3">
                  {data.upcomingDeadlines.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">
                      No urgent upcoming deadlines.
                    </p>
                  ) : (
                    data.upcomingDeadlines.map((p) => {
                      const remaining = p.health?.remainingDays || 0;
                      const isUrgent = remaining <= 14;
                      return (
                        <div
                          key={p._id}
                          className="p-3 rounded-lg border border-border bg-slate-50/50"
                        >
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <Link
                              href={`/projects/${p._id}`}
                              className="text-xs font-semibold text-slate-900 hover:text-primary line-clamp-1"
                            >
                              {p.name}
                            </Link>
                            <HealthBadge healthStatus={p.health?.healthStatus} />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                            <span>Target: {formatDate(p.deadline)}</span>
                            <span
                              className={`font-semibold ${remaining < 0 ? "text-rose-600" : isUrgent ? "text-amber-600" : "text-slate-700"}`}
                            >
                              {remaining < 0
                                ? `${Math.abs(remaining)} days overdue`
                                : `${remaining} days left`}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </Card>
            </div>
          </div>

          {/* Completion Chart & Field Telemetry */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Project Completion: Actual vs Expected</CardTitle>
                  <CardDescription>
                    Field progress vs schedule benchmarks across active works
                  </CardDescription>
                </div>
              </CardHeader>
              <ProjectCompletionChart data={data.completionChartData} />
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-600" />
                  <div>
                    <CardTitle>Recent Field Telemetry</CardTitle>
                    <CardDescription>
                      Latest inspection updates submitted by field staff
                    </CardDescription>
                  </div>
                </div>
                <Link
                  href="/progress"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Inspection Feed
                </Link>
              </CardHeader>
              <div className="space-y-3">
                {data.recentProgressUpdates.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No field progress reports submitted yet.
                  </p>
                ) : (
                  data.recentProgressUpdates.map((update: ProgressUpdateItem) => (
                    <div
                      key={update._id}
                      className="p-3 rounded-lg border border-border bg-slate-50/50"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-xs text-slate-900">
                          {update.projectId?.name || "Project Update"}
                        </span>
                        <span className="text-xs font-bold text-primary">
                          {update.percentage}% Completed
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2">
                        {update.notes}
                      </p>
                      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                        <span>Submitted by: {update.submittedBy?.name || "Field Inspector"}</span>
                        <span>{formatDate(update.recordedAt)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>

        <GeoJsonImportModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          onImportSuccess={() => fetchDashboard()}
          currentUser={currentUser}
        />
      </DashboardShell>
    );
  }

  // ---------------------------------------------------------------------------
  // ADMIN Dashboard — full executive portfolio, budgets, vendors, assets & GIS
  // ---------------------------------------------------------------------------
  return (
    <DashboardShell
      pageTitle="Municipal Executive Dashboard"
      breadcrumbs={[{ label: "Overview" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              City Project &amp; Infrastructure Portfolio
            </h2>
            <p className="text-xs text-slate-500">
              Real-time monitoring across municipal departments, active vendors, and capital budgets
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/projects/new">
              <Button variant="primary" size="sm">
                <Plus className="w-4 h-4 mr-1.5" />
                Register Project
              </Button>
            </Link>
          </div>
        </div>

        {/* Summary Metric Cards (6 core cards) */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {/* 1. Total Projects */}
          <Card className="p-4 bg-surface">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Total Projects
              </span>
              <FolderKanban className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-2xl font-bold text-slate-900">
              {summary.totalProjects}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Capital Portfolio</p>
          </Card>

          {/* 2. Active Projects */}
          <Card className="p-4 bg-surface">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Active
              </span>
              <TrendingUp className="w-4 h-4 text-primary" />
            </div>
            <div className="text-2xl font-bold text-primary">
              {summary.activeProjects}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">In Execution</p>
          </Card>

          {/* 3. Completed Projects */}
          <Card className="p-4 bg-surface">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Completed
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-emerald-600">
              {summary.completedProjects}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Delivered &amp; Closed</p>
          </Card>

          {/* 4. Delayed Projects */}
          <Card className="p-4 bg-surface">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Delayed / Risk
              </span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-2xl font-bold text-rose-600">
              {summary.delayedProjects}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">&gt;10% Lag or Overdue</p>
          </Card>

          {/* 5. Total Allocated & Remaining Budget */}
          <Card className="p-4 bg-surface">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Capital Budget
              </span>
              <DollarSign className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-lg sm:text-xl font-bold text-slate-900 truncate">
              {formatCurrency(summary.totalAllocatedBudget)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex flex-col gap-0.5">
              <span>Disbursed: <strong className="text-slate-700">{formatCurrency(summary.totalSpentBudget)}</strong></span>
              <span>Remaining: <strong className="text-emerald-700">{formatCurrency(summary.totalRemainingBudget ?? Math.max(0, summary.totalAllocatedBudget - summary.totalSpentBudget))}</strong></span>
            </div>
          </Card>

          {/* 6. Overall Completion */}
          <Card className="p-4 bg-surface">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Avg Progress
              </span>
              <Clock className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-2xl font-bold text-slate-900">
              {summary.overallCompletion}%
            </div>
            <ProgressBar
              value={summary.overallCompletion}
              showLabel={false}
              size="sm"
              className="mt-2"
            />
          </Card>
        </div>

        {/* Section: Municipal GIS Telemetry & Interactive Map */}
        <DashboardMap
          currentUser={currentUser}
          onOpenImportModal={() => setShowImportModal(true)}
        />

        {/* Section A & Visual Analytics (Charts) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Section B: Project Completion Chart */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Project Completion: Actual vs Expected</CardTitle>
                <CardDescription>
                  Comparing actual progress reported from the field against timeline benchmarks
                </CardDescription>
              </div>
            </CardHeader>
            <ProjectCompletionChart data={data.completionChartData} />
          </Card>

          {/* Section C: Budget Utilization Chart */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Capital Budget Utilization by Category</CardTitle>
                <CardDescription>
                  Allocated funds versus disbursed expenditure across infrastructure sectors
                </CardDescription>
              </div>
            </CardHeader>
            <BudgetUtilizationChart data={data.budgetChartData} />
          </Card>
        </div>

        {/* Section A: Project Status Breakdown Bar */}
        <Card className="p-5">
          <CardTitle className="mb-3">Project Status Distribution</CardTitle>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {data.statusOverview.map((item) => (
              <div
                key={item.status}
                className="p-3 rounded-lg bg-slate-50 border border-border/70"
              >
                <div className="flex items-center justify-between mb-1">
                  <StatusBadge status={item.status} />
                  <span className="text-xs font-semibold text-slate-700">
                    {item.count}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  {item.percentage}% of portfolio
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Section D & E: Recent Projects Table and Upcoming Deadlines */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Section D: Recent Projects Table (2 cols) */}
          <div className="lg:col-span-2">
            <Card className="h-full flex flex-col">
              <CardHeader>
                <div>
                  <CardTitle>Recent Municipal Projects</CardTitle>
                  <CardDescription>
                    Latest active infrastructure works in the municipal registry
                  </CardDescription>
                </div>
                <Link
                  href="/projects"
                  className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                >
                  View All ({data.summary.totalProjects})
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </CardHeader>

              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-border">
                    <tr>
                      <th className="py-2.5 px-3">Project</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Progress</th>
                      <th className="py-2.5 px-3">Budget</th>
                      <th className="py-2.5 px-3">Deadline</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {data.recentProjects.map((project) => (
                      <tr
                        key={project._id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3 px-3">
                          <Link
                            href={`/projects/${project._id}`}
                            className="font-medium text-slate-900 hover:text-primary transition-colors block line-clamp-1"
                          >
                            {project.name}
                          </Link>
                          <span className="text-[11px] text-slate-500 block truncate">
                            {project.location}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <StatusBadge status={project.status} />
                        </td>
                        <td className="py-3 px-3 min-w-[120px]">
                          <ProgressBar
                            value={project.completionPercentage}
                            expectedValue={project.health?.expectedProgress}
                            size="sm"
                            isAtRisk={project.health?.isAtRisk}
                            isOverdue={project.health?.isOverdue}
                          />
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="font-semibold text-slate-800">
                            {formatCurrency(project.allocatedBudget)}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-slate-600">
                          {formatDate(project.deadline)}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <Link
                            href={`/projects/${project._id}`}
                            className="text-primary hover:underline font-medium"
                          >
                            Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Section E: Upcoming Deadlines (1 col) */}
          <div>
            <Card className="h-full">
              <CardHeader>
                <div>
                  <CardTitle>Upcoming Milestones</CardTitle>
                  <CardDescription>
                    Projects approaching deadline in the next 30-45 days
                  </CardDescription>
                </div>
                <Calendar className="w-4 h-4 text-slate-400" />
              </CardHeader>

              <div className="space-y-3">
                {data.upcomingDeadlines.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No urgent upcoming deadlines.
                  </p>
                ) : (
                  data.upcomingDeadlines.map((p) => {
                    const remaining = p.health?.remainingDays || 0;
                    const isUrgent = remaining <= 14;

                    return (
                      <div
                        key={p._id}
                        className="p-3 rounded-lg border border-border bg-slate-50/50 hover:bg-slate-100/50 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <Link
                            href={`/projects/${p._id}`}
                            className="text-xs font-semibold text-slate-900 hover:text-primary transition-colors line-clamp-1"
                          >
                            {p.name}
                          </Link>
                          <HealthBadge healthStatus={p.health?.healthStatus} />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                          <span>Target: {formatDate(p.deadline)}</span>
                          <span
                            className={`font-semibold ${remaining < 0 ? "text-rose-600" : isUrgent ? "text-amber-600" : "text-slate-700"}`}
                          >
                            {remaining < 0
                              ? `${Math.abs(remaining)} days overdue`
                              : `${remaining} days left`}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Section F & G: Critical Alerts & Recent Progress Updates */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Section F: Critical Alerts */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <div>
                  <CardTitle>Critical Alerts &amp; Interventions</CardTitle>
                  <CardDescription>
                    Active bottlenecks requiring municipal engineering resolution
                  </CardDescription>
                </div>
              </div>
              <Link
                href="/alerts"
                className="text-xs font-medium text-primary hover:underline"
              >
                View Alerts
              </Link>
            </CardHeader>

            <div className="space-y-3">
              {data.criticalAlerts.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No active critical alerts recorded.
                </p>
              ) : (
                data.criticalAlerts.map((alert: AlertItem) => (
                  <div
                    key={alert._id}
                    className="p-3 rounded-lg border border-rose-200 bg-rose-50/40"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-xs text-rose-800">
                        {alert.title}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200">
                        {alert.severity}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      {alert.message}
                    </p>
                    {alert.projectId && (
                      <div className="mt-2 text-[10px] text-slate-500 font-medium">
                        Linked Project:{" "}
                        <Link
                          href={`/projects/${alert.projectId._id}`}
                          className="text-primary hover:underline"
                        >
                          {alert.projectId.name}
                        </Link>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Section G: Recent Progress Updates */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-600" />
                <div>
                  <CardTitle>Recent Field Telemetry</CardTitle>
                  <CardDescription>
                    Latest progress and inspection reports submitted from site
                  </CardDescription>
                </div>
              </div>
              <Link
                href="/progress"
                className="text-xs font-medium text-primary hover:underline"
              >
                Inspection Feed
              </Link>
            </CardHeader>

            <div className="space-y-3">
              {data.recentProgressUpdates.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No field progress reports submitted yet.
                </p>
              ) : (
                data.recentProgressUpdates.map((update: ProgressUpdateItem) => (
                  <div
                    key={update._id}
                    className="p-3 rounded-lg border border-border bg-slate-50/50"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-xs text-slate-900">
                        {update.projectId?.name || "Project Update"}
                      </span>
                      <span className="text-xs font-bold text-primary">
                        {update.percentage}% Completed
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {update.notes}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                      <span>Submitted by: {update.submittedBy?.name || "Field Inspector"}</span>
                      <span>{formatDate(update.recordedAt)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Verified Ward Boundary Import Modal */}
      <GeoJsonImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportSuccess={() => fetchDashboard()}
        currentUser={currentUser}
      />
    </DashboardShell>
  );
}
