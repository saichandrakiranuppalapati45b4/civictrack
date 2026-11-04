import React from "react";
import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number; // 0 to 100
  expectedValue?: number; // 0 to 100
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  isAtRisk?: boolean;
  isOverdue?: boolean;
}

export function ProgressBar({
  value,
  expectedValue,
  showLabel = true,
  size = "md",
  className,
  isAtRisk = false,
  isOverdue = false,
}: ProgressBarProps) {
  const clampedValue = Math.max(0, Math.min(100, Math.round(value)));

  const heightStyles = {
    sm: "h-2",
    md: "h-2.5",
    lg: "h-3.5",
  };

  let fillColor = "bg-primary";
  if (isOverdue) {
    fillColor = "bg-rose-500";
  } else if (isAtRisk) {
    fillColor = "bg-amber-500";
  } else if (clampedValue === 100) {
    fillColor = "bg-emerald-600";
  }

  return (
    <div className={cn("w-full", className)}>
      <div
        className={cn(
          "w-full bg-slate-100/90 rounded-full overflow-hidden relative border border-slate-200/50",
          heightStyles[size]
        )}
      >
        {/* Expected progress benchmark marker */}
        {typeof expectedValue === "number" && (
          <div
            className="absolute top-0 bottom-0 w-1 bg-slate-400/90 z-10 rounded-full"
            style={{
              left: `calc(${Math.max(0, Math.min(100, expectedValue))}% - 2px)`,
            }}
            title={`Benchmark Target: ${expectedValue}%`}
          />
        )}
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500 ease-out",
            fillColor
          )}
          style={{ width: `${clampedValue}%` }}
        />
      </div>

      {showLabel && (
        <div className="flex justify-between items-center text-[11px] text-slate-500 mt-1">
          <span className="font-semibold text-slate-700">
            {clampedValue}% Completed
          </span>
          {typeof expectedValue === "number" && (
            <span className="text-[10px] text-slate-400 font-medium">
              Target: {expectedValue}%
            </span>
          )}
        </div>
      )}
    </div>
  );
}
