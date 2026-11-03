"use client";

import React, { useEffect, useState } from "react";
import { Boxes } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { UserSession } from "@/types";

export default function AssetsPage() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);
  }, []);

  return (
    <DashboardShell
      pageTitle="Municipal Assets &amp; Heavy Equipment"
      breadcrumbs={[{ label: "Assets" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Municipal Assets &amp; Equipment Inventory
          </h2>
          <p className="text-xs text-slate-500">
            Civil machinery, telemetry sensors, wastewater infrastructure, and equipment lifecycle
          </p>
        </div>

        <Card className="p-10 text-center max-w-lg mx-auto">
          <Boxes className="w-10 h-10 text-primary mx-auto mb-3" />
          <h3 className="font-bold text-sm text-slate-900 mb-1">
            Asset Inventory Management
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            The Asset and Maintenance schema models are established in the database foundation. Full asset registry workflows are slated for Phase 2 expansion.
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
