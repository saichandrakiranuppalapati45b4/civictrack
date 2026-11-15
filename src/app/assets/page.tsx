"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Boxes,
  Plus,
  Search,
  Wrench,
  FolderKanban,
  MapPin,
  CheckCircle2,
  IndianRupee,
  X,
  Camera,
  AlertTriangle,
  UploadCloud,
  Loader2,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SkeletonTableRows } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { FileUploadDropzone, QueuedUploadFile } from "@/components/ui/FileUploadDropzone";
import { AttachmentGallery } from "@/components/ui/AttachmentGallery";
import { uploadQueuedAttachments } from "@/lib/storage/uploadClient";
import { formatCurrency, formatDate } from "@/lib/utils";
import { AssetItem, UserSession, ProjectItem, AttachmentItem, AttachmentCategory } from "@/types";

const ASSET_CATEGORIES = [
  "HEAVY_MACHINERY",
  "VEHICLE",
  "ELECTRICAL",
  "WATER_INFRASTRUCTURE",
  "IT_EQUIPMENT",
  "SAFETY_EQUIPMENT",
  "CIVIL_INFRASTRUCTURE",
];

const ASSET_STATUSES = ["OPERATIONAL", "MAINTENANCE", "REPAIR", "RETIRED"];

export default function AssetsPage() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Register Modal
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Asset Evidence & Condition Modal State
  const [selectedAssetForEvidence, setSelectedAssetForEvidence] = useState<AssetItem | null>(null);
  const [assetAttachments, setAssetAttachments] = useState<AttachmentItem[]>([]);
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const [evidenceQueuedFiles, setEvidenceQueuedFiles] = useState<QueuedUploadFile[]>([]);
  const [evidenceCategory, setEvidenceCategory] = useState<AttachmentCategory>("EQUIPMENT_CONDITION");
  const [evidenceCaption, setEvidenceCaption] = useState("");
  const [isUploadingEvidence, setIsUploadingEvidence] = useState(false);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [evidenceSuccess, setEvidenceSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    assetTag: "",
    category: "HEAVY_MACHINERY",
    serialNumber: "",
    purchaseDate: "",
    purchasePrice: "",
    location: "",
    status: "OPERATIONAL",
    projectId: "",
  });

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (search) query.set("search", search);
      if (categoryFilter !== "ALL") query.set("category", categoryFilter);
      if (statusFilter !== "ALL") query.set("status", statusFilter);
      query.set("limit", "50");

      const res = await fetch(`/api/assets?${query.toString()}`);
      if (!res.ok) throw new Error("Failed to load municipal assets");
      const data = await res.json();
      if (data.success) {
        setAssets(data.assets || []);
      }
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Error fetching assets");
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, statusFilter]);

  const fetchAssetAttachments = useCallback(async (assetId: string) => {
    setLoadingAttachments(true);
    try {
      const res = await fetch(`/api/attachments?recordType=ASSET&recordId=${assetId}`);
      if (!res.ok) throw new Error("Failed to load asset evidence");
      const data = await res.json();
      if (data.success) {
        setAssetAttachments(data.attachments || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAttachments(false);
    }
  }, []);

  const handleOpenEvidenceModal = (asset: AssetItem) => {
    setSelectedAssetForEvidence(asset);
    setAssetAttachments([]);
    setEvidenceQueuedFiles([]);
    setEvidenceCategory("EQUIPMENT_CONDITION");
    setEvidenceCaption("");
    setEvidenceError(null);
    setEvidenceSuccess(null);
    fetchAssetAttachments(asset._id);
  };

  const handleUploadAssetEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetForEvidence) return;
    if (evidenceQueuedFiles.length === 0) {
      setEvidenceError("Please select at least one photograph or short inspection video");
      return;
    }

    setIsUploadingEvidence(true);
    setEvidenceError(null);
    setEvidenceSuccess(null);

    try {
      const linkedProjId =
        typeof selectedAssetForEvidence.projectId === "object" && selectedAssetForEvidence.projectId
          ? selectedAssetForEvidence.projectId._id
          : undefined;

      const uploadResult = await uploadQueuedAttachments({
        files: evidenceQueuedFiles,
        recordType: "ASSET",
        recordId: selectedAssetForEvidence._id,
        projectId: linkedProjId,
        category: evidenceCategory,
        caption: evidenceCaption.trim() || undefined,
        onProgress: (fileId, progress) => {
          setEvidenceQueuedFiles((prev) =>
            prev.map((f) => (f.id === fileId ? { ...f, progress } : f))
          );
        },
        onStatusChange: (fileId, status, err) => {
          setEvidenceQueuedFiles((prev) =>
            prev.map((f) => (f.id === fileId ? { ...f, status, error: err } : f))
          );
        },
      });

      if (uploadResult.failed > 0) {
        setEvidenceError(
          `${uploadResult.failed} file(s) failed to upload: ${uploadResult.errors.join("; ")}`
        );
      } else {
        setEvidenceSuccess(
          `Successfully uploaded ${uploadResult.successful} evidence file(s)`
        );
        setEvidenceQueuedFiles([]);
        setEvidenceCaption("");
      }

      fetchAssetAttachments(selectedAssetForEvidence._id);
      fetchAssets();
    } catch (err: unknown) {
      console.error(err);
      setEvidenceError(err instanceof Error ? err.message : "Error uploading evidence");
    } finally {
      setIsUploadingEvidence(false);
    }
  };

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
  }, []);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.name.trim()) {
      setFormError("Asset name is required");
      return;
    }
    if (!formData.assetTag.trim()) {
      setFormError("Asset tag code is required (e.g. VMC-EQP-01)");
      return;
    }
    if (!formData.location.trim()) {
      setFormError("Physical location is required");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        assetTag: formData.assetTag.trim().toUpperCase(),
        category: formData.category,
        serialNumber: formData.serialNumber.trim() || undefined,
        purchaseDate: formData.purchaseDate ? new Date(formData.purchaseDate).toISOString() : undefined,
        purchasePrice: formData.purchasePrice ? Number(formData.purchasePrice) : undefined,
        location: formData.location.trim(),
        status: formData.status,
        projectId: formData.projectId || undefined,
      };

      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to register asset");
        return;
      }

      setShowModal(false);
      setFormData({
        name: "",
        assetTag: "",
        category: "HEAVY_MACHINERY",
        serialNumber: "",
        purchaseDate: "",
        purchasePrice: "",
        location: "",
        status: "OPERATIONAL",
        projectId: "",
      });
      fetchAssets();
    } catch (err) {
      console.error(err);
      setFormError("Unexpected network error while registering asset");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Metrics
  const totalAssets = assets.length;
  const operationalCount = assets.filter((a) => a.status === "OPERATIONAL").length;
  const repairOrMaintCount = assets.filter(
    (a) => a.status === "MAINTENANCE" || a.status === "REPAIR" || a.status === "NEEDS_REPAIR"
  ).length;
  const totalValuation = assets.reduce(
    (sum, a) => sum + (a.purchasePrice || a.value || 0),
    0
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "OPERATIONAL":
        return <Badge variant="success" dot>Operational</Badge>;
      case "MAINTENANCE":
        return <Badge variant="warning" dot>Maintenance</Badge>;
      case "REPAIR":
        return <Badge variant="danger" dot>Needs Repair</Badge>;
      case "RETIRED":
        return <Badge variant="slate">Retired</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <DashboardShell
      pageTitle="Municipal Assets &amp; Heavy Equipment"
      breadcrumbs={[{ label: "Assets" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Municipal Assets &amp; Civil Equipment
            </h2>
            <p className="text-xs text-slate-500">
              Civil machinery, IoT telemetry sensors, pump assemblies, and capital infrastructure assets
            </p>
          </div>
          {currentUser && currentUser.role !== "FIELD_STAFF" && (
            <Button
              variant="primary"
              size="md"
              onClick={() => setShowModal(true)}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Register Asset
            </Button>
          )}
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Total Assets
              </p>
              <p className="text-xl font-bold text-slate-900">{totalAssets}</p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Operational
              </p>
              <p className="text-xl font-bold text-emerald-700">{operationalCount}</p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                In Service / Repair
              </p>
              <p className="text-xl font-bold text-amber-700">{repairOrMaintCount}</p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Total Valuation
              </p>
              <p className="text-lg font-bold text-indigo-700">
                {formatCurrency(totalValuation)}
              </p>
            </div>
          </Card>
        </div>

        {/* Filters */}
        <Card className="p-4 bg-surface">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search asset tag, name, location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="ALL">All Categories</option>
                {ASSET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="ALL">All Statuses</option>
                {ASSET_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {/* Table View */}
        {loading ? (
          <Card className="p-6">
            <SkeletonTableRows rows={6} />
          </Card>
        ) : error ? (
          <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-700">
            <p className="font-semibold text-sm mb-2">{error}</p>
            <Button onClick={fetchAssets} variant="secondary" size="sm">
              Retry
            </Button>
          </div>
        ) : assets.length === 0 ? (
          <EmptyState
            title="No Municipal Assets Found"
            description={
              search || categoryFilter !== "ALL" || statusFilter !== "ALL"
                ? "No equipment matched your filter criteria."
                : "No municipal assets registered yet. Click 'Register Asset' to record equipment."
            }
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch("");
              setCategoryFilter("ALL");
              setStatusFilter("ALL");
            }}
          />
        ) : (
          <Card className="overflow-hidden p-0 border border-border">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-border">
                  <tr>
                    <th className="py-3 px-4">Asset Tag &amp; Name</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Assigned Scheme</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Valuation</th>
                    <th className="py-3 px-4">Servicing History</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {assets.map((asset) => {
                    const project = typeof asset.projectId === "object" ? asset.projectId : null;
                    return (
                      <tr
                        key={asset._id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        {/* Asset Tag & Name */}
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-primary border border-blue-200">
                              {asset.assetTag}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {asset.name}
                            </span>
                          </div>
                          {asset.serialNumber && (
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              S/N: {asset.serialNumber}
                            </p>
                          )}
                        </td>

                        {/* Category */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="text-slate-700 font-medium">
                            {asset.category.replace(/_/g, " ")}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {getStatusBadge(asset.status)}
                        </td>

                        {/* Linked Project */}
                        <td className="py-3.5 px-4 max-w-[200px]">
                          {project ? (
                            <Link
                              href={`/projects/${project._id}`}
                              className="text-primary hover:underline font-medium text-xs flex items-center gap-1 truncate"
                            >
                              <FolderKanban className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">{project.name}</span>
                            </Link>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Unassigned / Pool</span>
                          )}
                        </td>

                        {/* Location */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="flex items-center gap-1 text-slate-600">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {asset.location}
                          </span>
                        </td>

                        {/* Valuation */}
                        <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-900">
                          {asset.purchasePrice || asset.value
                            ? formatCurrency(asset.purchasePrice || asset.value)
                            : "—"}
                        </td>

                        {/* Maintenance History */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="text-[11px] space-y-0.5">
                            <span className="text-slate-700 font-medium">
                              {asset.maintenanceCount || 0} service logs
                            </span>
                            {(asset.lastServicedDate || asset.lastMaintenanceDate) && (
                              <p className="text-[10px] text-slate-400">
                                Last: {formatDate(asset.lastServicedDate || asset.lastMaintenanceDate || "")}
                              </p>
                            )}
                          </div>
                        </td>

                        {/* Action */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEvidenceModal(asset)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-primary bg-slate-100 hover:bg-blue-50 px-2.5 py-1 rounded-md transition-colors border border-slate-200"
                              title="View or upload condition photos and damage reports"
                            >
                              <Camera className="w-3 h-3 text-slate-500" />
                              <span>Evidence</span>
                              {Boolean(asset.attachmentCount && asset.attachmentCount > 0) && (
                                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-primary/10 text-primary font-bold">
                                  {asset.attachmentCount}
                                </span>
                              )}
                            </button>
                            <Link
                              href={`/maintenance?assetId=${asset._id}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-md transition-colors"
                            >
                              <Wrench className="w-3 h-3" />
                              Service Log
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      {/* Register Asset Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <Card className="w-full max-w-lg bg-surface shadow-2xl relative my-8">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div className="flex items-center gap-2">
                <Boxes className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-base text-slate-900">
                  Register Municipal Asset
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

              {/* Name & Asset Tag */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asset Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Caterpillar Excavator 320D"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asset Tag Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. VMC-EQP-01"
                    value={formData.assetTag}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, assetTag: e.target.value.toUpperCase() }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Category & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    {ASSET_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Operational Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, status: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    {ASSET_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Location & Serial */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Physical Location <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. VMC Central Workshop, Bhavanipuram"
                    value={formData.location}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, location: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Serial Number / Chassis
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CAT-320D-AP-88421"
                    value={formData.serialNumber}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, serialNumber: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Purchase Date & Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Procurement Date
                  </label>
                  <input
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, purchaseDate: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Procurement Cost (₹ INR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 4500000"
                    value={formData.purchasePrice}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, purchasePrice: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Assigned Project */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assign to Municipal Project (Optional)
                </label>
                <select
                  value={formData.projectId}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, projectId: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Unassigned (Central Equipment Pool)</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.projectCode ? `[${p.projectCode}] ` : ""}{p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Registering..." : "Register Asset"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Asset Evidence & Inspection Modal */}
      {selectedAssetForEvidence && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <Card className="w-full max-w-3xl bg-surface shadow-2xl relative my-8 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-border bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-blue-100 text-primary flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-blue-50 text-primary border border-blue-200">
                      {selectedAssetForEvidence.assetTag}
                    </span>
                    <h3 className="font-bold text-base text-slate-900">
                      {selectedAssetForEvidence.name}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedAssetForEvidence.location} &bull; {selectedAssetForEvidence.category.replace(/_/g, " ")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAssetForEvidence(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-6 overflow-y-auto flex-1">
              {/* Evidence Feedback */}
              {evidenceError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{evidenceError}</span>
                </div>
              )}
              {evidenceSuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{evidenceSuccess}</span>
                </div>
              )}

              {/* Existing Condition Photos & History */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <span>Inspection Evidence &amp; Condition Photos</span>
                    <span className="text-slate-400 font-normal">({assetAttachments.length})</span>
                  </h4>
                  {loadingAttachments && (
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Loading records...
                    </span>
                  )}
                </div>

                {assetAttachments.length === 0 && !loadingAttachments ? (
                  <div className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-center text-xs text-slate-500">
                    No condition photographs or inspection media logged for this asset yet.
                  </div>
                ) : (
                  <AttachmentGallery
                    attachments={assetAttachments}
                    currentUser={currentUser}
                    onAttachmentDeleted={() => {
                      fetchAssetAttachments(selectedAssetForEvidence._id);
                      fetchAssets();
                    }}
                  />
                )}
              </div>

              {/* Upload New Condition Evidence Section */}
              {currentUser && (
                <form onSubmit={handleUploadAssetEvidence} className="p-4 rounded-xl border border-border bg-slate-50/60 space-y-3.5">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <UploadCloud className="w-4 h-4 text-primary" />
                    Record New Condition Evidence / Damage Documentation
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Evidence Category <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={evidenceCategory}
                        onChange={(e) => setEvidenceCategory(e.target.value as AttachmentCategory)}
                        className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      >
                        <option value="EQUIPMENT_CONDITION">Equipment Condition Photo</option>
                        <option value="DAMAGE_REPORT">Damage Documentation Report</option>
                        <option value="MAINTENANCE_RECORD">Maintenance Evidence Photo</option>
                        <option value="SITE_PHOTO">General Site Deployment Photo</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Caption / Condition Description
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Hydraulic arm hose check / cracked seal"
                        value={evidenceCaption}
                        onChange={(e) => setEvidenceCaption(e.target.value)}
                        className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Supporting Photographs &amp; Short Videos
                    </label>
                    <FileUploadDropzone
                      queuedFiles={evidenceQueuedFiles}
                      setQueuedFiles={setEvidenceQueuedFiles}
                      maxFiles={4}
                      disabled={isUploadingEvidence}
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={isUploadingEvidence || evidenceQueuedFiles.length === 0}
                    >
                      {isUploadingEvidence ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          Uploading Evidence...
                        </>
                      ) : (
                        <>
                          <UploadCloud className="w-3.5 h-3.5 mr-1.5" />
                          Upload to S3
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
