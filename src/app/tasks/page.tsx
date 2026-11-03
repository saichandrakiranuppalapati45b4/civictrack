"use client";

import React, { useEffect, useState } from "react";
import { ListTodo } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { UserSession } from "@/types";

export default function TasksPage() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);
  }, []);

  return (
    <DashboardShell
      pageTitle="Milestone Tasks &amp; Work Assignments"
      breadcrumbs={[{ label: "Tasks" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Work Assignments &amp; Field Tasks
          </h2>
          <p className="text-xs text-slate-500">
            Work packages, milestone checklists, and site assignment coordination
          </p>
        </div>

        <Card className="p-10 text-center max-w-lg mx-auto">
          <ListTodo className="w-10 h-10 text-primary mx-auto mb-3" />
          <h3 className="font-bold text-sm text-slate-900 mb-1">
            Project Task Management
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Individual milestone tasks can be created and viewed directly within each project&apos;s details page in Phase 1. Global task aggregation board is scheduled for Phase 2.
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => (window.location.href = "/projects")}
          >
            Go to Projects Registry
          </Button>
        </Card>
      </div>
    </DashboardShell>
  );
}
