"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Save,
  AlertCircle,
  MapPin,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LocationCoordinatePicker } from "@/components/gis/LocationCoordinatePicker";
import {
  createProjectSchema,
  CreateProjectInput,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  PROJECT_PRIORITIES,
} from "@/lib/validations/project";
import { OfficialSummary, UserSession, VendorSummary } from "@/types";

export default function NewProjectPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [vendors, setVendors] = useState<VendorSummary[]>([]);
  const [officials, setOfficials] = useState<OfficialSummary[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "ROAD_INFRASTRUCTURE",
      location: "",
      startDate: new Date().toISOString().split("T")[0],
      deadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      allocatedBudget: 0,
      spentBudget: 0,
      status: "PLANNED",
      completionPercentage: 0,
      priority: "MEDIUM",
    },
  });

  const watchedCoords = watch("coordinates");
  const watchedLocation = watch("location");

  useEffect(() => {
    // Check session
    fetch("/api/auth/me")
      .then((res) => {
        if (!res.ok) throw new Error("Unauthorized");
        return res.json();
      })
      .then((data) => {
        setCurrentUser(data.user);
        if (data.user.role === "FIELD_STAFF") {
          alert("Field staff cannot register new projects. Redirecting...");
          router.push("/projects");
        }
      })
      .catch(() => router.push("/login"));

    // Fetch vendors & officials
    fetch("/api/vendors")
      .then((res) => res.json())
      .then((data) => {
        if (data.vendors) setVendors(data.vendors);
      })
      .catch(console.error);

    fetch("/api/officials")
      .then((res) => res.json())
      .then((data) => {
        if (data.officials) setOfficials(data.officials);
      })
      .catch(console.error);
  }, [router]);

  const onSubmit = async (values: CreateProjectInput) => {
    setIsSubmitting(true);
    setServerError(null);

    try {
      const payload = {
        ...values,
        allocatedBudget: Number(values.allocatedBudget),
        spentBudget: Number(values.spentBudget || 0),
        completionPercentage: Number(values.completionPercentage || 0),
        assignedVendor: values.assignedVendor || undefined,
        responsibleOfficial: values.responsibleOfficial || undefined,
      };

      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setServerError(
          data.error || "Failed to register project. Please verify inputs."
        );
        setIsSubmitting(false);
        return;
      }

      router.push(`/projects/${data.project._id}`);
    } catch (err: unknown) {
      console.error(err);
      setServerError("Network error occurred during project registration.");
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardShell
      pageTitle="Register Municipal Project"
      breadcrumbs={[
        { label: "Projects", href: "/projects" },
        { label: "New Project" },
      ]}
      currentUser={currentUser}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/projects"
            className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back to Project Registry
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          <CardHeader className="mb-6">
            <div>
              <CardTitle className="text-lg">
                Municipal Project Registration
              </CardTitle>
              <CardDescription>
                Submit initial project parameters, fiscal allocation, vendor assignment, and delivery timeline.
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
                  placeholder="e.g. Temporary Public Sanitation Facility - Central Market"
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
                  placeholder="Comprehensive municipal engineering details, expected deliverables, and civic purpose..."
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
                  {errors.category && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {errors.category.message}
                    </p>
                  )}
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
                2. Location &amp; Coordinates
              </h4>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Location / Address / Ward *
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="e.g. Sector 4 Commercial Zone, Ward 12"
                    className="w-full bg-slate-50 border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    {...register("location")}
                  />
                </div>
                {errors.location && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {errors.location.message}
                  </p>
                )}
              </div>

              {/* Interactive GIS Positioning */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Interactive GIS Map Positioning (Optional)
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
                    Latitude (Optional)
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 16.506200"
                    className="w-full bg-slate-50 border border-border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono"
                    {...register("coordinates.latitude", {
                      setValueAs: (v) => (v === "" ? undefined : parseFloat(v)),
                    })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Longitude (Optional)
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 80.648000"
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
                  <div className="relative">
                    <span className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold">
                      $
                    </span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      placeholder="e.g. 250000"
                      className="w-full bg-slate-50 border border-border rounded-lg pl-8 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      {...register("allocatedBudget", {
                        setValueAs: (v) => (v === "" ? 0 : parseFloat(v)),
                      })}
                    />
                  </div>
                  {errors.allocatedBudget && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {errors.allocatedBudget.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Initial Disbursed / Spent Budget (USD)
                  </label>
                  <div className="relative">
                    <span className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold">
                      $
                    </span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      placeholder="e.g. 0"
                      className="w-full bg-slate-50 border border-border rounded-lg pl-8 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      {...register("spentBudget", {
                        setValueAs: (v) => (v === "" ? 0 : parseFloat(v)),
                      })}
                    />
                  </div>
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
                    <option value="">-- No Vendor Assigned Yet --</option>
                    {vendors.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.name} ({v.category})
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
                    <option value="">
                      -- Current Session Official (Default) --
                    </option>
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
                    Initial Project Status *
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
                    Initial Completion Percentage (0 - 100%)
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
                  {errors.completionPercentage && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {errors.completionPercentage.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-6 border-t border-border flex items-center justify-end gap-3">
              <Link href="/projects">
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
                Register Municipal Project
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </DashboardShell>
  );
}
