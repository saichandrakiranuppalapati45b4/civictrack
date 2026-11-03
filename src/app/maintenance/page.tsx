"use client";

import React, { useEffect, useState } from "react";
import { Wrench } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { UserSession } from "@/types";

export default function MaintenancePage() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);
  }, []);

  return (
    <DashboardShell
      pageTitle="Preventive &amp; Emergency Maintenance"
      breadcrumbs={[{ label: "Maintenance" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Equipment Maintenance &amp; Servicing
          </h2>
          <p className="text-xs text-slate-500">
            Scheduled overhauls, emergency repairs, and equipment servicing history
          </p>
        </div>

        <Card className="p-10 text-center max-w-lg mx-auto">
          <Wrench className="w-10 h-10 text-primary mx-auto mb-3" />
          <h3 className="font-bold text-sm text-slate-900 mb-1">
            Maintenance Schedule
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Maintenance schema models are active in the core database layer. Preventive maintenance schedules will be rolled out in Phase 2.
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
