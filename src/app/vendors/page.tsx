"use client";

import React, { useEffect, useState } from "react";
import { Building2, Phone, Mail, Award } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LoadingSpinner } from "@/components/ui/LoadingState";
import { UserSession, VendorSummary } from "@/types";

export default function VendorsPage() {
  const [vendors, setVendors] = useState<VendorSummary[]>([]);
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <DashboardShell
      pageTitle="Contractors &amp; Vendors Registry"
      breadcrumbs={[{ label: "Vendors" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Pre-Qualified Municipal Contractors
            </h2>
            <p className="text-xs text-slate-500">
              Contractor compliance, civic performance ratings, and active service licenses
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading municipal vendor records..." />
        ) : vendors.length === 0 ? (
          <Card className="p-8 text-center text-xs text-slate-500">
            No vendors registered in database. Run the demonstration seeder to populate.
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vendors.map((v) => (
              <Card key={v._id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <Badge variant="success">Active Licensed</Badge>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 mb-1">
                    {v.name}
                  </h3>
                  <p className="text-xs text-slate-500 mb-3">{v.category}</p>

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
                  <span className="text-slate-500">Rating</span>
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
