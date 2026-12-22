"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  Building2,
  Phone,
  Mail,
  Award,
  Search,
  IndianRupee,
  Briefcase,
  Plus,
  X,
  FileBadge2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency } from "@/lib/utils";
import { VENDOR_CATEGORIES, VENDOR_STATUSES } from "@/lib/validations/vendor";
import { UserSession, VendorSummary } from "@/types";

const OTHER_CATEGORY_VALUE = "__OTHER__";

interface VendorFormState {
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  licenseNumber: string;
  category: string;
  customCategory: string;
  rating: string;
  status: (typeof VENDOR_STATUSES)[number];
}

const INITIAL_FORM_STATE: VendorFormState = {
  name: "",
  contactPerson: "",
  email: "",
  phone: "",
  licenseNumber: "",
  category: VENDOR_CATEGORIES[0],
  customCategory: "",
  rating: "5.0",
  status: "ACTIVE",
};

function getVendorStatusBadge(status: VendorSummary["status"]) {
  switch (status) {
    case "ACTIVE":
      return (
        <Badge variant="success" dot>
          Active Licensed
        </Badge>
      );
    case "INACTIVE":
      return (
        <Badge variant="slate" dot>
          Inactive
        </Badge>
      );
    case "SUSPENDED":
      return (
        <Badge variant="danger" dot>
          Suspended
        </Badge>
      );
    default:
      return <Badge variant="default">{status}</Badge>;
  }
}

export default function VendorsPage() {
  const [vendors, setVendors] = useState<VendorSummary[]>([]);
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  // Create Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState<VendorFormState>(INITIAL_FORM_STATE);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canManageVendors =
    currentUser?.role === "ADMIN" || currentUser?.role === "OFFICIAL";

  const fetchVendors = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/vendors?includeInactive=true");
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load contractors and vendors");
      }
      setVendors(data.vendors || []);
    } catch (err: unknown) {
      console.error("Failed to fetch vendors:", err);
      setLoadError(
        err instanceof Error
          ? err.message
          : "Failed to load contractors and vendors"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);

    fetchVendors();
  }, [fetchVendors]);

  useEffect(() => {
    if (!showAddModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        setShowAddModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showAddModal, isSubmitting]);

  const openAddModal = () => {
    setFormData(INITIAL_FORM_STATE);
    setFormError(null);
    setSuccessMessage(null);
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    if (isSubmitting) return;
    setShowAddModal(false);
    setFormError(null);
  };

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const resolvedCategory =
      formData.category === OTHER_CATEGORY_VALUE
        ? formData.customCategory.trim()
        : formData.category.trim();

    if (!formData.name.trim()) {
      setFormError("Firm or contractor name is required");
      return;
    }
    if (!formData.contactPerson.trim()) {
      setFormError("Contact person is required");
      return;
    }
    if (!formData.email.trim()) {
      setFormError("Email address is required");
      return;
    }
    if (!formData.phone.trim()) {
      setFormError("Phone number is required");
      return;
    }
    if (!formData.licenseNumber.trim()) {
      setFormError("License number is required");
      return;
    }
    if (!resolvedCategory) {
      setFormError("Please select or enter a category");
      return;
    }

    const parsedRating = Number(formData.rating);
    if (Number.isNaN(parsedRating) || parsedRating < 0 || parsedRating > 5) {
      setFormError("Performance rating must be between 0.0 and 5.0");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/vendors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          contactPerson: formData.contactPerson.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          licenseNumber: formData.licenseNumber.trim(),
          category: resolvedCategory,
          rating: parsedRating,
          status: formData.status,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to register contractor or vendor");
        return;
      }

      setShowAddModal(false);
      setFormData(INITIAL_FORM_STATE);
      setSuccessMessage(`Registered "${data.vendor.name}" successfully.`);
      await fetchVendors();
    } catch (err: unknown) {
      console.error("Error creating vendor:", err);
      setFormError(
        err instanceof Error
          ? err.message
          : "Network error while registering contractor"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    vendors.forEach((v) => {
      if (v.category) set.add(v.category);
    });
    return Array.from(set);
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      const q = search.toLowerCase();
      const matchSearch =
        q === "" ||
        v.name.toLowerCase().includes(q) ||
        v.contactPerson.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        (v.licenseNumber && v.licenseNumber.toLowerCase().includes(q));

      const matchCategory =
        selectedCategory === "ALL" || v.category === selectedCategory;

      return matchSearch && matchCategory;
    });
  }, [vendors, search, selectedCategory]);

  // Aggregate Metrics
  const totalVendors = vendors.length;
  const activeContracts = vendors.reduce(
    (sum, v) => sum + (v.assignedProjectsCount || 0),
    0
  );
  const totalPortfolioValue = vendors.reduce(
    (sum, v) => sum + (v.totalContractValue || 0),
    0
  );
  const avgRating =
    totalVendors > 0
      ? (
          vendors.reduce((sum, v) => sum + (v.rating || 0), 0) / totalVendors
        ).toFixed(1)
      : "5.0";

  const hasActiveFilters = search !== "" || selectedCategory !== "ALL";

  return (
    <DashboardShell
      pageTitle="Contractors & Vendors Registry"
      breadcrumbs={[{ label: "Vendors" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Pre-Qualified Municipal Contractors &amp; Vendors
            </h2>
            <p className="text-xs text-slate-500">
              Contractor compliance, performance ratings, active project commitments, and service capabilities
            </p>
          </div>
          {canManageVendors && (
            <Button
              type="button"
              onClick={openAddModal}
              className="shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Contractor / Vendor
            </Button>
          )}
        </div>

        {/* Success / Error Banners */}
        {successMessage && (
          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMessage(null)}
              aria-label="Dismiss notification"
              className="text-emerald-600 hover:text-emerald-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loadError && (
          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{loadError}</span>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={fetchVendors}
            >
              Retry
            </Button>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Qualified Firms
              </p>
              <p className="text-xl font-bold text-slate-900">{totalVendors}</p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Active Contracts
              </p>
              <p className="text-xl font-bold text-emerald-700">{activeContracts}</p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Portfolio Value
              </p>
              <p className="text-lg font-bold text-indigo-700">
                {formatCurrency(totalPortfolioValue)}
              </p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Average Rating
              </p>
              <p className="text-xl font-bold text-amber-700">{avgRating} / 5.0</p>
            </div>
          </Card>
        </div>

        {/* Filter Bar */}
        <Card className="p-4 bg-surface">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search contractors and vendors"
                placeholder="Search contractor name, category, contact person, license..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div>
              <select
                aria-label="Filter by category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {/* Vendors Grid */}
        {loading ? (
          <LoadingSpinner message="Loading municipal vendor records..." />
        ) : filteredVendors.length === 0 ? (
          <EmptyState
            title="No Contractors Found"
            description={
              hasActiveFilters
                ? "No registered contractors match your search or category filter."
                : "No municipal contractors registered in database."
            }
            actionLabel={
              hasActiveFilters
                ? "Reset Filters"
                : canManageVendors
                  ? "Add Contractor / Vendor"
                  : undefined
            }
            onAction={
              hasActiveFilters
                ? () => {
                    setSearch("");
                    setSelectedCategory("ALL");
                  }
                : canManageVendors
                  ? openAddModal
                  : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredVendors.map((v) => (
              <Card key={v._id} className="p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    {getVendorStatusBadge(v.status)}
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 mb-1">
                    {v.name}
                  </h3>
                  <p className="text-xs text-slate-500 mb-3">{v.category}</p>

                  {/* Contract Engagement Details */}
                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-slate-50 border border-border/80 mb-3 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-medium">
                        Active Projects
                      </span>
                      <span className="font-bold text-slate-800">
                        {v.assignedProjectsCount ? `${v.assignedProjectsCount} Assigned` : "Available"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-medium">
                        Contract Value
                      </span>
                      <span className="font-bold text-slate-900">
                        {v.totalContractValue ? formatCurrency(v.totalContractValue) : "—"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 border-t border-border/60 pt-3">
                    <p className="flex items-center gap-2">
                      <span className="text-slate-400 text-[11px]">Contact:</span>
                      <span className="font-medium text-slate-800">{v.contactPerson}</span>
                    </p>
                    <p className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{v.email}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{v.phone}</span>
                    </p>
                    <p className="flex items-center gap-2 truncate">
                      <FileBadge2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate font-mono text-[11px]">{v.licenseNumber}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Performance Rating</span>
                  <span className="font-bold text-slate-900 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    {v.rating} / 5.0
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add Contractor / Vendor Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-vendor-modal-title"
        >
          <div className="bg-surface border border-border rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div>
                <h3
                  id="add-vendor-modal-title"
                  className="text-base font-bold text-slate-900"
                >
                  Add Contractor / Vendor
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Register a pre-qualified municipal contractor or vendor firm
                </p>
              </div>
              <button
                type="button"
                onClick={closeAddModal}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateVendor} className="p-5 space-y-4">
              {formError && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="vendor-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Firm / Contractor Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="vendor-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g., Andhra Civil Infra Pvt Ltd"
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="vendor-contact"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Contact Person <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="vendor-contact"
                    type="text"
                    required
                    value={formData.contactPerson}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        contactPerson: e.target.value,
                      }))
                    }
                    placeholder="e.g., Ravi Kumar"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="vendor-license"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    License Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="vendor-license"
                    type="text"
                    required
                    value={formData.licenseNumber}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        licenseNumber: e.target.value,
                      }))
                    }
                    placeholder="e.g., VMC-LIC-2026-001"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="vendor-email"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="vendor-email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="e.g., contact@firm.com"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="vendor-phone"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="vendor-phone"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    placeholder="e.g., +91 98765 43210"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="vendor-category"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Category / Specialization <span className="text-rose-500">*</span>
                </label>
                <select
                  id="vendor-category"
                  value={formData.category}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  {VENDOR_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value={OTHER_CATEGORY_VALUE}>Other (specify)</option>
                </select>
              </div>

              {formData.category === OTHER_CATEGORY_VALUE && (
                <div>
                  <label
                    htmlFor="vendor-custom-category"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Custom Category <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="vendor-custom-category"
                    type="text"
                    required
                    value={formData.customCategory}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        customCategory: e.target.value,
                      }))
                    }
                    placeholder="Enter specialization category"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="vendor-rating"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Performance Rating (0.0 – 5.0)
                  </label>
                  <input
                    id="vendor-rating"
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={formData.rating}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, rating: e.target.value }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="vendor-status"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Status
                  </label>
                  <select
                    id="vendor-status"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        status: e.target.value as VendorFormState["status"],
                      }))
                    }
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                    <option value="SUSPENDED">Suspended</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={closeAddModal}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" isLoading={isSubmitting}>
                  Register Contractor
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
