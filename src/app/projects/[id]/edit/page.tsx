"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Save,
  AlertCircle,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/ui/LoadingState";
import { LocationCoordinatePicker } from "@/components/gis/LocationCoordinatePicker";
import {
  updateProjectSchema,
  UpdateProjectInput,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  PROJECT_PRIORITIES,
} from "@/lib/validations/project";
import { OfficialSummary, UserSession, VendorSummary } from "@/types";

export default function EditProjectPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [vendors, setVendors] = useState<VendorSummary[]>([]);
  const [officials, setOfficials] = useState<OfficialSummary[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<UpdateProjectInput>({
    resolver: zodResolver(updateProjectSchema),
  });

  const watchedCoords = watch("coordinates");
  const watchedLocation = watch("location");

  useEffect(() => {
    // 1. Check session & role
    fetch("/api/auth/me")
      .then((res) => {
        if (!res.ok) throw new Error("Unauthorized");
        return res.json();
      })
      .then((data) => {
        setCurrentUser(data.user);
        if (data.user.role === "FIELD_STAFF") {
          alert("Field staff cannot edit project parameters.");
          router.push(`/projects/${id}`);
        }
      })
      .catch(() => router.push("/login"));

    // 2. Fetch options
    Promise.all([
      fetch("/api/vendors").then((r) => r.json()),
      fetch("/api/officials").then((r) => r.json()),
      fetch(`/api/projects/${id}`).then((r) => r.json()),
    ])
      .then(([vendorsData, officialsData, projectData]) => {
        if (vendorsData.vendors) setVendors(vendorsData.vendors);
        if (officialsData.officials) setOfficials(officialsData.officials);

        if (projectData.project) {
          const p = projectData.project;
          reset({
            name: p.name,
            description: p.description,
            category: p.category,
            location: p.location,
            coordinates: p.coordinates || { latitude: undefined, longitude: undefined },
            startDate: p.startDate ? new Date(p.startDate).toISOString().split("T")[0] : "",
            deadline: p.deadline ? new Date(p.deadline).toISOString().split("T")[0] : "",
            allocatedBudget: p.allocatedBudget,
            spentBudget: p.spentBudget || 0,
            assignedVendor: p.assignedVendor?._id || "",
            responsibleOfficial: p.responsibleOfficial?._id || "",
            status: p.status,
            completionPercentage: p.completionPercentage,
            priority: p.priority,
          });
        }
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        console.error(err);
        setServerError("Failed to load project parameters for editing.");
        setIsLoading(false);
      });
  }, [id, reset, router]);

  const onSubmit = async (values: UpdateProjectInput) => {
    setIsSubmitting(true);
    setServerError(null);

    try {
      const payload = {
        ...values,
        allocatedBudget: values.allocatedBudget !== undefined ? Number(values.allocatedBudget) : undefined,
        spentBudget: values.spentBudget !== undefined ? Number(values.spentBudget) : undefined,
        completionPercentage: values.completionPercentage !== undefined ? Number(values.completionPercentage) : undefined,
        assignedVendor: values.assignedVendor || undefined,
        responsibleOfficial: values.responsibleOfficial || undefined,
      };

      const res = await fetch(`/api/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setServerError(data.error || "Failed to update project.");
        setIsSubmitting(false);
        return;
      }

      router.push(`/projects/${id}`);
    } catch (err: unknown) {
      console.error(err);
      setServerError("Network error occurred during project update.");
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardShell pageTitle="Edit Project" currentUser={currentUser}>
        <LoadingSpinner message="Loading project record..." />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      pageTitle="Edit Municipal Project"
      breadcrumbs={[
        { label: "Projects", href: "/projects" },
        { label: "Project Details", href: `/projects/${id}` },
        { label: "Edit" },
      ]}
      currentUser={currentUser}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href={`/projects/${id}`}
            className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Cancel and Return to Details
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          <CardHeader className="mb-6">
            <div>
              <CardTitle className="text-lg">
                Edit Municipal Project Parameters
              </CardTitle>
              <CardDescription>
                Modify project milestone targets, fiscal disbursements, vendor assignments, or status.
              </CardDescription>
            </div>
          </CardHeader>

          {serverError && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-3 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Section 1: Basic Information */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                1. General Project Details
              </h4>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Project Title *
                </label>
                <input
                  type="text"
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Scope of Work &amp; Description *
                </label>
                <textarea
                  rows={4}
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  {...register("description")}
                />
                {errors.description && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Infrastructure Category *
                  </label>
                  <select
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    {...register("category")}
                  >
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Project Priority *
                  </label>
                  <select
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    {...register("priority")}
                  >
                    {PROJECT_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p} Priority
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Location */}
            <div className="space-y-4 pt-4 border-t border-border">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                2. Location &amp; Geographic Coordinates
              </h4>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Location / Address / Ward *
                </label>
                <input
                  type="text"
                  className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  {...register("location")}
                />
                {errors.location && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {errors.location.message}
                  </p>
                )}
              </div>

              {/* Interactive GIS Coordinate Picker */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Interactive GIS Map Positioning
                </label>
                <LocationCoordinatePicker
                  initialLatitude={watchedCoords?.latitude}
                  initialLongitude={watchedCoords?.longitude}
                  initialLocation={watchedLocation}
                  onCoordinatesChange={(coords) => {
                    setValue("coordinates.latitude", coords.latitude, { shouldDirty: true, shouldValidate: true });
                    setValue("coordinates.longitude", coords.longitude, { shouldDirty: true, shouldValidate: true });
                  }}
                  onLocationChange={(loc) => {
                    setValue("location", loc, { shouldDirty: true, shouldValidate: true });
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono"
                    {...register("coordinates.latitude", {
                      setValueAs: (v) => (v === "" ? undefined : parseFloat(v)),
                    })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono"
                    {...register("coordinates.longitude", {
                      setValueAs: (v) => (v === "" ? undefined : parseFloat(v)),
                    })}
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Timeline & Budget */}
            <div className="space-y-4 pt-4 border-t border-border">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                3. Timeline &amp; Capital Budget
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    {...register("startDate")}
                  />
                  {errors.startDate && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {errors.startDate.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Target Completion Deadline *
                  </label>
                  <input
                    type="date"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    {...register("deadline")}
                  />
                  {errors.deadline && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {errors.deadline.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Total Allocated Budget (USD) *
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    {...register("allocatedBudget", {
                      setValueAs: (v) => (v === "" ? 0 : parseFloat(v)),
                    })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Spent / Disbursed Budget (USD)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    {...register("spentBudget", {
                      setValueAs: (v) => (v === "" ? 0 : parseFloat(v)),
                    })}
                  />
                </div>
              </div>
            </div>

            {/* Section 4: Assignments & Status */}
            <div className="space-y-4 pt-4 border-t border-border">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                4. Vendor &amp; Administrative Assignment
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Assigned Municipal Contractor / Vendor
                  </label>
                  <select
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    {...register("assignedVendor")}
                  >
                    <option value="">-- No Vendor Assigned --</option>
                    {vendors.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Responsible Municipal Official
                  </label>
                  <select
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    {...register("responsibleOfficial")}
                  >
                    <option value="">-- No Official Assigned --</option>
                    {officials.map((o) => (
                      <option key={o._id} value={o._id}>
                        {o.name} ({o.department || o.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Project Status *
                  </label>
                  <select
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    {...register("status")}
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Completion Percentage (0 - 100%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    {...register("completionPercentage", {
                      setValueAs: (v) => (v === "" ? 0 : parseInt(v, 10)),
                    })}
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-6 border-t border-border flex items-center justify-end gap-3">
              <Link href={`/projects/${id}`}>
                <Button variant="outline" size="md">
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isSubmitting}
              >
                <Save className="w-4 h-4 mr-1.5" />
                Update Project
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </DashboardShell>
  );
}
