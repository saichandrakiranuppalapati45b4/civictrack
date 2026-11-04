"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Menu,
  Bell,
  Search,
  LogOut,
  ChevronRight,
  Shield,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { UserSession } from "@/types";

interface HeaderProps {
  onToggleSidebar: () => void;
  pageTitle: string;
  breadcrumbs?: { label: string; href?: string }[];
  currentUser?: UserSession | null;
}

export function Header({
  onToggleSidebar,
  pageTitle,
  breadcrumbs = [],
  currentUser,
}: HeaderProps) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchVal, setSearchVal] = useState("");

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch (e) {
      console.error("Logout failed:", e);
      setIsLoggingOut(false);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchVal.trim()) {
      router.push(`/projects?search=${encodeURIComponent(searchVal.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur-md border-b border-slate-200/85 flex items-center justify-between px-4 sm:px-6 transition-all">
      {/* Left: Mobile hamburger + Titles & Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onToggleSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 focus:outline-none transition-colors"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          {/* Breadcrumbs */}
          {breadcrumbs.length > 0 && (
            <nav className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-500 mb-0.5">
              <Link
                href="/dashboard"
                className="hover:text-blue-600 transition-colors font-medium"
              >
                Dashboard
              </Link>
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="hover:text-blue-600 transition-colors font-medium"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-slate-700 font-semibold truncate max-w-[150px] sm:max-w-[220px]">
                      {crumb.label}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          )}

          {/* Current Page Title */}
          <h1 className="font-heading text-base sm:text-lg font-bold text-slate-900 leading-tight truncate">
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Right: Search, Notifications, User Menu */}
      <div className="flex items-center gap-2 sm:gap-3.5">
        {/* Search Input with shortcut hint */}
        <div className="relative hidden md:block w-52 lg:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search projects, vendors..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            className="w-full bg-slate-50 hover:bg-slate-100/70 border border-slate-200/90 rounded-lg pl-8 pr-12 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
          />
          <kbd className="hidden lg:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] uppercase font-mono font-semibold text-slate-400 bg-white border border-slate-200 rounded px-1.5 py-0.2 shadow-2xs">
            Enter
          </kbd>
        </div>

        {/* Notifications Icon with Active Badge */}
        <Link
          href="/alerts"
          className="relative p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100/80 transition-colors"
          title="Active Municipal Alerts"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white animate-pulse" />
        </Link>

        {/* User Profile Dropdown */}
        {currentUser && (
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-slate-100/80 transition-colors focus:outline-none cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs uppercase border border-blue-200 shadow-2xs">
                {currentUser.name.slice(0, 2)}
              </div>
              <div className="hidden md:block text-left text-xs">
                <span className="font-semibold text-slate-800 block leading-tight">
                  {currentUser.name}
                </span>
                <span className="text-[10px] text-slate-400 font-medium leading-none block mt-0.5">
                  {currentUser.role}
                </span>
              </div>
            </button>

            {/* Dropdown Menu */}
            {showProfileMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowProfileMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-64 bg-surface rounded-xl shadow-dropdown border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {currentUser.email}
                    </p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <Badge variant="primary" className="text-[10px] py-0 px-2 font-semibold">
                        {currentUser.role}
                      </Badge>
                      {currentUser.department && (
                        <span className="text-[10px] text-slate-500 font-medium truncate max-w-[120px]">
                          {currentUser.department}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/settings"
                      onClick={() => setShowProfileMenu(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <Shield className="w-3.5 h-3.5 text-slate-400" />
                      Security &amp; Permissions
                    </Link>
                    <button
                      onClick={handleLogout}
                      disabled={isLoggingOut}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-rose-500" />
                      {isLoggingOut ? "Signing out..." : "Sign Out of CivicTrack"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
