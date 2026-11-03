"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { UserSession } from "@/types";

export default function SettingsPage() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(console.error);
  }, []);

  return (
    <DashboardShell
      pageTitle="System &amp; Security Settings"
      breadcrumbs={[{ label: "Settings" }]}
      currentUser={currentUser}
    >
      <div className="space-y-6 max-w-4xl">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Municipal System Configuration
          </h2>
          <p className="text-xs text-slate-500">
            Administrative security settings, role assignments, and system diagnostics
          </p>
        </div>

        {currentUser && (
          <Card className="p-6">
            <CardHeader>
              <div>
                <CardTitle>Active User Profile</CardTitle>
                <CardDescription>
                  Authenticated session information and role permissions
                </CardDescription>
              </div>
            </CardHeader>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-border/60">
                <span className="text-slate-500">Full Name</span>
                <span className="font-semibold text-slate-900">{currentUser.name}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border/60">
                <span className="text-slate-500">Municipal Email</span>
                <span className="font-mono text-slate-800">{currentUser.email}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border/60">
                <span className="text-slate-500">Access Role</span>
                <Badge variant="primary">{currentUser.role}</Badge>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">Department</span>
                <span className="text-slate-800 font-medium">
                  {currentUser.department || "Municipal Administration"}
                </span>
              </div>
            </div>
          </Card>
        )}

        <Card className="p-6">
          <CardHeader>
            <div>
              <CardTitle>System &amp; Security Parameters</CardTitle>
              <CardDescription>
                Cryptographic session parameters and database connection status
              </CardDescription>
            </div>
          </CardHeader>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-border/60">
              <span className="text-slate-500">Authentication Engine</span>
              <span className="font-medium text-slate-800">
                Signed Jose JWT / HTTP-only Secure Cookies
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border/60">
              <span className="text-slate-500">Password Encryption</span>
              <span className="font-medium text-slate-800">
                Bcrypt Salted Hashing (10 rounds)
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border/60">
              <span className="text-slate-500">Database Driver</span>
              <span className="font-medium text-slate-800">
                Mongoose 9.x with Cached Connection Pooling
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-slate-500">Deployment Target</span>
              <span className="font-medium text-slate-800">
                Vercel (Next.js 15 App Router)
              </span>
            </div>
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
