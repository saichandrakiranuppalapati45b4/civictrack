"use client";

import React, { useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { UserSession } from "@/types";

interface DashboardShellProps {
  children: React.ReactNode;
  pageTitle: string;
  breadcrumbs?: { label: string; href?: string }[];
  currentUser?: UserSession | null;
}

export function DashboardShell({
  children,
  pageTitle,
  breadcrumbs = [],
  currentUser,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-slate-900 flex flex-col">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        currentUser={currentUser}
      />

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Header
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          pageTitle={pageTitle}
          breadcrumbs={breadcrumbs}
          currentUser={currentUser}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        <footer className="py-4 px-6 border-t border-border text-center text-xs text-slate-400 bg-surface/50">
          CivicTrack Municipal Administration Platform &copy; 2026. Confidential Municipal Use Only.
        </footer>
      </div>
    </div>
  );
}
