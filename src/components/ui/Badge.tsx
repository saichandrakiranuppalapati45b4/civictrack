import React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "outline"
  | "slate"
  | "indigo";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: React.ReactNode;
  dot?: boolean;
}

export function Badge({
  className,
  variant = "default",
  dot = false,
  children,
  ...props
}: BadgeProps) {
  const variantStyles: Record<BadgeVariant, { base: string; dotColor: string }> = {
    default: {
      base: "bg-slate-100 text-slate-700 border-slate-200/80",
      dotColor: "bg-slate-400",
    },
    primary: {
      base: "bg-blue-50 text-blue-700 border-blue-200/80",
      dotColor: "bg-blue-500",
    },
    success: {
      base: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      dotColor: "bg-emerald-500",
    },
    warning: {
      base: "bg-amber-50 text-amber-700 border-amber-200/80",
      dotColor: "bg-amber-500",
    },
    danger: {
      base: "bg-rose-50 text-rose-700 border-rose-200/80",
      dotColor: "bg-rose-500",
    },
    outline: {
      base: "bg-surface text-slate-600 border-slate-200",
      dotColor: "bg-slate-400",
    },
    slate: {
      base: "bg-slate-100 text-slate-800 border-slate-200",
      dotColor: "bg-slate-500",
    },
    indigo: {
      base: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
      dotColor: "bg-indigo-500",
    },
  };

  const selected = variantStyles[variant] || variantStyles.default;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border tracking-wide transition-colors",
        selected.base,
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn("w-1.5 h-1.5 rounded-full shrink-0", selected.dotColor)}
        />
      )}
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "COMPLETED":
      return <Badge variant="success" dot>Completed</Badge>;
    case "IN_PROGRESS":
      return <Badge variant="primary" dot>In Progress</Badge>;
    case "PLANNED":
      return <Badge variant="slate" dot>Planned</Badge>;
    case "ON_HOLD":
      return <Badge variant="warning" dot>On Hold</Badge>;
    case "DELAYED":
      return <Badge variant="danger" dot>Delayed</Badge>;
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
      return <Badge variant="danger">Urgent Priority</Badge>;
    case "HIGH":
      return <Badge variant="warning">High Priority</Badge>;
    case "MEDIUM":
      return <Badge variant="primary">Medium Priority</Badge>;
    case "LOW":
      return <Badge variant="slate">Low Priority</Badge>;
    default:
      return <Badge>{priority}</Badge>;
  }
}
