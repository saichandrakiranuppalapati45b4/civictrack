import React from "react";
import { cn } from "@/lib/utils";

export function LoadingSpinner({
  className,
  message = "Loading...",
}: {
  className?: string;
  message?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-500">
      <div
        className={cn(
          "animate-spin rounded-full border-2 border-slate-200 border-t-primary w-8 h-8",
          className
        )}
      />
      {message && <p className="text-xs font-medium text-slate-500">{message}</p>}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-surface rounded-xl border border-border p-5 animate-pulse">
      <div className="h-4 bg-slate-200 rounded w-1/3 mb-3"></div>
      <div className="h-7 bg-slate-200 rounded w-1/2 mb-2"></div>
      <div className="h-3 bg-slate-100 rounded w-2/3"></div>
    </div>
  );
}

export function SkeletonTableRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 items-center p-3 border-b border-border/50">
          <div className="h-4 bg-slate-200 rounded w-1/4"></div>
          <div className="h-4 bg-slate-100 rounded w-1/6"></div>
          <div className="h-4 bg-slate-100 rounded w-1/6"></div>
          <div className="h-4 bg-slate-200 rounded w-1/4"></div>
          <div className="h-4 bg-slate-100 rounded w-1/12 ml-auto"></div>
        </div>
      ))}
    </div>
  );
}
