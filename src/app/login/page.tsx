"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck, Lock, Mail, AlertCircle, ArrowRight } from "lucide-react";
import { loginSchema, LoginInput } from "@/lib/validations/auth";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/ui/LoadingState";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setIsLoading(true);
    setServerError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        setServerError(result.error || "Authentication failed. Check your credentials.");
        setIsLoading(false);
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch (err) {
      console.error(err);
      setServerError("An error occurred while connecting to the authentication server.");
      setIsLoading(false);
    }
  };

  const setDemoCredentials = (email: string, pass: string) => {
    setValue("email", email, { shouldValidate: true });
    setValue("password", pass, { shouldValidate: true });
    setServerError(null);
  };

  return (
    <div className="bg-surface py-8 px-6 sm:px-10 shadow-sm border border-border rounded-2xl">
      <div className="mb-6">
        <h3 className="text-base font-semibold text-slate-900">
          Administrative Sign In
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Access the municipal project and vendor monitoring dashboard
        </p>
      </div>

      {serverError && (
        <div className="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2.5 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Municipal Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              placeholder="admin@civictrack.gov"
              className="w-full bg-slate-50/50 border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              {...register("email")}
            />
          </div>
          {errors.email && (
            <p className="text-[11px] text-rose-600 mt-1">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              placeholder="••••••••••••"
              className="w-full bg-slate-50/50 border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              {...register("password")}
            />
          </div>
          {errors.password && (
            <p className="text-[11px] text-rose-600 mt-1">
              {errors.password.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          className="w-full mt-2"
          isLoading={isLoading}
        >
          Sign In to Dashboard
          <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
        </Button>
      </form>

      {/* Demonstration Quick Fill Box */}
      <div className="mt-8 pt-6 border-t border-border">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          Demonstration Accounts
        </p>
        <div className="grid grid-cols-1 gap-2 text-xs">
          <button
            type="button"
            onClick={() =>
              setDemoCredentials("admin@civictrack.gov", "Admin@CivicTrack2026!")
            }
            className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-border text-left transition-colors"
          >
            <div>
              <span className="font-semibold text-slate-800 block text-xs">
                Municipal Administrator
              </span>
              <span className="text-[10px] text-slate-400">
                admin@civictrack.gov
              </span>
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-700">
              ADMIN
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setDemoCredentials(
                "official.infrastructure@civictrack.gov",
                "Official@Civic2026!"
              )
            }
            className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-border text-left transition-colors"
          >
            <div>
              <span className="font-semibold text-slate-800 block text-xs">
                Project Official (Civil Works)
              </span>
              <span className="text-[10px] text-slate-400">
                official.infrastructure@civictrack.gov
              </span>
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
              OFFICIAL
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setDemoCredentials(
                "staff.zone1@civictrack.gov",
                "Official@Civic2026!"
              )
            }
            className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-border text-left transition-colors"
          >
            <div>
              <span className="font-semibold text-slate-800 block text-xs">
                Field Inspection Staff
              </span>
              <span className="text-[10px] text-slate-400">
                staff.zone1@civictrack.gov
              </span>
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">
              FIELD_STAFF
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-white shadow-md">
            <ShieldCheck className="w-7 h-7" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-2xl font-bold tracking-tight text-slate-900">
          CivicTrack
        </h2>
        <p className="mt-1 text-center text-xs text-slate-500 uppercase tracking-widest font-semibold">
          Municipal Infrastructure &amp; Project Monitoring
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <Suspense fallback={<LoadingSpinner message="Loading sign-in interface..." />}>
          <LoginForm />
        </Suspense>

        <p className="mt-6 text-center text-xs text-slate-400">
          CivicTrack Public Municipal Platform &bull; Strict Role-Based Access Control
        </p>
      </div>
    </div>
  );
}
