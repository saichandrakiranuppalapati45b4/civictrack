"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Building2,
  Phone,
  Mail,
  Award,
  Search,
  IndianRupee,
  Briefcase,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LoadingSpinner } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency } from "@/lib/utils";
import { UserSession, VendorSummary } from "@/types";

export default function VendorsPage() {
  const [vendors, setVendors] = useState<VendorSummary[]>([]);
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);

    fetch("/api/vendors")
      .then((r) => r.json())
      .then((d) => {
        if (d.vendors) setVendors(d.vendors);
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    vendors.forEach((v) => {
      if (v.category) set.add(v.category);
    });
    return Array.from(set);
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      const matchSearch =
        search === "" ||
        v.name.toLowerCase().includes(search.toLowerCase()) ||
        v.contactPerson.toLowerCase().includes(search.toLowerCase()) ||
        v.category.toLowerCase().includes(search.toLowerCase());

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

  return (
    <DashboardShell
      pageTitle="Contractors &amp; Vendors Registry"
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
        </div>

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
                placeholder="Search contractor name, category, contact person..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div>
              <select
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
              search || selectedCategory !== "ALL"
                ? "No registered contractors match your search or category filter."
                : "No municipal contractors registered in database."
            }
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch("");
              setSelectedCategory("ALL");
            }}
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
                    <Badge variant="success" dot>Active Licensed</Badge>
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
    </DashboardShell>
  );
}
