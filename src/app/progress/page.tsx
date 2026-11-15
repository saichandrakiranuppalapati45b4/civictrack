"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Activity,
  Plus,
  Search,
  FolderKanban,
  User,
  Calendar,
  AlertTriangle,
  TrendingUp,
  ArrowUpRight,
  X,
  Camera,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SkeletonTableRows } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { FileUploadDropzone, QueuedUploadFile } from "@/components/ui/FileUploadDropzone";
import { AttachmentGallery } from "@/components/ui/AttachmentGallery";
import { uploadQueuedAttachments } from "@/lib/storage/uploadClient";
import { formatDate } from "@/lib/utils";
import { ProgressUpdateItem, UserSession, ProjectItem } from "@/types";

export default function ProgressMonitoringPage() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [updates, setUpdates] = useState<ProgressUpdateItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState("ALL");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStatusMessage, setUploadStatusMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [queuedFiles, setQueuedFiles] = useState<QueuedUploadFile[]>([]);

  const [formData, setFormData] = useState({
    projectId: "",
    newPercentage: 50,
    workCompleted: "",
    issues: "",
    notes: "",
  });

  const fetchProgressData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (search) query.set("search", search);
      if (selectedProject !== "ALL") query.set("projectId", selectedProject);
      query.set("limit", "50");

      const [progRes, projRes] = await Promise.all([
        fetch(`/api/progress?${query.toString()}`),
        fetch("/api/projects?limit=50"),
      ]);

      if (!progRes.ok) throw new Error("Failed to load progress telemetry");
      const progData = await progRes.json();
      if (progData.success) {
        setUpdates(progData.updates || []);
      }

      if (projRes.ok) {
        const projData = await projRes.json();
        if (projData.projects) {
          setProjects(projData.projects);
        }
      }
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Error fetching progress telemetry");
    } finally {
      setLoading(false);
    }
  }, [search, selectedProject]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetchProgressData();
  }, [fetchProgressData]);

  const handleOpenModal = (defaultProjectId?: string, currentPct?: number) => {
    const projId = defaultProjectId || (projects.length > 0 ? projects[0]._id : "");
    const targetProject = projects.find((p) => p._id === projId);
    setFormData({
      projectId: projId,
      newPercentage: currentPct !== undefined ? currentPct : targetProject?.completionPercentage || 50,
      workCompleted: "",
      issues: "",
      notes: "",
    });
    setQueuedFiles([]);
    setFormError(null);
    setUploadStatusMessage(null);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setUploadStatusMessage(null);

    if (!formData.projectId) {
      setFormError("Please select a project");
      return;
    }
    if (formData.newPercentage < 0 || formData.newPercentage > 100) {
      setFormError("Percentage must be between 0 and 100");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        projectId: formData.projectId,
        percentage: Number(formData.newPercentage),
        newPercentage: Number(formData.newPercentage),
        workCompleted: formData.workCompleted.trim() || undefined,
        issues: formData.issues.trim() || undefined,
        notes: formData.notes.trim() || undefined,
      };

      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to log progress observation");
        setIsSubmitting(false);
        return;
      }

      // If field evidence attachments are queued, upload them to S3 and associate with this update
      if (queuedFiles.length > 0 && data.update?._id) {
        setUploadStatusMessage("Uploading field evidence to cloud storage...");
        const uploadResult = await uploadQueuedAttachments({
          files: queuedFiles,
          recordType: "PROGRESS_UPDATE",
          recordId: data.update._id,
          projectId: formData.projectId,
          category: "SITE_PHOTO",
          caption: formData.workCompleted ? formData.workCompleted.slice(0, 120) : undefined,
          onProgress: (fileId, progress) => {
            setQueuedFiles((prev) =>
              prev.map((f) => (f.id === fileId ? { ...f, progress } : f))
            );
          },
          onStatusChange: (fileId, status, err) => {
            setQueuedFiles((prev) =>
              prev.map((f) => (f.id === fileId ? { ...f, status, error: err } : f))
            );
          },
        });

        if (uploadResult.failed > 0) {
          setFormError(
            `Observation saved, but ${uploadResult.failed} attachment(s) could not be uploaded: ${uploadResult.errors.join("; ")}`
          );
          fetchProgressData();
          setIsSubmitting(false);
          return;
        }
      }

      setQueuedFiles([]);
      setShowModal(false);
      fetchProgressData();
    } catch (err) {
      console.error(err);
      setFormError("Unexpected network error while logging progress observation");
    } finally {
      setIsSubmitting(false);
      setUploadStatusMessage(null);
    }
  };

  // Filtered projects
  const filteredProjects = selectedProject === "ALL"
    ? projects
    : projects.filter((p) => p._id === selectedProject);

  return (
    <DashboardShell
      pageTitle="Progress Monitoring &amp; Telemetry"
      breadcrumbs={[{ label: "Progress Monitoring" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Field Progress Monitoring &amp; Telemetry
            </h2>
            <p className="text-xs text-slate-500">
              Real-time civil telemetry, milestone audit records, and field verification feeds
            </p>
          </div>
          {currentUser && (
            <Button
              variant="primary"
              size="md"
              onClick={() => handleOpenModal()}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Log Progress Observation
            </Button>
          )}
        </div>

        {/* Project Health & Progress Cards */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Active Capital Projects Status
            </h3>
            <span className="text-xs text-slate-500 font-medium">
              {filteredProjects.length} Monitored Schemes
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.map((project) => {
              const delta = project.health
                ? project.completionPercentage - project.health.expectedProgress
                : 0;

              return (
                <Card
                  key={project._id}
                  className="p-4 flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        {project.projectCode && (
                          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 inline-block mb-1">
                            {project.projectCode}
                          </span>
                        )}
                        <h4 className="font-bold text-xs text-slate-900 line-clamp-1">
                          {project.name}
                        </h4>
                        <p className="text-[11px] text-slate-500 line-clamp-1">
                          {project.location}
                        </p>
                      </div>
                      <StatusBadge status={project.status} />
                    </div>

                    {/* Progress with expected comparison */}
                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-700">
                          Actual: {project.completionPercentage}%
                        </span>
                        {project.health && (
                          <span className="text-slate-500">
                            Target: {project.health.expectedProgress}%
                          </span>
                        )}
                      </div>
                      <ProgressBar
                        value={project.completionPercentage}
                        expectedValue={project.health?.expectedProgress}
                      />
                      {project.health && (
                        <div className="flex items-center justify-between text-[10px] pt-0.5">
                          <span
                            className={
                              delta >= 0
                                ? "text-emerald-600 font-medium"
                                : "text-rose-600 font-medium"
                            }
                          >
                            {delta >= 0 ? `+${delta}% on track` : `${delta}% delay`}
                          </span>
                          <span className="text-slate-400">
                            {project.category.replace(/_/g, " ")}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-border/70 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenModal(project._id, project.completionPercentage)
                      }
                      className="text-primary hover:underline text-[11px] font-semibold"
                    >
                      + Update %
                    </button>
                    <Link
                      href={`/projects/${project._id}`}
                      className="text-slate-600 hover:text-slate-900 flex items-center gap-1 text-[11px]"
                    >
                      Inspect <ArrowUpRight className="w-3 h-3" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Filter Bar */}
        <Card className="p-4 bg-surface">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search telemetry observations, issues, notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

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
          </div>
        </Card>

        {/* Telemetry Observation Feed */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              Field Observation Audit Stream
            </h3>
            <span className="text-xs text-slate-500 font-medium">
              {updates.length} Verified Entries
            </span>
          </div>

          {loading ? (
            <Card className="p-6">
              <SkeletonTableRows rows={6} />
            </Card>
          ) : error ? (
            <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-700">
              <p className="font-semibold text-sm mb-2">{error}</p>
              <Button onClick={fetchProgressData} variant="secondary" size="sm">
                Retry
              </Button>
            </div>
          ) : updates.length === 0 ? (
            <EmptyState
              title="No Progress Observations Found"
              description={
                search || selectedProject !== "ALL"
                  ? "No field observations matched your filter criteria."
                  : "No progress updates recorded yet. Click 'Log Progress Observation' to record field verification data."
              }
              actionLabel="Reset Filters"
              onAction={() => {
                setSearch("");
                setSelectedProject("ALL");
              }}
            />
          ) : (
            <div className="space-y-3">
              {updates.map((update) => {
                const project = typeof update.projectId === "object" ? update.projectId : null;
                const submitter = typeof update.submittedBy === "object" ? update.submittedBy : null;
                const prevPct = update.previousPercentage ?? 0;
                const newPct = update.newPercentage ?? update.percentage ?? 0;
                const delta = newPct - prevPct;

                return (
                  <Card
                    key={update._id}
                    className={`p-4 transition-all hover:border-slate-300 ${
                      update.issues
                        ? "border-l-4 border-l-rose-500 bg-rose-50/10"
                        : "border-l-4 border-l-emerald-500"
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      {/* Left: Project and Work Details */}
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {project && (
                            <Link
                              href={`/projects/${project._id}`}
                              className="font-bold text-xs text-slate-900 hover:text-primary flex items-center gap-1.5"
                            >
                              <FolderKanban className="w-3.5 h-3.5 text-slate-400" />
                              {project.projectCode && (
                                <span className="font-mono text-slate-700 bg-slate-100 px-1 py-0.5 rounded text-[10px]">
                                  {project.projectCode}
                                </span>
                              )}
                              <span>{project.name}</span>
                            </Link>
                          )}
                          <span className="text-slate-400">&bull;</span>
                          <span className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            {formatDate(update.createdAt)}
                          </span>
                        </div>

                        {/* Work Completed */}
                        {update.workCompleted && (
                          <div className="text-xs text-slate-700 font-medium">
                            {update.workCompleted}
                          </div>
                        )}

                        {/* General Notes */}
                        {update.notes && (
                          <p className="text-xs text-slate-500">
                            {update.notes}
                          </p>
                        )}

                        {/* Issues / Blockers Flag */}
                        {update.issues && (
                          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200/80 text-rose-800 text-xs flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-semibold block">Field Blocker / Constraint:</span>
                              <span>{update.issues}</span>
                            </div>
                          </div>
                        )}

                        {/* Submitter */}
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-1">
                          <User className="w-3 h-3 text-slate-400" />
                          <span>
                            Verified by: <strong className="text-slate-600">{submitter?.name || "Official Inspector"}</strong> ({submitter?.role || "Staff"})
                          </span>
                        </div>
                      </div>

                      {/* Right: Percentage Badge & Progression */}
                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 block uppercase font-medium">
                              Recorded Milestone
                            </span>
                            <div className="flex items-center gap-1.5 font-bold text-slate-900 text-sm">
                              {update.previousPercentage !== undefined && (
                                <span className="text-slate-400 text-xs line-through">
                                  {prevPct}%
                                </span>
                              )}
                              <span className="text-emerald-700 text-base">{newPct}%</span>
                            </div>
                          </div>
                        </div>

                        {delta > 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                            +{delta}% Progress
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Field Evidence Gallery if attachments exist */}
                    {update.attachments && update.attachments.length > 0 && (
                      <div className="pt-3 mt-3 border-t border-slate-100">
                        <div className="flex items-center gap-1.5 mb-2">
                          <Camera className="w-3.5 h-3.5 text-primary" />
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            Field Evidence &amp; Visual Audit ({update.attachments.length})
                          </span>
                        </div>
                        <AttachmentGallery
                          attachments={update.attachments}
                          currentUser={currentUser}
                          onAttachmentDeleted={() => fetchProgressData()}
                        />
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Observation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <Card className="w-full max-w-2xl bg-surface shadow-2xl relative my-8">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-base text-slate-900">
                  Log Field Progress Observation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {formError}
                </div>
              )}

              {uploadStatusMessage && (
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-primary text-xs flex items-center gap-2">
                  <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />
                  <span>{uploadStatusMessage}</span>
                </div>
              )}

              {/* Project Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Project <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={formData.projectId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    const p = projects.find((prj) => prj._id === pid);
                    setFormData((prev) => ({
                      ...prev,
                      projectId: pid,
                      newPercentage: p?.completionPercentage || 50,
                    }));
                  }}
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

              {/* Completion Percentage Slider */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>New Completion Percentage:</span>
                  <span className="text-primary font-bold text-sm">
                    {formData.newPercentage}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={formData.newPercentage}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      newPercentage: parseInt(e.target.value, 10),
                    }))
                  }
                  className="w-full accent-primary"
                />
              </div>

              {/* Work Completed */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Work Completed Since Last Audit
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Completed laying 1.2 km of DI potable pipeline along Bandar Road..."
                  value={formData.workCompleted}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, workCompleted: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {/* Issues / Blockers */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Issues, Deviations or Site Constraints
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Subsurface utility conflict with electrical duct; awaiting VMC nod..."
                  value={formData.issues}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, issues: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {/* Field Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  General Verification Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Inspector observations, weather factors, contractor workforce presence..."
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {/* Field Inspection Evidence Dropzone */}
              <div className="pt-2 border-t border-border">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-primary" />
                  Field Evidence Attachments (Site Photos &amp; Short Videos)
                </label>
                <FileUploadDropzone
                  queuedFiles={queuedFiles}
                  setQueuedFiles={setQueuedFiles}
                  maxFiles={6}
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowModal(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Submitting..." : "Submit Observation"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
