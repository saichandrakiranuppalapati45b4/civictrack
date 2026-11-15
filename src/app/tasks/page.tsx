"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  CheckSquare,
  Plus,
  Search,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FolderKanban,
  User,
  X,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SkeletonTableRows } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/utils";
import { TaskItem, UserSession, ProjectItem } from "@/types";

interface Official {
  _id: string;
  name: string;
  email: string;
  role: string;
  department?: string;
}

export default function TasksPage() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [officials, setOfficials] = useState<Official[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    projectId: "",
    title: "",
    description: "",
    priority: "MEDIUM",
    status: "PENDING",
    assignedTo: "",
    startDate: "",
    dueDate: "",
    completionPercentage: 0,
  });

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (search) query.set("search", search);
      if (selectedProject !== "ALL") query.set("projectId", selectedProject);
      if (statusFilter !== "ALL") query.set("status", statusFilter);
      if (priorityFilter !== "ALL") query.set("priority", priorityFilter);
      query.set("limit", "50");

      const res = await fetch(`/api/tasks?${query.toString()}`);
      if (!res.ok) throw new Error("Failed to load work packages & tasks");
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks || []);
      }
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Error fetching tasks");
    } finally {
      setLoading(false);
    }
  }, [search, selectedProject, statusFilter, priorityFilter]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);

    fetch("/api/projects?limit=100")
      .then((r) => r.json())
      .then((d) => {
        if (d.projects) setProjects(d.projects);
      })
      .catch(console.error);

    fetch("/api/officials?all=true")
      .then((r) => r.json())
      .then((d) => {
        if (d.officials) setOfficials(d.officials);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleUpdateStatus = async (
    taskId: string,
    newStatus: string,
    completionPercentage?: number
  ) => {
    try {
      const payload: { status: string; completionPercentage?: number } = {
        status: newStatus,
      };
      if (newStatus === "COMPLETED") {
        payload.completionPercentage = 100;
      } else if (completionPercentage !== undefined) {
        payload.completionPercentage = completionPercentage;
      }

      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Failed to update task");
        return;
      }

      fetchTasks();
    } catch (err) {
      console.error(err);
      alert("Error updating task status");
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.projectId) {
      setFormError("Please select a target project");
      return;
    }
    if (!formData.title.trim()) {
      setFormError("Task title is required");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        projectId: formData.projectId,
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        priority: formData.priority,
        status: formData.status,
        assignedTo: formData.assignedTo || undefined,
        startDate: formData.startDate ? new Date(formData.startDate).toISOString() : undefined,
        dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : undefined,
        completionPercentage: Number(formData.completionPercentage) || 0,
      };

      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to create task");
        return;
      }

      setShowCreateModal(false);
      setFormData({
        projectId: "",
        title: "",
        description: "",
        priority: "MEDIUM",
        status: "PENDING",
        assignedTo: "",
        startDate: "",
        dueDate: "",
        completionPercentage: 0,
      });
      fetchTasks();
    } catch (err) {
      console.error(err);
      setFormError("An unexpected error occurred while saving task");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Metrics
  const totalCount = tasks.length;
  const inProgressCount = tasks.filter((t) => t.status === "IN_PROGRESS").length;
  const completedCount = tasks.filter((t) => t.status === "COMPLETED").length;
  const blockedCount = tasks.filter((t) => t.status === "BLOCKED").length;

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "CRITICAL":
        return <Badge variant="danger" dot>Critical</Badge>;
      case "HIGH":
        return <Badge variant="warning" dot>High</Badge>;
      case "MEDIUM":
        return <Badge variant="primary" dot>Medium</Badge>;
      default:
        return <Badge variant="slate">Low</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return <Badge variant="success" dot>Completed</Badge>;
      case "IN_PROGRESS":
        return <Badge variant="primary" dot>In Progress</Badge>;
      case "BLOCKED":
        return <Badge variant="danger" dot>Blocked</Badge>;
      default:
        return <Badge variant="slate" dot>Pending</Badge>;
    }
  };

  return (
    <DashboardShell
      pageTitle="Work Packages &amp; Milestone Tasks"
      breadcrumbs={[{ label: "Tasks" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Work Packages &amp; Milestone Execution
            </h2>
            <p className="text-xs text-slate-500">
              Granular task coordination, contractor work packages, and milestone completion across municipal projects
            </p>
          </div>
          {currentUser && currentUser.role !== "FIELD_STAFF" && (
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                if (projects.length > 0 && !formData.projectId) {
                  setFormData((prev) => ({ ...prev, projectId: projects[0]._id }));
                }
                setShowCreateModal(true);
              }}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              New Work Package
            </Button>
          )}
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Total Tasks
              </p>
              <p className="text-xl font-bold text-slate-900">{totalCount}</p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                In Progress
              </p>
              <p className="text-xl font-bold text-indigo-700">{inProgressCount}</p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Completed
              </p>
              <p className="text-xl font-bold text-emerald-700">{completedCount}</p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Blocked / Critical
              </p>
              <p className="text-xl font-bold text-rose-700">{blockedCount}</p>
            </div>
          </Card>
        </div>

        {/* Filter Bar */}
        <Card className="p-4 bg-surface">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search tasks, descriptions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* Project Filter */}
            <div>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="ALL">All Projects</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.projectCode ? `[${p.projectCode}] ` : ""}{p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="BLOCKED">Blocked</option>
              </select>
            </div>

            {/* Priority Filter */}
            <div>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="ALL">All Priorities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Tasks List */}
        {loading ? (
          <Card className="p-6">
            <SkeletonTableRows rows={6} />
          </Card>
        ) : error ? (
          <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-700">
            <p className="font-semibold text-sm mb-2">{error}</p>
            <Button onClick={fetchTasks} variant="secondary" size="sm">
              Retry
            </Button>
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            title="No Work Packages Found"
            description={
              search || selectedProject !== "ALL" || statusFilter !== "ALL" || priorityFilter !== "ALL"
                ? "No tasks match your active filter criteria. Adjust your search or clear filters."
                : "No work packages have been defined yet. Create your first milestone task to track progress."
            }
            actionLabel="Clear Filters"
            onAction={() => {
              setSearch("");
              setSelectedProject("ALL");
              setStatusFilter("ALL");
              setPriorityFilter("ALL");
            }}
          />
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => {
              const project = typeof task.projectId === "object" ? task.projectId : null;
              const assignee = typeof task.assignedTo === "object" ? task.assignedTo : null;
              const isOverdue =
                task.dueDate &&
                new Date(task.dueDate).getTime() < Date.now() &&
                task.status !== "COMPLETED";

              return (
                <Card
                  key={task._id}
                  className={`p-4 transition-all hover:border-slate-300 ${
                    task.status === "BLOCKED"
                      ? "border-l-4 border-l-rose-500 bg-rose-50/20"
                      : task.status === "COMPLETED"
                      ? "border-l-4 border-l-emerald-500"
                      : "border-l-4 border-l-blue-500"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Left: Task Info */}
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {getPriorityBadge(task.priority)}
                        {getStatusBadge(task.status)}
                        {isOverdue && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200">
                            Overdue
                          </span>
                        )}
                        {project && (
                          <Link
                            href={`/projects/${project._id}`}
                            className="text-[11px] font-medium text-slate-600 hover:text-primary flex items-center gap-1"
                          >
                            <FolderKanban className="w-3.5 h-3.5 text-slate-400" />
                            {project.projectCode ? (
                              <span className="font-mono text-slate-700 font-semibold">
                                [{project.projectCode}]
                              </span>
                            ) : null}
                            <span className="truncate max-w-[200px]">{project.name}</span>
                          </Link>
                        )}
                      </div>

                      <h3 className="font-bold text-sm text-slate-900 tracking-tight">
                        {task.title}
                      </h3>

                      {task.description && (
                        <p className="text-xs text-slate-500 line-clamp-2">
                          {task.description}
                        </p>
                      )}

                      <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap pt-1">
                        {task.startDate && (
                          <span className="flex items-center gap-1 text-[11px]">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            Starts: {formatDate(task.startDate)}
                          </span>
                        )}
                        {task.dueDate && (
                          <span className={`flex items-center gap-1 text-[11px] ${isOverdue ? "text-rose-600 font-semibold" : ""}`}>
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            Target Due: {formatDate(task.dueDate)}
                          </span>
                        )}
                        {assignee && (
                          <span className="flex items-center gap-1 text-[11px] text-slate-700">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            {assignee.name} {assignee.role ? `(${assignee.role})` : ""}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right: Progress & Quick Actions */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0 sm:min-w-[280px]">
                      {/* Progress Bar */}
                      <div className="flex-1 w-full sm:w-36">
                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 mb-1">
                          <span>Completion</span>
                          <span className="font-bold text-slate-900">
                            {task.completionPercentage || 0}%
                          </span>
                        </div>
                        <ProgressBar value={task.completionPercentage || 0} />
                      </div>

                      {/* Quick State Toggle Buttons */}
                      <div className="flex items-center gap-1.5 self-end sm:self-center">
                        {task.status !== "IN_PROGRESS" && task.status !== "COMPLETED" && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(task._id, "IN_PROGRESS", 25)}
                            className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors"
                          >
                            Start
                          </button>
                        )}
                        {task.status !== "COMPLETED" && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(task._id, "COMPLETED", 100)}
                            className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                          >
                            Complete
                          </button>
                        )}
                        {task.status !== "BLOCKED" && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(task._id, "BLOCKED")}
                            className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors"
                          >
                            Block
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Task Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <Card className="w-full max-w-lg bg-surface shadow-2xl relative my-8">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-base text-slate-900">
                  New Work Package / Milestone Task
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {formError}
                </div>
              )}

              {/* Project Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Parent Project <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={formData.projectId}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, projectId: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Select Project</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.projectCode ? `[${p.projectCode}] ` : ""}{p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Task Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sub-grade Compaction & Core Testing"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description &amp; Specifications
                </label>
                <textarea
                  rows={3}
                  placeholder="Execution parameters, engineering standards, or vendor directives..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {/* Priority & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, priority: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Initial Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, status: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="BLOCKED">Blocked</option>
                  </select>
                </div>
              </div>

              {/* Assigned To */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned Staff / Officer
                </label>
                <select
                  value={formData.assignedTo}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, assignedTo: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Unassigned</option>
                  {officials.map((off) => (
                    <option key={off._id} value={off._id}>
                      {off.name} ({off.role}) {off.department ? `- ${off.department}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* Start Date & Due Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, startDate: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Due Date
                  </label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, dueDate: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Initial Completion % */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Completion Progress: {formData.completionPercentage}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={formData.completionPercentage}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      completionPercentage: parseInt(e.target.value, 10),
                    }))
                  }
                  className="w-full accent-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Creating Task..." : "Create Work Package"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
