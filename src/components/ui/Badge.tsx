import React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "outline"
  | "slate";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: React.ReactNode;
}

export function Badge({
  className,
  variant = "default",
  children,
  ...props
}: BadgeProps) {
  const variantStyles: Record<BadgeVariant, string> = {
    default: "bg-slate-100 text-slate-700 border-slate-200",
    primary: "bg-blue-50 text-blue-700 border-blue-200",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    warning: "bg-amber-50 text-amber-700 border-amber-200",
    danger: "bg-rose-50 text-rose-700 border-rose-200",
    outline: "bg-transparent text-slate-600 border-slate-300",
    slate: "bg-slate-100 text-slate-800 border-slate-200",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "COMPLETED":
      return <Badge variant="success">Completed</Badge>;
    case "IN_PROGRESS":
      return <Badge variant="primary">In Progress</Badge>;
    case "PLANNED":
      return <Badge variant="slate">Planned</Badge>;
    case "ON_HOLD":
      return <Badge variant="warning">On Hold</Badge>;
    case "DELAYED":
      return <Badge variant="danger">Delayed</Badge>;
    default:
      return <Badge>{status}</Badge>;
  }
}

export function HealthBadge({
  healthStatus,
}: {
  healthStatus: "COMPLETED" | "OVERDUE" | "AT_RISK" | "ON_TRACK";
}) {
  switch (healthStatus) {
    case "COMPLETED":
      return <Badge variant="success">Completed</Badge>;
    case "ON_TRACK":
      return <Badge variant="success">On Track</Badge>;
    case "AT_RISK":
      return <Badge variant="warning">At Risk (&gt;10% Lag)</Badge>;
    case "OVERDUE":
      return <Badge variant="danger">Overdue Deadline</Badge>;
    default:
      return null;
  }
}

export function PriorityBadge({ priority }: { priority: string }) {
  switch (priority) {
    case "URGENT":
      return <Badge variant="danger">Urgent</Badge>;
    case "HIGH":
      return <Badge variant="warning">High</Badge>;
    case "MEDIUM":
      return <Badge variant="primary">Medium</Badge>;
    case "LOW":
      return <Badge variant="slate">Low</Badge>;
    default:
      return <Badge>{priority}</Badge>;
  }
}
