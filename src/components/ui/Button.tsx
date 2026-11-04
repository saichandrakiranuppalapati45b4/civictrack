import React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "xs" | "sm" | "md" | "lg";
  isLoading?: boolean;
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  isLoading = false,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const variantStyles = {
    primary:
      "bg-primary hover:bg-primary-hover active:bg-blue-800 text-white shadow-xs border border-primary/90 focus-visible:ring-2 focus-visible:ring-primary/25",
    secondary:
      "bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 border border-slate-200/80 focus-visible:ring-2 focus-visible:ring-slate-400/20",
    outline:
      "bg-surface hover:bg-slate-50/90 active:bg-slate-100 text-slate-700 border border-slate-300 shadow-xs focus-visible:ring-2 focus-visible:ring-primary/20",
    danger:
      "bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white shadow-xs border border-rose-600 focus-visible:ring-2 focus-visible:ring-rose-500/25",
    ghost:
      "bg-transparent hover:bg-slate-100/80 active:bg-slate-200 text-slate-600 border-none",
  };

  const sizeStyles = {
    xs: "h-7 px-2.5 text-[11px] rounded-md gap-1 font-medium",
    sm: "h-8 px-3 text-xs rounded-lg gap-1.5 font-medium",
    md: "h-9 px-4 text-xs sm:text-sm rounded-lg gap-2 font-medium",
    lg: "h-11 px-5 text-sm sm:text-base rounded-xl gap-2 font-semibold",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center transition-all duration-150 focus:outline-none disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center gap-2">
          <svg
            className="animate-spin h-3.5 w-3.5 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          Loading...
        </span>
      ) : (
        children
      )}
    </button>
  );
}
