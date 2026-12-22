"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Building2,
  CheckSquare,
  Activity,
  Boxes,
  Wrench,
  AlertTriangle,
  FileBarChart,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { UserSession } from "@/types";

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeVariant?: "primary" | "warning" | "danger";
  roles?: UserSession["role"][];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

function getDashboardLabel(role?: UserSession["role"]) {
  if (role === "FIELD_STAFF") return "Field Dashboard";
  if (role === "OFFICIAL") return "Operations Dashboard";
  return "Executive Dashboard";
}

function buildNavSections(role?: UserSession["role"]): NavSection[] {
  const allSections: NavSection[] = [
    {
      title: "Core Oversight",
      items: [
        {
          name: getDashboardLabel(role),
          href: "/dashboard",
          icon: LayoutDashboard,
        },
        { name: "Capital Projects", href: "/projects", icon: FolderKanban },
      ],
    },
    {
      title: "Field Operations",
      items: [
        { name: "Work Packages & Tasks", href: "/tasks", icon: CheckSquare },
        { name: "Progress Monitoring", href: "/progress", icon: Activity },
      ],
    },
    {
      title: "Resources & Assets",
      items: [
        {
          name: "Contractors & Vendors",
          href: "/vendors",
          icon: Building2,
          roles: ["ADMIN", "OFFICIAL"],
        },
        { name: "Municipal Assets", href: "/assets", icon: Boxes },
        { name: "Equipment Maintenance", href: "/maintenance", icon: Wrench },
      ],
    },
    {
      title: "Governance & Safety",
      items: [
        {
          name: "Alerts & Risk Flags",
          href: "/alerts",
          icon: AlertTriangle,
          badge: "Live",
          badgeVariant: "danger",
        },
        {
          name: "Audit Reports",
          href: "/reports",
          icon: FileBarChart,
          roles: ["ADMIN", "OFFICIAL"],
        },
        {
          name: "System Settings",
          href: "/settings",
          icon: Settings,
          roles: ["ADMIN"],
        },
      ],
    },
  ];

  if (!role) return allSections;

  return allSections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => !item.roles || item.roles.includes(role)
      ),
    }))
    .filter((section) => section.items.length > 0);
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: UserSession | null;
}

export function Sidebar({ isOpen, onClose, currentUser }: SidebarProps) {
  const pathname = usePathname();
  const navSections = buildNavSections(currentUser?.role);

  return (
    <>
      {/* Mobile backdrop with backdrop blur */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-50 w-64 bg-surface border-r border-slate-200/90 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0",
          isOpen ? "translate-x-0 shadow-2xl lg:shadow-none" : "-translate-x-full"
        )}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-100 bg-surface">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white shadow-xs group-hover:shadow-sm transition-all">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-extrabold text-slate-900 text-base tracking-tight leading-none">
                  CivicTrack
                </span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mt-0.5">
                Municipal Monitor
              </span>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1">
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {section.title}
              </div>
              {section.items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                const Icon = item.icon;

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => {
                      if (window.innerWidth < 1024) onClose();
                    }}
                    className={cn(
                      "flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-all duration-150 group",
                      isActive
                        ? "bg-blue-50/90 text-blue-700 font-semibold shadow-xs"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={cn(
                          "w-4 h-4 shrink-0 transition-colors",
                          isActive
                            ? "text-blue-600"
                            : "text-slate-400 group-hover:text-slate-600"
                        )}
                      />
                      <span className="truncate">{item.name}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={cn(
                          "text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider",
                          item.badgeVariant === "danger"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-blue-100 text-blue-700"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User Profile Footer */}
        {currentUser && (
          <div className="p-3 border-t border-slate-100 bg-slate-50/70">
            <div className="flex items-center gap-3 px-2 py-1.5">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs uppercase border border-blue-200">
                {currentUser.name.slice(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate leading-tight">
                  {currentUser.name}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase">
                    {currentUser.role}
                  </span>
                  {currentUser.department && (
                    <>
                      <span className="text-slate-300">&bull;</span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[100px]">
                        {currentUser.department}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
