"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ExternalLink } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LoadingSpinner } from "@/components/ui/LoadingState";
import { formatDate } from "@/lib/utils";
import { AlertItem, UserSession } from "@/types";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);

    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => {
        if (d.criticalAlerts) setAlerts(d.criticalAlerts);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      pageTitle="Municipal Bottlenecks &amp; Alerts"
      breadcrumbs={[{ label: "Alerts" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Active Municipal Alerts &amp; Critical Risks
          </h2>
          <p className="text-xs text-slate-500">
            Field escalations, timeline deviations, and subsurface bottlenecks requiring inter-agency action
          </p>
        </div>

        {loading ? (
          <LoadingSpinner message="Scanning active municipal alerts..." />
        ) : alerts.length === 0 ? (
          <Card className="p-8 text-center text-xs text-slate-500">
            No active critical alerts recorded. All projects are operating within tolerance limits.
          </Card>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert) => (
              <Card key={alert._id} className="p-5 border-l-4 border-l-rose-500 bg-surface">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    <h3 className="font-bold text-sm text-slate-900">
                      {alert.title}
                    </h3>
                  </div>
                  <Badge variant="danger">{alert.severity}</Badge>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed mb-3">
                  {alert.message || alert.description}
                </p>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-border/60 text-xs">
                  <span className="text-slate-400">
                    Logged: {formatDate(alert.createdAt)}
                  </span>
                  {alert.projectId && (
                    <Link
                      href={`/projects/${alert.projectId._id}`}
                      className="text-primary hover:underline font-medium inline-flex items-center gap-1"
                    >
                      View Affected Project: {alert.projectId.name}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
