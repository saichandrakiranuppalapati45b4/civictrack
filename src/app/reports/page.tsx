"use client";

import React, { useEffect, useState } from "react";
import { FileBarChart } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { UserSession } from "@/types";

export default function ReportsPage() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);
  }, []);

  return (
    <DashboardShell
      pageTitle="Municipal Executive Reports"
      breadcrumbs={[{ label: "Reports" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Municipal Auditing &amp; Executive Reporting
          </h2>
          <p className="text-xs text-slate-500">
            Export capital expenditure summaries, vendor SLA scorecards, and public project audit reports
          </p>
        </div>

        <Card className="p-10 text-center max-w-lg mx-auto">
          <FileBarChart className="w-10 h-10 text-primary mx-auto mb-3" />
          <h3 className="font-bold text-sm text-slate-900 mb-1">
            Automated Audit Reports
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Phase 1 provides real-time reporting via the Executive Dashboard and Project detail pages. Scheduled PDF/Excel export modules will be available in Phase 2.
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => (window.location.href = "/dashboard")}
          >
            Go to Executive Dashboard
          </Button>
        </Card>
      </div>
    </DashboardShell>
  );
}
