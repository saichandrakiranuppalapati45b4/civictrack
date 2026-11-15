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
    return (
      <DashboardShell pageTitle="Executive Dashboard" currentUser={currentUser}>
        <div className="max-w-2xl mx-auto py-12">
          <EmptyState
            title="No Municipal Projects Registered"
            description="The municipal database currently contains no project records. Register your first infrastructure project to begin tracking budgets, milestones, and vendor progress."
            actionLabel="Register First Municipal Project"
            onAction={() => router.push("/projects/new")}
          />
        </div>
      </DashboardShell>
    );
  }

  const { summary } = data;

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
