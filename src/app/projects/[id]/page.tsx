"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Edit3,
  Trash2,
  Building2,
  DollarSign,
  UserCheck,
  MapPin,
  Clock,
  AlertTriangle,
  FileCheck2,
  ListTodo,
  Plus,
  Camera,
  Crosshair,
  X,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge, HealthBadge, PriorityBadge, Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Button } from "@/components/ui/Button";
import { AttachmentGallery } from "@/components/ui/AttachmentGallery";
import { LocationCoordinatePicker } from "@/components/gis/LocationCoordinatePicker";
import { formatCoordinates } from "@/lib/gis/validation";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ProjectItem, UserSession, TaskItem, ProgressUpdateItem, AlertItem } from "@/types";

export default function ProjectDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [project, setProject] = useState<ProjectItem | null>(null);
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Soft delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Progress update modal state
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [newPercentage, setNewPercentage] = useState(0);
  const [newNotes, setNewNotes] = useState("");
  const [isSubmittingProgress, setIsSubmittingProgress] = useState(false);

  // Geographic coordinates edit modal
  const [showCoordinatesModal, setShowCoordinatesModal] = useState(false);

  const fetchProjectDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const meRes = await fetch("/api/auth/me");
      if (meRes.ok) {
        const me = await meRes.json();
        setCurrentUser(me.user);
      }

      const res = await fetch(`/api/projects/${id}`);
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (res.status === 404) {
          setError("Project not found or has been deleted");
          setLoading(false);
          return;
        }
        throw new Error("Failed to load project details");
      }

      const data = await res.json();
      setProject(data.project);
      setNewPercentage(data.project.completionPercentage);
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to retrieve project record");
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    if (id) fetchProjectDetails();
  }, [id, fetchProjectDetails]);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || "Failed to delete project");
        return;
      }
      router.push("/projects");
    } catch (e) {
      console.error(e);
      alert("Error deleting project");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingProgress(true);
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          completionPercentage: Number(newPercentage),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || "Failed to update project progress");
        return;
      }

      setShowProgressModal(false);
      fetchProjectDetails();
    } catch (e) {
      console.error(e);
      alert("Error submitting progress update");
    } finally {
      setIsSubmittingProgress(false);
    }
  };

  const handleSaveCoordinates = async (coords: {
    latitude: number;
    longitude: number;
    location?: string;
  }) => {
    const res = await fetch(`/api/projects/${id}/coordinates`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(coords),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Failed to update project coordinates");
    }

    fetchProjectDetails();
    setShowCoordinatesModal(false);
  };

  if (loading) {
    return (
      <DashboardShell pageTitle="Project Details" currentUser={currentUser}>
        <div className="space-y-6 animate-pulse">
          <div className="h-8 bg-slate-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 bg-slate-200 rounded-xl"></div>
            ))}
          </div>
          <div className="h-80 bg-slate-200 rounded-xl"></div>
        </div>
      </DashboardShell>
    );
  }

  if (error || !project) {
    return (
      <DashboardShell pageTitle="Project Not Found" currentUser={currentUser}>
        <div className="p-8 bg-rose-50 border border-rose-200 rounded-2xl text-center max-w-lg mx-auto my-12">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto mb-3" />
          <h3 className="font-bold text-base text-rose-900 mb-1">
            Project Record Unavailable
          </h3>
          <p className="text-xs text-rose-700 mb-6">{error || "Record missing"}</p>
          <Link href="/projects">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Return to Project Registry
            </Button>
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const health = project.health;

  return (
    <DashboardShell
      pageTitle={project.name}
      breadcrumbs={[
        { label: "Projects", href: "/projects" },
        { label: project.name },
      ]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
          <div className="space-y-1">
            <Link
              href="/projects"
              className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors mb-1"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back to Projects
            </Link>
            <div className="flex items-center gap-2 flex-wrap">
              {project.isDemo && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-700 tracking-wider">
                  DEMONSTRATION RECORD
                </span>
              )}
              {project.projectCode && (
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-300 tracking-wider">
                  {project.projectCode}
                </span>
              )}
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {project.name}
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {project.location}
              </span>
              <span>&bull;</span>
              <span className="font-medium text-slate-700">
                {project.category.replace(/_/g, " ")}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowProgressModal(true)}
            >
              <Plus className="w-4 h-4 mr-1" />
              Update Progress
            </Button>

            {currentUser && currentUser.role !== "FIELD_STAFF" && (
              <Link href={`/projects/${project._id}/edit`}>
                <Button variant="secondary" size="sm">
                  <Edit3 className="w-3.5 h-3.5 mr-1.5" />
                  Edit Project
                </Button>
              </Link>
            )}

            {currentUser && currentUser.role === "ADMIN" && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setShowDeleteModal(true)}
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                Delete
              </Button>
            )}
          </div>
        </div>

        {/* 4 Health Diagnostic Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Card 1: Actual Progress vs Expected */}
          <Card className="p-4 bg-surface">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                Progress Status
              </span>
              <HealthBadge healthStatus={health?.healthStatus} />
            </div>
            <div className="text-2xl font-bold text-slate-900">
              {project.completionPercentage}%
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Target benchmark: {health?.expectedProgress}%
            </div>
            <ProgressBar
              value={project.completionPercentage}
              expectedValue={health?.expectedProgress}
              size="sm"
              className="mt-2"
              isAtRisk={health?.isAtRisk}
              isOverdue={health?.isOverdue}
            />
          </Card>

          {/* Card 2: Timeline & Remaining Days */}
          <Card className="p-4 bg-surface">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                Target Deadline
              </span>
              <Clock className="w-4 h-4 text-slate-400" />
            </div>
            <div
              className={`text-2xl font-bold ${health?.remainingDays < 0 ? "text-rose-600" : "text-slate-900"}`}
            >
              {health?.remainingDays < 0
                ? `${Math.abs(health.remainingDays)}d Overdue`
                : `${health?.remainingDays}d Remaining`}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Deadline: {formatDate(project.deadline)}
            </p>
          </Card>

          {/* Card 3: Capital Budget Utilization */}
          <Card className="p-4 bg-surface">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                Allocated Budget
              </span>
              <DollarSign className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-xl font-bold text-slate-900 truncate">
              {formatCurrency(project.allocatedBudget)}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Disbursed: {formatCurrency(project.spentBudget || 0)} (
              {health?.budgetUtilization}%)
            </p>
          </Card>

          {/* Card 4: Official Status & Priority */}
          <Card className="p-4 bg-surface">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                Project State
              </span>
              <PriorityBadge priority={project.priority} />
            </div>
            <div className="mt-1">
              <StatusBadge status={project.status} />
            </div>
            <p className="text-[11px] text-slate-500 mt-2">
              Started: {formatDate(project.startDate)}
            </p>
          </Card>
        </div>

        {/* 2-Column Main Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column (2 cols): Scope + Tasks + Progress Updates */}
          <div className="lg:col-span-2 space-y-6">
            {/* Scope of Work */}
            <Card className="p-6">
              <CardTitle className="mb-2">Scope of Work &amp; Project Description</CardTitle>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {project.description}
              </p>
            </Card>

            {/* Linked Project Tasks */}
            <Card className="p-6">
              <CardHeader className="mb-4">
                <div className="flex items-center gap-2">
                  <ListTodo className="w-4 h-4 text-primary" />
                  <CardTitle>Milestone Tasks ({project.tasks?.length || 0})</CardTitle>
                </div>
              </CardHeader>

              {(!project.tasks || project.tasks.length === 0) ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No individual tasks logged for this project yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {project.tasks.map((task: TaskItem) => (
                    <div
                      key={task._id}
                      className="p-3 rounded-lg border border-border bg-slate-50/50 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-800 block">
                          {task.title}
                        </span>
                        {task.description && (
                          <span className="text-[11px] text-slate-500 block mt-0.5">
                            {task.description}
                          </span>
                        )}
                        {task.dueDate && (
                          <span className="text-[10px] text-slate-400 block mt-1">
                            Due: {formatDate(task.dueDate)}
                          </span>
                        )}
                      </div>
                      <Badge
                        variant={
                          task.status === "COMPLETED"
                            ? "success"
                            : task.status === "IN_PROGRESS"
                            ? "primary"
                            : "outline"
                        }
                      >
                        {task.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Progress History Telemetry Feed */}
            <Card className="p-6">
              <CardHeader className="mb-4">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-600" />
                  <CardTitle>Field Progress Updates</CardTitle>
                </div>
              </CardHeader>

              {(!project.progressUpdates || project.progressUpdates.length === 0) ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No field progress reports submitted yet.
                </p>
              ) : (
                <div className="relative border-l-2 border-slate-200 ml-3 pl-4 space-y-4">
                  {project.progressUpdates.map((update: ProgressUpdateItem) => (
                    <div key={update._id} className="relative">
                      <div className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-primary border-2 border-white"></div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900">
                          {update.percentage}% Milestone
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatDate(update.recordedAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {update.notes}
                      </p>
                      <span className="text-[10px] text-slate-400 block mt-1">
                        Logged by: {update.submittedBy?.name || "Official"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Field Evidence & Site Inspection Media */}
            {project.attachments && project.attachments.length > 0 && (
              <Card className="p-5">
                <CardHeader className="p-0 pb-3 mb-3 border-b border-border/60">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Camera className="w-4 h-4 text-primary" />
                      <CardTitle>Field Evidence &amp; Visual Telemetry ({project.attachments.length})</CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <AttachmentGallery
                  attachments={project.attachments}
                  currentUser={currentUser}
                  onAttachmentDeleted={() => fetchProjectDetails()}
                />
              </Card>
            )}
          </div>

          {/* Right Column (1 col): Contractor, Official & Alerts */}
          <div className="space-y-6">
            {/* Geographic Location & GIS Site Map */}
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Geographic Location &amp; GIS
                  </h4>
                </div>
                {currentUser && currentUser.role !== "FIELD_STAFF" && (
                  <button
                    type="button"
                    onClick={() => setShowCoordinatesModal(true)}
                    className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    {project.coordinates?.latitude ? "Edit GPS" : "Set GPS"}
                  </button>
                )}
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <span className="text-slate-400 text-[11px] block">Location Address</span>
                  <span className="font-semibold text-slate-900 block">
                    {project.location}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 text-[11px] block">GPS Coordinates</span>
                  <span className="font-mono text-slate-700 block font-medium">
                    {formatCoordinates(
                      project.coordinates?.latitude,
                      project.coordinates?.longitude
                    )}
                  </span>
                </div>

                {/* Map Preview if georeferenced */}
                {project.coordinates?.latitude && project.coordinates?.longitude ? (
                  <div className="pt-1">
                    <LocationCoordinatePicker
                      initialLatitude={project.coordinates.latitude}
                      initialLongitude={project.coordinates.longitude}
                      readOnly={true}
                    />
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-center text-xs text-slate-500 space-y-2">
                    <p>Scheme has not been georeferenced with GPS coordinates yet.</p>
                    {currentUser && currentUser.role !== "FIELD_STAFF" && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowCoordinatesModal(true)}
                        className="text-xs"
                      >
                        <MapPin className="w-3.5 h-3.5 mr-1" />
                        Georeference on Map
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </Card>

            {/* Assigned Contractor Card */}
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border/60">
                <Building2 className="w-4 h-4 text-slate-500" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Assigned Vendor
                </h4>
              </div>

              {project.assignedVendor ? (
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-slate-400 text-[11px] block">Company</span>
                    <span className="font-bold text-slate-900 block text-sm">
                      {project.assignedVendor.name}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">Contact Representative</span>
                    <span className="text-slate-700 font-medium">
                      {project.assignedVendor.contactPerson}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">Phone / Email</span>
                    <span className="text-slate-700">
                      {project.assignedVendor.phone} &bull; {project.assignedVendor.email}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">License &amp; Rating</span>
                    <span className="text-slate-700 font-medium">
                      Rating: {project.assignedVendor.rating} / 5.0
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-3 text-center">
                  No contractor officially assigned.
                </p>
              )}
            </Card>

            {/* Responsible Municipal Official */}
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border/60">
                <UserCheck className="w-4 h-4 text-slate-500" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Responsible Official
                </h4>
              </div>

              {project.responsibleOfficial ? (
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-slate-400 text-[11px] block">Officer Name</span>
                    <span className="font-bold text-slate-900 block text-sm">
                      {project.responsibleOfficial.name}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">Department</span>
                    <span className="text-slate-700 font-medium">
                      {project.responsibleOfficial.department || "Municipal Administration"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">Official Email</span>
                    <span className="text-slate-700 font-mono text-[11px]">
                      {project.responsibleOfficial.email}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-3 text-center">
                  No official assigned.
                </p>
              )}
            </Card>

            {/* Active Project Alerts */}
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border/60">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-rose-700">
                  Project Alerts ({project.alerts?.length || 0})
                </h4>
              </div>

              {(!project.alerts || project.alerts.length === 0) ? (
                <p className="text-xs text-slate-400 py-3 text-center">
                  No active bottlenecks or alerts reported.
                </p>
              ) : (
                <div className="space-y-3">
                  {project.alerts.map((al: AlertItem) => (
                    <div
                      key={al._id}
                      className="p-3 rounded-lg border border-rose-200 bg-rose-50/50 text-xs"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-rose-900">
                          {al.title}
                        </span>
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                          {al.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-700 leading-normal">
                        {al.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface rounded-2xl max-w-md w-full p-6 shadow-xl border border-border">
            <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-4">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Confirm Project Soft Deletion
            </h3>
            <p className="text-xs text-slate-600 mb-5 leading-relaxed">
              Are you sure you want to soft-delete{" "}
              <span className="font-semibold text-slate-900">&ldquo;{project.name}&rdquo;</span>?
              This record will be deactivated and excluded from active capital dashboards.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleDelete}
                isLoading={isDeleting}
              >
                Confirm Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Update Progress Modal */}
      {showProgressModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface rounded-2xl max-w-md w-full p-6 shadow-xl border border-border">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Log Field Progress
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Update project completion percentage and attach inspection notes.
            </p>

            <form onSubmit={handleUpdateProgress} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Completion Percentage: {newPercentage}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={newPercentage}
                  onChange={(e) => setNewPercentage(parseInt(e.target.value, 10))}
                  className="w-full accent-primary cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Inspection Notes &amp; Status
                </label>
                <textarea
                  rows={3}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="e.g. Concrete slab cured, foundation inspection approved..."
                  className="w-full bg-slate-50 border border-border rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowProgressModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSubmittingProgress}
                >
                  Save Progress
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Coordinate Edit Modal */}
      {showCoordinatesModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <Card className="w-full max-w-xl bg-surface shadow-2xl relative my-8 border border-border">
            <div className="flex items-center justify-between p-5 border-b border-border bg-slate-50/70">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-primary flex items-center justify-center">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    Georeference Municipal Scheme
                  </h3>
                  <p className="text-xs text-slate-500">
                    {project.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCoordinatesModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5">
              <LocationCoordinatePicker
                initialLatitude={project.coordinates?.latitude}
                initialLongitude={project.coordinates?.longitude}
                initialLocation={project.location}
                onSave={handleSaveCoordinates}
              />
            </div>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
