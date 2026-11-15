"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  ArrowUpDown,
  Calendar,
  Building2,
  Trash2,
  Edit3,
  ExternalLink,
  AlertCircle,
  MapPin,
  Table as TableIcon,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { StatusBadge, HealthBadge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonTableRows, LoadingSpinner } from "@/components/ui/LoadingState";
import { DashboardMap } from "@/components/gis/DashboardMap";
import { GeoJsonImportModal } from "@/components/gis/GeoJsonImportModal";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from "@/lib/validations/project";
import { ProjectItem, UserSession } from "@/types";

function ProjectsTableContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasPrevPage: false,
    hasNextPage: false,
  });
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters state
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "ALL");
  const [category, setCategory] = useState(searchParams.get("category") || "ALL");
  const [sortBy, setSortBy] = useState(searchParams.get("sortBy") || "deadline");
  const [sortOrder, setSortOrder] = useState(searchParams.get("sortOrder") || "asc");
  const [page, setPage] = useState(parseInt(searchParams.get("page") || "1", 10));
  const [viewMode, setViewMode] = useState<"table" | "map">("table");
  const [showImportModal, setShowImportModal] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const meRes = await fetch("/api/auth/me");
      if (meRes.ok) {
        const me = await meRes.json();
        setCurrentUser(me.user);
      }

      const query = new URLSearchParams({
        search,
        status,
        category,
        sortBy,
        sortOrder,
        page: page.toString(),
        limit: "10",
      });

      const res = await fetch(`/api/projects?${query.toString()}`);
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        throw new Error("Failed to load projects");
      }

      const data = await res.json();
      setProjects(data.projects || []);
      setPagination(data.pagination);
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [search, status, category, sortBy, sortOrder, page, router]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchProjects();
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/projects/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.error || "Failed to delete project");
        return;
      }

      setDeleteTarget(null);
      fetchProjects();
    } catch (err) {
      console.error(err);
      alert("Error occurred while deleting project");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <DashboardShell
      pageTitle="Municipal Projects Registry"
      breadcrumbs={[{ label: "Projects" }]}
      currentUser={currentUser}
    >
      <div className="space-y-5">
        {/* Top Header / Action Area */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Project Management &amp; Tracking
            </h2>
            <p className="text-xs text-slate-500">
              Complete oversight of civil infrastructure, municipal assets, and vendor execution
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-all ${
                  viewMode === "table"
                    ? "bg-surface text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>Table View</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-all ${
                  viewMode === "map"
                    ? "bg-surface text-primary shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>GIS Map View</span>
              </button>
            </div>

            {currentUser && currentUser.role !== "FIELD_STAFF" && (
              <Link href="/projects/new">
                <Button variant="primary" size="md">
                  <Plus className="w-4 h-4 mr-1.5" />
                  Register New Project
                </Button>
              </Link>
            )}
          </div>
        </div>

        {viewMode === "map" ? (
          <DashboardMap
            currentUser={currentUser}
            onOpenImportModal={() => setShowImportModal(true)}
          />
        ) : (
          <>
            {/* Filters and Search Bar */}
            <Card className="p-4 bg-surface">
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
          >
            {/* Search Input */}
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by project name, location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* Status Filter */}
            <div>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="ALL">All Statuses</option>
                {PROJECT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Filter */}
            <div>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="ALL">All Categories</option>
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Order Selector */}
            <div className="flex gap-2">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="flex-1 bg-slate-50 border border-border rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="deadline">Deadline</option>
                <option value="startDate">Start Date</option>
                <option value="name">Project Name</option>
                <option value="allocatedBudget">Budget</option>
                <option value="completionPercentage">Progress</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                }
                className="p-2 border border-border rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600"
                title={`Sort ${sortOrder === "asc" ? "Ascending" : "Descending"}`}
              >
                <ArrowUpDown className="w-4 h-4" />
              </button>
            </div>
          </form>
        </Card>

        {/* Content Table or Empty State */}
        {loading ? (
          <Card className="p-6">
            <SkeletonTableRows rows={8} />
          </Card>
        ) : error ? (
          <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-700">
            <p className="font-semibold text-sm mb-2">{error}</p>
            <Button onClick={fetchProjects} variant="secondary" size="sm">
              Retry
            </Button>
          </div>
        ) : projects.length === 0 ? (
          <EmptyState
            title="No Matching Projects Found"
            description={
              search || status !== "ALL" || category !== "ALL"
                ? "No municipal projects matched your filter criteria. Try adjusting your search term or clearing filters."
                : "No municipal projects are currently registered. Create your first project to get started."
            }
            actionLabel={
              search || status !== "ALL" || category !== "ALL"
                ? "Clear All Filters"
                : "Register New Project"
            }
            onAction={() => {
              if (search || status !== "ALL" || category !== "ALL") {
                setSearch("");
                setStatus("ALL");
                setCategory("ALL");
                setPage(1);
              } else {
                router.push("/projects/new");
              }
            }}
          />
        ) : (
          <Card className="overflow-hidden p-0 border border-border">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-border">
                  <tr>
                    <th className="py-3 px-4">Project Details</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Status &amp; Health</th>
                    <th className="py-3 px-4 min-w-[150px]">Progress (Actual vs Target)</th>
                    <th className="py-3 px-4">Budget (Spent / Allocated)</th>
                    <th className="py-3 px-4">Timeline</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {projects.map((project) => {
                    const health = project.health;
                    return (
                      <tr
                        key={project._id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        {/* Project Name and Location */}
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="flex items-start gap-1.5 flex-wrap">
                            {project.isDemo && (
                              <span className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 tracking-wider">
                                DEMO
                              </span>
                            )}
                            {project.projectCode && (
                              <span className="shrink-0 text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                {project.projectCode}
                              </span>
                            )}
                            <Link
                              href={`/projects/${project._id}`}
                              className="font-semibold text-slate-900 hover:text-primary transition-colors line-clamp-1"
                            >
                              {project.name}
                            </Link>
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                            {project.location}
                          </p>
                          {project.assignedVendor && (
                            <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">{project.assignedVendor.name}</span>
                            </p>
                          )}
                        </td>

                        {/* Category */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="text-slate-700 font-medium">
                            {project.category.replace(/_/g, " ")}
                          </span>
                        </td>

                        {/* Status & Health Badges */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1 items-start">
                            <StatusBadge status={project.status} />
                            {health && health.healthStatus !== "ON_TRACK" && (
                              <HealthBadge healthStatus={health.healthStatus} />
                            )}
                          </div>
                        </td>

                        {/* Progress */}
                        <td className="py-3.5 px-4">
                          <ProgressBar
                            value={project.completionPercentage}
                            expectedValue={health?.expectedProgress}
                            size="sm"
                            isAtRisk={health?.isAtRisk}
                            isOverdue={health?.isOverdue}
                          />
                        </td>

                        {/* Budget */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-semibold text-slate-800">
                            {formatCurrency(project.allocatedBudget)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Spent: {formatCurrency(project.spentBudget || 0)} (
                            {health?.budgetUtilization}%)
                          </div>
                        </td>

                        {/* Timeline */}
                        <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                          <div className="flex items-center gap-1 text-[11px]">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>Due: {formatDate(project.deadline)}</span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {health?.remainingDays < 0
                              ? `${Math.abs(health.remainingDays)} days overdue`
                              : `${health?.remainingDays} days remaining`}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/projects/${project._id}`}
                              className="p-1.5 rounded text-slate-500 hover:text-primary hover:bg-slate-100 transition-colors"
                              title="View Project Details"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>

                            {currentUser && currentUser.role !== "FIELD_STAFF" && (
                              <Link
                                href={`/projects/${project._id}/edit`}
                                className="p-1.5 rounded text-slate-500 hover:text-primary hover:bg-slate-100 transition-colors"
                                title="Edit Project"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </Link>
                            )}

                            {currentUser && currentUser.role === "ADMIN" && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    id: project._id,
                                    name: project.name,
                                  })
                                }
                                className="p-1.5 rounded text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                title="Delete Project"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-4 border-t border-border bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-slate-500">
                Showing {projects.length} of {pagination.total} municipal records
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="text-slate-600 font-medium px-2">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </Card>
        )}
        </>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface rounded-2xl max-w-md w-full p-6 shadow-xl border border-border">
            <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-4">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Confirm Soft Deletion
            </h3>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Are you sure you want to remove{" "}
              <span className="font-semibold text-slate-900">
                &ldquo;{deleteTarget.name}&rdquo;
              </span>
              ? This project will be soft-deleted and removed from active monitoring reports.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleDeleteConfirm}
                isLoading={isDeleting}
              >
                Confirm Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Verified Ward Boundary Import Modal */}
      <GeoJsonImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportSuccess={() => fetchProjects()}
        currentUser={currentUser}
      />
    </DashboardShell>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<LoadingSpinner message="Loading municipal projects..." />}>
      <ProjectsTableContent />
    </Suspense>
  );
}
