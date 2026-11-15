"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Wrench,
  Plus,
  Search,
  Boxes,
  Calendar,
  Clock,
  CheckCircle2,
  IndianRupee,
  User,
  X,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SkeletonTableRows, LoadingSpinner } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency, formatDate } from "@/lib/utils";
import { MaintenanceItem, AssetItem, UserSession } from "@/types";

const MAINTENANCE_TYPES = ["PREVENTIVE", "CORRECTIVE", "EMERGENCY", "INSPECTION"];
const MAINTENANCE_STATUSES = ["SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

function MaintenanceContent() {
  const searchParams = useSearchParams();
  const initialAssetId = searchParams.get("assetId") || "ALL";

  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [logs, setLogs] = useState<MaintenanceItem[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedAsset, setSelectedAsset] = useState(initialAssetId);
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    assetId: initialAssetId !== "ALL" ? initialAssetId : "",
    type: "PREVENTIVE",
    description: "",
    scheduledDate: new Date().toISOString().split("T")[0],
    cost: "",
    status: "SCHEDULED",
    responsiblePerson: "",
  });

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (search) query.set("search", search);
      if (selectedAsset !== "ALL") query.set("assetId", selectedAsset);
      if (typeFilter !== "ALL") query.set("type", typeFilter);
      if (statusFilter !== "ALL") query.set("status", statusFilter);
      query.set("limit", "50");

      const [logsRes, assetsRes] = await Promise.all([
        fetch(`/api/maintenance?${query.toString()}`),
        fetch("/api/assets?limit=100"),
      ]);

      if (!logsRes.ok) throw new Error("Failed to load maintenance records");
      const logsData = await logsRes.json();
      if (logsData.success) {
        setLogs(logsData.maintenance || logsData.maintenanceLogs || []);
      }

      if (assetsRes.ok) {
        const assetsData = await assetsRes.json();
        if (assetsData.assets) {
          setAssets(assetsData.assets);
        }
      }
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Error fetching maintenance data");
    } finally {
      setLoading(false);
    }
  }, [search, selectedAsset, typeFilter, statusFilter]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleCompleteService = async (logId: string) => {
    try {
      const res = await fetch(`/api/maintenance/${logId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "COMPLETED",
          completedDate: new Date().toISOString(),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Failed to update service status");
        return;
      }

      fetchLogs();
    } catch (err) {
      console.error(err);
      alert("Error completing maintenance log");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.assetId) {
      setFormError("Please select a target equipment asset");
      return;
    }
    if (!formData.description.trim()) {
      setFormError("Service description is required");
      return;
    }
    if (!formData.scheduledDate) {
      setFormError("Scheduled service date is required");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        assetId: formData.assetId,
        type: formData.type,
        description: formData.description.trim(),
        scheduledDate: new Date(formData.scheduledDate).toISOString(),
        cost: formData.cost ? Number(formData.cost) : undefined,
        status: formData.status,
        responsiblePerson: formData.responsiblePerson.trim() || undefined,
      };

      const res = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to schedule maintenance");
        return;
      }

      setShowModal(false);
      setFormData({
        assetId: "",
        type: "PREVENTIVE",
        description: "",
        scheduledDate: new Date().toISOString().split("T")[0],
        cost: "",
        status: "SCHEDULED",
        responsiblePerson: "",
      });
      fetchLogs();
    } catch (err) {
      console.error(err);
      setFormError("Unexpected network error while saving maintenance record");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Metrics
  const totalLogs = logs.length;
  const inProgressOrScheduled = logs.filter(
    (l) => l.status === "SCHEDULED" || l.status === "IN_PROGRESS" || l.status === "PENDING"
  ).length;
  const completedLogs = logs.filter((l) => l.status === "COMPLETED").length;
  const totalExpenditure = logs.reduce((sum, l) => sum + (l.cost || 0), 0);

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "EMERGENCY":
        return <Badge variant="danger" dot>Emergency</Badge>;
      case "CORRECTIVE":
        return <Badge variant="warning" dot>Corrective</Badge>;
      case "INSPECTION":
        return <Badge variant="indigo" dot>Inspection</Badge>;
      default:
        return <Badge variant="primary" dot>Preventive</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return <Badge variant="success" dot>Completed</Badge>;
      case "IN_PROGRESS":
        return <Badge variant="primary" dot>In Progress</Badge>;
      case "CANCELLED":
        return <Badge variant="slate">Cancelled</Badge>;
      default:
        return <Badge variant="warning" dot>Scheduled</Badge>;
    }
  };

  return (
    <DashboardShell
      pageTitle="Preventive &amp; Emergency Maintenance"
      breadcrumbs={[{ label: "Maintenance" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Equipment Maintenance &amp; Servicing
            </h2>
            <p className="text-xs text-slate-500">
              Scheduled overhauls, preventive servicing logs, and emergency repair tracking for municipal plant &amp; machinery
            </p>
          </div>
          {currentUser && currentUser.role !== "FIELD_STAFF" && (
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                if (assets.length > 0 && !formData.assetId) {
                  setFormData((prev) => ({ ...prev, assetId: assets[0]._id }));
                }
                setShowModal(true);
              }}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Schedule Maintenance
            </Button>
          )}
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Total Logs
              </p>
              <p className="text-xl font-bold text-slate-900">{totalLogs}</p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Pending / Active
              </p>
              <p className="text-xl font-bold text-amber-700">{inProgressOrScheduled}</p>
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
              <p className="text-xl font-bold text-emerald-700">{completedLogs}</p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Total Service Cost
              </p>
              <p className="text-lg font-bold text-indigo-700">
                {formatCurrency(totalExpenditure)}
              </p>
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
                placeholder="Search descriptions, technicians..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* Asset Selector */}
            <div>
              <select
                value={selectedAsset}
                onChange={(e) => setSelectedAsset(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="ALL">All Equipment Assets</option>
                {assets.map((a) => (
                  <option key={a._id} value={a._id}>
                    [{a.assetTag}] {a.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Type Filter */}
            <div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="ALL">All Service Types</option>
                {MAINTENANCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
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
                {MAINTENANCE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {/* Maintenance Logs List */}
        {loading ? (
          <Card className="p-6">
            <SkeletonTableRows rows={6} />
          </Card>
        ) : error ? (
          <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-700">
            <p className="font-semibold text-sm mb-2">{error}</p>
            <Button onClick={fetchLogs} variant="secondary" size="sm">
              Retry
            </Button>
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            title="No Maintenance Records Found"
            description={
              search || selectedAsset !== "ALL" || typeFilter !== "ALL" || statusFilter !== "ALL"
                ? "No service logs match your filter criteria."
                : "No maintenance schedules recorded yet. Click 'Schedule Maintenance' to log an overhaul."
            }
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch("");
              setSelectedAsset("ALL");
              setTypeFilter("ALL");
              setStatusFilter("ALL");
            }}
          />
        ) : (
          <div className="space-y-3">
            {logs.map((log) => {
              const asset = typeof log.assetId === "object" ? log.assetId : null;
              const isPending = log.status !== "COMPLETED" && log.status !== "CANCELLED";

              return (
                <Card
                  key={log._id}
                  className={`p-4 transition-all hover:border-slate-300 ${
                    log.type === "EMERGENCY"
                      ? "border-l-4 border-l-rose-500 bg-rose-50/15"
                      : log.status === "COMPLETED"
                      ? "border-l-4 border-l-emerald-500"
                      : "border-l-4 border-l-amber-500"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    {/* Left: Asset info & Description */}
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {getTypeBadge(log.type)}
                        {getStatusBadge(log.status)}
                        {asset && (
                          <Link
                            href={`/assets`}
                            className="text-xs font-semibold text-slate-800 hover:text-primary flex items-center gap-1"
                          >
                            <Boxes className="w-3.5 h-3.5 text-slate-400" />
                            <span className="font-mono text-primary font-bold">
                              [{asset.assetTag}]
                            </span>
                            <span className="truncate">{asset.name}</span>
                          </Link>
                        )}
                      </div>

                      <h4 className="font-semibold text-xs sm:text-sm text-slate-900">
                        {log.description}
                      </h4>

                      <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap pt-1">
                        <span className="flex items-center gap-1 text-[11px]">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          Scheduled: {formatDate(log.scheduledDate)}
                        </span>
                        {log.completedDate && (
                          <span className="flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Completed: {formatDate(log.completedDate)}
                          </span>
                        )}
                        {log.responsiblePerson && (
                          <span className="flex items-center gap-1 text-[11px] text-slate-700">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            Engineer: {log.responsiblePerson}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right: Cost & Quick Actions */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-medium block">
                          Service Expenditure
                        </span>
                        <span className="text-base font-bold text-slate-900">
                          {log.cost ? formatCurrency(log.cost) : "Under Assessment"}
                        </span>
                      </div>

                      {isPending && (
                        <button
                          type="button"
                          onClick={() => handleCompleteService(log._id)}
                          className="px-3 py-1 text-xs font-semibold rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Done
                        </button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Schedule Maintenance Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <Card className="w-full max-w-lg bg-surface shadow-2xl relative my-8">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-base text-slate-900">
                  Schedule Equipment Servicing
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

              {/* Target Asset */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Municipal Asset <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={formData.assetId}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, assetId: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Select Equipment</option>
                  {assets.map((a) => (
                    <option key={a._id} value={a._id}>
                      [{a.assetTag}] {a.name} ({a.category.replace(/_/g, " ")})
                    </option>
                  ))}
                </select>
              </div>

              {/* Type & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Service Protocol
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, type: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    {MAINTENANCE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Service Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, status: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    {MAINTENANCE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Service Description &amp; Scope <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. 500-hour hydraulic oil change, filter replacement and telemetry calibration..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {/* Scheduled Date & Cost */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Scheduled Service Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.scheduledDate}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, scheduledDate: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Estimated Cost (₹ INR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 35000"
                    value={formData.cost}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, cost: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Responsible Engineer / Vendor */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Responsible Engineer / Service Center
                </label>
                <input
                  type="text"
                  placeholder="e.g. VMC Mechanical Division / BEML Service Team"
                  value={formData.responsiblePerson}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, responsiblePerson: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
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
                  {isSubmitting ? "Scheduling..." : "Save Maintenance Log"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}

export default function MaintenancePage() {
  return (
    <Suspense fallback={<LoadingSpinner message="Loading maintenance dashboard..." />}>
      <MaintenanceContent />
    </Suspense>
  );
}
