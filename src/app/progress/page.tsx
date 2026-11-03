"use client";

import React, { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { UserSession } from "@/types";

export default function ProgressPage() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);
  }, []);

  return (
    <DashboardShell
      pageTitle="Progress Monitoring &amp; Telemetry"
      breadcrumbs={[{ label: "Progress Monitoring" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Field Progress &amp; Telemetry
          </h2>
          <p className="text-xs text-slate-500">
            Field observation reports, percentage progress tracking, and verification audits
          </p>
        </div>

        <Card className="p-10 text-center max-w-lg mx-auto">
          <Activity className="w-10 h-10 text-primary mx-auto mb-3" />
          <h3 className="font-bold text-sm text-slate-900 mb-1">
            Real-Time Progress Tracking
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Field progress logs and timeline telemetry are actively recorded on individual project pages and summarized in the Executive Dashboard.
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => (window.location.href = "/dashboard")}
          >
            Return to Dashboard
          </Button>
        </Card>
      </div>
    </DashboardShell>
  );
}
